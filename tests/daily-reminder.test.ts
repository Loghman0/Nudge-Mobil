import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_DAILY_REMINDER,RANDOM_WINDOW_END,RANDOM_WINDOW_START,dailyReminderContent,isDailyReminderId,localReminderQuestion,parseDailyReminderSettings,planDailyReminders} from '../src/daily-reminder';
function withZone<T>(zone:string,run:()=>T):T{const previous=process.env.TZ;try{process.env.TZ=zone;return run();}finally{if(previous===undefined)delete process.env.TZ;else process.env.TZ=previous;}}
function lcg(seed:number){let state=seed>>>0;return ()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};}
describe('daily reminder settings',()=>{
 it('defaults to random daytime and repairs invalid stored values',()=>{
  assert.deepEqual(parseDailyReminderSettings(null),DEFAULT_DAILY_REMINDER);
  assert.deepEqual(parseDailyReminderSettings('{"mode":"fixed","fixedMinute":1170}'),{mode:'fixed',fixedMinute:1170});
  for(const raw of ['','not json','{"mode":"hourly","fixedMinute":60}','{"mode":"fixed","fixedMinute":1440}','{"mode":"fixed","fixedMinute":-1}','{"mode":"fixed","fixedMinute":12.5}','[]','x'.repeat(201)])
   assert.deepEqual(parseDailyReminderSettings(raw),DEFAULT_DAILY_REMINDER);
 });
 it('recognizes only its own dated identifiers',()=>{
  assert.equal(isDailyReminderId('nudge-daily-2026-11-17'),true);
  for(const id of ['nudge-daily-2026-1-1','nudge-daily-','daily-2026-11-17','nudge-daily-2026-11-17-extra',''])assert.equal(isDailyReminderId(id),false);
 });
 it('uses generic content without account data',()=>{
  const content=dailyReminderContent();
  assert.equal(content.data.kind,'daily_reminder');
  assert.ok(content.title&&content.body);
  assert.equal(Object.keys(content.data).length,1);
 });
 it('carries the day’s question and parses it back from the payload',()=>{
  const question={id:'rest-break',version:2,prompt:'After a draining day, what do you usually end up doing first?'};
  const content=dailyReminderContent(question);
  assert.equal(content.body,question.prompt);
  assert.deepEqual(localReminderQuestion(content.data),{questionId:'rest-break',questionVersion:2});
  assert.equal(localReminderQuestion(dailyReminderContent().data),null);
  assert.equal(localReminderQuestion({kind:'daily_reminder',questionId:'Rest Break',questionVersion:'2'}),null);
  assert.equal(localReminderQuestion({kind:'daily_reminder',questionId:'rest-break',questionVersion:'0'}),null);
  const long=dailyReminderContent({...question,prompt:'x'.repeat(200)},'A tiny question walked in');
  assert.equal(long.body,'x'.repeat(200));
  assert.equal(long.title,'A tiny question walked in');
  assert.equal(long.categoryIdentifier,'daily_question');
 });
});
describe('daily reminder plan',()=>{
 it('schedules nothing when off',()=>{
  assert.deepEqual(planDailyReminders({mode:'off',fixedMinute:720},Date.now(),Math.random),[]);
 });
 it('keeps a fixed local time across days and skips a past slot today',()=>withZone('UTC',()=>{
  const now=Date.parse('2026-01-01T12:00:00Z');
  const slots=planDailyReminders({mode:'fixed',fixedMinute:720},now,()=>0);
  assert.equal(slots.length,13);
  assert.equal(slots[0].id,'nudge-daily-2026-01-02');
  assert.equal(slots[0].timestamp,Date.parse('2026-01-02T12:00:00Z'));
  assert.ok(slots.every(slot=>new Date(slot.timestamp).getUTCHours()===12&&new Date(slot.timestamp).getUTCMinutes()===0));
  const future=planDailyReminders({mode:'fixed',fixedMinute:720},Date.parse('2026-01-01T11:00:00Z'),()=>0);
  assert.equal(future.length,14);
  assert.equal(future[0].id,'nudge-daily-2026-01-01');
  assert.deepEqual(planDailyReminders({mode:'fixed',fixedMinute:0},Date.parse('2026-01-01T23:59:00Z'),()=>0)[0],{id:'nudge-daily-2026-01-02',timestamp:Date.parse('2026-01-02T00:00:00Z')});
 }));
 it('crosses month boundaries with dated identifiers',()=>withZone('UTC',()=>{
  const slots=planDailyReminders({mode:'fixed',fixedMinute:720},Date.parse('2026-01-31T13:00:00Z'),()=>0,4);
  assert.deepEqual(slots.map(slot=>slot.id),['nudge-daily-2026-02-01','nudge-daily-2026-02-02','nudge-daily-2026-02-03']);
 }));
 it('re-rolls a daytime time per day inside the window',()=>withZone('UTC',()=>{
  const now=Date.parse('2026-01-01T00:00:00Z');
  const slots=planDailyReminders({mode:'random',fixedMinute:720},now,lcg(42));
  assert.equal(slots.length,14);
  const minutes=slots.map(slot=>{const date=new Date(slot.timestamp);return date.getUTCHours()*60+date.getUTCMinutes();});
  assert.ok(minutes.every(minute=>minute>=RANDOM_WINDOW_START&&minute<=RANDOM_WINDOW_END));
  assert.ok(new Set(minutes).size>1);
  assert.ok(slots.every((slot,index)=>index===0||slot.timestamp>slots[index-1].timestamp));
  assert.equal(new Set(slots.map(slot=>slot.id)).size,14);
  const late=planDailyReminders({mode:'random',fixedMinute:720},Date.parse('2026-01-01T20:00:00Z'),()=>0.999999);
  assert.equal(late.length,13);
  assert.equal(late[0].id,'nudge-daily-2026-01-02');
 }));
 it('lets the OS normalize a nonexistent clock-change time instead of dropping the day',()=>withZone('America/New_York',()=>{
  const slots=planDailyReminders({mode:'fixed',fixedMinute:150},Date.parse('2026-03-07T17:00:00Z'),()=>0,2);
  assert.deepEqual(slots,[{id:'nudge-daily-2026-03-08',timestamp:Date.parse('2026-03-08T07:30:00Z')}]);
 }));
});