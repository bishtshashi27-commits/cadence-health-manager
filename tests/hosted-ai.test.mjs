import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import './fixtures/mock-ai.mjs';

test('shared handler uses consented AI and labels an outage fallback', async () => {
  process.env.PHM_DATABASE=':memory:';
  process.env.OPENAI_API_KEY='test-only';
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL;
  const {handleRequest}=await import('../app-server.mjs');
  let cookie='';
  async function call(path,body) {
    const req=Readable.from(body===undefined?[]:[JSON.stringify(body)]);
    Object.assign(req,{url:path+'?date=2026-12-23',method:body===undefined?'GET':'POST',headers:{cookie}});
    const headers={};
    const res={headersSent:false,setHeader(k,v){headers[k]=v;},writeHead(status){this.status=status;this.headersSent=true;},end(value){this.value=value;}};
    await handleRequest(req,res);
    if(headers['Set-Cookie']) cookie=headers['Set-Cookie'].split(';')[0];
    const value=JSON.parse(res.value);
    assert.equal(res.status,200,JSON.stringify(value));
    return value;
  }
  await call('/api/state');
  await call('/api/profile',{name:'Example',workType:'Hybrid',workStart:'09:00',workEnd:'17:00',sleepTime:'23:00',wakeTime:'07:00',breakMinutes:45,goals:[],aiConsent:true});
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
});
