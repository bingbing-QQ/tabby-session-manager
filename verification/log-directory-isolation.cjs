'use strict';
const assert=require('assert/strict');
const fs=require('fs'),os=require('os'),path=require('path');
const {Recorder,DirectoryStore,defaults}=require('../dist/logging-core');
const {AutoLoggerSettingsTabComponent:Settings}=require('../dist/logging-settings');

const root=fs.mkdtempSync(path.join(os.tmpdir(),'tabby-log-isolation-'));
const profile=(id,user='Ops',host='example.invalid')=>({id,type:'ssh',name:'Client',options:{host,user,port:22}});
const primary=profile('p'),other=profile('q','ops');
function signal(){
  const handlers=new Set();
  return {
    subscribe(fn){handlers.add(fn);return {unsubscribe:()=>handlers.delete(fn)};},
    emit(value){for(const fn of handlers)fn(value);},
  };
}
function fixture(profiles=[primary]){
  const home=fs.mkdtempSync(path.join(root,'home-')),options={home,env:{},host:{}};
  const cfg={...defaults(home),enabled:false};
  const config={store:{profiles,autoSessionLogger:cfg},save:async()=>{}};
  const logger=new Recorder(config,{},null,options),ui=new Settings(config);
  const mapping=()=>new DirectoryStore(config,options);
  ui.directoryStore=mapping();
  ui.render=ui.refreshLogs=()=>{};
  ui.rebuildProfiles();
  function connect(p=primary) {
    const tab={profile:p,session:{open:true,output$:signal()},input$:signal()};
    logger.attach(tab);
    return {tab,state:logger.active.get(tab)};
  }
  function assertInactive(p){
    assert.equal(logger.shouldLogProfile(p),false);
    const {tab,state}=connect(p);
    assert(!state.stream,'An unrelated or pending mapping must not start automatic logging');
    logger.detach(tab);
  }
  return {cfg,config,logger,ui,mapping,connect,assertInactive,entry:ui.profileEntries[0],
    original:path.join(home,'已保存 A'),draft:path.join(home,'另一目录 B')};
}
async function delayedSave(config,change){
  let start,resolve,reject;
  const started=new Promise(ready=>{start=ready;});
  config.save=()=>new Promise((yes,no)=>{resolve=yes;reject=no;start();});
  const result=change();
  await started;
  return {
    async fail(){reject(Error('Simulated save rejection'));await assert.rejects(result,/Simulated save rejection/);},
    async succeed(){resolve();await result;},
  };
}

async function isolateProfiles(){
  const f=fixture([primary,other]);
  await f.ui.setProfileDirectory(f.entry,f.original);
  assert.equal(f.cfg.profileDirectoryKeys['client|example.invalid|22|Ops'],f.original);
  assert.equal(f.logger.getDirectory(primary),f.original);
  assert.equal(f.mapping().specific(other),'');
  f.assertInactive(other);
  // Even two identical endpoints can be saved with different logging choices.
  const twin=profile('twin');
  f.config.store.profiles=[primary,twin];
  f.assertInactive(twin);
  assert.equal(f.mapping().specific({...primary,id:''}),'','An ambiguous unsaved tab cannot borrow a saved ID');
  f.config.store.profiles=[primary];
  assert.equal(f.mapping().specific({...primary,id:''}),f.original);
  await f.ui.setProfileDirectory(f.entry,f.original);
  const replacement=profile('replacement','guest','new.invalid');
  for(const next of [replacement,twin,other]){
    f.config.store.profiles=[next];
    f.logger.directoryStore=f.mapping();
    assert.equal(f.logger.getDirectory(next),f.cfg.defaultDirectory);
    f.assertInactive(next);
  }
  assert.deepEqual(fs.readdirSync(f.original),[]);
  f.logger.ngOnDestroy();
}

async function retireEditedEndpoint(){
  const f=fixture(),old=profile('new-id'),key='client|example.invalid|22|Ops';
  await f.ui.setProfileDirectory(f.entry,f.original);
  f.cfg.profileDirectoryKeys[key.toLowerCase()]=f.original;
  f.config.store.profiles=[profile('p','Ops','changed.invalid')];
  f.ui.rebuildProfiles();
  const change=()=>f.ui.setProfileDirectory(f.ui.profileEntries[0],f.draft);
  const pending=await delayedSave(f.config,change);
  await pending.fail();
  assert.equal(f.cfg.profileDirectoryKeys[key],f.original);
  assert.equal(f.mapping().read().byKey[key],f.original);
  f.config.save=async()=>{};
  await change();
  assert.equal(f.cfg.profileDirectoryKeys[key],'');
  assert.equal(f.cfg.profileDirectoryKeys[key.toLowerCase()],'');
  assert.equal(f.mapping().read().byKey[key],'');
  f.config.store.profiles=[old];
  f.logger.directoryStore=f.mapping();
  f.assertInactive(old);
  f.logger.ngOnDestroy();
}

