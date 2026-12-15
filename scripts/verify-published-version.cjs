'use strict';
const {compareStable}=require('./registry-policy.cjs');
const transientCodes=new Set(['E404','404','E202','202','E408','408','E429','429','E500','500','E502','502','E503','503','E504','504','ETIMEDOUT','ESOCKETTIMEDOUT','ECONNRESET','ECONNREFUSED','EAI_AGAIN','ENOTFOUND']);
function lookup(result,target) {
 let data;try{data=JSON.parse(result.stdout||'');}catch{}
 const code=String(data?.error?.code||result.error?.code||'');
 if(result.status===0&&!data?.error){
  if(typeof data==='string'&&/^\d+\.\d+\.\d+$/.test(data))return {ready:true,version:data};
  const error=new Error('Unexpected registry version response for '+target);error.code='REGISTRY_RESPONSE_INVALID';throw error;
 }
 const fallbackCode=code||((result.stderr||'').match(/\b(E(?:404|202|408|429|500|502|503|504|TIMEDOUT|SOCKETTIMEDOUT|CONNRESET|CONNREFUSED|AI_AGAIN|NOTFOUND))\b/)||[])[1]||'';
 if(transientCodes.has(fallbackCode))return {ready:false,reason:target+': '+fallbackCode};
 const error=new Error('Registry lookup failed for '+target+': '+(fallbackCode||'exit '+String(result.status))+'\n'+(result.stderr||''));error.code='REGISTRY_LOOKUP_FAILED';throw error;
}
/** After a successful upload, perform queries only. This helper cannot publish or mutate tags. */
async function verifyPublishedVersion({query,name,version,timeoutMs=300000,intervalMs=5000,maxAttempts=60,now=Date.now,sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),onPending=()=>{}}) {
 if(typeof query!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<0||!Number.isFinite(intervalMs)||intervalMs<0||!Number.isInteger(maxAttempts)||maxAttempts<1)throw new Error('Invalid publication verification options');
 const started=now();let reason='Registry has not confirmed the uploaded package',attempts=0;
 const read=async target=>{let result;try{result=await query(target);}catch(error){result={status:null,error};}return lookup(result,target);};
 for(;attempts<maxAttempts;){
  attempts++;
  const exact=await read(name+'@'+version);
  if(exact.ready&&exact.version!==version){const error=new Error('Published version response mismatch: expected '+version+', received '+exact.version);error.code='REGISTRY_VERSION_MISMATCH';throw error;}
  if(exact.ready){
   const latest=await read(name+'@latest');
   if(latest.ready&&latest.version===version)return {status:'verified',attempts};
   if(latest.ready&&compareStable(latest.version,version)>0){const error=new Error('Registry latest has advanced to '+latest.version+' after upload. Do not reset the tag or republish.');error.code='REGISTRY_LATEST_ADVANCED';throw error;}
   reason=latest.ready?'latest still reports '+latest.version:latest.reason;
  }else reason=exact.reason;
  const remaining=timeoutMs-(now()-started);
  if(remaining<=0||attempts>=maxAttempts)break;
  onPending({attempt:attempts,reason});
  await sleep(Math.min(intervalMs,remaining));
 }
 return {status:'pending',attempts,reason};
}
module.exports={verifyPublishedVersion};
