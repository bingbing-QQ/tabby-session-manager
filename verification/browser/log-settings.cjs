const fs=require('fs'),assert=require('assert/strict');
const {launchBrowser}=require('./launch');
const path=require('path');const root=path.resolve(__dirname,'../..');const base=path.join(root,'dist')+path.sep;fs.mkdirSync(path.join(root,'artifacts'),{recursive:true});const src=fs.readFileSync(base+'index.js','utf8');
const klass=src.slice(src.indexOf('class SessionManagerService {'),src.indexOf('SessionManagerService.ɵfac'));
const controller=fs.readFileSync(base+'host-theme.js','utf8'),css=fs.readFileSync(base+'host-theme.css','utf8');
(async()=>{const browser=await launchBrowser();try{
 const page=await browser.newPage({viewport:{width:1160,height:840}}),errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('BROWSER',e.message)});
 await page.setContent(`<meta charset="utf-8"><style>[hidden]{display:none!important}body{margin:0;background:#080f1b;color:#cbd6e5;font:13px 'Microsoft YaHei',sans-serif}.tab-bar{height:38px;display:flex;gap:10px;align-items:center;background:#111b2b}tab-header{display:block;padding:8px 20px}terminal-tab{display:block;margin-left:350px;height:770px;background:#080f1b;color:#cbd6e5;padding:20px;font:13px/2 Consolas,monospace}settings-tab{display:block;margin-left:350px;padding:24px}settings-tab[hidden]{display:none}settings-tab .content-box{padding:20px}.form-control{display:block;padding:10px;margin:10px 0;border:1px solid gray}.btn{padding:8px 14px;margin:6px;border:1px solid gray}.modal-content{margin-top:24px;padding:20px}.modal-header{padding:12px}.text-muted{color:gray}.label{position:absolute;right:20px;bottom:10px;font-size:12px;color:#8899aa}</style><app-root><div class="tab-bar"><span>Tabby</span><tab-header class="active">production-api · 窗口 1</tab-header><tab-header>设置</tab-header></div><div class="content main"><terminal-tab><div class="xterm">deploy@production-api:~$ systemctl status api<br>● api.service — Application service<br>　Active: active (running)<br><br>deploy@production-api:~$ ▌</div></terminal-tab><settings-tab hidden><h2>设置</h2><ul class="nav-pills"><li><a class="nav-link active">应用</a>　<a class="nav-link">终端</a></li></ul><div class="content-box"><h3>终端与日志</h3><div class="text-muted">应用内设置界面配色验证</div><input class="form-control" value="D:/TabbyLogs"><button class="btn btn-primary">保存</button><button class="btn btn-secondary">取消</button><div class="modal-content"><div class="modal-header">示例应用内弹窗</div><p>会话与日志管理器</p><input class="form-control" placeholder="搜索会话"><button class="btn btn-primary">确认</button></div></div></settings-tab></div></app-root><div class="label">重写候选版 · Tabby 1.0.238 模拟宿主，非实机截图</div>`);
 await page.addScriptTag({content:`window.tsmContrast=(()=>{const module={exports:{}};${fs.readFileSync(base+'contrast.js','utf8')};return module.exports;})();window.suiteI18n=(()=>{const module={exports:{}};const require=()=>(${fs.readFileSync(base+'locales.json','utf8')});${fs.readFileSync(base+'i18n.js','utf8')};return module.exports;})();window.SessionHostThemeSync=(()=>{const module={exports:{}};const __dirname='.';const require=name=>name==='./contrast'?window.tsmContrast:name==='fs'?{readFileSync:()=>${JSON.stringify(css)}}:{join:()=>''};${controller};return module.exports.SessionHostThemeSync;})();
 const SESSION_STYLES=${JSON.stringify(fs.readFileSync(path.join(root,'src/session.css'),'utf8'))};const ROOT_ID='tabby-session-manager-root',STYLE_ID='tabby-session-manager-style',CONFIG_KEY='sessionManager',HOTKEY_ID='toggle-session-manager',tabbySettings={};${klass}
 const p={id:'api',name:'production-api',type:'ssh',group:'prod',options:{host:'10.0.0.12',port:22,user:'deploy'}};
 window.configureCalls=0;window.tab={profile:p,session:{open:true},frontend:{},configure(){configureCalls++;const scheme=tab.profile.terminalColorScheme||config.store.terminal.colorScheme;document.querySelector('terminal-tab').style.backgroundColor=scheme.background;document.querySelector('terminal-tab').style.color=scheme.foreground;}};
 window.app={tabs:[tab],activeTab:tab};window.originalTerminal={background:'theme',fontSize:17,colorScheme:{name:'Original',foreground:'#cbd6e5',background:'#080f1b',colors:Array(16).fill('#abcdef')},lightColorScheme:{name:'Original light',foreground:'#111111',background:'#eeeeee',colors:Array(16).fill('#123456')}};
 window.config={store:{sessionManager:{sidebarWidth:340,sidebarVisible:true,dockMode:'pinned',themePreset:'graphiteGlass',language:'zh-CN'},appearance:{theme:'Original theme',css:'.mine{}',colorSchemeMode:'dark'},terminal:JSON.parse(JSON.stringify(originalTerminal)),profiles:[p],groups:[{id:'prod',name:'生产环境'}]},save:async()=>{}};
 window.watchers=[];config.changed$={subscribe:fn=>{watchers.push(fn);return {unsubscribe(){}}}};window.svc=new SessionManagerService(config,null,{run:fn=>fn()},null,null,app,null);`});





 await page.waitForSelector('.tsm2-panel');

 await page.addScriptTag({content:"window.fixturePalettes="+fs.readFileSync(base+'palettes.json','utf8')+";window.settingsControllers=(()=>{const module={exports:{}};"+fs.readFileSync(base+'settings-controller.js','utf8')+";return module.exports;})();settingsControllers.register(config,svc);window.suiteSettingsUI=(()=>{const module={exports:{}};const require=name=>({'./settings-controller':window.settingsControllers,'./palettes.json':window.fixturePalettes,'./timestamp-config':window.timestampConfig}[name]);"+fs.readFileSync(base+'suite-settings-ui.js','utf8')+";return module.exports;})();"});
 await page.addScriptTag({content:"window.timestampConfig=(()=>{const module={exports:{}};"+fs.readFileSync(base+'timestamp-config.js','utf8')+";return module.exports;})();"});
 await page.addScriptTag({content:"window.timestampLines=(()=>{const module={exports:{}};"+fs.readFileSync(base+'timestamp-lines.js','utf8')+";return module.exports;})();"});
 await page.addScriptTag({content:"window.timestampTools=(()=>{const module={exports:{}};"+fs.readFileSync(base+'timestamp.js','utf8')+";return module.exports;})();"});
 const fixturePath=await require('./log-fixture').installLogFixture(page,base);
 await page.evaluate(()=>{config.store.autoSessionLogger=logCore.defaults(logModules.os.homedir());config.store.autoSessionLogger.collapsedGroups={prod:false};window.saveCount=0;config.save=async()=>{saveCount++};const host=document.querySelector('settings-tab');host.hidden=false;document.querySelector('terminal-tab').hidden=true;window.logSettings=new LogSettings(config,{dialog:{showOpenDialog:async()=>({filePaths:[fixturePath('ChosenLogs')]})},shell:{openPath:async()=>''}},null,null,null,{nativeElement:host});logSettings.ngOnInit();logSettings.ngAfterViewInit();});
 assert(await page.locator('settings-tab h3').isVisible());assert(await page.locator('#tsm-suite-general').isVisible());assert(await page.locator('#tsm-suite-logging').isHidden());assert.equal(await page.getByRole('tab',{name:'常规',exact:true}).getAttribute('aria-selected'),'true');assert.equal(await page.getByText('顶部标题策略',{exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'导出脱敏诊断信息',exact:true}).count(),0);await page.getByRole('tab',{name:'日志',exact:true}).click();assert(await page.locator('#tsm-suite-logging').isVisible());assert.equal(await page.locator('#tsm-suite-logging .card').count(),1);assert.equal(await page.getByRole('heading',{name:'会话日志管理',exact:true}).count(),1);assert.equal(await page.getByText('为每个 SSH 会话设置独立的本地日志文件夹。',{exact:true}).count(),0);assert.equal(await page.getByLabel('日志保留天数（0 表示永久）',{exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'立即清理日志',exact:true}).count(),0);await page.locator('[data-log-count="0"]').click();assert.equal(await page.getByText('日志仅按文件名匹配，不读取内容。同名或重命名日志可查看目录全部日志。',{exact:true}).count(),0);
 await page.evaluate(()=>{window.browseDialogCalls=0;window.browseDialogOriginal=logSettings.electron.dialog.showOpenDialog;logSettings.electron.dialog.showOpenDialog=async(...args)=>{browseDialogCalls++;return browseDialogOriginal(...args);};});
 const emptyBrowseBefore=await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),saves:saveCount,dialogs:browseDialogCalls}));
 const initialBrowse=page.locator('.asl-profile-grid .asl-browse-logs').first();
 // The count control above opened an empty profile. Browse must close it,
 // then open it itself without invoking a directory chooser or saving config.
 await initialBrowse.click();await page.waitForFunction(()=>!logSettings.profileEntries[0].logsExpanded&&!document.querySelector('.asl-log-panel'));
 assert.equal(await initialBrowse.getAttribute('aria-expanded'),'false');
 await initialBrowse.click();await page.waitForFunction(()=>logSettings.profileEntries[0].logsExpanded&&logSettings.profileEntries[0].logsScanned&&!!document.querySelector('.asl-log-panel'));
 assert.equal(await initialBrowse.getAttribute('aria-expanded'),'true');assert.equal(await page.locator('[data-log-count="0"]').getAttribute('aria-expanded'),'true');
 assert.equal(await page.locator('.asl-log-row').count(),0,'A zero-log profile still opens its empty log panel');assert(await page.locator('.asl-log-list p').isVisible());
 await initialBrowse.press('Enter');await page.waitForFunction(()=>!logSettings.profileEntries[0].logsExpanded&&!document.querySelector('.asl-log-panel'));
 assert.equal(await initialBrowse.getAttribute('aria-expanded'),'false','Keyboard activation collapses Browse');
 await page.locator('[data-log-count="0"]').click();await page.waitForFunction(()=>logSettings.profileEntries[0].logsExpanded&&!!document.querySelector('.asl-log-panel'));
 assert.equal(await initialBrowse.getAttribute('aria-expanded'),'true','The count and Browse controls share expansion state');
 assert.deepEqual(await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),saves:saveCount,dialogs:browseDialogCalls})),emptyBrowseBefore,'Browsing logs must neither choose a directory nor save or change settings');
 // A slow Browse/scan may finish while an input is being edited. Keep its DOM
 // node and focus; only a later, user-initiated blur should submit the path.
 await page.waitForFunction(()=>!logSettings.logsLoading);
 await page.evaluate(()=>{window.draftReadOriginal=fakeFS.promises.readdir;window.draftGate=new Promise(resolve=>window.releaseDraftRead=resolve);fakeFS.promises.readdir=()=>draftGate;logSettings.refreshProfiles();});
 await initialBrowse.click();await page.waitForFunction(()=>logSettings.logsLoading&&!!document.querySelector('.asl-log-panel'));
 const draftSaves=await page.evaluate(()=>saveCount);
 const draftDirectory=page.locator('.asl-profile-directory input').first();
 await draftDirectory.fill(fixturePath('StillTyping'));
 await page.evaluate(()=>{window.draftInput=document.querySelector('.asl-profile-directory input');releaseDraftRead([]);});
 await page.waitForFunction(()=>!logSettings.logsLoading);
 assert.equal(await page.evaluate(()=>document.querySelector('.asl-profile-directory input')===draftInput&&document.activeElement===draftInput),true,'Background metadata completion preserves the editor and focus');
 assert.equal(await draftDirectory.inputValue(),fixturePath('StillTyping'));assert.equal(await page.evaluate(()=>saveCount),draftSaves,'Background completion does not submit an unfinished path');
 await draftDirectory.fill(fixturePath('TypedAndCommitted'));await draftDirectory.press('Tab');
 await page.waitForFunction(()=>config.store.autoSessionLogger.profileDirectories.api===fixturePath('TypedAndCommitted')&&!logSettings.logsLoading);
 assert.equal(await page.evaluate(()=>saveCount),draftSaves+1,'A user blur still commits exactly once');
 await page.evaluate(()=>{window.draftGate=new Promise(resolve=>window.releaseDraftRead=resolve);logSettings.refreshLogs();});
 await page.waitForFunction(()=>logSettings.logsLoading);
 const draftSearch=page.locator('.asl-log-toolbar input[type=search]');await draftSearch.fill('unfinished-filter');
 await page.evaluate(()=>{window.draftSearchInput=document.querySelector('.asl-log-toolbar input[type=search]');releaseDraftRead([]);});
 await page.waitForFunction(()=>!logSettings.logsLoading);
 assert.equal(await page.evaluate(()=>document.querySelector('.asl-log-toolbar input[type=search]')===draftSearchInput&&document.activeElement===draftSearchInput),true,'Background completion preserves search input focus');
 assert.equal(await draftSearch.inputValue(),'unfinished-filter');assert.equal(await page.evaluate(()=>logSettings.logSearch),'','Background completion does not submit search drafts');
 await draftSearch.press('Tab');assert.equal(await page.evaluate(()=>logSettings.logSearch),'unfinished-filter');
 await draftSearch.fill('');await draftSearch.press('Tab');
 await page.evaluate(()=>{window.draftGate=new Promise(resolve=>window.releaseDraftRead=resolve);logSettings.refreshLogs();});
 await page.getByRole('tab',{name:'常规',exact:true}).click();await page.evaluate(()=>{window.generalPageBeforeRead=document.querySelector('#tsm-suite-general');releaseDraftRead([]);});
 await page.waitForFunction(()=>!logSettings.logsLoading);
 assert.equal(await page.evaluate(()=>logSettings.activePage==='general'&&document.querySelector('#tsm-suite-general')===generalPageBeforeRead),true,'Late log reads do not replace another settings page');
 await page.getByRole('tab',{name:'日志',exact:true}).click();await page.evaluate(()=>{fakeFS.promises.readdir=draftReadOriginal;});
 // Main save failures roll back; a failed auxiliary record must not falsely
 // roll back a directory that was already committed to the main configuration.
 await page.evaluate(()=>{window.directorySaveOriginal=config.save;window.directoryWriteOriginal=logSettings.directoryStore.write;window.directoryWriteCalls=0;logSettings.directoryStore.write=(...args)=>{directoryWriteCalls++;return directoryWriteOriginal.apply(logSettings.directoryStore,args);};config.save=async()=>{throw Error('Injected directory config failure');};});
 await draftDirectory.fill(fixturePath('MustNotCommit'));await draftDirectory.dispatchEvent('change');
 await page.waitForFunction(()=>!document.querySelector('.asl-profile-directory input').disabled&&!![...document.querySelectorAll('.text-danger')].find(e=>e.textContent==='Injected directory config failure'));
 assert.equal(await draftDirectory.inputValue(),fixturePath('TypedAndCommitted'));
 assert.equal(await page.evaluate(()=>config.store.autoSessionLogger.profileDirectories.api),fixturePath('TypedAndCommitted'));assert.equal(await page.evaluate(()=>directoryWriteCalls),0,'A failed main save never writes the auxiliary record');
 await page.evaluate(()=>{config.save=directorySaveOriginal;logSettings.directoryStore.write=()=>{directoryWriteCalls++;return false;};});
 await draftDirectory.fill(fixturePath('CommittedWithoutRecovery'));await draftDirectory.dispatchEvent('change');
 await page.waitForFunction(()=>!!document.querySelector('.asl-directory-warning'));
 assert.equal(await draftDirectory.inputValue(),fixturePath('CommittedWithoutRecovery'));
 assert.equal(await page.evaluate(()=>logSettings.directoryStore.specific(config.store.profiles[0])),fixturePath('CommittedWithoutRecovery'));
 assert((await page.locator('.asl-directory-warning').textContent()).includes('日志目录已保存并生效'));
 await page.evaluate(()=>{config.store.sessionManager.language='en-US';window.dispatchEvent(new Event('tabby-session-suite-language-changed'));});
 assert((await page.locator('.asl-directory-warning').textContent()).includes('Log directory saved and active'));
 await page.evaluate(()=>{config.store.sessionManager.language='zh-CN';window.dispatchEvent(new Event('tabby-session-suite-language-changed'));logSettings.directoryStore.write=directoryWriteOriginal;});
 await page.locator('settings-tab .card input.form-control').first().fill(fixturePath('ProfileLogs'));await page.locator('settings-tab .card input.form-control').first().dispatchEvent('change');await page.waitForFunction(()=>config.store.autoSessionLogger.profileDirectories.api===fixturePath('ProfileLogs'));
 await page.waitForFunction(()=>!document.querySelector('.asl-directory-warning'));
 console.log('PASS R4/R5 directory UI: pending Browse preserves drafts/focus, user blur saves once, late reads preserve selected page, main failure rolls back and auxiliary failure keeps the committed path with bilingual warnings');
 assert(await page.evaluate(()=>[...memoryFS.values()].some(x=>JSON.parse(x).byId.api===fixturePath('ProfileLogs'))));
 // A default directory edit updates inherited-path hints without rebuilding
 // another profile editor, including when the default save completes late.
 const defaultDirectoryInput=page.locator('#tsm-default-log-directory'),defaultBeforeHints=await defaultDirectoryInput.inputValue();
 await draftDirectory.fill('');await draftDirectory.press('Tab');await page.waitForFunction(()=>config.store.autoSessionLogger.profileDirectories.api===''&&!logSettings.logsLoading);
 await defaultDirectoryInput.fill(fixturePath('UpdatedDefault'));await defaultDirectoryInput.press('Tab');
 await page.waitForFunction(()=>document.querySelector('.asl-profile-directory input').placeholder===fixturePath('UpdatedDefault')&&!logSettings.logsLoading);
 assert.equal(await draftDirectory.getAttribute('title'),fixturePath('UpdatedDefault'),'Empty profile paths show the current default in their tooltip');
 await page.evaluate(()=>{window.defaultSyncSaveOriginal=config.save;config.save=async()=>{await new Promise(resolve=>window.releaseDefaultSave=resolve);return defaultSyncSaveOriginal();};});
 await defaultDirectoryInput.fill(fixturePath('DefaultAfterWait'));await defaultDirectoryInput.press('Tab');await page.waitForFunction(()=>typeof releaseDefaultSave==='function');
 await draftDirectory.fill(fixturePath('InProgress'));await page.evaluate(()=>{window.defaultSyncDraftInput=document.querySelector('.asl-profile-directory input');releaseDefaultSave();});
 await page.waitForFunction(()=>document.querySelector('.asl-profile-directory input').placeholder===fixturePath('DefaultAfterWait')&&!logSettings.logsLoading);
 assert.equal(await page.evaluate(()=>document.querySelector('.asl-profile-directory input')===defaultSyncDraftInput&&document.activeElement===defaultSyncDraftInput),true,'A delayed default save preserves the other active editor');
 assert.equal(await draftDirectory.inputValue(),fixturePath('InProgress'));assert.equal(await page.evaluate(()=>config.store.autoSessionLogger.profileDirectories.api),'','Hint synchronization does not submit another profile draft');
 await page.evaluate(()=>{config.save=defaultSyncSaveOriginal;});await draftDirectory.fill('');await draftDirectory.press('Tab');
 await defaultDirectoryInput.fill(defaultBeforeHints);await defaultDirectoryInput.press('Tab');await page.waitForFunction(value=>config.store.autoSessionLogger.defaultDirectory===value&&!logSettings.logsLoading,defaultBeforeHints);
 await draftDirectory.fill(fixturePath('ProfileLogs'));await draftDirectory.press('Tab');await page.waitForFunction(()=>config.store.autoSessionLogger.profileDirectories.api===fixturePath('ProfileLogs')&&!logSettings.logsLoading);
 console.log('PASS default directory hints: manual changes and delayed saves update inherited paths while preserving another active draft');
 for(const key of ['liquidGlass','modernGradient','warmFrost','ghibliSky','playfulNeo']){await page.evaluate(key=>{svc.themePreset=key;svc.applyAppearance()},key);assert.equal(await page.locator('settings-tab input.form-control').first().evaluate(e=>getComputedStyle(e).textShadow),'none');}
 await page.evaluate(()=>{config.store.sessionManager.language='en-US';window.dispatchEvent(new Event('tabby-session-suite-language-changed'))});assert.equal(await page.locator('settings-tab h3').textContent(),'Tabby Session Suite');
 await page.getByRole('button',{name:'Collapse All',exact:true}).click();assert.equal(await page.locator('settings-tab .card').count(),0);await page.getByRole('button',{name:'Expand All',exact:true}).click();assert.equal(await page.locator('settings-tab .card').count(),1);
 await page.locator('settings-tab').getByRole('button',{name:'Browse',exact:true}).first().click();await page.waitForFunction(()=>config.store.autoSessionLogger.defaultDirectory===fixturePath('ChosenLogs'));
 assert.equal(await defaultDirectoryInput.inputValue(),fixturePath('ChosenLogs'));assert.equal(await page.locator('.asl-profile-directory input').first().getAttribute('placeholder'),fixturePath('ChosenLogs'),'The default chooser synchronizes profile hints without a full repaint');


 await page.evaluate(()=>{config.store.sessionManager.language='zh-CN';window.dispatchEvent(new Event('tabby-session-suite-language-changed'))});
 assert.deepEqual(await page.locator('.asl-suite-tab').allTextContents(),['常规','日志','外观']);
 await page.getByRole('tab',{name:'常规',exact:true}).click();
 await page.getByLabel('语言',{exact:true}).selectOption('en-US');
 await page.waitForFunction(()=>config.store.sessionManager.language==='en-US');
 assert(await page.locator('#tsm-suite-general').isVisible());assert.equal(await page.locator('settings-tab h3').textContent(),'Tabby Session Suite');
 await page.getByLabel('Display Mode',{exact:true}).selectOption('autohide');await page.waitForFunction(()=>config.store.sessionManager.dockMode==='autohide'&&svc.dockMode==='autohide');
 await page.getByLabel('Display Mode',{exact:true}).selectOption('pinned');await page.waitForFunction(()=>svc.dockMode==='pinned');
 await page.getByLabel('Panel Width',{exact:true}).evaluate(e=>{e.value='380';e.dispatchEvent(new Event('change',{bubbles:true}))});await page.waitForFunction(()=>config.store.sessionManager.sidebarWidth===380&&svc.sidebarWidth===380);
 await page.getByLabel('Font Size',{exact:true}).selectOption('20');await page.waitForFunction(()=>config.store.sessionManager.sidebarFontSize===20&&svc.sidebarFontSize===20);assert.equal(await page.locator('#tabby-session-manager-root').evaluate(e=>getComputedStyle(e).fontSize),'20px');
 for(const size of [11,16,22]){await page.getByLabel('Font Size',{exact:true}).selectOption(String(size));await page.waitForFunction(size=>svc.sidebarFontSize===size,size);assert.equal(await page.locator('#tabby-session-manager-root').evaluate(e=>getComputedStyle(e).fontSize),size+'px');const row=page.locator('.tsm2-profile').first();assert((await row.boundingBox()).height>=Math.ceil(size*2.3));}
 await page.getByLabel('Font Size',{exact:true}).selectOption('13');await page.waitForFunction(()=>svc.sidebarFontSize===13);
 await page.locator('#tsm-suite-general').getByLabel('Session Info',{exact:true}).selectOption('true');await page.waitForFunction(()=>config.store.sessionManager.sessionInfoExpanded===true);
 await page.locator('#tsm-suite-general').getByLabel('Session Info',{exact:true}).selectOption('false');await page.waitForFunction(()=>config.store.sessionManager.sessionInfoExpanded===false);
 await page.getByLabel('Panel Width',{exact:true}).evaluate(e=>{e.value='340';e.dispatchEvent(new Event('change',{bubbles:true}))});await page.waitForFunction(()=>svc.sidebarWidth===340);
 await page.getByRole('tab',{name:'Appearance',exact:true}).click();assert.equal(await page.locator('.asl-theme-choice').count(),8);
 for(let index=0;index<8;index++){await page.locator('.asl-theme-choice').nth(index).click();await page.waitForFunction(index=>config.store.sessionManager.themePreset===Object.keys(svc.getThemePalettes())[index],index);assert.equal(await page.locator('.asl-theme-choice[aria-pressed=true]').count(),1);}
 await page.getByLabel('Synchronize terminal colors',{exact:true}).check();await page.waitForFunction(()=>config.store.sessionManager.syncTerminalTheme===true);assert((await page.evaluate(()=>configureCalls))>0);
 await page.getByRole('button',{name:'Restore Original Theme and Colors',exact:true}).click();await page.waitForFunction(()=>config.store.sessionManager.syncHostTheme===false&&config.store.sessionManager.syncTerminalTheme===false);
 assert(await page.getByLabel('Synchronize terminal colors',{exact:true}).isDisabled());
 await page.getByLabel('Apply Theme to Tabby Interface',{exact:true}).check();await page.waitForFunction(()=>config.store.sessionManager.syncHostTheme===true);
 assert.equal(await page.evaluate(()=>config.store.autoSessionLogger.profileDirectories.api),fixturePath('ProfileLogs'));
 await page.getByRole('tab',{name:'General',exact:true}).click();await page.getByLabel('Language',{exact:true}).selectOption('zh-CN');await page.waitForFunction(()=>config.store.sessionManager.language==='zh-CN');
 await page.getByRole('tab',{name:'日志',exact:true}).click();assert(await page.locator('.asl-general').isVisible());

 // Exercise real timestamp controls before the existing bilingual/theme matrix.
 assert.equal(await page.locator('.asl-timestamp [role=switch]').count(),1,'The timestamp heading has a global switch');
 const master=page.locator('#tsm-timestamp-enabled'),globalStatus=page.locator('#tsm-timestamp-global-status');
 const timestampCells=page.locator('.asl-timestamp-cell select');
 const statusText={
   'zh-CN':'开启后，所有会话都会启用时间戳。你可以单独关闭某个会话的时间戳。',
   'en-US':'Turning this on enables timestamps for all sessions. You can then disable them for individual sessions.',
 };
 // Compare each visible control with the setting the recorder will actually use.
 const checkTimestampRows=async(enabled,expected)=>{
   assert.equal(await master.getAttribute('aria-checked'),String(enabled));
   assert.equal(await globalStatus.isVisible(),!enabled);
   const rows=await timestampCells.evaluateAll(cells=>Object.fromEntries(cells.map(cell=>{
     const label=cell.getAttribute('aria-label');
     const profile=config.store.profiles.find(p=>label===p.name+' · '+logSettings.t('Timestamp'));
     const effective=timestampTools.getTimestampSettings(config.store.autoSessionLogger,profile.id).enabled;
     return [profile.id,[cell.value,cell.disabled,effective]];
   })));
   assert.deepEqual(rows,Object.fromEntries(Object.entries(expected).map(([id,on])=>[id,[String(on),!enabled,on]])));
 };
 assert.equal(await page.getByRole('switch',{name:'启用时间戳',exact:true}).getAttribute('aria-checked'),'false');
 assert.equal(await page.evaluate(()=>config.store.autoSessionLogger.timestampEnabled),false,'New installations default to off');
 assert.equal(await globalStatus.textContent(),statusText['zh-CN']);
 assert.equal(await timestampCells.getAttribute('aria-describedby'),'tsm-timestamp-global-status');
 await checkTimestampRows(false,{api:false});
 assert.equal(await page.locator('#tsm-timestamp-format option:checked').textContent(),'默认格式');
 assert(await page.locator('#tsm-timestamp-custom').isHidden());
 assert.match(await page.locator('#tsm-timestamp-preview').textContent(),/^\[\d{4}-\d\d-\d\d \d\d:\d\d:\d\d\]$/);
 assert.deepEqual(await page.locator('.asl-timestamp-cell option').allTextContents(),['启用','禁用']);
 await page.evaluate(()=>{
   window.timestampEvents=0;
   window.addEventListener('tabby-session-suite-timestamp-changed',()=>timestampEvents++);
   window.originalProfiles=config.store.profiles;
   config.store.profiles=[...originalProfiles,{id:'second',name:'second',type:'ssh',group:'prod'}];
   delete config.store.autoSessionLogger.timestampEnabled;
   config.store.autoSessionLogger.profileTimestamps={api:true,second:false};
   logSettings.refreshProfiles();
 });
 await checkTimestampRows(false,{api:false,second:false});
 const apiTimestamp=page.getByLabel('production-api · 时间戳',{exact:true});
 await master.focus();await master.press('Space');
 await page.waitForFunction(()=>config.store.autoSessionLogger.timestampEnabled===true&&!logSettings.timestampSaving);
 assert.equal(await page.evaluate(()=>timestampEvents),1);
 assert.deepEqual(await page.evaluate(()=>config.store.autoSessionLogger.profileTimestamps),{});
 await checkTimestampRows(true,{api:true,second:true});
 const toggleApi=async value=>{
   await apiTimestamp.selectOption(String(value));
   await page.waitForFunction(on=>config.store.autoSessionLogger.profileTimestamps.api===on&&!logSettings.timestampSaving,value);
 };
 await toggleApi(false);
 await checkTimestampRows(true,{api:false,second:true});
 await page.evaluate(()=>{
   config.store.profiles.push({id:'new',name:'new-session',type:'ssh',group:'prod'});
   logSettings.refreshProfiles();
 });
 await checkTimestampRows(true,{api:false,second:true,new:true});
 await toggleApi(true);
 await checkTimestampRows(true,{api:true,second:true,new:true});
 await toggleApi(false);
 // A rejected global switch must not discard the existing per-profile exception.
 const eventsWithException=await page.evaluate(()=>timestampEvents);
 await page.evaluate(()=>{window.restoreTimestampSave=config.save;config.save=async()=>{throw Error('Injected failure')};});
 await master.click();
 await page.waitForFunction(()=>!!logSettings.timestampSaveError&&!logSettings.timestampSaving);
 await checkTimestampRows(true,{api:false,second:true,new:true});
 assert.equal(await page.evaluate(()=>timestampEvents),eventsWithException);
 await page.evaluate(()=>{config.save=restoreTimestampSave;delete window.restoreTimestampSave;});
 await master.click();
 await page.waitForFunction(()=>config.store.autoSessionLogger.timestampEnabled===false&&!logSettings.timestampSaving);
 await checkTimestampRows(false,{api:false,second:false,new:false});
 assert.deepEqual(await page.evaluate(()=>config.store.autoSessionLogger.profileTimestamps),{});
 assert(await page.locator('#tsm-timestamp-format').isEnabled());
 await page.locator('#tsm-timestamp-format').selectOption('custom');await page.waitForFunction(()=>config.store.autoSessionLogger.timestampFormat==='custom'&&!logSettings.timestampSaving);
 assert(await page.locator('#tsm-timestamp-custom').isEnabled(),'Formats remain editable while globally disabled');
 await page.locator('#tsm-timestamp-enabled').click();await page.waitForFunction(()=>config.store.autoSessionLogger.timestampEnabled===true&&!logSettings.timestampSaving);
 await checkTimestampRows(true,{api:true,second:true,new:true});
 await page.evaluate(()=>{config.store.profiles=originalProfiles;delete window.originalProfiles;logSettings.refreshProfiles();});
 await page.waitForFunction(()=>logSettings.profileEntries.length===1&&!logSettings.logsLoading);
 await page.evaluate(()=>{config.store.autoSessionLogger.timestampEnabled=false;watchers.forEach(fn=>fn());});
 await page.waitForFunction(()=>document.querySelector('#tsm-timestamp-enabled').getAttribute('aria-checked')==='false');
 await checkTimestampRows(false,{api:false});
 await page.evaluate(()=>{config.store.autoSessionLogger.timestampEnabled=true;watchers.forEach(fn=>fn());});
 await page.waitForFunction(()=>document.querySelector('#tsm-timestamp-enabled').getAttribute('aria-checked')==='true');
 await checkTimestampRows(true,{api:true});
 console.log('PASS timestamps: off by default, all sessions on, individual exceptions, new sessions, failed saves and global reset');
 await page.locator('#tsm-timestamp-format').selectOption('custom');
 await page.waitForFunction(()=>config.store.autoSessionLogger.timestampFormat==='custom'&&!logSettings.timestampSaving);
 const customPattern='YYYY/MM/DD HH:mm:ss.SSS [local] Z';
 await page.locator('#tsm-timestamp-custom').fill(customPattern);
 assert.match(await page.locator('#tsm-timestamp-preview').textContent(),/^\[\d{4}\/\d\d\/\d\d \d\d:\d\d:\d\d\.\d{3} local [+-]\d\d:\d\d\]$/);
 await page.locator('#tsm-timestamp-custom').dispatchEvent('change');
 await page.waitForFunction(pattern=>config.store.autoSessionLogger.timestampCustomFormat===pattern&&!logSettings.timestampSaving,customPattern);
 const timestampSaved=await page.evaluate(()=>JSON.stringify(config.store.autoSessionLogger));
 const eventsBeforeInvalid=await page.evaluate(()=>timestampEvents);
 await page.locator('#tsm-timestamp-custom').fill('YYYY-unknown');
 await page.locator('#tsm-timestamp-custom').dispatchEvent('change');
 assert.equal(await page.locator('#tsm-timestamp-custom').getAttribute('aria-invalid'),'true');
 assert(await page.locator('#tsm-timestamp-error').isVisible());
 assert.equal(await page.evaluate(()=>JSON.stringify(config.store.autoSessionLogger)),timestampSaved);
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeInvalid);
 await page.locator('#tsm-suite-tab-appearance').click();await page.locator('#tsm-suite-tab-logging').click();
 assert.equal(await page.locator('#tsm-timestamp-custom').inputValue(),'YYYY-unknown','Invalid drafts survive a settings tab switch');
 await page.evaluate(()=>{config.store.sessionManager.language='en-US';window.dispatchEvent(new Event('tabby-session-suite-language-changed'));});
 assert.match(await page.locator('#tsm-timestamp-error').textContent(),/Unsupported format token/);
 assert.equal(await page.locator('#tsm-timestamp-custom').inputValue(),'YYYY-unknown');
 await page.locator('#tsm-timestamp-custom').fill(customPattern);await page.locator('#tsm-timestamp-custom').dispatchEvent('change');
 await page.waitForFunction(()=>!logSettings.timestampSaving&&!logSettings.timestampDraftPattern);
 await page.evaluate(()=>{window.timestampSaveOriginal=config.save;config.save=async()=>{throw Error('Timestamp disk failure')};});
 const eventsBeforeFailure=await page.evaluate(()=>timestampEvents);
 await page.getByRole('switch',{name:'Enable timestamps',exact:true}).click();
 await page.waitForFunction(()=>!!logSettings.timestampSaveError&&!logSettings.timestampSaving);
 assert.equal(await page.locator('#tsm-timestamp-enabled').getAttribute('aria-checked'),'true');
 assert.equal(await page.evaluate(()=>config.store.autoSessionLogger.timestampEnabled),true,'Failed global saves roll back');
 assert.equal(await page.locator('.asl-timestamp-cell select').inputValue(),'true');
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeFailure);
 await page.locator('.asl-timestamp-cell select').selectOption('false');
 await page.waitForFunction(()=>!!logSettings.timestampSaveError);
 assert.equal(await page.locator('.asl-timestamp-cell select').inputValue(),'true');
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeFailure);
 assert.equal(await page.evaluate(()=>config.store.autoSessionLogger.__timestampPending),undefined);
 assert(await page.getByText('Could not save timestamp settings. Previous settings are still active.',{exact:true}).isVisible());
 await page.locator('#tsm-timestamp-custom').fill('HH:mm');await page.locator('#tsm-timestamp-custom').dispatchEvent('change');
 await page.waitForFunction(()=>!logSettings.timestampSaving&&document.querySelector('#tsm-timestamp-custom').value!=='HH:mm');
 assert.equal(await page.locator('#tsm-timestamp-custom').inputValue(),customPattern);
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeFailure);
 await page.evaluate(()=>{config.save=()=>new Promise(resolve=>{window.releaseTimestampSave=resolve});logSettings.timestampSaveError='';logSettings.render();});
 await page.locator('#tsm-timestamp-enabled').click();
 await page.waitForFunction(()=>!!config.store.autoSessionLogger.__timestampPending);
 assert.equal(await page.evaluate(()=>timestampTools.getTimestampSettings(config.store.autoSessionLogger.__timestampPending,'api').enabled),true,'Pending global changes use the committed snapshot');
 assert(await timestampCells.isDisabled(),'An in-flight global save must lock per-profile controls immediately');
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeFailure);
 await page.evaluate(()=>logSettings.render());
 assert.equal(await page.locator('#tsm-timestamp-enabled').getAttribute('aria-checked'),'true');
 assert(await page.locator('#tsm-timestamp-enabled').isDisabled());
 assert.equal(await page.locator('.asl-timestamp-cell select').inputValue(),'true');
 await page.evaluate(()=>releaseTimestampSave());await page.waitForFunction(()=>!logSettings.timestampSaving&&!config.store.autoSessionLogger.__timestampPending);
 await checkTimestampRows(false,{api:false});
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeFailure+1);
 await page.evaluate(()=>{config.save=timestampSaveOriginal;});
 await page.locator('#tsm-timestamp-enabled').click();await page.waitForFunction(()=>config.store.autoSessionLogger.timestampEnabled===true&&!logSettings.timestampSaving);
 assert.equal(await page.locator('#tsm-timestamp-custom').inputValue(),customPattern,'The master switch preserves the custom format');
 const eventsBeforeDelayedProfile=await page.evaluate(()=>timestampEvents);
 await page.evaluate(()=>{config.save=()=>new Promise(resolve=>{window.releaseTimestampSave=resolve});});
 await page.locator('.asl-timestamp-cell select').selectOption('false');
 await page.waitForFunction(()=>!!config.store.autoSessionLogger.__timestampPending);
 assert.equal(await page.evaluate(()=>timestampTools.getTimestampSettings(config.store.autoSessionLogger.__timestampPending,'api').enabled),true);
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeDelayedProfile);
 assert.equal(await page.evaluate(()=>JSON.stringify(config.store.autoSessionLogger).includes('__timestampPending')),false);
 await page.evaluate(()=>releaseTimestampSave());
 await page.waitForFunction(()=>!logSettings.timestampSaving&&!config.store.autoSessionLogger.__timestampPending);
 assert.equal(await page.locator('.asl-timestamp-cell select').inputValue(),'false');
 assert.equal(await page.evaluate(()=>timestampEvents),eventsBeforeDelayedProfile+1);
 await page.evaluate(()=>{config.save=timestampSaveOriginal;});
 await page.locator('.asl-timestamp-help summary').click();
 await page.waitForFunction(()=>document.querySelector('.asl-timestamp-help').open);
 assert(!/[\u3400-\u9fff]/.test(await page.locator('.asl-timestamp').innerText()),'All timestamp controls, errors and help must be translated');
 await page.locator('.asl-timestamp-help summary').click();
 await page.waitForFunction(()=>!document.querySelector('.asl-timestamp-help').open&&!logSettings.timestampHelpOpen);
 const themes=['graphiteGlass','obsidianChampagne','warmFrost','nocturneGlass','ghibliSky','playfulNeo','liquidGlass','modernGradient'];
 for(const lang of ['zh-CN','en-US'])for(const width of [1160,760]){
   await page.setViewportSize({width,height:960});
   await page.evaluate(lang=>{config.store.sessionManager.language=lang;window.dispatchEvent(new Event('tabby-session-suite-language-changed'));},lang);
   for(const key of themes){
     await page.evaluate(key=>{svc.themePreset=key;svc.applyAppearance()},key);
     for(const globallyEnabled of [false,true]){
     await page.evaluate(enabled=>{Object.assign(config.store.autoSessionLogger,{timestampEnabled:enabled,profileTimestamps:{}});logSettings.render();},globallyEnabled);
     assert(await page.locator('#tsm-timestamp-enabled').isVisible());
     await checkTimestampRows(globallyEnabled,{api:globallyEnabled});
     if(!globallyEnabled)assert.equal(await globalStatus.textContent(),statusText[lang]);
     if(lang==='en-US')assert(!/[\u3400-\u9fff]/.test(await page.locator('.asl-timestamp').innerText()),'The global switch and disabled status are translated');
     const timestampHeading=await page.locator('.asl-timestamp-heading').evaluate(row=>{const heading=row.querySelector('h5').getBoundingClientRect(),toggle=row.querySelector('#tsm-timestamp-enabled').getBoundingClientRect(),bounds=row.getBoundingClientRect();return {fits:heading.right<=toggle.left&&toggle.right<=bounds.right+1,right:Math.abs(toggle.right-bounds.right)<2,visible:getComputedStyle(row.querySelector('#tsm-timestamp-enabled')).opacity!=='0'};});
     assert.deepEqual(timestampHeading,{fits:true,right:true,visible:true},lang+' '+width+' '+key+' timestamp heading layout');
     const issues=await page.locator('.tsm-log-settings').evaluate(root=>{
       const issues=[];for(const b of root.querySelectorAll('button')){if(!b.getClientRects().length)continue;const s=getComputedStyle(b);if(s.whiteSpace!=='nowrap'&&!b.classList.contains('asl-group-toggle'))issues.push('button wraps');if(b.scrollWidth>b.clientWidth+2)issues.push('button clipped '+b.textContent);}
       if(root.scrollWidth>root.clientWidth+2)issues.push('horizontal overflow');
       for(const select of root.querySelectorAll('.asl-timestamp-cell select'))if(select.getClientRects().length&&select.clientWidth<72)issues.push('timestamp selector too narrow');
       for(const row of root.querySelectorAll('.card>.asl-profile-grid')){const boxes=[...row.children].map(e=>e.getBoundingClientRect());if(boxes.length!==5)issues.push('profile column count');const centers=boxes.map(box=>box.top+box.height/2);if(Math.max(...centers)-Math.min(...centers)>2)issues.push('profile controls wrap onto multiple lines');for(let a=0;a<boxes.length;a++)for(let b=a+1;b<boxes.length;b++)if(Math.min(boxes[a].right,boxes[b].right)>Math.max(boxes[a].left,boxes[b].left)+1&&Math.min(boxes[a].bottom,boxes[b].bottom)>Math.max(boxes[a].top,boxes[b].top)+1)issues.push('profile controls overlap');}
       return issues;
     });assert.deepEqual(issues,[],lang+' '+width+' '+key);
     }
   }
 }
 await page.setViewportSize({width:1160,height:960});
  await page.evaluate(()=>{config.store.sessionManager.language='zh-CN';svc.themePreset='nocturneGlass';svc.applyAppearance();window.dispatchEvent(new Event('tabby-session-suite-language-changed'));const e=logSettings.profileEntries[0];e.logsExpanded=true;e.logs=[{name:'2026-10-27_14-32-08-125_production-api_a1b2c3.log',size:123456,mtime:new Date('2026-10-27T06:32:08Z')}];logSettings.render();});

 assert.equal(await page.locator('.asl-log-row').count(),1);
 assert.equal(await page.locator('.asl-log-count').textContent(),'1');
 assert.equal(await page.locator('.asl-log-panel .asl-directory').count(),0,'Expanded logs do not repeat the profile directory');
 assert.equal(await page.locator('.card>.asl-profile-grid>.asl-profile-directory>.form-control').inputValue(),fixturePath('ProfileLogs'));
 assert.equal(await page.locator('.card>.asl-profile-grid>.asl-profile-directory>.form-control').getAttribute('title'),fixturePath('ProfileLogs'));
 assert.equal(await page.locator('.asl-profile-grid .asl-log-count').count(),1);
 assert.equal(await page.locator('.asl-log-toolbar input[type=search]').count(),1);
 const checkExpanded=async()=>{assert.deepEqual(await page.locator('.tsm-log-settings').evaluate(root=>[...root.querySelectorAll('button')].filter(b=>b.scrollWidth>b.clientWidth+2).map(b=>b.textContent)),[])};
 await checkExpanded();

 await page.screenshot({path:path.join(root,'artifacts/log-settings-restored-zh.png'),fullPage:true});
 await page.locator('.asl-timestamp').screenshot({path:path.join(root,'artifacts/timestamp-master-zh.png')});
 await page.setViewportSize({width:760,height:960});
 await page.evaluate(()=>{config.store.sessionManager.language='en-US';window.dispatchEvent(new Event('tabby-session-suite-language-changed'));});
 assert(await page.locator('.asl-log-toolbar').isVisible());
 assert.equal(await page.locator('.tsm-log-settings').evaluate(e=>e.scrollWidth<=e.clientWidth+2),true);
 await checkExpanded();
 await page.screenshot({path:path.join(root,'artifacts/log-settings-restored-en-narrow.png'),fullPage:true});
 await page.locator('.asl-timestamp').screenshot({path:path.join(root,'artifacts/timestamp-master-en-narrow.png')});

 // Check measured table widths, including the former 660 px container breakpoint.
 // All controls, including expanded log tools, must fit without horizontal scrolling.
 await page.setViewportSize({width:1600,height:1100});
 await page.evaluate(()=>{
   const cfg=config.store.autoSessionLogger,host=document.querySelector('settings-tab');
   window.profileLayoutBefore={profiles:config.store.profiles,groups:config.store.groups,profileDirectories:cfg.profileDirectories,profileDirectoryKeys:cfg.profileDirectoryKeys,profileDirectoryNames:cfg.profileDirectoryNames,profileRecords:cfg.profiles,profileTimestamps:cfg.profileTimestamps,collapsedGroups:cfg.collapsedGroups,hostStyle:host.getAttribute('style'),memory:[...memoryFS],readdir:fakeFS.promises.readdir,lstat:fakeFS.promises.lstat,openPath:logSettings.electron.shell.openPath,logSearch:logSettings.logSearch,logSort:logSettings.logSort};
   config.store.profiles=[...config.store.profiles,
     {id:'layout-development',name:'development-with-a-very-long-session-name-that-stays-on-one-line',type:'ssh',group:'prod',options:{host:'192.0.2.11',port:22,user:'test'}},
     {id:'layout-test',name:'test-server',type:'ssh',group:'prod',options:{host:'192.0.2.12',port:22,user:'test'}},
     {id:'layout-child',name:'nested-session-with-a-long-name',type:'ssh',group:'layout-child-group',options:{host:'192.0.2.13',port:22,user:'test'}}];
   config.store.groups=[...config.store.groups,{id:'layout-child-group',name:'Nested fixtures',parentGroupId:'prod'}];
   cfg.profileDirectories={...cfg.profileDirectories,'layout-development':fixturePath('TabbyLogs/development/'+('long-folder/'.repeat(12))),'layout-test':fixturePath('TabbyLogs/test'),'layout-child':fixturePath('TabbyLogs/nested/'+('child-folder/'.repeat(10)))};
   cfg.profileTimestamps={...cfg.profileTimestamps,'layout-development':true,'layout-test':false,'layout-child':true};
   cfg.collapsedGroups={...cfg.collapsedGroups,prod:false,'layout-child-group':false};
   window.adaptiveFixtureLogs=[
     {name:'2026-12-15_18-00-00-001_test-server_abcdef.log',size:588,mtime:new Date('2026-12-15T10:00:00Z')},
     {name:'2026-12-14_08-30-00-002_test-server_123456.log',size:1300,mtime:new Date('2026-12-14T00:30:00Z')},
     {name:'2026-12-13_08-30-00-003_'+('long-output-'.repeat(12))+'_'+logCore.profileLogTag('layout-test')+'_fedcba.log',size:900,mtime:new Date('2026-12-13T00:30:00Z')},
     {name:'2026-12-12_01-00-00-004_other-session_abcdef.log',size:400,mtime:new Date('2026-12-12T01:00:00Z')}];
   fakeFS.promises.readdir=async()=>adaptiveFixtureLogs.map(log=>({name:log.name,isFile:()=>true}));
   fakeFS.promises.lstat=async file=>{const log=adaptiveFixtureLogs.find(log=>logModules.path.basename(file)===log.name);return {isFile:()=>true,isSymbolicLink:()=>false,size:log?.size||0,mtime:log?.mtime||new Date(0)};};
   window.openedFixtureFolders=[];logSettings.electron.shell.openPath=async directory=>{openedFixtureFolders.push(directory);return '';};
   memoryFS.set(cfg.profileDirectories['layout-test'],'fixture directory');
   logSettings.logSearch='';logSettings.logSort='newest';
   logSettings.refreshProfiles();
 });
 await page.waitForFunction(()=>logSettings.profileEntries.length===4&&!logSettings.logsLoading);
 const fixtureBrowse=page.locator('.asl-profile-grid').filter({has:page.locator('.asl-profile-name',{hasText:'test-server'})}).locator('.asl-browse-logs');
 const fixtureBrowseBefore=await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),saves:saveCount,dialogs:browseDialogCalls}));
 assert.equal(await fixtureBrowse.getAttribute('aria-expanded'),'false');
 await fixtureBrowse.click();await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&document.querySelectorAll('.asl-log-row').length===3);
 assert.equal(await fixtureBrowse.getAttribute('aria-expanded'),'true');
 assert.equal(await page.locator('.asl-log-row').count(),3,'A real Browse click loads and filters the selected profile metadata');
 await fixtureBrowse.click();await page.waitForFunction(()=>!logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&!document.querySelector('.asl-log-panel'));
 assert.equal(await fixtureBrowse.getAttribute('aria-expanded'),'false','A second Browse click collapses the selected profile');
 // A late metadata read must not reopen a panel the user has already closed.
 await page.evaluate(()=>{window.browseLoadOriginal=logSettings.loadLogsForEntry;window.finishBrowseLoad=null;window.delayedBrowseCompleted=false;logSettings.loadLogsForEntry=async function(entry){if(entry.id==='layout-test'){await new Promise(resolve=>finishBrowseLoad=resolve);try{return await browseLoadOriginal.call(this,entry);}finally{delayedBrowseCompleted=true;}}return browseLoadOriginal.call(this,entry);};});
 await fixtureBrowse.click();await page.waitForFunction(()=>typeof finishBrowseLoad==='function'&&logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded);
 await fixtureBrowse.click();await page.waitForFunction(()=>!logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&!document.querySelector('.asl-log-panel'));
 await page.evaluate(()=>{logSettings.loadLogsForEntry=browseLoadOriginal;finishBrowseLoad();});
 await page.waitForFunction(()=>delayedBrowseCompleted&&!logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&!document.querySelector('.asl-log-panel'));
 await fixtureBrowse.click();await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&document.querySelectorAll('.asl-log-row').length===3);
 assert.deepEqual(await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),saves:saveCount,dialogs:browseDialogCalls})),fixtureBrowseBefore,'Browse and late log reads leave configuration and the directory chooser untouched');
 const setTableWidth=async width=>{
   const actual=await page.evaluate(target=>{
     const host=document.querySelector('settings-tab');host.style.marginLeft='350px';host.style.padding='0';host.style.boxSizing='content-box';host.style.width=(target+32)+'px';
     const table=document.querySelector('.asl-profile-table');
     for(let attempt=0;attempt<3;attempt++){const delta=target-table.clientWidth;if(Math.abs(delta)<1)break;host.style.width=(parseFloat(host.style.width)+delta)+'px';}
     for(const region of document.querySelectorAll('.asl-profile-table'))region.scrollLeft=0;
     return table.clientWidth;
   },width);
   assert(Math.abs(actual-width)<=1,'Measured profile table width: expected '+width+', got '+actual);
 };
 const inspectProfileTables=()=>{
   const root=document.querySelector('.tsm-log-settings'),tables=[...root.querySelectorAll('.asl-profile-table')],issues=[],metrics=[];
   if(root.scrollWidth>root.clientWidth+2)issues.push('outer settings overflow');
   if(tables.length!==2)issues.push('nested table missing');
   const within=(box,bounds)=>box.width>0&&box.height>0&&box.left>=bounds.left-1&&box.right<=bounds.right+1;
   const sameLine=elements=>{const boxes=elements.map(element=>element.getBoundingClientRect()),centers=boxes.map(box=>box.top+box.height/2);return boxes.length>0&&Math.max(...centers)-Math.min(...centers)<=2;};
   const optionTextFits=select=>{const style=getComputedStyle(select),context=document.createElement('canvas').getContext('2d');context.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;const textWidth=Math.max(...[...select.options].map(option=>{const text=option.textContent||'';return context.measureText(text).width+(parseFloat(style.letterSpacing)||0)*Math.max(0,text.length-1);})),nativeArrow=style.appearance==='none'?0:18;return textWidth<=select.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-nativeArrow+1;};
   const management=root.querySelector('.asl-section-heading'),actions=[...management.querySelectorAll('.asl-controls button')];
   if(actions.length!==3||!sameLine(actions))issues.push('management actions are not one row');
   for(const action of actions)if(!within(action.getBoundingClientRect(),management.getBoundingClientRect())||action.scrollWidth>action.clientWidth+2)issues.push('management action clipped');
   let totalRows=0;
   for(const table of tables){
     const content=table.querySelector('.asl-profile-table-content'),header=content?.querySelector(':scope>.asl-column-head'),rows=[...content?.querySelectorAll(':scope>.card>.asl-profile-grid')||[]];
     const bounds=table.getBoundingClientRect();
     if(table.scrollWidth>table.clientWidth+2||content.scrollWidth>content.clientWidth+2)issues.push('profile table requires horizontal scrolling');
     if(!header||header.getBoundingClientRect().height===0){issues.push('table header hidden');continue;}
     const headings=[...header.children].map(el=>el.getBoundingClientRect());
     if(headings.length!==5)issues.push('header column count');
     const rowMetrics=[];
     for(const row of rows){
       totalRows++;const controls=[...row.children],boxes=controls.map(el=>el.getBoundingClientRect()),centers=boxes.map(box=>box.top+box.height/2);
       if(boxes.length!==5)issues.push('row column count');
       if(Math.max(...centers)-Math.min(...centers)>2)issues.push('row wraps');
       for(let index=0;index<boxes.length;index++){
         const center=boxes[index].left+boxes[index].width/2,headerCenter=headings[index].left+headings[index].width/2;
         if(Math.abs(center-headerCenter)>2)issues.push('header and row column misaligned: '+index);
         if(index&&boxes[index].left<boxes[index-1].right-1)issues.push('row control overlap');
         if(!within(boxes[index],bounds))issues.push('profile control outside available width: '+index);
       }
       const directoryInput=controls[1].querySelector('input.form-control'),directoryPicker=controls[1].querySelector('.asl-pick-directory');
       if(!directoryInput||directoryInput.clientWidth<36)issues.push('directory field not editable at narrow width: '+JSON.stringify({profile:controls[0].textContent,input:directoryInput?.clientWidth,wrapper:controls[1].clientWidth,table:table.clientWidth,computed:directoryInput&&Object.fromEntries(['width','maxWidth','minWidth','borderLeftWidth','borderRightWidth','paddingLeft','paddingRight','boxSizing','flex','position'].map(key=>[key,getComputedStyle(directoryInput)[key]])),wrapperDisplay:getComputedStyle(controls[1]).display}));
       if(directoryInput&&directoryInput.title!==directoryInput.value)issues.push('profile directory loses its full value or tooltip');
       if(!directoryPicker)issues.push('profile directory chooser is missing');
       else{const pickerBounds=directoryPicker.getBoundingClientRect(),fieldBounds=controls[1].getBoundingClientRect(),inputStyle=getComputedStyle(directoryInput);if(pickerBounds.left<fieldBounds.left-1||pickerBounds.right>fieldBounds.right+1||pickerBounds.top<fieldBounds.top-1||pickerBounds.bottom>fieldBounds.bottom+1)issues.push('profile directory chooser is outside its field');if(pickerBounds.width<22||pickerBounds.height<22)issues.push('profile directory chooser is not reachable');if(parseFloat(inputStyle.paddingRight)<pickerBounds.width)issues.push('profile directory text overlaps its chooser');if(directoryPicker.title!==logSettings.t('Choose log directory')||directoryPicker.getAttribute('aria-label')!==directoryPicker.title)issues.push('profile directory chooser lacks its translated label');}
       const timestampSelect=controls[2].querySelector('select');
       if(timestampSelect.clientWidth<72)issues.push('timestamp field too narrow');
       if(!optionTextFits(timestampSelect))issues.push('timestamp option text clipped');
       if(controls[4].scrollWidth>controls[4].clientWidth+2)issues.push('browse label clipped');
       if(controls[0].title!==controls[0].textContent)issues.push('full profile name unavailable');
       rowMetrics.push({name:controls[0].textContent,centerYSpread:Math.max(...centers)-Math.min(...centers)});
     }
     table.scrollLeft=table.scrollWidth;
     if(table.scrollLeft>2)issues.push('profile table still scrolls horizontally');
     metrics.push({viewportWidth:table.clientWidth,contentWidth:table.scrollWidth,scrollLeft:table.scrollLeft,rowCount:rows.length,rows:rowMetrics});
   }
   if(totalRows!==4)issues.push('profile rows missing');
   const longRow=[...root.querySelectorAll('.asl-profile-name')].find(el=>el.textContent.startsWith('development-with-'));
   if(!longRow||longRow.scrollWidth<=longRow.clientWidth)issues.push('long name fixture is not exercising truncation');
   const panels=[...root.querySelectorAll('.asl-log-panel')];
   if(panels.length!==1)issues.push('expanded log panel missing');
   if(root.querySelector('.asl-log-panel .asl-directory'))issues.push('expanded logs repeat the profile directory');
   for(const panel of panels){
     const bounds=panel.getBoundingClientRect(),toolbar=panel.querySelector('.asl-log-toolbar'),tools=[...toolbar.children],folder=toolbar.querySelector('.asl-open-folder'),scope=toolbar.querySelector('.asl-log-scope');
     if(panel.scrollWidth>panel.clientWidth+2||toolbar.scrollWidth>toolbar.clientWidth+2)issues.push('expanded panel horizontal overflow');
     if(tools.length!==4||!sameLine(tools))issues.push('log toolbar is not four controls in one row');
     for(const tool of tools)if(!within(tool.getBoundingClientRect(),bounds))issues.push('log tool clipped outside panel');
     for(const tool of toolbar.querySelectorAll('button'))if(tool.scrollWidth>tool.clientWidth+2)issues.push('log toolbar button label clipped');
     if(!optionTextFits(toolbar.querySelector('select')))issues.push('sort option text clipped');
     if(!folder?.querySelector('svg')||folder.textContent.trim()||folder.title!==logSettings.t('Open Folder')||folder.getAttribute('aria-label')!==logSettings.t('Open Folder'))issues.push('folder icon missing full tooltip or accessible label');
     if(!scope||scope.getAttribute('aria-label')!==logSettings.t('目录全部日志'))issues.push('scope button loses its full accessible label');
     const rows=[...panel.querySelectorAll('.asl-log-row')];if(rows.length!==3)issues.push('log fixture row count changed');
     for(const row of rows){
       const name=row.querySelector('.asl-log-name'),view=row.querySelector('button');
       const nameStyle=name&&getComputedStyle(name);
       if(!name||nameStyle.whiteSpace!=='nowrap'||nameStyle.textOverflow!=='ellipsis'||name.title!==name.textContent||name.scrollHeight>name.clientHeight+2)issues.push('log filename loses single line or full-name tooltip');
       if(!view||!within(view.getBoundingClientRect(),bounds)||view.scrollWidth>view.clientWidth+2)issues.push('log view button not accessible');
     }
   }
   return {issues,metrics};
 };
 const profileLayoutEvidence=[];
 for(const lang of ['zh-CN','en-US'])for(const key of themes){
   await page.evaluate(({lang,key})=>{config.store.sessionManager.language=lang;svc.themePreset=key;svc.applyAppearance();window.dispatchEvent(new Event('tabby-session-suite-language-changed'));},{lang,key});
   for(const width of [700,661,660,659,600,480,400,320]){
     await setTableWidth(width);const result=await page.evaluate(inspectProfileTables);
     assert.deepEqual(result.issues,[],lang+' '+key+' measured table width '+width);
     profileLayoutEvidence.push({language:lang,theme:key,requestedTableWidth:width,...result});
   }
 }
 const directoryBoundaryEvidence=[];
 for(const lang of ['zh-CN','en-US'])for(const key of themes)for(const width of [359,360,361]){
   await page.evaluate(({lang,key})=>{config.store.sessionManager.language=lang;svc.themePreset=key;svc.applyAppearance();window.dispatchEvent(new Event('tabby-session-suite-language-changed'));},{lang,key});
   await setTableWidth(width);const result=await page.evaluate(inspectProfileTables);assert.deepEqual(result.issues,[],lang+' '+key+' directory breakpoint '+width);directoryBoundaryEvidence.push({language:lang,theme:key,requestedTableWidth:width,...result});
 }
 fs.writeFileSync(path.join(root,'artifacts/directory-boundary-evidence.json'),JSON.stringify({scope:'Actual plugin in an isolated browser host; not native Tabby.',combinations:directoryBoundaryEvidence.length,cases:directoryBoundaryEvidence},null,2)+'\n');
 console.log('PASS directory layout boundary: 48 combinations at 359/360/361 px across two languages and eight themes');
 // Screenshots render the real plugin component in this isolated mock host.
 for(const [lang,width,file]of [['zh-CN',1100,'adaptive-log-layout-zh-wide.png'],['zh-CN',700,'adaptive-log-layout-zh-700.png'],['zh-CN',560,'adaptive-log-layout-zh-560.png'],['en-US',320,'adaptive-log-layout-en-320.png']]){
   await page.evaluate(lang=>{config.store.sessionManager.language=lang;svc.themePreset='nocturneGlass';svc.applyAppearance();window.dispatchEvent(new Event('tabby-session-suite-language-changed'));},lang);
   await setTableWidth(width);await page.locator('.asl-section-heading').locator('..').screenshot({path:path.join(root,'artifacts',file)});
 }
 const narrowTable=page.locator('.asl-profile-table').first();
 const folderIcon=page.locator('.asl-log-toolbar .asl-open-folder');
 assert.equal(await folderIcon.getAttribute('title'),'Open Log Folder');
 assert.equal(await folderIcon.getAttribute('aria-label'),'Open Log Folder');
 await folderIcon.hover();await folderIcon.click();
 assert.deepEqual(await page.evaluate(()=>openedFixtureFolders),[fixturePath('TabbyLogs/test')],'Folder icon opens the selected profile directory');
 const filter=page.locator('.asl-log-toolbar input[type=search]');
 await filter.fill('18-00-00');await filter.dispatchEvent('change');
 await page.waitForFunction(()=>logSettings.logSearch==='18-00-00');
 assert.equal(await page.locator('.asl-log-row').count(),1,'Filename filter applies without reading log content');
 await page.locator('.asl-log-toolbar input[type=search]').fill('');await page.locator('.asl-log-toolbar input[type=search]').dispatchEvent('change');
 await page.locator('.asl-log-toolbar select').selectOption('oldest');
 await page.waitForFunction(()=>logSettings.logSort==='oldest');
 assert((await page.locator('.asl-log-row .asl-log-name').first().textContent()).startsWith('2026-12-13'),'Oldest ordering remains functional');
 await page.locator('.asl-log-toolbar select').selectOption('newest');
 await page.locator('.asl-log-scope').click();
 await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').allDirectoryLogs===true&&document.querySelectorAll('.asl-log-row').length===4);
 assert.equal(await page.locator('.asl-log-row').count(),4,'Directory scope includes another profile log');
 assert.equal(await page.locator('.asl-log-scope').getAttribute('aria-label'),'This Session Only');
 await page.locator('.asl-log-scope').click();
 await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').allDirectoryLogs===false&&document.querySelectorAll('.asl-log-row').length===3);
 assert.equal(await page.locator('.asl-log-row').count(),3,'Returning to profile scope restores its own logs');
 const selectedProfileRow=narrowTable.locator('.asl-profile-grid').filter({has:page.locator('.asl-profile-name',{hasText:'test-server'})});
 const selectedBrowse=selectedProfileRow.locator('.asl-browse-logs');
 const englishBrowseBefore=await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),saves:saveCount,dialogs:browseDialogCalls}));
 await selectedBrowse.click();await page.waitForFunction(()=>!logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&!document.querySelector('.asl-log-panel'));
 assert.equal(await selectedBrowse.getAttribute('aria-expanded'),'false');
 await selectedBrowse.press('Enter');await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&document.querySelectorAll('.asl-log-row').length===3);
 assert.equal(await selectedBrowse.getAttribute('aria-expanded'),'true');assert.equal(await selectedProfileRow.locator('.asl-log-count').getAttribute('aria-expanded'),'true');
 await selectedProfileRow.locator('.asl-log-count').click();await page.waitForFunction(()=>!logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&!document.querySelector('.asl-log-panel'));
 assert.equal(await selectedBrowse.getAttribute('aria-expanded'),'false','The count also collapses the panel opened by Browse');
 await selectedBrowse.click();await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&document.querySelectorAll('.asl-log-row').length===3);
 assert.deepEqual(await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),saves:saveCount,dialogs:browseDialogCalls})),englishBrowseBefore,'English Browse only changes the selected profile log-panel visibility');
 const directoryPicker=selectedProfileRow.locator('.asl-pick-directory');
 const cancelPickBefore=await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),directory:logSettings.profileEntries.find(entry=>entry.id==='layout-test').directory,saves:saveCount,dialogs:browseDialogCalls}));
 await page.evaluate(()=>{window.browsePickerBeforeCancel=logSettings.electron.dialog.showOpenDialog;logSettings.electron.dialog.showOpenDialog=async()=>{browseDialogCalls++;return {canceled:true,filePaths:[]};};});
 await directoryPicker.click();await page.waitForFunction(before=>browseDialogCalls===before+1,cancelPickBefore.dialogs);
 assert.deepEqual(await page.evaluate(()=>({settings:JSON.stringify(config.store.autoSessionLogger),directory:logSettings.profileEntries.find(entry=>entry.id==='layout-test').directory,saves:saveCount})),{settings:cancelPickBefore.settings,directory:cancelPickBefore.directory,saves:cancelPickBefore.saves},'Cancelling the directory picker preserves settings and the current directory');
 await page.evaluate(()=>{logSettings.electron.dialog.showOpenDialog=browsePickerBeforeCancel;});
 await directoryPicker.click();await page.waitForFunction(()=>config.store.autoSessionLogger.profileDirectories['layout-test']===fixturePath('ChosenLogs')&&!logSettings.logsLoading);
 assert.equal(await selectedProfileRow.locator('.asl-profile-directory input').inputValue(),fixturePath('ChosenLogs'));
 assert.equal(await selectedProfileRow.locator('.asl-profile-directory input').getAttribute('title'),fixturePath('ChosenLogs'));
 assert.equal(await page.evaluate(()=>browseDialogCalls),cancelPickBefore.dialogs+2,'Only the directory icon invokes the profile picker');
 assert.equal(await page.locator('.asl-profile-table').first().evaluate(e=>e.scrollLeft),0,'The directory icon and Browse preserve the no-scroll layout');
 await page.locator('.asl-profile-table').first().locator('.asl-profile-grid').filter({has:page.locator('.asl-profile-name',{hasText:'test-server'})}).locator('.asl-timestamp-cell select').selectOption('true');
 await page.waitForFunction(()=>config.store.autoSessionLogger.profileTimestamps['layout-test']===true&&!logSettings.timestampSaving);
 assert.equal(await page.locator('.asl-profile-table').first().evaluate(e=>e.scrollLeft),0,'Timestamp changes preserve the adaptive layout');
 await page.locator('#tsm-suite-tab-general').click();await page.locator('#tsm-suite-tab-logging').click();
 assert.equal(await page.locator('.asl-profile-table').first().evaluate(e=>e.scrollLeft),0,'Page changes keep all controls in the available width');
 await page.locator('.asl-controls').getByRole('button',{name:'Collapse All',exact:true}).click();
 assert.equal(await page.locator('.asl-profile-table').count(),0);
 await page.locator('.asl-controls').getByRole('button',{name:'Expand All',exact:true}).click();
 assert.equal(await page.locator('.asl-profile-table').count(),2);
 await page.locator('.asl-controls').getByRole('button',{name:'Refresh',exact:true}).click();
 await page.waitForFunction(()=>logSettings.profileEntries.length===4&&!logSettings.logsLoading);
 await fixtureBrowse.click();await page.waitForFunction(()=>logSettings.profileEntries.find(entry=>entry.id==='layout-test').logsExpanded&&document.querySelectorAll('.asl-log-row').length===3);
 assert.deepEqual((await page.evaluate(inspectProfileTables)).issues,[],'Adaptive geometry survives all toolbar interactions');
 // Larger inherited text must still leave the session and log actions reachable.
 await page.evaluate(()=>{document.querySelector('settings-tab').style.fontSize='16px';});await setTableWidth(400);
 assert.deepEqual((await page.evaluate(inspectProfileTables)).issues,[],'Adaptive layout with larger inherited host text');
 fs.writeFileSync(path.join(root,'artifacts/adaptive-log-layout-evidence.json'),JSON.stringify({scope:'Actual plugin settings component in an isolated browser mock host; not native Tabby UI.',combinations:profileLayoutEvidence.length,cases:profileLayoutEvidence,functionalChecks:['folder icon tooltip and selected path','filename filtering','oldest/newest sorting','directory/profile scope','Browse opens and collapses without saving or choosing a directory','zero-log Browse and Enter key','count and Browse share expansion state','late metadata does not reopen a closed panel','directory picker selection and cancellation','timestamp saving','settings tabs','collapse/expand/reload','larger inherited host text']},null,2)+'\n');
 await page.evaluate(()=>{
   const before=profileLayoutBefore,cfg=config.store.autoSessionLogger,host=document.querySelector('settings-tab');
   config.store.profiles=before.profiles;config.store.groups=before.groups;cfg.profileDirectories=before.profileDirectories;cfg.profileDirectoryKeys=before.profileDirectoryKeys;cfg.profileDirectoryNames=before.profileDirectoryNames;cfg.profiles=before.profileRecords;cfg.profileTimestamps=before.profileTimestamps;cfg.collapsedGroups=before.collapsedGroups;
   fakeFS.promises.readdir=before.readdir;fakeFS.promises.lstat=before.lstat;logSettings.electron.shell.openPath=before.openPath;logSettings.logSearch=before.logSearch;logSettings.logSort=before.logSort;
   if(before.hostStyle===null)host.removeAttribute('style');else host.setAttribute('style',before.hostStyle);
   memoryFS.clear();for(const [key,value]of before.memory)memoryFS.set(key,value);delete window.profileLayoutBefore;logSettings.refreshProfiles();
 });
 await page.waitForFunction(()=>logSettings.profileEntries.length===1&&!logSettings.logsLoading);
 console.log('PASS adaptive session logs: 128 measured-width/language/theme combinations, single-row controls, aligned headers, nested groups, no horizontal scrolling, folder tooltips and working log actions');


 for(const lang of ['zh-CN','en-US'])for(const width of [1160,760]){
   await page.setViewportSize({width,height:1100});
   await page.evaluate(lang=>{config.store.sessionManager.language=lang;window.dispatchEvent(new Event('tabby-session-suite-language-changed'));},lang);
   for(const key of ['general','logging','appearance']){
     await page.locator('#tsm-suite-tab-'+key).click();assert(await page.locator('#tsm-suite-'+key).isVisible());
     assert(await page.locator('.tsm-log-settings').evaluate(e=>e.scrollWidth<=e.clientWidth+2),lang+' '+width+' '+key+' overflow');
     if(lang==='en-US'&&key!=='logging')assert(!/[\u3400-\u9fff]/.test(await page.locator('#tsm-suite-'+key).innerText()),'Untranslated suite controls');
   }
 }
 await page.setViewportSize({width:1160,height:960});
 await page.evaluate(()=>svc.setLanguage('en-US'));
 await page.locator('#tsm-suite-tab-general').click();
 await page.evaluate(()=>{window.originalSave=config.save;config.save=async()=>{throw Error('Injected settings save failure')}});
 const oldDock=await page.evaluate(()=>config.store.sessionManager.dockMode);
 await page.getByLabel('Display Mode',{exact:true}).selectOption(oldDock==='pinned'?'autohide':'pinned');
 await page.waitForFunction(()=>document.querySelector('.tsm-log-settings').textContent.includes('Injected settings save failure'));
 assert.equal(await page.getByLabel('Display Mode',{exact:true}).inputValue(),oldDock);
 await page.evaluate(()=>{config.save=originalSave;logSettings.settingsError='';logSettings.render();});
 await page.screenshot({path:path.join(root,'artifacts/suite-settings-general-en.png'),fullPage:true});
 await page.locator('#tsm-suite-tab-appearance').click();
 await page.screenshot({path:path.join(root,'artifacts/suite-settings-appearance-en.png'),fullPage:true});
 await page.locator('#tsm-suite-tab-logging').click();

 await page.evaluate(()=>{window.originalRenderContent=logSettings.renderContent;logSettings.renderContent=()=>{throw Error('Injected renderer failure')};logSettings.render();});
 assert(await page.locator('settings-tab h3').isVisible());assert(await page.getByText('Could not load logging settings: Injected renderer failure',{exact:true}).isVisible());
 await page.evaluate(()=>{logSettings.renderContent=originalRenderContent;logSettings.render();window.originalSpecific=logSettings.directoryStore.specific;logSettings.directoryStore.specific=()=>{throw Error('Injected mapping failure')};logSettings.refreshProfiles();});
 assert(await page.locator('settings-tab h3').isVisible());assert(await page.locator('.asl-general').isVisible());assert(await page.getByText('Could not load logging settings: Injected mapping failure',{exact:true}).isVisible());
 await page.evaluate(()=>{logSettings.directoryStore.specific=originalSpecific;logSettings.refreshProfiles();});
 assert(await page.locator('.asl-general').isVisible());

 await page.evaluate(()=>{logSettings.ngOnDestroy();svc.ngOnDestroy()});assert.deepEqual(errors,[]);console.log('PASS unified suite settings: general/logging/appearance, eight themes, shared preferences, theme sync, bilingual labels, save rollback, narrow layout and preserved logger behavior');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

