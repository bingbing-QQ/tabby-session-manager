'use strict';
const assert = require('assert/strict');
const path = require('path');
const {spawnSync} = require('child_process');
// Test the source module directly so it can be validated before the full build.
const modulePath = path.resolve(__dirname,'../src/logger/timestamp.js');
const {DEFAULT_FORMAT,MAX_FORMAT_LENGTH,validateTimestampFormat,formatTimestamp,timestampPrefix,getTimestampSettings} = require(modulePath);
const localDate = (year,month,day,hour=0,minute=0,second=0,millisecond=0) => {
  const value = new Date(0);
  value.setFullYear(year,month-1,day);
  value.setHours(hour,minute,second,millisecond);
  return value;
};
const date = localDate(2026,12,15,14,32,8,123);
assert.equal(DEFAULT_FORMAT,'YYYY-MM-DD HH:mm:ss');
assert.equal(formatTimestamp(date),'2026-12-15 14:32:08');
assert.equal(formatTimestamp(date,'YYYYYY'.slice(0,4)+'MMDDHHmmss'),'20261215143208');
assert.equal(formatTimestamp(date,'YY Q Qo M MM MMM MMMM Mo D DD Do DDD DDDD DDDo d dd ddd dddd do E W WW Wo GG GGGG'),
  '26 4 4th 12 12 Dec December 12th 15 15 15th 349 349 349th 2 Tu Tue Tuesday 2nd 2 51 51 51st 26 2026');
assert.equal(formatTimestamp(date,'H HH h hh k kk m mm s ss S SS SSS A a'),'14 14 2 02 14 14 32 32 8 08 1 12 123 PM pm');
assert.equal(formatTimestamp(date,'YYYY年M月D日 HH时mm分ss秒'),'2026年12月15日 14时32分08秒');
assert.equal(formatTimestamp(date,'[local] YYYY-MM-DD[T]HH:mm:ss.SSS'),'local 2026-12-15T14:32:08.123');
assert.equal(formatTimestamp(date,'\\[HH:mm:ss\\] \\Y [X]'),'[14:32:08] Y X');
assert.equal(formatTimestamp(date,'[literal \\] closing] HH'),'literal ] closing 14');
assert.equal(formatTimestamp(date,'[🙂] HH'),'🙂 14');
assert.equal(formatTimestamp(localDate(2024,2,29),'YYYY DDD DDDD'),'2024 60 060');
assert.equal(formatTimestamp(localDate(2025,1,1),'GGGG-WW-E'),'2025-01-3');
assert.equal(formatTimestamp(localDate(2021,1,1),'GGGG-WW-E'),'2020-53-5');
assert.equal(formatTimestamp(localDate(2019,12,30),'GGGG-WW-E'),'2020-01-1');
assert.equal(formatTimestamp(localDate(42,1,1),'YYYY YY DDD'),'0042 42 1');
assert.equal(formatTimestamp(localDate(2026,1,1),'H HH h hh k kk A a S SS SSS'),'0 00 12 12 24 24 AM am 0 00 000');
assert.equal(formatTimestamp(localDate(2026,1,1,12),'H HH h hh k kk A a'),'12 12 12 12 12 12 PM pm');
assert.equal(formatTimestamp(localDate(2026,1,1,0,0,0,7),'S SS SSS'),'0 00 007');
assert.equal(formatTimestamp(localDate(2026,1,1,0,0,0,99),'S SS SSS'),'0 09 099');
for (const [day,expected] of [[1,'1st'],[2,'2nd'],[3,'3rd'],[4,'4th'],[11,'11th'],[12,'12th'],[13,'13th'],[21,'21st'],[22,'22nd'],[23,'23rd'],[31,'31st']]) {
  assert.equal(formatTimestamp(localDate(2026,1,day),'Do'),expected);
}
assert.equal(formatTimestamp(new Date(-1),'X x'),'-1 -1');

for (const [pattern,code] of [
  [null,'TYPE'],[42,'TYPE'],[{},'TYPE'],['','EMPTY'],['  ','EMPTY'],
  ['H'.repeat(MAX_FORMAT_LENGTH+1),'TOO_LONG'],['HH\nmm','CONTROL'],['HH\rmm','CONTROL'],['HH\x1bmm','CONTROL'],['HH\u0085mm','CONTROL'],['HH\u2028mm','CONTROL'],['HH\u202emm','CONTROL'],
  ['YYYY [abc','LITERAL'],['YYYY ]','LITERAL'],['YYYY [nested [x]]','LITERAL'],['YYYY\\','ESCAPE'],
  ['HH [test\\','ESCAPE'],['YYYYYY','TOKEN'],['MMMMM','TOKEN'],['HHH','TOKEN'],['SSSS','TOKEN'],
  ['YYYY-MM-DDTHH:mm:ss','TOKEN'],['YYYY [UTC] z','TOKEN'],['yyyy-MM-dd','TOKEN'],['YYYY [tag] foo','TOKEN'],
  ['[YYYY-MM-DD]','NO_TOKEN'],['中文文字','NO_TOKEN'],['---','NO_TOKEN'],
]) {
  assert.deepEqual(validateTimestampFormat(pattern),{ok:false,code:'TIMESTAMP_FORMAT_'+code},String(pattern));
  assert.throws(()=>formatTimestamp(date,pattern),error=>error.code === 'TIMESTAMP_FORMAT_'+code);
}
for (const pattern of [DEFAULT_FORMAT,'HH:mm:ss','YYYY/MM/DD HH:mm:ss.SSS','[DATE] YYYY-MM-DD [TIME] hh:mm A','X','x','[x'.replace('x','') + 'a'.repeat(250) + '] H']) {
  assert.equal(validateTimestampFormat(pattern).ok,true,pattern);
}
for (const invalid of [undefined,null,new Date(NaN),'not a date',Infinity,Symbol('date')]) {
  assert.throws(()=>formatTimestamp(invalid),error=>error.code === 'TIMESTAMP_INVALID_DATE');
  assert.equal(timestampPrefix(invalid,{enabled:true,pattern:DEFAULT_FORMAT}),'');
}
assert.equal(timestampPrefix(date,{enabled:true,pattern:DEFAULT_FORMAT}),'[2026-12-15 14:32:08] ');
assert.equal(timestampPrefix(date,{enabled:false,pattern:DEFAULT_FORMAT}),'');
assert.equal(timestampPrefix(date,{enabled:'true',pattern:DEFAULT_FORMAT}),'');
assert.equal(timestampPrefix(date,{enabled:true,pattern:'invalid'}),'[2026-12-15 14:32:08] ');
assert.equal(timestampPrefix(date,{enabled:true}),'[2026-12-15 14:32:08] ');

