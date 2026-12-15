'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto'),assert=require('assert/strict');
const {digest,semanticRuntime}=require('./runtime-semantics.cjs');

const readText=(buffer,start,length)=>buffer.subarray(start,start+length).toString('utf8').replace(/\0.*$/s,'').trim();
const readOctal=(buffer,start,length)=>{const text=readText(buffer,start,length).replace(/\0/g,'').trim();return text?Number.parseInt(text,8):0;};
function pax(data){const values={};for(let offset=0;offset<data.length;){const space=data.indexOf(0x20,offset);assert(space>offset,'Invalid PAX record');const length=Number(data.subarray(offset,space).toString('ascii'));assert(Number.isInteger(length)&&length>0&&offset+length<=data.length,'Invalid PAX record length');const record=data.subarray(space+1,offset+length).toString('utf8').replace(/\n$/,'');const equals=record.indexOf('=');if(equals>0)values[record.slice(0,equals)]=record.slice(equals+1);offset+=length;}return values;}
function parseTarGz(file){
 const archive=zlib.gunzipSync(fs.readFileSync(file)),entries=new Map();let offset=0,nextPax={},globalPax={},longName='';
 while(offset+512<=archive.length){const header=archive.subarray(offset,offset+512);if(header.every(byte=>byte===0))break;const stored=readOctal(header,148,8),copy=Buffer.from(header);copy.fill(0x20,148,156);let sum=0;for(const byte of copy)sum+=byte;assert.equal(sum,stored,'Invalid tar header checksum');let name=readText(header,0,100),prefix=readText(header,345,155);if(prefix)name=prefix+'/'+name;let size=readOctal(header,124,12),type=String.fromCharCode(header[156]||0),dataStart=offset+512,data=archive.subarray(dataStart,dataStart+size);assert.equal(data.length,size,'Truncated tar entry: '+name);offset=dataStart+Math.ceil(size/512)*512;
  if(type==='g'){globalPax={...globalPax,...pax(data)};continue;}if(type==='x'){nextPax=pax(data);continue;}if(type==='L'){longName=data.toString('utf8').replace(/[\0\n]+$/g,'');continue;}
  const metadata={...globalPax,...nextPax};nextPax={};name=metadata.path||longName||name;longName='';if(metadata.size!==undefined){size=Number(metadata.size);data=archive.subarray(dataStart,dataStart+size);assert.equal(data.length,size,'Truncated PAX tar entry: '+name);}if(type==='0'||type==='\0'||type===''){assert(!entries.has(name),'Duplicate tar entry: '+name);entries.set(name,Buffer.from(data));}
 }
 return entries;
}
function hashes(file){const data=fs.readFileSync(file);return {size:data.length,sha1:crypto.createHash('sha1').update(data).digest('hex'),sha256:digest(data),integrity:'sha512-'+crypto.createHash('sha512').update(data).digest('base64')};}
function resolveContainedFile(root,relative,prefix,label){
 assert.equal(typeof relative,'string',label+' path is missing');assert(relative.length>0&&!path.isAbsolute(relative),label+' path must be relative');
 const full=path.resolve(root,relative),base=path.resolve(root,prefix),lexical=path.relative(base,full);assert(lexical&&lexical!=='..'&&!lexical.startsWith('..'+path.sep)&&!path.isAbsolute(lexical),label+' path escapes '+prefix);
 assert(fs.existsSync(full),label+' file is missing');const baseReal=fs.realpathSync(base),fileReal=fs.realpathSync(full),realRelative=path.relative(baseReal,fileReal);assert(realRelative&&realRelative!=='..'&&!realRelative.startsWith('..'+path.sep)&&!path.isAbsolute(realRelative),label+' resolves outside '+prefix);assert(fs.statSync(fileReal).isFile(),label+' must be a file');return fileReal;
}
function verifyNpmTarball(file,expected){
 const entries=parseTarGz(file);for(const name of entries.keys()){assert(name.startsWith('package/'),'Unexpected tar root: '+name);const relative=name.slice('package/'.length),segments=relative.split('/');assert(relative&&!relative.includes('\\')&&!path.posix.isAbsolute(relative)&&!/^[A-Za-z]:/.test(relative)&&!segments.includes('')&&!segments.includes('.')&&!segments.includes('..'),'Unsafe tar path: '+name);}const manifestData=entries.get('package/package.json');assert(manifestData,'Tarball is missing package/package.json');const manifest=JSON.parse(manifestData.toString('utf8'));assert.equal(manifest.name,expected.name);assert.equal(manifest.version,expected.version);if(expected.tag)assert.equal(manifest.publishConfig?.tag,expected.tag);
 const runtimeEntries=Object.fromEntries([...entries].filter(([name])=>name.startsWith('package/dist/')).map(([name,data])=>[name.slice('package/'.length),data])),names=Object.keys(runtimeEntries).sort(),rawNames=Object.keys(expected.rawFiles||{}).sort();assert.deepEqual(names,rawNames,'Tarball runtime file set mismatch');
 for(const name of names){assert.equal(digest(runtimeEntries[name]),expected.rawFiles[name],'Tarball runtime hash mismatch: '+name);if(expected.semanticFiles)assert.equal(digest(semanticRuntime(name,runtimeEntries[name],expected.version)),expected.semanticFiles[name],'Tarball semantic runtime mismatch: '+name);}
 return {...hashes(file),manifest,entries,runtimeFiles:names};
}
module.exports={parseTarGz,hashes,resolveContainedFile,verifyNpmTarball};
