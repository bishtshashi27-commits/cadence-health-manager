import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createDatabase, postgresStatement, normalizeConnectionString } from '../database.mjs';

test('Postgres adapter translates application statements', async () => {
  assert.equal(postgresStatement('INSERT OR REPLACE INTO checkins VALUES (?,?,?)'),
    'INSERT INTO checkins (user_id,date,data) VALUES ($1,$2,$3) ON CONFLICT (user_id,date) DO UPDATE SET data=EXCLUDED.data');
  assert.equal(postgresStatement('SELECT data FROM conversations WHERE user_id=? ORDER BY rowid DESC LIMIT 60'),
    'SELECT data FROM conversations WHERE user_id=$1 ORDER BY seq DESC LIMIT 60');
  const statements=[];
  const query=(statement,args)=>{statements.push({statement,args});return Promise.resolve([]);};
  query.transaction=async queries=>Promise.all(queries);
  const db=await createDatabase({connectionString:'postgresql://example.invalid/test',neonFactory:()=>({query,transaction:query.transaction})});
  await db.rows('SELECT data FROM profiles WHERE id=?','example');
  assert.ok(statements.some(x=>x.statement.includes('seq BIGSERIAL')));
  assert.deepEqual(statements.at(-1),{statement:'SELECT data FROM profiles WHERE id=$1',args:['example']});
  await assert.rejects(createDatabase({hosted:true}),/needs a hosted database/);
});

test('shared handler supports the planner workflow and Vercel rewrites', async () => {
  process.env.PHM_DATABASE=':memory:';
  process.env.OPENAI_API_KEY='';
  delete process.env.DATABASE_URL;
  delete process.env.VERCEL;
  const {default:handler}=await import('../api/index.mjs');
  let cookie='';
  async function call(url,data) {
    const req=Readable.from([]);
    Object.assign(req,{url,method:data===undefined?'GET':'POST',headers:{cookie},...(data===undefined?{}:{body:data})});
    const headers={};
    const res={headersSent:false,setHeader(k,v){headers[k]=v;},writeHead(status,h){this.status=status;this.headersSent=true;Object.assign(headers,h);},end(value){this.value=value;}};
    await handler(req,res);
    if(headers['Set-Cookie']) cookie=headers['Set-Cookie'].split(';')[0];
    const result=JSON.parse(res.value);
    return {status:res.status,result};
  }
  const date='2026-12-23';
  assert.equal((await call('/api/index?route=state&date='+date)).result.profile.onboarded,false);
  const profile={name:'Example',workType:'Remote',workStart:'09:00',workEnd:'17:00',sleepTime:'23:00',wakeTime:'07:00',breakMinutes:45,goals:['Sleep']};
  assert.equal((await call('/api/profile?date='+date,profile)).status,200);
  assert.equal((await call('/api/checkin?date='+date,{sleepHours:5,stress:4})).status,200);
  assert.equal((await call('/api/index?group=plan&action=generate&date='+date,{})).status,200);
  let state=(await call('/api/state?date='+date)).result;
  assert.equal(state.plan.items.length,6);
  assert.equal(state.plan.items.find(i=>i.top).category,'sleep');
  const id=state.plan.items[0].id;
  assert.equal((await call('/api/plan/item?date='+date,{id,status:'completed'})).status,200);
  assert.equal((await call('/api/chat?date='+date,{message:'How should I plan breaks?'})).status,200);
  assert.equal((await call('/api/reminder?date='+date,{type:'break',status:'completed'})).status,200);
  assert.equal((await call('/api/insights?date='+date,{})).status,200);
  state=(await call('/api/state?date='+date)).result;
  assert.equal(state.plan.items.find(i=>i.id===id).status,'completed');
  assert.equal(state.messages.length,2);
  assert.equal(state.week.observation.source,'demo');
  assert.equal((await call('/api/delete?date='+date,{})).status,200);
});

test('hosted storage reports fixed diagnostic categories', async () => {
  await assert.rejects(createDatabase({hosted:true}), e=>e.category==='missing_database_url');
  await assert.rejects(createDatabase({connectionString:'not a connection'}), e=>e.category==='invalid_connection_format');
  await assert.rejects(createDatabase({connectionString:'postgresql://example.invalid/test',neonFactory:()=>{throw Error('private detail');}}),
    e=>e.category==='connection_initialization' && !e.message.includes('private detail'));
  await assert.rejects(createDatabase({connectionString:'postgresql://example.invalid/test',neonFactory:()=>({query:()=>[],transaction:async()=>{throw Error('private detail');}})}),
    e=>e.category==='schema_initialization' && !e.message.includes('private detail'));
});
test('accepts copied environment assignments and identifies website links', async () => {
  const uri='postgresql://example.invalid/test';
  assert.equal(normalizeConnectionString('  DATABASE_URL="'+uri+'"  '),uri);
  assert.equal(normalizeConnectionString("'"+uri+"'"),uri);
  await assert.rejects(createDatabase({connectionString:'https://console.neon.tech/app'}),e=>e.category==='website_url_entered');
});

test('reports masked database strings without exposing them', async () => {
  await assert.rejects(createDatabase({connectionString:'postgresql://user:********@example.invalid/db'}),e=>e.category==='masked_connection_string');
});
