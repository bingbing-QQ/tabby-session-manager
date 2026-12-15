'use strict';
// CI also runs on stable checkouts, which intentionally omit private release evidence.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {checkPack} = require('./check-pack.cjs');
const runNpm = require('./npm-runner.cjs');
const pkg = require('../package.json');
const root = path.resolve(__dirname, '..');
const base = path.join(root, 'artifacts', 'desktop-check');
fs.mkdirSync(base, {recursive:true});
const dest = fs.mkdtempSync(path.join(base, 'run-'));
function node(script, ...args) {
  execFileSync(process.execPath, [path.join(__dirname, script), ...args], {cwd:root, stdio:'inherit'});
}
if (pkg.version.includes('-')) {
  // This script already runs the complete core suite, inspects the tarball,
  // installs it offline from disk and verifies every installed runtime file.
  node('prepare-local-candidate.cjs', '--destination', dest);
} else {
  node('verify.cjs');
  const report = runNpm(['pack', '--dry-run', '--json', '--ignore-scripts'], root);
  if (report.status !== 0) throw report.error || Error(report.stderr);
  const file = path.join(dest, 'preview.pack-report.json');
  fs.writeFileSync(file, report.stdout);
  checkPack(root, file);
  console.log('PASS stable npm pack preview');
}
