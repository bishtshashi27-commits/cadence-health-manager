import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, existsSync, unlinkSync, rmdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
function start(database, mockAI=false) {
  const args=mockAI?['--import','./tests/fixtures/mock-ai.mjs','server.mjs']:['server.mjs'];
  const child=spawn(process.execPath,args,{cwd:root,windowsHide:true,
    env:{...process.env,PORT:'0',PHM_DATABASE:database,OPENAI_API_KEY:mockAI?'test-only':''},stdio:['ignore','pipe','pipe']});
  return new Promise((resolve,reject)=>{
    let output='';
    const timeout=setTimeout(()=>{child.kill();reject(Error('Server startup timed out.'));},15000);
    child.stdout.on('data',chunk=>{
      output+=chunk;const match=output.match(/http:\/\/localhost:(\d+)/);
      if(match){clearTimeout(timeout);resolve({child,url:'http://127.0.0.1:'+match[1]});}
    });
    child.once('error',e=>{clearTimeout(timeout);reject(e);});
    child.once('exit',code=>{clearTimeout(timeout);if(!output.includes('running at')) reject(Error('Server exited: '+code));});
  });
}
async function stop(server) {
  if(!server || server.child.exitCode!==null) return;
  const done=once(server.child,'exit');server.child.kill();await done;
}
test('workspace persists and supports the complete local workflow',async()=>{
  const dir=mkdtempSync(path.join(os.tmpdir(),'phm-test-'));
  const database=path.join(dir,'test.sqlite');
  let server, cookie='';
  const date='2026-12-23';
  async function call(endpoint,data,expected=200) {
    const res=await fetch(server.url+endpoint+'?date='+date,{
      method:data===undefined?'GET':'POST',
      headers:{...(cookie?{Cookie:cookie}:{}),...(data===undefined?{}:{'Content-Type':'application/json'})},
      ...(data===undefined?{}:{body:JSON.stringify(data)})
    });
    if(res.headers.get('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0];
    const value=await res.json();assert.equal(res.status,expected,JSON.stringify(value));return value;
  }
  try {
    server=await start(database);
    assert.equal((await call('/api/state')).profile.onboarded,false);
    const p={name:'Test profile',workType:'Remote',workStart:'08:30',workEnd:'16:30',sleepTime:'23:00',wakeTime:'07:00',breakMinutes:45,goals:['Sleep','Stress'],reminders:true,aiConsent:false,devicePreference:'Manual entry'};
    await call('/api/profile',p);
    await call('/api/checkin',{sleepHours:7.5,stress:4,energy:2,movement:20,breaks:3,balance:'okay'});
    await call('/api/plan/generate',{});
    let s=await call('/api/state');
    assert.equal(s.plan.source,'demo');
    assert.equal(s.plan.items.length,6);
    assert.equal(s.plan.items.find(i=>i.category==='stress').title,'Take a quiet reset');
    const id=s.plan.items[0].id;
    await call('/api/plan/item',{id,status:'completed'});
    await call('/api/plan/item',{id:s.plan.items[1].id,status:'skipped'});
    await call('/api/plan/item',{id:s.plan.items[2].id,time:'14:00'});
    await call('/api/chat',{message:'How can I organise my breaks today?'});
    await call('/api/reminder',{type:'break',status:'snoozed'});
    await call('/api/reminder',{type:'break',status:'completed'});
    await call('/api/practice',{routineId:'desk-mobility',seconds:90,finished:false});
    await call('/api/practice',{routineId:'breath-awareness',seconds:180,finished:true});
    await call('/api/practice',{routineId:'unknown',seconds:1,finished:false},400);
    await call('/api/insights',{});
    await call('/api/checkin',{stress:9},400);
    s=await call('/api/state');
    assert.equal(s.week.summary.completed,1);
    assert.equal(s.week.summary.sleep,7.5);
    assert.equal(s.messages.length,2);
    assert.equal(s.reminders.length,2);
    assert.equal(s.practiceSessions.length,2);
    assert.equal(s.week.practice.workout.seconds,90);
    assert.equal(s.week.practice.meditation.count,1);
    assert.equal(s.week.observation.source,'demo');
    const exported=await call('/api/export');
    assert.equal(exported.checkins.length,1);
    assert.equal(exported.plans.length,1);
    assert.equal(exported.practiceSessions.length,2);
    await stop(server);server=await start(database);
    s=await call('/api/state');
    assert.equal(s.profile.name,'Test profile');
    assert.equal(s.plan.items.find(i=>i.id===id).status,'completed');
    assert.equal(s.practiceSessions.length,2);
    await call('/api/delete',{});
    assert.equal((await call('/api/state')).profile.onboarded,false);
    assert.equal((await call('/api/state')).practiceSessions.length,0);
  } finally {
    await stop(server);
    for(const file of [database,database+'-wal',database+'-shm']) if(existsSync(file)) unlinkSync(file);
    rmdirSync(dir);
  }
});
test('live AI adapter and service fallback use the same saved workspace',async()=>{
  const server=await start(':memory:',true);
  let cookie='';
  async function call(endpoint,data) {
    const res=await fetch(server.url+endpoint+'?date=2026-12-23',{
      method:data===undefined?'GET':'POST',headers:{...(cookie?{Cookie:cookie}:{}),'Content-Type':'application/json'},
      ...(data===undefined?{}:{body:JSON.stringify(data)})
    });
    if (res.headers.get('set-cookie')) cookie=res.headers.get('set-cookie').split(';')[0];
    const value=await res.json();assert.equal(res.status,200,JSON.stringify(value));return value;
  }
  try {
    await call('/api/state');
    await call('/api/profile',{name:'Test',workType:'Hybrid',workStart:'09:00',workEnd:'17:00',
      sleepTime:'23:00',wakeTime:'07:00',breakMinutes:45,goals:[],aiConsent:true});
    await call('/api/checkin',{sleepHours:7});
    await call('/api/plan/generate',{});
    assert.equal((await call('/api/state')).plan.source,'ai');
    await call('/api/chat',{message:'How often should I take a break?'});
    await call('/api/chat',{message:'Simulate outage'});
    const messages=(await call('/api/state')).messages;
    assert.match(messages[1].content,/45 minutes/);
    assert.equal(messages[1].source,'ai');
    assert.equal(messages[3].source,'demo');
    assert.equal(messages[3].fallback,true);
    await call('/api/insights',{});
    assert.equal((await call('/api/state')).week.observation.source,'ai');
  } finally { await stop(server); }
});
