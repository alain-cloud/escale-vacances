import {travelForm,readTravel} from './travel.js?v=26';
import {leaveTypes,conflicts} from '../modules/optimizer.js';
import {e,h,money,button,uid} from '../ui.js?v=26';
export const collections = ['vacations','events','exclusions','holidays','schoolHolidays'];
/** Render options with escaped values and labels. */
export const choices = (values,selected) => values.map(([value,label])=>`<option value="${e(value)}" ${value===selected?'selected':''}>${e(label)}</option>`).join('');
/** Render a labeled form field. */
export const field = (key,control) => '<label><span>'+h(key)+'</span>'+control+'</label>';
/** Render an escaped form input. */
export const input = (name,value,type='text',attributes='') => `<input name="${name}" type="${type}" value="${e(value)}" ${attributes}>`;
import {categories as budgetKeys,validFinance} from '../modules/finance.js';
import {financeForm,readFinance,splitHTML} from './finance.js';
import {clashes,alternative} from '../modules/allowance.js';
/** Render the editor for an agenda item or official date. */
export function eventForm(section,item,state,editing=false) {
  const holiday = section === 'holidays', official = holiday || section === 'schoolHolidays';
  const date = holiday ? item.date : item.start;
  const number = (key,value) => field(key,input(key,value,'number','min="0" step="0.01"'));
  return `<form id="item-form">
    ${field(official?'name':'title',input('title',item.title ?? item.name,'text','required maxlength="160"'))}
    <div class="form-grid">${field(holiday?'date':'start',input('start',date,'date','required'))}${holiday ? '' : field('end',input('end',item.end ?? date,'date','required'))}</div>
    ${section === 'vacations' ? field('type','<select name="type">'+choices(leaveTypes.map(type=>[type,h(type)]),item.type ?? 'cp')+'</select>')+
      field('slot','<select name="slot">'+choices(['full','am','pm'].map(key=>[key,h(key)]),item.slot??'full')+'</select>')+
      field('approval','<select name="status">'+choices(['requested','approved','rejected'].map(key=>[key,h(key)]),item.status??(editing?'approved':'requested'))+'</select>')+
      '<fieldset><legend>'+h('members')+'</legend><div class="member-checks">'+state.family.map(member=>`<label class="inline"><input name="members" type="checkbox" value="${e(member.id)}" ${(item.members ?? state.family.filter(person=>person.role==='parent').map(person=>person.id)).includes(member.id)?'checked':''}>${e(member.name)}</label>`).join('')+'</div></fieldset>'+
      '<fieldset><legend>'+h('tripBudget')+'</legend><div class="form-grid">'+budgetKeys.map(key=>number(key,item.budget?.[key])).join('')+number('actual',item.actual)+field('due',input('due',item.due,'date'))+'</div><output id="budget-preview"></output></fieldset>'+financeForm(item)+'<div id="form-conflicts" class="warning" aria-live="polite"></div>' : ''}
    ${section==='vacations'?travelForm(item):''}
    ${section === 'events' ? '<div class="form-grid">'+field('color',input('color',item.color ?? '#805ad5','color'))+
      field('icon',input('icon',item.icon,'text','maxlength="12" placeholder="🎂"'))+
      field('repeat','<select name="repeat">'+choices(['none','weekly','yearly'].map(key=>[key,h(key)]),item.repeat ?? 'none')+'</select>')+
      field('reminder',input('reminder',item.reminder,'number','min="0" max="365"'))+number('eventBudget',item.budget)+'</div>' : ''}
    ${official ? '' : field('notes','<textarea name="notes" rows="3">'+e(item.notes)+'</textarea>')}
    <p class="form-error" role="alert"></p>
    <div class="form-actions">${editing?button('delete-item','delete',null,'danger'):''}${button('close','cancel',null,'secondary')}<button class="primary" type="submit">${h('save')}</button></div>
  </form>`;
}
/** Parse the editor fields into a state record. */
export function readEvent(form,section,id) {
  const data = new FormData(form);
  const title = data.get('title').trim(), start = data.get('start'), end = data.get('end');
  if (section==='holidays') return {name:title,date:start};
  if (section==='schoolHolidays') return {name:title,start,end};
  const item = {id:id ?? uid(),title,start,end,notes:data.get('notes')};
  if (section==='vacations') Object.assign(item,{slot:data.get('slot'),finance:readFinance(form),travel:readTravel(form),status:data.get('status'),actual:data.get('actual')===''?undefined:Number(data.get('actual')),due:data.get('due')||undefined,type:data.get('type'),members:data.getAll('members'),budget:Object.fromEntries(budgetKeys.map(key=>[key,Number(data.get(key))]))});
  if (section==='events') Object.assign(item,{color:data.get('color'),icon:data.get('icon'),repeat:data.get('repeat'),reminder:Number(data.get('reminder')),budget:Number(data.get('eventBudget'))});
  return item;
}
/** Update live budget and conflict feedback. */
export function preview(form,state) {
  const item = readEvent(form,'vacations','preview');
  form.querySelector('#split-result').innerHTML=validFinance(item.finance)?splitHTML(item):'';
  const total = Object.values(item.budget).reduce((a,b)=>a+b,0);
  form.querySelector('#budget-preview').innerHTML = h('budgetLine',{total:money(total),person:item.members.length?money(total/item.members.length):'—'});
  if (!item.start || !item.end || item.start>item.end || Date.parse(item.end)-Date.parse(item.start)>366*86400000) {
    form.querySelector('#form-conflicts').textContent = '';
    return;
  }
  const warnings = conflicts(item,state);
  item.id=form.dataset.rowId;
  const blocked=item.status==='rejected'?[]:clashes(state,item);
  const next=blocked.length?alternative(state,item):null;
  form.querySelector('#form-conflicts').innerHTML = (blocked.length?
    '<p>'+h('collision')+' · '+blocked.map(x=>e(x.title??x.name)).join(', ')+'</p>'+
    (next?'<button class="secondary" type="button" data-shift="'+next+'">'+h('moveTo')+' '+next+'</button>':h('noAlternative')):'')+
    warnings.exclusion.map(row=>'<p>'+h('conflictExclusion',{title:row.title})+'</p>').join('')+
    (warnings.away.length?'<p>'+h('awayWarning',{names:warnings.away.join(', ')})+'</p>':'')+
      (warnings.missed.length ? '<p>'+h('missed',{count:warnings.missed.length})+'</p>' : '')+
      (warnings.uncertain.length ? '<p>'+h('schoolPendingConflict')+'</p>' : '')+
    warnings.events.map(row=>'<p>'+h('conflictEvent',{title:row.title})+'</p>').join('');
}
