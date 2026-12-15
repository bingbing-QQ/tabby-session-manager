const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{spawnSync}=require('child_process');
const root=path.resolve(__dirname,'..'),scratch=path.join(root,'scratch-logs');fs.mkdirSync(scratch,{recursive:true});
const folder=fs.mkdtempSync(path.join(scratch,'npm runner fixture-'));
const cli=path.join(folder,'npm-cli.js');fs.writeFileSync(cli,"const fs=require('fs'),path=require('path'),args=process.argv.slice(2),result={args,cwd:process.cwd()};if(args[0]==='publish'){result.input=fs.readFileSync(0,'utf8');fs.writeFileSync(path.join(process.cwd(),'interactive-call.json'),JSON.stringify(result));process.stdout.write('FAKE npm challenge visible on stdout\\n');process.stderr.write('FAKE npm challenge visible on stderr\\n');const requested=args.find(x=>x.startsWith('--fake-exit='));process.exitCode=requested?Number(requested.split('=')[1]):0;}else process.stdout.write(JSON.stringify(result));");
const before=process.env.npm_execpath;process.env.npm_execpath=cli;
try {
 const run=require('../scripts/npm-runner.cjs');
 for(const args of [['whoami','--registry=https://registry.npmjs.org/'],['install',path.join(folder,'test package & sample.tgz'),'--ignore-scripts','--package-lock=false'],['pack','--json','--pack-destination',folder]]){
  const result=run(args,folder);assert.equal(result.status,0,result.stderr);const parsed=JSON.parse(result.stdout);assert.deepEqual(parsed.args,args);assert.equal(fs.realpathSync(parsed.cwd),fs.realpathSync(folder));
 }
 const probe=path.join(folder,'interactive-probe.cjs');fs.writeFileSync(probe,"const run=require(process.argv[2]),result=run(JSON.parse(process.argv[3]),process.cwd(),{interactive:true});process.stdout.write('RUNNER-RESULT '+JSON.stringify({status:result.status,stdout:result.stdout,stderr:result.stderr})+'\\n');process.exitCode=result.status??1;");
 for(const exitCode of [0,7]){
  const args=['publish',path.join(folder,'release package & sample.tgz'),'--tag=latest','--access=public','--fake-exit='+exitCode],input='fake challenge response '+exitCode+'\n',result=spawnSync(process.execPath,[probe,path.join(root,'scripts/npm-runner.cjs'),JSON.stringify(args)],{cwd:folder,encoding:'utf8',input,timeout:20000});
  assert.equal(result.status,exitCode,result.stderr);assert(result.stdout.includes('FAKE npm challenge visible on stdout'));assert(result.stderr.includes('FAKE npm challenge visible on stderr'));const marker=result.stdout.split(/\r?\n/).find(line=>line.startsWith('RUNNER-RESULT ')),metadata=JSON.parse(marker.slice('RUNNER-RESULT '.length));assert.deepEqual(metadata,{status:exitCode,stdout:null,stderr:null});const call=JSON.parse(fs.readFileSync(path.join(folder,'interactive-call.json'),'utf8'));assert.deepEqual(call.args,args);assert.equal(fs.realpathSync(call.cwd),fs.realpathSync(folder));assert.equal(call.input,input,'Interactive npm must inherit input from the real terminal');
 }
 console.log('PASS npm runner: shell-free argument preservation, captured queries, interactive challenge input/output and nonzero publish status');
}finally {if(before===undefined)delete process.env.npm_execpath;else process.env.npm_execpath=before;}
