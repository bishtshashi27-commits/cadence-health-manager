import test from 'node:test';
import assert from 'node:assert/strict';
import { practices, practiceSeconds } from '../public/practices.js';

test('guided sessions have unique ids and usable steps',()=>{
  assert.equal(new Set(practices.map(p=>p.id)).size,practices.length);
  for(const type of ['workout','meditation']) assert.ok(practices.some(p=>p.type===type));
  for(const p of practices) {
    assert.ok(p.steps.length>0);
    assert.ok(p.steps.every(s=>s.title && s.cue && Number.isInteger(s.seconds) && s.seconds>0));
    assert.equal(practiceSeconds(p),p.steps.reduce((sum,s)=>sum+s.seconds,0));
  }
});
