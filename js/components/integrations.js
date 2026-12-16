import {withSlot} from '../modules/allowance.js';
import {calendarLinks,dueReminders} from '../modules/integrations.js';
import {today} from '../modules/dates.js';
import {e,h,t,format,range,icon} from '../ui.js?v=23';

export function calendarDialog(item,state){
  const links=Object.entries(calendarLinks({...item,title:withSlot(item)})).map(([label,url])=>
    `<a href="${e(url)}" rel="noopener noreferrer" target="_blank" class="secondary">${icon('calendar')}${label} ↗</a>`).join('');
  return `<p><strong>${e(item.title)}</strong> · ${e(range(item,state))}</p>
    <p class="integration-hint">${h('calendarPrivacy')}</p><div class="providers">${links}</div>
    <p class="integration-hint">${h('icsHelp')}</p><button class="secondary" data-action="single-ics">${icon('download')}${h('singleICS')}</button>`;
}

export function reminderCenter(getState,preference,notice){
  const enabled=()=>preference('alerts')==='yes';
  const supported=()=>window.isSecureContext && 'Notification' in window && 'serviceWorker' in navigator;
  const lead=()=>Number(preference('lead')??3);
  const root=()=>document.querySelector('#reminders');
  let busy=false;
  async function notify(rows,day){
    if(busy||!rows.length||!enabled()||!supported()||Notification.permission!=='granted')return;
    busy=true;
    try{
      const reg=await navigator.serviceWorker.getRegistration();
      if(!reg?.active || !enabled())return;
      const saved=JSON.parse(preference('delivered')||'{}');
      const sent=new Set(saved.day===day?saved.keys:[]);
      const fresh=rows.filter(row=>!sent.has(row.key));
      if(!fresh.length)return;
      await reg.showNotification('Escale',{tag:'escale-reminders',
        icon:new URL('./assets/escale-icon-192.png',document.baseURI).href,
        body:t('alertBody',{n:fresh.length})});
      preference('delivered',JSON.stringify({day,keys:[...sent,...fresh.map(r=>r.key)]}));
    }catch{notice(t('alertFailure'));}
    finally{busy=false;}
  }
  function update(){
    const state=getState(),node=root();
    if(!state||!node)return;
    const day=today(),rows=dueReminders(state,day,lead());
    const blocked=!supported()||Notification.permission==='denied';
    const on=enabled()&&!blocked&&Notification.permission==='granted';
    node.innerHTML=`<div class="alert-heading"><strong>${h('alerts')} · ${rows.length}</strong>
      <button type="button" class="secondary" data-action="alert-settings">${h('alertSettings')}</button></div>
      ${rows.length?'<ul>'+rows.map(r=>`<li><b>${e(format(r.date,state,true))}</b> · ${h(r.kind)} · ${e(r.title)}</li>`).join('')+'</ul>':''}
      <small>${h(on?'alertsOn':'inApp')}</small>`;
    notify(rows,day);
  }
  function settings(){
    const allowed=supported()&&Notification.permission!=='denied';
    return `<form id="alert-form"><label>${h('alertLead')}<select name="lead">${[0,1,3,7,14,30].map(n=>`<option value="${n}" ${n===lead()?'selected':''}>${n||h('alertOff')}</option>`).join('')}</select></label>
    <p>${h('alertHelp')}</p><label class="inline"><input name="enabled" type="checkbox" ${allowed&&enabled()&&Notification.permission==='granted'?'checked':''} ${allowed?'':'disabled'}>${h('browserAlerts')}</label>
    <p>${h(allowed?'alertsOn':supported()?'alertDenied':'alertUnavailable')}</p>
    <div class="form-actions"><button class="primary" type="submit">${h('save')}</button></div></form>`;
  }
  document.addEventListener('submit',async event=>{
    if(event.target.id!=='alert-form')return;
    event.preventDefault();
    const data=new FormData(event.target);
    let ok=false;
    if(data.has('enabled')&&supported()){
      try{ok=await Notification.requestPermission()==='granted';}catch{}
      if(!ok)notice(t('alertDenied'));
    }
    preference('alerts',ok?'yes':'no');
    preference('lead',data.get('lead'));
    if(event.target.isConnected)event.target.closest('dialog').close();
    update();
  });
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
  window.addEventListener('storage',event=>{if(['escale-pref:alerts','escale-pref:lead'].includes(event.key))update();});
  setInterval(update,60000);
  return {update,settings};
}
