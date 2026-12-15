'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {NORMALIZATION,digest,collectRuntime,semanticRuntime}=require('./runtime-semantics.cjs');
const {resolveContainedFile,verifyNpmTarball}=require('./npm-tarball.cjs');
const {checkPack}=require('./check-pack.cjs');
const {assertTargetAhead}=require('./registry-policy.cjs');

const VERSION=/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/,SHA256=/^[0-9a-f]{64}$/;
const read=(root,name)=>JSON.parse(fs.readFileSync(path.join(root,name),'utf8'));

function validate(root,onlineProof=false){
 const p=read(root,'package.json'),lock=read(root,'package-lock.json'),ready=read(root,'release-readiness.json'),integrity=read(root,'runtime-integrity.json'),candidate=read(root,'verified-candidate.json');
 const prerelease=p.version.includes('-'),runtime=collectRuntime(root),runtimeNames=Object.keys(runtime).sort(),integrityNames=Object.keys(integrity.files||{}).sort(),candidateNames=Object.keys(candidate.files||{}).sort(),candidateRawNames=Object.keys(candidate.rawFiles||{}).sort();
 assert.equal(p.name,'tabby-session-manager');assert.match(p.version,VERSION);assert.equal(p.private,false);assert.equal(p.publishConfig.registry,'https://registry.npmjs.org/');assert.equal(p.publishConfig.access,'public');
 assert.equal(lock.version,p.version,'package-lock top-level version mismatch');assert.equal(lock.packages?.['']?.version,p.version,'package-lock root package version mismatch');
 assert.equal(ready.version,p.version);assert.equal(ready.channel,p.publishConfig.tag);assert.equal(ready.published,false);assert.equal(ready.independentNativeAutomation,false,'Do not overstate independent native automation');
 assert.equal(integrity.version,p.version);assert.equal(integrity.algorithm,'sha256');assert.deepEqual(runtimeNames,integrityNames,'Runtime integrity file set mismatch');assert.deepEqual(candidateNames,integrityNames,'Accepted candidate semantic file set mismatch');assert.deepEqual(candidateRawNames,candidateNames,'Accepted candidate raw file set mismatch');assert.equal(candidate.semanticNormalization,NORMALIZATION,'Unknown candidate normalization');assert(['next','beta'].includes(candidate.tag),'Accepted candidate must use next or beta');
 let acceptedCandidate=null;
 if(prerelease){
  assert(['next','beta'].includes(p.publishConfig.tag),'Prerelease versions must use next or beta, never latest');assert.equal(ready.localCandidate,p.version,'Prerelease localCandidate must match package version');assert.equal(candidate.version,p.version);assert.equal(candidate.tag,p.publishConfig.tag);assert.equal(ready.maintainerReportedNativeAcceptance,false,'Seal the accepted candidate as a stable version instead of publishing a prerelease');assert.equal(integrity.status,'local-candidate;not-published');
 }else{
  assert.equal(p.publishConfig.tag,'latest','Stable versions must publish with the latest tag');assert.match(ready.localCandidate,VERSION);assert(ready.localCandidate.includes('-'),'Stable release must retain the accepted prerelease source');assert.equal(candidate.version,ready.localCandidate,'Verified candidate must remain the accepted prerelease baseline');assert.equal(candidate.version.split('-')[0],p.version,'Stable version must match the accepted candidate core version');
  assert.equal(ready.maintainerReportedNativeAcceptance,true,'Stable release requires explicit native Tabby acceptance');assert.equal(typeof ready.acceptanceSource,'string');assert(ready.acceptanceSource.length>=20&&!/pending|awaiting/i.test(ready.acceptanceSource),'Stable acceptance source is incomplete');assert.equal(typeof ready.promotionReason,'string');assert(ready.promotionReason.length>=20,'Stable promotion reason is required');assert.equal(integrity.status,'stable-candidate;not-published');
  assert.equal(path.basename(ready.localCandidatePackage||''),p.name+'-'+candidate.version+'.tgz','Accepted candidate package filename mismatch');assert.match(ready.localCandidatePackageSha256,SHA256,'Accepted candidate package SHA-256 is required');const acceptedFile=resolveContainedFile(root,ready.localCandidatePackage,'artifacts/accepted-candidate','Accepted candidate');acceptedCandidate=verifyNpmTarball(acceptedFile,{name:p.name,version:candidate.version,tag:candidate.tag,rawFiles:candidate.rawFiles,semanticFiles:candidate.files});assert.equal(acceptedCandidate.sha256,ready.localCandidatePackageSha256,'Accepted candidate package SHA-256 mismatch');
 }
 for(const name of runtimeNames){
  assert.match(integrity.files[name],SHA256,'Invalid runtime hash: '+name);assert.match(candidate.rawFiles[name],SHA256,'Invalid accepted raw hash: '+name);assert.match(candidate.files[name],SHA256,'Invalid candidate semantic hash: '+name);assert.equal(digest(runtime[name]),integrity.files[name],'Runtime changed after verification: '+name);assert.equal(digest(semanticRuntime(name,runtime[name],p.version)),candidate.files[name],'Runtime differs from accepted local candidate: '+name);if(prerelease)assert.equal(candidate.rawFiles[name],integrity.files[name],'Candidate raw runtime mismatch: '+name);else assert(!runtime[name].includes(Buffer.from(ready.localCandidate)),'Accepted prerelease version remains in stable runtime: '+name);
 }
 if(onlineProof){
  assert.equal(prerelease,false,'Prerelease candidates cannot use the stable publication workflow');const proof=read(root,'stable-publication.json');assert.equal(proof.version,p.version);assert.equal(proof.expectedAccount,'bingbing77');assert.equal(proof.registry,p.publishConfig.registry);for(const flag of ['accountVerified','ownershipVerified','versionAvailabilityVerified','latestVersionVerified','packageChecked','isolatedInstallChecked'])assert.equal(proof[flag],true,'Run npm.cmd run prepare:release first: '+flag);assertTargetAhead(p.version,proof.latestVersionBefore);
  const bound=[['packageManifestSha256','package.json'],['packageLockSha256','package-lock.json'],['releaseReadinessSha256','release-readiness.json'],['runtimeIntegritySha256','runtime-integrity.json'],['verifiedCandidateSha256','verified-candidate.json']];for(const [field,name]of bound)assert.equal(proof[field],digest(fs.readFileSync(path.join(root,name))),name+' changed; rerun prepare:release');
  const reportFile=resolveContainedFile(root,proof.packReportPath,'artifacts/npm-release','Pack report'),tarball=resolveContainedFile(root,proof.tarballPath,'artifacts/npm-release','Release tarball');assert.equal(path.dirname(reportFile),path.dirname(tarball),'Pack report and release tarball must be from the same preparation run');assert.equal(proof.packReportSha256,digest(fs.readFileSync(reportFile)),'Pack report changed; rerun prepare:release');assert.equal(proof.tarballSha256,digest(fs.readFileSync(tarball)),'Release tarball changed; rerun prepare:release');const checked=checkPack(root,reportFile,tarball);assert.equal(proof.tarballSize,checked.tarball.size);assert.equal(proof.tarballSha1,checked.tarball.sha1);assert.equal(proof.tarballIntegrity,checked.tarball.integrity);
  const age=Date.now()-Date.parse(proof.checkedAt);assert(Number.isFinite(age)&&age>=-300000&&age<86400000,'Online preparation expired; rerun prepare:release');
 }
 return {version:p.version,runtimeFiles:runtimeNames.length,prerelease,tag:p.publishConfig.tag,candidate:candidate.version,acceptedCandidateSha256:acceptedCandidate?.sha256||null};
}
module.exports={validate};
