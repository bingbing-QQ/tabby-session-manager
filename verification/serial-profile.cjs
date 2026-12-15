'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../dist/index.js'),'utf8');
const methods=src.slice(src.indexOf('class SessionManagerService {'),src.indexOf('SessionManagerService.ɵfac'));
const Service=new Function('const CONFIG_KEY="sessionManager",tabbySettings={EditProfileModalComponent:class {}};'+methods+'\nreturn SessionManagerService;')();

function fixture(profiles=[]){
 const service=Object.create(Service.prototype);
 service.profiles=profiles;service.groups=[];
 service.config={store:{profiles,groups:[],sessionManager:{}},save:async()=>{}};
 service.refreshAndRender=async()=>{service.profiles=service.liveProfiles();service.groups=service.liveGroups();};
 service.notify=()=>{};service.confirm=async()=>true;
 service.profilesService={openNewTabForProfile:()=>assert.fail('Editing or importing must not open a connection')};
 return service;
}
function fallbackEditor(service,profile){
 const fields={};
 let save;
 const input=(_,value='')=>({value:String(value),parentElement:{style:{}},addEventListener:(event,fn)=>{fields[event]=fn;}});
 service.input=service.select=input;
 service.addField=(_,label,field)=>(fields[label]=field);
 service._dialog=()=>({body:{append(){}},footer:{prepend(fn){save=fn;}},overlay:{remove(){}}});
 service.createProfileGroupPicker=()=>({input:input('text',''),initialText:'',options:[]});
 service.createButton=(_,title,fn)=>fn;
 service.showProfileDialog(profile);
 return {fields,save};
}

function captureOpens(service){
 const opened=[],prompts=[];
 service.render=service.refreshConnections=service.rememberOpened=()=>{};
 service.runInZone=fn=>fn();
 service.confirm=async(_,message)=>{prompts.push(message);return true;};
 service.profilesService.openNewTabForProfile=async profile=>{opened.push(profile);return {};};
 return {opened,prompts};
}

async function nativeSerial(){
 const legacy={id:'old',name:'Console',type:'serial',options:{device:'COM7',baudrate:9600}};
 const before=structuredClone(legacy),service=fixture([legacy]),{opened,prompts}=captureOpens(service);
 service.featureState().confirmProfileIds=[legacy.id];
 service.profilesService.getConfigProxyForProfile=profile=>({options:{port:'COM1',...profile.options}});
 await service.openProfile(legacy);
 assert.match(prompts[0],/COM7/);
 assert.deepEqual(opened[0].options,{port:'COM7',baudrate:9600});
 assert.deepEqual(legacy,before,'opening a profile must not migrate persisted options');
 assert.equal(service.profileForTabby({...legacy,options:{port:'/dev/ttyUSB0',device:'COM7'}}).options.port,'/dev/ttyUSB0');
 assert.equal(service.profileForTabby({...legacy,options:{port:'22',device:'COM7'}}).options.port,'COM7');
 delete service.profilesService.openNewTabForProfile;
 service.profilesService.launchProfile=async profile=>opened.push(profile);
 await service.openProfile(legacy);
 assert.equal(opened[1].options.port,'COM7');
 service.profilesService.providerForProfile=profile=>({id:profile.type});
 let modal;
 service.ngbModal={open:()=>modal={componentInstance:{},result:Promise.resolve(null)}};
 await service.editProfile(legacy);
 assert.deepEqual(modal.componentInstance.partialProfile.options,{port:'COM7',baudrate:9600});
 assert.deepEqual(legacy,before,'cancel keeps the legacy profile intact');
 const candidate=modal.componentInstance.partialProfile;
 candidate.options.port='/dev/cu.usbserial-01';
 service.ngbModal.open=()=>({componentInstance:{},result:Promise.resolve(candidate)});
 await service.editProfile(legacy);
 assert.deepEqual(legacy.options,{port:'/dev/cu.usbserial-01',baudrate:9600});
 assert.equal(prompts.length,2,'migration should not trigger a false concurrent-edit warning');
}

