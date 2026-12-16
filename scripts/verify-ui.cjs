'use strict';

const fs = require('fs'), os = require('os'), path = require('path');
const {spawnSync} = require('child_process');
const root = path.resolve(__dirname, '..');
const suites = path.join(root, 'verification', 'browser');
const parser = 'timestamp-xterm.cjs';
const browsers = fs.readdirSync(suites).filter(name => name.endsWith('.cjs') && name !== parser).sort();
if (!browsers.length) throw new Error('No browser tests found');

function run(file) {
  // Prevent test recorders and temporary views from sharing the user's log-view directory.
  const parent = path.resolve(os.tmpdir());
  const temp = fs.mkdtempSync(path.join(parent, 'tsm-ui-'));
  const env = {...process.env, TMP:temp, TEMP:temp, TMPDIR:temp, XDG_CONFIG_HOME:path.join(temp,'config')};
  try {
    const result = spawnSync(process.execPath, [path.join(suites, file)], {
      cwd:root, env, stdio:'inherit', timeout:240000, windowsHide:true,
    });
    if (result.status === 0) return true;
    console.error(file + ' failed:', result.error || result.signal || result.status);
    return false;
  } finally {
    if (path.dirname(temp) !== parent || !path.basename(temp).startsWith('tsm-ui-')) throw new Error('Invalid UI temporary directory');
    fs.rmSync(temp, {recursive:true, force:true, maxRetries:3});
  }
}

const passed = browsers.filter(run).length;
const packaged = process.env.TABBY_USE_PACKAGED_XTERM === '1';
const parserSource = packaged ? 'npm:@xterm/xterm' : 'tabby-terminal-bundle';
let parserStatus = 'FAIL';
if (run(parser)) {
  const report = JSON.parse(fs.readFileSync(path.join(root, 'artifacts', 'timestamp-xterm-evidence.json'), 'utf8'));
  if (report.source === parserSource && report.platform === process.platform) {
    if (!packaged && report.status === 'SKIP') parserStatus = 'SKIP';
    if (report.status === 'PASS' && report.cases.length === 10 && report.cases.every(test => test.status === 'PASS')) parserStatus = 'PASS';
  }
}
console.log(`UI (${process.platform}, simulated host): ${passed}/${browsers.length} passed. XTerm (${parserSource}): ${parserStatus}.`);
if (passed !== browsers.length || parserStatus === 'FAIL') process.exitCode = 1;
