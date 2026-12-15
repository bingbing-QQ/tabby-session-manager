'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..'),moduleMock={exports:{}},created=[];
vm.runInNewContext(fs.readFileSync(path.join(root,'dist/logging-settings.js'),'utf8'),{module:moduleMock,exports:moduleMock.exports,process,console,setTimeout,clearTimeout,require:name=>name==='fs'?{...fs,mkdirSync:directory=>created.push(directory)}:name.startsWith('./')?require(path.join(root,'dist',name)):require(name)});
const Settings=moduleMock.exports.AutoLoggerSettingsTabComponent,clone=value=>JSON.parse(JSON.stringify(value));
// Use a native absolute path with spaces and Unicode. Directory creation is mocked.
const dir=name=>path.join(root,'scratch-logs','日志 测试',name);
function fixture(){
 const cfg={profileDirectories:{p:dir('Old'),other:dir('Other')},profileDirectoryKeys:{'server|host|22|ops':dir('Old'),'other|host|22|ops':dir('Other')},profiles:{p:{directory:dir('Old'),name:'server',host:'host',port:22,user:'ops',kept:true}}};
 const config={store:{autoSessionLogger:cfg,profiles:[{id:'p',name:'server',type:'ssh'}]},save:async()=>{}},entry={id:'p',name:'server',host:'host',port:22,user:'ops',directory:dir('Old')},settings=new Settings(config),writes=[];
 settings.profileEntries=[entry];settings.directoryStore={write:(profile,directory)=>{writes.push({id:profile.id,directory});return true;}};
 return {config,cfg,entry,settings,writes};
}
(async()=>{
 let f=fixture();const first=await f.settings.setProfileDirectory(f.entry,'  '+dir('New')+'  ');assert.equal(first.recoverySaved,true);assert.deepEqual(created,[dir('New')]);assert.equal(f.entry.directory,dir('New'));assert.equal(f.cfg.profileDirectories.p,dir('New'));assert.deepEqual(f.writes,[{id:'p',directory:dir('New')}]);
 f=fixture();const before=clone(f.cfg);f.config.save=async()=>{throw Error('main save failed');};await assert.rejects(f.settings.setProfileDirectory(f.entry,dir('Rejected')),/main save failed/);assert.deepEqual(clone(f.cfg),before);assert.equal(f.entry.directory,dir('Old'));assert.equal(f.writes.length,0);
 for(const throws of [false,true]){
  f=fixture();f.settings.directoryStore.write=()=>{if(throws)throw Error('auxiliary write failed');return false;};
  const result=await f.settings.setProfileDirectory(f.entry,dir('Committed'));assert.equal(result.recoverySaved,false);assert.equal(f.cfg.profileDirectories.p,dir('Committed'));assert.equal(f.entry.directory,dir('Committed'));assert.equal(f.settings.directoryWarnings.has('p'),true);
  f.settings.directoryStore.write=()=>true;await f.settings.setProfileDirectory(f.entry,dir('Recovered'));assert.equal(f.settings.directoryWarnings.has('p'),false);
 }
 // Failed saves restore only their own unchanged values. Concurrent entries
 // and edits made to the same profile's other fields must remain intact.
 f=fixture();let rejectSave;f.config.save=()=>new Promise((resolve,reject)=>{rejectSave=reject;});const pending=f.settings.setProfileDirectory(f.entry,dir('Pending'));await new Promise(resolve=>setTimeout(resolve,0));
 f.cfg.profileDirectories.other=dir('OtherChanged');f.cfg.profileDirectories.new=dir('NewProfile');f.cfg.profileDirectoryKeys['new|host|22|ops']=dir('NewProfile');f.cfg.profiles.other={directory:dir('OtherChanged')};f.cfg.profiles.p.name='renamed-while-saving';f.cfg.profiles.p.extra='preserved';rejectSave(Error('delayed save failed'));await assert.rejects(pending,/delayed save failed/);
 assert.equal(f.cfg.profileDirectories.p,dir('Old'));assert.equal(f.cfg.profileDirectories.other,dir('OtherChanged'));assert.equal(f.cfg.profileDirectories.new,dir('NewProfile'));assert.equal(f.cfg.profileDirectoryKeys['new|host|22|ops'],dir('NewProfile'));assert.equal(f.cfg.profiles.other.directory,dir('OtherChanged'));assert.equal(f.cfg.profiles.p.directory,dir('Old'));assert.equal(f.cfg.profiles.p.name,'renamed-while-saving');assert.equal(f.cfg.profiles.p.extra,'preserved');assert.equal(f.writes.length,0);
 // A second directory operation cannot start until the preceding save settles.
 f=fixture();let releaseSave,calls=0;f.config.save=()=>{calls++;return calls===1?new Promise(resolve=>releaseSave=resolve):Promise.reject(Error('second save failed'));};const firstSave=f.settings.setProfileDirectory(f.entry,dir('First')),secondSave=f.settings.setProfileDirectory(f.entry,dir('Second'));const rejected=assert.rejects(secondSave,/second save failed/);await new Promise(resolve=>setTimeout(resolve,0));assert.equal(calls,1);releaseSave();await firstSave;await rejected;assert.equal(f.cfg.profileDirectories.p,dir('First'));assert.equal(f.entry.directory,dir('First'));assert.deepEqual(f.writes,[{id:'p',directory:dir('First')}]);
 // A synced foreign path must not be silently created relative to the process.
 f=fixture();
 f.settings.directoryStore.home=dir('Home');
 f.cfg.defaultDirectory=dir('Default');
 let saves=0,refreshes=0;
 f.config.save=async()=>{saves++;};
 f.settings.refreshLogs=()=>{refreshes++;};
 const beforeValidation=clone(f.cfg),createdBefore=created.length;
 const foreign=process.platform==='win32'?'/Volumes/Shared/logs':path.win32.join('D:\\','Shared','logs');
 for(const invalid of [foreign,'relative/logs']){
  const invalidPath=error=>error.message===f.settings.t('Invalid log directory for this system');
  await assert.rejects(f.settings.setProfileDirectory(f.entry,invalid),invalidPath);
  await assert.rejects(f.settings.setDefaultDirectory(invalid),invalidPath);
 }
 assert.equal(created.length,createdBefore);assert.equal(saves,0);assert.equal(refreshes,0);
 assert.equal(f.entry.directory,dir('Old'));assert.deepEqual(clone(f.cfg),beforeValidation);
 await f.settings.setProfileDirectory(f.entry,'~/会话 日志');
 assert.equal(created.at(-1),path.join(dir('Home'),'会话 日志'));
 assert.equal(f.cfg.profileDirectories.p,'~/会话 日志');
 assert.equal(saves,1);
 const args=[],parent={};
 f.settings.electron.dialog={showOpenDialog:async(...params)=>{
  args.push(params);
  return args.length===1?{canceled:true,filePaths:[dir('Ignored')]}:{canceled:false,filePaths:[dir('Picked')]};
 }};
 await f.settings.pickDefault();
 assert.equal(args[0].length,1);assert(args[0][0].properties.includes('openDirectory'));
 assert.equal(f.cfg.defaultDirectory,dir('Default'));assert.equal(saves,1);assert.equal(refreshes,0);
 f.settings.hostWindow={getWindow:()=>parent};
 await f.settings.pickProfile(f.entry);
 assert.equal(args[1].length,2);assert.equal(args[1][0],parent);assert(args[1][1].properties.includes('openDirectory'));
 assert.equal(f.cfg.profileDirectories.p,dir('Picked'));assert.equal(saves,2);assert.equal(refreshes,1);
 f.config.save=async()=>{throw Error('default save failed');};
 await assert.rejects(f.settings.setDefaultDirectory(dir('Rejected')),/default save failed/);
 assert.equal(f.cfg.defaultDirectory,dir('Default'));assert.equal(refreshes,1);
 const failedUpdates=await Promise.allSettled([f.settings.setDefaultDirectory(dir('A')),f.settings.setDefaultDirectory(dir('B'))]);
 assert.deepEqual(failedUpdates.map(item=>item.status),['rejected','rejected']);
 assert.equal(f.cfg.defaultDirectory,dir('Default'),'A failed queued write must not restore another failed path');
 // Detached or destroyed views must never be refreshed by a late scan.
 let updated=0;f.settings.logViews=new Map([[f.entry,{card:{isConnected:true},update:()=>updated++}]]);f.settings.syncLogEntry(f.entry);assert.equal(updated,1);f.settings.destroyed=true;f.settings.syncLogEntry(f.entry);assert.equal(updated,1);
 console.log('PASS directory persistence: authoritative main save, auxiliary failure warnings, rollback, concurrent-entry preservation, serialized writes and destroyed-view guard');
})().catch(error=>{console.error(error);process.exitCode=1;});
