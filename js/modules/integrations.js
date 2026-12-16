import {add} from './dates.js';
import {occurrences} from './optimizer.js';

export function calendarLinks({title,start,end}) {
  const until=add(end,1);
  const dates=[start,until].map(d=>d.replaceAll('-','')).join('/');
  const google=new URLSearchParams({action:'TEMPLATE',text:title,dates});
  const outlook=new URLSearchParams({path:'/calendar/action/compose',rru:'addevent',
    subject:title,startdt:start+'T00:00:00',enddt:until+'T00:00:00',allday:'true'});
  return {
    'Google Calendar':'https://calendar.google.com/calendar/render?'+google,
    'Outlook.com':'https://outlook.live.com/calendar/0/deeplink/compose?'+outlook,
    'Microsoft 365':'https://outlook.office.com/calendar/0/deeplink/compose?'+outlook
  };
}

// A reminder stays visible from its lead date through the day it is due.
export function dueReminders(state,now,lead) {
  const rows=[];
  const push=(item,kind,date,days)=>{
    if(days>0 && date && date>=now && date<=add(now,days))
      rows.push({kind,date,title:item.title,key:JSON.stringify([kind,item.id,date])});
  };
  for(const [id,d] of (state.kit?.docs??[]).entries())push({id,title:d.name},'docs',d.until,90);
  const range={start:now,end:add(now,365)};
  for(const item of occurrences(state.events.filter(v=>v.reminder>0),range))
    push(item,'events',item.start,Math.min(item.reminder,365));
  for(const item of state.vacations){
    if(item.status==='rejected')continue;
    if(['trip','cp','rtt'].includes(item.type))push(item,'vacations',item.start,lead);
    push(item,'due',item.due,lead);
  }
  return rows.sort((a,b)=>a.date.localeCompare(b.date));
}
