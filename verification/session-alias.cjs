'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const source=['suite-features.methods','session-replacement.methods','session-ui.methods'].map(name=>fs.readFileSync(path.join(__dirname,'../src',name),'utf8')).join('\n');
const Klass=new Function("const CONFIG_KEY='sessionManager';class SessionManagerService {\n"+source+'\n}return SessionManagerService;')();
const service=Object.create(Klass.prototype);
service.appService={tabs:[]};service.destroyed=false;service.t=value=>value;
let windows=[];service.getOpenTabs=()=>windows.map(tab=>({tab,top:tab}));
const profile={id:'ssh-profile',type:'ssh'};
function show(tabs){windows=tabs;service.connectionMap=new Map([[profile.id,tabs.map(tab=>({tab,top:tab}))]]);}
(async()=>{
 const alias={profile,sshSession:{open:true}};show([alias]);
 assert.equal(service.sessionForTab(alias),alias.sshSession);
 assert.equal(service.connectionStatusForTab(alias),'connected');
 assert.equal(service.connectionLabel(profile),'● 1/1');
 assert.equal(await service.waitForOpenedTab(alias,30),'connected');
 assert.equal(await service.waitForSessionOpen(alias,30),true);

 const shell={profile,session:{open:true},sshSession:{open:false}};show([shell,alias]);
 assert.equal(service.connectionLabel(profile),'● 2/2');
 shell.session=null;shell.sshSession.open=true;
 assert.equal(service.sessionForTab(shell),null,'Destroyed shell must not fall back to reusable SSH transport');
 assert.equal(service.connectionStatusForTab(shell),'disconnected');
 assert.equal(service.connectionLabel(profile),'● 1/2');
 assert.equal(await service.waitForOpenedTab(shell,10),'pending');
 assert.equal(await service.waitForSessionOpen(shell,10),false);
 const inherited=Object.assign(Object.create({session:null}),{profile,sshSession:{open:true}});show([inherited]);
 assert.equal(service.sessionForTab(inherited),null,'Inherited session property has the same precedence');
 assert.equal(service.connectionLabel(profile),'已开 1');

 const replacing={profile,session:{open:false},sshSession:{open:true}};show([replacing]);
 const opening=service.waitForOpenedTab(replacing,1000);
 setTimeout(()=>{replacing.session={open:true};},20);
 assert.equal(await opening,'connected','Bulk wait must observe replacement session objects');
 replacing.session=null;const reconnecting=service.waitForSessionOpen(replacing,1000);
 setTimeout(()=>{replacing.session={open:true};},20);
 assert.equal(await reconnecting,true,'Reconnect wait must observe a newly assigned shell, not a captured stale session');
 show([]);assert.equal(await service.waitForOpenedTab(alias,30),'closed','Removed window must not report a stale open session');
 assert.equal(await service.waitForOpenedTab({profile:{type:'local'}},30),'opened');
 assert.equal(await service.waitForSessionOpen({profile:{type:'local'}},30),true,'Session-less native actions retain compatibility');
 assert.equal(await service.waitForSessionOpen({profile:{type:'local'},session:null},30),true,'Local tabs without a readiness signal keep their existing contract');
 assert.equal(await service.waitForSessionOpen({profile,sshSession:{}},30),true,'Opaque host session objects cannot provide a readiness check');
 service.destroyed=true;assert.equal(await service.waitForSessionOpen(alias,30),false);
 console.log('PASS SSH session/sshSession alias: shared badge, bulk/reconnect wait, shell precedence, inherited properties, replacement and closed windows');
})().catch(error=>{console.error(error);process.exitCode=1;});
