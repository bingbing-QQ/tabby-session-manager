'use strict';
// Optional parser integration: reads the already-installed Tabby XTerm bundle.
// No Tabby process, SSH connection, downloads, or installed-file writes occur.
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..');
const bundlePath=process.env.TABBY_TERMINAL_BUNDLE || path.join(process.env.LOCALAPPDATA || os.homedir(), 'Programs', 'Tabby', 'resources', 'builtin-plugins', 'tabby-terminal', 'dist', 'index.js');
if(!fs.existsSync(bundlePath)) {
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});
  fs.writeFileSync(path.join(root,'artifacts/timestamp-xterm-evidence.json'),JSON.stringify({status:'SKIP',generatedAt:new Date().toISOString(),bundlePath:path.resolve(bundlePath),reason:'Installed Tabby terminal bundle is unavailable',cases:[]},null,2)+'\n');
  console.log('SKIP timestamp-xterm: installed Tabby terminal bundle is unavailable; set TABBY_TERMINAL_BUNDLE to run real-parser checks.');
  process.exit(0);
}
const bundle=fs.readFileSync(bundlePath,'utf8');
const marker=bundle.indexOf('!*** ./node_modules/@xterm/xterm/lib/xterm.js');
assert(marker>=0,'Installed bundle has no identifiable standalone @xterm/xterm module');
const opener='(module) {',start=bundle.indexOf(opener,marker)+opener.length,end=bundle.indexOf('/***/ },',start);
assert(start>marker&&end>start,'Installed XTerm module extraction boundary is invalid');
const source=bundle.slice(start,end),moduleObject={exports:{}};
new Function('module',source)(moduleObject);
const {Terminal}=moduleObject.exports;
assert.equal(typeof Terminal,'function');
const terminalPackage=JSON.parse(fs.readFileSync(path.join(path.dirname(bundlePath),'../package.json'),'utf8'));
const lock=fs.readFileSync(path.join(path.dirname(bundlePath),'../yarn.lock'),'utf8');
const xtermVersion=lock.match(/"@xterm\/xterm@[^\n]+\r?\n\s+version "([^"]+)"/)?.[1]||'unknown';
const {Recorder,defaults}=require('../../dist/logging-core');
const {timestampPrefix,DEFAULT_FORMAT}=require('../../dist/timestamp');
const signal=()=>{const handlers=new Set();return {subscribe(fn){handlers.add(fn);return {unsubscribe:()=>handlers.delete(fn)};},next(value){for(const fn of [...handlers])fn(value);}};};
const base=fs.mkdtempSync(path.join(os.tmpdir(),'tabby-real-xterm-'));
const evidence={status:'RUNNING',generatedAt:new Date().toISOString(),nodeVersion:process.version,bundlePath:path.resolve(bundlePath),terminalPackageVersion:terminalPackage.version,xtermVersion,moduleSha256:crypto.createHash('sha256').update(source).digest('hex'),scope:'Actual XTerm parser in Node + Recorder + local filesystem. No real Tabby UI, Electron, SSH server or renderer interaction.',cases:[]};
let number=0;
async function scenario(name,run,options={}) {
  const directory=path.join(base,String(++number));fs.mkdirSync(directory);
  const cfg=defaults(directory);cfg.defaultDirectory=directory;cfg.profileTimestamps={p:options.enabled!==false};
  const config={store:{autoSessionLogger:cfg},save:async()=>{}};
  const initial=new Date(2026,11,15,14,32,8,123).getTime();let now=initial;
  const logger=new Recorder(config,{},null,{home:directory,appData:directory,host:{},now:()=>now});
  const session={open:true,output$:signal(),destroyed$:signal()},tab={profile:{id:'p',name:'parser',type:'ssh',options:{host:'example.invalid',user:'fixture',port:22}},session,sessionChanged$:signal(),input$:signal(),resize$:signal()};
  tab.__createSessionLogTerminal=()=>new Terminal({cols:options.cols||20,rows:options.rows||6,scrollback:1000000,allowProposedApi:true,convertEol:false});
  logger.attach(tab);const state=logger.active.get(tab),header=state.recording.logHeader,file=state.outputPath,events=[];
  assert(state.recording.mirror instanceof Terminal);
  const f={cfg,logger,tab,state,
    time(seconds){now=initial+seconds*1000;},
    prefix(seconds,pattern=DEFAULT_FORMAT){return timestampPrefix(new Date(initial+seconds*1000),{enabled:true,pattern});},
    async emit(text){events.push({at:now-initial,text:Buffer.isBuffer(text)?text.toString('hex'):text,bytes:Buffer.isBuffer(text)});session.output$.next(text);await state.recording.chain;},
    async body(){assert(await logger.persistRecording(state.recording));return fs.readFileSync(file,'utf8').slice(header.length);},
  };
  try {
    await run(f);
    assert((await logger.stopCurrentRecording(state)).ok);
    const body=fs.readFileSync(file,'utf8').slice(header.length);
    evidence.cases.push({name,status:'PASS',fallback:state.savedTranscript.fallbackMode,events,body});
    console.log('PASS real XTerm '+name);
  } catch(error) {
    evidence.cases.push({name,status:'FAIL',events,error:error.stack});
    throw error;
  } finally {await logger.stopCurrentRecording(state);logger.ngOnDestroy();}
}
(async()=>{
  await scenario('mid-line enable/disable and format changes',async f=>{
    await f.emit('plain');f.cfg.profileTimestamps.p=true;f.time(1);await f.emit(' tail\r\nnew');
    f.cfg.profileTimestamps.p=false;f.time(2);await f.emit(' tail\r\nbare\r\n');
    f.cfg.profileTimestamps.p=true;f.cfg.timestampFormat='custom';f.cfg.timestampCustomFormat='HH:mm:ss.SSS';f.time(3);await f.emit('custom\r\n');
    assert.equal(await f.body(),'plain tail\r\n'+f.prefix(1)+'new tail\r\nbare\r\n'+f.prefix(3,'HH:mm:ss.SSS')+'custom\r\n');
  },{enabled:false});
  await scenario('ANSI color, OSC suppression, CJK/emoji and soft wraps',async f=>{
    await f.emit('\x1b[31mRED\x1b[0m\r');await f.emit('\n\x1b]0;HIDDEN');await f.emit('\x07ab中文');
    f.time(1);for(const byte of Buffer.from('🙂cdEFGH'))await f.emit(Buffer.from([byte]));
    await f.emit('\r\n\r\nDONE\r\n');
    assert.equal(await f.body(),f.prefix(0)+'RED\r\n'+f.prefix(0)+'ab中文🙂cdEFGH\r\n\r\n'+f.prefix(1)+'DONE\r\n');
  },{cols:8});
  await scenario('CR progress updates and unchanged redraw',async f=>{
    await f.emit('10%');f.time(1);await f.emit('\r20%');f.time(2);await f.emit('\r20%');f.time(3);await f.emit('\r\nDONE\r\n');
    assert.equal(await f.body(),f.prefix(0)+'10%\r\n'+f.prefix(1)+'20%\r\n'+f.prefix(3)+'DONE\r\n');
  });
  await scenario('clear screen and home preserves both old and new timestamps',async f=>{
    await f.emit('BEFORE');f.time(1);await f.emit('\x1b[2J\x1b[HAFTER');f.time(2);await f.emit('\x1b[2J\x1b[HAFTER');
    assert.equal(await f.body(),f.prefix(0)+'BEFORE\r\n'+f.prefix(1)+'AFTER\r\n');
  });
  await scenario('alternate buffer redraw and normal return',async f=>{
    await f.emit('PROMPT');f.time(1);await f.emit('\x1b[?1049h\x1b[HHEADER\r\nvalue=1\r\nFOOTER');
    f.time(2);await f.emit('\x1b[HHEADER\r\nvalue=2\r\nFOOTER');f.time(3);await f.emit('\x1b[HHEADER\r\nvalue=2\r\nFOOTER');
    f.time(4);await f.emit('\x1b[?1049lAFTER\r\n');
    assert.deepEqual((await f.body()).split('\r\n').filter(Boolean),[f.prefix(0)+'PROMPT',f.prefix(1)+'value=1',f.prefix(1)+'HEADER',f.prefix(2)+'value=2',f.prefix(1)+'FOOTER',f.prefix(4)+'AFTER']);
    assert.equal(f.state.recording.fallbackMode,false);
  });
  await scenario('single-event alternate overflow falls back without losing text or prefixes',async f=>{
    await f.emit('PROMPT');f.time(1);const lines=Array.from({length:8},(_,index)=>'ALT-'+(index+1));
    await f.emit('\x1b[?1049h\x1b[H'+lines.join('\r\n')+'\x1b[?1049l');f.time(2);await f.emit('\r\nEND\r\n');
    const body=await f.body();assert.equal(f.state.recording.fallbackMode,true);assert(body.startsWith(f.prefix(0)+'PROMPT\r\n'));
    for(const line of lines)assert.equal(body.split('\r\n').filter(value=>value===f.prefix(1)+line).length,1,line);
    assert(body.endsWith(f.prefix(2)+'END\r\n'));assert(!body.includes('\x1b'));
  },{rows:3});
  for(const failure of ['write','fsync','close'])await scenario(failure+' failure resumes append-only without overwriting durable history',async f=>{
    await f.emit('BEFORE-NORMAL-STOP\r\n');await f.body();
    assert((await f.logger.stopCurrentRecording(f.state)).ok);
    assert((await f.logger.resume(f.state,f.tab)).ok);
    f.time(1);await f.emit('DURABLE-AFTER-NORMAL-RESUME\r\n');await f.body();
    const file=f.state.outputPath,recording=f.state.recording,fd=recording.writer.fd,original=fs[failure];
    const durable=fs.readFileSync(file);
    let injected=false;
    fs[failure]=function(target,...args){
      if(target!==fd||injected)return original.call(fs,target,...args);
      injected=true;const callback=args.at(-1),error=Object.assign(new Error('Injected local '+failure+' failure'),{code:'EIO'});
      if(failure==='close')return original.call(fs,target,closeError=>callback(closeError||error));
      queueMicrotask(()=>callback(error));
    };
    try{
      if(failure==='write'){f.time(2);await f.emit('UNCOMMITTED-OUTPUT\r\n');assert.equal(await f.logger.persistRecording(recording),false);}
      else if(failure==='fsync')assert.equal(await recording.writer.flush(),false);
      else assert.equal((await f.logger.stopCurrentRecording(f.state)).ok,false);
    }finally{fs[failure]=original;}
    assert(injected);assert.equal(f.state.errorCode,'WRITE_LOG_FAILED');
    assert.deepEqual(fs.readFileSync(file),durable);
    assert((await f.logger.resume(f.state,f.tab)).ok);
    assert.equal(f.state.recording.mirror,null);assert.equal(f.state.recording.fallbackMode,true);
    assert.deepEqual(fs.readFileSync(file),durable,'Resume cannot rewrite or duplicate prior bytes');
    f.time(3);await f.emit('\x1b[32mAFTER-RECOVERY\x1b[0m\r\n');
    const body=await f.body(),after=fs.readFileSync(file);
    assert.deepEqual(after.subarray(0,durable.length),durable);
    assert(body.endsWith(f.prefix(3)+'AFTER-RECOVERY\r\n'));
    assert.equal(after.toString().split('Session    : parser').length-1,1);
    assert.equal(recording.failureCleaned,true);assert.equal(recording.persistTimer,null);
  });
  console.log('PASS '+evidence.cases.length+' actual XTerm '+xtermVersion+' parser scenarios; see artifacts/timestamp-xterm-evidence.json');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  evidence.status=process.exitCode?'FAIL':'PASS';
  fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});fs.writeFileSync(path.join(root,'artifacts/timestamp-xterm-evidence.json'),JSON.stringify(evidence,null,2)+'\n');
  const resolved=path.resolve(base);assert.equal(path.dirname(resolved),path.resolve(os.tmpdir()));assert(path.basename(resolved).startsWith('tabby-real-xterm-'));fs.rmSync(resolved,{recursive:true,force:true});
});
