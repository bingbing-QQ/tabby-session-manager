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

 // The fallback editor must keep serial device names and local directories
 // distinct from numeric network ports, including on the other OS runners.
 for (const [type,options,label,before,after,expected] of [
  ['serial',{port:'COM3',baudrate:115200},'串口设备','COM3','/dev/ttyUSB0',{port:'/dev/ttyUSB0',baudrate:115200}],
  ['serial',{device:'/dev/ttyUSB0'},'串口设备','/dev/ttyUSB0','/dev/cu.usbserial',{port:'/dev/cu.usbserial'}],
  ['local',{cwd:'/Users/fixture',args:['-l']},'工作目录','/Users/fixture','/home/fixture/项目 Notes',{cwd:'/home/fixture/项目 Notes',args:['-l']}],
 ]) {
  const stayedFocused=await page.evaluate(async({type,options,label})=>{
   const record={id:'portable-editor',name:'test target',type,options};
   config.store.profiles.push(record);
   const editor=svc.showProfileDialog(record);
   const field=[...editor.body.querySelectorAll('label')].find(item=>item.textContent===label).querySelector('input');
   field.focus();
   // Let any scheduled initial focus run after immediately selecting a field.
   await new Promise(resolve=>setTimeout(resolve,0));
   return document.activeElement===field;
  },{type,options,label});
  assert(stayedFocused,'Opening an editor must not steal focus from the selected field');
  const dialog=page.getByRole('dialog',{name:'会话属性',exact:true});
  const target=dialog.getByLabel(label,{exact:true});
  assert(await target.isVisible());assert.equal(await target.inputValue(),before);
  for (const other of ['主机','端口','用户名',type==='local'?'串口设备':'工作目录']) {
   assert(await dialog.getByLabel(other,{exact:true}).isHidden(),other+' does not apply to '+type);
  }
  await target.fill(after);
  assert.equal(await target.inputValue(),after,'The selected field should receive the whole path');
  assert.equal(await dialog.getByLabel('名称',{exact:true}).inputValue(),'test target');
  await dialog.getByRole('button',{name:'保存',exact:true}).click();
  await dialog.waitFor({state:'detached'});
  assert.deepEqual(await page.evaluate(()=>config.store.profiles.find(p=>p.id==='portable-editor').options),expected);
  await page.evaluate(async()=>{
   config.store.profiles=config.store.profiles.filter(p=>p.id!=='portable-editor');await svc.refreshAndRender();
  });
 }
 console.log('PASS serial and local profile editor fields, portable device names, Unicode working directories and retained options');

 await page.evaluate(()=>{tabbySettings.EditProfileModalComponent=class{};svc.profilesService={providerForProfile:p=>({id:p.type})};svc.ngbModal={open:()=>{const componentInstance={};window.nativeEditor=componentInstance;return {componentInstance,result:new Promise(r=>window.finishNative=r)}}};window.createPromise=svc.createNativeProfile('');});
 assert.equal(await page.evaluate(()=>nativeEditor.partialProfile.group),'');assert.equal(await page.locator('.tsm2-overlay').count(),0);
 await page.evaluate(()=>finishNative({...nativeEditor.partialProfile,name:'new-host',options:{host:'192.0.2.15',user:'ops',port:22}}));await page.waitForFunction(()=>config.store.profiles.some(p=>p.name==='new-host'));assert.equal(await page.evaluate(()=>config.store.profiles.filter(p=>p.name==='new-host').length),1);
 await page.evaluate(()=>{window.newProfile=config.store.profiles.find(p=>p.name==='new-host');svc.showProfileDialog(newProfile,'')});await page.getByLabel('名称',{exact:true}).fill('edited-host');await page.getByRole('button',{name:'保存',exact:true}).last().click();await page.waitForFunction(()=>config.store.profiles.some(p=>p.name==='edited-host'));assert.equal(await page.evaluate(()=>config.store.profiles.filter(p=>p.name==='edited-host').length),1);
 await page.evaluate(()=>{svc.showGroupDialog(null)});await page.getByLabel('名称',{exact:true}).fill('New Folder');await page.getByRole('button',{name:'保存',exact:true}).last().click();await page.waitForFunction(()=>config.store.groups.some(g=>g.name==='New Folder'));
 await page.evaluate(async()=>{const provider={id:'ssh'};svc.profilesService={providerForProfile:()=>provider};tabbySettings.EditProfileModalComponent=class{};svc.ngbModal={open:()=>{const componentInstance={};window.nativeEditor=componentInstance;return {componentInstance,result:new Promise(r=>window.finishNative=r)}}};window.editPromise=svc.editProfile(config.store.profiles[0]);});assert.equal(await page.evaluate(()=>nativeEditor.partialProfile.id),'api');assert.equal(await page.evaluate(()=>nativeEditor.profileProvider.id),'ssh');await page.evaluate(()=>finishNative({...nativeEditor.partialProfile,name:'native-edited'}));await page.waitForFunction(()=>config.store.profiles[0].name==='native-edited');
 await page.evaluate(()=>{document.querySelectorAll('.tsm2-overlay').forEach(e=>e.remove());window.opens=0;window.reconnections=[];window.closedWindows=[];const profile=config.store.profiles[0];profile.group='';window.a={profile,reconnect:async()=>reconnections.push('a')};window.b={profile,reconnect:async()=>reconnections.push('b')};app.tabs=[a,b];app.activeTab=a;app.closeTab=async(tab,check)=>{if(!check)throw Error('Missing close confirmation');closedWindows.push(tab===a?'a':'b');app.tabs=app.tabs.filter(t=>t!==tab)};svc.openProfile=async()=>{opens++};svc.profiles=[profile];svc.groups=[];svc.treeModel=null;svc.expandedWindowProfiles=new Set();svc.refreshConnections(false);svc.render();});
 const profileRow=()=>page.locator('.tsm2-profile[data-profile-id="api"] .tsm2-profile-name');
 await profileRow().click();await page.waitForFunction(()=>document.querySelectorAll('.tsm2-window-row').length===2);assert.equal(await page.locator('.tsm2-window-row').count(),2);assert.equal(await page.evaluate(()=>opens),0);
 await profileRow().click();await page.waitForFunction(()=>document.querySelectorAll('.tsm2-window-row').length===0);assert.equal(await page.locator('.tsm2-window-row').count(),0);
 await profileRow().dblclick();assert.equal(await page.evaluate(()=>opens),1,'Double click opens once');await page.waitForTimeout(600);assert.equal(await page.locator('.tsm2-window-row').count(),0,'Double click must not expand a collapsed profile');
 if(!await page.locator('.tsm2-window-row').count()){await profileRow().click();await page.waitForFunction(()=>document.querySelectorAll('.tsm2-window-row').length===2);}
 await page.locator('.tsm2-window-row').first().getByRole('button',{name:'重新连接此窗口',exact:true}).click();assert.deepEqual(await page.evaluate(()=>reconnections),['a']);
 await page.locator('.tsm2-window-row').first().getByRole('button',{name:'关闭此窗口',exact:true}).click();assert.deepEqual(await page.evaluate(()=>closedWindows),['a']);assert(await page.evaluate(()=>app.tabs.includes(b)));
 await page.evaluate(()=>{config.store.sessionManager.language='en-US';svc.render()});assert(await page.getByRole('button',{name:'Reconnect This Window',exact:true}).isVisible());assert(await page.getByRole('button',{name:'Close This Window',exact:true}).isVisible());
 await page.evaluate(()=>{window.splitDestroyed=0;window.allowed=false;window.leaf={profile:b.profile,canClose:async()=>allowed,destroy:async()=>{splitDestroyed++}};window.split={getAllTabs:()=>[leaf,b]};app.tabs=[split];});await page.evaluate(()=>svc.runWindowConnectionAction({tab:leaf,top:split},'close'));assert.equal(await page.evaluate(()=>splitDestroyed),0);await page.evaluate(()=>{allowed=true;return svc.runWindowConnectionAction({tab:leaf,top:split},'close')});assert.equal(await page.evaluate(()=>splitDestroyed),1);assert(await page.evaluate(()=>app.tabs.includes(split)));
  // The real service periodically reloads from the host. Populate that source
  // so a refresh cannot swap 301 virtual rows for the previous two profiles.
  await page.evaluate(async()=>{
    app.tabs=[a,b];
    svc.viewMode='all';
    svc.expandedWindowProfiles=new Set();
    config.store.groups=[];
    config.store.profiles=[
      {...a.profile,name:'000-main'},
      ...Array.from({length:300},(_,i)=>({id:'v'+i,name:'zzz'+i,type:'ssh',options:{host:'test'}}))
    ];
    await svc.refreshAndRender();
  });
  assert.equal(await page.evaluate(()=>svc.profiles.length),301,'The virtual test dataset must survive background reload');
  await profileRow().click();await page.waitForFunction(()=>document.querySelectorAll('.tsm2-window-row').length===2);assert.equal(await page.locator('.tsm2-window-row').count(),2);await profileRow().dblclick();assert.equal(await page.evaluate(()=>opens),2);await page.waitForTimeout(600);
  assert.equal(await page.locator('.tsm2-window-row').count(),2,'Double click must not fold an expanded virtual profile');
  await page.evaluate(()=>svc.refreshAndRender());
  assert.equal(await page.locator('.tsm2-window-row').count(),2,'Reload must preserve the expanded profile');
  assert(await page.locator('.tsm2-tree>div').evaluateAll(elements=>elements.some(e=>parseFloat(e.style.height)>=301*30)),'Expected a virtual frame spanning all 301 accounts');
 console.log('PASS click/double-click behavior in normal and virtual lists; exact-window reconnect/close; split close confirmation; bilingual actions');
await page.evaluate(()=>svc.ngOnDestroy());assert.deepEqual(errors,[]);console.log('PASS rewritten session UI: create/edit without duplicates, new folder, native editor partialProfile/provider contract and native save');
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