assert.deepEqual(getTimestampSettings(undefined,'p'),{enabled:false,pattern:DEFAULT_FORMAT});
assert.deepEqual(getTimestampSettings({timestampEnabled:true,timestampFormat:'custom',timestampCustomFormat:'HH:mm:ss'},'p'),{enabled:true,pattern:'HH:mm:ss'});
assert.deepEqual(getTimestampSettings({timestampEnabled:true,timestampFormat:'default',timestampCustomFormat:'HH',profileTimestamps:{p:true}},'p'),{enabled:true,pattern:DEFAULT_FORMAT});
assert.deepEqual(getTimestampSettings({timestampEnabled:true,timestampFormat:'custom',timestampCustomFormat:'HH\nmm'},'p'),{enabled:true,pattern:DEFAULT_FORMAT});
assert.equal(getTimestampSettings({profileTimestamps:{p:true}},'p').enabled,false,'Old per-profile opt-ins cannot turn the master on');
for(const id of ['new-profile','',null,undefined,0,'__proto__','constructor']){
  assert.equal(getTimestampSettings({timestampEnabled:true},id).enabled,true);
  assert.equal(getTimestampSettings({timestampEnabled:false},id).enabled,false);
}
assert.equal(getTimestampSettings({timestampEnabled:true,profileTimestamps:Object.create({p:false})},'p').enabled,true);
assert.equal(getTimestampSettings({timestampEnabled:true,profileTimestamps:{'0':false}},0).enabled,false);
assert.equal(getTimestampSettings({timestampEnabled:true,profileTimestamps:JSON.parse('{"__proto__":false}')},'__proto__').enabled,false);
assert.equal(getTimestampSettings({timestampEnabled:true,profileTimestamps:{}},'__proto__').enabled,true);
for (const globalEnabled of [undefined,null,true,false,1,'true','false']) {
  for (const profileEnabled of [undefined,true,false]) {
    const cfg={timestampEnabled:globalEnabled,profileTimestamps:{p:profileEnabled}};
    assert.equal(getTimestampSettings(cfg,'p').enabled,globalEnabled===true&&profileEnabled!==false);
    assert.equal(cfg.profileTimestamps.p,profileEnabled,'Global resolution must not overwrite profile choices');
  }
}
assert.deepEqual(getTimestampSettings({timestampEnabled:false,timestampFormat:'custom',timestampCustomFormat:'HH:mm',profileTimestamps:{p:true}},'p'),{enabled:false,pattern:'HH:mm'});
const frozen = Object.freeze({timestampEnabled:true,timestampFormat:'custom',timestampCustomFormat:'HH:mm',profileTimestamps:Object.freeze({p:true})});
assert.deepEqual(getTimestampSettings(frozen,'p'),{enabled:true,pattern:'HH:mm'});

// Subprocess TZ isolates calendar/DST verification from the machine's timezone.
for (const [zone,input,pattern,expected] of [
  ['UTC','2026-12-15T06:32:08.123Z','YYYY-MM-DD HH:mm:ss.SSS Z ZZ','2026-12-15 06:32:08.123 +00:00 +0000'],
  ['Asia/Shanghai','2026-12-15T06:32:08.123Z','YYYY-MM-DD HH:mm:ss.SSS Z ZZ','2026-12-15 14:32:08.123 +08:00 +0800'],
  ['Asia/Kathmandu','2026-12-15T06:32:08.123Z','HH:mm Z ZZ','12:17 +05:45 +0545'],
  ['America/New_York','2026-03-08T06:59:59Z','YYYY-MM-DD HH:mm:ss Z DDD','2026-03-08 01:59:59 -05:00 67'],
  ['America/New_York','2026-03-08T07:00:00Z','YYYY-MM-DD HH:mm:ss Z DDD','2026-03-08 03:00:00 -04:00 67'],
  ['America/New_York','2026-11-01T05:30:00Z','HH:mm Z','01:30 -04:00'],
  ['America/New_York','2026-11-01T06:30:00Z','HH:mm Z','01:30 -05:00'],
]) {
  const script = 'process.stdout.write(require(process.argv[1]).formatTimestamp(new Date(process.argv[2]),process.argv[3]));';
  const result = spawnSync(process.execPath,['-e',script,modulePath,input,pattern],{env:{...process.env,TZ:zone},encoding:'utf8',windowsHide:true});
  assert.equal(result.status,0,result.stderr);
  assert.equal(result.stdout,expected,zone+' '+input);
}
console.log('PASS timestamp format: documented tokens, literals, local time, ISO week/year, leap day, DST/offsets, validation, safe fallback and per-profile own-property settings');