function recoverLegacy(){
  const upper=profile('Legacy'),lower=profile('legacy');
  const f=fixture([upper]),store=f.mapping();
  const key='client|example.invalid|22|Ops';
  store.persist({byId:{legacy:f.original},byKey:{[key]:f.original},byName:{client:f.original}});
  assert.equal(f.mapping().specific(upper),f.original,'Unambiguous legacy IDs remain usable');
  f.config.store.profiles.push(lower);
  for(const p of [upper,lower]){
    assert.equal(f.mapping().specific(p),'','Neither case variant may assume ownership of a folded ID');
    f.assertInactive(p);
  }
  assert(f.mapping().write(upper,f.original));
  assert.equal(f.mapping().specific(lower),'');
  assert(f.mapping().write(lower,f.draft));
  assert.equal(f.mapping().specific(upper),f.original);
  assert.equal(f.mapping().specific(lower),f.draft);
  assert(f.mapping().write(upper,''));
  assert.equal(f.mapping().specific(upper),'','Empty ID entries suppress all weaker aliases');
  assert.equal(f.mapping().specific(lower),f.draft);
  f.logger.ngOnDestroy();

  const g=fixture();
  g.cfg.profileDirectoryKeys[key]=g.original;
  assert.equal(g.mapping().specific(primary),g.original);
  g.cfg.profileDirectoryNames.client=g.draft;
  g.cfg.profileDirectoryKeys[key]='';
  assert.equal(g.mapping().specific(primary),'');
  delete g.cfg.profileDirectoryKeys[key];
  assert.equal(g.mapping().specific(primary),g.draft,'Unique name-only legacy recovery');
  g.cfg.profileDirectoryKeys['client|old.invalid|22|Ops']=g.draft;
  assert.equal(g.mapping().specific(primary),'','A mismatched historical endpoint rules out name recovery');
  g.cfg.profileDirectoryKeys['client|example.invalid|22|ops']=g.original;
  g.cfg.profileDirectories.p=g.original;
  g.cfg.profiles.p={directory:g.original};
  g.config.store.profiles=[other];
  assert.equal(g.mapping().specific(other),'','A legacy folded key cannot inherit a different ID’s directory');
  g.logger.ngOnDestroy();
}

async function saveDirectory(kind,success){
  const f=fixture();
  const save=dir=>kind==='default'?f.ui.setDefaultDirectory(dir):f.ui.setProfileDirectory(f.entry,dir);
  if(kind==='default')f.cfg.enabled=true;
  await save(f.original);
  const pending=await delayedSave(f.config,()=>save(f.draft));
  assert.equal(f.logger.getDirectory(primary),f.original);
  assert.equal(f.logger.bridge.getProfileSettings(primary).directory,f.original);
  const {tab,state}=f.connect();
  const file=state.outputPath;
  assert.equal(path.dirname(file),f.original);
  if(success)await pending.succeed();else await pending.fail();
  const expected=success?f.draft:f.original;
  assert.equal(f.logger.getDirectory(primary),expected);
  tab.session.output$.emit('OUTPUT AFTER SAVE\r\n');
  assert((await f.logger.stopCurrentRecording(state)).ok);
  assert(fs.readFileSync(file,'utf8').includes('OUTPUT AFTER SAVE'));
  assert.deepEqual(fs.readdirSync(f.draft),[],'An open log must not move to a speculative directory');
  const next=f.connect();
  assert.equal(path.dirname(next.state.outputPath),expected);
  assert((await f.logger.stopCurrentRecording(next.state)).ok);
  f.logger.ngOnDestroy();
}

async function savePreferences(){
  const f=fixture();
  for(const change of [
    ()=>f.ui.setProfileDirectory(f.entry,f.draft),
    ()=>f.ui.setLoggingPreference('enabled',true),
    ()=>f.logger.bridge.setProfileEnabled(primary,true),
  ]){
    const pending=await delayedSave(f.config,change);
    f.assertInactive(primary);
    await pending.fail();
    f.assertInactive(primary);
  }
  assert.deepEqual(fs.readdirSync(f.draft),[]);
  const enable=await delayedSave(f.config,()=>f.logger.bridge.setProfileEnabled(primary,true));
  f.assertInactive(primary);
  await enable.succeed();
  const {tab,state}=f.connect(),file=state.outputPath;
  assert(state.stream);
  for(const success of [false,true]){
    const pending=await delayedSave(f.config,()=>f.ui.setLoggingPreference('recordCommands',true));
    tab.input$.emit('INPUT BEFORE SAVE\r');
    if(success)await pending.succeed();else await pending.fail();
  }
  tab.input$.emit('INPUT AFTER SAVE\r');
  assert((await f.logger.stopCurrentRecording(state)).ok);
  const log=fs.readFileSync(file,'utf8');
  assert(!log.includes('INPUT BEFORE SAVE'));
  assert(log.includes('[COMMAND] INPUT AFTER SAVE'));
  f.logger.ngOnDestroy();
}

async function concurrentGroups(){
  const f=fixture(),saved=[];
  const pending=await delayedSave(f.config,()=>f.ui.setProfileDirectory(f.entry,f.draft));
  f.config.save=async()=>{saved.push(structuredClone(f.cfg));};
  const toggle=f.ui.toggleGroup(f.ui.profileGroups[0]);
  const collapse=f.ui.setAllGroupsCollapsed(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(saved.length,0,'Group changes cannot persist pending logging preferences');
  await pending.fail();
  await Promise.all([toggle,collapse]);
  assert.deepEqual(saved.map(cfg=>cfg.collapsedGroups.__ungrouped__),[false,true]);
  assert(saved.every(cfg=>cfg.profileDirectories.p===undefined));
  f.logger.ngOnDestroy();
}

(async()=>{
  try{
    await isolateProfiles();
    await retireEditedEndpoint();
    recoverLegacy();
    for(const kind of ['default','profile'])for(const success of [false,true])await saveDirectory(kind,success);
    await savePreferences();
    await concurrentGroups();
    console.log('PASS isolated SSH log mappings, legacy recovery, committed directories, auto-logging and command opt-in');
  }finally{fs.rmSync(root,{recursive:true,force:true});}
})().catch(error=>{console.error(error);process.exitCode=1;});
