import { randomUUID } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { categories, defaults, validateProfile, validateCheckin, makePlan, weeklySummary, demoReply, minutes, fitCalendar, focusPlan } from './planner.mjs';
import { deviceStatuses } from './integrations.mjs';
import { practices, practiceSeconds } from './public/practices.js';
import { createAIService } from './ai-service.mjs';
import { desktopAvailable, reminderSlot, showDesktopReminder } from './desktop-reminders.mjs';
import { createDatabase, StorageError } from './database.mjs';
const root=path.dirname(fileURLToPath(import.meta.url));
if(existsSync(path.join(root,'.env'))) process.loadEnvFile(path.join(root,'.env'));
const hosted=!!process.env.VERCEL;
let storePromise;
async function store() {
  if(!storePromise) storePromise=createDatabase({
    databasePath:process.env.PHM_DATABASE || path.join(root,'data','health.sqlite'),
    connectionString:process.env.DATABASE_URL,hosted
  }).catch(e=>{storePromise=null;throw e;});
  return storePromise;
}
async function rows(sql,...args) {
  try {return await (await store()).rows(sql,...args);}
  catch(e) {
    const failure=e instanceof StorageError ? e : new StorageError('query_failed');
    console.error('Cadence storage failure: '+failure.category);
    throw failure;
  }
}
const all=async(sql,...args)=>(await rows(sql,...args)).map(parse);
const one=async(sql,...args)=>parse((await rows(sql,...args))[0]);
const run=async(sql,...args)=>rows(sql,...args);
const parse = row => row ? JSON.parse(row.data) : null;
const encode = JSON.stringify;
const today = () => new Date().toISOString().slice(0,10);
function validDate(d) {
  if (typeof d !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(Date.parse(d)) || new Date(d).toISOString().slice(0,10) !== d) throw Error('Enter a valid date.');
  return d;
}
function weekStart(d) {
  const x = new Date(d + 'T12:00:00Z');
  x.setUTCDate(x.getUTCDate() - (x.getUTCDay()+6)%7);
  return x.toISOString().slice(0,10);
}
function addDays(d,n) { const x = new Date(d+'T12:00:00Z'); x.setUTCDate(x.getUTCDate()+n); return x.toISOString().slice(0,10); }
async function getProfile(id) { return (await one('SELECT data FROM profiles WHERE id=?', id)) || {...defaults}; }
async function getCheckin(id,d) { return (await one('SELECT data FROM checkins WHERE user_id=? AND date=?', id,d)); }
async function getPlan(id,d) { return (await one('SELECT data FROM plans WHERE user_id=? AND date=?', id,d)); }
async function getCalendar(id) { return (await one('SELECT data FROM calendar_imports WHERE user_id=?',id)); }
async function calendarStatus(id,d) {
  const c=(await getCalendar(id));
  return c ? {importedAt:c.importedAt,from:c.from,through:c.through,skipped:c.skipped,blocks:c.days[d] || []} : null;
}
async function recentCheckins(id,d) {
  return (await all('SELECT data FROM checkins WHERE user_id=? AND date < ? ORDER BY date DESC LIMIT 7',id,d));
}
async function invalidateInsights(id,d) {
  (await run('DELETE FROM insights WHERE user_id=? AND week=?',id,weekStart(d)));
}
async function getWeek(id,d) {
  const start = weekStart(d), end = addDays(start,6);
  const checkins = (await all('SELECT data FROM checkins WHERE user_id=? AND date BETWEEN ? AND ? ORDER BY date', id,start,end));
  const plans = (await all('SELECT data FROM plans WHERE user_id=? AND date BETWEEN ? AND ? ORDER BY date', id,start,end));
  const reminders = (await all('SELECT data FROM reminders WHERE user_id=?',id)).filter(r => r.date >= start && r.date <= end);
  const sessions = (await all('SELECT data FROM practice_sessions WHERE user_id=? AND date BETWEEN ? AND ? ORDER BY date',id,start,end));
  const summary = weeklySummary(checkins,plans,reminders);
  const practice = Object.fromEntries(['workout','meditation'].map(type=>{
    const entries=sessions.filter(s=>s.type===type);
    return [type,{count:entries.length,seconds:entries.reduce((n,s)=>n+s.seconds,0)}];
  }));
  return {start, end, checkins, plans, summary, practice,
    observation:(await one('SELECT data FROM insights WHERE user_id=? AND week=?',id,start))};
}
async function session(req,res) {
  const cookie = (req.headers.cookie || '').split(';').map(v=>v.trim()).find(v=>v.startsWith('phm_session='))?.slice(12);
  if (cookie && (await one('SELECT data FROM profiles WHERE id=?',cookie))) return cookie;
  const id = randomUUID();
  (await run('INSERT INTO profiles(id,data) VALUES (?,?)',id,encode(defaults)));
  res.setHeader('Set-Cookie','phm_session='+id+'; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000');
  return id;
}
async function body(req) {
  if ('body' in req) {
    let value;
    try { value=req.body; } catch { throw Error('Invalid request data.'); }
    if (value !== undefined) {
      const text=Buffer.isBuffer(value) ? value.toString('utf8') : typeof value==='string' ? value : JSON.stringify(value);
      if (text.length>32000) throw Error('Request is too large.');
      try { return JSON.parse(text); } catch { throw Error('Invalid request data.'); }
    }
  }
  let s = '';
  for await (const chunk of req) {
    s += chunk;
    if (s.length > 32000) throw Error('Request is too large.');
  }
  try { return s ? JSON.parse(s) : {}; } catch { throw Error('Invalid request data.'); }
}
function json(res,status,data) {
  res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
  res.end(encode(data));
}
const aiService=createAIService({key:process.env.OPENAI_API_KEY || '',model:process.env.OPENAI_MODEL || 'gpt-6-luna'});
const askAI=aiService.ask;
const chatRequests=new Map();
const desktopFailures=new Set();
function aiContext(profile, checkin, week) {
  const {workType,workStart,workEnd,sleepTime,wakeTime,breakMinutes,goals} = profile;
  return {profile:{workType,workStart,workEnd,sleepTime,wakeTime,breakMinutes,goals},checkin,weekly:week?.summary};
}
async function api(req,res,url) {
  const id = (await session(req,res));
  const d = validDate(url.searchParams.get('date') || today());
  const p = (await getProfile(id));
  if (req.method === 'GET' && url.pathname === '/api/state') {
    return json(res,200,{profile:p,checkin:(await getCheckin(id,d)),plan:(await getPlan(id,d)),week:(await getWeek(id,d)),
      reminders:(await all('SELECT data FROM reminders WHERE user_id=? ORDER BY rowid DESC LIMIT 50',id)),
      practiceSessions:(await all('SELECT data FROM practice_sessions WHERE user_id=? ORDER BY rowid DESC LIMIT 100',id)),
      messages:(await all('SELECT data FROM conversations WHERE user_id=? ORDER BY rowid DESC LIMIT 60',id)).reverse(),
      aiAvailable:aiService.status().status==='available',aiStatus:aiService.status(),
      hostedDemo:hosted,desktopAvailable:desktopAvailable && !hosted,desktopFailed:desktopFailures.has(id),devices:deviceStatuses(),calendar:(await calendarStatus(id,d))});
  }
  if (req.method === 'GET' && url.pathname === '/api/export') {
    const data = {profile:p,checkins:(await all('SELECT data FROM checkins WHERE user_id=?',id)),
      plans:(await all('SELECT data FROM plans WHERE user_id=?',id)),reminders:(await all('SELECT data FROM reminders WHERE user_id=?',id)),
      conversations:(await all('SELECT data FROM conversations WHERE user_id=?',id)),insights:(await all('SELECT data FROM insights WHERE user_id=?',id)),
      practiceSessions:(await all('SELECT data FROM practice_sessions WHERE user_id=?',id)),calendar:(await getCalendar(id))};
    return json(res,200,data);
  }
  if (req.method !== 'POST') return json(res,404,{error:'Not found.'});
  const b = await body(req);
  if (url.pathname === '/api/ai/check') {
    return json(res,200,await aiService.check());
  } else if (url.pathname === '/api/profile') {
    const profile = validateProfile(b);
    (await run('UPDATE profiles SET data=? WHERE id=?',encode(profile),id));
  } else if (url.pathname === '/api/checkin') {
    const checkin = {date:d,...validateCheckin(b)};
    (await run('INSERT OR REPLACE INTO checkins VALUES (?,?,?)',id,d,encode(checkin)));
    (await invalidateInsights(id,d));
  } else if (url.pathname === '/api/plan/generate') {
    if (!p.onboarded) throw Error('Complete your profile first.');
    const checkin = (await getCheckin(id,d)) || {};
    const recent = (await all('SELECT data FROM plans WHERE user_id=? ORDER BY date DESC LIMIT 7',id)).flatMap(x=>x.items);
    const history = (await recentCheckins(id,d));
    let items = makePlan(p,checkin,recent,history), source = 'demo', fallback = false;
    if (aiService.configured && p.aiConsent) {
      try {
        const result = await askAI('Return {"items":[{"category":"break|sleep|movement|stress|nutrition|balance","title":"short activity","time":"HH:MM","reason":"one short sentence","priority":"High|Medium|Low"}]}. Include exactly one of each category, six total. Schedule work activities within work hours, sleep before bedtime.', {...aiContext(p,checkin),history,suggested:items,feedback:recent.filter(i=>i.status!=='pending').map(({category,status})=>({category,status}))});
        if (!Array.isArray(result.items) || result.items.length !== 6 || new Set(result.items.map(i=>i.category)).size !== 6 || result.items.some(i=>!categories.includes(i.category) || !Number.isFinite(minutes(i.time)) || !['High','Medium','Low'].includes(i.priority) || typeof i.title!=='string' || typeof i.reason!=='string' || !i.title.trim() || !i.reason.trim() || (i.category !== 'sleep' && (minutes(i.time)<minutes(p.workStart) || minutes(i.time)>minutes(p.workEnd))))) throw Error('Invalid AI response.');
        items = result.items.map((i,n)=>({category:i.category,title:i.title.slice(0,80),time:i.time,reason:i.reason.slice(0,220),priority:i.priority,id:String(n+1),status:'pending'})).sort((a,b)=>a.time.localeCompare(b.time));
        source = 'ai';
      } catch { aiService.invalid(); source = 'demo'; fallback = true; }
    }
    const blocks=(await getCalendar(id))?.days[d] || [];
    if (blocks.length) items=fitCalendar(items,blocks,p);
    items=focusPlan(items,checkin,p);
    (await run('INSERT OR REPLACE INTO plans VALUES (?,?,?)',id,d,encode({date:d,items,source,fallback,calendarAdjusted:blocks.length>0})));
    (await invalidateInsights(id,d));
  } else if (url.pathname === '/api/calendar/import') {
    if (!b.days || typeof b.days!=='object' || Array.isArray(b.days)) throw Error('Invalid calendar import.');
    const days={}; let total=0;
    for (const [key,blocks] of Object.entries(b.days)) {
      validDate(key);
      if (key<d || key>addDays(d,30) || !Array.isArray(blocks)) throw Error('Import must cover the next 31 days.');
      days[key]=blocks.map(block=>{
        if (!Number.isInteger(block.start) || !Number.isInteger(block.end) || block.start<0 || block.end>1440 || block.start>=block.end) throw Error('Invalid busy time.');
        return {start:block.start,end:block.end};
      });
      total+=blocks.length;
    }
    if (total>1000) throw Error('Calendar contains too many busy periods.');
    const skipped=Number(b.skipped || 0);
    if (!Number.isInteger(skipped) || skipped<0 || skipped>100000) throw Error('Invalid import summary.');
    (await run('INSERT OR REPLACE INTO calendar_imports VALUES (?,?)',id,encode({from:d,through:addDays(d,30),days,skipped,importedAt:new Date().toISOString()})));
  } else if (url.pathname === '/api/calendar/clear') {
    (await run('DELETE FROM calendar_imports WHERE user_id=?',id));
  } else if (url.pathname === '/api/plan/item') {
    const plan = (await getPlan(id,d));
    const item = plan?.items.find(i=>i.id===b.id);
    if (!item) throw Error('Activity not found.');
    if (b.status != null) {
      if (!['pending','completed','skipped'].includes(b.status)) throw Error('Invalid activity status.');
      item.status = b.status;
    }
    if (b.time != null) {
      if (!Number.isFinite(minutes(b.time))) throw Error('Enter a valid time.');
      item.time = b.time; item.status = 'pending';
    }
    plan.items.sort((a,b)=>a.time.localeCompare(b.time));
    plan.items=focusPlan(plan.items,(await getCheckin(id,d)) || {},p);
    (await run('UPDATE plans SET data=? WHERE user_id=? AND date=?',encode(plan),id,d));
    (await invalidateInsights(id,d));
  } else if (url.pathname === '/api/chat') {
    if (typeof b.message !== 'string' || !b.message.trim() || b.message.length > 1000) throw Error('Enter a message up to 1,000 characters.');
    const requestId=typeof b.requestId==='string' && /^[a-f0-9-]{36}$/i.test(b.requestId)?b.requestId:null;
    const requestKey=requestId?id+':'+requestId:null;
    if (requestId && (await all('SELECT data FROM conversations WHERE user_id=? ORDER BY rowid DESC LIMIT 60',id)).some(m=>m.requestId===requestId)) return json(res,200,{ok:true});
    if (requestKey && chatRequests.has(requestKey)) {await chatRequests.get(requestKey);return json(res,200,{ok:true});}
    const task=(async()=>{
    const week = (await getWeek(id,d)), checkin = (await getCheckin(id,d)), plan = (await getPlan(id,d));
    let reply = demoReply(b.message,p,checkin,plan,week.summary), source = 'demo', fallback = false;
    if (aiService.configured && p.aiConsent) {
      try {
        const history = (await all('SELECT data FROM conversations WHERE user_id=? ORDER BY rowid DESC LIMIT 8',id)).reverse().map(({role,content})=>({role,content}));
        const r = await askAI('Return {"reply":"brief helpful response"}. Suggest changes in text only. Never claim to have changed a plan.', {...aiContext(p,checkin,week),recentCheckins:(await recentCheckins(id,d)),plan:plan?.items,history,message:b.message});
        if (typeof r.reply !== 'string' || !r.reply.trim()) throw Error('Invalid response.');
        reply = r.reply.slice(0,1800); source = 'ai';
      } catch { aiService.invalid(); source = 'demo'; fallback = true; }
    }
    for (const msg of [{role:'user',content:b.message.trim()},{role:'assistant',content:reply,source,fallback}]) {
      (await run('INSERT INTO conversations VALUES (?,?,?)',randomUUID(),id,encode({...msg,requestId,timestamp:new Date().toISOString()})));
    }
    })();
    if(requestKey) chatRequests.set(requestKey,task);
    try {await task;} finally {if(requestKey) chatRequests.delete(requestKey);}
  } else if (url.pathname === '/api/insights') {
    const week = (await getWeek(id,d));
    let observations = week.summary.observations, source = 'demo', fallback = false;
    if (aiService.configured && p.aiConsent && observations.length) {
      try {
        const r = await askAI('Return {"observations":["short observation"]}. Give at most four observations grounded only in supplied data. Note sparse data.', {summary:week.summary,checkins:week.checkins});
        if (!Array.isArray(r.observations) || r.observations.some(x=>typeof x!=='string')) throw Error('Invalid response.');
        observations = r.observations.slice(0,4).map(x=>x.slice(0,250)); source = 'ai';
      } catch { aiService.invalid(); source = 'demo'; fallback = true; }
    }
    (await run('INSERT OR REPLACE INTO insights VALUES (?,?,?)',id,week.start,encode({week:week.start,observations,source,fallback})));
  } else if (url.pathname === '/api/practice') {
    const routine=practices.find(r=>r.id===b.routineId);
    if (!routine || !Number.isInteger(b.seconds) || b.seconds<1 || b.seconds>practiceSeconds(routine) || typeof b.finished!=='boolean') throw Error('Enter a valid practice session.');
    const entry={date:d,routineId:routine.id,type:routine.type,seconds:b.seconds,finished:b.finished,at:new Date().toISOString()};
    (await run('INSERT INTO practice_sessions VALUES (?,?,?,?)',randomUUID(),id,d,encode(entry)));
    (await invalidateInsights(id,d));
  } else if (url.pathname === '/api/reminder') {
    if (!['completed','dismissed','snoozed'].includes(b.status)) throw Error('Invalid reminder action.');
    if (typeof b.type !== 'string' || !['break','movement'].includes(b.type)) throw Error('Invalid reminder type.');
    (await run('INSERT INTO reminders VALUES (?,?,?)',randomUUID(),id,encode({date:d,type:b.type,status:b.status,at:new Date().toISOString()})));
    (await invalidateInsights(id,d));
  } else if (url.pathname === '/api/delete') {
    for (const table of ['checkins','plans','reminders','conversations','insights','practice_sessions','calendar_imports']) (await run('DELETE FROM '+table+' WHERE user_id=?',id));
    (await run('DELETE FROM desktop_reminder_log WHERE user_id=?',id));
    desktopFailures.delete(id);
    (await run('DELETE FROM profiles WHERE id=?',id));
    res.setHeader('Set-Cookie','phm_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0');
  } else return json(res,404,{error:'Not found.'});
  return json(res,200,{ok:true});
}

