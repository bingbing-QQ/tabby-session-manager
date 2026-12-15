'use strict';
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
function findCLI(){
 const candidates=[process.env.npm_execpath,path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')].filter(Boolean);
 if(process.platform==='win32'){
  const where=spawnSync('where.exe',['npm.cmd'],{encoding:'utf8',timeout:10000});
  if(where.status===0)for(const line of where.stdout.trim().split(/\r?\n/))candidates.push(path.join(path.dirname(line),'node_modules/npm/bin/npm-cli.js'));
 }else{
  candidates.push(path.resolve(path.dirname(process.execPath),'../lib/node_modules/npm/bin/npm-cli.js'));
  for(const dir of (process.env.PATH||'').split(path.delimiter)){
   if(!path.isAbsolute(dir))continue;
   try{candidates.push(fs.realpathSync(path.join(dir,'npm')));}catch{}
  }
 }
 const cli=candidates.find(file=>path.basename(file)==='npm-cli.js'&&fs.existsSync(file));
 if(!cli)throw Error('Cannot locate npm-cli.js. Run the script through npm or install npm alongside Node.js.');
 return cli;
}
module.exports=function runNpm(args,cwd,{interactive=false}={}){
 // Invoke the npm JavaScript entry directly; never parse arguments through cmd.exe.
 // Publishing inherits the real terminal so npm can show and complete its 2FA challenge.
 return spawnSync(process.execPath,[findCLI(),...args],{cwd,encoding:'utf8',timeout:interactive?600000:120000,windowsHide:true,...(interactive?{stdio:'inherit'}:{})});
};
