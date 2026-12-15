'use strict';
const os = require('os');
const path = require('path');

// A synced drive letter must never become a relative folder on Unix. Conversely
// "/home/..." on Windows is relative to the current drive, even if isAbsolute is true.
function localAbsolute(value, platform) {
  if (typeof value !== 'string' || !value || value.includes('\0')) return false;
  if (platform !== 'win32') return value.startsWith('/') && !value.startsWith('//');
  return /^[A-Za-z]:[\\/]/.test(value) ||
    /^[\\/]{2}[^\\/?\.][^\\/]*[\\/][^\\/]+/.test(value) ||
    /^\\\\\?\\(?:[a-z]:\\|UNC\\[^\\]+\\[^\\]+)/i.test(value);
}

function resolveLogDirectory(value, {platform = process.platform, home = os.homedir()} = {}) {
  if (typeof value !== 'string') return '';
  const dir = value.trim();
  const paths = platform === 'win32' ? path.win32 : path.posix;
  if (dir === '~' || dir.startsWith('~/') || (platform === 'win32' && dir.startsWith('~\\'))) {
    if (!localAbsolute(home, platform) || dir.includes('\0')) return '';
    return dir.length === 1 ? home : paths.join(home, dir.slice(2));
  }
  return localAbsolute(dir, platform) ? dir : '';
}

function mappingLocations(options = {}) {
  const {platform = process.platform, env = process.env, home = os.homedir(), appData} = options;
  const win = platform === 'win32';
  const paths = win ? path.win32 : path.posix;
  const name = 'tabby-session-log-manager.json';
  const legacy = paths.join(home, name);
  let standard;
  if (appData) {
    // Explicit storage override for embedded hosts and test fixtures.
    standard = paths.join(appData, 'Tabby');
  } else if (win) {
    const roaming = localAbsolute(env.APPDATA, platform) ? env.APPDATA : paths.join(home, 'AppData', 'Roaming');
    standard = paths.join(roaming, 'Tabby');
  } else if (platform === 'darwin') {
    standard = paths.join(home, 'Library', 'Application Support', 'tabby');
  } else {
    const base = localAbsolute(env.XDG_CONFIG_HOME, platform) ? env.XDG_CONFIG_HOME : paths.join(home, '.config');
    standard = paths.join(base, 'tabby');
  }
  // Tabby sets this even in portable mode. Custom installations must not
  // import another installation's recovery file from the home directory.
  const override = appData ? null : env.TABBY_CONFIG_DIRECTORY;
  const root = localAbsolute(override, platform) ? override : standard;
  const primary = paths.join(root, name);
  const equal = win ? primary.toLowerCase() === paths.join(standard, name).toLowerCase() : primary === paths.join(standard, name);
  const files = [primary];
  if (equal && win && primary !== legacy) files.push(legacy);
  return {files, legacy: equal && !win && primary !== legacy ? legacy : null};
}

module.exports = {resolveLogDirectory, mappingLocations};
