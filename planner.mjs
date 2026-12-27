import { devicePreferences } from './integrations.mjs';
export const categories = ['break', 'sleep', 'movement', 'stress', 'nutrition', 'balance'];
export const defaults = {
  name: '', workType: 'Hybrid', workStart: '09:00', workEnd: '17:00',
  sleepTime: '23:00', wakeTime: '07:00', breakMinutes: 60,
  goals: ['Balance', 'Movement'], reminders: false, desktopReminders:false, aiConsent: false,
  devicePreference: 'Manual entry', onboarded: false
};
export const goals = ['Balance', 'Movement', 'Sleep', 'Stress', 'Hydration', 'Meals'];
export function minutes(time) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || '')) return NaN;
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
export function clock(n) {
  n = Math.max(0, Math.min(1439, Math.round(n)));
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
}
// Keep calendar details out of plans. Only busy intervals are needed here.
export function fitCalendar(items, blocks, profile) {
  const start=minutes(profile.workStart), end=minutes(profile.workEnd), occupied=blocks.map(b=>({...b}));
  return items.map(item=>{
    if (item.category==='sleep') return item;
    const preferred=Math.max(start,Math.min(end-10,minutes(item.time)));
    const candidates=[];
    for (let t=start;t+10<=end;t+=5) candidates.push(t);
    candidates.sort((a,b)=>Math.abs(a-preferred)-Math.abs(b-preferred));
    const free=candidates.find(t=>occupied.every(b=>t+10<=b.start || t>=b.end));
    if (free===undefined) return {...item,status:'skipped',reason:'No free 10-minute slot was found in your imported work calendar.'};
    occupied.push({start:free,end:free+10});
    return {...item,time:clock(free)};
  }).sort((a,b)=>a.time.localeCompare(b.time));
}
export function focusPlan(items, checkin={}, profile={}) {
  const active=items.filter(i=>i.status==='pending');
  const preferred=checkin.sleepHours!=null && checkin.sleepHours<7 ? 'sleep'
    : checkin.stress>=4 ? 'stress'
    : checkin.energy!=null && checkin.energy<=2 ? 'movement'
    : profile.goals?.includes('Sleep') ? 'sleep' : 'break';
  const top=active.find(i=>i.category===preferred) || active[0];
  return items.map(i=>{
    const isTop=i===top;
    let reason=i.reason, title=i.title;
    if(isTop && i.category==='sleep' && checkin.sleepHours!=null && checkin.sleepHours<7)
      {title='Start your evening wind-down';reason='You logged '+checkin.sleepHours+' hours of sleep. Make room for your usual wind-down tonight.';}
    else if(isTop && i.category==='stress' && checkin.stress>=4)
      reason='You reported higher stress today. A short, quiet pause may help you reset.';
    return {...i,title,reason,top:isTop,priority:isTop?'High':i.priority==='High'?'Medium':i.priority};
  });
}
export function validateProfile(p) {
  if (typeof p.name !== 'string' || !p.name.trim() || p.name.trim().length > 60) throw Error('Enter a name of up to 60 characters.');
  if (!['Office', 'Remote', 'Hybrid'].includes(p.workType)) throw Error('Choose a work type.');
  for (const key of ['workStart', 'workEnd', 'sleepTime', 'wakeTime']) if (!Number.isFinite(minutes(p[key]))) throw Error('Enter valid times.');
  if (minutes(p.workEnd) <= minutes(p.workStart)) throw Error('Work end must be after work start on the same day.');
  if (![30, 45, 60, 90, 120].includes(Number(p.breakMinutes))) throw Error('Choose a valid break interval.');
  if (!Array.isArray(p.goals) || p.goals.some(g => !goals.includes(g))) throw Error('Choose valid wellness priorities.');
  let timeZone;
  if(p.timeZone) {
    try {new Intl.DateTimeFormat('en',{timeZone:p.timeZone}).format();timeZone=p.timeZone;}
    catch {throw Error('Choose a valid time zone.');}
  }
  return {
    ...defaults, name: p.name.trim(), workType: p.workType, workStart: p.workStart,
    workEnd: p.workEnd, sleepTime: p.sleepTime, wakeTime: p.wakeTime,
    breakMinutes: Number(p.breakMinutes), goals: [...new Set(p.goals)],
    reminders: !!p.reminders, desktopReminders:!!p.desktopReminders, timeZone, aiConsent: !!p.aiConsent, onboarded: true,
    devicePreference: devicePreferences.includes(p.devicePreference) ? p.devicePreference : 'Manual entry'
  };
}
export function validateCheckin(c) {
  const result = {};
  for (const [key, max] of [['sleepHours', 24], ['sleepQuality', 5], ['stress', 5], ['energy', 5], ['movement', 1440], ['breaks', 100]]) {
    const v = c[key];
    if (v === '' || v == null) continue;
    const n = Number(v);
    const min = ['sleepQuality', 'stress', 'energy'].includes(key) ? 1 : 0;
    if (!Number.isFinite(n) || n < min || n > max || (key !== 'sleepHours' && !Number.isInteger(n))) throw Error('Check the value for ' + key + '.');
    result[key] = n;
  }
  for (const key of ['meals', 'hydration', 'balance']) {
    if (c[key] == null || c[key] === '') continue;
    if (!['low', 'okay', 'good'].includes(c[key])) throw Error('Choose a valid check-in option.');
    result[key] = c[key];
  }
  if (!Object.keys(result).length) throw Error('Add at least one check-in value.');
  return result;
}
export function makePlan(profile, checkin = {}, feedback = [], history = []) {
  const start = minutes(profile.workStart), end = minutes(profile.workEnd);
  const span = end - start;
  const recentStress = history.find(c => c.stress != null)?.stress;
  const recentSleep = history.find(c => c.sleepHours != null)?.sleepHours;
  const highStress = (checkin.stress ?? recentStress) >= 4;
  const sleepHours = checkin.sleepHours ?? recentSleep;
  const lowEnergy = (checkin.energy != null && checkin.energy <= 2) || (sleepHours != null && sleepHours < 7);
  const disliked = new Set(feedback.filter(f => f.status === 'skipped').map(f => f.category));
  const items = [
    {category: 'break', title: 'Take a screen break', time: clock(start + Math.min(profile.breakMinutes, span * .25)), reason: 'Step away from your screen and give your attention a reset.', priority: 'High'},
    {category: 'movement', title: lowEnergy ? 'Try a gentle stretch' : 'Move and stretch', time: clock(start + span * .4), reason: 'A short movement break can ease the strain of sitting.', priority: 'Medium'},
    {category: 'nutrition', title: 'Pause for a meal and water', time: clock(start + span * .52), reason: 'Make room for a meal and a drink during your workday.', priority: 'High'},
    {category: 'stress', title: highStress ? 'Take a quiet reset' : 'Take a mindful pause', time: clock(start + span * .72), reason: highStress ? (checkin.stress != null ? 'You reported higher stress. Try a brief, quiet pause.' : 'A recent check-in reported higher stress. Try a brief, quiet pause.') : 'Pause for a few comfortable breaths before returning to work.', priority: highStress ? 'High' : 'Medium'},
    {category: 'balance', title: 'Wrap up your workday', time: clock(end), reason: 'Note your next steps and set a clear boundary for finishing work.', priority: 'Medium'},
    {category: 'sleep', title: 'Begin your wind-down', time: clock((minutes(profile.sleepTime) - 30 + 1440) % 1440), reason: 'Give yourself a little quiet time before your usual bedtime.', priority: 'Medium'}
  ];
  for (const item of items) {
    if (profile.goals.includes(({break:'Balance', movement:'Movement', nutrition:'Hydration', stress:'Stress', balance:'Balance', sleep:'Sleep'})[item.category])) item.priority = 'High';
    if (disliked.has(item.category)) item.priority = 'Low';
  }
  return items.sort((a,b) => a.time.localeCompare(b.time)).map((i, n) => ({...i, id: String(n + 1), status:'pending'}));
}
export function weeklySummary(checkins, plans, reminderEvents) {
  const avg = key => {
    const values = checkins.map(c => c[key]).filter(v => typeof v === 'number');
    return values.length ? Math.round(values.reduce((a,b) => a+b, 0) / values.length * 10) / 10 : null;
  };
  const items = plans.flatMap(p => p.items || []);
  const completed = items.filter(i => i.status === 'completed').length;
  const observations = [];
  const sleep = avg('sleepHours'), stress = avg('stress'), movement = avg('movement');
  if (sleep != null) observations.push('Your logged sleep averaged ' + sleep + ' hours. A consistent wind-down may help you keep a regular routine.');
  if (stress != null) observations.push('Your reported stress averaged ' + stress + ' out of 5. Consider a short pause on demanding days.');
  if (movement != null) observations.push('You logged an average of ' + movement + ' minutes of movement on days with movement entries.');
  if (items.length) observations.push('You completed ' + completed + ' of ' + items.length + ' planned activities.');
  return {sleep, stress, movement, breaks: avg('breaks'), balance: checkins.filter(c => c.balance).map(c => ({date:c.date, value:c.balance})), completed, total:items.length, reminderCount:reminderEvents.filter(r => r.status === 'completed').length, observations};
}
export function demoReply(message, profile, checkin, plan, summary) {
  const m = message.toLowerCase();
  if (/exercise|workout|fitness|stretch|movement/.test(m)) return 'For a desk break, try changing position or taking a comfortable short walk. You can also open Workouts for a guided session. ' + (checkin?.energy!=null && checkin.energy<=2 ? 'You logged low energy today, so keep it gentle if you choose to move.' : 'Choose a pace that feels comfortable and stop if anything hurts.');
  if (/week|pattern|insight/.test(m)) return summary.observations.length ? summary.observations.join(' ') : 'There are no entries for this week yet. Add a check-in or complete a plan activity to see patterns.';
  if (/workload|adjust|busy|stress/.test(m)) return 'For a busy day, keep one short screen break and your workday wrap-up. ' + (checkin?.stress >= 4 ? 'Your latest check-in reports higher stress, so a quiet pause may be useful. ' : '') + 'You can edit your schedule and regenerate the plan in Daily planner.';
  if (/sleep|evening|wind.down/.test(m)) return 'Your usual bedtime is ' + profile.sleepTime + '. Try setting aside a quiet period beforehand and keeping your wake-up time consistent when practical.';
  if (/break|move|stretch/.test(m)) return 'Your break preference is every ' + profile.breakMinutes + ' minutes. Try stepping away from your screen, changing position, or taking a comfortable short walk. You can change the interval in Breaks & movement.';
  if (/plan|today/.test(m)) return plan?.items?.length ? 'Today’s plan includes ' + plan.items.map(i => i.title.toLowerCase()).join(', ') + '. You can complete, skip or reschedule each activity in Daily planner.' : 'Generate a plan in Daily planner after setting up your profile.';
  return 'I can help with your work breaks, evening routine, daily plan, or weekly patterns using your saved entries. What would you like to explore?';
}
