'use strict';

const fs = require('fs');
const path = require('path');

// Keep all paths inside the in-memory browser host, including the sidecar files.
// Use the runner's platform so CI exercises POSIX as well as Windows paths.
async function installLogFixture(page, base) {
  const platform = process.platform;
  const home = platform === 'win32' ? 'C:\\Users\\Fixture' : platform === 'darwin' ? '/Users/Fixture' : '/home/fixture';
  await page.evaluate(({platform, home}) => {
    const posix = {sep:'/', isAbsolute:file=>file.startsWith('/')};
    const win32 = {sep:'\\', isAbsolute:file=>/^(?:[a-z]:[\\/]|[\\/])/i.test(file)};
    // Only the small path API used by these in-memory fixtures is needed here.
    // Native Node path semantics are tested separately in the core suite.
    for (const api of [posix, win32]) {
      api.join = (...pieces) => pieces.join(api.sep);
      api.dirname = file => file.slice(0,file.lastIndexOf(api.sep));
      api.basename = file => file.slice(file.lastIndexOf(api.sep)+1);
    }
    const current = platform === 'win32' ? win32 : posix;
    const localPath = leaf => current.join(home, ...leaf.split('/'));
    window.fixturePath = localPath;
    window.process = {platform, env:{
      HOME:home,
      ...(platform === 'win32' ? {APPDATA:localPath('AppData')} : {}),
      ...(platform === 'linux' ? {XDG_CONFIG_HOME:localPath('.config')} : {}),
    }};
    window.memoryFS = new Map();
    window.fakeFS = {
      promises:{readdir:async()=>[], lstat:async()=>({isFile:()=>true,isSymbolicLink:()=>false,size:1,mtime:new Date()})},
      readFileSync:file=>{if(!memoryFS.has(file))throw Error('ENOENT');return memoryFS.get(file);},
      existsSync:file=>memoryFS.has(file),
      mkdirSync(){},
      writeFileSync:(file,value)=>memoryFS.set(file,value),
      renameSync:(a,b)=>{memoryFS.set(b,memoryFS.get(a));memoryFS.delete(a);},
      unlinkSync:file=>memoryFS.delete(file),
    };
    class FixtureBuffer extends Uint8Array {
      static alloc(n){return new this(n);}
      static byteLength(text){return new TextEncoder().encode(text).length;}
      static isBuffer(value){return value instanceof this;}
      static from(value){return new this(typeof value === 'string' ? new TextEncoder().encode(value) : value);}
      toString(){return new TextDecoder().decode(this);}
    }
    window.logModules = {
      buffer:{Buffer:FixtureBuffer}, fs:fakeFS, path:{...current, win32, posix}, os:{homedir:()=>home,platform:()=>platform},
      crypto:{randomBytes:()=>({toString:()=>'abcdef123456'})}, string_decoder:{StringDecoder:class{}},
      './i18n':window.suiteI18n, './timestamp':window.timestampTools, './timestamp-lines':window.timestampLines,
      './timestamp-config':window.timestampConfig, './suite-settings-ui':window.suiteSettingsUI,
    };
  }, {platform, home});
  for (const name of ['desktop-paths', 'logging-core', 'logging-settings']) {
    const source = fs.readFileSync(path.join(base,name+'.js'),'utf8');
    await page.addScriptTag({content:`window.logModules['./${name}']=(()=>{
      const module={exports:{}};
      const require = key => {
        if(!(key in logModules)) throw Error('No browser fixture for '+key);
        return logModules[key];
      };
      ${source}
      return module.exports;
    })();`});
  }
  await page.evaluate(() => {
    window.logCore = logModules['./logging-core'];
    window.LogSettings = logModules['./logging-settings'].AutoLoggerSettingsTabComponent;
  });
  return leaf => path.join(home,leaf);
}

module.exports = {installLogFixture};
