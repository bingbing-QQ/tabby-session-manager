'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {NORMALIZATION,VERSIONED_RUNTIME_FILES,digest,collectRuntime,semanticRuntime}=require('./runtime-semantics.cjs');
const {resolveContainedFile,verifyNpmTarball}=require('./npm-tarball.cjs');

const defaultRoot=path.resolve(__dirname,'..'),read=(root,name)=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));
function write(root,name,value){const target=path.join(root,name),temporary=target+'.tmp-'+process.pid;fs.writeFileSync(temporary,JSON.stringify(value,null,2)+'\n');fs.renameSync(temporary,target);}

function sealStable(root=defaultRoot){
 const p=read(root,'package.json'),lock=read(root,'package-lock.json'),ready=read(root,'release-readiness.json'),acceptedIntegrity=read(root,'runtime-integrity.json'),candidate=read(root,'verified-candidate.json'),runtime=collectRuntime(root);
 assert(!p.version.includes('-'),'release:seal is only for a stable version');assert.equal(p.publishConfig.tag,'latest');assert.equal(p.publishConfig.access,'public');assert.equal(lock.version,p.version);assert.equal(lock.packages?.['']?.version,p.version);
 assert.equal(ready.version,p.version);assert.equal(ready.channel,'latest');assert.equal(ready.published,false);assert.equal(ready.maintainerReportedNativeAcceptance,true);assert.equal(ready.independentNativeAutomation,false);
 assert.equal(candidate.version,ready.localCandidate,'Accepted candidate identity changed');assert.equal(candidate.version.split('-')[0],p.version,'Stable version must match the accepted candidate core version');assert(['next','beta'].includes(candidate.tag));assert.equal(candidate.semanticNormalization,NORMALIZATION);assert.equal(acceptedIntegrity.version,ready.localCandidate,'runtime-integrity must still contain the accepted local baseline before stable sealing');assert.equal(acceptedIntegrity.algorithm,'sha256');assert.equal(acceptedIntegrity.status,'local-candidate;not-published');
 const names=Object.keys(runtime).sort();assert.deepEqual(Object.keys(candidate.files).sort(),names);assert.deepEqual(Object.keys(candidate.rawFiles||{}).sort(),names);assert.deepEqual(Object.keys(acceptedIntegrity.files).sort(),names);for(const name of names)assert.equal(candidate.rawFiles[name],acceptedIntegrity.files[name],'Accepted raw manifest mismatch: '+name);
 assert.equal(path.basename(ready.localCandidatePackage||''),p.name+'-'+candidate.version+'.tgz');const acceptedFile=resolveContainedFile(root,ready.localCandidatePackage,'artifacts/accepted-candidate','Accepted candidate'),acceptedPackage=verifyNpmTarball(acceptedFile,{name:p.name,version:candidate.version,tag:candidate.tag,rawFiles:candidate.rawFiles,semanticFiles:candidate.files});assert.equal(acceptedPackage.sha256,ready.localCandidatePackageSha256,'Accepted candidate package SHA-256 mismatch');
 for(const name of names){
  const semantic=digest(semanticRuntime(name,runtime[name],p.version));assert.equal(semantic,candidate.files[name],'Stable runtime differs from accepted candidate: '+name);
  if(VERSIONED_RUNTIME_FILES.has(name))assert.notEqual(digest(runtime[name]),candidate.rawFiles[name],'Stable version label was not updated: '+name);
  else assert.equal(digest(runtime[name]),candidate.rawFiles[name],'Non-version runtime changed during stable promotion: '+name);
  assert(!runtime[name].includes(Buffer.from(ready.localCandidate)),'Accepted prerelease version remains in stable runtime: '+name);
 }
 const integrity={version:p.version,algorithm:'sha256',status:'stable-candidate;not-published',files:Object.fromEntries(names.map(name=>[name,digest(runtime[name])]))};
 const proof={version:p.version,expectedAccount:'bingbing77',registry:p.publishConfig.registry,accountVerified:false,ownershipVerified:false,versionAvailabilityVerified:false,latestVersionVerified:false,packageChecked:false,isolatedInstallChecked:false,checkedAt:null};
 const oldIntegrity=fs.readFileSync(path.join(root,'runtime-integrity.json')),oldProof=fs.readFileSync(path.join(root,'stable-publication.json'));
 try{write(root,'runtime-integrity.json',integrity);write(root,'stable-publication.json',proof);require('./release-state.cjs').validate(root);}catch(error){fs.writeFileSync(path.join(root,'runtime-integrity.json'),oldIntegrity);fs.writeFileSync(path.join(root,'stable-publication.json'),oldProof);throw error;}
 console.log('SEALED stable '+p.version+' from accepted candidate '+candidate.version+'; npm publication remains false.');
 return {version:p.version,candidate:candidate.version,files:names.length};
}

if(require.main===module){try{sealStable();}catch(error){console.error('STOP: '+error.message);process.exitCode=1;}}
module.exports={sealStable};
