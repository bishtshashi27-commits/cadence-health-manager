// Read busy times from an exported iCalendar file. Event titles and descriptions are discarded.
const day = 86400000;
const dateKey = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
const utcKey = d => d.toISOString().slice(0,10);
const shift = (key,n) => utcKey(new Date(Date.parse(key+'T12:00:00Z')+n*day));
function wallStamp(key, time, zone) {
  const target = Date.parse(key+'T'+time+'Z');
  if (!Number.isFinite(target)) throw Error('Invalid calendar date.');
  if (!zone) return new Date(key+'T'+time).getTime();
  if (zone === 'UTC') return target;
  const fmt = new Intl.DateTimeFormat('en-GB', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  let guess = target;
  for (let i=0;i<3;i++) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(guess)).map(x=>[x.type,x.value]));
    const shown = Date.parse(p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute+':'+p.second+'Z');
    const delta = target-shown;
    if (!delta) return guess;
    guess += delta;
  }
  return guess;
}
function parseStamp(prop, overrideKey) {
  if (!prop) throw Error('Missing event time.');
  const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/.exec(prop.value);
  if (!m) throw Error('Unsupported event time.');
  const key = overrideKey || m[1]+'-'+m[2]+'-'+m[3];
  const time = (m[4]||'00')+':'+(m[5]||'00')+':'+(m[6]||'00');
  const zone = m[7]?'UTC':(/(?:^|;)TZID=([^;]+)/i.exec(prop.params)?.[1]?.replace(/^"|"$/g,'') || '');
  return {key,time,zone,allDay:!m[4],stamp:wallStamp(key,time,zone)};
}
export function importCalendar(text, first = dateKey(new Date())) {
  if (!text.includes('BEGIN:VCALENDAR')) throw Error('Choose an exported .ics calendar file.');
  const lines = text.replace(/\r?\n[ \t]/g,'').split(/\r?\n/);
  const events = []; let current = null;
  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') { current = {}; continue; }
    if (line === 'END:VEVENT') { if(current) events.push(current); current=null; continue; }
    if (!current) continue;
    const match = /^([^:]+):(.*)$/.exec(line);
    if (!match) continue;
    const [name,...params] = match[1].split(';');
    const key = name.toUpperCase();
    if (['DTSTART','DTEND','RRULE','EXDATE','RECURRENCE-ID','STATUS','TRANSP','UID','RDATE'].includes(key))
      (current[key] ||= []).push({params:params.join(';'),value:match[2]});
  }
  const overrides = new Set(events.filter(e=>e['RECURRENCE-ID']).map(e=>e.UID?.[0]?.value).filter(Boolean));
  const blocks = {}, last = shift(first,30); let skipped = 0;
  const add = (start,end) => {
    if (!(end>start) || end-start>7*day) return;
    for (let key=first;key<=last;key=shift(key,1)) {
      const a = new Date(key+'T00:00:00').getTime(), b = new Date(shift(key,1)+'T00:00:00').getTime();
      if (start>=b || end<=a) continue;
      const minutes = stamp => {const d=new Date(stamp); return d.getHours()*60+d.getMinutes();};
      const from = start<=a?0:minutes(start), to = end>=b?1440:minutes(end);
      if (to>from) (blocks[key] ||= []).push({start:from,end:to});
    }
  };
  for (const e of events) {
    if (e.STATUS?.[0]?.value==='CANCELLED' || e.TRANSP?.[0]?.value==='TRANSPARENT') continue;
    try {
      const s = parseStamp(e.DTSTART?.[0]);
      const finish = e.DTEND?.[0] ? parseStamp(e.DTEND[0]) : null;
      if (e['RECURRENCE-ID'] || e.RDATE || e.EXDATE || (e.UID && overrides.has(e.UID[0].value))) { skipped++; continue; }
      const duration = finish ? finish.stamp-s.stamp : s.allDay?day:0;
      if (!e.RRULE) { add(s.stamp,s.stamp+duration); continue; }
      const rule = Object.fromEntries(e.RRULE[0].value.split(';').map(v=>v.split('=')));
      if (!['DAILY','WEEKLY'].includes(rule.FREQ) || Object.keys(rule).some(k=>!['FREQ','INTERVAL','BYDAY','COUNT','UNTIL','WKST'].includes(k)) ||
          (rule.WKST && rule.WKST!=='MO') || (rule.FREQ==='DAILY' && rule.BYDAY)) { skipped++; continue; }
      const interval=Number(rule.INTERVAL || 1), count=Number(rule.COUNT || Infinity);
      if (!Number.isInteger(interval) || interval<1 || !(count>=1)) { skipped++; continue; }
      const weekdays=['SU','MO','TU','WE','TH','FR','SA'];
      const startDay=new Date(s.key+'T12:00:00Z').getUTCDay();
      const allowed=rule.BYDAY?rule.BYDAY.split(','):[weekdays[startDay]];
      if (allowed.some(v=>!weekdays.includes(v))) { skipped++; continue; }
      const weekOffset=(startDay+6)%7;
      const until=rule.UNTIL ? parseStamp({value:rule.UNTIL,params:s.zone && s.zone!=='UTC'?'TZID='+s.zone:''}).stamp : Infinity;
      const days=Math.round((Date.parse(last)-Date.parse(s.key))/day)+2;
      if (days>50000) { skipped++; continue; }
      let seen=0;
      for (let n=0;n<=days;n++) {
        const key=shift(s.key,n), weekday=weekdays[new Date(key+'T12:00:00Z').getUTCDay()];
        const matches=rule.FREQ==='DAILY'?n%interval===0:Math.floor((n+weekOffset)/7)%interval===0 && allowed.includes(weekday);
        if (!matches) continue;
        const stamp=wallStamp(key,s.time,s.zone);
        if (stamp>until || ++seen>count) break;
        add(stamp,stamp+duration);
      }
    } catch { skipped++; }
  }
  return {days:blocks,skipped};
}
