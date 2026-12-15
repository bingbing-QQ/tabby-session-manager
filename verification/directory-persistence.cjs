'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),moduleMock={exports:{}},created=[];
vm.runInNewContext(fs.readFileSync(path.join(root,'dist/logging-settings.js'),'utf8'),{module:moduleMock,exports:moduleMock.exports,process,console,setTimeout,clearTimeout,require:name=>name==='fs'?{...fs,mkdirSync:directory=>created.push(directory)}:name.startsWith('./')?require(path.join(root,'dist',name)):require(name)});
const Settings=moduleMock.exports.AutoLoggerSettingsTabComponent,clone=value=>JSON.parse(JSON.stringify(value));
function fixture(){
 const cfg={profileDirectories:{p:'C:/Old',other:'C:/Other'},profileDirectoryKeys:{'server|host|22|ops':'C:/Old','other|host|22|ops':'C:/Other'},profiles:{p:{directory:'C:/Old',name:'server',host:'host',port:22,user:'ops',kept:true}}};
 const config={store:{autoSessionLogger:cfg,profiles:[{id:'p',name:'server',type:'ssh'}]},save:async()=>{}},entry={id:'p',name:'server',host:'host',port:22,user:'ops',directory:'C:/Old'},settings=new Settings(config),writes=[];
 settings.profileEntries=[entry];settings.directoryStore={write:(profile,directory)=>{writes.push({id:profile.id,directory});return true;}};
 return {config,cfg,entry,settings,writes};
}
(async()=>{
 let f=fixture();const first=await f.settings.setProfileDirectory(f.entry,'  C:/New  ');assert.equal(first.recoverySaved,true);assert.equal(f.entry.directory,'C:/New');assert.equal(f.cfg.profileDirectories.p,'C:/New');assert.deepEqual(f.writes,[{id:'p',directory:'C:/New'}]);
 f=fixture();const before=clone(f.cfg);f.config.save=async()=>{throw Error('main save failed');};await assert.rejects(f.settings.setProfileDirectory(f.entry,'C:/Rejected'),/main save failed/);assert.deepEqual(clone(f.cfg),before);assert.equal(f.entry.directory,'C:/Old');assert.equal(f.writes.length,0);
 for(const throws of [false,true]){
  f=fixture();f.settings.directoryStore.write=()=>{if(throws)throw Error('auxiliary write failed');return false;};
  const result=await f.settings.setProfileDirectory(f.entry,'C:/Committed');assert.equal(result.recoverySaved,false);assert.equal(f.cfg.profileDirectories.p,'C:/Committed');assert.equal(f.entry.directory,'C:/Committed');assert.equal(f.settings.directoryWarnings.has('p'),true);
  f.settings.directoryStore.write=()=>true;await f.settings.setProfileDirectory(f.entry,'C:/Recovered');assert.equal(f.settings.directoryWarnings.has('p'),false);
 }
 // Failed saves restore only their own unchanged values. Concurrent entries
 // and edits made to the same profile's other fields must remain intact.
 f=fixture();let rejectSave;f.config.save=()=>new Promise((resolve,reject)=>{rejectSave=reject;});const pending=f.settings.setProfileDirectory(f.entry,'C:/Pending');await new Promise(resolve=>setTimeout(resolve,0));
 f.cfg.profileDirectories.other='C:/OtherChanged';f.cfg.profileDirectories.new='C:/NewProfile';f.cfg.profileDirectoryKeys['new|host|22|ops']='C:/NewProfile';f.cfg.profiles.other={directory:'C:/OtherChanged'};f.cfg.profiles.p.name='renamed-while-saving';f.cfg.profiles.p.extra='preserved';rejectSave(Error('delayed save failed'));await assert.rejects(pending,/delayed save failed/);
 assert.equal(f.cfg.profileDirectories.p,'C:/Old');assert.equal(f.cfg.profileDirectories.other,'C:/OtherChanged');assert.equal(f.cfg.profileDirectories.new,'C:/NewProfile');assert.equal(f.cfg.profileDirectoryKeys['new|host|22|ops'],'C:/NewProfile');assert.equal(f.cfg.profiles.other.directory,'C:/OtherChanged');assert.equal(f.cfg.profiles.p.directory,'C:/Old');assert.equal(f.cfg.profiles.p.name,'renamed-while-saving');assert.equal(f.cfg.profiles.p.extra,'preserved');assert.equal(f.writes.length,0);
 // A second directory operation cannot start until the preceding save settles.
 f=fixture();let releaseSave,calls=0;f.config.save=()=>{calls++;return calls===1?new Promise(resolve=>releaseSave=resolve):Promise.reject(Error('second save failed'));};const firstSave=f.settings.setProfileDirectory(f.entry,'C:/First'),secondSave=f.settings.setProfileDirectory(f.entry,'C:/Second');const rejected=assert.rejects(secondSave,/second save failed/);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);releaseSave();await firstSave;await rejected;assert.equal(f.cfg.profileDirectories.p,'C:/First');assert.equal(f.entry.directory,'C:/First');assert.deepEqual(f.writes,[{id:'p',directory:'C:/First'}]);
 // Detached or destroyed views must never be refreshed by a late scan.
 let updated=0;f.settings.logViews=new Map([[f.entry,{card:{isConnected:true},update:()=>updated++}]]);f.settings.syncLogEntry(f.entry);assert.equal(updated,1);f.settings.destroyed=true;f.settings.syncLogEntry(f.entry);assert.equal(updated,1);
 console.log('PASS directory persistence: authoritative main save, auxiliary failure warnings, rollback, concurrent-entry preservation, serialized writes and destroyed-view guard');
})().catch(error=>{console.error(error);process.exitCode=1;});
