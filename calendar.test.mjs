import test from 'node:test';
import assert from 'node:assert/strict';
import { importCalendar } from '../public/calendar-import.js';
import { fitCalendar } from '../planner.mjs';

test('imports only busy intervals and expands simple weekly events', () => {
  const file = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT','UID:one','DTSTART:20261228T090000','DTEND:20261228T100000','SUMMARY:Private meeting','END:VEVENT',
    'BEGIN:VEVENT','UID:two','DTSTART:20261228T110000','DTEND:20261228T113000','RRULE:FREQ=WEEKLY;COUNT=3','END:VEVENT',
    'BEGIN:VEVENT','UID:three','DTSTART:20261228T120000','DTEND:20261228T130000','TRANSP:TRANSPARENT','END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');
  const result=importCalendar(file,'2026-12-28');
  assert.deepEqual(result.days['2026-12-28'],[{start:540,end:600},{start:660,end:690}]);
  assert.deepEqual(result.days['2027-01-04'],[{start:660,end:690}]);
  assert.equal(result.skipped,0);
  assert.ok(!JSON.stringify(result).includes('Private'));
});

test('unsupported recurrence is reported and plans avoid busy periods', () => {
  const result=importCalendar('BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:20261228T090000\nDTEND:20261228T100000\nRRULE:FREQ=MONTHLY\nEND:VEVENT\nEND:VCALENDAR','2026-12-28');
  assert.equal(result.skipped,1);
  const items=fitCalendar([{category:'break',time:'09:30',status:'pending'}],[{start:540,end:600}],{workStart:'09:00',workEnd:'11:00'});
  assert.equal(items[0].time,'10:00');
});
