import test from 'node:test';
import assert from 'node:assert/strict';
import { createAIService } from '../ai-service.mjs';
import { defaults, makePlan, focusPlan } from '../planner.mjs';
import { reminderSlot } from '../desktop-reminders.mjs';

test('AI status reflects a successful request and later failure',async()=>{
  let fail=false;
  const ai=createAIService({key:'test-only',fetcher:async()=>fail
    ?new Response('{}',{status:429})
    :new Response(JSON.stringify({choices:[{message:{content:'{"reply":"hello"}'}}]}))});
  assert.equal(ai.status().status,'unchecked');
  assert.equal((await ai.check()).status,'available');
  fail=true;
  const result=await ai.check();
  assert.equal(result.status,'unavailable');
  assert.equal(result.reason,'quota');
  assert.equal((await createAIService().check()).status,'unconfigured');
});

test('connection and malformed response failures remain visible',async()=>{
  const offline=createAIService({key:'test',fetcher:async()=>{throw Error('offline');}});
  assert.equal((await offline.check()).reason,'connection');
  const invalid=createAIService({key:'test',fetcher:async()=>new Response('not json')});
  assert.equal((await invalid.check()).reason,'response');
});

test('a short sleep check-in selects one explained top task',()=>{
  const profile={...defaults,goals:['Sleep','Movement','Balance','Hydration','Stress']};
  const items=focusPlan(makePlan(profile,{sleepHours:5}),{sleepHours:5},profile);
  assert.equal(items.filter(i=>i.priority==='High').length,1);
  assert.equal(items.find(i=>i.top).category,'sleep');
  assert.match(items.find(i=>i.top).reason,/5 hours/);
});

test('desktop reminders require opt-in and use local work hours',()=>{
  const p={...defaults,onboarded:true,reminders:true,desktopReminders:true,timeZone:'UTC'};
  assert.equal(reminderSlot(p,new Date('2026-12-28T10:00:10Z')),'2026-12-28:60');
  assert.equal(reminderSlot({...p,desktopReminders:false},new Date('2026-12-28T10:00:10Z')),null);
  assert.equal(reminderSlot(p,new Date('2026-12-28T17:00:10Z')),null);
});
