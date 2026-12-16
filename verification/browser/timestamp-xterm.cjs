'use strict';
// CI requires the pinned npm package. Local runs can independently exercise
// the parser from a Tabby installation without opening Tabby or connecting SSH.
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..');
const packaged=process.env.TABBY_USE_PACKAGED_XTERM==='1';
const evidenceFile=path.join(root,'artifacts','timestamp-xterm-evidence.json');
const evidence={
  status:'RUNNING',generatedAt:new Date().toISOString(),nodeVersion:process.version,platform:process.platform,
  source:packaged?'npm:@xterm/xterm':'tabby-terminal-bundle',
  scope:'Actual XTerm parser in Node + Recorder + local filesystem. No real Tabby UI, Electron, SSH server or renderer interaction.',
  cases:[],
};
function saveEvidence() {
  fs.mkdirSync(path.dirname(evidenceFile),{recursive:true});
  fs.writeFileSync(evidenceFile,JSON.stringify(evidence,null,2)+'\n');
}

function packagedParser() {
  // Do not silently fall back to a global dependency, another install, or a skipped test.
  const directory=path.join(root,'node_modules','@xterm','xterm');
  const metadata=path.join(directory,'package.json');
  if(!fs.existsSync(metadata))throw Error('TABBY_USE_PACKAGED_XTERM=1 requires @xterm/xterm. Install the project dev dependencies with npm ci.');
  const pkg=JSON.parse(fs.readFileSync(metadata,'utf8'));
  const expected=require('../../package.json').devDependencies['@xterm/xterm'];
  assert.equal(pkg.name,'@xterm/xterm');
  assert.equal(pkg.version,expected,'Installed @xterm/xterm must match the pinned development dependency');
  const file=require.resolve(directory);
  evidence.xtermVersion=pkg.version;
  evidence.moduleSha256=crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  return require(file).Terminal;
}

