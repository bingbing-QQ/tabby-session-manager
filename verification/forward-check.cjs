const assert=require('assert/strict'),net=require('net'),C=require('../dist/forward-check');
const snapshot=()=>({ranges4:[{start:61999,end:62098}],ranges6:[{start:63000,end:63010}],listeners:[],warnings:[]});const rule=(port,extra={})=>({type:'Local',host:'127.0.0.1',port,targetAddress:'db.internal',targetPort:3306,...extra});const target=(rules,extra={})=>({id:'one',label:'one',profileId:'p',kind:'saved',rules,...extra});
const listen=(server,port=0)=>new Promise((resolve,reject)=>{server.once('error',reject);server.listen(port,'127.0.0.1',()=>resolve(server.address().port))});const close=s=>new Promise(resolve=>s.close(resolve));
(async()=>{
 assert.deepEqual(C.parseExclusions('Start End\n----- ----\n  61999 62098\n 50000 50059 *'),[{start:61999,end:62098},{start:50000,end:50059}]);assert.throws(()=>C.parseExclusions('Access denied'));assert.deepEqual(C.parseExclusions('----- --------'),[]);
 let calls=[];const available=async(h,p)=>{calls.push([h,p]);return {binding:'AVAILABLE'}};
 let report=await C.checkRules([target([rule(62002),rule(63002,{host:'::1'}),rule(62002,{type:'Remote'}),rule(12345,{host:'example.org'}),rule(0)])],{snapshot:snapshot(),probe:available});assert.deepEqual(report.results.map(r=>r.binding),['EXCLUDED','EXCLUDED','REMOTE_ONLY','UNKNOWN','INVALID']);assert.equal(calls.length,0);
 const snap=snapshot();snap.listeners=[{address:'0.0.0.0',port:18080,pid:42,process:'node'}];report=await C.checkRules([target([rule(18080)],{kind:'window',sshSession:{open:true,forwardedPorts:[]}})],{snapshot:snap,probe:available});assert.equal(report.results[0].runtime,'CONFLICT');assert.equal(report.results[0].owners[0].pid,42);assert.equal(calls.length,0);
 const server=net.createServer(s=>s.destroy());const port=await listen(server);try{
 const ssh={open:true,forwardedPorts:[{...rule(port),listener:server}]};report=await C.checkRules([target([rule(port)],{kind:'window',sshSession:ssh})],{snapshot:snapshot(),probe:()=>{throw Error('must not bind own listener')}});assert.equal(report.results[0].binding,'CURRENT_CONNECTION');assert.equal(report.results[0].runtime,'LISTENING');assert.equal(server.listening,true);
 assert.equal((await C.probe('127.0.0.1',port)).binding,'OCCUPIED');assert.equal(server.listening,true);
 if(['darwin','linux'].includes(process.platform)){
  const local=await C.checkRules([target([rule(port)])]);
  const row=local.results[0];
  assert.equal(row.binding,'OCCUPIED');
  if(row.owners?.length)assert(row.owners.some(owner=>owner.pid===process.pid));
  else assert.deepEqual(local.warnings,['OWNER_UNAVAILABLE']);
  assert.equal(server.listening,true);
 }
 }finally{await close(server)}
 assert.equal((await C.probe('127.0.0.1',port)).binding,'AVAILABLE');const again=net.createServer();await listen(again,port);await close(again);
 let current=true;report=await C.checkRules([target([rule(port)],{kind:'window',sshSession:{open:true,forwardedPorts:[]},isCurrent:()=>current})],{snapshot:{ranges4:[],ranges6:[],listeners:[],warnings:[]},probe:async()=>{current=false;return {binding:'AVAILABLE'}}});assert.equal(report.results[0].binding,'STALE');assert.equal(report.results[0].runtime,'DISCONNECTED');
 report=await C.checkRules([target([rule(port)],{kind:'window',sshSession:{open:false}})],{snapshot:{ranges4:[],ranges6:[],listeners:[],warnings:[]},probe:available});assert.equal(report.results[0].runtime,'DISCONNECTED');
 calls=[];report=await C.checkRules([target([rule(port)]),target([rule(port)],{id:'two'})],{snapshot:{ranges4:[],ranges6:[],listeners:[],warnings:[]},probe:available});assert.equal(calls.length,1);assert(report.results.every(r=>r.details.includes('MULTIPLE_SELECTED_BINDINGS')));
 report=await C.checkRules([target([rule(port)])],{platform:'win32',snapshot:{ranges4:[],ranges6:[],listeners:[],warnings:[]},probe:async()=>({binding:'DENIED',code:'EACCES'})});assert.equal(report.results[0].binding,'DENIED');assert(report.results[0].details.includes('DENIAL_NOT_CONFIRMED_EXCLUSION'));
 report=await C.checkRules([target([rule(port)])],{snapshot:{ranges4:[],ranges6:[],listeners:[],warnings:[]},probe:()=>{throw Error('cancelled probes must not run')},cancelled:()=>true});assert.equal(report.results.length,0);
 assert.deepEqual(C.parseNetstat('Proto Local Foreign State PID\n TCP 127.0.0.1:12345 0.0.0.0:0 LISTENING 42\n TCP [::]:8080 [::]:0 LISTENING 43'),[{address:'127.0.0.1',port:12345,pid:42,process:''},{address:'::',port:8080,pid:43,process:''}]);
 report=await C.checkRules([target([rule(port)],{kind:'window',sshSession:{open:true,forwardedPorts:[rule(port)]}})],{snapshot:{ranges4:[],ranges6:[],listeners:[],warnings:[]},probe:()=>{throw Error('unconfirmed registered listener must not be probed')}});assert.equal(report.results[0].binding,'UNKNOWN');
 const commands=[];const system=await C.systemSnapshot({platform:'win32',run:async(file,args)=>{commands.push({file,args});if(file.endsWith('netsh.exe'))return 'Start End\n----- -----\n 61999 62098';return '[{"address":"127.0.0.1","port":18080,"pid":42,"process":"node"}]';}});assert.equal(commands.length,3);assert.equal(system.ranges4Known,true);assert.equal(system.listeners[0].pid,42);assert(commands.every(c=>!c.args.some(x=>/delete|excludedportrange.*add/i.test(x))));
 const failed=await C.systemSnapshot({platform:'win32',run:async()=>{throw Error('permission')}});assert.equal(failed.warnings.length,3);assert.equal(failed.ranges4Known,false);
 const fixtures={
  darwin:'p42\ncExample App\nf4\ntIPv4\nn*:18080\np43\ncservice\nf5\ntIPv6\nn[::1]:18081\np44\ncother\nf6\ntIPv4\nn127.0.0.2:18080',
  linux:'LISTEN 0 128 0.0.0.0:18080 0.0.0.0:* users:(("Example App",pid=42,fd=4))\ntcp LISTEN 0 32 [::1]:18081 [::]:* users:(("service",pid=43,fd=5))\nLISTEN 0 5 127.0.0.2:18080 *:* users:(("other",pid=44,fd=6))'
 };
 const occupied=async()=>({binding:'OCCUPIED',code:'EADDRINUSE'});
 for(const platform of ['darwin','linux']){
  const commands=[],probes=[];
  const run=async(file,args)=>{commands.push({file,args});return fixtures[platform];};
  const probe=async(host,port)=>{
   probes.push([host,port]);
   if(port===18082)return {binding:'AVAILABLE'};
   if(port===18083)return {binding:'DENIED',code:'EPERM'};
   return occupied();
  };
  const rules=[rule(18080),rule(18081,{host:'::1',type:'Dynamic'}),rule(18082),rule(18083),
   rule(18084,{type:'Remote'}),rule(18085,{host:'example.org'}),rule('1234; echo unexpected'),rule(18080)];
  const result=await C.checkRules([target(rules)],{platform,probe,run});
  assert.deepEqual(result.warnings,[]);
  assert.deepEqual(result.results.map(row=>row.binding),['OCCUPIED','OCCUPIED','AVAILABLE','DENIED','REMOTE_ONLY','UNKNOWN','INVALID','OCCUPIED']);
  assert.deepEqual(probes,[['127.0.0.1',18080],['::1',18081],['127.0.0.1',18082],['127.0.0.1',18083]]);
  assert.equal(commands.length,1);
  if(platform==='darwin')assert.deepEqual(commands[0],{file:'/usr/sbin/lsof',args:['-nP','-a','-iTCP:18080,18081','-sTCP:LISTEN','-Fpcftn']});
  else assert.deepEqual(commands[0],{file:'/usr/bin/ss',args:['-H','-n','-l','-t','-p','( sport = :18080 or sport = :18081 )']});
  assert.deepEqual(result.results[0].owners,[{address:'0.0.0.0',port:18080,pid:42,process:'Example App'}]);
  assert.deepEqual(result.results[1].owners,[{address:'::1',port:18081,pid:43,process:'service'}]);
  assert.deepEqual(result.results[3].details,['LOCAL_BIND_DENIED']);
  assert.deepEqual(result.results[7].owners,result.results[0].owners);
  commands.length=0;
  await C.checkRules([target([rule(18080,{type:'Remote'}),rule(18082),rule(18083)])],{platform,probe,run});
  assert.equal(commands.length,0);
  for(const unprivileged of [
   async()=>{throw Object.assign(Error('tool not installed'),{code:'ENOENT'});},
   async()=>{throw Object.assign(Error('permission denied'),{code:'EACCES'});},
   async()=>'LISTEN 0 32 127.0.0.1:18080 0.0.0.0:*',
   async()=>'p0\ncunknown\nf1\ntIPv4\nn*:18080'
  ]){
   const noDetails=await C.checkRules([target([rule(18080)])],{platform,probe:occupied,run:unprivileged});
   assert.equal(noDetails.results[0].binding,'OCCUPIED');
   assert.equal(noDetails.results[0].owners,undefined);
   assert.deepEqual(noDetails.results[0].details,['OWNER_UNAVAILABLE']);
   assert.deepEqual(noDetails.warnings,['OWNER_UNAVAILABLE']);
  }
  let unchanged=true;
  const stale=await C.checkRules([target([rule(18080)],{isCurrent:()=>unchanged})],{
   platform,probe:occupied,run:async()=>{unchanged=false;return fixtures[platform];}
  });
  assert.equal(stale.results[0].binding,'STALE');
  assert.equal(stale.results[0].runtime,'CONFIGURED');
  assert.equal(stale.results[0].owners,undefined);
  const stopped=await C.checkRules([target([rule(18080)])],{platform,probe:occupied,run,cancelled:()=>true});
  assert.equal(stopped.cancelled,true);
  assert.equal(commands.length,0);
 }
 console.log('PASS scoped macOS/Linux owner lookups, IPv4 and IPv6, cancellation, stale targets, unavailable commands and partial visibility');
 console.log('PASS exclusion parsing/families, ownership, occupied sockets, actual temporary bind release, stale/cancelled targets, shared probes, denial distinct from exclusion, read-only system commands and partial failures');
})().catch(e=>{console.error(e);process.exitCode=1});
