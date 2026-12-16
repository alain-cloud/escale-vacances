import {currencies} from '../modules/finance.js';
import {territories} from '../modules/school.js';
import {button,e,h,t} from '../ui.js?v=26';
import {choices,field,input} from './eventForm.js';
/** Display the school zone or DROM territory name. */
export const zoneName = (zone,territory) => ['A','B','C'].includes(zone) ? t('zoneLabel',{zone}) : zone === 'DROM' ? territories[territory ?? 'guadeloupe'][0] : t('corse');
const colors={schoolHolidays:'#d3e9ff',holidays:'#f8e3d8',vacations:'#e9e3f7',events:'#f8eed3'};
const select = (name,options,value) => '<select name="'+name+'">'+choices(options,value)+'</select>';
const translated = keys => keys.map(key=>[key,t(key)]);
/** Render one editable family member. */
export function memberForm(member,year) {
  return `<fieldset class="family-fields" data-member="${e(member.id)}"><legend>${h('member')}</legend><div class="form-grid">
    ${field('name',input('memberName',member.name,'text','required maxlength="80"'))}
    ${field('role',select('role',translated(['parent','child']),member.role))}
    ${field('color',input('color',member.color,'color'))}
    ${field('cp',input('cp',member.cp ?? 25,'number','min="0" max="366" step="0.5" required'))}
    ${field('rtt',input('rtt',member.rtt ?? 10,'number','min="0" max="366" step="0.5" required'))}
    <label class="inline"><input name="schooled" type="checkbox" ${(member.schooled ?? member.role==='child')?'checked':''}>${h('schooled')}</label></div>
    <div class="rhythm">
      <div class="work-pattern"><div class="form-grid">
        ${field('accrual',input('accrual',member.accrual,'number','min="0" max="366" step="0.01"'))}
        <div>${field('carry',input('carry',member.carry?.[year]??0,'number','min="0" step="0.01"'))}
        ${year>1900?button('copyBalance','copyBalance','left','secondary'):''}</div>
        ${field('expires',input('expires',member.expiry?.[year],'date',`min="${year}-01-01" max="${year}-12-31"`))}
      </div><p>${h('creditHelp',{year})}</p><strong>${h('workPattern')}</strong><div class="weekday-options">${[1,2,3,4,5].map(day=>
        `<label class="inline"><input name="workday" type="checkbox" value="${day}" ${(member.workdays??[1,2,3,4,5]).includes(day)?'checked':''}>${new Intl.DateTimeFormat(document.documentElement.lang,{weekday:'short',timeZone:'UTC'}).format(new Date(Date.UTC(2024,0,day)))}</label>`).join('')}</div></div>
      <div class="custody-pattern">${field('custodyStart',input('custody',member.custody,'date'))}<small>${h('custodyHelp')}</small></div>
    </div>
    ${button('remove-member','remove',null,'danger')}
  </fieldset>`;
}
/** Render settings and manual data management links. */
export function settings(state) {
  return `<form id="settings-form"><div class="form-grid">
    ${field('year',input('year',state.year,'number','min="1900" max="2199" required'))}
    ${field('customArea',input('customArea',state.customArea,'text','maxlength="60"'))}
    <small>${h('customHelp')}</small>
    ${field('zone',select('zone',['A','B','C','Corse','DROM'].map(zone=>[zone,zone==='DROM'?'DROM':zoneName(zone)]),state.zone))}
    <div id="territory-field" ${state.zone==='DROM'?'':'hidden'}>${field('territory',select('territory',Object.entries(territories).map(([key,[name]])=>[key,name]),state.territory ?? 'guadeloupe'))}</div>
    ${field('region',select('region',[['metropole',t('metropole')],['alsace-moselle','Alsace-Moselle']],state.region ?? 'metropole'))}
    ${field('mode',select('mode',translated(['internet','manual','file']),state.mode ?? 'internet'))}
    ${field('weekStart',select('weekStart',[['1',t('monday')],['0',t('sunday')]],String(state.weekStart ?? 1)))}
    ${field('dateFormat',select('dateFormat',translated(['short','long','iso']),state.dateFormat ?? 'short'))}
    ${field('theme',select('theme',translated(['system','light','dark']),state.theme ?? 'light'))}
    </div><h3>${h('personalize')}</h3>
    <div class="form-grid">
      ${field('headline',input('headline',state.headline,'text','maxlength="80"'))}
      ${field('currency',select('currency',currencies.map(c=>[c,c]),state.currency??'EUR'))}
      ${field('palette',select('palette',translated(['ocean','plum','coral']),state.palette??'ocean'))}
      <label class="inline"><input name="useAccent" type="checkbox" ${state.accent?'checked':''}>${h('customColor')}</label>
      ${field('color',input('accent',state.accent??'#1756b5','color'))}
      ${field('textSize',select('textSize',translated(['normal','compact','comfort','large']),state.textSize??'normal'))}
    </div><small>${h('currencyHelp')}</small>
    <details class="wallet"><summary>${h('calendar')} · ${h('palette')}</summary>
      <label class="inline"><input name="useColors" type="checkbox" ${state.colors?'checked':''}>${h('customColor')}</label>
      <div class="form-grid">${Object.entries(colors).map(([k,value])=>field(k,input('color-'+k,state.colors?.[k]??value,'color'))).join('')}</div>
    </details>
    <fieldset><legend>${h('sections')}</legend><div class="weekday-options">${Object.entries({compare:'compareTitle',travel:'travel',agenda:'agenda',sidebar:'sidePanel',downloads:'downloads'}).map(([id,key])=>`<label class="inline"><input type="checkbox" name="visible" value="${id}" ${state.hiddenSections?.includes(id)?'':'checked'}>${h(key)}</label>`).join('')}</div></fieldset>
    <h3>${h('family')}</h3><div id="family-fields">${state.family.map(m=>memberForm(m,state.year)).join('')}</div>
    ${button('add-member','addMember','plus','secondary')}
    <p class="form-error" role="alert"></p>
    <div class="form-actions">${button('close','cancel',null,'secondary')}<button class="primary" type="submit">${h('save')}</button></div>
  </form>`;
}
/** Read settings, preserving member IDs for existing plans. */
export function readSettings(form,state) {
  const data = new FormData(form);
  return {...Object.fromEntries(['zone','territory','region','mode','dateFormat','theme','headline','palette','currency','textSize'].map(key=>[key,data.get(key)])),
    colors:data.has('useColors')?Object.fromEntries(Object.keys(colors).map(k=>[k,data.get('color-'+k)])):undefined,
    accent:data.has('useAccent')?data.get('accent'):undefined,
    customArea:data.get('customArea').trim(),
    ...(data.get('customArea').trim()?{mode:'manual'}:{}),
    hiddenSections:['compare','travel','agenda','sidebar','downloads'].filter(id=>!data.getAll('visible').includes(id)),
    year:Number(data.get('year')),weekStart:Number(data.get('weekStart')),
    family:[...form.querySelectorAll('[data-member]')].map(row=>{
      const read = key => row.querySelector('[name="'+key+'"]');
      const old=state.family.find(m=>m.id===row.dataset.member);
      const carry={...old?.carry,[state.year]:Number(read('carry').value)},expiry={...old?.expiry};
      if(read('expires').value)expiry[state.year]=read('expires').value;else delete expiry[state.year];
      return {...old,carry,expiry,accrual:read('accrual').value===''?undefined:Number(read('accrual').value),id:row.dataset.member,name:read('memberName').value.trim(),role:read('role').value,color:read('color').value,cp:Number(read('cp').value),rtt:Number(read('rtt').value),workdays:[...row.querySelectorAll('[name=workday]:checked')].map(el=>Number(el.value)),
        custody:read('custody').value||undefined,schooled:read('schooled').checked};
    })};
}
