'use strict';

// Deliberately self-contained: the logger must not depend on the UI language,
// the host's date library version, or executable user-supplied expressions.
const DEFAULT_FORMAT = 'YYYY-MM-DD HH:mm:ss';
const MAX_FORMAT_LENGTH = 256;
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const TOKENS = new Set([
  'YYYY','YY','Q','Qo','M','MM','MMM','MMMM','Mo',
  'D','DD','Do','DDD','DDDD','DDDo','d','dd','ddd','dddd','do','E',
  'W','WW','Wo','GG','GGGG',
  'H','HH','h','hh','k','kk','m','mm','s','ss','S','SS','SSS','A','a','Z','ZZ','X','x',
]);
const cache = new Map();
const hasOwn = (value, key) => value != null && Object.prototype.hasOwnProperty.call(value, key);
const pad = (number, width = 2) => String(number).padStart(width, '0');
const ordinal = number => {
  const lastTwo = number % 100;
  return number + (lastTwo >= 11 && lastTwo <= 13 ? 'th' : ({1:'st',2:'nd',3:'rd'}[number % 10] || 'th'));
};
function formatError(code) {
  const error = new Error(code);
  error.code = code;
  return error;
}

function compileFormat(pattern) {
  if (typeof pattern !== 'string') throw formatError('TIMESTAMP_FORMAT_TYPE');
  if (!pattern.trim()) throw formatError('TIMESTAMP_FORMAT_EMPTY');
  if (pattern.length > MAX_FORMAT_LENGTH) throw formatError('TIMESTAMP_FORMAT_TOO_LONG');
  if (/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(pattern)) throw formatError('TIMESTAMP_FORMAT_CONTROL');
  if (cache.has(pattern)) return cache.get(pattern);
  const parts = [];
  let literal = '', hasToken = false;
  const flushLiteral = () => { if (literal) { parts.push({literal}); literal = ''; } };
  for (let index = 0; index < pattern.length;) {
    const character = pattern[index];
    if (character === '\\') {
      if (index + 1 >= pattern.length) throw formatError('TIMESTAMP_FORMAT_ESCAPE');
      literal += pattern[index + 1];
      index += 2;
    } else if (character === '[') {
      index++;
      let closed = false;
      while (index < pattern.length) {
        const inner = pattern[index++];
        if (inner === ']') { closed = true; break; }
        if (inner === '[') throw formatError('TIMESTAMP_FORMAT_LITERAL');
        if (inner === '\\') {
          if (index >= pattern.length) throw formatError('TIMESTAMP_FORMAT_ESCAPE');
          literal += pattern[index++];
        } else literal += inner;
      }
      if (!closed) throw formatError('TIMESTAMP_FORMAT_LITERAL');
    } else if (character === ']') {
      throw formatError('TIMESTAMP_FORMAT_LITERAL');
    } else if (/[A-Za-z]/.test(character)) {
      let end = index + 1;
      while (pattern[end] === character) end++;
      let token = pattern.slice(index, end);
      if (pattern[end] === 'o' && TOKENS.has(token + 'o')) { token += 'o'; end++; }
      if (!TOKENS.has(token)) throw formatError('TIMESTAMP_FORMAT_TOKEN');
      flushLiteral();
      parts.push({token});
      hasToken = true;
      index = end;
    } else {
      literal += character;
      index++;
    }
  }
  flushLiteral();
  if (!hasToken) throw formatError('TIMESTAMP_FORMAT_NO_TOKEN');
  if (cache.size >= 128) cache.delete(cache.keys().next().value);
  cache.set(pattern, parts);
  return parts;
}

function validateTimestampFormat(pattern) {
  try { compileFormat(pattern); return {ok:true}; }
  catch (error) { return {ok:false,code:error.code || 'TIMESTAMP_FORMAT_TYPE'}; }
}

// UTC date arithmetic is used only to count calendar days, so a DST day with
// 23 or 25 hours does not shift day-of-year or ISO week numbers.
function calendarDay(year, month, day) {
  const result = new Date(0);
  result.setUTCFullYear(year, month, day);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}
