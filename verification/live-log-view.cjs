'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');
const {Recorder, defaults} = require('../dist/logging-core');

// Even standalone runs must only enumerate and clean synthetic temporary views.
const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tsm-live-view-'));
process.env.TMPDIR = process.env.TEMP = process.env.TMP = root;
const signal = () => {
  const handlers = new Set();
  return {
    subscribe(handler) { handlers.add(handler); return {unsubscribe: () => handlers.delete(handler)}; },
    next(value) { for (const handler of handlers) handler(value); },
  };
};
const session = () => ({open: true, output$: signal(), destroyed$: signal()});
const read = file => fs.readFileSync(file, 'utf8');
const opened = [];
const shell = {async openPath(file) { opened.push(file); return ''; }};
const config = {store: {autoSessionLogger: defaults(root)}};
const logger = new Recorder(config, {shell}, null, {host: {}, home: root, appData: root});
const profile = {type: 'ssh', id: 'shared', name: 'test', options: {host: 'example.invalid'}};

// Minimal append-only screen for deterministic queue tests. The browser suite
// separately runs the actual XTerm parser, including cursor and scroll regions.
class Screen {
  constructor() {
    this.rows = 3;
    this.options = {scrollback: 1000000};
    this._core = {_bufferService: {buffer: {scrollTop: 0, scrollBottom: 2}}};
    this.text = '';
    this.buffer = {};
    this.update();
  }
  onWriteParsed() {}
  update() {
    const lines = this.text.split('\r\n');
    this.buffer.normal = this.buffer.active = {
      type: 'normal', length: Math.max(lines.length, this.rows), cursorX: lines.at(-1).length,
      baseY: Math.max(0, lines.length - this.rows), cursorY: Math.min(lines.length, this.rows) - 1,
      getLine(i) { return {isWrapped: false, translateToString: () => lines[i] || ''}; },
    };
  }
  write(text, done) { this.text += text; this.update(); done(); }
  dispose() {}
}

function start(mirror) {
  const tab = {profile, session: session(), sessionChanged$: signal()};
  if (mirror) tab.__createSessionLogTerminal = () => new Screen();
  logger.attach(tab);
  const state = logger.active.get(tab);
  assert.equal(!!state.recording.mirror, mirror);
  return {
    state, tab, file: state.outputPath, header: state.recording.logHeader,
    emit: text => tab.session.output$.next(Buffer.from(text)),
    view: () => logger.bridge.logView(profile, state.sessionKey),
    stop: () => logger.bridge.logStop(profile, state.sessionKey),
    resume: () => logger.bridge.logResume(profile, state.sessionKey),
  };
}

async function snapshots() {
  const mirror = start(true), fallback = start(false);
  // The combined wait passes the old 5s limit. No individual parser write stalls.
  const before = '一🙂\r\n二\r\n', after = '三\r\n四\r\n';
  const gate = Promise.withResolvers();
  mirror.state.recording.chain = gate.promise;
  mirror.emit(before);
  const pending = mirror.view();
  mirror.emit('三\r\n');
  mirror.emit('四\r\n');
  assert.equal((await mirror.view()).code, 'LOG_BUSY');
  fallback.emit(before);
  const second = fallback.view();
  fallback.emit(after);
  assert((await second).ok);
  assert.equal(opened.length, 1);
  const firstCopy = opened[0];
  assert.equal(read(firstCopy), fallback.header + before);
  await delay(5100);
  gate.resolve(true);
  assert((await pending).ok);
  const secondCopy = opened[1];
  assert.equal(read(secondCopy), mirror.header + before);
  for (const f of [mirror, fallback]) {
    assert((await f.view()).ok);
    assert.equal(read(opened.at(-1)), f.header + before + after);
    assert.equal(read(f.file), f.header + before + after);
    assert((await f.stop()).ok);
    assert((await f.view()).ok);
    assert.equal(read(opened.at(-1)), read(f.file));
  }
  assert.equal(new Set(opened).size, 6);
  assert.equal(read(firstCopy), fallback.header + before);
  assert.equal(read(secondCopy), mirror.header + before);
  console.log('PASS >5s backlog, two same-profile windows, repeat clicks, byte/text boundaries and paused views');
}

