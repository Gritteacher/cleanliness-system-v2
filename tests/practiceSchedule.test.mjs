import test from 'node:test';
import assert from 'node:assert/strict';
import { practiceSchedule, practiceDefaultDate, practiceDays, PRACTICE_TEAMS } from '../src/utils/practiceSchedule.js';
test('all five colors have distinct IDs', () => assert.equal(new Set(PRACTICE_TEAMS.map(t => t.id)).size, 5));
test('weekday cutoff changes on 16 November', () => {
  assert.equal(practiceSchedule('2026-11-02').end,'19:00');
  assert.equal(practiceSchedule('2026-11-13').end,'19:00');
  assert.equal(practiceSchedule('2026-11-16').end,'20:00');
  assert.equal(practiceSchedule('2026-11-30').end,'20:00');
});
test('weekends override both periods', () => {
  for(const date of ['2026-11-08','2026-11-14','2026-11-15','2026-11-21','2026-11-22','2026-11-28','2026-11-29']) {
    assert.equal(practiceSchedule(date).start,'08:00'); assert.equal(practiceSchedule(date).end,'16:00');
  }
});
test('7 November is closed and range enforced', () => {
  for(const date of ['2026-11-07','2026-11-01','2026-12-01','2026-11-31','',null]) assert.equal(practiceSchedule(date).enabled,false);
});
test('28 required days, 140 expected color/day reports', () => {
  const days=Array.from({length:30},(_,i)=>`2026-11-${String(i+1).padStart(2,'0')}`).filter(d=>practiceSchedule(d).enabled);
  assert.equal(days.length,28); assert.equal(days.length*PRACTICE_TEAMS.length,140);
});
test('default date is in reporting period', () => {
  assert.equal(practiceDefaultDate('2026-10-28'),'2026-11-02');assert.equal(practiceDefaultDate('2026-11-14'),'2026-11-14');assert.equal(practiceDefaultDate('2026-12-01'),'2026-12-02');
});
test('December evening duties end at 18:00 and teachers have no fixed roster requirement',()=>{
 for(const day of ['02','03','04','08'])assert.deepEqual(practiceSchedule(`2026-12-${day}`),{enabled:true,start:null,end:'18:00',label:'สิ้นสุด 18.00 น.'});
});
test('7 December is a Monday exception with 08:00–16:00 duty',()=>{
 assert.deepEqual(practiceSchedule('2026-12-07'),{enabled:true,start:'08:00',end:'16:00',label:'08.00–16.00 น.'});
 for(const day of ['01','05','06','09','31'])assert.equal(practiceSchedule(`2026-12-${day}`).enabled,false);
});
test('cross-month summaries count only the 33 approved duty days; default skips gaps',()=>{
 assert.equal(practiceDays().length,33);assert.equal(practiceDays().length*PRACTICE_TEAMS.length,165);
 assert.deepEqual(practiceDays('2026-11-30','2026-12-08'),['2026-11-30','2026-12-02','2026-12-03','2026-12-04','2026-12-07','2026-12-08']);
 assert.equal(practiceDefaultDate('2026-12-05'),'2026-12-07');assert.equal(practiceDefaultDate('2026-12-10'),'2026-12-08');
});
