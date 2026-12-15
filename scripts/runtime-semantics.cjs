'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict');

const NORMALIZATION='release-version-labels-v1';
const VERSIONED_RUNTIME_FILES=new Set(['dist/index.js','dist/logging-core.js']);
const digest=data=>crypto.createHash('sha256').update(data).digest('hex');

function collectRuntime(root){
 const files={};
 for(const name of fs.readdirSync(path.join(root,'dist')).sort()){
  const full=path.join(root,'dist',name);
  if(fs.statSync(full).isFile())files['dist/'+name]=fs.readFileSync(full);
 }
 return files;
}

function occurrences(text,needle){return text.split(needle).length-1;}

function semanticRuntime(name,data,version){
 assert(Buffer.isBuffer(data),'Runtime data must be a Buffer: '+name);
 assert.match(version,/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/,'Invalid runtime version');
 if(name==='dist/index.js'){
  const text=data.toString('utf8'),newline=text.indexOf('\n');
  assert(newline>=0,'dist/index.js must contain a version banner line');
  const expected='/* Tabby Session Suite '+version+': replacement implementation; see src and docs/REIMPLEMENTATION.md. */';
  assert.equal(text.slice(0,newline),expected,'dist/index.js version banner mismatch');
  return Buffer.from(text.slice(newline+1),'utf8');
 }
 if(name==='dist/logging-core.js'){
  const text=data.toString('utf8'),label="'Plugin     : Session Suite "+version+"'";
  assert.equal(occurrences(text,label),1,'dist/logging-core.js must contain exactly one current-version log header');
  return Buffer.from(text.replace(label,"'Plugin     : Session Suite <release-version>'"),'utf8');
 }
 return data;
}

function rawHashes(root){
 return Object.fromEntries(Object.entries(collectRuntime(root)).map(([name,data])=>[name,digest(data)]));
}

function semanticHashes(root,version){
 return Object.fromEntries(Object.entries(collectRuntime(root)).map(([name,data])=>[name,digest(semanticRuntime(name,data,version))]));
}

module.exports={NORMALIZATION,VERSIONED_RUNTIME_FILES,digest,collectRuntime,semanticRuntime,rawHashes,semanticHashes};
