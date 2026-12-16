const fs=require('fs'),path=require('path'),assert=require('assert/strict'),registry=require('../dist/settings-controller'),ui=require('../dist/suite-settings-ui'),i18n=require('../dist/i18n');
const source=fs.readFileSync(path.join(__dirname,'../dist/logging.js'),'utf8');assert(source.includes("this.id = 'session-log-manager'"));assert(source.includes("suiteI18n.t('Session Suite',this.config)"));assert.equal((source.match(/provide:settings.SettingsTabProvider/g)||[]).length,1);
const dir=name=>path.join(__dirname,'scratch-logs',name);
function fixture(){const state={language:'zh-CN',dockMode:'pinned',sidebarWidth:280,themePreset:'nocturneGlass',syncHostTheme:true,syncTerminalTheme:false},logger={defaultDirectory:dir('ExistingLogs'),profileDirectories:{a:dir('Specific')},recordCommands:false},config={store:{sessionManager:state,autoSessionLogger:logger},save:async()=>{}};const service={clampWidth:n=>Math.max(220,Math.min(n,640)),loadUIState(){this.currentWidth=state.sidebarWidth;this.currentTheme=state.themePreset},render(){},setLanguage:async value=>{state.language=value;await config.save()},hostThemeSync:{setOptions:async(options,key)=>{state.syncHostTheme=options.host;state.syncTerminalTheme=options.host&&options.terminal;state.themePreset=key;await config.save()}}};const component={config,t:key=>i18n.t(key,config),render(){}};return {state,logger,config,service,component,release:registry.register(config,service)};}
(async()=>{
 const f=fixture(),before=JSON.stringify(f.logger);await ui.setGeneral(f.component,'dockMode','autohide');assert.equal(f.state.dockMode,'autohide');await ui.setGeneral(f.component,'sidebarWidth',9999);assert.equal(f.state.sidebarWidth,640);await ui.setGeneral(f.component,'sessionInfoExpanded',true);assert.equal(f.state.sessionInfoExpanded,true);await assert.rejects(ui.setGeneral(f.component,'titlePolicy','profile'),/Unsupported setting/);
 await ui.setGeneral(f.component,'sidebarFontSize',20);assert.equal(f.state.sidebarFontSize,20);await ui.setGeneral(f.component,'sidebarFontSize',99);assert.equal(f.state.sidebarFontSize,22);await assert.rejects(ui.setGeneral(f.component,'sidebarFontSize','NaN'));
 await ui.setGeneral(f.component,'language','en-US');assert.equal(i18n.t('Session Suite',f.config),'Session Suite');assert.equal(i18n.t('Suite Settings Title',f.config),'Tabby Session Suite');assert.equal(i18n.t('Suite General Tab',f.config),'General');await ui.setGeneral(f.component,'language','zh-CN');assert.equal(i18n.t('Session Suite',f.config),'会话管理套件');
 f.config.save=async()=>{throw Error('Disk unavailable')};await assert.rejects(ui.setGeneral(f.component,'sidebarWidth',320),/Disk unavailable/);assert.equal(f.state.sidebarWidth,640);assert.equal(f.service.currentWidth,640);f.config.save=async()=>{};
 await ui.setAppearance(f.component,{host:true,terminal:true},'warmFrost');assert.equal(f.state.themePreset,'warmFrost');assert.equal(f.state.syncTerminalTheme,true);await ui.setAppearance(f.component,{host:false,terminal:false});assert.equal(f.state.syncHostTheme,false);assert.equal(f.state.syncTerminalTheme,false);assert.equal(JSON.stringify(f.logger),before,'Suite controls must not reset logger configuration');
 f.service.hostThemeSync.setOptions=async()=>{throw Error('Theme write failed')};await assert.rejects(ui.setAppearance(f.component,{},'modernGradient'),/Theme write failed/);assert.equal(f.service.currentTheme,'warmFrost');
 const second={};const release2=registry.register(f.config,second);f.release();assert.equal(registry.get(f.config),second);release2();assert.equal(registry.get(f.config),null);await assert.rejects(ui.setGeneral(f.component,'dockMode','pinned'));console.log('PASS one preserved settings provider, live labels, shared preference updates, save-failure rollback, logger preservation and controller ownership');
 const {AutoLoggerSettingsTabComponent:Settings}=require('../dist/logging-settings');
 const nextTurn=()=>new Promise(resolve=>setImmediate(resolve));
 const timestampConfig={store:{profiles:[{id:'one',type:'ssh'},{id:'two',type:'ssh'}],autoSessionLogger:{defaultDirectory:dir('Existing'),recordCommands:true,timestampEnabled:true,profileTimestamps:{one:false}}},save:async()=>{}};
 const settings=new Settings(timestampConfig),otherSettings=new Settings(timestampConfig),cfg=timestampConfig.store.autoSessionLogger;
 let finishSave,saveCalls=0;timestampConfig.save=()=>{saveCalls++;return new Promise(resolve=>{finishSave=resolve;});};
 const first=settings.setProfileTimestamp({id:'one'},true);await nextTurn();
 assert.equal(cfg.profileTimestamps.one,true);assert.equal(cfg.__timestampPending.profileTimestamps.one,false,'Pending changes must expose the committed snapshot to active recordings');
 assert.equal(Object.prototype.propertyIsEnumerable.call(cfg,'__timestampPending'),false);assert(!JSON.stringify(cfg).includes('__timestampPending'));
 const next=otherSettings.setProfileTimestamp({id:'two'},true);await nextTurn();assert.equal(saveCalls,1,'Time stamp transactions across settings components must be serialized');finishSave();await first;await nextTurn();
 assert.equal(saveCalls,2);assert.equal(cfg.__timestampPending.profileTimestamps.one,true);finishSave();await next;
 assert.deepEqual(cfg.profileTimestamps,{one:true,two:true});assert.equal(cfg.__timestampPending,undefined);assert.equal(cfg.defaultDirectory,dir('Existing'));assert.equal(cfg.recordCommands,true);
 const prior=JSON.stringify(cfg);timestampConfig.save=async()=>{throw Error('read-only config')};
 await assert.rejects(settings.saveTimestampSettings({timestampFormat:'custom',timestampCustomFormat:'HH:mm:ss'}),/read-only config/);
 assert.equal(JSON.stringify(cfg),prior,'Failed saves must restore fields, including fields absent before the attempt');assert.equal(cfg.__timestampPending,undefined);
 timestampConfig.save=async()=>{};await settings.saveTimestampSettings({timestampFormat:'custom',timestampCustomFormat:'HH:mm:ss'});
 assert.equal(cfg.timestampCustomFormat,'HH:mm:ss');assert.equal(cfg.timestampFormat,'custom');
 await assert.rejects(settings.setProfileTimestamp({id:'deleted'},true),/no longer exists/);assert.equal(cfg.__timestampPending,undefined);
 const {saveTimestampSettings:saveImportedTimestamps}=require('../dist/timestamp-config');
 let releaseImport,rejectImport,externalSaveCalls=0;
 timestampConfig.save=()=>{externalSaveCalls++;return new Promise((resolve,reject)=>{releaseImport=resolve;rejectImport=reject;});};
 const imported=saveImportedTimestamps(timestampConfig,previous=>({timestampFormat:'custom',timestampCustomFormat:'YYYY/MM/DD HH:mm:ss',profileTimestamps:{...previous.profileTimestamps,imported:true}}));
 await nextTurn();
 const uiAfterImport=settings.setProfileTimestamp({id:'one'},false);await nextTurn();assert.equal(externalSaveCalls,1,'UI changes must use the same transaction queue as backup restoration');
 assert.equal(cfg.__timestampPending.timestampCustomFormat,'HH:mm:ss');releaseImport();await imported;await nextTurn();
 assert.equal(externalSaveCalls,2);releaseImport();await uiAfterImport;
 assert.equal(cfg.timestampCustomFormat,'YYYY/MM/DD HH:mm:ss');assert.deepEqual(cfg.profileTimestamps,{one:false,two:true,imported:true});
 const failedImport=saveImportedTimestamps(timestampConfig,previous=>({timestampCustomFormat:'HH',profileTimestamps:{...previous.profileTimestamps,failed:true}}));
 const failedImportCheck=assert.rejects(failedImport,/import save rejected/);await nextTurn();
 const uiAfterFailedImport=otherSettings.setProfileTimestamp({id:'two'},false);await nextTurn();rejectImport(Error('import save rejected'));await failedImportCheck;await nextTurn();
 assert.equal(cfg.__timestampPending.timestampCustomFormat,'YYYY/MM/DD HH:mm:ss');releaseImport();await uiAfterFailedImport;
 assert.equal(cfg.profileTimestamps.failed,undefined);assert.equal(cfg.profileTimestamps.two,false);assert.equal(cfg.timestampCustomFormat,'YYYY/MM/DD HH:mm:ss');assert.equal(cfg.__timestampPending,undefined);
 // A stale row event queued behind a successful master-off transaction
 // must not reintroduce an exception or flip the master back on.
 {
  const initial={timestampEnabled:true,profileTimestamps:{one:false},timestampCustomFormat:'HH:mm'};
  let commit,callCount=0;
  const config={store:{profiles:[{id:'one',type:'ssh'}],autoSessionLogger:initial},save:()=>++callCount===1?new Promise(done=>{commit=done;}):Promise.resolve()};
  const firstView=new Settings(config),otherView=new Settings(config);
  const off=firstView.saveTimestampSettings({timestampEnabled:false});
  await nextTurn();
  assert.equal(initial.__timestampPending.timestampEnabled,true);
  assert.deepEqual(initial.__timestampPending.profileTimestamps,{one:false});
  const stale=assert.rejects(otherView.setProfileTimestamp({id:'one'},true),/master is off/);
  commit();await Promise.all([off,stale]);
  assert.equal(callCount,1);
  assert.deepEqual(initial,{timestampEnabled:false,profileTimestamps:{},timestampCustomFormat:'HH:mm'});
  await firstView.saveTimestampSettings({timestampEnabled:true});
  assert.equal(initial.timestampCustomFormat,'HH:mm');
  assert.deepEqual(initial.profileTimestamps,{});
 }
 console.log('PASS timestamp settings: serialized transactions, pending snapshot, non-enumerable guard, profile ID isolation, save rollback and preserved logger fields');
 // A timestamp save must not carry a failed command-recording preference to disk,
 // or vice versa, even when two separate views share the same Tabby config.
 for(const timestampsFirst of [false,true]){
  const logger={recordCommands:false,timestampEnabled:false};
  let rejectFirst;
  const saves=[];
  const config={store:{autoSessionLogger:logger},save(){
   saves.push(JSON.parse(JSON.stringify(logger)));
   if(saves.length===1)return new Promise((resolve,reject)=>{rejectFirst=reject;});
  }};
  const preference=()=>new Settings(config).setLoggingPreference('recordCommands',true);
  const timestamp=()=>saveImportedTimestamps(config,{timestampEnabled:true});
  const [first,second]=timestampsFirst?[timestamp,preference]:[preference,timestamp];
  const failed=assert.rejects(first(),/save interrupted/);
  await nextTurn();
  const later=second();
  await nextTurn();
  assert.equal(saves.length,1);
  rejectFirst(Error('save interrupted'));
  await Promise.all([failed,later]);
  assert.equal(saves.length,2);
  assert.deepEqual(saves[1],{recordCommands:timestampsFirst,timestampEnabled:!timestampsFirst});
  assert.deepEqual(logger,saves[1]);
 }
 for(const option of ['theme','width']){
  const f=fixture();
  const saves=[];
  let rejectFirst;
  f.config.save=()=>{
   saves.push(f.logger.recordCommands);
   if(saves.length===1)return new Promise((resolve,reject)=>{rejectFirst=reject;});
  };
  const rejected=assert.rejects(new Settings(f.config).setLoggingPreference('recordCommands',true),/disk/);
  await nextTurn();
  const action=option==='theme'?ui.setAppearance(f.component,{},'warmFrost'):ui.setGeneral(f.component,'sidebarWidth',300);
  await nextTurn();
  assert.deepEqual(saves,[true]);
  rejectFirst(Error('disk'));
  await Promise.all([action,rejected]);
  assert.deepEqual(saves,[true,false]);
  f.release();
 }
 console.log('PASS logging preferences and timestamps cannot persist one another\'s rejected changes');
})().catch(e=>{console.error(e);process.exitCode=1});
