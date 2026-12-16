'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const {Buffer}=require('buffer');
const {resolveLogDirectory,mappingLocations}=require('./desktop-paths');
const {StringDecoder}=require('string_decoder');const suiteI18n=require('./i18n');
const {DEFAULT_FORMAT,getTimestampSettings,timestampPrefix}=require('./timestamp');
const {snapshotMetadata,setSnapshot,appendArchive,archiveSnapshot,reconcileSnapshot,serializeLines,decorateFallback}=require('./timestamp-lines');
const own=(map,key)=>map&&Object.prototype.hasOwnProperty.call(map,key)?map[key]:undefined;
const normalized=x=>String(x??'').trim().toLowerCase();
// SSH user names are case-sensitive, even when the local file system isn't.
function identity(p) {
  const o=p.options||p;
  return [normalized(p.name),normalized(o.host),normalized(o.port||22),String(o.user||o.username||'')].join('|');
}
// External profile edits can change both the endpoint and the name without a
// rename notification. Retire aliases only when they still hold the old path.
function retiredAliases(before,after) {
  if(!before?.directory)return [];
  const oldKey=identity(before),nextKey=identity(after),aliases=[];
  for(const key of new Set([oldKey,normalized(oldKey)])){
    if(key!==nextKey)aliases.push(['profileDirectoryKeys','byKey',key]);
  }
  const name=normalized(before.name);
  if(name!==normalized(after.name))aliases.push(['profileDirectoryNames','byName',name]);
  return aliases;
}
// Tabby persists the live configuration. Hold the last committed routing
// values outside of it so a new connection cannot observe a speculative save.
// Maps are replaced (copy-on-write) by the transactions below.
const pendingLogging=new WeakMap();
function committedLoggingConfig(config) {
  return pendingLogging.get(config)||config?.store?.autoSessionLogger||{};
}
function queueLoggingWrite(config,save) {
  const run=async()=>{
    const cfg=config.store.autoSessionLogger||{};
    const {enabled,defaultDirectory,recordCommands,profileEnabled,profileDirectories,profiles,profileDirectoryKeys,profileDirectoryNames}=cfg;
    pendingLogging.set(config,{enabled,defaultDirectory,recordCommands,profileEnabled,profileDirectories,profiles,profileDirectoryKeys,profileDirectoryNames});
    try{return await save();}
    finally{pendingLogging.delete(config);}
  };
  return require('./timestamp-config').queueConfigSave(config,run);
}
const defaults=home=>({enabled:true,defaultDirectory:path.join(home,'TabbyLogs'),recordCommands:false,profiles:{},profileDirectories:{},profileDirectoryKeys:{},profileDirectoryNames:{},profileEnabled:{},collapsedGroups:{},timestampEnabled:false,timestampFormat:'default',timestampCustomFormat:DEFAULT_FORMAT,profileTimestamps:{}});
function filename(name){let text=Array.from(String(name||'SSH').replace(/[<>:"/\\|?*\x00-\x1f]/g,'_').trim()).slice(0,60).join('');while(Buffer.byteLength(text)>96)text=Array.from(text).slice(0,-1).join('');return text||'SSH';}
function stamp(date){const n=(v,width=2)=>String(v).padStart(width,'0');return date.getFullYear()+'-'+n(date.getMonth()+1)+'-'+n(date.getDate())+'_'+n(date.getHours())+'-'+n(date.getMinutes())+'-'+n(date.getSeconds())+'-'+n(date.getMilliseconds(),3);}
function uniqueLogPath(dir,name){return path.join(dir,stamp(new Date())+'_'+filename(name)+'_'+crypto.randomBytes(3).toString('hex')+'.log');}
function profileLogTag(id){const text=String(id||'adhoc');let value=0x811c9dc5;for(const character of text.split('')){value=Math.imul(value^character.charCodeAt(0),0x01000193)>>>0;}return 'p-'+(text.toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8)||'adhoc')+'-'+value.toString(16).padStart(8,'0');}
const fsCall=(method,...args)=>new Promise((resolve,reject)=>fs[method](...args,(error,value)=>error?reject(error):resolve(value)));
const MIRROR_WRITE_CHARS=64*1024,MIRROR_CAPACITY_MARGIN=2*MIRROR_WRITE_CHARS,MAX_XTERM_BUFFER=0xFFFFFFFF,ALTERNATE_BUFFER_MODES=new Set([47,1047,1049]);
const mirrorTrimTrackers=new WeakMap();
function splitMirrorText(text) {const chunks=[];for(let offset=0;offset<text.length;){let end=Math.min(text.length,offset+MIRROR_WRITE_CHARS);if(end<text.length&&end>offset&&text.charCodeAt(end-1)>=0xD800&&text.charCodeAt(end-1)<=0xDBFF&&text.charCodeAt(end)>=0xDC00&&text.charCodeAt(end)<=0xDFFF)end--;chunks.push(text.slice(offset,end));offset=end;}return chunks;}
function splitMirrorWrites(state,text) {text=String(text??'');if(!text)return[];state||={};let mode=Number(state.altSplitMode)||0,params=String(state.altSplitParams||''),stringMode=Number(state.altSplitStringMode)||0,sequenceStart=mode===0?null:-1,segmentStart=0;const semantic=[];const emit=(start,end)=>{if(end>start)semantic.push(text.slice(start,end));};const finishSwitch=end=>{if(sequenceStart!==null&&sequenceStart>=segmentStart)emit(segmentStart,sequenceStart);emit(sequenceStart!==null&&sequenceStart>=0?sequenceStart:segmentStart,end);segmentStart=end;};for(let index=0;index<text.length;index++){const character=text[index];if(mode===0){if(character==='\x1b'){mode=1;sequenceStart=index;}else if(character==='\x9b'){mode=2;params='';sequenceStart=index;}else if(character==='\x9d'){mode=3;sequenceStart=null;}else if(['\x90','\x98','\x9e','\x9f'].includes(character)){mode=4;sequenceStart=null;}continue;}if(mode===1){if(character==='['){mode=2;params='';}else if(character===']'){mode=3;sequenceStart=null;}else if(['P','X','^','_'].includes(character)){mode=4;sequenceStart=null;}else if(character==='\x1b'){sequenceStart=index;}else{mode=0;sequenceStart=null;}continue;}if(mode===2){if(character>='@'&&character<='~'){const values=params.startsWith('?')?(params.slice(1).match(/\d+/g)||[]).map(Number):[],isSwitch=(character==='h'||character==='l')&&values.some(value=>ALTERNATE_BUFFER_MODES.has(value));if(isSwitch)finishSwitch(index+1);mode=0;params='';sequenceStart=null;}else if(character==='\x1b'){mode=1;params='';sequenceStart=index;}else if(character==='\x9c'){mode=0;params='';sequenceStart=null;}else if(params.length<256)params+=character;continue;}if(mode===3||mode===4){if(character==='\x07'&&mode===3||character==='\x9c'){mode=0;sequenceStart=null;}else if(character==='\x1b'){stringMode=mode;mode=5;}continue;}if(mode===5){if(character==='\\'||character==='\x9c'){mode=0;sequenceStart=null;}else if(character!=='\x1b')mode=stringMode||4;}}
 emit(segmentStart,text.length);state.altSplitMode=mode;state.altSplitParams=params;state.altSplitStringMode=stringMode;return semantic.flatMap(splitMirrorText);}
function consumeHardScreenBoundary(state,text) {state.boundaryMode??=0;state.boundaryParams??='';state.boundaryHome??=false;let hard=false;for(const character of String(text??'')){if(state.boundaryMode===0){if(character==='\x1b')state.boundaryMode=1;else if(character>=' '&&character!=='\x7f')state.boundaryHome=false;continue;}if(state.boundaryMode===1){if(character==='['){state.boundaryMode=2;state.boundaryParams='';}else{if(character==='c')hard=true;state.boundaryMode=character==='\x1b'?1:0;}continue;}if(character>='@'&&character<='~'){const params=state.boundaryParams,values=params.split(';').map(value=>Number(value.replace(/[^0-9]/g,''))).filter(Number.isFinite);if((character==='H'||character==='f')&&(!params||values.length<=2&&values.every(value=>value===0||value===1)))state.boundaryHome=true;else if(character==='J'){if(values.includes(2)||values.includes(3)||!params&&state.boundaryHome)hard=true;state.boundaryHome=false;}state.boundaryMode=0;state.boundaryParams='';}else if(character==='\x1b'){state.boundaryMode=1;state.boundaryParams='';}else if(state.boundaryParams.length<64)state.boundaryParams+=character;}return hard;}
function hasHardScreenBoundary(text) {return consumeHardScreenBoundary({},text);}
function ensureMirrorCapacity(mirror,additionalRows=MIRROR_CAPACITY_MARGIN) {try{const normal=mirror?.buffer?.normal,options=mirror?.options;if(!normal||!options)return true;const rows=Math.max(1,Number(mirror.rows)||24),length=Math.max(0,Number(normal.length)||0),scrollback=Math.max(0,Number(options.scrollback)||0),required=length+Math.max(1,Number(additionalRows)||MIRROR_CAPACITY_MARGIN)+rows;if(required<=scrollback+rows)return true;const next=Math.min(MAX_XTERM_BUFFER-rows,Math.max(scrollback*2||1000000,required+MIRROR_CAPACITY_MARGIN));if(!Number.isSafeInteger(next)||next<=scrollback)return false;options.scrollback=next;return Number(options.scrollback)+rows>=required&&Number(mirror.buffer?.normal?.length)>=length;}catch{return false;}}
function installMirrorTrimTracking(mirror) {if(!mirror||typeof mirror!=='object'&&typeof mirror!=='function')return null;let tracker;try{tracker=mirrorTrimTrackers.get(mirror);if(!tracker){tracker={normal:0,alternate:0,subscriptions:Object.create(null),lines:Object.create(null)};mirrorTrimTrackers.set(mirror,tracker);}}catch{return null;}let buffers;try{buffers=mirror?._core?._bufferService?.buffers;}catch{return tracker;}for(const [type,buffer]of [['normal',buffers?.normal],['alternate',buffers?.alt]]){const lines=buffer?.lines;if(!lines||tracker.lines[type]===lines)continue;try{tracker.subscriptions[type]?.dispose?.();}catch{}tracker.lines[type]=lines;try{tracker.subscriptions[type]=lines.onTrim(amount=>{tracker[type]+=Math.max(0,Number(amount)||0);});}catch{tracker.subscriptions[type]=null;}}return tracker;}
class OrderedLogFile {
  constructor(fd,file,position,onError) {this.fd=fd;this.file=file;this.position=position;this.onError=onError;this.tail=Promise.resolve(true);this.failed=false;this.closed=false;}
  enqueue(text,replace=false) {
    if(this.closed||this.failed)return Promise.resolve(false);const bytes=Buffer.from(String(text??''),'utf8');
    const operation=async()=>{if(this.closed||this.failed)return false;try{const position=replace?0:this.position;let offset=0;while(offset<bytes.length){const written=await new Promise((resolve,reject)=>fs.write(this.fd,bytes,offset,bytes.length-offset,position+offset,(error,count)=>error?reject(error):resolve(count)));if(!written)throw Error('ZERO_BYTE_WRITE');offset+=written;}this.position=position+bytes.length;if(replace)await fsCall('ftruncate',this.fd,this.position);return true;}catch(error){this.failed=true;this.onError?.(error);return false;}};
    this.tail=this.tail.then(operation,operation);return this.tail;
  }
  append(text) {return this.enqueue(text,false);}
  replace(text) {return this.enqueue(text,true);}
  async flush() {const ok=await this.tail;if(!ok||this.failed||this.closed)return false;try{await fsCall('fsync',this.fd);return true;}catch(error){this.failed=true;this.onError?.(error);return false;}}
  close() {
    if(this.closePromise)return this.closePromise;
    this.closePromise=(async()=>{await this.tail;try{if(!this.failed)await fsCall('fsync',this.fd);}catch(error){this.failed=true;this.onError?.(error);}this.closed=true;try{await fsCall('close',this.fd);}catch(error){this.failed=true;this.onError?.(error);}return !this.failed;})();
    return this.closePromise;
  }
}
// Physical rows can wrap into one logical transcript line. Keep a cursor at
// the start of the logical line straddling the scrollback/viewport boundary.
function readTerminalWindow(buffer,from=0,offset=0) {
  if(!buffer||typeof buffer.getLine!=='function'||!Number.isFinite(Number(buffer.length)))return null;
  const top=Number(buffer.baseY)||0,cursor=top+(Number(buffer.cursorY)||0);
  const lines=[];
  let head=from,first=null,lastContent=-1,keep=0;
  for(let index=from;index<buffer.length;index++){
    const line=buffer.getLine(index);
    if(!line)continue;
    const text=String(line.translateToString(true)??'').replace(/\u0000/g,'');
    if(line.isWrapped&&lines.length)lines[lines.length-1]+=text;
    else{head=index;lines.push(text);}
    if(index===top)first={row:head,offset:offset+lines.length-1};
    if(text)lastContent=index;
    if(text||index<=cursor)keep=lines.length;
  }
  lines.length=keep;
  while(offset+lines.length>1&&lines.at(-1)===''&&lastContent<cursor)lines.pop();
  return {lines,first};
}
function extractTerminalLines(tab) {
  try{
    const xterm=tab?.frontend?.xterm;
    return readTerminalWindow(xterm?.buffer?.active||xterm?.buffer?.normal)?.lines??null;
  }catch{return null;}
}
function createTerminalMirror(tab) {try{if(typeof tab?.__createSessionLogTerminal==='function')return tab.__createSessionLogTerminal();const source=tab?.frontend?.xterm,Terminal=source?.constructor;if(typeof Terminal!=='function'||Terminal===Object)return null;const mirror=new Terminal({...source.options,cols:Number(source.cols)||80,rows:Number(source.rows)||24,scrollback:1000000,allowProposedApi:true,convertEol:false}),service=source?._core?.unicodeService||source?._core?._unicodeService,providers=service?._providers;if(providers&&mirror.unicode?.register)for(const provider of Object.values(providers))try{if(provider?.version&&!mirror.unicode.versions.includes(provider.version))mirror.unicode.register(provider);}catch{}try{if(source.unicode?.activeVersion&&mirror.unicode?.versions?.includes(source.unicode.activeVersion))mirror.unicode.activeVersion=source.unicode.activeVersion;}catch{}return mirror;}catch{return null;}}
function mergeTerminalLines(state,current,options={}) {
  current=Array.isArray(current)?current.map(value=>String(value??'')):[];const previous=state.terminalSnapshot||[],hardBoundary=options.hardBoundary===true;state.terminalArchive||=[];if(!previous.length){setSnapshot(state,current);return;}
  const metadata=snapshotMetadata(state);
  let prefix=0;while(prefix<previous.length&&prefix<current.length&&previous[prefix]===current[prefix])prefix++;
  if(!hardBoundary&&prefix===current.length&&current.length<previous.length)return;
  const lastContinues=previous.length&&current.length>=previous.length&&prefix===previous.length-1&&(current[previous.length-1].startsWith(previous.at(-1))||previous.at(-1).startsWith(current[previous.length-1]));
  if(prefix===previous.length||!hardBoundary&&lastContinues){setSnapshot(state,current,metadata);return;}
  if(!hardBoundary){let shift=null;for(let candidate=1;candidate<previous.length;candidate++){const overlap=previous.length-candidate;if(overlap>current.length||previous[candidate]!==current[0])continue;let exact=true;for(let index=0;index<overlap;index++)if(previous[candidate+index]!==current[index]){exact=false;break;}if(exact){shift=candidate;break;}}if(shift!==null){appendArchive(state,previous.slice(0,shift),metadata.slice(0,shift));setSnapshot(state,current,metadata.slice(shift));return;}}
  reconcileSnapshot(state,current);
}
function linesNotCoveredBy(source,comparison) {const available=new Map();for(const line of comparison||[])available.set(line,(available.get(line)||0)+1);const unmatched=[];for(const line of source||[]){const count=available.get(line)||0;if(count)available.set(line,count-1);else unmatched.push(line);}return unmatched;}
function mergeMutableTerminalLines(state,current) {current=Array.isArray(current)?current.map(value=>String(value??'')):[];const previous=state.terminalSnapshot||[];state.terminalArchive||=[];if(!previous.length){setSnapshot(state,current);return;}let prefix=0;while(prefix<previous.length&&prefix<current.length&&previous[prefix]===current[prefix])prefix++;if(prefix===current.length&&current.length<previous.length)return;reconcileSnapshot(state,current);}
function linesAfterBaseline(lines,basis) {basis=Array.isArray(basis)?basis:[];if(!basis.length)return lines;if(basis.length<=lines.length&&basis.every((line,index)=>line===lines[index]))return lines.slice(basis.length);if(basis.length<=lines.length&&basis.slice(0,-1).every((line,index)=>line===lines[index])&&lines[basis.length-1].startsWith(basis.at(-1))){const continued=lines[basis.length-1].slice(basis.at(-1).length);return [...(continued?[continued]:[]),...lines.slice(basis.length)];}return linesNotCoveredBy(lines,basis);}
// Only XTerm's ordinary scrollback is immutable between writes. A trim,
// resize, buffer change, reset or unknown screen invalidates that assumption.
function rememberWindow(state,mirror,first) {
  state.windowStart=null;
  if(!first?.row)return;
  try{
    const history=mirror?._core?._bufferService?.buffer?.lines;
    const anchor=history?.get?.(first.row-1);
    if(anchor)state.windowStart={...first,history,anchor};
  }catch{} // Private XTerm internals are optional. Use the full screen next time.
}
function extendNormalScreen(state,mirror,buffer) {
  const start=state.windowStart,previous=state.bufferSnapshots?.normal;
  if(!start||start.row>buffer.baseY||start.offset>previous.length)return false;
  try{
    const history=mirror?._core?._bufferService?.buffer?.lines;
    if(history!==start.history||history.get(start.row-1)!==start.anchor)return false;
  }catch{return false;}
  const fresh=readTerminalWindow(buffer,start.row,start.offset);
  if(!fresh)return false;
  const oldCount=previous.length-start.offset,tail=fresh.lines;
  if(tail.length<oldCount)return false;
  // Verify the old viewport before changing anything. At most the last
  // logical line may continue across a packet, including a split CR/LF.
  for(let i=0;i<oldCount;i++){
    const old=previous[start.offset+i];
    if(old===tail[i])continue;
    if(i!==oldCount-1||!tail[i].startsWith(old))return false;
    const last=state.terminalSnapshot.length-1;
    if(last<0||state.terminalSnapshot[last]!==old)return false;
    previous[start.offset+i]=state.terminalSnapshot[last]=tail[i];
    if(!old)state.terminalSnapshotMetadata[last]=state.timestampContext;
    if(state.persistedRows>last)state.persistedRows=null;
  }
  for(let i=oldCount;i<tail.length;i++){
    const line=tail[i];
    previous.push(line);
    state.terminalSnapshot.push(line);
    state.terminalSnapshotMetadata.push(line?state.timestampContext:null);
  }
  rememberWindow(state,mirror,fresh.first);
  return true;
}
function mergeMirrorBuffer(state,mirror,options={}) {
  const active=mirror?.buffer?.active;
  const type=String(active?.type||(active===mirror?.buffer?.normal?'normal':'alternate'));
  const hardBoundary=options.hardBoundary===true||state.pendingHardBoundary===true;
  if(type==='normal'&&state.activeBufferType===type&&!hardBoundary&&!state.reflowPending&&
      extendNormalScreen(state,mirror,active))return true;
  state.windowStart=null;
  state.persistedRows=null;
  state.reflowPending=false;
  const screen=readTerminalWindow(active||mirror?.buffer?.normal);
  if(!screen)return false;
  const lines=screen.lines;
  state.bufferSnapshots||=Object.create(null);
  if(hardBoundary&&type==='normal'&&!lines.some(Boolean)){
    state.pendingHardBoundary=true;state.bufferSnapshots[type]=lines;return true;
  }
  state.pendingHardBoundary=false;
  if(state.activeBufferType&&state.activeBufferType!==type){
    archiveSnapshot(state);
    state.activeBufferType=type;
    state.activeBaseline=type==='normal'?[...(state.bufferSnapshots.normal||[])]:[];
  }else if(!state.activeBufferType){
    state.activeBufferType=type;state.activeBaseline=[];
  }
  if(type==='alternate')mergeMutableTerminalLines(state,lines);
  else{
    const basis=state.activeBaseline||[],current=linesAfterBaseline(lines,basis);
    mergeTerminalLines(state,current,{hardBoundary});
    // An archived command or alternate screen may hide an initial prefix.
    // Reuse the suffix only when the baseline still covers that exact prefix
    // and the saved screen actually represents the newly rendered lines.
    if(lines.length>basis.length&&basis.every((line,i)=>line===lines[i]||
        (i===basis.length-1&&lines[i].startsWith(line)))&&
        current.length===state.terminalSnapshot.length&&
        current.every((line,i)=>line===state.terminalSnapshot[i])){
      rememberWindow(state,mirror,screen.first);
    }
  }
  state.bufferSnapshots[type]=lines;
  return true;
}
function transcriptText(state) {const body=[...serializeLines(state.terminalArchive,state.terminalArchiveMetadata),...serializeLines(state.terminalSnapshot,state.terminalSnapshotMetadata)];return state.logHeader+(body.length?body.join('\r\n')+'\r\n':'');}
function removeView(directory, expiredBefore) {
  try {
    const stat=fs.lstatSync(directory);
    if(!stat.isDirectory()||stat.isSymbolicLink()||stat.mtimeMs>=expiredBefore)return;
    if(typeof process.getuid==='function'&&(stat.uid!==process.getuid()||(stat.mode&0o077)))return;
    // Shared /tmp may contain unrelated directories. Never recursively remove a tree.
    const entries=fs.readdirSync(directory,{withFileTypes:true});
    if(entries.length===1&&entries[0].isFile()&&/__view_\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}-\d{3}\.(?:log|txt)$/i.test(entries[0].name)){
      fs.unlinkSync(path.join(directory,entries[0].name));
    }
    fs.rmdirSync(directory);
  }catch{} // Another instance or the viewer may still be using the file.
}
async function createFreshViewCopy(file,snapshot) {
  const temporaryRoot=os.tmpdir(),cutoff=Date.now()-24*60*60*1000;
  try{
    for(const entry of await fs.promises.readdir(temporaryRoot,{withFileTypes:true})){
      if(entry.isDirectory()&&/^tabby-session-view-[a-zA-Z0-9]{6}$/.test(entry.name))removeView(path.join(temporaryRoot,entry.name),cutoff);
    }
  }catch{}
  const directory=fs.mkdtempSync(path.join(temporaryRoot,'tabby-session-view-'));
  const extension=path.extname(file),base=filename(path.basename(file,extension));
  const copy=path.join(directory,base+'__view_'+stamp(new Date())+(/^\.(?:txt|log)$/i.test(extension)?extension:'.log'));
  try{
    if(snapshot?.text!==undefined){
      // The immutable mirror text is independent of subsequent screen redraws.
      await fs.promises.writeFile(copy,snapshot.text,{flag:'wx',mode:0o600});
    }else if(snapshot?.length>0){
      // Fallback logs are append-only. Bound the read so new bytes cannot
      // enter the view, without holding the recorder while the copy runs.
      const {pipeline}=require('stream/promises');
      const input=fs.createReadStream(file,{start:0,end:snapshot.length-1});
      const output=fs.createWriteStream(copy,{flags:'wx',mode:0o600});
      await pipeline(input,output);
      if(output.bytesWritten!==snapshot.length)throw Error('INCOMPLETE_LOG_VIEW');
    }else if(snapshot?.length===0){
      await fs.promises.writeFile(copy,'',{flag:'wx',mode:0o600});
    }else{
      await fs.promises.copyFile(file,copy,fs.constants.COPYFILE_EXCL);
    }
    if(process.platform!=='win32')await fs.promises.chmod(copy,0o600);
  }catch(error){removeView(directory,Infinity);throw error;}
  const timer=setTimeout(()=>removeView(directory,Infinity),30*60*1000);
  timer.unref?.();
  return copy;
}
class DirectoryStore {
  constructor(config, options={}) {
    this.config=config;
    this.home=options.home||os.homedir();
    this.platform=options.platform||process.platform;
    const locations=mappingLocations(options);
    this.files=locations.files;
    this.sources=locations.legacy?[locations.legacy,...this.files]:[...this.files].reverse();
  }
  read() {if(this.cache&&Date.now()-this.cacheAt<1000)return this.cache;const out={byId:Object.create(null),byExactId:Object.create(null),byKey:Object.create(null),byName:Object.create(null)};for(const file of this.sources)try{const data=JSON.parse(fs.readFileSync(file,'utf8'));for(const field of Object.keys(out))for(const [key,value]of Object.entries(data[field]||{}))if(typeof value==='string')out[field][key]=value.trim();}catch{}this.cacheAt=Date.now();this.cache=out;return out;}
  recoveryById(local,id) {
    const exact=own(local.byExactId,id);
    if(typeof exact==='string')return exact;
    // Legacy recovery IDs were lower-cased. Do not guess an owner when two
    // IDs fold to the same string, even if the requesting ID is lower-case.
    const folded=normalized(id),legacy=own(local.byId,folded);
    if(typeof legacy!=='string')return;
    const cfg=committedLoggingConfig(this.config);
    const conflicts=other=>String(other)!==id&&normalized(other)===folded;
    if((this.config.store?.profiles||[]).some(p=>conflicts(p.id))||
      [cfg.profileDirectories,cfg.profiles,local.byExactId].some(map=>Object.keys(map||{}).some(conflicts)))return;
    return legacy;
  }
  specific(profile) {
    const cfg=committedLoggingConfig(this.config),p=profile.profile||profile,id=String(p.id||'');
    const local=this.read(),key=identity(p),name=normalized(p.name);
    // An empty entry is an explicit reset. Do not resurrect a previously used
    // directory from a weaker alias when recovering a moved configuration.
    const first=(...values)=>values.find(value=>typeof value==='string')?.trim();
    if(id){
      const direct=first(own(cfg.profileDirectories,id),own(cfg.profiles,id)?.directory,this.recoveryById(local,id));
      if(direct!==undefined)return direct;
    }
    const keyed=first(own(cfg.profileDirectoryKeys,key),own(local.byKey,key));
    const named=first(own(cfg.profileDirectoryNames,name),own(local.byName,name));
    if(id&&keyed===undefined&&named===undefined)return '';
    const candidates=(this.config.store?.profiles||[]).filter(x=>x.type==='ssh'&&!x.isTemplate&&normalized(x.name)===name);
    const exact=candidates.filter(x=>identity(x)===key);
    if(exact.length!==1||id&&String(exact[0].id)!==id)return '';
    if(!id&&exact[0].id)return this.specific(exact[0]);
    // A path tied to another ID is not a legacy alias. This includes the
    // residual entries left behind when a profile is deleted and recreated.
    const unclaimed=dir=>{
      if(!dir||[cfg.profileDirectories,local.byId,local.byExactId].some(map=>Object.values(map||{}).includes(dir)))return '';
      if(Object.values(cfg.profiles||{}).some(record=>record?.directory===dir))return '';
      return dir;
    };
    if(keyed!==undefined){
      // An old folded user key can survive a change to its owner's path.
      if(candidates.some(x=>identity(x)!==key&&normalized(identity(x))===normalized(key)))return '';
      if([cfg.profileDirectoryKeys,local.byKey].some(map=>Object.keys(map||{}).some(alias=>alias!==key&&normalized(alias)===normalized(key))))return '';
      return unclaimed(keyed);
    }
    // Only name-only legacy configurations may use a unique name. A different
    // host or user under that name is evidence against recovery by name.
    if(candidates.length!==1||[cfg.profileDirectoryKeys,local.byKey].some(map=>Object.keys(map||{}).some(alias=>alias.startsWith(name+'|'))))return '';
    return unclaimed(named);
  }
  directory(profile) {
    const selected=this.specific(profile)||committedLoggingConfig(this.config).defaultDirectory||'~/TabbyLogs';
    return resolveLogDirectory(selected,this);
  }
  persist(data) {let success=false;for(const file of this.files){const temporary=file+'.'+crypto.randomBytes(6).toString('hex')+'.tmp';try{fs.mkdirSync(path.dirname(file),{recursive:true,mode:0o700});fs.writeFileSync(temporary,JSON.stringify(data,null,2),{encoding:'utf8',mode:0o600,flag:'wx'});fs.renameSync(temporary,file);if(file===this.files[0])success=true;}catch{try{fs.unlinkSync(temporary);}catch{}}}this.cache=data;this.cacheAt=Date.now();return success;}
  write(profile,directory,before) {
    const data=this.read(),id=String(profile.id||''),key=identity(profile),name=normalized(profile.name);
    for(const [,field,alias] of retiredAliases(before,profile)){
      if(own(data[field],alias)===before.directory)data[field][alias]='';
    }
    if(id){data.byExactId[id]=directory;data.byId[normalized(id)]=directory;}
    data.byKey[key]=directory;
    if(!(this.config.store?.profiles||[]).some(p=>p.type==='ssh'&&normalized(p.name)===name&&String(p.id)!==id))data.byName[name]=directory;
    return this.persist(data);
  }
  rename(before,after) {this.cache=null;const data=this.read(),id=String(after.id||before.id||''),directory=this.recoveryById(data,id),oldKey=identity(before),nextKey=identity(after),oldName=normalized(before.name),nextName=normalized(after.name);if(typeof directory!=='string')return true;if(oldKey!==nextKey&&data.byKey[oldKey]===directory)delete data.byKey[oldKey];data.byKey[nextKey]=directory;if(oldName!==nextName&&data.byName[oldName]===directory)delete data.byName[oldName];if(!own(data.byName,nextName))data.byName[nextName]=directory;return this.persist(data);}
}
class Recorder {
  constructor(config,electron,hostWindow,options={}) {this.config=config;this.electron=electron||{};this.hostWindow=hostWindow;this.now=options.now||(()=>Date.now());this.active=new WeakMap();this.activeTabs=new Set();this.directoryStore=new DirectoryStore(config,options);this.host=options.host||globalThis;this.installBridge();}
  installBridge() {if(this.bridge)return this.bridge;const previous=this.host.__tabbySessionLogManagerBridge;if(previous){this.foreignBridge=true;this.bridgeConflict=true;return previous;}const withSession=(reference,key,action)=>{const found=this.findCurrentSession(reference,key);return found.ok?action(found.state,found.tab):Promise.resolve(found);};this.bridge={apiVersion:2,getCurrentSessionStatus:ref=>this.getCurrentSessionStatus(ref),logStart:(ref,key)=>withSession(ref,key,(s,t)=>this.manualStart(s,t)),logStop:(ref,key)=>withSession(ref,key,async s=>{s.temporarilyStopped=true;return this.stopCurrentRecording(s);}),logResume:(ref,key)=>withSession(ref,key,(s,t)=>this.resume(s,t)),logView:(ref,key)=>withSession(ref,key,(s,t)=>this.viewSessionLog(s,t)),openSessionDirectory:(ref,key)=>withSession(ref,key,s=>this.openLocalPath(s.outputPath||s.lastOutputPath?path.dirname(s.outputPath||s.lastOutputPath):this.directoryStore.directory(ref))),openProfileDirectory:ref=>this.openLocalPath(this.directoryStore.directory(ref)),getProfileSettings:ref=>({enabled:this.shouldLogProfile(ref),directory:this.directoryStore.directory(ref)}),setProfileEnabled:(ref,value)=>this.setProfileEnabled(ref,value)};this.host.__tabbySessionLogManagerBridge=this.bridge;return this.bridge;}
  removeBridge() {if(this.host.__tabbySessionLogManagerBridge===this.bridge)delete this.host.__tabbySessionLogManagerBridge;}
  async setProfileEnabled(ref,value) {
    if(!ref.id)return {ok:false,code:'PROFILE_ID_REQUIRED'};
    return queueLoggingWrite(this.config,async()=>{
      const cfg=this.config.store.autoSessionLogger,previous=cfg.profileEnabled;
      cfg.profileEnabled={...previous,[ref.id]:!!value};
      try{await this.config.save();}
      catch(error){cfg.profileEnabled=previous;throw error;}
      return {ok:true};
    });
  }
  shouldLogProfile(input) {const p=input.profile||input,cfg=committedLoggingConfig(this.config),explicit=own(cfg.profileEnabled,String(p.id||''));return typeof explicit==='boolean'?explicit:cfg.enabled!==false||!!this.directoryStore.specific(p);}
  findProfileDirectory(input) {return this.directoryStore.specific(input);}
  prepareProfileRename(before,after) {const cfg=this.config.store?.autoSessionLogger;if(!cfg)return ()=>{};const snapshot={profileDirectoryKeys:cfg.profileDirectoryKeys,profileDirectoryNames:cfg.profileDirectoryNames,profiles:cfg.profiles},id=String(after.id||before.id||''),directory=own(cfg.profileDirectories,id)||own(cfg.profiles,id)?.directory,oldKey=identity(before),nextKey=identity(after),oldName=normalized(before.name),nextName=normalized(after.name);if(typeof directory==='string'){const keys={...(cfg.profileDirectoryKeys||{})},names={...(cfg.profileDirectoryNames||{})},profiles={...(cfg.profiles||{})};if(oldKey!==nextKey&&keys[oldKey]===directory)delete keys[oldKey];keys[nextKey]=directory;if(oldName!==nextName&&names[oldName]===directory)delete names[oldName];if(!own(names,nextName))names[nextName]=directory;if(profiles[id])profiles[id]={...profiles[id],name:after.name,host:(after.options||{}).host||'',port:(after.options||{}).port||22,user:(after.options||{}).user||(after.options||{}).username||''};cfg.profileDirectoryKeys=keys;cfg.profileDirectoryNames=names;cfg.profiles=profiles;}return ()=>Object.assign(cfg,snapshot);}
  commitProfileRename(before,after) {return this.directoryStore.rename(before,after);}
  getDirectory(input) {return this.directoryStore.directory(input.profile||input);}
  getStoredDirectoryForId(id) {const cfg=committedLoggingConfig(this.config);return own(cfg.profileDirectories,id)??own(cfg.profiles,id)?.directory??'';}
  resolveProfileDirectory(profile) {return this.getDirectory(profile);}
  attach(tab) {
    if(this.host.__tabbySessionLogManagerBridge&&this.host.__tabbySessionLogManagerBridge!==this.bridge){this.foreignBridge=true;this.bridgeConflict=true;}if(this.foreignBridge||this.active.has(tab)||tab.profile?.type!=='ssh')return;const state={tab,session:null,sessionKey:'',stream:null,outputPath:null,lastOutputPath:null,subscriptions:[],recordingSubscriptions:[],writeQueue:[],queuedBytes:0,stopping:false};this.active.set(tab,state);this.activeTabs.add(tab);
    const changed=session=>this.connect(tab,state,session||tab.session||tab.sshSession);if(tab.sessionChanged$?.subscribe)state.subscriptions.push(tab.sessionChanged$.subscribe(changed));changed(tab.session||tab.sshSession);
  }
  connect(tab,state,session) {
    if(session===state.session)return;const reconnecting=state.hasConnectedSession===true;if(state.stream)this.closeForSessionChange(state);state.session=session;state.hasConnectedSession=true;state.excludeExistingTerminal=reconnecting;state.sessionKey=crypto.randomBytes(16).toString('hex');state.connectedAt=new Date().toISOString();state.lastOutputPath=null;state.failedRecovery=null;state.temporarilyStopped=false;state.errorCode='';state.command='';
    if(state.destroySubscription)state.destroySubscription.unsubscribe();if(session?.destroyed$?.subscribe)state.destroySubscription=session.destroyed$.subscribe(()=>{if(state.session===session){void this.stopCurrentRecording(state);state.session=null;}});
    if(session?.output$&&this.shouldLogProfile(tab)){state.stopping=false;const directory=this.getDirectory(tab);
      if(!directory){state.errorCode='INVALID_LOG_DIRECTORY';return;}
      try{fs.mkdirSync(directory,{recursive:true,mode:0o700});let result;for(let attempt=0;attempt<20;attempt++){result=this.startRecordingToPath(session,tab,state,uniqueLogPath(directory,tab.profile?.name),'automatic');if(result.code!=='FILE_ALREADY_EXISTS')break;}if(!result?.ok)state.errorCode=result?.code;}catch{state.errorCode='WRITE_LOG_FAILED';}}
  }
  detach(tab) {const s=this.active.get(tab);if(!s)return;for(const sub of s.subscriptions)sub.unsubscribe();s.destroySubscription?.unsubscribe();void this.stopCurrentRecording(s);this.active.delete(tab);this.activeTabs.delete(tab);}
  ngOnDestroy() {for(const tab of [...this.activeTabs])this.detach(tab);this.removeBridge();}
  describeTab(tab) {const s=this.active.get(tab);if(!s)return null;return {sessionKey:s.sessionKey,connected:s.session?.open===true,recording:!!s.stream,recordingMode:s.recordingMode||'none',outputPath:s.outputPath,lastOutputPath:s.lastOutputPath,connectedAt:s.connectedAt,stopping:!!s.stopping,temporarilyStopped:!!s.temporarilyStopped,errorCode:s.errorCode||''};}
  activeSessionsForProfile(reference) {return [...this.activeTabs].filter(tab=>{const s=this.active.get(tab);return s.session?.open===true&&reference.id&&String(tab.profile?.id)===String(reference.id);}).map(tab=>({tab,state:this.active.get(tab)}));}
  findCurrentSession(reference,key) {if(key){for(const tab of this.activeTabs){const state=this.active.get(tab);if(state.sessionKey===key){if(reference.id&&String(reference.id)!==String(tab.profile?.id))return {ok:false,code:'SESSION_CHANGED'};return state.session?.open===true?{ok:true,state,tab}:{ok:false,code:'NO_ACTIVE_SESSION'};}}return {ok:false,code:'SESSION_CHANGED'};}const list=this.activeSessionsForProfile(reference);return list.length===1?{ok:true,...list[0]}:{ok:false,code:list.length?'MULTIPLE_ACTIVE_SESSIONS':'NO_ACTIVE_SESSION'};}
  getCurrentSessionStatus(reference) {return {ok:true,directory:this.directoryStore.directory(reference),sessions:this.activeSessionsForProfile(reference).map(({tab})=>this.describeTab(tab))};}
  normalizeOutput(data,state) {
    state.decoder||=new StringDecoder('utf8');const text=Buffer.isBuffer(data)||data instanceof Uint8Array?state.decoder.write(Buffer.from(data)):String(data??'');let result='';
    for(const c of text){switch(state.escapeMode||0){case 0:if(c==='\x1b')state.escapeMode=1;else if(c==='\x9b')state.escapeMode=2;else if(c==='\x9d')state.escapeMode=3;else if(['\x90','\x98','\x9e','\x9f'].includes(c))state.escapeMode=4;else if(c!=='\b'&&!(c>='\x80'&&c<='\x9f'))result+=c;break;case 1:state.escapeMode=c==='['?2:c===']'?3:['P','X','^','_'].includes(c)?4:c==='\x1b'?1:0;break;case 2:if(c>='@'&&c<='~'||c==='\x9c')state.escapeMode=0;else if(c==='\x1b')state.escapeMode=1;break;case 3:case 4:if(c==='\x1b'){state.escapeStringMode=state.escapeMode;state.escapeMode=5;}else if(c==='\x9c'||c==='\x07'&&state.escapeMode===3)state.escapeMode=0;break;case 5:if(c==='\\'||c==='\x9c')state.escapeMode=0;else if(c!=='\x1b')state.escapeMode=state.escapeStringMode||4;break;}}
    return result;
  }
  async appendFallbackText(recording,text,context=recording.timestampContext) {recording.fallbackParser||={escapeMode:0};const output=this.normalizeOutput(text,recording.fallbackParser);return output?recording.writer.append(decorateFallback(recording,output,context)):true;}
  queueFallbackText(recording,text,context=recording.timestampContext) {const run=()=>{if(recording.failed)return false;recording.timestampContext=context;return this.appendFallbackText(recording,text,context);};recording.chain=(recording.chain||Promise.resolve()).then(run,run).then(ok=>{if(ok&&!recording.failed&&!recording.persistTimer)recording.persistTimer=setTimeout(()=>void this.persistRecording(recording),250);return ok;});return recording.chain;}
  queueMirrorText(recording,text,context=recording.timestampContext) {
    if(!text||!recording)return recording?.chain||Promise.resolve(false);
    // A checkpoint, command or resize changes the queue tail and seals the
    // current batch. Keep each input frame and its own receipt timestamp.
    const pending=recording.pendingBatch;
    if(pending&&pending.promise===recording.chain&&pending.parts.length<512&&
        pending.size+text.length<=MIRROR_WRITE_CHARS){
      pending.parts.push({text,context});
      pending.size+=text.length;
      return pending.promise;
    }
    const batch={size:text.length,parts:[{text,context}]};
    const run=()=>{
      if(recording.pendingBatch===batch)recording.pendingBatch=null;
      return this.writeMirrorBatch(recording,batch.parts);
    };
    recording.chain=(recording.chain||Promise.resolve()).then(run,run);
    if(typeof recording.mirror?.onWriteParsed==='function'){
      batch.promise=recording.chain;
      recording.pendingBatch=batch;
    }
    return recording.chain;
  }
  async writeMirrorBatch(recording,parts) {
    if(recording.failed)return false;
    let partIndex=0,chunks=[],chunkIndex=0,context;
    if(recording.mirror&&!recording.fallbackMode){
      recording.fallbackParser||={escapeMode:0};
      // Queue the next frame from the previous XTerm callback. XTerm can then
      // use its own time slicing instead of starting a new timer per fragment.
      // Reconcile each frame before the next write, even for cursor rewrites.
      const failedText=await new Promise(resolve=>{
        const next=()=>{
          if(chunkIndex===chunks.length){
            if(partIndex===parts.length||recording.failed){resolve(null);return;}
            const part=parts[partIndex++];
            context=recording.timestampContext=part.context;
            chunks=splitMirrorWrites(recording,part.text);
            chunkIndex=0;
          }
          const chunk=chunks[chunkIndex++];
          const plain=this.normalizeOutput(chunk,recording.fallbackParser);
          const mirror=recording.mirror,tracker=installMirrorTrimTracking(mirror);
          const normal=Number(tracker?.normal)||0,alternate=Number(tracker?.alternate)||0;
          let isAlternate;
          try{
            const active=mirror?.buffer?.active;
            isAlternate=active?.type?active.type==='alternate':active!==mirror?.buffer?.normal;
          }catch{
            // A disposed screen can fail between two frames in the callback
            // chain. Complete the pending view via the append-only recorder.
            resolve(plain);return;
          }
          if(normal>(recording.normalTrimSeen||0)||alternate>(recording.alternateTrimSeen||0)||
              (isAlternate&&!tracker?.subscriptions?.alternate)||!ensureMirrorCapacity(mirror)){
            resolve(plain);return;
          }
          const hardBoundary=consumeHardScreenBoundary(recording,chunk);
          let done=false,synchronous=true;
          const finish=ok=>{
            if(done)return;
            done=true;
            clearTimeout(timer);
            try{
              const after=installMirrorTrimTracking(mirror);
              if(!ok||(after?.normal||0)>normal||(after?.alternate||0)>alternate||
                  !mergeMirrorBuffer(recording,mirror,{hardBoundary})){
                resolve(plain);return;
              }
              recording.normalTrimSeen=normal;
              recording.alternateTrimSeen=alternate;
            }catch{resolve(plain);return;}
            if(synchronous)Promise.resolve().then(next);
            else next();
          };
          const timer=setTimeout(()=>finish(false),5000);
          try{mirror.write(chunk,()=>finish(true));}catch{finish(false);}
          synchronous=false;
        };
        next();
      });
      if(failedText!==null){
        const mirror=recording.mirror;
        recording.mirror=null;recording.windowStart=null;recording.fallbackMode=true;
        try{mirror?.dispose?.();}catch{}
        if(!await recording.writer.replace(transcriptText(recording)))return false;
        recording.fallbackLine={atStart:true};
        if(failedText&&!await recording.writer.append(decorateFallback(recording,failedText,context)))return false;
        for(;chunkIndex<chunks.length;chunkIndex++){
          if(!await this.appendFallbackText(recording,chunks[chunkIndex],context))return false;
        }
      }
    }
    // A mirror failure may occur in the middle of a multi-frame batch.
    for(;partIndex<parts.length;partIndex++){
      const part=parts[partIndex];
      recording.timestampContext=part.context;
      if(!await this.appendFallbackText(recording,part.text,part.context))return false;
    }
    if(!recording.failed&&!recording.persistTimer)recording.persistTimer=setTimeout(()=>void this.persistRecording(recording),250);
    return !recording.failed;
  }
  timestampContextFor(tab) {
    const cfg=this.config.store?.autoSessionLogger||{},settings=getTimestampSettings(cfg.__timestampPending||cfg,String(tab.profile?.id||'')),receivedAt=this.now();
    return {receivedAt,prefix:timestampPrefix(new Date(receivedAt),settings)};
  }
  queueTerminalOutput(state,data) {
    const recording=state.recording;if(!recording||recording.writer!==state.stream)return;
    const current=this.timestampContextFor(state.tab);state.lastOutputAt=current.receivedAt;recording.lastInputContext=current;
    const emit=(text,context)=>{if(!text)return;if(recording.mirror&&!recording.fallbackMode)void this.queueMirrorText(recording,text,context);else void this.queueFallbackText(recording,text,context);};
    if(Buffer.isBuffer(data)||data instanceof Uint8Array){
      const bytes=Buffer.from(data),pending=recording.decoder.lastNeed||0;
      const consume=(part,context)=>{const text=recording.decoder.write(part);recording.pendingDecodedContext=recording.decoder.lastNeed?context:null;emit(text,context);};
      if(pending){const end=Math.min(pending,bytes.length);consume(bytes.subarray(0,end),recording.pendingDecodedContext||current);if(end<bytes.length)consume(bytes.subarray(end),current);}
      else consume(bytes,current);
    }else{
      if(recording.decoder.lastNeed){emit(recording.decoder.end(),recording.pendingDecodedContext||current);recording.decoder=new StringDecoder('utf8');recording.pendingDecodedContext=null;}
      emit(String(data??''),current);
    }
  }
  queueCommandAnnotation(recording,command) {const annotation='['+new Date().toISOString()+'] [COMMAND] '+command;recording.chain=(recording.chain||Promise.resolve()).then(async()=>{if(recording.mirror){recording.windowStart=null;recording.persistedRows=null;archiveSnapshot(recording);appendArchive(recording,[annotation],[{prefix:'',receivedAt:null}]);recording.activeBaseline=[...(recording.bufferSnapshots?.[recording.activeBufferType]||[])];if(!recording.persistTimer)recording.persistTimer=setTimeout(()=>void this.persistRecording(recording),250);return true;}recording.fallbackLine={atStart:true};return recording.writer.append('\r\n'+annotation+'\r\n');});return recording.chain;}
  persistRecording(recording,snapshot) {
    if(!recording||recording.closed||recording.failed)return Promise.resolve(false);
    clearTimeout(recording.persistTimer);recording.persistTimer=null;
    const checkpoint=async()=>{
      if(recording.failed)return false;
      const writer=recording.writer;
      if(recording.mirror){
        const start=recording.persistedRows;
        if(start==null){
          const text=transcriptText(recording);
          if(!await writer.replace(text))return false;
          if(snapshot)snapshot.text=text;
        }else{
          const rows=recording.terminalSnapshot.slice(start);
          if(rows.length){
            const body=serializeLines(rows,recording.terminalSnapshotMetadata.slice(start));
            if(!await writer.append(body.join('\r\n')+'\r\n'))return false;
          }
          if(snapshot)snapshot.text=transcriptText(recording);
        }
        recording.persistedRows=recording.terminalSnapshot.length;
        if(!snapshot)return true;
      }
      if(!await writer.flush())return false;
      if(snapshot&&!recording.mirror)snapshot.length=writer.position;
      return true;
    };
    // Insert the checkpoint synchronously. A later output event can never
    // prolong this wait or mutate the captured text/byte limit.
    const work=(recording.chain||Promise.resolve()).then(checkpoint);
    recording.chain=work;
    return work;
  }
  async captureCurrentTerminal(state) {const recording=state.recording;if(!recording)return false;return this.persistRecording(recording);}
  retireFailedRecording(recording) {
    if(recording.failureCleanup)return recording.failureCleanup;
    recording.failed=true;clearTimeout(recording.persistTimer);recording.persistTimer=null;
    // The error callback can run inside the writer's current operation. Defer
    // teardown until both queues drain; never close the same descriptor twice.
    recording.failureCleanup=Promise.resolve().then(async()=>{
      try{await recording.chain;}catch{}
      clearTimeout(recording.persistTimer);recording.persistTimer=null;
      await recording.writer.close();
      try{recording.mirror?.dispose?.();}catch{}
      recording.mirror=null;recording.windowStart=null;recording.failureCleaned=true;
    });
    return recording.failureCleanup;
  }
  startRecordingToPath(session,tab,state,file,mode='manual') {
    if(state.stream)return {ok:false,code:'CURRENT_LOG_ACTIVE'};if(state.stopping||mode==='resume'&&state.failedRecovery?.file===file&&!state.failedRecovery.recording.failureCleaned)return {ok:false,code:'LOG_STOPPING'};if(session!==state.session||mode!=='automatic'&&session?.open!==true)return {ok:false,code:'SESSION_CHANGED'};let fd;
    try{fd=fs.openSync(file,mode==='resume'?fs.constants.O_RDWR:fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_WRONLY,0o600);}catch(e){return {ok:false,code:e.code==='EEXIST'?'FILE_ALREADY_EXISTS':e.code==='ENOENT'&&mode==='resume'?'NO_PREVIOUS_LOG':'WRITE_LOG_FAILED'};}
    let writer,recording;const key=state.sessionKey,fail=()=>{
      if(!recording)return;
      const cleanup=this.retireFailedRecording(recording);
      if(state.sessionKey===key&&state.recording===recording){state.errorCode='WRITE_LOG_FAILED';this._unsubscribeRecording(state);state.previousMode=state.recordingMode;state.savedTranscript=null;state.failedRecovery={file,logHeader:recording.logHeader,cleanup,recording};state.stream=null;state.recording=null;state.outputPath=null;state.recordingMode='none';}
    };let recoveryLine;
    try{const position=mode==='resume'?fs.fstatSync(fd).size:0;if(mode==='resume'&&state.failedRecovery?.file===file){const last=Buffer.alloc(1);if(position&&fs.readSync(fd,last,0,1,position-1)!==1)throw Error('LOG_TAIL_UNREADABLE');recoveryLine={atStart:position===0||last[0]===10};}writer=new OrderedLogFile(fd,file,position,fail);}catch{try{fs.closeSync(fd);}catch{}return {ok:false,code:'WRITE_LOG_FAILED'};}
    const saved=mode==='resume'?(recoveryLine?{logHeader:state.failedRecovery.logHeader,fallbackMode:true,fallbackLine:recoveryLine}:state.savedTranscript):null,p=tab.profile||{},o=p.options||{},recordingMode=mode==='resume'?(state.previousMode||'automatic'):mode,header=saved?.logHeader||['='.repeat(72),'Session    : '+(p.name||'SSH'),'Profile ID : '+(p.id||'unsaved'),'Profile Tag: '+profileLogTag(p.id),'Host       : '+(o.host||''),'Port       : '+(o.port||22),'User       : '+(o.user||o.username||''),'Mode       : '+recordingMode,'Start      : '+new Date().toISOString(),'Plugin     : Session Suite __SESSION_SUITE_VERSION__','='.repeat(72),''].join('\r\n')+'\r\n',mirror=saved?.fallbackMode?null:createTerminalMirror(tab);recording={writer,mirror,fallbackMode:!!saved?.fallbackMode||!mirror,decoder:new StringDecoder('utf8'),fallbackParser:{escapeMode:0},chain:Promise.resolve(),persistTimer:null,closed:false,logHeader:header,terminalArchive:saved?[...(saved.terminalArchive||[]),...(saved.terminalSnapshot||[])]:[],terminalArchiveMetadata:saved?[...(saved.terminalArchiveMetadata||[]),...(saved.terminalSnapshotMetadata||[])]:[],terminalSnapshot:[],terminalSnapshotMetadata:[],fallbackLine:saved?.fallbackLine?{...saved.fallbackLine}:{atStart:true}};Object.assign(state,{stream:writer,recording,viewPending:null,outputPath:file,lastOutputPath:file,recordingMode,errorCode:'',temporarilyStopped:false,lastOutputAt:0,failedRecovery:null});if(!saved)void writer.append(header);
    const sub=(event,fn)=>{if(event?.subscribe)state.recordingSubscriptions.push(event.subscribe(fn));};sub(session.output$,data=>{if(state.recording===recording&&state.stream===writer)this.queueTerminalOutput(state,data);});let input;try{input=tab.input$;}catch{}sub(input,data=>{if(state.recording!==recording||state.stream!==writer)return;if(committedLoggingConfig(this.config).recordCommands!==true||this.config.store?.autoSessionLogger?.recordCommands!==true){state.command='';return;}for(const c of Buffer.isBuffer(data)?data.toString('utf8'):String(data)){if(c==='\r'||c==='\n'){if(state.command)void this.queueCommandAnnotation(recording,state.command);state.command='';}else if(c==='\b'||c==='\x7f')state.command=state.command.slice(0,-1);else if(c>=' '&&state.command.length<8192)state.command+=c;}});let resize;try{resize=tab.resize$;}catch{}sub(resize,event=>{if(state.recording!==recording||!recording.mirror?.resize)return;recording.chain=recording.chain.then(()=>{recording.reflowPending=true;try{recording.mirror.resize(Number(event?.columns)||80,Number(event?.rows)||24);}catch{}return true;});});
    return {ok:true,path:file};
  }
  writeLog(state,text) {if(!text||!state.recording)return;void state.recording.writer.append(text);}
  async viewSessionLog(state,tab) {
    const key=state.sessionKey,session=state.session,recording=state.recording;
    const file=state.outputPath||state.lastOutputPath;
    if(!file)return {ok:false,code:'NO_CURRENT_LOG'};
    if(state.stopping)return {ok:false,code:'LOG_STOPPING'};
    if(state.viewPending?.key===key&&state.viewPending.recording===recording)return {ok:false,code:'LOG_BUSY'};
    const pending=state.viewPending={key,recording};
    const current=()=>state.viewPending===pending&&this.active.get(tab)===state&&state.sessionKey===key&&state.session===session&&
      session?.open===true&&!state.stopping&&state.recording===recording&&
      (state.outputPath||state.lastOutputPath)===file;
    try{
      const snapshot=recording?{}:null;
      if(recording){
        // The five-second parser watchdog applies to an individual broken
        // mirror write, never to the aggregate backlog of a healthy stream.
        let synced=false;
        try{synced=await this.persistRecording(recording,snapshot);}catch{}
        if(!synced)return {ok:false,code:'FLUSH_FAILED'};
      }else if(state.failedRecovery){
        await state.failedRecovery.cleanup;
      }
      if(!current())return {ok:false,code:'SESSION_CHANGED'};
      return await this.openFreshLogView(file,snapshot,current);
    }finally{
      if(state.viewPending===pending)state.viewPending=null;
    }
  }
  _unsubscribeRecording(state) {for(const s of state.recordingSubscriptions||[])s.unsubscribe();state.recordingSubscriptions=[];state.command='';}
  async finalizeRecording(recording) {if(!recording)return true;if(recording.failed){await this.retireFailedRecording(recording);return false;}if(recording.closed)return true;recording.closed=true;clearTimeout(recording.persistTimer);let ok=true;const tail=recording.decoder?.end()||'';if(tail){if(recording.mirror){if(await this.queueMirrorText(recording,tail,recording.pendingDecodedContext||recording.lastInputContext)===false)ok=false;}else if(await this.queueFallbackText(recording,tail,recording.pendingDecodedContext||recording.lastInputContext)===false)ok=false;}if(await (recording.chain||Promise.resolve())===false)ok=false;clearTimeout(recording.persistTimer);if(recording.mirror&&!await recording.writer.replace(transcriptText(recording)))ok=false;if(!await recording.writer.close())ok=false;if(recording.failed){await this.retireFailedRecording(recording);return false;}try{recording.mirror?.dispose?.();}catch{}return ok;}
  closeForSessionChange(state) {const recording=state.recording;if(!recording)return;this._unsubscribeRecording(state);state.savedTranscript=null;state.previousMode=state.recordingMode;state.stream=null;state.recording=null;state.outputPath=null;state.recordingMode='none';state.stopping=false;void this.finalizeRecording(recording);}
  stopCurrentRecording(state) {
    if(state.stopping&&state.stopPromise)return state.stopPromise;const recording=state.recording;if(!recording)return Promise.resolve({ok:true});const key=state.sessionKey;state.previousMode=state.recordingMode;state.stopping=true;this._unsubscribeRecording(state);let promise;promise=(async()=>{const finalized=await this.finalizeRecording(recording);if(state.recording===recording){state.savedTranscript={logHeader:recording.logHeader,terminalArchive:[...(recording.terminalArchive||[])],terminalSnapshot:[...(recording.terminalSnapshot||[])],terminalArchiveMetadata:[...(recording.terminalArchiveMetadata||[])],terminalSnapshotMetadata:[...(recording.terminalSnapshotMetadata||[])],fallbackLine:{...(recording.fallbackLine||{atStart:true})},fallbackMode:recording.fallbackMode||!recording.mirror};state.stream=null;state.recording=null;state.outputPath=null;state.recordingMode='none';}if(state.sessionKey===key)state.stopping=false;if(state.stopPromise===promise)state.stopPromise=null;return finalized?{ok:true}:{ok:false,code:'WRITE_LOG_FAILED'};})();state.stopPromise=promise;return promise;
  }
  async manualStart(state,tab) {if(state.stream)return {ok:false,code:'CURRENT_LOG_ACTIVE'};if(state.stopping)return {ok:false,code:'LOG_STOPPING'};if(state.busy)return {ok:false,code:'LOG_BUSY'};state.busy=true;const key=state.sessionKey;try{if(state.failedRecovery)await state.failedRecovery.cleanup;if(state.sessionKey!==key||state.session?.open!==true)return {ok:false,code:'SESSION_CHANGED'};let dialog=this.electron.dialog;if(!dialog?.showSaveDialog)try{dialog=require('electron').dialog;}catch{}if(!dialog?.showSaveDialog)return {ok:false,code:'SAVE_DIALOG_UNAVAILABLE'};const result=await dialog.showSaveDialog({title:suiteI18n.t('Save current session log',this.config),defaultPath:uniqueLogPath(this.getDirectory(tab)||this.directoryStore.home,tab.profile?.name),filters:[{name:suiteI18n.t('Log files',this.config),extensions:['log']}]});if(state.sessionKey!==key||state.session?.open!==true)return {ok:false,code:'SESSION_CHANGED'};if(result?.canceled||!result?.filePath)return {ok:true,canceled:true};return this.startRecordingToPath(state.session,tab,state,result.filePath,'manual');}finally{state.busy=false;}}
  async resume(state,tab) {const file=state.lastOutputPath,key=state.sessionKey;if(!file||!fs.existsSync(file))return {ok:false,code:'NO_PREVIOUS_LOG'};if(state.failedRecovery?.file===file)await state.failedRecovery.cleanup;if(state.sessionKey!==key||state.lastOutputPath!==file||state.session?.open!==true)return {ok:false,code:'SESSION_CHANGED'};return this.startRecordingToPath(state.session,tab,state,file,'resume');}
  async openFreshLogView(file,snapshot,current=()=>true) {
    if(!file||!fs.existsSync(file))return {ok:false,code:'NO_CURRENT_LOG'};
    let copy;
    try{copy=await createFreshViewCopy(file,snapshot);}
    catch{return {ok:false,code:'SNAPSHOT_FAILED'};}
    if(!current()){
      removeView(path.dirname(copy),Infinity);
      return {ok:false,code:'SESSION_CHANGED'};
    }
    const result=await this.openLocalPath(copy);
    if(!result.ok)removeView(path.dirname(copy),Infinity);
    return result;
  }
  async openLocalPath(file) {if(!file||!fs.existsSync(file))return {ok:false,code:'NO_CURRENT_LOG'};let shell=this.electron.shell;if(!shell?.openPath)try{shell=require('electron').shell;}catch{}if(!shell?.openPath)return {ok:false,code:'NO_SHELL'};try{const message=await shell.openPath(file);return message?{ok:false,code:'OPEN_FAILED'}:{ok:true};}catch{return {ok:false,code:'OPEN_FAILED'};}}
}
module.exports={Recorder,DirectoryStore,profileDirectoryKey:identity,retiredAliases,committedLoggingConfig,queueLoggingWrite,OrderedLogFile,defaults,uniqueLogPath,profileLogTag,filename,extractTerminalLines,createTerminalMirror,mergeTerminalLines,mergeMutableTerminalLines,linesAfterBaseline,splitMirrorText,splitMirrorWrites,consumeHardScreenBoundary,hasHardScreenBoundary,ensureMirrorCapacity,installMirrorTrimTracking,transcriptText,createFreshViewCopy};
