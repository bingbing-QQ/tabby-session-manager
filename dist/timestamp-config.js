'use strict';

const writes = new WeakMap();
const TIMESTAMP_KEYS = ['timestampEnabled', 'timestampFormat', 'timestampCustomFormat', 'profileTimestamps'];

// Tabby saves the whole store. A second save must not persist the first
// request's tentative settings before its rollback has had a chance to run.
function queueConfigSave(config, run) {
  const pending = (writes.get(config) || Promise.resolve()).then(run, run);
  writes.set(config, pending.catch(() => {}));
  return pending;
}

// Settings UI and backup restore share one queue. The recorder sees the last
// committed snapshot while a config save is in flight, including on failure.
function saveTimestampSettings(config, update) {
  const run = async () => {
    const cfg = config.store.autoSessionLogger || (config.store.autoSessionLogger = {});
    const before = Object.fromEntries(TIMESTAMP_KEYS.map(key => [key, cfg[key]]));
    const present = new Set(TIMESTAMP_KEYS.filter(key => Object.prototype.hasOwnProperty.call(cfg, key)));
    const snapshot = {...before, profileTimestamps: {...before.profileTimestamps}};
    Object.defineProperty(cfg, '__timestampPending', {value: snapshot, configurable: true, enumerable: false});
    try {
      const patch = typeof update === 'function' ? update(snapshot) : update;
      if (!patch || typeof patch !== 'object' || typeof patch.then === 'function') throw new Error('Timestamp settings update must be a synchronous object');
      // A master change is a single all-on/all-off transaction. Backup restore
      // can supply both the master and the restored profile IDs in one patch.
      if (present.has('profileTimestamps') && Object.hasOwn(patch, 'timestampEnabled') && !Object.hasOwn(patch, 'profileTimestamps')) {
        cfg.profileTimestamps = {};
      }
      for (const key of TIMESTAMP_KEYS) if (Object.prototype.hasOwnProperty.call(patch, key)) cfg[key] = patch[key];
      if (typeof config.save === 'function') await config.save();
    } catch (error) {
      for (const key of TIMESTAMP_KEYS) {
        if (present.has(key)) cfg[key] = before[key];
        else delete cfg[key];
      }
      throw error;
    } finally {
      delete cfg.__timestampPending;
    }
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') {
      // Notification failure must not report a successfully persisted update as
      // a failed import and trigger rollback of its already-saved profiles.
      try { window.dispatchEvent(new CustomEvent('tabby-session-suite-timestamp-changed', {detail: {config}})); } catch {}
    }
    return true;
  };
  return queueConfigSave(config, run);
}

module.exports = {saveTimestampSettings, TIMESTAMP_KEYS, queueConfigSave};
