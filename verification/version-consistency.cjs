'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const root=path.resolve(__dirname,'..'),p=require('../package.json'),lock=require('../package-lock.json'),ready=require('../release-readiness.json'),index=fs.readFileSync(path.join(root,'dist/index.js'),'utf8'),logging=fs.readFileSync(path.join(root,'dist/logging-core.js'),'utf8'),source=fs.readFileSync(path.join(root,'src/logger/logging-core.js'),'utf8');
const banner='/* Tabby Session Suite '+p.version+': replacement implementation; see src and docs/REIMPLEMENTATION.md. */',label="'Plugin     : Session Suite "+p.version+"'";
assert.equal(lock.version,p.version);assert.equal(lock.packages[''].version,p.version);assert.equal(index.split('\n')[0],banner);assert.equal(index.split(banner).length-1,1);assert.equal(logging.split(label).length-1,1);assert.equal(source.split('__SESSION_SUITE_VERSION__').length-1,1);assert(!source.includes(label),'Source must use the build-time version placeholder');
assert.equal(p.scripts.prepublishOnly,'node scripts/refuse-directory-publish.cjs');assert.equal(p.scripts['release:publish'],'node scripts/publish-verified-release.cjs');
if(!p.version.includes('-')){assert.equal(p.publishConfig.tag,'latest');for(const name of fs.readdirSync(path.join(root,'dist'))){const data=fs.readFileSync(path.join(root,'dist',name));assert(!data.includes(Buffer.from(ready.localCandidate)),'Stable runtime still contains accepted prerelease label: '+name);}}
console.log('PASS package, lockfile, runtime banner, generated log header and source placeholder version consistency');