function dateFields(date) {
  const year = date.getFullYear(), month = date.getMonth(), day = date.getDate();
  const weekday = date.getDay(), hours = date.getHours(), minutes = date.getMinutes(), seconds = date.getSeconds();
  const millisecond = date.getMilliseconds(), dayDate = calendarDay(year, month, day);
  const dayOfYear = Math.round((dayDate - calendarDay(year, 0, 1)) / 86400000) + 1;
  const thursday = new Date(dayDate);
  thursday.setUTCDate(thursday.getUTCDate() + 4 - (weekday || 7));
  const isoYear = thursday.getUTCFullYear();
  const isoWeek = Math.ceil(((thursday - calendarDay(isoYear, 0, 1)) / 86400000 + 1) / 7);
  const offset = -date.getTimezoneOffset(), absoluteOffset = Math.abs(offset);
  const zone = (offset >= 0 ? '+' : '-') + pad(Math.floor(absoluteOffset / 60));
  const zoneMinutes = pad(absoluteOffset % 60), quarter = Math.floor(month / 3) + 1;
  return {
    YYYY:pad(year,4), YY:pad(((year % 100) + 100) % 100),
    Q:String(quarter), Qo:ordinal(quarter),
    M:String(month + 1), MM:pad(month + 1), MMM:MONTHS[month].slice(0,3), MMMM:MONTHS[month], Mo:ordinal(month + 1),
    D:String(day), DD:pad(day), Do:ordinal(day), DDD:String(dayOfYear), DDDD:pad(dayOfYear,3), DDDo:ordinal(dayOfYear),
    d:String(weekday), dd:WEEKDAYS[weekday].slice(0,2), ddd:WEEKDAYS[weekday].slice(0,3), dddd:WEEKDAYS[weekday], do:ordinal(weekday), E:String(weekday || 7),
    W:String(isoWeek), WW:pad(isoWeek), Wo:ordinal(isoWeek), GG:pad(((isoYear % 100) + 100) % 100), GGGG:pad(isoYear,4),
    H:String(hours), HH:pad(hours), h:String(hours % 12 || 12), hh:pad(hours % 12 || 12), k:String(hours || 24), kk:pad(hours || 24),
    m:String(minutes), mm:pad(minutes), s:String(seconds), ss:pad(seconds),
    S:String(Math.floor(millisecond / 100)), SS:pad(Math.floor(millisecond / 10)), SSS:pad(millisecond,3),
    A:hours < 12 ? 'AM' : 'PM', a:hours < 12 ? 'am' : 'pm',
    Z:zone + ':' + zoneMinutes, ZZ:zone + zoneMinutes,
    X:String(Math.floor(date.getTime() / 1000)), x:String(date.getTime()),
  };
}

function formatTimestamp(date, pattern = DEFAULT_FORMAT) {
  const parts = compileFormat(pattern);
  if (date == null) throw formatError('TIMESTAMP_INVALID_DATE');
  let value;
  try { value = date instanceof Date ? date : new Date(date); }
  catch { throw formatError('TIMESTAMP_INVALID_DATE'); }
  if (!Number.isFinite(value.getTime())) throw formatError('TIMESTAMP_INVALID_DATE');
  const fields = dateFields(value);
  return parts.map(part => part.token ? fields[part.token] : part.literal).join('');
}

function isTimestampEnabled(cfg, profileId) {
  if (cfg?.timestampEnabled !== true) return false;
  const id = profileId == null ? '' : String(profileId);
  // New profiles and unsaved SSH windows share the global default. Only a
  // saved profile with its own ID can opt out of the current enabled period.
  return !id || !hasOwn(cfg.profileTimestamps, id) || cfg.profileTimestamps[id] !== false;
}

function getTimestampSettings(cfg, profileId) {
  const enabled = isTimestampEnabled(cfg, profileId);
  const custom = cfg?.timestampFormat === 'custom' && validateTimestampFormat(cfg.timestampCustomFormat).ok;
  return {enabled, pattern:custom ? cfg.timestampCustomFormat : DEFAULT_FORMAT};
}

function timestampPrefix(date, settings) {
  if (settings?.enabled !== true) return '';
  const pattern = validateTimestampFormat(settings.pattern).ok ? settings.pattern : DEFAULT_FORMAT;
  try { return '[' + formatTimestamp(date, pattern) + '] '; }
  catch { return ''; }
}

module.exports = {DEFAULT_FORMAT,MAX_FORMAT_LENGTH,validateTimestampFormat,formatTimestamp,timestampPrefix,isTimestampEnabled,getTimestampSettings};
