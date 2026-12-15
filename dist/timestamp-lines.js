'use strict';

// Timestamp metadata travels beside terminal text. Never insert prefixes into
// XTerm: doing so would change cursor movement, wrapping and screen comparison.
function lineMetadata(state, text) {
  return text ? { prefix: state.timestampContext?.prefix || '', receivedAt: state.timestampContext?.receivedAt ?? null } : null;
}
function snapshotMetadata(state) {
  const previous = state.terminalSnapshot || [];
  const metadata = state.terminalSnapshotMetadata || [];
  return previous.map((line, index) => metadata[index] || lineMetadata(state, line));
}
function setSnapshot(state, lines, metadata) {
  state.terminalSnapshot = lines;
  state.terminalSnapshotMetadata = lines.map((line, index) => metadata?.[index] || lineMetadata(state, line));
}
function appendArchive(state, lines, metadata) {
  state.terminalArchive ||= [];
  state.terminalArchiveMetadata ||= [];
  // Older states and test fixtures may have text without metadata.
  while (state.terminalArchiveMetadata.length < state.terminalArchive.length) state.terminalArchiveMetadata.push({ prefix: '', receivedAt: null });
  state.terminalArchive.push(...lines);
  state.terminalArchiveMetadata.push(...lines.map((line, index) => metadata?.[index] || lineMetadata(state, line)));
}
function archiveSnapshot(state) {
  appendArchive(state, state.terminalSnapshot || [], snapshotMetadata(state));
  setSnapshot(state, [], []);
}
function reconcileSnapshot(state, current) {
  const previous = state.terminalSnapshot || [], metadata = snapshotMetadata(state), available = new Map();
  previous.forEach((text, index) => {
    if (!available.has(text)) available.set(text, { indices: [], next: 0 });
    available.get(text).indices.push(index);
  });
  const used = new Set(), next = current.map(text => {
    const bucket = available.get(text);
    if (bucket && bucket.next < bucket.indices.length) {
      const index = bucket.indices[bucket.next++]; used.add(index); return metadata[index];
    }
    return lineMetadata(state, text);
  });
  previous.forEach((line, index) => { if (!used.has(index)) appendArchive(state, [line], [metadata[index]]); });
  setSnapshot(state, current, next);
}
function serializeLines(lines, metadata) {
  return (lines || []).map((text, index) => (text ? metadata?.[index]?.prefix || '' : '') + text);
}
function decorateFallback(state, text, context) {
  state.fallbackLine ||= { atStart: true };
  let output = '', segmentStart = 0;
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (character === '\n') { state.fallbackLine.atStart = true; continue; }
    // CR is a cursor return, not a line break. Preserve progress output and
    // split CRLF exactly. Empty lines must not acquire a timestamp.
    if (state.fallbackLine.atStart && (character >= ' ' || character === '\t')) {
      output += text.slice(segmentStart, index) + (context?.prefix || '');
      segmentStart = index; state.fallbackLine.atStart = false;
    }
  }
  return output + text.slice(segmentStart);
}
module.exports = { lineMetadata, snapshotMetadata, setSnapshot, appendArchive, archiveSnapshot, reconcileSnapshot, serializeLines, decorateFallback };