async function errors() {
  const f = start(true), writer = f.state.recording.writer;
  const count = opened.length;
  f.emit('before\r\n');
  const flush = writer.flush;
  writer.flush = async () => false;
  try { assert.equal((await f.view()).code, 'FLUSH_FAILED'); }
  finally { writer.flush = flush; }
  const mkdtemp = fs.mkdtempSync;
  fs.mkdtempSync = () => { throw Error('simulated temporary directory failure'); };
  try { assert.equal((await f.view()).code, 'SNAPSHOT_FAILED'); }
  finally { fs.mkdtempSync = mkdtemp; }
  assert.equal(opened.length, count);
  let failedCopy;
  const open = shell.openPath;
  shell.openPath = async file => { failedCopy = file; return 'simulated viewer failure'; };
  try { assert.equal((await f.view()).code, 'OPEN_FAILED'); }
  finally { shell.openPath = open; }
  assert(failedCopy && !fs.existsSync(failedCopy));
  f.emit('after\r\n');
  assert((await f.view()).ok);
  assert.equal(read(opened.at(-1)), f.header + 'before\r\nafter\r\n');
  assert((await f.stop()).ok);
  console.log('PASS flush, snapshot and viewer errors stay distinct, retry keeps the original output');

  // Exercise the real writer's error callback and cleanup while a view owns
  // the queue checkpoint. Only fault the descriptor of this test recording.
  const failed = start(false), fd = failed.state.recording.writer.fd, sync = fs.fsync;
  const attempts = opened.length;
  failed.emit('durable prefix\r\n');
  fs.fsync = (target, callback) => target === fd
    ? queueMicrotask(() => callback(Error('simulated fsync error'))) : sync(target, callback);
  try { assert.equal((await failed.view()).code, 'FLUSH_FAILED'); }
  finally { fs.fsync = sync; }
  assert.equal(opened.length, attempts);
  assert.equal(failed.state.errorCode, 'WRITE_LOG_FAILED');
  await failed.state.failedRecovery.cleanup;
  const existing = read(failed.file);
  assert.equal(existing, failed.header + 'durable prefix\r\n');
  assert((await failed.resume()).ok);
  failed.emit('recovered\r\n');
  assert((await failed.view()).ok);
  assert.equal(read(opened.at(-1)), existing + 'recovered\r\n');
  assert((await failed.stop()).ok);
  console.log('PASS fsync error during a view retires only the failed writer and permits append-only recovery');
}

async function transitions() {
  const f = start(false);
  const count = opened.length;
  f.emit('original\r\n');
  const pending = f.view(), stopping = f.stop();
  assert.equal((await f.view()).code, 'LOG_STOPPING');
  assert.equal((await pending).code, 'SESSION_CHANGED');
  assert((await stopping).ok);

  // Hold an actual paused-file copy until the same file has resumed and stopped.
  const entered = Promise.withResolvers(), release = Promise.withResolvers();
  const copy = fs.promises.copyFile;
  let lateCopy;
  fs.promises.copyFile = async (...args) => {
    lateCopy = args[1]; entered.resolve(); await release.promise; return copy(...args);
  };
  const paused = f.view();
  try {
    await entered.promise;
    assert((await f.resume()).ok);
    f.emit('resumed\r\n');
    assert((await f.stop()).ok);
  } finally { fs.promises.copyFile = copy; release.resolve(); }
  assert.equal((await paused).code, 'SESSION_CHANGED');
  assert(!fs.existsSync(lateCopy));
  assert.equal(read(f.file), f.header + 'original\r\nresumed\r\n');
  const stale = f.view(), nextFile = path.join(root, 'new.log');
  logger.electron.dialog = {showSaveDialog: async () => ({filePath: nextFile})};
  assert((await logger.bridge.logStart(profile, f.state.sessionKey)).ok);
  assert.equal((await stale).code, 'SESSION_CHANGED');
  const oldKey = f.state.sessionKey, recording = f.state.recording;
  f.emit('manual\r\n');
  const changing = f.view();
  f.tab.session = session();
  f.tab.sessionChanged$.next(f.tab.session);
  assert.equal((await changing).code, 'SESSION_CHANGED');
  assert.equal((await logger.bridge.logView(profile, oldKey)).code, 'SESSION_CHANGED');
  assert.equal(opened.length, count);
  f.emit('reconnected\r\n');
  assert((await f.view()).ok);
  assert.equal(read(opened.at(-1)), f.state.recording.logHeader + 'reconnected\r\n');
  assert((await f.stop()).ok);
  await recording.writer.close();
  assert.equal(read(nextFile), recording.logHeader + 'manual\r\n');
  console.log('PASS stop, resume, new file and reconnect cancel obsolete views without mixing sessions');
}

async function batchRecovery() {
  const f = start(true), r = f.state.recording, mirror = r.mirror;
  const write = mirror.write.bind(mirror);
  mirror.write = (text, done) => {
    write(text, done);
    // The first frame was reconciled synchronously. The next queued frame
    // must not remain pending if the terminal is gone before its turn.
    Object.defineProperty(mirror, 'buffer', {get() { throw Error('disposed screen'); }});
  };
  f.emit('rendered\r\n');
  f.emit('\x1b[31mcontinued\x1b[0m\r');
  f.emit('\ncomplete\r\n');
  assert.equal(r.pendingBatch.parts.length, 3);
  const request = f.view();
  f.emit('after click\r\n');
  assert((await request).ok);
  assert.equal(r.fallbackMode, true);
  const snapshot = f.header + 'rendered\r\ncontinued\r\ncomplete\r\n';
  assert.equal(read(opened.at(-1)), snapshot);
  assert((await f.stop()).ok);
  assert.equal(read(f.file), snapshot + 'after click\r\n');
  console.log('PASS losing the screen mid-batch preserves all pending frames and the view boundary');
}

(async () => {
  const timeout = setTimeout(() => { throw Error('Live log view did not settle'); }, 30000);
  try { await snapshots(); await errors(); await transitions(); await batchRecovery(); }
  finally {
    await Promise.all([...logger.activeTabs].map(tab => logger.stopCurrentRecording(logger.active.get(tab))));
    logger.ngOnDestroy();
    clearTimeout(timeout);
    fs.rmSync(root, {recursive: true, force: true, maxRetries: 3});
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
