import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { minutes } from './planner.mjs';

export const desktopAvailable=process.platform==='win32';
export function reminderSlot(profile,now=new Date()) {
  if(!profile.onboarded || !profile.reminders || !profile.desktopReminders) return null;
  try {
    const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{
      timeZone:profile.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'
    }).formatToParts(now).map(p=>[p.type,p.value]));
    const current=Number(parts.hour)*60+Number(parts.minute);
    const start=minutes(profile.workStart), end=minutes(profile.workEnd), interval=Number(profile.breakMinutes);
    const elapsed=current-start;
    if(!Number.isFinite(start) || !Number.isFinite(end) || elapsed<=0 || current>=end || elapsed%interval!==0) return null;
    return parts.year+'-'+parts.month+'-'+parts.day+':'+elapsed;
  } catch {return null;}
}
export function showDesktopReminder() {
  return new Promise((resolve,reject)=>{
    if(!desktopAvailable) return reject(Error('Desktop notifications require Windows.'));
    const script=fileURLToPath(new URL('./desktop-reminder.ps1',import.meta.url));
    const child=spawn('powershell.exe',['-NoProfile','-NonInteractive','-File',script],{windowsHide:true,stdio:'ignore'});
    child.once('error',reject);
    child.once('exit',code=>code===0?resolve():reject(Error('Desktop notification could not be shown.')));
  });
}
