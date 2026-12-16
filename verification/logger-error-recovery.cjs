'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),vm=require('vm'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),input=process.env.TABBY_LOGGER_SOURCE?path.join(root,'src/logger/logging-core.js'):path.join(root,'dist/logging-core.js');
const faults={current:null},closeCalls=new Map();
function injectedError(){const error=new Error('Injected local I/O failure');error.code='EIO';return error;}
const disk={...fs,
  write(fd,buffer,offset,length,position,callback){
    const fault=faults.current;
    if(fault?.fd===fd&&['write','partialWrite'].includes(fault.kind)){
      if(fault.kind==='partialWrite'&&!fault.partialDone){fault.partialDone=true;return fs.write(fd,buffer,offset,Math.min(fault.partialBytes||8,length),position,callback);}
      faults.current=null;queueMicrotask(()=>callback(injectedError()));return;
    }
    return fs.write(fd,buffer,offset,length,position,callback);
  },
  fsync(fd,callback){if(faults.current?.fd===fd&&faults.current.kind==='fsync'){faults.current=null;queueMicrotask(()=>callback(injectedError()));return;}return fs.fsync(fd,callback);},
  close(fd,callback){
    closeCalls.set(fd,(closeCalls.get(fd)||0)+1);
    if(faults.closeGate?.fd===fd){const gate=faults.closeGate;faults.closeGate=null;return fs.close(fd,error=>{gate.release=()=>callback(error);});}
    if(faults.current?.fd===fd&&faults.current.kind==='close'){faults.current=null;return fs.close(fd,error=>callback(error||injectedError()));}
    return fs.close(fd,callback);
  },
};
const moduleObject={exports:{}};
vm.runInNewContext(fs.readFileSync(input,'utf8'),{module:moduleObject,exports:moduleObject.exports,process,console,setTimeout,clearTimeout,Uint8Array,require:name=>{
  if(name==='fs')return disk;
  if(name.startsWith('./'))return require(path.join(root,'dist',name));
  return require(name);
}},{filename:input});
const {Recorder,defaults,OrderedLogFile}=moduleObject.exports;
const signal=()=>{const handlers=new Set();return {subscribe(fn){handlers.add(fn);return {unsubscribe:()=>handlers.delete(fn)};},next(value){for(const fn of [...handlers])fn(value);},get count(){return handlers.size;}};};
const buffer=lines=>({type:'normal',length:lines.length,baseY:0,cursorY:Math.max(0,lines.length-1),getLine:index=>lines[index]===undefined?undefined:{isWrapped:false,translateToString:()=>lines[index]}});
class FrameMirror {
  constructor(){this.options={scrollback:1000000};this.rows=24;this.frames=[];this.buffer={normal:buffer([])};this.buffer.active=this.buffer.normal;const observable={onTrim:()=>({dispose(){}})};this._core={_bufferService:{buffers:{normal:{lines:observable},alt:{lines:observable}}}};}
  write(_text,done){this.buffer.normal=buffer(this.frames.shift()||[]);this.buffer.active=this.buffer.normal;done();}
  dispose(){this.disposals=(this.disposals||0)+1;}
}
const base=fs.mkdtempSync(path.join(os.tmpdir(),'tabby-recovery-regression-'));let cases=0;
function fixture(mirror){
  const directory=fs.mkdtempSync(path.join(base,mirror?'mirror-':'fallback-')),cfg=defaults(directory);cfg.defaultDirectory=directory;cfg.timestampEnabled=true;cfg.profileTimestamps={p:true};
  let now=new Date(2026,11,15,14,32,8).getTime();
  const logger=new Recorder({store:{autoSessionLogger:cfg},save:async()=>{}},{},null,{home:directory,appData:directory,host:{},now:()=>now});
  const tab={profile:{id:'p',name:'recovery',type:'ssh',options:{host:'example.invalid'}},session:{open:true,output$:signal(),destroyed$:signal()},sessionChanged$:signal(),input$:signal(),resize$:signal()};
  if(mirror)tab.__createSessionLogTerminal=()=>new FrameMirror();
  logger.attach(tab);const state=logger.active.get(tab),file=state.outputPath;
  return {logger,tab,state,file,cfg,
    time(seconds){now=new Date(2026,11,15,14,32,8).getTime()+seconds*1000;},
    async emit(text,lines){const recording=state.recording;assert(recording);if(recording.mirror)recording.mirror.frames.push(lines||[text.replace(/\r?\n$/,'')]);tab.session.output$.next(text);await recording.chain;},
    async persist(){assert.equal(await logger.persistRecording(state.recording),true);},
    read(){return fs.readFileSync(file);},
    async close(){faults.current=null;await logger.stopCurrentRecording(state);if(state.failedRecovery)await state.failedRecovery.cleanup;logger.ngOnDestroy();},
  };
}
async function induce(f,kind){
  const recording=f.state.recording,mirror=recording.mirror,fd=recording.writer.fd,closesBefore=closeCalls.get(fd)||0;
  await recording.writer.tail;
  faults.current={fd,kind,partialBytes:fs.fstatSync(fd).size+5};
  if(kind==='close')assert.equal((await f.logger.stopCurrentRecording(f.state)).ok,false);
  else if(kind==='fsync')assert.equal(await recording.writer.flush(),false);
  else{
    await f.emit('FAILED-WRITE\r\n',['NEW-INCOMPLETE-SNAPSHOT']);
    if(mirror)assert.equal(await f.logger.persistRecording(recording),false);
  }
  assert.equal(faults.current,null,'Fault must reach the requested I/O boundary');
  assert.equal(f.state.errorCode,'WRITE_LOG_FAILED');assert.equal(f.state.recording,null);assert.equal(f.state.stream,null);
  assert.equal(f.state.savedTranscript,null,'An old successful stop snapshot must not survive the newer failed recording');
  const recovery=f.state.failedRecovery;assert(recovery);await recovery.cleanup;
  assert.equal(recording.writer.closed,true);assert.equal(recording.persistTimer,null);assert.equal(recording.mirror,null);assert.equal(recording.failureCleaned,true);
  assert.equal(f.tab.session.output$.count,0);assert.equal(f.tab.input$.count,0);assert.equal(f.tab.resize$.count,0);
  if(mirror)assert(mirror.disposals>=1);
  assert.equal((closeCalls.get(fd)||0)-closesBefore,1,'Each old descriptor is closed exactly once, including close failures');
  return f.read();
}
async function recover(f,existing,suffix='AFTER-RESUME\r\n'){
  assert.equal((await f.logger.resume(f.state,f.tab)).ok,true);
  assert.equal(f.state.outputPath,f.file);assert.equal(f.state.recording.mirror,null);assert.equal(f.state.recording.fallbackMode,true);
  assert.deepEqual(f.read(),existing,'Opening recovery does not rewrite any existing bytes or append a duplicate header');
  f.time(5);await f.emit(suffix);await f.persist();
  const content=f.read();assert.deepEqual(content.subarray(0,existing.length),existing,'Recovery must append without replacing/truncating the existing file');
  assert.equal(content.toString().split('Session    : recovery').length-1,1,'Recovery must not duplicate the original header');
  return content;
}
(async()=>{
  for(const mirror of [false,true]){
    const normal=fixture(mirror);
    try{
      await normal.emit('NORMAL-BEFORE\r\n',['NORMAL-BEFORE']);await normal.persist();
      assert.equal((await normal.logger.stopCurrentRecording(normal.state)).ok,true);
      const before=normal.read();assert.equal((await normal.logger.resume(normal.state,normal.tab)).ok,true);
      normal.time(1);await normal.emit('NORMAL-AFTER\r\n',['NORMAL-AFTER']);await normal.persist();
      assert(normal.read().includes(Buffer.from('NORMAL-BEFORE')));assert(normal.read().includes(Buffer.from('NORMAL-AFTER')));assert(normal.read().length>before.length);
      cases++;
    }finally{await normal.close();}
    for(const kind of ['write','fsync','close']){
      const f=fixture(mirror);
      try{
        await f.emit('DURABLE-OLD\r\n',['DURABLE-OLD']);await f.persist();
        // Leave an older normal stop snapshot, then write newer durable data.
        assert.equal((await f.logger.stopCurrentRecording(f.state)).ok,true);
        assert.equal((await f.logger.resume(f.state,f.tab)).ok,true);
        f.time(1);await f.emit('DURABLE-NEW\r\n',['DURABLE-NEW']);await f.persist();
        const beforeFault=f.read(),existing=await induce(f,kind);
        if(kind!=='close')assert.deepEqual(existing,beforeFault);
        const recovered=await recover(f,existing);assert(recovered.includes(Buffer.from('DURABLE-NEW')));
        assert(recovered.toString().includes('[2026-12-15 14:32:13] AFTER-RESUME'));
        // A second I/O failure must retain the already recovered bytes too.
        const second=await induce(f,'write');await recover(f,second,'AFTER-SECOND-RECOVERY\r\n');
        assert.equal((await f.logger.stopCurrentRecording(f.state)).ok,true);
        const paused=f.read();assert.equal((await f.logger.resume(f.state,f.tab)).ok,true);await f.emit('NORMAL-AFTER-RECOVERY\r\n');await f.persist();assert.deepEqual(f.read().subarray(0,paused.length),paused);
        cases++;
      }finally{await f.close();}
    }
  }
  const partial=fixture(true);
  try{await partial.emit('ORIGINAL-LONG-OUTPUT\r\n',['ORIGINAL-LONG-OUTPUT']);await partial.persist();const before=partial.read(),existing=await induce(partial,'partialWrite');assert.notDeepEqual(existing,before,'The fixture must exercise a real partial mutation before I/O failure');await recover(partial,existing);cases++;}finally{await partial.close();}
  const half=fixture(false);
  try{
    await half.emit('HALF');await half.persist();const existing=await induce(half,'fsync');
    half.cfg.timestampFormat='custom';half.cfg.timestampCustomFormat='HH:mm:ss';
    const body=(await recover(half,existing,'-CONTINUED\r\nNEXT\r\n')).toString();
    assert(body.includes('[2026-12-15 14:32:08] HALF-CONTINUED\r\n[14:32:13] NEXT\r\n'));
    assert(!body.includes('HALF['),'Recovery must not put a second timestamp in an existing half-line');cases++;
  }finally{await half.close();}
  // Concurrent close callers cannot close a descriptor that was already closed
  // and subsequently reused by a new writer.
  const closeFile=path.join(base,'close-once.log'),fd=fs.openSync(closeFile,'wx'),writer=new OrderedLogFile(fd,closeFile,0,()=>{});
  await writer.append('preserve');const beforeClose=closeCalls.get(fd)||0;faults.current={fd,kind:'close'};
  const firstClose=writer.close(),secondClose=writer.close();assert.equal(firstClose,secondClose);assert.equal(await firstClose,false);
  const otherFd=fs.openSync(path.join(base,'other.log'),'wx');await writer.close();assert.equal((closeCalls.get(fd)||0)-beforeClose,1);fs.writeSync(otherFd,'still-open');fs.closeSync(otherFd);cases++;
  const concurrent=fixture(true);
  let secondary;
  try{
    await concurrent.emit('OLD-SESSION\r\n',['OLD-SESSION']);await concurrent.persist();
    secondary={profile:{id:'other',name:'unaffected',type:'ssh',options:{host:'example.invalid'}},session:{open:true,output$:signal(),destroyed$:signal()},sessionChanged$:signal()};
    concurrent.logger.attach(secondary);const secondState=concurrent.logger.active.get(secondary),secondFile=secondState.outputPath;
    secondary.session.output$.next('OTHER-BEFORE\r\n');await secondState.recording.chain;assert(await concurrent.logger.persistRecording(secondState.recording));
    const oldRecording=concurrent.state.recording,oldFd=oldRecording.writer.fd,gate={fd:oldFd};faults.closeGate=gate;faults.current={fd:oldFd,kind:'write'};
    await concurrent.emit('FAILED-WRITE\r\n',['OLD-SESSION','FAILED-WRITE']);assert.equal(await concurrent.logger.persistRecording(oldRecording),false);
    for(let attempt=0;attempt<1000&&!gate.release;attempt++)await new Promise(resolve=>setImmediate(resolve));assert(gate.release);
    const oldBytes=concurrent.read();let resumed=false;
    const pendingResume=concurrent.logger.resume(concurrent.state,concurrent.tab).then(result=>{resumed=true;return result;});
    await new Promise(resolve=>setImmediate(resolve));assert.equal(resumed,false,'Resume waits for old close completion');
    // Another window remains independent while the old close is held.
    secondary.session.output$.next('OTHER-DURING-CLEANUP\r\n');await secondState.recording.chain;assert(await concurrent.logger.persistRecording(secondState.recording));
    // Reconnect while the previous file descriptor has closed but its callback
    // is held. The OS may reuse that descriptor for the new session's file.
    const nextSession={open:true,output$:signal(),destroyed$:signal()};concurrent.tab.session=nextSession;concurrent.tab.sessionChanged$.next(nextSession);
    const newFile=concurrent.state.outputPath;assert(newFile&&newFile!==concurrent.file);
    gate.release();assert.equal((await pendingResume).code,'SESSION_CHANGED');await oldRecording.failureCleanup;
    await concurrent.emit('NEW-SESSION-ONLY\r\n',['NEW-SESSION-ONLY']);assert(await concurrent.logger.persistRecording(concurrent.state.recording));
    const newBytes=fs.readFileSync(newFile,'utf8'),otherBytes=fs.readFileSync(secondFile,'utf8');
    assert(newBytes.includes('NEW-SESSION-ONLY'));assert(!newBytes.includes('OLD-SESSION'));assert(!newBytes.includes('FAILED-WRITE'));assert.equal(concurrent.state.errorCode,'');
    assert(otherBytes.includes('OTHER-BEFORE'));assert(otherBytes.includes('OTHER-DURING-CLEANUP'));assert.equal(secondState.errorCode,'');
    assert.deepEqual(concurrent.read(),oldBytes,'Stale recovery cannot modify the previous file after reconnect');
    assert.equal(oldRecording.persistTimer,null);assert.equal(oldRecording.mirror,null);cases++;
  }finally{if(secondary){await concurrent.logger.stopCurrentRecording(concurrent.logger.active.get(secondary));concurrent.logger.detach(secondary);}await concurrent.close();}
  const directory=fixture(false);
  try{
    await directory.logger.stopCurrentRecording(directory.state);const configured=path.join(base,'configured-logs');let opened;
    directory.logger.directoryStore.directory=()=>configured;directory.logger.openLocalPath=async value=>{opened=value;return {ok:true};};
    directory.state.lastOutputPath=null;
    assert.equal((await directory.logger.bridge.openSessionDirectory(directory.tab.profile,directory.state.sessionKey)).ok,true);assert.equal(opened,configured);
    directory.state.lastOutputPath=directory.file;await directory.logger.bridge.openSessionDirectory(directory.tab.profile,directory.state.sessionKey);assert.equal(opened,path.dirname(directory.file));cases++;
  }finally{await directory.close();}
  console.log('PASS '+cases+' logger recovery cases: mirror/fallback write/fsync/close failures, repeated failures, stale snapshots, partial writes, half-line timestamps, normal stop/resume, one-time close, delayed cleanup/reconnect, independent windows and exact directories');
})().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{
  faults.current=null;const resolved=path.resolve(base);assert.equal(path.dirname(resolved),path.resolve(os.tmpdir()));assert(path.basename(resolved).startsWith('tabby-recovery-regression-'));fs.rmSync(resolved,{recursive:true,force:true});
});