async function bulkConfirmation(){
 const profiles=['a','b'].map(id=>({id,name:id,type:'serial',options:{port:'COM'+(id==='a'?1:2)}}));
 const service=fixture(profiles),{opened,prompts}=captureOpens(service);
 service.featureState().confirmProfileIds=['a'];
 service.waitForOpenedTab=async()=>{service.featureState().confirmProfileIds=['a','b'];return 'connected';};
 const job=service.runBulkConnect(['a','b'],1,{stopped:false});
 await assert.rejects(service.runBulkConnect(['a'],1,{}),/已有批量连接/);
 const rows=await job;
 assert.deepEqual(rows.map(row=>row.status),['connected','failed']);
 assert.match(rows[1].message,/重新确认/);
 assert.equal(prompts.length,1);assert.match(prompts[0],/COM1/);assert.doesNotMatch(prompts[0],/COM2/);
 assert.deepEqual(opened.map(profile=>profile.id),['a']);
 await service.runBulkConnect(['b'],1,{});
 assert.match(prompts[1],/COM2/);
 assert.deepEqual(opened.map(profile=>profile.id),['a','b']);
 service.confirm=async()=>false;
 await service.runBulkConnect(['b'],1,{});
 assert.equal(service.bulkConnectInProgress,false);
 assert.equal(opened.length,2);
}

async function bulkRollback(){
 const profiles=['a','b'].map(id=>({id,name:id,type:'ssh',options:{host:id+'.example.test',user:'old',port:22}}));
 const [a,b]=profiles,service=fixture(profiles),originalOptions=a.options;
 service.profilesService.writeProfile=async next=>{
  if(next.id==='a'){Object.assign(a,next);return;}
  b.options.user=next.options.user;
  a.description='concurrent';b.options.port=2200;
  throw Error('partial write');
 };
 let persisted;
 service.config.save=async()=>{persisted=structuredClone(profiles);};
 const job=service.applyBulkEdits(['a','b'],{user:'new',port:'2222'});
 await assert.rejects(service.applyBulkEdits(['b'],{user:'later'}),/已有批量修改/);
 await assert.rejects(job,/partial write/);
 assert.equal(service.profileById('a'),a);assert.equal(a.options,originalOptions);
 assert.equal(a.description,'concurrent');assert.equal(b.options.port,2200);
 assert.deepEqual(persisted.map(p=>p.options.user),['old','old']);
 assert.equal(service.profileWriteQueues.size,0);
 delete service.profilesService.writeProfile;
 let rejectFirst,saves=0;
 service.config.save=()=>++saves===1?new Promise((_,reject)=>{rejectFirst=reject;}):Promise.resolve();
 const failed=service.applyBulkEdits(['a'],{user:'new'});
 await new Promise(resolve=>setImmediate(resolve));
 const later=service.writeProfile(structuredClone(a));
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(saves,1);
 rejectFirst(Error('disk'));
 await assert.rejects(failed,/disk/);await later;
 assert.equal(a.options.user,'new','the later equal-value edit survives a failed bulk save');
 assert.equal(service.profileWriteQueues.size,0);
 const serial={id:'s',type:'serial',name:'Console',group:'g',options:{port:'COM7'}};
 const moved=fixture([serial]);moved.config.store.groups=[{id:'g',name:'Original'}];
 let attempts=0;
 moved.config.save=async()=>{if(++attempts===1)throw Error('move failed');};
 await assert.rejects(moved.applyBulkEdits(['s'],{group:''}),/move failed/);
 assert.equal(serial.group,'g','failed move to root restores the previous group');
 assert.equal(serial.options.port,'COM7');
}

