'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const {verifyPublishedVersion}=require('../scripts/verify-published-version.cjs');
const success=version=>({status:0,stdout:JSON.stringify(version),stderr:''});
const failure=code=>({status:1,stdout:JSON.stringify({error:{code}}),stderr:''});
async function verify(responses,options={}){
 let time=0;const calls=[],waits=[],pending=[];
 const result=await verifyPublishedVersion({name:'fixture',version:'4.1.5',now:()=>time,sleep:async ms=>{waits.push(ms);time+=ms;},maxAttempts:6,intervalMs:10,timeoutMs:50,query:async target=>{calls.push(target);assert(responses.length,'Unexpected query '+target);return responses.shift();},onPending:value=>pending.push(value),...options});
 return {result,calls,waits,pending};
}
async function pipeline(responses,preflightError=false){
 const calls=[],out=[],err=[],runtime={argv:['node','publish.cjs','--confirm','4.1.5'],exitCode:0};let validates=0,published=false;
 const script=fs.readFileSync(path.join(__dirname,'../scripts/publish-verified-release.cjs'),'utf8');
 const fakeNpm=args=>{
  calls.push(args);
  if(args[0]==='whoami')return {status:0,stdout:'bingbing77\n'};
  if(args[0]==='publish'){assert(!published,'Publish must be called at most once');published=true;return {status:0};}
  assert.equal(args[0],'view','Only account, lookup and one publish command are allowed');
  if(!published)return args[1]==='fixture@latest'?success('4.1.4'):failure(preflightError?'E403':'E404');
  assert(args.includes('--fetch-retries=0'));assert(args.includes('--fetch-timeout=15000'));
  assert(responses.length);return responses.shift();
 };
 const context={__dirname:path.join(__dirname,'../scripts'),process:runtime,console:{log:x=>out.push(x),error:x=>err.push(x)},require:name=>{
  if(name==='fs')return {readFileSync:file=>JSON.stringify(file.endsWith('package.json')?{name:'fixture',version:'4.1.5'}:{tarballPath:'artifacts/npm-release/fixture.tgz'})};
  if(name==='path'||name==='assert/strict')return require(name);
  if(name==='./npm-runner.cjs')return fakeNpm;
  if(name==='./release-state.cjs')return {validate:()=>{validates++;}};
  if(name==='./npm-tarball.cjs')return {resolveContainedFile:()=>path.join(__dirname,'../artifacts/npm-release/fixture.tgz')};
  if(name==='./registry-policy.cjs')return require('../scripts/registry-policy.cjs');
  if(name==='./verify-published-version.cjs')return {verifyPublishedVersion:options=>verifyPublishedVersion({...options,sleep:async()=>{},intervalMs:0,maxAttempts:3})};
  throw Error('Unexpected dependency '+name);
 }};
 await vm.runInNewContext(script,context);return {calls,out,err,runtime,validates};
}
(async()=>{
 const eventual=await verify([failure('E404'),failure('E202'),success('4.1.5'),success('4.1.4'),success('4.1.5'),success('4.1.5')]);
 assert.equal(eventual.result.status,'verified');assert.equal(eventual.result.attempts,4);assert.equal(eventual.pending.length,3);
 assert.deepEqual(eventual.calls,['fixture@4.1.5','fixture@4.1.5','fixture@4.1.5','fixture@latest','fixture@4.1.5','fixture@latest']);
 const timed=await verify(Array.from({length:6},()=>failure('E404')));assert.equal(timed.result.status,'pending');assert.equal(timed.result.attempts,6);assert.equal(timed.waits.reduce((a,b)=>a+b,0),50);
 const limited=await verify([failure('E404'),failure('E404')],{maxAttempts:2});assert.equal(limited.result.status,'pending');assert.equal(limited.result.attempts,2);
 const transient=await verify([{status:null,stdout:'',stderr:'',error:{code:'ETIMEDOUT'}},failure('E503'),success('4.1.5'),success('4.1.5')]);assert.equal(transient.result.status,'verified');
 let thrownCalls=0;const thrown=await verifyPublishedVersion({name:'fixture',version:'4.1.5',maxAttempts:3,intervalMs:0,sleep:async()=>{},query:async()=>{if(thrownCalls++===0){const error=new Error('query process timed out');error.code='ETIMEDOUT';throw error;}return success('4.1.5');}});assert.equal(thrown.status,'verified');assert.equal(thrownCalls,3);
 await assert.rejects(()=>verify([failure('E403')]),error=>error.code==='REGISTRY_LOOKUP_FAILED');
 await assert.rejects(()=>verify([{status:0,stdout:'not-json'}]),error=>error.code==='REGISTRY_RESPONSE_INVALID');
 await assert.rejects(()=>verify([success('4.1.3')]),error=>error.code==='REGISTRY_VERSION_MISMATCH');
 await assert.rejects(()=>verify([success('4.1.5'),success('4.1.6')]),error=>error.code==='REGISTRY_LATEST_ADVANCED');

 const done=await pipeline([failure('E404'),success('4.1.5'),success('4.1.4'),success('4.1.5'),success('4.1.5')]);
 assert.equal(done.runtime.exitCode,0);assert.equal(done.validates,2);assert.equal(done.calls.filter(args=>args[0]==='publish').length,1);assert(done.out.some(text=>text.startsWith('PUBLISHED AND VERIFIED')));
 const pending=await pipeline([failure('E404'),failure('E404'),failure('E404')]);assert.equal(pending.runtime.exitCode,2);assert(pending.err.some(text=>text.includes('REGISTRY VERIFICATION PENDING')));assert.equal(pending.calls.filter(args=>args[0]==='publish').length,1);
 const rejected=await pipeline([failure('E401')]);assert.equal(rejected.runtime.exitCode,1);assert(rejected.err.some(text=>text.includes('PUBLISH ACCEPTED; VERIFICATION ERROR')));assert.equal(rejected.calls.filter(args=>args[0]==='publish').length,1);
 const blocked=await pipeline([],true);assert.equal(blocked.runtime.exitCode,1);assert.equal(blocked.calls.filter(args=>args[0]==='publish').length,0,'Preflight failure must still block publishing');
 console.log('PASS publication visibility: bounded read-only 404/202/transient retries, delayed latest, permanent errors, accepted-pending state and exactly one upload');
})().catch(error=>{console.error(error);process.exitCode=1;});
