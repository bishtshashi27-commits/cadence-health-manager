import { practices, practiceSeconds } from './practices.js';
import { importCalendar } from './calendar-import.js';

const icons = {
  pulse:'<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/>',
  chat:'<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H5l1-3a8.5 8.5 0 1 1 15-5.5Z"/><path d="M8 11h9m-9 4h5"/>',
  move:'<circle cx="15" cy="4" r="2"/><path d="m8 21 4-7-3-4 4-3 3 4 5 1M3 13l5-3m4 4 5 7"/>',
  chart:'<path d="M4 20h17M7 16v-5m5 5V5m5 11V8"/>',
  settings:'<path d="m9 3 1 2h4l1-2 3 2-1 2 2 3 2 1v3l-2 1-2 3 1 2-3 2-1-2h-4l-1 2-3-2 1-2-2-3-2-1v-3l2-1 2-3-1-2Z"/><circle cx="12" cy="12" r="3"/>',
  spark:'<path d="m12 2 2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4L12 2Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  moon:'<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/>',
  leaf:'<path d="M20 3C9 3 4 7 4 14a6 6 0 0 0 6 6c7 0 10-7 10-17Z"/><path d="M3 22c3-6 7-10 13-14"/>',
  cup:'<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Zm13 2h2a2 2 0 0 1 0 4h-2M7 4v2m5-3v3M3 22h16"/>',
  drop:'<path d="M12 2c-2 4-7 8-7 13a7 7 0 0 0 14 0c0-5-5-9-7-13Z"/>',
  brief:'<rect x="3" y="7" width="18" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 18 6-6-6-6"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  dots:'<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  bell:'<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  shield:'<path d="M12 2 3 6v6c0 5 4 8 9 10 5-2 9-5 9-10V6l-9-4Z"/><path d="m8 12 3 3 5-6"/>',
  sliders:'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  refresh:'<path d="M20 8a8 8 0 0 0-14-2L3 9m0-5v5h5m-4 7a8 8 0 0 0 14 2l3-3m0 5v-5h-5"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  send:'<path d="m3 3 19 9-19 9 4-9-4-9Zm4 9h15"/>',
  device:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>'
};
const icon = (name, size=20) => `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.pulse}</svg>`;
const logo = () => `<span class="brand-mark">${icon('pulse',25)}</span><span class="brand-name">Cadence <span>(Personal Health Manager)</span></span>`;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDate = () => { const d=new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'); };
const dateLabel = (d=localDate(), options={weekday:'long',month:'long',day:'numeric'}) => new Date(d+'T12:00:00').toLocaleDateString(undefined,options);
const timeLabel = t => { if (!t) return '—'; const [h,m]=t.split(':').map(Number); return (h%12 || 12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM'); };
const catIcon = {break:'cup',sleep:'moon',movement:'move',stress:'leaf',nutrition:'drop',balance:'brief'};
const catLabel = {break:'Work breaks',sleep:'Sleep & rest',movement:'Movement',stress:'Stress management',nutrition:'Meals & hydration',balance:'Work-life balance'};
const nav = [
  ['dashboard','grid','Dashboard'],['planner','calendar','Daily planner'],['assistant','chat','AI assistant'],
  ['breaks','move','Breaks & movement'],['workouts','move','Workouts'],['meditation','leaf','Meditation'],
  ['insights','chart','Your week'],['settings','settings','Profile & settings']
];
let state=null, route='welcome', step=0, draft=null, draftCheckin={}, menuOpen=false, busy=false, chatDraft='', chatRequest=null, dialogType='', toastTimer, reminderDue=0, lastReminderNotice=0;
let practiceSession=null;
const app = document.querySelector('#app'), modalRoot=document.querySelector('#modal-root');
const defaults = () => ({name:'',workType:'Hybrid',workStart:'09:00',workEnd:'17:00',sleepTime:'23:00',wakeTime:'07:00',breakMinutes:60,goals:['Balance','Movement'],reminders:false,aiConsent:false});
async function request(path, data) {
  const res=await fetch(path+(path.includes('?')?'&':'?')+'date='+localDate(), data===undefined ? {} : {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await res.json();
  if (!res.ok) throw Error(result.error || 'Something went wrong. Please try again.');
  return result;
}
async function refresh() { state=await request('/api/state'); }
function toast(message, error=false) {
  const el=document.querySelector('#toast'); el.textContent=message; el.className=error?'show error':'show';
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.className='',3500);
}
function navigate(to) {
  menuOpen=false;
  if (to!=='welcome' && to!=='onboarding' && !state?.profile.onboarded) to='onboarding';
  if (to==='onboarding' && !draft) { draft={...defaults(),...state?.profile}; step=0; draftCheckin={}; }
  if (location.hash.slice(1)===to) { route=to; render(); } else location.hash=to;
}
function routeFromHash() {
  const r=location.hash.slice(1) || 'welcome';
  if(practiceSession?.running && r!==route) pausePractice();
  route=['welcome','onboarding',...nav.map(n=>n[0])].includes(r)?r:'welcome';
  if (!['welcome','onboarding'].includes(route) && !state?.profile.onboarded) { navigate('onboarding'); return; }
  if (route==='onboarding' && !draft) { draft={...defaults(),...state?.profile}; step=0; }
  menuOpen=false; render(); window.scrollTo(0,0);
}
function landing() {
  return `<div class="landing">
    <header class="landing-header"><div class="landing-nav">
      <a class="brand" href="#welcome" aria-label="Cadence (Personal Health Manager) home">${logo()}</a>
      <nav class="landing-links" aria-label="Main navigation"><a href="#features" data-scroll="features">Features</a><a href="#how-it-works" data-scroll="how-it-works">How it works</a></nav>
      <a class="landing-header-link" href="#features" data-scroll="features">Explore features ${icon('chevron',15)}</a>
    </div></header>
    <main>
      <section class="hero">
        <div class="hero-copy">
          <div class="eyebrow"><span class="live-dot"></span> DAILY PLANNER FOR DESK WORKERS</div>
          <h1>Sitting all day? Plan your breaks <em>before work takes over.</em></h1>
          <p>Cadence builds a daily plan around your work hours, with time to move, rest and switch off.</p>
          <div class="hero-actions"><button class="button primary" data-go="${state?.profile.onboarded?'dashboard':'onboarding'}">${state?.profile.onboarded?'Open my plan':'Make my daily plan'} ${icon('arrow',19)}</button></div>
          <div class="hero-note">${icon('shield',17)} ${state?.hostedDemo?'Demo entries are saved to the hosted database. Details go to OpenAI only if you turn AI sharing on.':'Saved on the computer running Cadence. Details go to OpenAI only if you turn AI sharing on.'}</div>
        </div>
        <div class="hero-art" aria-label="Illustrative dashboard preview">
          <div class="art-grid"></div><div class="art-orbit orbit-one"></div><div class="art-orbit orbit-two"></div>
          <svg class="hero-ribbon" viewBox="0 0 540 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              <linearGradient id="ribbon-fill" x1="0" y1="0" x2="1" y2="1">
                <stop stop-color="#342348"/><stop offset=".28" stop-color="#a47af1"/>
                <stop offset=".48" stop-color="#35234e"/><stop offset=".72" stop-color="#171221"/>
                <stop offset=".9" stop-color="#865ed0"/><stop offset="1" stop-color="#37274d"/>
              </linearGradient>
              <linearGradient id="ribbon-edge" x1="0" y1="0" x2="1" y2="1">
                <stop stop-color="#463064"/><stop offset=".28" stop-color="#d0b1ff"/>
                <stop offset=".55" stop-color="#7e54bd"/><stop offset=".8" stop-color="#b793ff"/><stop offset="1" stop-color="#493160"/>
              </linearGradient>
              <filter id="ribbon-glow" x="-35%" y="-35%" width="170%" height="170%"><feGaussianBlur stdDeviation="9"/></filter>
              <filter id="ribbon-grain" x="-10%" y="-10%" width="120%" height="120%">
                <feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="3" stitchTiles="stitch" result="grain"/>
                <feColorMatrix in="grain" type="saturate" values="0" result="mono"/>
                <feComposite in="mono" in2="SourceGraphic" operator="in"/>
              </filter>
            </defs>
            <path d="M-32 344 C61 321 68 74 216 49 C344 27 385 184 319 264 C273 320 193 285 221 227 C252 159 416 152 558 55" fill="none" stroke="#8852ef" stroke-width="53" opacity=".45" filter="url(#ribbon-glow)"/>
            <path d="M-32 344 C61 321 68 74 216 49 C344 27 385 184 319 264 C273 320 193 285 221 227 C252 159 416 152 558 55" fill="none" stroke="url(#ribbon-edge)" stroke-width="43"/>
            <path d="M-32 344 C61 321 68 74 216 49 C344 27 385 184 319 264 C273 320 193 285 221 227 C252 159 416 152 558 55" fill="none" stroke="url(#ribbon-fill)" stroke-width="40"/>
            <path d="M-32 344 C61 321 68 74 216 49 C344 27 385 184 319 264 C273 320 193 285 221 227 C252 159 416 152 558 55" fill="none" stroke="#fff" stroke-width="39" opacity=".13" filter="url(#ribbon-grain)"/>
            <path d="M-32 344 C61 321 68 74 216 49 C344 27 385 184 319 264 C273 320 193 285 221 227 C252 159 416 152 558 55" fill="none" stroke="#e3c9ff" stroke-width="1" opacity=".34"/>
          </svg>
          <div class="preview-window">
            <div class="preview-bar"><span class="preview-dots"><i></i><i></i><i></i></span><span>Workspace preview</span><span class="preview-live">SAMPLE</span></div>
            <div class="preview-body">
              <div class="preview-heading"><div><div class="mini-overline">DAILY OVERVIEW</div><h3>Your wellness plan</h3></div><span class="preview-icon">${icon('spark',20)}</span></div>
              <div class="preview-chart"><div class="chart-grid"></div>
                <svg viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
                  <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#a67aff" stop-opacity=".34"/><stop offset="1" stop-color="#a67aff" stop-opacity=".01"/></linearGradient></defs>
                  <path d="M0 58 C28 57 38 47 60 49 S98 63 119 43 S151 15 174 26 S203 53 230 38 S260 16 282 24 S313 35 335 18 S372 8 400 12 L400 70 L0 70Z" fill="url(#area)"/>
                  <path d="M0 58 C28 57 38 47 60 49 S98 63 119 43 S151 15 174 26 S203 53 230 38 S260 16 282 24 S313 35 335 18 S372 8 400 12" fill="none" stroke="#bd9bff" stroke-width="2.5"/>
                </svg>
              </div>
              <div class="chart-times"><span>Morning</span><span>Afternoon</span><span>Evening</span></div>
              <div class="preview-list-title">Today’s activities <span>3 planned</span></div>
              ${[['cup','Screen break','10:00 AM'],['move','Move & stretch','12:30 PM'],['moon','Wind-down routine','10:30 PM']].map(([ic,t,tm],i)=>`<div class="preview-item"><span class="preview-item-icon tone-${i}">${icon(ic,17)}</span><span>${t}</span><small>${tm}</small></div>`).join('')}
            </div>
          </div>
          <div class="floating-label">${icon('check',17)} <span>Plan ready</span></div>
        </div>
      </section>
      <section class="features-section" id="features">
        <div class="section-heading"><div><div class="eyebrow muted">WHAT YOU GET</div><h2>Built for your working day</h2></div><span class="section-rule"></span></div>
        <div class="feature-grid">
          ${[['spark','Personalised planning','A daily plan shaped by your schedule, priorities and check-ins.'],['move','Break reminders','Turn on break reminders. In-app reminders work while Cadence is open.'],['chart','Your week','See patterns in your logged habits and reflect on your progress.']].map(([ic,t,d],i)=>`<article class="feature-card"><div class="feature-top"><span class="feature-icon">${icon(ic,23)}</span><span class="feature-num">0${i+1}</span></div><h3>${t}</h3><p>${d}</p></article>`).join('')}
        </div>
      </section>
      <section class="how-section" id="how-it-works"><div><div class="eyebrow muted">GETTING STARTED</div><h2>Three steps to your daily plan</h2></div><ol class="landing-steps"><li>Add your work hours.</li><li>Tell us how you slept and feel.</li><li>Get your plan.</li></ol></section>
    </main>
    <footer class="landing-footer"><span>Cadence (Personal Health Manager)</span><span>General wellness and habit planning</span></footer>
  </div>`;
}
function sidebar() {
  return `<aside class="sidebar ${menuOpen?'open':''}" ${menuOpen?'role="dialog" aria-modal="true" aria-label="Workspace menu"':''}>
    <div class="sidebar-header"><a href="#welcome" class="brand sidebar-brand">${logo()}</a>
      <button class="icon-button drawer-close" data-action="menu" aria-label="Close navigation">${icon('x')}</button></div>
    <div class="nav-label">WORKSPACE</div>
    <nav class="side-nav" aria-label="Workspace navigation">${nav.map(([r,ic,label])=>`${r==='settings'?'<div class="nav-label settings-label">PREFERENCES</div>':''}<a href="#${r}" class="side-link ${route===r?'active':''}" ${route===r?'aria-current="page"':''}>${icon(ic,20)}<span>${label}</span></a>`).join('')}</nav>
    <div class="sidebar-bottom"><div class="avatar">${esc((state.profile.name || 'U').slice(0,1).toUpperCase())}</div><div><strong>${esc(state.profile.name || 'Your profile')}</strong><small>Personal workspace</small></div></div>
  </aside>`;
}
function mobileNav() {
  const primary=[['dashboard','grid','Home'],['planner','calendar','Plan'],['workouts','move','Workouts'],['meditation','leaf','Meditate']];
  const moreActive=!primary.some(([r])=>r===route);
  return `<nav class="mobile-nav" aria-label="Quick navigation">
    ${primary.map(([r,ic,label])=>`<a href="#${r}" class="mobile-tab ${route===r?'active':''}" ${route===r?'aria-current="page"':''}>${icon(ic,21)}<span>${label}</span></a>`).join('')}
    <button class="mobile-tab ${moreActive?'active':''}" data-action="menu" aria-label="More workspace options" aria-expanded="${menuOpen}">${icon('dots',21)}<span>More</span></button>
  </nav>`;
}
function shell(content) {
  const label=nav.find(n=>n[0]===route)?.[2] || 'Workspace';
  return `<div class="workspace">${sidebar()}${menuOpen?'<button class="scrim" data-action="menu" aria-label="Close navigation"></button>':''}
    <div class="workspace-main"><header class="topbar"><div class="topbar-left"><button class="icon-button mobile-menu" data-action="menu" aria-label="Open navigation">${icon('menu')}</button><span class="crumb-root">Workspace</span>${icon('chevron',15)}<strong>${label}</strong></div><div class="date-pill">${icon('calendar',16)} ${dateLabel(localDate(),{month:'short',day:'numeric',year:'numeric'})}</div></header>
    <main class="content">${content}</main></div>${mobileNav()}</div>`;
}
function heading(kicker,title,desc,action='') {
  return `<div class="page-heading ${route==='dashboard'?'dashboard-heading':''}"><div><div class="eyebrow muted">${kicker}</div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`;
}
function btn(label,action,ic='',style='primary',extra='') {
  return `<button type="button" class="button ${style}" data-action="${action}" ${extra}>${ic?icon(ic,18):''}${label}</button>`;
}
function sourceTag(source,fallback=false) {
  return `<span class="tag ${source==='ai'?'tag-teal':''}">${source==='ai'?'AI generated':'Standard guidance'}</span>`;
}
function planRows(items, compact=false) {
  return `<div class="plan-list">${items.map(item=>`<div class="plan-row ${item.status==='completed'?'is-done':''}">
    <span class="category-icon cat-${item.category}">${icon(catIcon[item.category],21)}</span>
    <div class="plan-info"><div class="plan-meta">${timeLabel(item.time)} <span>·</span> ${catLabel[item.category]} <span class="mobile-priority">· ${item.priority}</span></div>
    <strong>${esc(item.title)}</strong>${compact?'':`<p>${esc(item.reason)}</p>`}</div>
    <div class="plan-actions"><span class="priority priority-${item.priority.toLowerCase()}">${item.priority}</span>
    <button class="check-button ${item.status==='completed'?'checked':''}" data-item="${item.id}" data-status="${item.status==='completed'?'pending':'completed'}" aria-label="${item.status==='completed'?'Mark pending':'Complete activity'}">${icon('check',16)}</button>
    <details class="item-menu"><summary aria-label="Activity options">${icon('dots',18)}</summary><div class="menu-pop">
      <button data-item="${item.id}" data-status="skipped">Skip</button><button data-reschedule="${item.id}">Reschedule</button>
      <button data-item="${item.id}" data-status="pending">Mark pending</button></div></details>
    </div>
    ${item.status==='skipped'?'<span class="status-note">Skipped</span>':''}
  </div>`).join('')}</div>`;
}
function planCard(compact=false) {
  const plan=state.plan, done=plan?.items.filter(i=>i.status==='completed').length || 0, total=plan?.items.length || 0;
  const top=plan?.items.find(i=>i.top && i.status==='pending');
  return `<section class="panel plan-panel"><div class="panel-heading"><div><div class="eyebrow muted">TODAY’S SCHEDULE</div><h2>Daily health plan</h2></div>${plan?sourceTag(plan.source,plan.fallback):''}</div>
    ${plan?.fallback?'<div class="notice" role="status">The AI isn’t available right now. Here’s a standard plan you can still use.</div>':''}
    ${top?`<div class="top-task"><div class="eyebrow muted">TOP TASK · ${timeLabel(top.time)}</div><strong>${esc(top.title)}</strong><p>${esc(top.reason)}</p></div>`:''}
    ${plan?`<div class="progress-line"><span>${done} of ${total} completed</span><div class="progress-track"><i style="width:${total?done/total*100:0}%"></i></div></div>${planRows(plan.items,compact)}`:
      `<div class="empty-state">${icon('calendar',30)}<h3>Your plan is ready to build</h3><p>Generate a schedule from your routine and latest check-in.</p>${btn('Generate daily plan','generate','spark')}</div>`}
    ${compact && plan?`<a class="panel-link" href="#planner">View full planner ${icon('arrow',17)}</a>`:''}
  </section>`;
}
function dashboard() {
  const c=state.checkin;
  return heading('YOUR WORKSPACE',`Good day, <span class="greeting-name">${esc(state.profile.name)}</span>`,dateLabel(),btn('Daily check-in','checkin','pulse','outline'))+
    `<div class="dashboard-grid"><div>${planCard(true)}</div><div class="stack">
      <section class="panel"><div class="panel-heading"><div><div class="eyebrow muted">WHAT YOU TOLD US</div><h2>Today’s check-in</h2></div><span class="category-icon">${icon('pulse')}</span></div>
      ${c?`<div class="metric-grid">${[['Sleep',c.sleepHours!=null?c.sleepHours+' h':'—','moon'],['Stress',c.stress!=null?c.stress+'/5':'—','leaf'],['Movement',c.movement!=null?c.movement+' min':'—','move'],['Breaks',c.breaks??'—','cup']].map(([l,v,ic])=>`<div class="metric">${icon(ic,17)}<strong>${v}</strong><small>${l}</small></div>`).join('')}</div>`:'<p class="subtle">No check-in yet. Add your own observations to personalise your plan.</p>'}
      ${btn(c?'Edit check-in':'Add check-in','checkin','','outline full')}</section>
      <section class="panel"><div class="panel-heading"><div><div class="eyebrow muted">NEXT UP</div><h2>Break reminders</h2></div><span class="category-icon">${icon('bell')}</span></div>
      <p class="subtle">${state.profile.reminders?'Next reminder '+nextBreakLabel()+'.':'Reminders are currently off.'}</p><a class="panel-link" href="#breaks">Manage reminders ${icon('arrow',17)}</a></section>
      <section class="panel"><div class="panel-heading"><div><div class="eyebrow muted">THIS WEEK</div><h2>Your week</h2></div></div>
      <p class="subtle">${state.week.summary.completed} of ${state.week.summary.total} planned activities completed this week.</p>
      <a class="panel-link" href="#insights">View insights ${icon('arrow',17)}</a></section>
      <a class="assistant-shortcut" href="#assistant">${icon('spark',22)} <span>Ask the wellness assistant</span> ${icon('arrow',18)}</a>
      <section class="panel"><div class="eyebrow muted">WELLNESS WORKSPACES</div><h2>Move or pause</h2>
        <div class="workspace-links"><a class="panel-link" href="#workouts">${icon('move',17)} Workouts ${icon('arrow',15)}</a>
        <a class="panel-link" href="#meditation">${icon('leaf',17)} Meditation ${icon('arrow',15)}</a></div></section>
    </div></div>`;
}
function planner() {
  const p=state.profile;
  return heading('PERSONALISED SCHEDULE','Daily planner','Your six wellness categories, organised around your working hours.',
    btn(state.plan?'Regenerate plan':'Generate daily plan','generate','spark'))+
    `<div class="planner-layout"><div>${planCard()}</div><div class="stack">
    <section class="panel"><div class="eyebrow muted">WORK SCHEDULE</div><h2>Your working hours</h2>
    <p class="subtle">${esc(p.workType)} · ${timeLabel(p.workStart)} – ${timeLabel(p.workEnd)}</p>${btn('Update schedule','schedule','sliders','outline full')}</section>
    <section class="panel"><div class="eyebrow muted">CALENDAR</div><h2>Busy periods</h2>
      <p class="subtle">${state.calendar ? state.calendar.blocks.length+' imported busy period(s) today.' : 'Import a Google Calendar file to help avoid busy times.'}</p>
      ${state.plan?.calendarAdjusted?'<p class="fine-print">This plan was adjusted around imported busy periods.</p>':''}
      <a class="panel-link" href="#settings">Manage calendar import ${icon('arrow',17)}</a></section>
    <section class="panel"><div class="eyebrow muted">PLAN INPUTS</div><h2>Daily check-in</h2><p class="subtle">Your self-reported sleep, stress and energy help shape the next plan.</p>${btn('Edit check-in','checkin','','outline full')}</section>
    <section class="panel"><div class="eyebrow muted">WELLNESS CATEGORIES</div><div class="category-list">${Object.keys(catLabel).map(c=>`<div>${icon(catIcon[c],17)} ${catLabel[c]}</div>`).join('')}</div></section>
    </div></div>`;
}
function durationLabel(seconds) {
  const m=Math.floor(seconds/60), s=Math.floor(seconds%60);
  return m+':'+String(s).padStart(2,'0');
}
function currentRoutine() { return practices.find(p=>p.id===practiceSession?.routineId); }
function syncPractice() {
  const s=practiceSession, routine=currentRoutine();
  if(!s?.running || !routine) return false;
  const now=Date.now();
  let delta=Math.max(0,(now-s.lastTick)/1000), changed=false;
  s.lastTick=now;
  while(delta>0 && !s.finished) {
    const remaining=routine.steps[s.index].seconds-s.stepElapsed;
    const used=Math.min(delta,remaining);
    s.stepElapsed+=used;s.elapsed+=used;delta-=used;
    if(s.stepElapsed>=routine.steps[s.index].seconds) {
      changed=true;
      if(s.index===routine.steps.length-1) {s.finished=true;s.running=false;}
      else {s.index++;s.stepElapsed=0;}
    }
  }
  return changed;
}
function pausePractice() {
  if(!practiceSession) return;
  syncPractice();practiceSession.running=false;
}
function practicePlayer(type) {
  const s=practiceSession, routine=currentRoutine();
  if(!s || !routine || routine.type!==type) {
    return s && routine ? `<div class="info-box">${icon('clock')} <span>A session is paused in ${routine.type==='workout'?'Workouts':'Meditation'}. <a class="panel-link" href="#${routine.type==='workout'?'workouts':'meditation'}">Return to session</a></span></div>`:'';
  }
  const step=routine.steps[s.index], remaining=Math.max(0,Math.ceil(step.seconds-s.stepElapsed));
  const progress=s.finished?100:(s.index+s.stepElapsed/step.seconds)/routine.steps.length*100;
  return `<section class="panel practice-player">
    <div class="panel-heading"><div><div class="eyebrow muted">CURRENT SESSION</div><h2>${esc(routine.title)}</h2></div>
      <span class="tag tag-teal">${s.finished?'Finished':s.running?'In progress':'Paused'}</span></div>
    <div class="player-body"><div class="timer-ring" id="practice-ring" style="--progress:${progress}%"><div><strong id="practice-time">${s.finished?'0:00':durationLabel(remaining)}</strong><small>remaining</small></div></div>
      <div class="player-copy"><div class="eyebrow muted">${s.finished?'SESSION COMPLETE':'STEP '+(s.index+1)+' OF '+routine.steps.length}</div>
      <h3>${s.finished?'Ready to save':esc(step.title)}</h3><p>${s.finished?'Save this session to add its guided time to your history.':esc(step.cue)}</p></div></div>
    <div class="button-row">
      ${s.finished?'':btn(s.running?'Pause':'Resume','practice-toggle','clock','primary')}
      ${s.finished?'':btn('Next step','practice-next','arrow','outline')}
      ${btn(s.finished?'Save session':'Finish & save','practice-save','check','outline')}
      ${btn('End without saving','practice-discard','x','outline')}
    </div>
    <p class="fine-print">The timer pauses when you leave this workspace or switch tabs. You can save early.</p>
  </section>`;
}
function practicePage(type) {
  const workout=type==='workout', list=practices.filter(p=>p.type===type);
  const history=(state.practiceSessions || []).filter(s=>s.type===type);
  return heading(workout?'MOVEMENT WORKSPACE':'MINDFULNESS WORKSPACE',workout?'Workouts':'Meditation',
    workout?'Choose a gentle guided movement session that feels comfortable.':'Choose a quiet guided practice and take it at your own pace.')+
    `<section class="practice-hero ${workout?'workout-hero':'meditation-hero'}">
      <div><div class="eyebrow">${workout?'MOVE AT YOUR PACE':'A MOMENT TO PAUSE'}</div>
      <h2>${workout?'Make space for movement':'Find a quiet moment'}</h2>
      <p>${workout?'Use the guided timer for short, low-impact sessions. Seated options are included.':'Follow simple attention cues with a flexible timer. Keep your eyes open if you prefer.'}</p></div>
      <div class="practice-art" aria-hidden="true"><span>${icon(workout?'move':'leaf',42)}</span></div>
    </section>
    <div class="practice-area">${practicePlayer(type)}
      <div class="section-heading"><div><div class="eyebrow muted">SESSION LIBRARY</div><h2>Choose a session</h2></div><span class="section-rule"></span></div>
      <div class="practice-grid">${list.map(p=>`<article class="panel practice-card"><div class="feature-top"><span class="feature-icon">${icon(workout?'move':'leaf',22)}</span>
        <span class="tag">${durationLabel(practiceSeconds(p))}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p>
        <div class="fine-print">${p.steps.length} guided steps</div><button class="button outline full" data-practice-start="${p.id}">Start session ${icon('arrow',17)}</button></article>`).join('')}</div>
      <section class="panel practice-history"><div class="eyebrow muted">SAVED ACTIVITY</div><h2>Session history</h2>
      ${history.length?`<div class="history-list">${history.slice(0,12).map(s=>`<div><span>${esc(practices.find(p=>p.id===s.routineId)?.title || 'Session')} · ${s.finished?'Finished':'Saved early'}</span><small>${dateLabel(s.date,{month:'short',day:'numeric'})} · ${durationLabel(s.seconds)}</small></div>`).join('')}</div>`:'<p class="subtle">No saved sessions yet.</p>'}
      </section>
      <p class="fine-print">${workout?'Move within a comfortable range. Stop if you feel pain or dizziness.':'If a practice feels uncomfortable, stop and return your attention to your surroundings.'} Session time reflects the guided timer.</p>
    </div>`;
}
function tickPractice() {
  if(!practiceSession?.running) return;
  const changed=syncPractice();
  if(!['workouts','meditation'].includes(route)) {pausePractice();return;}
  if(changed) {render();return;}
  const routine=currentRoutine(), s=practiceSession;
  const time=document.querySelector('#practice-time'), ring=document.querySelector('#practice-ring');
  if(time && routine) time.textContent=durationLabel(Math.ceil(routine.steps[s.index].seconds-s.stepElapsed));
  if(ring && routine) ring.style.setProperty('--progress',((s.index+s.stepElapsed/routine.steps[s.index].seconds)/routine.steps.length*100)+'%');
}
function assistant() {
  const messages=state.messages;
  return heading('WELLNESS COMPANION','AI assistant','Ask about your routine, plan or logged patterns.')+
    `<section class="panel chat-panel"><div class="chat-header"><span class="feature-icon">${icon('spark',22)}</span><div><h2>Wellness conversation</h2><p class="subtle">${esc(aiStatusLabel())}</p></div></div>
    <a class="panel-link" href="#settings">Manage live AI sharing ${icon('arrow',16)}</a>
    <div class="chat-log" id="chat-log" aria-live="polite">
      <div class="chat-message assistant-message"><span class="chat-avatar">${icon('spark',16)}</span><div>Hi ${esc(state.profile.name)}. I can help you reflect on your routine and plan practical wellness habits.</div></div>
      ${messages.map(m=>`<div class="chat-message ${m.role==='user'?'user-message':'assistant-message'}">${m.role==='assistant'?`<span class="chat-avatar">${icon('spark',16)}</span>`:''}<div>${m.source==='demo' && m.fallback?'<small>The AI isn’t available right now. This reply uses standard guidance.</small>':''}${esc(m.content)}${m.source==='demo' && !m.fallback?'<small>Standard guidance</small>':''}</div></div>`).join('')}
    </div>
    <div class="chips">${['How can I organise my breaks today?','My workload is unusually high.','How can I improve my evening routine?','What patterns did you notice this week?'].map(q=>`<button data-question="${esc(q)}">${q}</button>`).join('')}</div>
    <form id="chat-form" class="chat-form"><label class="sr-only" for="message">Your message</label><input id="message" name="message" maxlength="1000" required placeholder="Ask about your wellness routine…" value="${esc(chatDraft)}"><button class="button primary" type="submit" aria-label="Send message">${icon('send',19)} <span>Send</span></button></form>
    <p class="fine-print">For general wellness habits only. This assistant does not provide medical advice.</p></section>`;
}
function minutesOf(t) { const [h,m]=t.split(':').map(Number); return h*60+m; }
function timeOf(n) { n=Math.max(0,Math.min(1439,n)); return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0'); }
function nextBreakLabel() {
  const p=state.profile, now=new Date(), current=now.getHours()*60+now.getMinutes(), start=minutesOf(p.workStart), end=minutesOf(p.workEnd);
  const next=start+Math.max(1,Math.floor((current-start)/p.breakMinutes)+1)*p.breakMinutes;
  if(next<end && current<end) return 'today at '+timeLabel(timeOf(next));
  if(start+p.breakMinutes>=end) return 'not scheduled within work hours';
  return 'tomorrow at '+timeLabel(timeOf(start+p.breakMinutes));
}
function breaks() {
  const p=state.profile, events=state.reminders || [];
  return heading('FLEXIBLE REMINDERS','Breaks & movement','Build space for movement into your working day.')+
    `<div class="two-col"><div class="stack">
      <section class="panel"><div class="panel-heading"><div><div class="eyebrow muted">REMINDER SETTINGS</div><h2>Break rhythm</h2></div><span class="tag ${p.reminders?'tag-teal':''}">${p.reminders?'Enabled':'Off'}</span></div>
      <form id="reminder-form" class="form-stack">
        <label>Remind me every<select name="breakMinutes">${[30,45,60,90,120].map(n=>`<option value="${n}" ${n===p.breakMinutes?'selected':''}>${n} minutes</option>`).join('')}</select></label>
        <label class="toggle-line"><input type="checkbox" name="reminders" ${p.reminders?'checked':''}> Enable in-app reminders</label>
        ${desktopReminderField(p)}
        <button class="button primary" type="submit">Save reminder settings</button>
      </form>
      <p class="fine-print">In-app reminders work while Cadence is open. Windows desktop reminders can also appear with the tab closed while the Cadence server is running.</p>
      ${state.desktopFailed?'<p class="notice">Windows could not show the last desktop reminder. Check that Cadence is running on your desktop.</p>':''}
      ${btn('Enable browser notifications','notifications','bell','outline full')}</section>
      <section class="panel"><div class="eyebrow muted">REMINDER HISTORY</div><h2>Recent activity</h2>
        ${events.length?`<div class="history-list">${events.map(e=>`<div><span>${e.type==='break'?'Work break':'Movement'} · ${esc(e.status)}</span><small>${dateLabel(e.date,{month:'short',day:'numeric'})} · ${new Date(e.at).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</small></div>`).join('')}</div>`:'<p class="subtle">No reminder actions logged yet.</p>'}
      </section></div>
      <div class="stack"><section class="panel"><div class="eyebrow muted">NEXT REMINDER</div><h2>${p.reminders?nextBreakLabel():'Reminders off'}</h2>
        <p class="subtle">${p.reminders?'Based on your saved work schedule.':'Enable reminders to see your next scheduled break.'}</p>
        <div class="button-row">${btn('Log break','log-break','check','outline')} ${btn('Snooze 10 min','snooze','clock','outline')} ${btn('Dismiss','dismiss','x','outline')}</div>
      </section><section class="panel"><div class="eyebrow muted">MOVEMENT IDEAS</div><h2>Gentle resets</h2>
        ${[['move','Change position','Stand or shift position comfortably.'],['leaf','Relax your shoulders','Let your shoulders settle and gently roll them.'],['cup','Take a screen break','Look away from the screen and take a short walk if convenient.']].map(([ic,t,d])=>`<div class="idea-row"><span class="category-icon">${icon(ic)}</span><div><strong>${t}</strong><p>${d}</p></div></div>`).join('')}
      </section></div></div>`;
}
function insights() {
  const w=state.week, s=w.summary, days=[];
  for(let i=0;i<7;i++){const d=new Date(w.start+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+i); const key=d.toISOString().slice(0,10); days.push({date:key,entry:w.checkins.find(c=>c.date===key)});}
  function bars(key,max,unit) {
    return `<div class="bar-chart">${days.map(d=>{const v=d.entry?.[key];return `<div class="bar-column"><span class="bar-value">${v==null?'—':v+unit}</span><div class="bar-slot"><i class="${v==null?'missing':''}" style="height:${v==null?0:Math.max(2,v/max*100)}%"></i></div><small>${dateLabel(d.date,{weekday:'short'})}</small></div>`;}).join('')}</div>`;
  }
  return heading('WEEKLY OVERVIEW','Your week',`Week of ${dateLabel(w.start,{month:'short',day:'numeric'})} – ${dateLabel(w.end,{month:'short',day:'numeric'})} · Based on your entries.`,btn('Refresh observations','insights','refresh','outline'))+
    `<div class="insight-grid">
      <section class="panel"><div class="eyebrow muted">WHAT YOU TOLD US</div><h2>Sleep duration</h2><p class="subtle">${s.sleep==null?'No sleep entries':s.sleep+' hours average'}</p>${bars('sleepHours',24,'h')}</section>
      <section class="panel"><div class="eyebrow muted">WHAT YOU TOLD US</div><h2>Stress level</h2><p class="subtle">${s.stress==null?'No stress entries':s.stress+' / 5 average'}</p>${bars('stress',5,'')}</section>
      <section class="panel"><div class="eyebrow muted">WHAT YOU TOLD US</div><h2>Movement</h2><p class="subtle">${s.movement==null?'No movement entries':s.movement+' minutes average'}</p>${bars('movement',Math.max(30,...w.checkins.map(c=>c.movement||0)),'m')}</section>
      <section class="panel"><div class="eyebrow muted">WHAT YOU TOLD US</div><h2>Break frequency</h2><p class="subtle">${s.breaks==null?'No break entries':s.breaks+' breaks average'}</p>${bars('breaks',Math.max(5,...w.checkins.map(c=>c.breaks||0)),'')}</section>
      <section class="panel"><div class="eyebrow muted">PLAN PROGRESS</div><h2>Daily plan completion</h2><p class="subtle">${s.completed} of ${s.total} activities completed</p><div class="progress-track"><i style="width:${s.total?s.completed/s.total*100:0}%"></i></div>
      <div class="balance-list"><h3>Work-life balance</h3>${s.balance.length?s.balance.map(b=>`<div>${dateLabel(b.date,{weekday:'short'})}<span class="tag">${esc(b.value)}</span></div>`).join(''):'<p class="subtle">No balance check-ins yet.</p>'}</div></section>
      <section class="panel"><div class="eyebrow muted">SAVED SESSIONS</div><h2>Movement & meditation</h2>
        <div class="history-list">${[['workout','Workouts'],['meditation','Meditation']].map(([key,label])=>{const v=w.practice?.[key],count=v?.count || 0;return `<div><span>${label}</span><small>${count} session${count===1?'':'s'} · ${durationLabel(v?.seconds || 0)}</small></div>`;}).join('')}</div>
        <p class="fine-print">Guided timer time, including sessions saved early.</p>
      </section>
      <section class="panel"><div class="eyebrow muted">WEEKLY REFLECTION</div><h2>Observations</h2>
        ${(w.observation?.observations || s.observations).length?`<ul class="observations">${(w.observation?.observations || s.observations).map(o=>`<li>${esc(o)}</li>`).join('')}</ul>`:'<p class="subtle">Add check-ins or complete activities to see observations.</p>'}
        ${w.observation?sourceTag(w.observation.source,w.observation.fallback):'<p class="fine-print">Calculated from available entries.</p>'}
      </section></div><p class="fine-print">A dash means no entry was logged for that day. Averages use only days with entries.</p>`;
}
const goalOptions=['Balance','Movement','Sleep','Stress','Hydration','Meals'];
function field(label,name,value,type='text',extra='') {
  return `<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${extra}></label>`;
}
function workFields(p) {
  return `<label>Work type<select name="workType">${['Office','Remote','Hybrid'].map(v=>`<option ${p.workType===v?'selected':''}>${v}</option>`).join('')}</select></label>
    <div class="field-grid">${field('Work starts','workStart',p.workStart,'time','required')}${field('Work ends','workEnd',p.workEnd,'time','required')}</div>`;
}
function sleepFields(p) {
  return `<div class="field-grid">${field('Usual bedtime','sleepTime',p.sleepTime,'time','required')}${field('Wake-up time','wakeTime',p.wakeTime,'time','required')}</div>
  <div class="field-label">Wellness priorities <small>Choose any that matter to you.</small></div>
  <div class="choice-grid">${goalOptions.map(g=>`<label class="choice"><input type="checkbox" name="goals" value="${g}" ${p.goals?.includes(g)?'checked':''}>${g}</label>`).join('')}</div>`;
}
function reminderFields(p) {
  return `<label>Break interval<select name="breakMinutes">${[30,45,60,90,120].map(n=>`<option value="${n}" ${p.breakMinutes===n?'selected':''}>Every ${n} minutes</option>`).join('')}</select></label>
    <label class="toggle-line"><input type="checkbox" name="reminders" ${p.reminders?'checked':''}> Enable in-app break reminders</label>${desktopReminderField(p)}`;
}
function desktopReminderField(p) {
  return state.desktopAvailable?`<label class="toggle-line"><input type="checkbox" name="desktopReminders" ${p.desktopReminders?'checked':''}> Also show Windows desktop reminders</label><p class="fine-print">Works with the tab closed while the Cadence server is running on this computer.</p>`:'';
}
function aiSharingFields(p) {
  return `<label class="toggle-line"><input type="checkbox" name="aiConsent" ${p.aiConsent?'checked':''}> Allow live AI to use my routine, check-ins and chat messages</label>
    <p class="fine-print">When live AI is configured, relevant routine details, wellness check-ins and chat messages are sent to OpenAI to personalise plans, replies and insights. You can turn sharing off at any time.</p>
    <p class="fine-print">${esc(aiStatusLabel())}</p>`;
}
function aiStatusLabel() {
  if(!state.profile.aiConsent) return 'AI sharing is off. Standard guidance is available.';
  const status=state.aiStatus;
  if(!status || status.status==='unchecked') return 'AI connection has not been checked yet.';
  if(status.status==='available') return 'Last AI request succeeded.';
  return status.detail || 'AI is unavailable. Standard guidance is available.';
}
function quickCheckin(c) {
  const scale=(label,key)=>`<label>${label}<select name="${key}"><option value="">Skip for now</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${Number(c[key])===n?'selected':''}>${n} / 5</option>`).join('')}</select></label>`;
  return `<div class="field-grid">${field('Sleep last night (hours)','sleepHours',c.sleepHours??'','number','min="0" max="24" step="0.1"')}${scale('Stress today (1 low, 5 high)','stress')}${scale('Energy today (1 low, 5 high)','energy')}</div>`;
}
function deviceFields(p) {
  return `<label>Device connection preference<select name="devicePreference">
    ${['Manual entry','Interested in future connections'].map(v=>`<option ${(p.devicePreference || 'Manual entry')===v?'selected':''}>${v}</option>`).join('')}
    </select></label><div class="info-box">${icon('device',20)}<span>Manual entry is available. Device integrations are planned for a future release.</span></div>`;
}
function onboarding() {
  const p=draft || defaults(), titles=['Your work routine','Your wellness routine','Your check-in'];
  const desc=['Start with a name and the hours you usually work.','Tell us about your sleep schedule and priorities.','Add what you know today, then make your plan.'];
  return `<div class="onboard-page"><header class="onboard-header"><a href="#welcome" class="brand">${logo()}</a><a href="#welcome" class="back-link">Back to welcome</a></header>
    <main class="onboard-wrap"><div class="onboard-intro"><div class="eyebrow"><span class="live-dot"></span> WORKSPACE SETUP</div>
      <h1>Build your health plan.</h1><p>Set up your routine in a few simple steps.</p>
      <div class="step-list">${titles.map((t,i)=>`<div class="step-entry ${i===step?'current':''}"><span>${i<step?icon('check',16):i+1}</span><div><small>STEP ${i+1}</small><strong>${t}</strong></div></div>`).join('')}</div>
    </div><section class="panel onboarding-panel">
      <div class="step-progress"><span>Step ${step+1} of 3</span><span>${Math.round((step+1)/3*100)}%</span></div>
      <div class="progress-track"><i style="width:${(step+1)/3*100}%"></i></div>
      <h2>${titles[step]}</h2><p class="subtle">${desc[step]}</p>
      <form id="onboard-form" class="form-stack">
        ${step===0?`${field('Preferred name','name',p.name,'text','required maxlength="60" autocomplete="given-name" placeholder="Your name"')}${workFields(p)}`:step===1?sleepFields(p):`${quickCheckin(draftCheckin)}<details class="setup-options"><summary>Optional preferences</summary><div class="form-stack">${reminderFields(p)}${aiSharingFields(p)}${deviceFields(p)}</div></details>`}
        <div class="button-row form-actions">${step?btn('Back','step-back','','outline'):''}<button type="submit" class="button primary">${step===2?'Make my daily plan':'Continue'} ${icon('arrow',18)}</button></div>
      </form>
    </section></main></div>`;
}
function settings() {
  const p=state.profile;
  return heading('YOUR WORKSPACE','Profile & settings','Manage your routine, preferences and data.')+
    `<div class="settings-layout"><form id="profile-form" class="stack">
      <section class="panel form-stack"><div class="eyebrow muted">PROFILE</div><h2>Personal information</h2>${field('Preferred name','name',p.name,'text','required maxlength="60"')}</section>
      <section class="panel form-stack"><div class="eyebrow muted">ROUTINE</div><h2>Work schedule</h2>${workFields(p)}</section>
      <section class="panel form-stack"><div class="eyebrow muted">PREFERENCES</div><h2>Wellness routine</h2>${sleepFields(p)}${reminderFields(p)}
      ${deviceFields(p)}<button type="submit" class="button primary">Save profile</button></section>
    </form><div class="stack">
      <section class="panel"><div class="eyebrow muted">GOOGLE CALENDAR</div><h2>Calendar import</h2>
        <p class="subtle">Import an exported .ics file to plan around busy times for the next 31 days. This is a snapshot and does not sync automatically.</p>
        ${state.calendar?`<p class="fine-print">Imported ${esc(state.calendar.from)} through ${esc(state.calendar.through)}. ${state.calendar.blocks.length} busy period(s) today.${state.calendar.skipped?' Some unsupported events were skipped ('+state.calendar.skipped+').':''}</p>`:'<p class="fine-print">No calendar file imported.</p>'}
        <form id="calendar-form" class="form-stack">
          <label>Calendar file (.ics)<input type="file" name="calendarFile" accept=".ics,text/calendar" required></label>
          <button type="submit" class="button primary full">Import busy times</button>
        </form>
        ${state.calendar?btn('Remove imported times','calendar-clear','','outline full'):''}
        <p class="fine-print">Only busy times are saved. Event titles and descriptions are discarded in your browser. Complex recurring events may be skipped. Check your calendar before relying on the plan.</p>
      </section>
      <section class="panel"><div class="eyebrow muted">AI PERSONALISATION</div><h2>Live AI sharing</h2>
        <form id="ai-consent-form" class="form-stack ai-sharing-form">
          ${aiSharingFields(p)}
          <button type="submit" class="button primary full">Save AI sharing preference</button>
        </form>
        ${btn('Check AI connection','ai-check','refresh','outline full')}
        <p class="fine-print">The connection check sends a test message without your routine or check-ins.</p>
      </section>
      <section class="panel"><div class="eyebrow muted">DEVICE CONNECTIONS</div><h2>Connection status</h2><p class="subtle">Device integrations are not connected. Use daily check-ins to enter your own information.</p>
        ${(state.devices || []).map(d=>`<span class="tag">${esc(d.label)} · ${d.status==='available'?'Available':'Unavailable'}</span>`).join('')}</section>
      <section class="panel"><div class="eyebrow muted">PRIVACY</div><h2>Your data</h2><p class="subtle">Your workspace is stored on this server and linked to this browser. Export a copy or permanently delete it.</p>
        <div class="stack tight">${btn('Export my data','export','arrow','outline full')}${btn('Delete workspace data','delete','','danger full')}</div>
      </section></div></div>`;
}
function render() {
  if (!state) return;
  document.querySelector('#hosted-notice').hidden=!state.hostedDemo;
  if (route==='welcome') app.innerHTML=landing();
  else if(route==='onboarding') app.innerHTML=onboarding();
  else {
    const views={dashboard,planner,assistant,breaks,insights,settings,
      workouts:()=>practicePage('workout'),meditation:()=>practicePage('meditation')};
    app.innerHTML=shell(views[route]());
    if(route==='assistant') {const log=document.querySelector('#chat-log'); if(log) log.scrollTop=log.scrollHeight;}
  }
}
function formProfile(form, base) {
  const f=new FormData(form), p={...base};
  p.timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone;
  for (const key of ['name','workType','workStart','workEnd','sleepTime','wakeTime','devicePreference']) if(f.has(key)) p[key]=String(f.get(key)).trim();
  if(f.has('breakMinutes')) p.breakMinutes=Number(f.get('breakMinutes'));
  if(form.querySelector('[name="goals"]')) p.goals=f.getAll('goals');
  if(form.querySelector('[name="reminders"]')) p.reminders=f.has('reminders');
  if(form.querySelector('[name="desktopReminders"]')) p.desktopReminders=f.has('desktopReminders');
  if(form.querySelector('[name="aiConsent"]')) p.aiConsent=f.has('aiConsent');
  if(minutesOf(p.workEnd)<=minutesOf(p.workStart)) throw Error('Work end must be after work start on the same day.');
  return p;
}
function showDialog(type, html) {
  dialogType=type;
  modalRoot.innerHTML=`<dialog class="dialog"><div class="dialog-head"><h2>${type==='checkin'?'Daily check-in':type==='schedule'?'Update work schedule':type==='delete'?'Delete workspace data':'Reschedule activity'}</h2><button class="icon-button" data-action="close" aria-label="Close dialog">${icon('x')}</button></div>${html}</dialog>`;
  modalRoot.querySelector('dialog').showModal();
}
function closeDialog() { modalRoot.querySelector('dialog')?.close(); modalRoot.innerHTML=''; dialogType=''; }
function checkinDialog() {
  const c=state.checkin || {};
  const scale=(label,key)=>`<label>${label}<select name="${key}"><option value="">Not logged</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${c[key]===n?'selected':''}>${n} / 5</option>`).join('')}</select></label>`;
  const habit=(label,key)=>`<label>${label}<select name="${key}"><option value="">Not logged</option>${['low','okay','good'].map(v=>`<option value="${v}" ${c[key]===v?'selected':''}>${v[0].toUpperCase()+v.slice(1)}</option>`).join('')}</select></label>`;
  showDialog('checkin',`<p class="subtle">Enter only what you know. All fields are optional.</p><form id="checkin-form" class="form-stack">
    <div class="field-grid">${field('Sleep hours','sleepHours',c.sleepHours??'','number','min="0" max="24" step="0.1"')}${scale('Sleep quality','sleepQuality')}${scale('Stress level','stress')}${scale('Energy level','energy')}
    ${field('Movement (minutes)','movement',c.movement??'','number','min="0" max="1440" step="1"')}${field('Breaks taken','breaks',c.breaks??'','number','min="0" max="100" step="1"')}${habit('Meals','meals')}${habit('Hydration','hydration')}${habit('Work-life balance','balance')}</div>
    <p class="fine-print">For stress, 1 means low and 5 means high. For quality and energy, 1 means low and 5 means high.</p>
    <button class="button primary" type="submit">Save check-in</button></form>`);
}
function scheduleDialog() {
  showDialog('schedule',`<form id="schedule-form" class="form-stack">${workFields(state.profile)}<button type="submit" class="button primary">Save schedule</button></form>`);
}
function rescheduleDialog(id) {
  const item=state.plan?.items.find(i=>i.id===id); if(!item) return;
  showDialog('reschedule',`<p class="subtle">${esc(item.title)}</p><form id="reschedule-form" class="form-stack" data-id="${id}">${field('New time','time',item.time,'time','required')}<button class="button primary" type="submit">Save time</button></form>`);
}
async function saveAndRefresh(path,data,message) {
  await request(path,data); await refresh(); render(); if(message) toast(message);
}
async function runAction(el,fn) {
  if(busy) return;
  busy=true;
  const old=el?.innerHTML;
  if(el) {el.disabled=true; el.setAttribute('aria-busy','true'); el.innerHTML='Working…';}
  try {await fn();} catch(e) {toast(e.message || 'Unable to complete the request.',true);}
  finally {busy=false; if(el?.isConnected) {el.disabled=false;el.removeAttribute('aria-busy');el.innerHTML=old;}}
}
function removeReminderAlert() { document.querySelector('#reminder-alert')?.remove(); }
async function reminderAction(status) {
  await request('/api/reminder',{type:'break',status});
  removeReminderAlert();
  if(status==='snoozed') {
    reminderDue=Date.now()+10*60000;
    localStorage.setItem('phm_snooze',String(reminderDue));
  }
  await refresh(); render(); toast(status==='snoozed'?'Reminder snoozed for 10 minutes.':status==='completed'?'Break logged.':'Reminder dismissed.');
}
function notifyReminder() {
  removeReminderAlert();
  const el=document.createElement('div'); el.id='reminder-alert'; el.className='reminder-alert';
  el.innerHTML=`<div><strong>Time for a break</strong><p>Step away from your screen if you can.</p></div><div class="button-row">${btn('Log break','log-break','check','primary small')}${btn('Snooze','snooze','clock','outline small')}${btn('Dismiss','dismiss','x','outline small')}</div>`;
  document.body.append(el);
  if(!(state.desktopAvailable && state.profile.desktopReminders) && 'Notification' in window && Notification.permission==='granted') {
    try {new Notification('Cadence (Personal Health Manager)',{body:'Time for a short screen break.'});} catch {}
  }
}
function tickReminders() {
  if(!state?.profile.onboarded || !state.profile.reminders) {reminderDue=0;return;}
  const p=state.profile, now=new Date(), m=now.getHours()*60+now.getMinutes(), start=minutesOf(p.workStart), end=minutesOf(p.workEnd);
  if(m<start || m>=end) {reminderDue=0;return;}
  if(!reminderDue) {
    const snooze=Number(localStorage.getItem('phm_snooze')||0);
    const next=start+Math.max(1,Math.floor((m-start)/p.breakMinutes)+1)*p.breakMinutes;
    reminderDue=snooze>Date.now()?snooze:Date.now()+Math.max(1,next-m)*60000;
  }
  if(Date.now()>=reminderDue) {
    localStorage.removeItem('phm_snooze');
    if(Date.now()-lastReminderNotice>30000) {notifyReminder();lastReminderNotice=Date.now();}
    reminderDue=Date.now()+p.breakMinutes*60000;
  }
}
async function sendChat(message,el) {
  if(!message.trim()) return;
  await runAction(el,async()=>{
    chatDraft=message;
    if(!chatRequest || chatRequest.message!==message) chatRequest={message,id:crypto.randomUUID()};
    await request('/api/chat',{message,requestId:chatRequest.id});
    await refresh(); chatDraft=''; chatRequest=null; render();
    document.querySelector('#message')?.focus();
  });
}
document.addEventListener('click',e=>{
  const scroll=e.target.closest('[data-scroll]');
  if(scroll) {e.preventDefault();document.getElementById(scroll.dataset.scroll)?.scrollIntoView({behavior:'smooth'});return;}
  const go=e.target.closest('[data-go]'); if(go) {navigate(go.dataset.go);return;}
  const start=e.target.closest('[data-practice-start]');
  if(start) {
    if(practiceSession) {
      toast('Finish or end your current session first.');
      document.querySelector('.practice-player')?.scrollIntoView({behavior:'smooth',block:'start'});
      return;
    }
    const routine=practices.find(p=>p.id===start.dataset.practiceStart);
    if(!routine) return;
    practiceSession={routineId:routine.id,index:0,stepElapsed:0,elapsed:0,running:true,finished:false,lastTick:Date.now()};
    render();document.querySelector('.practice-player')?.scrollIntoView({behavior:'smooth',block:'start'});return;
  }
  const item=e.target.closest('[data-item]');
  if(item) {runAction(item,()=>saveAndRefresh('/api/plan/item',{id:item.dataset.item,status:item.dataset.status},'Activity updated.'));return;}
  const reschedule=e.target.closest('[data-reschedule]'); if(reschedule) {rescheduleDialog(reschedule.dataset.reschedule);return;}
  const question=e.target.closest('[data-question]'); if(question) {sendChat(question.dataset.question,question);return;}
  const el=e.target.closest('[data-action]'); if(!el) return;
  switch(el.dataset.action) {
    case 'menu':
      menuOpen=!menuOpen;render();
      if(menuOpen) document.querySelector('.drawer-close')?.focus();
      else document.querySelector('.mobile-nav .mobile-tab:last-child')?.focus();
      break;
    case 'practice-toggle':
      if(!practiceSession || practiceSession.finished) break;
      if(practiceSession.running) pausePractice();
      else {practiceSession.running=true;practiceSession.lastTick=Date.now();}
      render();break;
    case 'practice-next': {
      if(!practiceSession) break;
      syncPractice();
      const s=practiceSession, routine=currentRoutine();
      if(!s.finished) {
        if(s.index>=routine.steps.length-1) {s.finished=true;s.running=false;}
        else {s.index++;s.stepElapsed=0;s.lastTick=Date.now();}
      }
      render();break;
    }
    case 'practice-discard':
      pausePractice();practiceSession=null;render();toast('Session ended without saving.');break;
    case 'practice-save':
      runAction(el,async()=>{
        pausePractice();
        const s=practiceSession;
        if(!s || s.elapsed<1) {render();throw Error('Let the timer run for at least one second before saving.');}
        await request('/api/practice',{routineId:s.routineId,seconds:Math.floor(s.elapsed),finished:s.finished});
        practiceSession=null;await refresh();render();toast('Session saved to your history.');
      });break;
    case 'close': closeDialog();break;
    case 'step-back': {
      try {const form=document.querySelector('#onboard-form');if(step===2) draftCheckin=Object.fromEntries(new FormData(form));draft=formProfile(form,draft);step=Math.max(0,step-1);render();}
      catch(err) {toast(err.message,true);}
      break;
    }
    case 'checkin': checkinDialog();break;
    case 'schedule': scheduleDialog();break;
    case 'generate': runAction(el,()=>saveAndRefresh('/api/plan/generate',{},'Daily plan generated.'));break;
    case 'ai-check': runAction(el,async()=>{
      const result=await request('/api/ai/check',{});
      await refresh();render();toast(result.status==='available'?'AI connection succeeded.':result.detail || 'AI is unavailable.',result.status!=='available');
    });break;
    case 'calendar-clear': runAction(el,()=>saveAndRefresh('/api/calendar/clear',{},'Imported calendar times removed.'));break;
    case 'insights': runAction(el,()=>saveAndRefresh('/api/insights',{},'Weekly observations updated.'));break;
    case 'log-break': runAction(el,()=>reminderAction('completed'));break;
    case 'snooze': runAction(el,()=>reminderAction('snoozed'));break;
    case 'dismiss': runAction(el,()=>reminderAction('dismissed'));break;
    case 'notifications':
      runAction(el,async()=>{
        if(!('Notification' in window)) throw Error('Browser notifications are not supported here.');
        const permission=await Notification.requestPermission();
        if(permission!=='granted') throw Error('Notification permission was not granted. In-app reminders remain available.');
        toast('Browser notifications enabled.');
      });break;
    case 'export': runAction(el,async()=>{
      const data=await request('/api/export');
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='personal-health-manager-'+localDate()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Export downloaded.');
    });break;
    case 'delete': showDialog('delete',`<p>This permanently deletes the profile, check-ins, plans, reminders, practice sessions and conversations stored for this workspace.</p><div class="button-row">${btn('Cancel','close','','outline')}${btn('Delete permanently','confirm-delete','','danger')}</div>`);break;
    case 'confirm-delete': runAction(el,async()=>{
      await request('/api/delete',{});closeDialog();draft=null;draftCheckin={};chatRequest=null;step=0;reminderDue=0;practiceSession=null;
      localStorage.removeItem('phm_snooze');removeReminderAlert();await refresh();navigate('welcome');toast('Workspace data deleted.');
    });break;
  }
});
document.addEventListener('submit',e=>{
  const form=e.target; e.preventDefault();
  const submit=form.querySelector('[type="submit"]'), f=new FormData(form);
  if(form.id==='onboard-form') {
    try {
      if(step===2) draftCheckin=Object.fromEntries(['sleepHours','stress','energy'].filter(k=>f.get(k)!=='' && f.has(k)).map(k=>[k,f.get(k)]));
      draft=formProfile(form,draft || defaults());
      if(step<2) {step++;render();return;}
      runAction(submit,async()=>{
        await request('/api/profile',draft);
        if(Object.keys(draftCheckin).length) await request('/api/checkin',draftCheckin);
        await refresh();
        try {await request('/api/plan/generate',{});await refresh();} catch {toast('Workspace created. Generate your plan from the dashboard.',true);}
        draft=null;draftCheckin={};step=0;navigate('dashboard');
      });
    } catch(err) {toast(err.message,true);}
  } else if(form.id==='profile-form') {
    runAction(submit,async()=>{
      const p=formProfile(form,state.profile);await saveAndRefresh('/api/profile',p,'Profile saved.');
      reminderDue=0;
    });
  } else if(form.id==='calendar-form') {
    runAction(submit,async()=>{
      const file=f.get('calendarFile');
      if(!file?.size || file.size>10*1024*1024) throw Error('Choose an .ics file smaller than 10 MB.');
      const imported=importCalendar(await file.text(),localDate());
      await request('/api/calendar/import',imported);
      await refresh();render();
      toast(imported.skipped?'Imported with '+imported.skipped+' unsupported event(s) skipped. Regenerate your plan.':'Calendar times imported. Regenerate your plan.');
    });
  } else if(form.id==='ai-consent-form') {
    runAction(submit,async()=>{
      await saveAndRefresh('/api/profile',{...state.profile,aiConsent:f.has('aiConsent')},
        f.has('aiConsent')?'AI sharing preference enabled.':'AI sharing turned off.');
    });
  } else if(form.id==='checkin-form') {
    runAction(submit,async()=>{await request('/api/checkin',Object.fromEntries(f));closeDialog();await refresh();render();toast('Check-in saved. Regenerate your plan to use it.');});
  } else if(form.id==='schedule-form') {
    runAction(submit,async()=>{
      const p=formProfile(form,state.profile);await request('/api/profile',p);closeDialog();await refresh();render();reminderDue=0;toast('Schedule saved. Regenerate your plan to update it.');
    });
  } else if(form.id==='reschedule-form') {
    runAction(submit,async()=>{await request('/api/plan/item',{id:form.dataset.id,time:f.get('time')});closeDialog();await refresh();render();toast('Activity rescheduled.');});
  } else if(form.id==='reminder-form') {
    runAction(submit,async()=>{
      const p={...state.profile,breakMinutes:Number(f.get('breakMinutes')),reminders:f.has('reminders'),
        desktopReminders:f.has('desktopReminders'),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone};
      await saveAndRefresh('/api/profile',p,'Reminder settings saved.');reminderDue=0;
    });
  } else if(form.id==='chat-form') sendChat(String(f.get('message')||''),submit);
});
window.addEventListener('hashchange',routeFromHash);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && menuOpen) {menuOpen=false;render();document.querySelector('.mobile-nav .mobile-tab:last-child')?.focus();}
  if(e.key==='Tab' && menuOpen) {
    const elements=[...document.querySelectorAll('.sidebar a[href], .sidebar button:not([disabled])')];
    const first=elements[0], last=elements[elements.length-1];
    if(e.shiftKey && document.activeElement===first) {e.preventDefault();last?.focus();}
    else if(!e.shiftKey && document.activeElement===last) {e.preventDefault();first?.focus();}
  }
});
document.addEventListener('click',e=>{
  const link=e.target.closest('.sidebar a[href^="#"]');
  if(link && menuOpen && link.getAttribute('href')===location.hash) {e.preventDefault();menuOpen=false;render();}
});
async function init() {
  try {
    await refresh();routeFromHash();tickReminders();setInterval(tickReminders,15000);setInterval(tickPractice,250);
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden && practiceSession?.running) {pausePractice();render();}
    });
  }
  catch(e) {app.innerHTML=`<div class="loading-screen"><h2>Unable to load workspace</h2><p>${esc(e.message || 'Please try again.')}</p><button class="button primary" id="retry">Try again</button></div>`;document.querySelector('#retry').onclick=init;}
}
init();