(async()=>{
 await nativeSerial();await bulkConfirmation();await bulkRollback();
 console.log('PASS native serial open/edit, production confirmation changes and partial batch rollback');
 const devices=['COM3','/dev/cu.usbserial-01','/dev/ttyUSB0','/dev/serial/by-id/Adapter_A','/dev/serial/by-id/adapter_A'];
 const directories=['C:\\Projects\\Example','/Users/Example/日志 目录','/home/Me/Dev','/home/Me/dev'];
 const profiles=[
  ...devices.map((port,index)=>({id:'s'+index,type:'serial',name:'Serial',options:{port,baudrate:115200,databits:8,password:'private'}})),
  ...directories.map((cwd,index)=>({id:'l'+index,type:'local',name:'Local',options:{cwd,command:'private',env:{TOKEN:'private'}}}))
 ];
 const source=fixture(profiles),backup=source.createBackupDocument(),restored=fixture();
 assert(!JSON.stringify(backup).includes('private'));
 const plan=restored.buildBackupImportPlan(backup);
 assert.equal(plan.conflicts.length,0);
 assert.equal((await restored.applyImportPlan(plan)).imported,profiles.length);
 assert.deepEqual(restored.profiles.filter(p=>p.type==='serial').map(p=>p.options.port),devices);
 assert.deepEqual(restored.profiles.filter(p=>p.type==='local').map(p=>p.options.cwd),directories);
 assert.equal(restored.buildBackupImportPlan(backup).conflicts.length,profiles.length);
 assert.equal((await restored.applyImportPlan(plan)).imported,0);
 for(const profile of restored.profiles){
  const expected=profile.options.port||profile.options.cwd;
  assert.equal(restored.connectionAddress(profile),expected);
  assert.equal(restored.connectionSummary(profile),profile.name+' · '+expected+' · '+profile.type.toUpperCase());
  restored.searchQuery=expected;assert(restored.profileMatches(profile));
  const {fields,save}=fallbackEditor(restored,profile);
  const field=fields[profile.type==='serial'?'串口设备':'工作目录'];
  assert.equal(field.value,expected);assert.equal(field.parentElement.style.display,'');
  assert.equal(fields['端口'].parentElement.style.display,'none');assert(fields['密码'].disabled);
  const original=structuredClone(profile.options);
  await save();assert.deepEqual(profile.options,original);
 }
 const legacy={id:'legacy',name:'Old',type:'serial',options:{device:'COM7',baudrate:9600}};
 const svc=fixture([legacy]);
 assert.deepEqual(svc.createBackupDocument().profiles[0].options,{port:'COM7',baudrate:9600});
 const {fields,save}=fallbackEditor(svc,legacy);
 assert.equal(fields['串口设备'].value,'COM7');
 fields['串口设备'].value='';await assert.rejects(save,/COM3/);
 assert.equal(legacy.options.device,'COM7');
 fields['串口设备'].value='/dev/ttyUSB1';await save();
 assert.deepEqual(legacy.options,{port:'/dev/ttyUSB1',baudrate:9600});
 const local=restored.profiles.find(p=>p.type==='local');
 const before=restored.getConfigSignature(),edit=fallbackEditor(restored,local);
 edit.fields['工作目录'].value='/Volumes/Test Data';await edit.save();
 assert.equal(local.options.cwd,'/Volumes/Test Data');assert.notEqual(before,restored.getConfigSignature());
 const csv=fixture();
 const rows=csv.parseCsvRecords('名称,协议,端口,串口设备,工作目录\nDevice,serial,COM3,,\nDevice,serial,com3,,\nDevice,serial,,/dev/cu.Example,\nLocal,local,,,/Users/Me/Work\nMissing,serial,22,,\nSSH,ssh,/dev/tty0,,');
 const imported=csv.buildImportPlan(rows,'CSV');
 assert.equal(imported.invalid.length,2);assert.equal(imported.conflicts.length,1);
 await csv.applyImportPlan(imported);
 assert.deepEqual(csv.profiles.map(p=>p.options),[{port:'COM3'},{port:'/dev/cu.Example'},{cwd:'/Users/Me/Work'}]);
 await csv.applyBulkEdits(csv.profiles.map(p=>p.id),{group:'',user:'test',port:'2222'});
 assert.deepEqual(csv.profiles.map(p=>p.options),[{port:'COM3'},{port:'/dev/cu.Example'},{cwd:'/Users/Me/Work'}]);
 console.log('PASS serial devices and local paths: display, search, fallback editing, CSV, case-aware deduplication, safe backup and bulk-edit isolation');
})().catch(error=>{console.error(error);process.exitCode=1;});
