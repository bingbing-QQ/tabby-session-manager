'use strict';
const fs=require('fs'),path=require('path');
const {Buffer}=require('buffer');
const suiteI18n=require('./i18n');
const suiteSettingsUI=require('./suite-settings-ui');
const {DEFAULT_FORMAT,validateTimestampFormat,formatTimestamp,isTimestampEnabled}=require('./timestamp');
const {saveTimestampSettings:saveTimestampConfig,TIMESTAMP_KEYS:timestampKeys,queueConfigSave}=require('./timestamp-config');
const {DirectoryStore,profileLogTag,filename,defaults,createFreshViewCopy,profileDirectoryKey,retiredAliases,committedLoggingConfig,queueLoggingWrite}=require('./logging-core');
const {resolveLogDirectory}=require('./desktop-paths');
class AutoLoggerSettingsTabComponent {
  constructor(config,electron,hostWindow,cd,zone,elementRef) {Object.assign(this,{config,electron:electron||{},hostWindow,cd,zone,elementRef});this.profileEntries=[];this.profileGroups=[];this.logSearch='';this.logSort='newest';this.activePage='general';this.directoryStore=new DirectoryStore(config);}
  t(text) {return suiteI18n.t(text,this.config);}
  getConfig() {const store=this.config.store;if(!store.autoSessionLogger)store.autoSessionLogger=defaults(require('os').homedir());return store.autoSessionLogger;}
  committedTimestampConfig() {const cfg=this.getConfig();return cfg.__timestampPending||cfg;}
  async saveTimestampSettings(update) {
    this.getConfig();this.timestampSaveCount=(this.timestampSaveCount||0)+1;
    this.timestampSaving=true;this.timestampSaveError='';
    try {return await saveTimestampConfig(this.config,update);}
    finally {this.timestampSaveCount--;this.timestampSaving=this.timestampSaveCount>0;}
  }
  async setProfileTimestamp(entry,enabled) {
    const id=String(entry.id||'');
    return this.saveTimestampSettings(previous=>{
      if(!id||!(this.config.store.profiles||[]).some(profile=>String(profile.id||'')===id&&profile.type==='ssh'&&!profile.isTemplate))throw Error('Timestamp profile no longer exists');
      if(previous.timestampEnabled!==true)throw Error('Timestamp master is off');
      return {profileTimestamps:{...previous.profileTimestamps,[id]:enabled===true}};
    });
  }
  profileTimestampControl(entry,el) {
    const cell=el('div','asl-timestamp-cell'),select=el('select','form-select');cell.dataset.label=this.t('Timestamp');
    select.setAttribute('aria-label',this.profileName(entry)+' · '+this.t('Timestamp'));select.title=this.t('Timestamp');
    for(const [value,text]of [['true','Timestamp enabled'],['false','Timestamp disabled']]){const option=el('option',null,this.t(text));option.value=value;select.append(option);}
    const cfg=this.committedTimestampConfig(),id=String(entry.id||'');
    select.value=String(isTimestampEnabled(cfg,id));
    select.disabled=!!this.timestampSaving||cfg.timestampEnabled!==true||!id||id==='undefined';
    if(cfg.timestampEnabled!==true)select.setAttribute('aria-describedby','tsm-timestamp-global-status');
    select.addEventListener('change',async()=>{const enabled=select.value==='true';select.disabled=true;try{await this.setProfileTimestamp(entry,enabled);this.timestampSaveError='';}catch(error){this.timestampSaveError=String(error?.message||error);}this.render();});
    cell.append(select);return cell;
  }
  renderTimestampSettings(el) {
    const cfg=this.committedTimestampConfig(),section=el('section','asl-timestamp');
    const headingRow=el('div','asl-timestamp-heading'),heading=el('h5',null,this.t('Timestamp')),toggleControl=el('div','asl-timestamp-toggle'),toggle=el('button','asl-switch');
    const enabled=cfg.timestampEnabled===true;
    heading.title=this.t('Enabled sessions share this timestamp format.');toggle.id='tsm-timestamp-enabled';toggle.type='button';toggle.setAttribute('role','switch');toggle.setAttribute('aria-label',this.t('Enable timestamps'));toggle.setAttribute('aria-checked',String(enabled));toggle.disabled=!!this.timestampSaving;
    toggle.addEventListener('click',async()=>{
      if(toggle.disabled)return;
      toggle.disabled=true;
      for(const select of this.mount?.querySelectorAll?.('.asl-timestamp-cell select')||[])select.disabled=true;
      try{await this.saveTimestampSettings({timestampEnabled:!enabled});this.timestampSaveError='';}
      catch(error){this.timestampSaveError=String(error?.message||error);}
      this.render();
    });
    toggleControl.append(el('span',null,this.t(enabled?'Timestamp enabled':'Timestamp disabled')),toggle);headingRow.append(heading,toggleControl);section.append(headingRow);
    const globalStatus=el('p','asl-help text-muted asl-timestamp-global-status',this.t('Timestamp master off hint'));globalStatus.id='tsm-timestamp-global-status';globalStatus.hidden=enabled;globalStatus.setAttribute('aria-live','polite');section.append(globalStatus);if(!enabled)toggle.setAttribute('aria-describedby',globalStatus.id);
    const fields=el('div','asl-timestamp-fields'),modeRow=el('div','asl-timestamp-row'),modeLabel=el('label',null,this.t('Timestamp format label')),mode=el('select','form-select');
    mode.id='tsm-timestamp-format';modeLabel.htmlFor=mode.id;
    for(const [value,text]of [['default','Default timestamp format'],['custom','Custom timestamp format']]){const option=el('option',null,this.t(text));option.value=value;mode.append(option);}
    mode.value=this.timestampDraftMode??(cfg.timestampFormat==='custom'?'custom':'default');mode.disabled=!!this.timestampSaving;
    modeRow.append(modeLabel,mode);
    const customRow=el('div','asl-timestamp-row'),customLabel=el('label',null,this.t('Custom timestamp format')),custom=el('input','form-control');
    custom.id='tsm-timestamp-custom';customLabel.htmlFor=custom.id;custom.type='text';custom.spellcheck=false;custom.autocomplete='off';custom.maxLength=256;custom.disabled=!!this.timestampSaving;
    custom.value=this.timestampDraftPattern??(typeof cfg.timestampCustomFormat==='string'?cfg.timestampCustomFormat:DEFAULT_FORMAT);
    custom.setAttribute('aria-describedby','tsm-timestamp-error tsm-timestamp-help');customRow.append(customLabel,custom);
    const help=el('details','asl-timestamp-help'),summary=el('summary',null,this.t('Timestamp format help'));help.id='tsm-timestamp-help';help.open=!!this.timestampHelpOpen;help.addEventListener('toggle',()=>{if(help.isConnected)this.timestampHelpOpen=help.open;});summary.addEventListener('click',()=>{this.timestampHelpOpen=!help.open;});help.append(summary);
    for(const text of ['Timestamp format date tokens','Timestamp format time tokens','Timestamp format extra tokens','Timestamp format literals','Timestamp format scope'])help.append(el('p',null,this.t(text)));
    const previewRow=el('div','asl-timestamp-row'),previewLabel=el('span',null,this.t('Timestamp preview label')),preview=el('code','asl-timestamp-preview');preview.id='tsm-timestamp-preview';preview.setAttribute('aria-live','polite');previewRow.append(previewLabel,preview);
    const validation=el('p','text-danger asl-help'),saveError=el('p','text-danger asl-help');validation.id='tsm-timestamp-error';validation.setAttribute('role','alert');saveError.setAttribute('role','alert');saveError.textContent=this.timestampSaveError?this.t('Could not save timestamp settings. Previous settings are still active.'):'';saveError.hidden=!this.timestampSaveError;
    const updatePreview=()=>{
      const isCustom=mode.value==='custom';customRow.hidden=!isCustom;help.hidden=!isCustom;
      const result=isCustom?validateTimestampFormat(custom.value):{ok:true};
      custom.setAttribute('aria-invalid',String(!result.ok));validation.hidden=result.ok;validation.textContent=result.ok?'':this.t(result.code||'TIMESTAMP_FORMAT_INVALID');
      preview.textContent=result.ok?'['+formatTimestamp(new Date(),isCustom?custom.value:DEFAULT_FORMAT)+']':'—';
      return result.ok;
    };
    const commit=async()=>{
      this.timestampDraftMode=mode.value;this.timestampDraftPattern=custom.value;if(!updatePreview())return;
      const nextMode=mode.value,nextPattern=custom.value;mode.disabled=true;custom.disabled=true;
      try {
        await this.saveTimestampSettings({timestampFormat:nextMode,...(nextMode==='custom'?{timestampCustomFormat:nextPattern}:{})});
        this.timestampDraftMode=null;this.timestampDraftPattern=null;this.timestampSaveError='';
      } catch(error) {
        this.timestampDraftMode=null;this.timestampDraftPattern=null;this.timestampSaveError=String(error?.message||error);
      }
      this.render();
    };
    custom.addEventListener('input',()=>{this.timestampDraftPattern=custom.value;updatePreview();});custom.addEventListener('change',()=>void commit());mode.addEventListener('change',()=>void commit());
    updatePreview();fields.append(modeRow,customRow,help,previewRow,validation,saveError);section.append(fields);return section;
  }
  profileName(entry) {return suiteI18n.profileName((this.config.store.profiles||[]).find(p=>String(p.id)===String(entry.id))||entry,this.config);}
  settingsSignature() {const store=this.config?.store||{},state=store.sessionManager||{},timestamps=store.autoSessionLogger?.__timestampPending||store.autoSessionLogger||{};return JSON.stringify([store.language,store.appearance?.language,...['language','dockMode','sidebarWidth','sidebarFontSize','sessionInfoExpanded','disconnectAlerts','doubleClickDelay','themePreset','syncHostTheme','syncTerminalTheme'].map(key=>state[key]),...timestampKeys.map(key=>timestamps[key])]);}
  ngOnInit() {
    this.languageChanged=()=>{this.render();this.zone?.run(()=>this.cd?.markForCheck?.());};
    if(typeof window!=='undefined')window.addEventListener('tabby-session-suite-language-changed',this.languageChanged);
    this.timestampChanged=event=>{if(event?.detail?.config&&event.detail.config!==this.config)return;this.lastSettingsSignature=this.settingsSignature();this.render();this.zone?.run(()=>this.cd?.markForCheck?.());};
    if(typeof window!=='undefined')window.addEventListener('tabby-session-suite-timestamp-changed',this.timestampChanged);
    this.lastSettingsSignature=this.settingsSignature();
    this.settingsSubscription=this.config.changed$?.subscribe(()=>{const next=this.settingsSignature();if(next===this.lastSettingsSignature)return;this.lastSettingsSignature=next;clearTimeout(this.settingsRenderTimer);this.settingsRenderTimer=setTimeout(()=>this.render(),0);});
  }
  ngAfterViewInit() {this.mount=this.elementRef?.nativeElement?.querySelector?.('[data-log-settings-mount]')||this.elementRef?.nativeElement;this.refreshProfiles();}
  ngOnDestroy() {this.destroyed=true;this.settingsSubscription?.unsubscribe();clearTimeout(this.settingsRenderTimer);this.logScanGeneration=(this.logScanGeneration||0)+1;clearTimeout(this.logScanTimer);if(typeof window!=='undefined'){window.removeEventListener('tabby-session-suite-language-changed',this.languageChanged);window.removeEventListener('tabby-session-suite-timestamp-changed',this.timestampChanged);}}
  refreshProfiles() {
    this.profileLoadError='';
    this.logScanGeneration=(this.logScanGeneration||0)+1;clearTimeout(this.logScanTimer);
    try {this.rebuildProfiles();}
    catch(error){this.profileLoadError=String(error.message||error);this.profileEntries=[];this.profileGroups=[];this.render();}
  }
  rebuildProfiles() {
    const profiles=(this.config.store.profiles||[]).filter(p=>p.type==='ssh'&&!p.isTemplate),groups=this.config.store.groups||[],nodes=new Map();this.profileEntries=profiles.map(p=>{const o=p.options||{};return {id:String(p.id),name:p.name,host:o.host||'',port:o.port||22,user:o.user||o.username||'',profile:p,directory:this.directoryStore.specific(p),logs:[],logsExpanded:false};});
    const root={key:'__ungrouped__',id:'__ungrouped__',name:this.t('Ungrouped'),entries:[],children:[],totalProfiles:0};for(const g of groups)nodes.set(String(g.id),{key:String(g.id),id:String(g.id),name:g.name,entries:[],children:[],totalProfiles:0});
    for(const g of groups){const n=nodes.get(String(g.id)),parent=nodes.get(String(g.parentGroupId||g.parentId||''));if(parent&&parent!==n)parent.children.push(n);}
    const roots=groups.filter(g=>!nodes.has(String(g.parentGroupId||g.parentId||''))).map(g=>nodes.get(String(g.id)));for(const entry of this.profileEntries)(nodes.get(String(entry.profile.group||''))||root).entries.push(entry);
    const count=(n,seen=new Set())=>{if(seen.has(n))return 0;seen.add(n);n.entries.sort((a,b)=>this.profileName(a).localeCompare(this.profileName(b)));n.totalProfiles=n.entries.length+n.children.reduce((total,c)=>total+count(c,seen),0);return n.totalProfiles;};roots.forEach(n=>count(n));if(root.entries.length)roots.push(root);this.profileGroups=roots.filter(n=>n.totalProfiles||n.entries.length);this.render();this.refreshLogs();
  }
  setProfileDirectory(entry,value=entry.directory) {
    const directory=String(value||'').trim(),id=String(entry.id),key=profileDirectoryKey(entry);
    const save=async()=>{
      const cfg=this.getConfig(),changes=[],before=cfg.profiles?.[id];
      const put=(field,key,value)=>{const map=cfg[field]||{};changes.push({field,key,value,expected:field==='profiles'?{...value}:value,before:map[key],present:Object.prototype.hasOwnProperty.call(map,key),mapPresent:Object.prototype.hasOwnProperty.call(cfg,field)});cfg[field]={...map,[key]:value};};
      try{
        if(directory)fs.mkdirSync(this.localDirectory(directory),{recursive:true,mode:0o700});
        for(const [field,,alias] of retiredAliases(before,entry)){
          if(cfg[field]?.[alias]===before.directory)put(field,alias,'');
        }
        put('profileDirectories',id,directory);put('profileDirectoryKeys',key,directory);put('profiles',id,{...(cfg.profiles?.[id]||{}),directory,name:entry.name,host:entry.host,port:entry.port,user:entry.user});
        await this.config.save();
      }catch(error){
        for(const change of changes){
          const map=cfg[change.field];if(!map||map[change.key]!==change.value)continue;
          const restored={...map};
          if(change.field==='profiles'){
            const record={...map[change.key]};for(const field of ['directory','name','host','port','user'])if(record[field]===change.expected[field]){if(Object.prototype.hasOwnProperty.call(change.before||{},field))record[field]=change.before[field];else delete record[field];}
            if(change.present||Object.keys(record).length)restored[change.key]=record;else delete restored[change.key];
          }else if(change.present)restored[change.key]=change.before;else delete restored[change.key];
          if(!change.mapPresent&&!Object.keys(restored).length)delete cfg[change.field];else cfg[change.field]=restored;
        }
        throw error;
      }
      // The main configuration is authoritative. A recovery-copy failure must
      // not pretend that an already committed directory change was rolled back.
      entry.directory=directory;
      const current=this.profileEntries.find(item=>String(item.id)===id);if(current)current.directory=directory;
      let recoverySaved=false;try{recoverySaved=this.directoryStore.write(entry,directory,before)!==false;}catch{}
      this.directoryWarnings||=new Map();if(recoverySaved)this.directoryWarnings.delete(id);else this.directoryWarnings.set(id,entry.name||id);
      this.syncDirectoryWarnings();const view=this.logViews?.get(current||entry);if(!this.destroyed&&view?.card.isConnected)view.syncDirectory();
      return {directory,recoverySaved};
    };
    return queueLoggingWrite(this.config,save);
  }
  setLoggingPreference(key,enabled) {
    return queueLoggingWrite(this.config,async()=>{
      const cfg=this.getConfig(),old=cfg[key];
      cfg[key]=enabled===true;
      try{await this.config.save();}
      catch(error){cfg[key]=old;throw error;}
    });
  }
  defaultDirectory() {
    return (this.config?committedLoggingConfig(this.config):this.getConfig()).defaultDirectory||'';
  }
  localDirectory(value) {
    const dir=resolveLogDirectory(value,this.directoryStore);
    if(!dir)throw Error(this.t('Invalid log directory for this system'));
    return dir;
  }
  async chooseDirectory() {
    const dialog=this.electron.dialog;
    if(!dialog?.showOpenDialog)throw Error(this.t('Folder picker unavailable'));
    const parent=this.hostWindow?.getWindow?.();
    const options={title:this.t('Choose log directory'),properties:['openDirectory','showHiddenFiles','createDirectory']};
    const result=await (parent?dialog.showOpenDialog(parent,options):dialog.showOpenDialog(options));
    return result?.canceled?null:result?.filePaths?.[0];
  }
  setDefaultDirectory(value) {
    return queueLoggingWrite(this.config,async()=>{
      const cfg=this.getConfig(),previous=cfg.defaultDirectory;
      const directory=String(value||'').trim()||defaults(this.directoryStore.home||require('os').homedir()).defaultDirectory;
      fs.mkdirSync(this.localDirectory(directory),{recursive:true,mode:0o700});
      cfg.defaultDirectory=directory;
      try{await this.config.save();}catch(error){if(cfg.defaultDirectory===directory)cfg.defaultDirectory=previous;throw error;}
    }).then(()=>{this.refreshLogs();});
  }
  async pickDefault() {
    const dir=await this.chooseDirectory();
    if(dir)await this.setDefaultDirectory(dir);
  }
  async pickProfile(entry) {
    const dir=await this.chooseDirectory();
    if(dir){await this.setProfileDirectory(entry,dir);this.refreshLogs();}
  }
  saveCollapsedGroups(update) {
    return queueConfigSave(this.config,async()=>{
      const cfg=this.getConfig(),previous=cfg.collapsedGroups,map={...previous};
      update(map);cfg.collapsedGroups=map;
      try{await this.config.save();}
      catch(error){cfg.collapsedGroups=previous;throw error;}
      finally{this.render();}
    });
  }
  toggleGroup(group) {
    return this.saveCollapsedGroups(map=>{map[group.key]=map[group.key]===false;});
  }
  setAllGroupsCollapsed(collapsed) {
    return this.saveCollapsedGroups(map=>{
      const pending=[...this.profileGroups],seen=new Set();
      while(pending.length){
        const group=pending.pop();if(seen.has(group))continue;
        seen.add(group);map[group.key]=collapsed;pending.push(...group.children);
      }
    });
  }
  formatSize(bytes) {const value=Number(bytes)||0;if(value<1024)return value+' B';const units=['KB','MB','GB'];let n=value/1024,i=0;while(n>=1024&&i<2){n/=1024;i++;}return n.toFixed(1)+' '+units[i];}
  async scanLogMetadata(directory,generation) {
    const catalog={rows:[],errors:[]};
    if(!directory)return catalog;
    try {
      // Directory entries and lstat do not open file data streams. Never read headers here:
      // opening an online-only placeholder can hydrate it and block the renderer.
      const items=await fs.promises.readdir(directory,{withFileTypes:true});
      for(let at=0;at<items.length;at+=8){
        if(this.destroyed||generation!==this.logScanGeneration)return catalog;
        const batch=await Promise.all(items.slice(at,at+8).map(async item=>{
          if(!item.isFile()||!/\.(?:log|txt)$/i.test(item.name))return null;
          const full=path.join(directory,item.name);
          try{const stat=await fs.promises.lstat(full);if(!stat.isFile()||stat.isSymbolicLink())return null;return {name:item.name,path:full,size:stat.size,mtime:stat.mtime,modified:stat.mtime,date:stat.mtime};}
          catch(error){catalog.errors.push(item.name+': '+String(error.message||error));return null;}
        }));
        catalog.rows.push(...batch.filter(Boolean));
      }
    }catch(error){if(error.code!=='ENOENT')catalog.errors.push(String(error.message||error));}
    return catalog;
  }
  async loadLogsForEntry(entry) {
    const selected=entry.directory||this.defaultDirectory()||'~/TabbyLogs';
    const directory=resolveLogDirectory(selected,this.directoryStore),generation=this.logScanGeneration||0;
    if(!directory){entry.logs=[];entry.logsScanned=true;entry.logError=this.t('Invalid log directory for this system');return;}
    this.logScanGeneration=generation;this.logCatalogCache||=new Map();
    if(!this.logCatalogCache.has(directory))this.logCatalogCache.set(directory,this.scanLogMetadata(directory,generation));
    const catalog=await this.logCatalogCache.get(directory);
    if(this.destroyed||generation!==this.logScanGeneration||selected!==(entry.directory||this.defaultDirectory()||'~/TabbyLogs'))return;
    const tag=profileLogTag(entry.id),name=filename(entry.name).normalize('NFC');
    entry.logs=catalog.rows.filter(log=>{
      if(entry.allDirectoryLogs)return true;
      if(log.name.includes('_'+tag+'_'))return true;
      if(/_p-[a-z0-9]+-[0-9a-f]{8}_/i.test(log.name))return false;
      const modern=/^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}-\d{3}_(.*)_[0-9a-f]{6,32}\.log$/i.exec(log.name);
      return modern?modern[1].normalize('NFC')===name:log.name.normalize('NFC').endsWith('_'+name+'.log');
    }).sort((a,b)=>b.mtime-a.mtime);
    entry.logsScanned=true;entry.logError=catalog.errors.join('\n');
  }
  refreshLogs() {
    this.syncDirectoryInputs();
    clearTimeout(this.logScanTimer);const generation=(this.logScanGeneration||0)+1;this.logScanGeneration=generation;
    this.logCatalogCache=new Map();this.logsLoading=true;
    const pending=[...this.profileEntries];for(const entry of pending){entry.logs=[];entry.logError='';entry.logsScanned=false;entry.logLimit=100;this.syncLogEntry(entry);}
    const run=async()=>{
      for(const entry of pending){
        if(this.destroyed||generation!==this.logScanGeneration)return;
        try{await this.loadLogsForEntry(entry);}catch(error){if(generation===this.logScanGeneration){entry.logs=[];entry.logsScanned=true;entry.logError=String(error.message||error);}}
        if(this.destroyed||generation!==this.logScanGeneration)return;
        this.syncLogEntry(entry);
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(!this.destroyed&&generation===this.logScanGeneration)this.logsLoading=false;
    };
    this.logScanTimer=setTimeout(()=>void run(),0);
  }
  syncLogEntry(entry) {const view=this.logViews?.get(entry);if(!this.destroyed&&view?.card.isConnected)view.update();}
  syncLogEntries() {for(const entry of this.profileEntries)this.syncLogEntry(entry);}
  syncDirectoryWarnings() {if(!this.destroyed&&this.directoryWarningHost?.isConnected)this.updateDirectoryWarnings?.();}
  syncDirectoryInputs() {
    if(this.destroyed)return;
    const directory=this.defaultDirectory(),input=this.defaultDirectoryInput;
    if(input?.isConnected){if(document.activeElement!==input||input.value===this.defaultDirectoryDisplayed)input.value=directory;this.defaultDirectoryDisplayed=directory;}
    for(const view of this.logViews?.values()||[])if(view.card.isConnected)view.syncDirectory();
  }
  async toggleLogs(entry) {entry.logsExpanded=!entry.logsExpanded;this.syncLogEntry(entry);if(entry.logsExpanded){await this.loadLogsForEntry(entry);this.syncLogEntry(entry);}}
  filteredLogs(entry) {const query=this.logSearch.normalize('NFC').toLowerCase(),rows=entry.logs.filter(log=>log.name.normalize('NFC').toLowerCase().includes(query)),sort=this.logSort;return rows.sort((a,b)=>sort==='oldest'?a.mtime-b.mtime:['largest','sizeDesc'].includes(sort)?b.size-a.size:sort==='sizeAsc'?a.size-b.size:['name','nameAsc'].includes(sort)?a.name.localeCompare(b.name):sort==='nameDesc'?b.name.localeCompare(a.name):b.mtime-a.mtime);}
  formatDateTime(value) {return new Date(value).toLocaleString();}
  async openPath(file) {
    if(!this.electron.shell?.openPath)throw Error(this.t('Cannot open local logs'));
    const message=await this.electron.shell.openPath(file);
    if(message)throw Error(message);
  }
  async viewLog(log) {await this.openPath(await createFreshViewCopy(log.path));}
  async openDirectory(entry) {
    const dir=this.localDirectory(typeof entry==='string'?entry:entry.directory||this.defaultDirectory()||'~/TabbyLogs');
    if(!fs.existsSync(dir))throw Error(this.t('Log folder not found'));
    await this.openPath(dir);
  }
  render() {
    if(this.destroyed)return;
    try {this.renderContent();}
    catch(error){
      const host=this.mount||this.elementRef?.nativeElement;if(!host)return;
      const box=document.createElement('div');box.style.padding='16px';
      const title=document.createElement('h3');title.textContent=this.t('Suite Settings Title');
      const message=document.createElement('p');message.textContent=this.t('日志设置页面加载失败')+': '+String(error.message||error);
      const retry=document.createElement('button');retry.type='button';retry.className='btn btn-secondary';retry.textContent=this.t('Reload');retry.addEventListener('click',()=>this.refreshProfiles());
      box.append(title,message,retry);host.replaceChildren(box);
    }
  }
  renderContent() {
    const host=this.mount||this.elementRef?.nativeElement;if(!host)return;
    host.replaceChildren();this.logViews=new Map();
    const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
    const error=err=>host.prepend(el('p','text-danger',this.t(err.message)));
    const guard=fn=>(...args)=>Promise.resolve().then(()=>fn(...args)).catch(error);
    const button=(text,action,cls='')=>{const b=el('button','btn btn-secondary '+cls,this.t(text));b.type='button';b.addEventListener('click',async()=>{if(b.disabled)return;b.disabled=true;try{await action();}catch(e){error(e);}finally{b.disabled=false;}});return b;};
    const style=el('style');style.textContent=`
      .tsm-log-settings{min-width:0;max-width:none;padding:16px;color:inherit;container-type:inline-size}
      .tsm-log-settings *{box-sizing:border-box}
      .tsm-log-settings [hidden]{display:none!important}
      .tsm-log-settings .asl-suite-tabs{display:flex;gap:22px;border-bottom:1px solid var(--tsm-host-edge,#52616c);margin:0 0 22px}
      .tsm-log-settings .asl-suite-tab{border:0;border-radius:0;background:transparent;color:inherit;padding:0 4px 12px;min-height:32px;white-space:nowrap;box-shadow:none}
      .tsm-log-settings .asl-suite-tab[aria-selected="true"]{box-shadow:inset 0 -2px var(--tsm-host-accent,currentColor)}
      .tsm-log-settings .asl-suite-page{min-width:0}
      .tsm-log-settings .asl-suite-heading{margin:24px 0 12px}.tsm-log-settings .asl-suite-heading:first-child{margin-top:0}
      .tsm-log-settings .asl-setting-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 0;margin:0;border-bottom:1px solid var(--tsm-host-edge,#52616c)}
      .tsm-log-settings .asl-setting-row.asl-alert-setting{min-height:52px}
      .tsm-log-settings .asl-switch{position:relative;display:inline-flex;align-items:center;flex:0 0 auto;width:42px;height:24px;margin-left:auto;padding:0;border:1px solid var(--tsm-host-edge,#52616c);border-radius:999px;background:var(--tsm-host-fill,#ffffff12);color:transparent;cursor:pointer;transition:background .12s,border-color .12s}
      .tsm-log-settings .asl-switch::after{content:'';position:absolute;left:3px;top:3px;width:16px;height:16px;border-radius:50%;background:var(--tsm-host-muted,#aab8ca);transition:transform .12s,background .12s}
      .tsm-log-settings .asl-switch[aria-checked="true"]{border-color:var(--tsm-host-accent,#e4b863);background:var(--tsm-host-accent,#e4b863)}
      .tsm-log-settings .asl-switch[aria-checked="true"]::after{transform:translateX(18px);background:var(--tsm-host-on-accent,#111)}
      .tsm-log-settings .asl-switch:disabled{opacity:.55;cursor:default}
      .tsm-log-settings .asl-setting-row .form-select{width:200px;flex:0 1 200px}
      .tsm-log-settings .asl-width-control{display:flex;align-items:center;gap:10px;flex:0 1 200px;min-width:0}
      .tsm-log-settings .asl-width-control input{min-width:0;width:140px;accent-color:var(--tsm-host-accent,currentColor)}
      .tsm-log-settings .asl-width-control output{white-space:nowrap;font-size:12px}
      .tsm-log-settings .asl-theme-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:16px}
      .tsm-log-settings .asl-theme-grid .asl-theme-choice{display:flex;flex-direction:column;align-items:stretch;text-align:left;gap:7px;padding:10px;min-width:0;white-space:normal;overflow-wrap:anywhere}
      .tsm-log-settings .asl-theme-choice[aria-pressed="true"]{outline:2px solid var(--tsm-host-accent,currentColor);outline-offset:-2px}
      .tsm-log-settings .asl-theme-choice small{margin:0;line-height:1.5;white-space:normal}
      .tsm-log-settings .asl-theme-swatch{height:52px;border-radius:4px;display:flex;align-items:center;justify-content:center}
      .tsm-log-settings .asl-theme-swatch>span{border:1px solid currentColor;border-radius:5px;padding:3px 16px}
      .tsm-log-settings .asl-restore-theme{margin-top:12px}
      @container(max-width:420px){.tsm-log-settings .asl-setting-row{align-items:flex-start;flex-wrap:wrap;gap:9px}.tsm-log-settings .asl-setting-row .form-select{width:100%;flex-basis:100%}.tsm-log-settings .asl-theme-grid{gap:8px}.tsm-log-settings .asl-theme-grid .asl-theme-choice{padding:8px;font-size:12px}}

      .tsm-log-settings h3{margin:0 0 4px;font-size:18px}.tsm-log-settings h5{margin:0;font-size:16px}
      .tsm-log-settings .asl-titlebar{display:flex;align-items:center;gap:11px;margin-bottom:16px}
      .tsm-log-settings .asl-mark{display:grid;place-items:center;flex:0 0 32px;width:32px;height:32px;border:1px solid var(--tsm-host-accent,var(--tsm-host-edge,#52616c));border-radius:8px;background:var(--tsm-host-fill,rgba(228,184,99,.12));color:var(--tsm-host-accent,#e4b863)}
      .tsm-log-settings .asl-general{padding:16px;margin-bottom:24px;border:0;border-radius:6px;background:rgba(127,127,127,.045)}
      .tsm-log-settings .asl-check{display:flex;align-items:center;gap:9px;margin:16px 0;cursor:pointer}
      .tsm-log-settings .asl-check input{flex:0 0 auto;margin:0;width:15px;height:15px}
      .tsm-log-settings .asl-help{display:block;margin:7px 0 0;line-height:1.65;font-size:12px}
      .tsm-log-settings .asl-field-label{display:block;margin:0 0 7px}
      .tsm-log-settings .asl-path{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
      .tsm-log-settings .form-control,.tsm-log-settings .form-select{min-width:0;margin:0;width:100%;height:34px;min-height:34px;padding:5px 10px;font:inherit;line-height:22px;border:1px solid var(--tsm-host-edge,#52616c);border-radius:5px;background:var(--tsm-host-input,rgba(127,127,127,.1));color:inherit;box-shadow:none}
      .tsm-log-settings .asl-path>.form-control{flex:1 1 210px}
      .tsm-log-settings .btn{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;margin:0;min-height:32px;padding:5px 12px;font:inherit;font-size:13px;line-height:20px;white-space:nowrap;word-break:normal;overflow-wrap:normal;border:1px solid var(--tsm-host-edge,#52616c);border-radius:5px;box-shadow:none}
      .tsm-log-settings .asl-section-heading{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 16px;margin-bottom:12px}
      .tsm-log-settings .asl-section-heading>div:first-child{min-width:0;flex:1 1 140px}
      .tsm-log-settings .asl-controls{display:flex;flex-wrap:nowrap;justify-content:flex-end;gap:6px;max-width:100%;margin:0 0 0 auto}
      .tsm-log-settings .asl-group{min-width:0;margin-bottom:8px}
      .tsm-log-settings .asl-group-toggle{width:100%;justify-content:flex-start;text-align:left;padding:9px 10px;background:var(--tsm-host-fill,rgba(127,127,127,.08));white-space:normal}
      .tsm-log-settings .asl-group-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .tsm-log-settings .asl-group-count{margin-left:8px;padding-left:0;flex:none;font-size:12px}
      .tsm-log-settings .asl-children{margin:6px 0 6px 12px;padding-left:10px;border-left:1px solid var(--tsm-host-edge,#52616c)}
      .tsm-log-settings .asl-profile-table{width:100%;min-width:0;max-width:100%}
      .tsm-log-settings .asl-profile-table-content{width:100%;min-width:0;max-width:100%}
      .tsm-log-settings .asl-profile-grid{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1.75fr) 112px 48px 76px;gap:0;align-items:center;padding:0;border-bottom:1px solid var(--tsm-host-edge,rgba(127,127,127,.2));min-width:0;width:100%}
      .tsm-log-settings .card{display:block;margin:0;padding:0;border:0;border-radius:0;background:transparent!important}
      .tsm-log-settings .asl-profile-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
      .tsm-log-settings .asl-column-head{font-size:12px;padding-top:6px;padding-bottom:6px;white-space:nowrap}
      .tsm-log-settings .asl-column-head>span{overflow:hidden;text-overflow:ellipsis}
      .tsm-log-settings .asl-log-panel{padding:12px;background:var(--tsm-host-fill,rgba(127,127,127,.035));min-width:0}
      .tsm-log-settings .asl-log-toolbar{display:grid;grid-template-columns:minmax(0,1fr) minmax(100px,140px) 34px max-content;gap:6px;align-items:center;width:100%;min-width:0}
      .tsm-log-settings .asl-log-toolbar input,.tsm-log-settings .asl-log-toolbar select{width:100%;max-width:none;min-width:0}
      .tsm-log-settings .asl-log-list{max-height:360px;overflow:auto;min-width:0}
      .tsm-log-settings .asl-log-row{display:grid;grid-template-columns:minmax(0,1fr) 72px 132px 58px;gap:8px;align-items:center;padding:5px 0;border-top:1px solid var(--tsm-host-edge,rgba(127,127,127,.15))}
      .tsm-log-settings .asl-log-name{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.tsm-log-settings .asl-log-size{text-align:right;font-size:12px}.tsm-log-settings .asl-log-date{font-size:12px}

      .tsm-log-settings .asl-titlebar .small{font-size:12px;line-height:1.6}
      .tsm-log-settings .asl-general .asl-check:last-of-type{margin-bottom:4px}
      .tsm-log-settings .asl-path{flex-wrap:nowrap;gap:0}
      .tsm-log-settings .asl-path>.form-control{flex:1 1 0;border-top-right-radius:0;border-bottom-right-radius:0}
      .tsm-log-settings .asl-path>.btn{border-top-left-radius:0;border-bottom-left-radius:0}
      .tsm-log-settings .asl-profile-grid>*{min-width:0;margin:7px 8px}
      .tsm-log-settings .asl-profile-grid .btn{padding:4px 8px;font-size:12px;justify-self:stretch}
      .tsm-log-settings .asl-profile-grid .asl-log-count{min-width:40px;justify-self:center;margin:7px 0;background:transparent}
      .tsm-log-settings .asl-profile-grid .form-control{width:calc(100% - 16px);height:30px;min-height:30px;font-size:13px;padding:4px 8px}
      .tsm-log-settings .asl-profile-directory{position:relative;min-width:0}
      .tsm-log-settings .asl-profile-grid .asl-profile-directory .form-control{width:100%;margin:0;padding-right:30px}
      .tsm-log-settings .asl-profile-grid .asl-pick-directory{position:absolute;right:1px;top:1px;width:26px;min-width:0;height:28px;min-height:28px;margin:0;padding:0;border:0;border-radius:0 4px 4px 0;background:transparent}
      .tsm-log-settings .asl-pick-directory svg{display:block;width:15px;height:15px;flex:none}
      .tsm-log-settings .asl-column-head>*{margin-top:5px;margin-bottom:5px}
      .tsm-log-settings .asl-column-head>:nth-child(4){text-align:center}
      .tsm-log-settings .asl-log-header{display:block;min-width:0;margin-bottom:8px}
      .tsm-log-settings .asl-log-toolbar{margin:0}
      .tsm-log-settings .asl-log-toolbar .btn{font-size:12px;padding:4px 6px;background:transparent}
      .tsm-log-settings .asl-log-toolbar .asl-open-folder{width:34px;min-width:0;height:34px;padding:0}
      .tsm-log-settings .asl-open-folder svg{display:block;width:17px;height:17px;flex:none}
      .tsm-log-settings .asl-label-compact{display:none}
      .tsm-log-settings .asl-log-panel{padding:8px 12px}
      .tsm-log-settings .asl-log-row .btn{font-size:12px;padding:4px 8px}
      .tsm-log-settings .asl-controls .btn{font-size:12px;padding:4px 9px;background:transparent}
      .tsm-log-settings .asl-group-toggle{padding:8px 9px;border-color:transparent;border-radius:5px;gap:7px}
      .tsm-log-settings .asl-folder-count{margin-left:auto;font-size:12px}
      .tsm-log-settings .asl-footer{display:block;margin-top:16px;line-height:1.7;font-size:12px}
      .tsm-log-settings .asl-timestamp{margin-top:22px;padding-top:20px;border-top:1px solid var(--tsm-host-edge,#52616c)}
      .tsm-log-settings .asl-timestamp-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:18px}
      .tsm-log-settings .asl-timestamp h5{margin:0;min-width:0}
      .tsm-log-settings .asl-timestamp-toggle{display:flex;align-items:center;gap:10px;flex:0 0 auto;font-size:13px;white-space:nowrap}
      .tsm-log-settings .asl-timestamp-toggle .asl-switch{margin-left:0;white-space:nowrap}
      .tsm-log-settings .asl-timestamp-global-status{margin:0 0 14px}
      .tsm-log-settings .asl-timestamp-fields{display:grid;gap:12px;min-width:0}
      .tsm-log-settings .asl-timestamp-row{display:grid;grid-template-columns:72px minmax(0,1fr);gap:14px;align-items:center;min-width:0}
      .tsm-log-settings .asl-timestamp-row>label,.tsm-log-settings .asl-timestamp-row>span{margin:0;font-size:13px;color:var(--tsm-host-muted,inherit)}
      .tsm-log-settings .asl-timestamp-row>.form-control,.tsm-log-settings .asl-timestamp-row>.form-select{width:100%;max-width:304px}
      .tsm-log-settings .asl-timestamp-row>.form-control{font-family:Consolas,monospace}
      .tsm-log-settings .asl-timestamp-preview{display:block;min-width:0;overflow-wrap:anywhere;white-space:pre-wrap;background:transparent;border:0;padding:0;color:inherit;font:13px/1.7 Consolas,monospace}
      .tsm-log-settings .asl-timestamp-help{margin-left:86px;font-size:12px;line-height:1.7;color:var(--tsm-host-muted,inherit);min-width:0;overflow-wrap:anywhere}
      .tsm-log-settings .asl-timestamp-help summary{cursor:pointer}
      .tsm-log-settings .asl-timestamp-help p{margin:7px 0}
      .tsm-log-settings .asl-timestamp-fields>.asl-help{margin:0}
      .tsm-log-settings .asl-timestamp-cell{min-width:0}
      .tsm-log-settings .asl-timestamp-cell .form-select{width:100%;height:30px;min-height:30px;padding:3px 7px;font-size:13px}
      @container(max-width:660px){
        .tsm-log-settings .asl-log-row{grid-template-columns:minmax(0,1fr) 64px 58px}
        .tsm-log-settings .asl-log-date{display:none}
      }
      @container(max-width:480px){
        .tsm-log-settings .asl-profile-grid{grid-template-columns:minmax(0,1.1fr) minmax(0,1.75fr) 96px 32px 62px}
        .tsm-log-settings .asl-profile-grid>*{margin-left:3px;margin-right:3px}
        .tsm-log-settings .asl-profile-grid .form-control{width:calc(100% - 6px);padding:3px 5px;font-size:12px}
        .tsm-log-settings .asl-profile-grid .btn{font-size:11px;padding:3px 4px}
        .tsm-log-settings .asl-profile-grid .asl-log-count{min-width:28px;margin-left:0;margin-right:0}
        .tsm-log-settings .asl-profile-name,.tsm-log-settings .asl-column-head{font-size:11px}
        .tsm-log-settings .asl-timestamp-cell .form-select{font-size:11px;padding:3px 5px 3px 3px}
        .tsm-log-settings .asl-log-panel{padding:8px}
        .tsm-log-settings .asl-log-toolbar{grid-template-columns:minmax(0,1fr) 120px 30px max-content;gap:4px}
        .tsm-log-settings .asl-log-toolbar .form-control,.tsm-log-settings .asl-log-toolbar .form-select{font-size:12px;padding-left:5px;padding-right:5px}
        .tsm-log-settings .asl-log-toolbar .form-select{padding-right:5px}
        .tsm-log-settings .asl-log-toolbar .btn{font-size:11px;padding:4px 5px}
        .tsm-log-settings .asl-log-toolbar .asl-open-folder{width:30px;padding:0}
        .tsm-log-settings .asl-log-scope .asl-label-full{display:none}
        .tsm-log-settings .asl-log-scope .asl-label-compact{display:inline}
      }
      @container(max-width:360px){
        .tsm-log-settings .asl-profile-grid{grid-template-columns:minmax(0,.5fr) minmax(0,1.75fr) 96px 32px 62px}
      }
      @container(max-width:340px){
        .tsm-log-settings .asl-timestamp-row{grid-template-columns:minmax(0,1fr);gap:6px}
        .tsm-log-settings .asl-timestamp-help{margin-left:0}
      }
    `;host.append(style);
    const cfg=this.getConfig(),main=el('div','tsm-log-settings');if(this.profileLoadError)main.append(el('p','text-danger',this.t('日志设置页面加载失败')+': '+this.profileLoadError));
    const title=el('header','asl-titlebar'),mark=el('span','asl-mark'),heading=el('div');mark.setAttribute('aria-hidden','true');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 32 32');svg.setAttribute('width','26');svg.setAttribute('height','26');
    const shape=(tag,attrs)=>{const node=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value]of Object.entries(attrs))node.setAttribute(key,value);svg.append(node);};
    shape('path',{d:'M16 4 4 10l12 6 12-6-12-6z M4 15l12 6 12-6 M4 20l12 6 12-6',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linejoin':'round'});mark.append(svg);
    heading.append(el('h3',null,this.t('Suite Settings Title')));if(suiteI18n.language(this.config)!=='en-US')heading.append(el('div','text-muted small','Tabby Session Suite'));title.append(mark,heading);main.append(title);
    if(this.settingsError)main.append(el('p','text-danger',this.t(this.settingsError)));
    this.directoryWarningHost=el('div');this.updateDirectoryWarnings=()=>{this.directoryWarningHost.replaceChildren();for(const name of this.directoryWarnings?.values()||[]){const warning=el('p','text-warning asl-directory-warning',name+': '+this.t('Log directory saved. The backup path record could not be updated.'));warning.setAttribute('role','status');this.directoryWarningHost.append(warning);}};this.updateDirectoryWarnings();main.append(this.directoryWarningHost);
    const nav=el('div','asl-suite-tabs');nav.setAttribute('role','tablist');nav.setAttribute('aria-label',this.t('Suite Settings Title'));
    const loggingPage=el('section','asl-suite-page');loggingPage.id='tsm-suite-logging';loggingPage.setAttribute('role','tabpanel');loggingPage.setAttribute('aria-labelledby','tsm-suite-tab-logging');
    for(const [key,label]of [['general','Suite General Tab'],['logging','Logging'],['appearance','Appearance']]){const tab=el('button','asl-suite-tab',this.t(label));tab.type='button';tab.id='tsm-suite-tab-'+key;tab.setAttribute('role','tab');tab.setAttribute('aria-controls','tsm-suite-'+key);tab.setAttribute('aria-selected',String(this.activePage===key));tab.addEventListener('click',()=>{this.activePage=key;this.render();this.mount?.querySelector('#tsm-suite-tab-'+key)?.focus();});nav.append(tab);}main.append(nav);
    const general=el('section','asl-general');general.append(el('h5',null,this.t('General')));
    const check=(label,key)=>{
      const box=el('label','asl-check'),input=el('input');
      const checked=()=>key==='recordCommands'?cfg[key]===true:cfg[key]!==false;
      input.type='checkbox';input.checked=checked();
      input.addEventListener('change',guard(async()=>{
        input.disabled=true;
        try{await this.setLoggingPreference(key,input.checked);}
        finally{input.checked=checked();input.disabled=false;}
      }));
      box.append(input,el('span',null,this.t(label)));general.append(box);
    };
    check('Enable default automatic logging','enabled');
    const pathInput=el('input','form-control'),pathLabel=el('label','asl-field-label',this.t('Default log directory')),pathBox=el('div','asl-path');pathInput.id='tsm-default-log-directory';pathLabel.htmlFor=pathInput.id;pathInput.value=cfg.defaultDirectory||'';this.defaultDirectoryInput=pathInput;this.defaultDirectoryDisplayed=pathInput.value;pathInput.setAttribute('aria-label',this.t('Default log directory'));pathInput.addEventListener('change',guard(async()=>{const draft=pathInput.value;try{await this.setDefaultDirectory(draft);}finally{if(pathInput.value===draft)pathInput.value=cfg.defaultDirectory||'';}}));pathBox.append(pathInput,button('Browse',()=>this.pickDefault()));general.append(pathLabel,pathBox,el('small','asl-help text-muted',this.t('Used only when an SSH profile has no specific directory. Existing log files are kept permanently and are never cleaned up by this plugin.')));
    check('Record submitted command lines','recordCommands');general.append(el('small','asl-help text-warning',this.t('Disabled by default. Enable only when command auditing is required: typed passwords or tokens may be written to local logs.')));general.append(this.renderTimestampSettings(el));loggingPage.append(general);
    const section=el('section'),sectionHeading=el('div','asl-section-heading'),sectionText=el('div'),controls=el('div','asl-controls');sectionText.append(el('h5',null,this.t('会话日志管理')));controls.append(button('Reload',()=>this.refreshProfiles()));
    if(this.profileGroups.length)controls.append(button('Expand all',()=>this.setAllGroupsCollapsed(false)),button('Collapse all',()=>this.setAllGroupsCollapsed(true)));
    sectionHeading.append(sectionText,controls);section.append(sectionHeading);
    if(!this.profileGroups.length)section.append(el('p','text-muted',this.t('No saved SSH profiles were detected.')));
    const logPanel=entry=>{
      const panel=el('div','asl-log-panel'),toolbar=el('div','asl-log-toolbar'),search=el('input','form-control');
      search.type='search';search.value=this.logSearch;search.placeholder=this.t('Filter file names');search.title=this.t('Filter file names');search.setAttribute('aria-label',this.t('Filter file names'));
      search.addEventListener('change',()=>{this.logSearch=search.value;entry.logLimit=100;this.syncLogEntries();});
      const sort=el('select','form-select');sort.setAttribute('aria-label',this.t('Sort logs'));
      for(const [value,label]of [['newest','Newest'],['oldest','Oldest'],['nameAsc','Name A-Z'],['nameDesc','Name Z-A'],['sizeDesc','Largest'],['sizeAsc','Smallest']]){const option=el('option',null,this.t(label));option.value=value;sort.append(option);}
      sort.value=this.logSort;sort.title=this.t('Sort logs')+' · '+(sort.selectedOptions?.[0]?.textContent||'');sort.addEventListener('change',()=>{this.logSort=sort.value;entry.logLimit=100;this.syncLogEntries();});
      const openFolder=button('',()=>this.openDirectory(entry),'asl-open-folder'),folderIcon=document.createElementNS('http://www.w3.org/2000/svg','svg'),folderPath=document.createElementNS('http://www.w3.org/2000/svg','path');
      openFolder.title=this.t('Open Folder');openFolder.setAttribute('aria-label',this.t('Open Folder'));folderIcon.setAttribute('viewBox','0 0 24 24');folderIcon.setAttribute('aria-hidden','true');folderIcon.setAttribute('focusable','false');
      for(const [key,value]of Object.entries({d:'M3 7h6l2 2h10v11H3z M3 7V4h6l3 3',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linejoin':'round'}))folderPath.setAttribute(key,value);
      folderIcon.append(folderPath);openFolder.append(folderIcon);
      const scope=button('',async()=>{entry.allDirectoryLogs=!entry.allDirectoryLogs;await this.loadLogsForEntry(entry);this.syncLogEntry(entry);},'asl-log-scope');
      const scopeFull=el('span','asl-label-full'),scopeCompact=el('span','asl-label-compact');scope.append(scopeFull,scopeCompact);
      toolbar.append(search,sort,openFolder,scope);
      const panelHeader=el('div','asl-log-header');panelHeader.append(toolbar);panel.append(panelHeader);
      const list=el('div','asl-log-list'),more=button('加载更多',()=>{entry.logLimit=(entry.logLimit||100)+100;update();}),logError=el('p','text-danger');panel.append(list,more,logError);
      const update=()=>{
        // Keep the toolbar and its active editor in place when I/O completes.
        if(document.activeElement!==search)search.value=this.logSearch;
        sort.value=this.logSort;sort.title=this.t('Sort logs')+' · '+(sort.selectedOptions?.[0]?.textContent||'');
        const scopeLabel=this.t(entry.allDirectoryLogs?'仅此会话':'目录全部日志');scope.title=scopeLabel;scope.setAttribute('aria-label',scopeLabel);scopeFull.textContent=scopeLabel;scopeCompact.textContent=this.t(entry.allDirectoryLogs?'Log scope session compact':'Log scope all compact');
        const logs=this.filteredLogs(entry),limit=entry.logLimit||100,scrollTop=list.scrollTop;list.replaceChildren();
        for(const log of logs.slice(0,limit)){const row=el('div','asl-log-row'),name=el('span','asl-log-name',log.name);name.title=log.name;row.append(name,el('span','asl-log-size text-muted',this.formatSize(log.size)),el('span','asl-log-date text-muted',this.formatDateTime(log.mtime)),button('查看',()=>this.viewLog(log)));list.append(row);}
        if(!logs.length)list.append(el('p','text-muted',this.t('No log files found.')));list.scrollTop=scrollTop;
        more.hidden=logs.length<=limit;logError.textContent=entry.logError||'';logError.hidden=!entry.logError;
      };
      update();return {element:panel,update};
    };
    const draw=(group,parent,seen)=>{
      if(seen.has(group))return;seen.add(group);
      const box=el('section','asl-group'),expanded=cfg.collapsedGroups?.[group.key]===false,toggle=button('',()=>this.toggleGroup(group),'asl-group-toggle');
      const groupName=group.key==='__ungrouped__'?this.t('Ungrouped'):group.name;
      toggle.setAttribute('aria-expanded',String(expanded));toggle.append(el('span',null,expanded?'▾':'▸'),el('strong','asl-group-name',groupName),el('span','asl-group-count text-muted',String(group.totalProfiles||group.entries.length)+' '+this.t('profiles')));
      if(group.children.length)toggle.append(el('small','asl-folder-count text-muted',group.children.length+' '+this.t('folders')));
      box.append(toggle);
      if(expanded){
        if(group.entries.length){
          const table=el('div','asl-profile-table'),content=el('div','asl-profile-table-content'),labels=el('div','asl-profile-grid asl-column-head text-muted');
          table.dataset.groupKey=group.key;table.setAttribute('role','region');table.setAttribute('aria-label',this.t('会话日志管理')+' · '+groupName);
          for(const text of ['Profile','Log directory','Timestamp','Logs','']){const label=el('span',null,this.t(text));label.title=label.textContent;labels.append(label);}
          content.append(labels);
          for(const entry of group.entries){
            const card=el('div','card'),row=el('div','asl-profile-grid'),name=el('strong','asl-profile-name',this.profileName(entry));name.title=this.profileName(entry);
            const input=el('input','form-control');input.value=entry.directory;input.placeholder=cfg.defaultDirectory;input.setAttribute('aria-label',this.profileName(entry)+' · '+this.t('Log directory'));input.title=entry.directory||cfg.defaultDirectory;
            input.addEventListener('change',guard(async()=>{const directory=input.value;input.disabled=true;try{await this.setProfileDirectory(entry,directory);this.refreshLogs();}catch(e){if(input.value===directory){input.value=entry.directory;input.title=entry.directory||cfg.defaultDirectory;}throw e;}finally{input.disabled=false;}}));
            const directoryControl=el('div','asl-profile-directory'),pickDirectory=button('',()=>this.pickProfile(entry),'asl-pick-directory'),pickerIcon=document.createElementNS('http://www.w3.org/2000/svg','svg'),pickerPath=document.createElementNS('http://www.w3.org/2000/svg','path');
            pickDirectory.type='button';pickDirectory.title=this.t('Choose log directory');pickDirectory.setAttribute('aria-label',this.t('Choose log directory'));pickerIcon.setAttribute('viewBox','0 0 24 24');pickerIcon.setAttribute('aria-hidden','true');pickerIcon.setAttribute('focusable','false');
            for(const [key,value]of Object.entries({d:'M3 7h6l2 2h10v11H3z M3 7V4h6l3 3',fill:'none',stroke:'currentColor','stroke-width':'1.6','stroke-linejoin':'round'}))pickerPath.setAttribute(key,value);
            pickerIcon.append(pickerPath);pickDirectory.append(pickerIcon);directoryControl.append(input,pickDirectory);
            const toggleLogs=()=>{void this.toggleLogs(entry).catch(error);};
            const count=button('',toggleLogs,'asl-log-count');count.dataset.logCount=String(this.profileEntries.indexOf(entry));
            const browseLogs=button('Browse',toggleLogs,'asl-browse-logs');browseLogs.type='button';
            row.append(name,directoryControl,this.profileTimestampControl(entry,el),count,browseLogs);card.append(row);
            let logs=null;const update=()=>{
              count.textContent=entry.logsScanned?String(entry.logs.length):'—';count.title=entry.logError||this.t(entry.logsExpanded?'Collapse logs':'Show logs');count.setAttribute('aria-label',this.profileName(entry)+' · '+count.title);count.setAttribute('aria-expanded',String(entry.logsExpanded));
              browseLogs.title=this.t(entry.logsExpanded?'Collapse logs':'Show logs');browseLogs.setAttribute('aria-expanded',String(entry.logsExpanded));
              if(entry.logsExpanded){if(!logs){logs=logPanel(entry);card.append(logs.element);}else logs.update();}else if(logs){logs.element.remove();logs=null;}
            };
            let displayedDirectory=entry.directory;const syncDirectory=()=>{input.placeholder=this.getConfig().defaultDirectory||'';if(document.activeElement!==input||input.value===displayedDirectory)input.value=entry.directory;input.title=input.value||input.placeholder;displayedDirectory=entry.directory;};
            this.logViews.set(entry,{card,update,syncDirectory});update();
            content.append(card);
          }
          table.append(content);box.append(table);
        }
        if(group.children.length){const children=el('div','asl-children');group.children.forEach(child=>draw(child,children,seen));box.append(children);}
      }
      parent.append(box);
    };
    for(const group of this.profileGroups)draw(group,section,new Set());loggingPage.append(section,el('small','asl-footer text-muted',this.t('文件夹默认折叠并记住展开状态。每个新 SSH 窗口生成独立日志；已有日志不会自动清理。')));
    const pages=suiteSettingsUI.render(this,el,button);for(const [key,page]of [['logging',loggingPage],['general',pages.general],['appearance',pages.appearance]]){page.hidden=this.activePage!==key;main.append(page);}host.append(main);
  }
}
module.exports={AutoLoggerSettingsTabComponent};
