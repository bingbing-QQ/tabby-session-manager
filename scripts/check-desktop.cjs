'use strict';
// CI also runs on stable checkouts, which intentionally omit private release evidence.
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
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
  // A fresh checkout lacks the private candidate archive. Exercise the exact
  // stable tarball here, leaving promotion and publication to their own guards.
  node('verify.cjs');
  function offline(cwd, ...args) {
    const result = runNpm([...args, '--offline', '--ignore-scripts', '--no-fund', '--no-audit',
      '--update-notifier=false', '--cache=' + path.join(dest, 'cache')], cwd);
    if (result.status !== 0) throw result.error || Error(result.stderr);
    return result.stdout;
  }
  const report = path.join(dest, 'stable.pack-report.json');
  fs.writeFileSync(report, offline(root, 'pack', '--json', '--pack-destination', dest));
  const file = path.join(dest, pkg.name + '-' + pkg.version + '.tgz');
  const {tarball} = checkPack(root, report, file);
  const sandbox = fs.mkdtempSync(path.join(dest, 'install-'));
  fs.writeFileSync(path.join(sandbox, 'package.json'), JSON.stringify({name:'desktop-check', private:true}));
  offline(sandbox, 'install', file, '--package-lock=false');
  const folder = path.join(sandbox, 'node_modules', pkg.name);
  for (const [key, data] of tarball.entries) {
    const name = key.slice('package/'.length);
    assert(fs.readFileSync(path.join(folder, name)).equals(data), 'Installed file mismatch: ' + name);
  }
  offline(sandbox, 'uninstall', pkg.name, '--package-lock=false');
  assert(!fs.existsSync(folder), 'Plugin still present after removal');
  assert.equal(checkPack(root, report, file).tarball.sha256, tarball.sha256);
  console.log('PASS stable package, offline installation and removal');
  console.log(JSON.stringify({version:pkg.version, files:tarball.entries.size, sha256:tarball.sha256}, null, 2));
}
