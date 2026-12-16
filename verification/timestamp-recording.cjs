'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {Recorder,defaults} = require('../dist/logging-core');
const {DEFAULT_FORMAT,timestampPrefix} = require('../src/logger/timestamp');
const {saveTimestampSettings} = require('../dist/timestamp-config');

function signal() {
  const handlers = new Set();
  return {subscribe(fn) { handlers.add(fn); return {unsubscribe:()=>handlers.delete(fn)}; }, next(value) { for (const fn of [...handlers]) fn(value); }};
}
function session() { return {open:true,output$:signal(),destroyed$:signal()}; }
function publicBuffer(rows,type) {
  return {type,length:rows.length,baseY:0,cursorY:Math.max(0,rows.length-1),getLine:index=>{
    const row=rows[index];
    return row === undefined ? undefined : {isWrapped:!!row?.wrapped,translateToString:()=>typeof row==='string'?row:row.text};
  }};
}
// A deterministic rendered-buffer fixture, not an ANSI emulator. Each write
// installs the actual frame that a terminal parser is expected to expose.
class FrameMirror {
  constructor() {
    this.options={scrollback:1000000}; this.rows=24; this.frames=[]; this.writes=[];
    this.normal=publicBuffer([],'normal'); this.alternate=publicBuffer([],'alternate');
    this.buffer={normal:this.normal,alternate:this.alternate,active:this.normal};
    this.handlers={};
    const tracked=type=>({onTrim:fn=>{this.handlers[type]=fn;return {dispose:()=>{delete this.handlers[type];}};}});
    this._core={_bufferService:{buffers:{normal:{lines:tracked('normal')},alt:{lines:tracked('alternate')}}}};
  }
  write(text,done) {
    this.writes.push(text);
    const frame=this.frames.shift();
    if (frame?.fail) throw Error('fixture mirror failure');
    if (frame) {
      const type=frame.type||'normal',buffer=publicBuffer(frame.lines||[],type);
      this.buffer[type]=buffer; this.buffer.active=buffer;
      if (frame.trim) this.handlers[type]?.(frame.trim);
    }
    if (frame?.hold) this.release=()=>{this.release=null;done?.();};
    else done?.();
  }
  resize() {}
  dispose() { this.disposed=true; }
}
async function until(predicate,description) {
  for (let attempt=0;attempt<1000;attempt++) {
    if (predicate()) return;
    await new Promise(resolve=>setImmediate(resolve));
  }
  assert.fail('Timed out waiting for '+description);
}
function fixture() {
  const directory=fs.mkdtempSync(path.join(os.tmpdir(),'tabby-timestamp-recorder-'));
  const config={store:{profiles:[],autoSessionLogger:defaults(directory)},save:async()=>{}};
  config.store.autoSessionLogger.defaultDirectory=directory;
  let clock=new Date(2026,11,15,14,32,8,123).getTime(),counter=0;
  const logger=new Recorder(config,{},null,{home:directory,appData:directory,host:{},now:()=>clock});
  const tabs=[];
  const api={directory,config,logger,tabs,
    get cfg(){return config.store.autoSessionLogger;},
    get clock(){return clock;},
    time(seconds){clock=new Date(2026,11,15,14,32,8,123).getTime()+seconds*1000;return clock;},
    prefix(seconds,pattern=DEFAULT_FORMAT){return timestampPrefix(new Date(new Date(2026,11,15,14,32,8,123).getTime()+seconds*1000),{enabled:true,pattern});},
    add(id='profile',options={}) {
      const tab={profile:{id,name:id+'-'+(++counter),type:'ssh',options:{host:'example.invalid',user:'test',port:22}},session:session(),sessionChanged$:signal(),input$:signal(),resize$:signal()};
      if (options.mirror) { tab.testMirror=new FrameMirror();tab.__createSessionLogTerminal=()=>{const mirror=tab.testMirror;tab.testMirror=new FrameMirror();return mirror;}; }
      config.store.profiles.push(tab.profile);tabs.push(tab);logger.attach(tab);
      const state=logger.active.get(tab);assert(state.recording,'Recorder must create a log');
      tab.testHeader=state.recording.logHeader;tab.testFile=state.outputPath;
      return tab;
    },
    state(tab){return logger.active.get(tab);},
    emit(tab,text){tab.session.output$.next(text);},
    async drain(tab){await logger.active.get(tab).recording?.chain;},
    async frame(tab,lines,raw='output',type='normal') {
      const recording=logger.active.get(tab).recording;
      recording.mirror.frames.push({lines,type});api.emit(tab,raw);await recording.chain;
    },
    async read(tab) {
      const state=logger.active.get(tab);
      if (state.recording) { assert(await logger.persistRecording(state.recording));await state.recording.writer.tail; }
      return fs.readFileSync(state.outputPath||state.lastOutputPath||tab.testFile,'utf8').slice(tab.testHeader.length);
    },
    async stop(tab){const result=await logger.stopCurrentRecording(logger.active.get(tab));assert.equal(result.ok,true);return api.read(tab);},
    async close(){
      for(const tab of tabs) await logger.stopCurrentRecording(logger.active.get(tab));
      logger.ngOnDestroy();
      const resolved=path.resolve(directory),parent=path.resolve(os.tmpdir());
      assert.equal(path.dirname(resolved),parent);assert(path.basename(resolved).startsWith('tabby-timestamp-recorder-'));
      fs.rmSync(resolved,{recursive:true,force:true});
    },
  };
  return api;
}
const tests=[];
const test=(name,run)=>tests.push({name,run});

