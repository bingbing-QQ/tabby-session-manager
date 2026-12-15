'use strict';const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');const root=path.resolve(__dirname,'..');let failed=0;
// Tests must never enumerate or clean the real user's temporary log views.
const artifactDirectory=path.join(root,'artifacts');fs.mkdirSync(artifactDirectory,{recursive:true});
const temporaryDirectory=fs.mkdtempSync(path.join(artifactDirectory,'verify-temp-'));
const env={...process.env,TEMP:temporaryDirectory,TMP:temporaryDirectory,TMPDIR:temporaryDirectory,
 HOME:temporaryDirectory,USERPROFILE:temporaryDirectory,APPDATA:path.join(temporaryDirectory,'AppData'),
 XDG_CONFIG_HOME:path.join(temporaryDirectory,'.config'),TABBY_CONFIG_DIRECTORY:path.join(temporaryDirectory,'tabby')};
const audit=spawnSync(process.execPath,[path.join(root,'scripts/audit-release.cjs')],{cwd:root,stdio:'inherit',env});if(audit.status!==0)process.exit(audit.status||1);
for(const file of fs.readdirSync(path.join(root,'dist')).filter(n=>n.endsWith('.js'))){const r=spawnSync(process.execPath,['--check',path.join(root,'dist',file)],{encoding:'utf8',env});if(r.status!==0){failed++;console.error(r.stderr);}}
for(const file of fs.readdirSync(path.join(root,'verification')).filter(n=>n.endsWith('.cjs')).sort()){const r=spawnSync(process.execPath,[path.join(root,'verification',file)],{cwd:root,encoding:'utf8',timeout:60000,env,windowsHide:true});console.log(file+': '+(r.status===0?'PASS':'FAIL'));if(r.status!==0){failed++;console.error(r.stdout,r.stderr,r.error||'');}}
if(failed)process.exitCode=1;
