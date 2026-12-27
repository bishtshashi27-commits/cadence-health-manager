import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, defaults, validateProfile, validateCheckin, makePlan, weeklySummary, demoReply } from '../planner.mjs';

const profile = validateProfile({...defaults,name:'Alex',devicePreference:'Interested in future connections'});

test('profile and check-in validation preserve optional data', () => {
  assert.equal(profile.onboarded,true);
  assert.equal(profile.devicePreference,'Interested in future connections');
  assert.throws(()=>validateProfile({...profile,workEnd:'08:00'}));
  assert.throws(()=>validateCheckin({stress:7}));
  assert.deepEqual(validateCheckin({sleepHours:'6.5',stress:'4',movement:'',balance:'okay'}),{sleepHours:6.5,stress:4,balance:'okay'});
});
test('plans use the schedule, priorities, check-in and feedback', () => {
  const items=makePlan(profile,{stress:4,energy:2},[{category:'movement',status:'skipped'}]);
  assert.equal(items.length,6);
  assert.deepEqual([...items.map(i=>i.category)].sort(),[...categories].sort());
  assert.equal(items.find(i=>i.category==='stress').title,'Take a quiet reset');
  assert.equal(items.find(i=>i.category==='movement').priority,'Low');
  assert.equal(items.find(i=>i.category==='movement').title,'Try a gentle stretch');
  assert.ok(items.every(i=>i.status==='pending'));
  assert.equal(makePlan({...profile,sleepTime:'00:15'}).find(i=>i.category==='sleep').time,'23:45');
  assert.equal(makePlan(profile,{},[],[{stress:4,sleepHours:6}]).find(i=>i.category==='stress').title,'Take a quiet reset');
  assert.equal(makePlan(profile,{stress:1},[],[{stress:4}]).find(i=>i.category==='stress').title,'Take a mindful pause');
});
test('weekly summaries use logged values only', () => {
  const result=weeklySummary([{date:'2026-12-21',sleepHours:7,stress:2},{date:'2026-12-22',stress:4}], [{items:[{status:'completed'},{status:'pending'}]}], []);
  assert.equal(result.sleep,7);
  assert.equal(result.stress,3);
  assert.equal(result.movement,null);
  assert.equal(result.completed,1);
  assert.equal(weeklySummary([],[],[]).observations.length,0);
  assert.match(demoReply('What patterns this week?',profile,{},null,result),/7 hours/);
});
