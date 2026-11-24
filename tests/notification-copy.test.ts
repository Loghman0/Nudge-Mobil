import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {checkInCopy,dayPartAt,notificationCopy} from '../src/notification-copy';

const local=(day:number,hour:number)=>new Date(2026,0,day,hour,0,0);

describe('notification copy',()=>{
 it('maps local hours to the three day parts',()=>{
  assert.equal(dayPartAt(local(1,0)),'morning');
  assert.equal(dayPartAt(local(1,11)),'morning');
  assert.equal(dayPartAt(local(1,12)),'afternoon');
  assert.equal(dayPartAt(local(1,17)),'afternoon');
  assert.equal(dayPartAt(local(1,18)),'evening');
  assert.equal(dayPartAt(local(1,23)),'evening');
 });
 it('keeps the question as the body and picks a stable short title',()=>{
  const question={id:'rest-break',prompt:'After a draining day, what do you usually end up doing first?'};
  const first=notificationCopy(question,local(5,9));
  assert.equal(first.body,question.prompt);
  assert.ok(first.title.length>0&&first.title.length<=40);
  assert.deepEqual(notificationCopy(question,local(5,10)),first);
  assert.notEqual(notificationCopy(question,local(5,19)).title,first.title);
 });
 it('never repeats a title inside a 14-day window for the same day part',()=>{
  const question={id:'rest-break',prompt:'Question?'};
  for(const hour of [9,15,20]){
   const titles=Array.from({length:14},(_,index)=>notificationCopy(question,local(1+index,hour)).title);
   assert.equal(new Set(titles).size,titles.length);
  }
 });
 it('honours a recent-title safety net',()=>{
  const question={id:'rest-break',prompt:'Question?'};
  const picked=notificationCopy(question,local(3,9));
  const avoided=notificationCopy(question,local(3,9),'en',[picked.title]);
  assert.notEqual(avoided.title,picked.title);
 });
 it('gives check-ins their own deterministic copy',()=>{
  const copy=checkInCopy('Should I move to Lisbon?',local(4,9));
  assert.equal(copy.body,'Should I move to Lisbon?');
  assert.deepEqual(checkInCopy('Should I move to Lisbon?',local(4,9)),copy);
 });
});
