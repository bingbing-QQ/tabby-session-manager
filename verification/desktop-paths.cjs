'use strict';
const assert = require('assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {mappingLocations, resolveLogDirectory} = require('../dist/desktop-paths');
const {DirectoryStore, Recorder, createFreshViewCopy} = require('../dist/logging-core');
const {AutoLoggerSettingsTabComponent:Settings} = require('../dist/logging-settings');
const name = 'tabby-session-log-manager.json';
const home = fs.mkdtempSync(path.join(os.tmpdir(),'tabby-platform-'));
const profile = {type:'ssh',id:'p',name:'Café',options:{host:'example.invalid'}};
const config = {store:{profiles:[profile],autoSessionLogger:{enabled:true}}};
const providerText = fs.readFileSync(path.join(__dirname,'../dist/index.js'),'utf8').split('SessionConfigProvider.ɵfac')[0].split('class SessionConfigProvider')[1];
const provider = new Function('process','core','HOTKEY_ID','return class SessionConfigProvider'+providerText);
for(const [platform,base,env,folder] of [
  ['win32','C:\\Users\\Dev',{APPDATA:'D:\\Roaming'},'D:\\Roaming\\Tabby'],
  ['darwin','/Users/Dev',{},'/Users/Dev/Library/Application Support/tabby'],
  ['linux','/home/dev',{XDG_CONFIG_HOME:'relative'},'/home/dev/.config/tabby'],
  ['linux','/home/dev',{XDG_CONFIG_HOME:'/data/配置'},'/data/配置/tabby'],
]){
  const win=platform==='win32',paths=win?path.win32:path.posix,options={platform,home:base,env};
  const expected=paths.join(folder,name),legacy=paths.join(base,name);
  const locations=mappingLocations(options);
  assert.equal(locations.files[0],expected);
  assert.equal(win?locations.files[1]:locations.legacy,legacy);
  const portable=paths.join(base,'portable 目录');
  assert.deepEqual(mappingLocations({...options,env:{...env,TABBY_CONFIG_DIRECTORY:portable}}),{files:[paths.join(portable,name)],legacy:null});
  assert.deepEqual(mappingLocations({...options,env:{...env,TABBY_CONFIG_DIRECTORY:folder+paths.sep}}),locations);
  assert.equal(resolveLogDirectory('~/Logs 日志',options),paths.join(base,'Logs 日志'));
  assert.equal(resolveLogDirectory(base,options),base);
  for(const invalid of ['relative','..','file:///tmp','D:relative','~other/log','bad\0name',win?'/home/dev/logs':'D:\\logs']){
    assert.equal(resolveLogDirectory(invalid,options),'',platform+': '+invalid);
  }
  const Provider=provider({platform},{ConfigProvider:class{}},'toggle');
  assert.deepEqual(new Provider().defaults.hotkeys.toggle,[platform==='darwin'?'⌘-⌥-S':'Ctrl-Alt-S']);
}
assert.equal(resolveLogDirectory('\\\\server\\share\\logs',{platform:'win32'}),'\\\\server\\share\\logs');
assert.equal(resolveLogDirectory('\\\\server\\share\\logs',{platform:'linux'}),'');

(async()=>{
  const options={home,env:{APPDATA:path.join(home,'AppData')}};
  const mapping=new DirectoryStore(config,options),legacy=path.join(home,name);
  fs.writeFileSync(legacy,JSON.stringify({byId:{p:'~/old'}}));
  assert.equal(mapping.directory(profile),path.join(home,'old'));
  assert(mapping.write(profile,'~/logs'));
  assert.equal(new DirectoryStore(config,options).directory(profile),path.join(home,'logs'));
  if(process.platform!=='win32'){
    assert.equal(fs.statSync(mapping.files[0]).mode&0o077,0);
    assert.equal(JSON.parse(fs.readFileSync(legacy)).byId.p,'~/old');
  }
  assert(mapping.write(profile,''));
  assert.equal(new DirectoryStore(config,options).directory(profile),path.join(home,'TabbyLogs'));
  const host={}, recorder=new Recorder(config,{},null,{...options,host});
  const foreign=process.platform==='win32'?'/Users/Dev/logs':'D:\\other\\logs';
  config.store.autoSessionLogger.defaultDirectory=foreign;
  const tab={profile,session:{open:true,output$:{subscribe(){throw Error('No recording expected');}}}};
  recorder.attach(tab);
  assert.equal(recorder.describeTab(tab).errorCode,'INVALID_LOG_DIRECTORY');
  assert.equal(recorder.describeTab(tab).recording,false);
  recorder.ngOnDestroy();
  const settings=new Settings(config);
  const entry={id:'p',name:profile.name,directory:foreign,logs:[]};
  settings.scanLogMetadata=()=>{throw Error('Do not scan foreign paths');};
  await settings.loadLogsForEntry(entry);
  assert.equal(entry.logError,settings.t('Invalid log directory for this system'));
  await assert.rejects(settings.openDirectory(entry),e=>e.message===entry.logError);

  const original=path.join(home,'文件 名.log');
  fs.writeFileSync(original,'example');
  const unrelated=fs.mkdtempSync(path.join(os.tmpdir(),'tabby-session-view-'));
  const keep=path.join(unrelated,'unrelated.txt');
  fs.writeFileSync(keep,'keep');fs.utimesSync(unrelated,1,1);
  const copy=await createFreshViewCopy(original);
  assert.equal(fs.readFileSync(copy,'utf8'),'example');
  assert.equal(fs.readFileSync(keep,'utf8'),'keep');
  if(process.platform!=='win32')assert.equal(fs.statSync(copy).mode&0o077,0);
  fs.unlinkSync(copy);fs.rmdirSync(path.dirname(copy));
  fs.unlinkSync(keep);fs.rmdirSync(unrelated);
  console.log('PASS desktop paths, hotkeys, portable isolation, recovery, permission bits and foreign paths on '+process.platform);
})().catch(error=>{console.error(error);process.exitCode=1;});