test('default off, all-on, individual exceptions, new and temporary sessions, all-off and reset on re-enable',async f=>{
  assert.equal(f.cfg.timestampEnabled,false);
  const a=f.add('a'),b=f.add('b');
  f.emit(a,'A0\r\n');f.emit(b,'B0\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:true});
  f.time(1);f.emit(a,'A1\r\n');f.emit(b,'B1\r\n');
  await saveTimestampSettings(f.config,{profileTimestamps:{a:false}});
  const c=f.add('new'),temporary=f.add('');
  f.time(2);f.emit(a,'A2\r\n');f.emit(b,'B2\r\n');f.emit(c,'C2\r\n');f.emit(temporary,'TEMP2\r\n');
  await saveTimestampSettings(f.config,{profileTimestamps:{a:true,b:false}});
  f.time(3);f.emit(a,'A3\r\n');f.emit(b,'B3\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:false});
  assert.deepEqual(f.cfg.profileTimestamps,{});
  f.time(4);f.emit(a,'A4\r\n');f.emit(b,'B4\r\n');f.emit(c,'C4\r\n');f.emit(temporary,'TEMP4\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:true});
  f.time(5);f.emit(a,'A5\r\n');f.emit(b,'B5\r\n');
  assert.equal(await f.stop(a),'A0\r\n'+f.prefix(1)+'A1\r\nA2\r\n'+f.prefix(3)+'A3\r\nA4\r\n'+f.prefix(5)+'A5\r\n');
  assert.equal(await f.stop(b),'B0\r\n'+f.prefix(1)+'B1\r\n'+f.prefix(2)+'B2\r\nB3\r\nB4\r\n'+f.prefix(5)+'B5\r\n');
  assert.equal(await f.stop(c),f.prefix(2)+'C2\r\nC4\r\n');
  assert.equal(await f.stop(temporary),f.prefix(2)+'TEMP2\r\nTEMP4\r\n');
});

test('fallback switches apply at new nonempty lines; old content and half-lines retain their original policy',async f=>{
  const tab=f.add();
  f.emit(tab,'plain');
  f.cfg.timestampEnabled=true;f.time(1);f.emit(tab,' continued\r\nnew');
  f.cfg.profileTimestamps.profile=false;f.time(2);f.emit(tab,' tail\r\nplain2\r\n');
  f.cfg.profileTimestamps.profile=true;f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss';f.time(3);f.emit(tab,'custom\r\n');
  assert.equal(await f.stop(tab),'plain continued\r\n'+f.prefix(1)+'new tail\r\nplain2\r\n'+f.prefix(3,'HH:mm:ss')+'custom\r\n');
});

test('global switch takes effect at new lines in fallback and mirror modes, resetting choices while retaining format',async f=>{
  for (const mirror of [false,true]) {
    f.time(0);f.cfg.timestampEnabled=true;f.cfg.timestampFormat='default';
    f.cfg.profileTimestamps={profile:true,other:false};
    const tab=f.add('profile',{mirror});
    if(mirror) await f.frame(tab,['old'],'old');else f.emit(tab,'old');
    await saveTimestampSettings(f.config,{timestampEnabled:false});
    f.time(1);
    if(mirror) await f.frame(tab,['old tail','bare'],' tail\r\nbare');else f.emit(tab,' tail\r\nbare');
    await saveTimestampSettings(f.config,{timestampFormat:'custom',timestampCustomFormat:'HH:mm:ss'});
    assert.deepEqual(f.cfg.profileTimestamps,{});
    await saveTimestampSettings(f.config,{timestampEnabled:true});
    f.time(2);
    if(mirror) await f.frame(tab,['old tail','bare tail','again'],' tail\r\nagain');else f.emit(tab,' tail\r\nagain\r\n');
    assert.equal(await f.stop(tab),f.prefix(0)+'old tail\r\nbare tail\r\n'+f.prefix(2,'HH:mm:ss')+'again\r\n');
  }
});

test('global saves use committed settings until success and restore the prior value when persistence fails',async f=>{
  f.cfg.timestampEnabled=true;
  f.cfg.profileTimestamps={other:false};
  const tab=f.add();
  let saveStarted=false,settle;
  f.config.save=()=>new Promise(resolve=>{saveStarted=true;settle=resolve;});
  const disable=saveTimestampSettings(f.config,{timestampEnabled:false});
  await until(()=>saveStarted,'pending global disable');
  assert.equal(f.cfg.timestampEnabled,false);
  assert.deepEqual(f.cfg.profileTimestamps,{});
  assert.deepEqual(f.cfg.__timestampPending.profileTimestamps,{other:false});
  assert.equal(Object.keys(f.cfg).includes('__timestampPending'),false);
  f.emit(tab,'DISABLE-PENDING\r\n');
  settle();await disable;f.time(1);f.emit(tab,'DISABLED\r\n');
  saveStarted=false;
  f.config.save=()=>new Promise((resolve,reject)=>{saveStarted=true;settle=reject;});
  const enable=saveTimestampSettings(f.config,{timestampEnabled:true});
  const rejected=assert.rejects(enable,/fixture save failure/);
  await until(()=>saveStarted,'pending global enable');
  f.time(2);f.emit(tab,'ENABLE-PENDING\r\n');
  settle(Error('fixture save failure'));await rejected;
  assert.equal(f.cfg.timestampEnabled,false);assert.equal(f.cfg.__timestampPending,undefined);
  f.time(3);f.emit(tab,'ROLLED-BACK\r\n');
  f.config.save=async()=>{};
  await saveTimestampSettings(f.config,{timestampEnabled:true});
  f.time(4);f.emit(tab,'ENABLED\r\n');
  assert.equal(await f.stop(tab),f.prefix(0)+'DISABLE-PENDING\r\nDISABLED\r\nENABLE-PENDING\r\nROLLED-BACK\r\n'+f.prefix(4)+'ENABLED\r\n');
  assert.deepEqual(f.cfg.profileTimestamps,{});

  delete f.cfg.timestampEnabled;
  f.cfg.profileTimestamps={legacy:true,other:false};
  f.config.save=async()=>{throw Error('legacy save failure');};
  await assert.rejects(saveTimestampSettings(f.config,{timestampEnabled:true}),/legacy save failure/);
  assert.equal(Object.prototype.hasOwnProperty.call(f.cfg,'timestampEnabled'),false,'Failed saves must not introduce a master key in legacy configs');
  assert.deepEqual(f.cfg.profileTimestamps,{legacy:true,other:false});
  const legacy=f.add('legacy');f.emit(legacy,'off\r\n');
  assert.equal(await f.stop(legacy),'off\r\n');
  f.config.save=async()=>{};
  await saveTimestampSettings(f.config,{timestampEnabled:true});
  assert.deepEqual(f.cfg.profileTimestamps,{},'Enabling clears legacy choices even without a saved master key');
});

test('failed all-off restores individual exceptions and the committed master together',async f=>{
  f.cfg.timestampEnabled=true;f.cfg.profileTimestamps={a:false};
  const a=f.add('a'),b=f.add('b');
  let reject;
  f.config.save=()=>new Promise((resolve,no)=>{reject=no;});
  const failed=assert.rejects(saveTimestampSettings(f.config,{timestampEnabled:false}),/no space/);
  await until(()=>!!reject,'pending all-off');
  f.emit(a,'A\r\n');f.emit(b,'B\r\n');
  reject(Error('no space'));await failed;
  assert.equal(f.cfg.timestampEnabled,true);assert.deepEqual(f.cfg.profileTimestamps,{a:false});
  f.time(1);f.emit(a,'A2\r\n');f.emit(b,'B2\r\n');
  assert.equal(await f.stop(a),'A\r\nA2\r\n');
  assert.equal(await f.stop(b),f.prefix(0)+'B\r\n'+f.prefix(1)+'B2\r\n');
});

test('queued output retains its received global setting despite subsequent successful saves',async f=>{
  f.cfg.timestampEnabled=true;
  const tab=f.add(),recording=f.state(tab).recording;
  let release;recording.chain=new Promise(resolve=>release=resolve);
  f.emit(tab,'ON\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:false});f.time(1);f.emit(tab,'OFF\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:true});f.time(2);f.emit(tab,'BACK\r\n');
  f.time(100);release(true);
  assert.equal(await f.stop(tab),f.prefix(0)+'ON\r\nOFF\r\n'+f.prefix(2)+'BACK\r\n');
});

test('global switching reaches every window including prior exceptions without sharing half-line state',async f=>{
  f.cfg.timestampEnabled=true;
  f.cfg.profileTimestamps={shared:true,other:true,disabled:false};
  const a=f.add('shared'),b=f.add('shared'),c=f.add('other'),d=f.add('disabled');
  f.emit(a,'A');f.emit(b,'B\r\n');f.emit(c,'C\r\n');f.emit(d,'D\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:false});f.time(1);
  f.emit(a,' tail\r\nA2\r\n');f.emit(b,'B2\r\n');f.emit(c,'C2\r\n');f.emit(d,'D2\r\n');
  await saveTimestampSettings(f.config,{timestampEnabled:true});f.time(2);
  f.emit(a,'A3\r\n');f.emit(b,'B3\r\n');f.emit(c,'C3\r\n');f.emit(d,'D3\r\n');
  assert.deepEqual(f.cfg.profileTimestamps,{});
  assert.equal(await f.stop(a),f.prefix(0)+'A tail\r\nA2\r\n'+f.prefix(2)+'A3\r\n');
  assert.equal(await f.stop(b),f.prefix(0)+'B\r\nB2\r\n'+f.prefix(2)+'B3\r\n');
  assert.equal(await f.stop(c),f.prefix(0)+'C\r\nC2\r\n'+f.prefix(2)+'C3\r\n');
  assert.equal(await f.stop(d),'D\r\nD2\r\n'+f.prefix(2)+'D3\r\n');
});

test('received settings/time survive queue delay and pending configuration saves',async f=>{
  f.cfg.timestampEnabled=true;
  const tab=f.add(),recording=f.state(tab).recording;
  let release;recording.chain=new Promise(resolve=>release=resolve);
  f.emit(tab,'A\r\n');
  f.time(1);f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss.SSS';f.emit(tab,'B\r\n');
  f.time(2);f.cfg.profileTimestamps.profile=false;f.emit(tab,'C\r\n');
  f.time(100);release(true);await recording.chain;
  assert.equal(await f.read(tab),f.prefix(0)+'A\r\n'+f.prefix(1,'HH:mm:ss.SSS')+'B\r\nC\r\n');
  f.cfg.__timestampPending={timestampEnabled:true,timestampFormat:'default',profileTimestamps:{profile:false}};
  f.cfg.profileTimestamps.profile=true;f.time(3);f.emit(tab,'PENDING\r\n');
  delete f.cfg.__timestampPending;f.time(4);f.emit(tab,'COMMITTED\r\n');
  f.cfg.__timestampPending={timestampEnabled:true,timestampFormat:'custom',timestampCustomFormat:'HH:mm:ss.SSS',profileTimestamps:{profile:true}};
  f.cfg.profileTimestamps.profile=false;f.time(5);f.emit(tab,'ROLLBACK-PENDING\r\n');
  f.cfg.profileTimestamps.profile=true;delete f.cfg.__timestampPending;f.time(6);f.emit(tab,'ROLLED-BACK\r\n');
  const body=await f.stop(tab);
  assert(body.includes('\r\nPENDING\r\n'+f.prefix(4,'HH:mm:ss.SSS')+'COMMITTED\r\n'));
  assert(body.includes(f.prefix(5,'HH:mm:ss.SSS')+'ROLLBACK-PENDING\r\n'+f.prefix(6,'HH:mm:ss.SSS')+'ROLLED-BACK\r\n'));
});

test('UTF-8 split characters retain first-byte context while subsequent lines use the current setting',async f=>{
  f.cfg.timestampEnabled=true;
  const tab=f.add(),emoji=Buffer.from('🙂');
  f.emit(tab,emoji.subarray(0,2));f.time(1);f.cfg.profileTimestamps.profile=false;
  f.emit(tab,Buffer.concat([emoji.subarray(2),Buffer.from('\r\nOFF\r\n')]));
  f.time(2);f.emit(tab,emoji.subarray(0,1));f.time(3);f.cfg.profileTimestamps.profile=true;
  f.emit(tab,Buffer.concat([emoji.subarray(1),Buffer.from('\r\nON\r\n')]));
  f.time(4);for(const byte of Buffer.from('中文🙂é\r\n')) f.emit(tab,Buffer.from([byte]));
  assert.equal(await f.stop(tab),f.prefix(0)+'🙂\r\nOFF\r\n🙂\r\n'+f.prefix(3)+'ON\r\n'+f.prefix(4)+'中文🙂é\r\n');
});

test('POSIX LF and mixed line endings keep fallback timestamps on the first output of each line',async f=>{
  f.cfg.timestampEnabled=true;
  const tab=f.add();
  f.emit(tab,'deploy@host:~$ ');
  f.time(1);f.emit(tab,'pwd\n/home/deploy\n\n');
  f.time(2);f.emit(tab,'完成\r\nok\n');
  assert.equal(await f.stop(tab),f.prefix(0)+'deploy@host:~$ pwd\n'+f.prefix(1)+'/home/deploy\n\n'+f.prefix(2)+'完成\r\n'+f.prefix(2)+'ok\n');
});

test('CRLF boundaries, empty rows, ANSI/OSC, progress returns and incomplete UTF-8 finalization',async f=>{
  f.cfg.timestampEnabled=true;const tab=f.add();
  for(const text of ['\r','\n','\x1b[3','1mRED','\x1b[0m\r','\n\r\n','\x1b]0;HIDDEN','\x07VISIBLE','\r\n10%','\r20%','\r30%\r','\n']) f.emit(tab,text);
  const partial=Buffer.from('中');f.time(2);f.emit(tab,partial.subarray(0,1));f.time(3);
  const body=await f.stop(tab);
  assert.equal(body,'\r\n'+f.prefix(0)+'RED\r\n\r\n'+f.prefix(0)+'VISIBLE\r\n'+f.prefix(0)+'10%\r20%\r30%\r\n'+f.prefix(2)+'�');
  assert(!body.includes('HIDDEN'));assert(!body.includes('\x1b'));
});

test('mirror prefixes survive continuation, toggle changes, redraw, blanks and soft wrapping',async f=>{
  const tab=f.add('profile',{mirror:true});
  await f.frame(tab,['plain'],'plain');
  f.cfg.timestampEnabled=true;f.time(1);await f.frame(tab,['plain tail','new'],' tail\r\nnew');
  f.cfg.profileTimestamps.profile=false;f.time(2);await f.frame(tab,['plain tail','new more','bare'],' more\r\nbare');
  f.cfg.profileTimestamps.profile=true;f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss';f.time(3);
  const final=['plain tail','new more','bare','',{text:'soft',wrapped:false},{text:'wrap',wrapped:true}];
  await f.frame(tab,final,'\r\n\r\nsoftwrap');
  f.time(99);await f.frame(tab,final,'\x1b[0m');
  assert.equal(await f.stop(tab),'plain tail\r\n'+f.prefix(1)+'new more\r\nbare\r\n\r\n'+f.prefix(3,'HH:mm:ss')+'softwrap\r\n');
});

test('alternate-screen redraw retains unchanged timestamps and captures changed rows once',async f=>{
  f.cfg.timestampEnabled=true;const tab=f.add('profile',{mirror:true});
  await f.frame(tab,['PROMPT'],'PROMPT');
  f.time(1);await f.frame(tab,[],'\x1b[?1049h','alternate');
  f.time(2);await f.frame(tab,['HEADER','value=1','FOOTER'],'HEADER\r\nvalue=1\r\nFOOTER','alternate');
  f.time(3);await f.frame(tab,['HEADER','value=2','FOOTER'],'\x1b[HHEADER\r\nvalue=2\r\nFOOTER','alternate');
  f.time(4);await f.frame(tab,['HEADER','value=2','FOOTER'],'\x1b[HHEADER\r\nvalue=2\r\nFOOTER','alternate');
  f.time(5);await f.frame(tab,['PROMPT'],'\x1b[?1049l');
  f.time(6);await f.frame(tab,['PROMPT','AFTER'],'\r\nAFTER');
  const body=await f.stop(tab),lines=body.trimEnd().split('\r\n');
  assert.deepEqual(lines,[f.prefix(0)+'PROMPT',f.prefix(2)+'value=1',f.prefix(2)+'HEADER',f.prefix(3)+'value=2',f.prefix(2)+'FOOTER',f.prefix(6)+'AFTER']);
  assert.equal(f.state(tab).savedTranscript.fallbackMode,false);
});

test('mirror failure preserves serialized prefixes and continues with current-format append-only output',async f=>{
  f.cfg.timestampEnabled=true;const tab=f.add('profile',{mirror:true});
  await f.frame(tab,['OLD'],'OLD');
  f.time(1);f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss';
  const recording=f.state(tab).recording;recording.mirror.frames.push({fail:true});f.emit(tab,'\x1b[31mNEW\x1b[0m\r\n');
  f.time(2);f.cfg.profileTimestamps.profile=false;f.emit(tab,'NEXT\r\n');
  assert.equal(await f.stop(tab),f.prefix(0)+'OLD\r\n'+f.prefix(1,'HH:mm:ss')+'NEW\r\nNEXT\r\n');
  assert.equal(f.state(tab).savedTranscript.fallbackMode,true);
});

test('fallback stop/resume preserves half-line state; a new manual file gets fresh settings',async f=>{
  f.cfg.timestampEnabled=true;const tab=f.add();f.emit(tab,'partial');
  const first=await f.stop(tab),state=f.state(tab),file=state.lastOutputPath,originalHeader=tab.testHeader;
  assert.equal(first,f.prefix(0)+'partial');
  f.cfg.profileTimestamps.profile=false;f.time(1);assert((await f.logger.resume(state,tab)).ok);f.emit(tab,'-continued\r\nplain\r\n');
  assert.equal(await f.stop(tab),f.prefix(0)+'partial-continued\r\nplain\r\n');
  assert.equal((fs.readFileSync(file,'utf8').match(/Session    : /g)||[]).length,1);
  f.time(2);f.cfg.profileTimestamps.profile=true;f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss';
  const newFile=path.join(f.directory,'manual.log');f.logger.electron.dialog={showSaveDialog:async()=>({filePath:newFile})};
  assert((await f.logger.manualStart(state,tab)).ok);tab.testHeader=state.recording.logHeader;f.emit(tab,'manual\r\n');
  assert.equal(await f.stop(tab),f.prefix(2,'HH:mm:ss')+'manual\r\n');assert.equal(state.lastOutputPath,newFile);
  assert.equal(fs.readFileSync(file,'utf8').slice(originalHeader.length),first+'-continued\r\nplain\r\n');
});

test('mirror stop/resume keeps old metadata; reconnect isolates new output and drains old queued events',async f=>{
  f.cfg.timestampEnabled=true;const tab=f.add('profile',{mirror:true});
  await f.frame(tab,['OLD'],'OLD');const oldFile=f.state(tab).outputPath;await f.stop(tab);
  f.time(1);f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss';assert((await f.logger.resume(f.state(tab),tab)).ok);
  await f.frame(tab,['RESUMED'],'RESUMED');assert.equal(await f.read(tab),f.prefix(0)+'OLD\r\n'+f.prefix(1,'HH:mm:ss')+'RESUMED\r\n');
  const oldRecording=f.state(tab).recording;oldRecording.mirror.frames.push({lines:['RESUMED','FINAL'],hold:true});f.time(2);f.emit(tab,'\r\nFINAL');
  await until(()=>!!oldRecording.mirror.release,'held mirror write');
  const release=oldRecording.mirror.release,newSession=session();tab.session=newSession;tab.sessionChanged$.next(newSession);
  f.time(3);await f.frame(tab,['NEW'],'NEW');release();await oldRecording.chain;await until(()=>oldRecording.writer.closed,'old reconnect file closure');
  const oldText=fs.readFileSync(oldFile,'utf8');assert(oldText.includes(f.prefix(2,'HH:mm:ss')+'FINAL'));
  assert.equal(await f.stop(tab),f.prefix(3,'HH:mm:ss')+'NEW\r\n');assert.notEqual(f.state(tab).lastOutputPath,oldFile);
});

test('same-profile windows share policy but keep independent line state and respect another profile exception',async f=>{
  f.cfg.timestampEnabled=true;f.cfg.profileTimestamps.other=false;
  const a=f.add('shared'),b=f.add('shared'),c=f.add('other');
  f.emit(a,'A');f.time(1);f.emit(b,'B\r\n');f.emit(c,'C\r\n');
  f.cfg.profileTimestamps.shared=false;f.time(2);f.emit(a,' tail\r\nA2\r\n');f.emit(b,'B2\r\n');
  assert.equal(await f.stop(a),f.prefix(0)+'A tail\r\nA2\r\n');
  assert.equal(await f.stop(b),f.prefix(1)+'B\r\nB2\r\n');assert.equal(await f.stop(c),'C\r\n');
  assert.notEqual(f.state(a).lastOutputPath,f.state(b).lastOutputPath);
});

test('command audit retains exactly its existing ISO prefix in both recording modes',async f=>{
  f.cfg.timestampEnabled=true;f.cfg.recordCommands=true;
  for(const mirror of [false,true]) {
    const tab=f.add('profile',{mirror});
    if(mirror) await f.frame(tab,['before'],'before');else f.emit(tab,'before\r\n');
    tab.input$.next('whoami\r');await f.drain(tab);
    f.time(1);if(mirror) await f.frame(tab,['before','after'],'\r\nafter');else f.emit(tab,'after\r\n');
    const body=await f.stop(tab),annotation=body.split('\r\n').filter(line=>line.includes('[COMMAND]'));
    assert.equal(annotation.length,1);assert.match(annotation[0],/^\[\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\] \[COMMAND\] whoami$/);
    assert(body.includes(f.prefix(1)+'after'));f.time(0);
  }
});

test('missing timestamp config and explicit disabled remain byte-compatible for body text',async f=>{
  const a=f.add('missing'),b=f.add('disabled');f.cfg.profileTimestamps.disabled=false;
  const content='plain\r\n中文🙂\r\n\r\npartial';f.emit(a,content);f.emit(b,content);
  assert.equal(await f.stop(a),content);assert.equal(await f.stop(b),content);
  f.cfg.timestampEnabled=true;f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH\nmm';
  const c=f.add('bad');f.emit(c,'fallback\r\n');assert.equal(await f.stop(c),f.prefix(0)+'fallback\r\n');
});

test('write failure stops only the affected recording and exposes an error without throwing',async f=>{
  f.cfg.timestampEnabled=true;const a=f.add(),b=f.add();
  const state=f.state(a),recording=state.recording;await recording.writer.tail;
  fs.closeSync(recording.writer.fd);f.emit(a,'CANNOT-WRITE\r\n');
  assert.equal(await recording.chain,false);await until(()=>recording.writer.closed,'failed file closure');
  assert.equal(state.errorCode,'WRITE_LOG_FAILED');assert.equal(state.recording,null);assert.equal(state.stream,null);
  f.emit(a,'AFTER-FAILURE\r\n');f.emit(b,'STILL-WRITING\r\n');
  assert.equal(await f.stop(b),f.prefix(0)+'STILL-WRITING\r\n');
  assert(!fs.readFileSync(a.testFile,'utf8').includes('AFTER-FAILURE'));
});

(async()=>{
  let failed=0;
  for(const {name,run} of tests) {
    const f=fixture();
    try { await run(f);console.log('PASS '+name); }
    catch(error) { failed++;console.error('FAIL '+name+'\n'+error.stack); }
    finally { await f.close(); }
  }
  assert.equal(failed,0,failed+' timestamp recording regressions failed');
  console.log('PASS '+tests.length+' timestamp recording scenarios (real local file writes, deterministic rendered-buffer fixtures)');
})().catch(error=>{console.error(error);process.exitCode=1;});
