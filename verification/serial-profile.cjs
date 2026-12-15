'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../dist/index.js'),'utf8');
const methods=src.slice(src.indexOf('class SessionManagerService {'),src.indexOf('SessionManagerService.ɵfac'));
const Service=new Function('const CONFIG_KEY="sessionManager";'+methods+'\nreturn SessionManagerService;')();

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

(async()=>{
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