function installedParser() {
  const resourceRoots={
    win32:process.env.LOCALAPPDATA ? [path.join(process.env.LOCALAPPDATA,'Programs','Tabby','resources')] : [],
    darwin:['/Applications/Tabby.app/Contents/Resources'],
    linux:['/opt/Tabby/resources','/opt/tabby/resources'],
  };
  const bundlePath=process.env.TABBY_TERMINAL_BUNDLE || (resourceRoots[process.platform] || [])
    .map(resources=>path.join(resources,'builtin-plugins','tabby-terminal','dist','index.js'))
    .find(file=>fs.existsSync(file));
  if(!bundlePath || !fs.existsSync(bundlePath)) {
    evidence.status='SKIP';
    evidence.reason='Installed Tabby terminal bundle is unavailable';
    return null;
  }
  const bundle=fs.readFileSync(bundlePath,'utf8');
  const marker=bundle.indexOf('!*** ./node_modules/@xterm/xterm/lib/xterm.js');
  assert(marker>=0,'Installed bundle has no identifiable standalone @xterm/xterm module');
  const opener='(module) {',start=bundle.indexOf(opener,marker)+opener.length,end=bundle.indexOf('/***/ },',start);
  assert(start>marker&&end>start,'Installed XTerm module extraction boundary is invalid');
  const source=bundle.slice(start,end),moduleObject={exports:{}};
  new Function('module',source)(moduleObject);
  // Some desktop packages omit their build-time metadata.
  const metadata=filename=>path.join(path.dirname(bundlePath),'..',filename);
  const terminalPackage=fs.existsSync(metadata('package.json')) ? JSON.parse(fs.readFileSync(metadata('package.json'),'utf8')) : {};
  const lock=fs.existsSync(metadata('yarn.lock')) ? fs.readFileSync(metadata('yarn.lock'),'utf8') : '';
  evidence.terminalPackageVersion=terminalPackage.version || 'unknown';
  evidence.xtermVersion=lock.match(/"@xterm\/xterm@[^\n]+\r?\n\s+version "([^"]+)"/)?.[1]||'unknown';
  evidence.moduleSha256=crypto.createHash('sha256').update(source).digest('hex');
  return moduleObject.exports.Terminal;
}

let Terminal;
try {
  Terminal=packaged?packagedParser():installedParser();
  if(evidence.status!=='SKIP')assert.equal(typeof Terminal,'function');
} catch(error) {
  evidence.status='FAIL';
  evidence.reason='Cannot load the selected XTerm parser';
  saveEvidence();
  throw error;
}
saveEvidence();
if(evidence.status==='SKIP'){
  console.log('SKIP timestamp-xterm: set TABBY_TERMINAL_BUNDLE to a local Tabby bundle or TABBY_USE_PACKAGED_XTERM=1 for the npm parser.');
  process.exit(0);
}
console.log('Testing '+evidence.source+' '+evidence.xtermVersion+' on '+evidence.platform);
const {Recorder,defaults}=require('../../dist/logging-core');
const {timestampPrefix,DEFAULT_FORMAT}=require('../../dist/timestamp');
const {saveTimestampSettings}=require('../../dist/timestamp-config');
const signal=()=>{const handlers=new Set();return {subscribe(fn){handlers.add(fn);return {unsubscribe:()=>handlers.delete(fn)};},next(value){for(const fn of [...handlers])fn(value);}};};
const base=fs.mkdtempSync(path.join(os.tmpdir(),'tabby-real-xterm-'));
let number=0;
async function scenario(name,run,options={}) {
  const directory=path.join(base,String(++number));fs.mkdirSync(directory);
  const cfg=defaults(directory);cfg.defaultDirectory=directory;
  const config={store:{autoSessionLogger:cfg},save:async()=>{}};
  assert.equal(cfg.timestampEnabled,false);
  if(options.enabled!==false)await saveTimestampSettings(config,{timestampEnabled:true});
  const initial=new Date(2026,11,15,14,32,8,123).getTime();let now=initial;
  const logger=new Recorder(config,{},null,{home:directory,appData:directory,host:{},now:()=>now});
  const session={open:true,output$:signal(),destroyed$:signal()},tab={profile:{id:'p',name:'parser',type:'ssh',options:{host:'example.invalid',user:'fixture',port:22}},session,sessionChanged$:signal(),input$:signal(),resize$:signal()};
  tab.__createSessionLogTerminal=()=>new Terminal({cols:options.cols||20,rows:options.rows||6,scrollback:1000000,allowProposedApi:true,convertEol:false});
  logger.attach(tab);const state=logger.active.get(tab),header=state.recording.logHeader,file=state.outputPath,events=[];
  assert(state.recording.mirror instanceof Terminal);
  const f={cfg,logger,tab,state,
    save:patch=>saveTimestampSettings(config,patch),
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
    await f.emit('plain');await f.save({timestampEnabled:true});f.time(1);await f.emit(' tail\r\nnew');
    await f.save({profileTimestamps:{p:false}});f.time(2);await f.emit(' tail\r\nbare\r\n');
    await f.save({profileTimestamps:{p:true},timestampFormat:'custom',timestampCustomFormat:'HH:mm:ss.SSS'});
    f.time(3);await f.emit('custom');
    await f.save({timestampEnabled:false});f.time(4);await f.emit(' tail\r\noff\r\n');
    await f.save({timestampEnabled:true});f.time(5);await f.emit('again\r\n');
    assert.equal(await f.body(),'plain tail\r\n'+f.prefix(1)+'new tail\r\nbare\r\n'+f.prefix(3,'HH:mm:ss.SSS')+'custom tail\r\noff\r\n'+f.prefix(5,'HH:mm:ss.SSS')+'again\r\n');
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
    // Row 4 is outside the scrolling region. Both writes queue in the same turn
    // and share a timestamp, but X must be recorded before Y overwrites it.
    f.tab.resize$.next({columns:30,rows:4});await f.state.recording.chain;
    f.time(3);await f.emit('\x1b[2J\x1b[HA\r\nB\r\nC\r\n');
    await f.emit('\x1b[1;3r\x1b[4;1H');
    f.time(4);await Promise.all([f.emit('X\r\n'),f.emit('Y\r\n')]);
    const {mirror,fallbackMode}=f.state.recording;
    assert.equal(fallbackMode,false);assert.equal(mirror.rows,4);
    assert.equal(mirror.buffer.active.type,'normal');
    assert.equal(mirror.buffer.active.getLine(3).translateToString(true),'Y');
    const lines=(await f.body()).split('\r\n').filter(Boolean);
    assert.deepEqual(lines.filter(line=>line.startsWith(f.prefix(4))),[f.prefix(4)+'X',f.prefix(4)+'Y']);
    assert.deepEqual(lines.filter(line=>!line.startsWith(f.prefix(4))),[f.prefix(0)+'BEFORE',f.prefix(1)+'AFTER',f.prefix(3)+'A',f.prefix(3)+'B',f.prefix(3)+'C']);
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
  await scenario('view at prompt after fragmented, wrapped output preserves the click boundary',async f=>{
    const {recording,outputPath,sessionKey}=f.state,buffer=recording.mirror.buffer.active;
    f.cfg.recordCommands=true;
    await f.emit('PS> run\r\n');
    f.tab.input$.next('run\r');
    const before=await f.body();
    assert.equal(before.split('\r\n')[0],f.prefix(0)+'PS> run');
    assert.match(before.slice(before.indexOf('\r\n')+2),/^\[\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z\] \[COMMAND\] run\r\n$/);

    // Count physical row reads, not elapsed time. Each fragment should only
    // revisit the viewport plus the wrapped line crossing into scrollback.
    const getLine=buffer.getLine,tmpdir=os.tmpdir,views=[],queued=[];
    let reads=0,expected=recording.logHeader+before;
    buffer.getLine=function(...args){reads++;return getLine.apply(this,args);};
    os.tmpdir=()=>path.dirname(outputPath);
    f.logger.electron.shell={openPath:async file=>{views.push(file);return '';}};
    try{
      const count=64;
      for(let i=0;i<count;i++){
        f.time(i+1);
        const prefix=i<=20||i>40?f.prefix(i+1):'';
        queued.push(f.emit('\x1b[32mrow-'+i+'-'));
        // Settings change mid-line while earlier fragments are still queued.
        if(i===20||i===40)await f.save({timestampEnabled:i===40});
        f.time(i+2);
        queued.push(f.emit('wrapped-output\x1b[0m\r'),f.emit('\n'));
        expected+=prefix+'row-'+i+'-wrapped-output\r\n';
      }
      f.time(70);queued.push(f.emit('\x1b[?25hPS>'));
      const view=()=>f.logger.bridge.logView({id:f.tab.profile.id},sessionKey);
      // Click as soon as the stream stops, without draining the parser first.
      const first=view();
      f.time(71);queued.push(f.emit(' next\r\nFOLLOW-UP\r\n'));
      await Promise.all(queued);
      assert((await first).ok);assert.equal(views.length,1);
      assert.equal(recording.fallbackMode,false);
      assert(buffer.baseY>count,'Narrow terminal should produce soft wraps');
      assert(reads>0&&reads<=queued.length*12,'Unexpected physical row reads: '+reads);
      const snapshot=expected+f.prefix(70)+'PS>\r\n';
      const live=expected+f.prefix(70)+'PS> next\r\n'+f.prefix(71)+'FOLLOW-UP\r\n';
      assert.equal(fs.readFileSync(views[0],'utf8'),snapshot);
      assert((await view()).ok);assert.equal(views.length,2);
      assert.notEqual(views[0],views[1]);assert(!views.includes(outputPath));
      assert.equal(fs.readFileSync(views[1],'utf8'),live);
      assert.equal(fs.readFileSync(outputPath,'utf8'),live);
      assert.equal(fs.readFileSync(views[0],'utf8'),snapshot);
    }finally{os.tmpdir=tmpdir;buffer.getLine=getLine;}
  },{cols:9,rows:4});
  console.log('PASS '+evidence.cases.length+' actual XTerm '+evidence.xtermVersion+' parser scenarios ('+evidence.source+'). See artifacts/timestamp-xterm-evidence.json');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  evidence.status=process.exitCode?'FAIL':'PASS';
  saveEvidence();
  const resolved=path.resolve(base);assert.equal(path.dirname(resolved),path.resolve(os.tmpdir()));assert(path.basename(resolved).startsWith('tabby-real-xterm-'));fs.rmSync(resolved,{recursive:true,force:true});
});