export function startDesktopReminders() {
  if(hosted || !desktopAvailable) return;
  const notifying=new Set();
  const timer=setInterval(async()=>{
    try {
      for(const row of await rows('SELECT id,data FROM profiles')) {
        const slot=reminderSlot(JSON.parse(row.data));
        if(!slot || notifying.has(row.id) || (await rows('SELECT 1 FROM desktop_reminder_log WHERE user_id=? AND slot=?',row.id,slot)).length) continue;
        notifying.add(row.id);
        showDesktopReminder().then(async()=>{
          if(await one('SELECT data FROM profiles WHERE id=?',row.id))
            await run('INSERT OR IGNORE INTO desktop_reminder_log VALUES (?,?)',row.id,slot);
          desktopFailures.delete(row.id);
        }).catch(()=>desktopFailures.add(row.id)).finally(()=>notifying.delete(row.id));
      }
    } catch {}
  },20000);
  timer.unref();
}
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
export async function handleRequest(req,res) {
  try {
    const url=new URL(req.url,'http://localhost');
    if(url.pathname.startsWith('/api/')) return await api(req,res,url);
    const name=url.pathname==='/'?'index.html':url.pathname.slice(1);
    if(!['index.html','app.js','practices.js','calendar-import.js','styles.css','mark.svg'].includes(name)) {res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':types[path.extname(name)] || 'application/octet-stream'});
    res.end(readFileSync(path.join(root,'public',name)));
  } catch(e) {
    if(!res.headersSent) json(res,e.message?.includes('storage') || e.message?.includes('hosted database')?503:400,{error:e.message || 'Unable to complete request.'});
  }
}
