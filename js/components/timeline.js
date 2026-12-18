import {bounds,overlaps} from '../modules/dates.js';
import {conflicts,occurrences} from '../modules/optimizer.js';
import {button,e,h,icon,money,range} from '../ui.js?v=31';
/** Render the annual family agenda, budgets and conflict messages. */
export function timeline(state) {
  const year = bounds(state.year);
  const rows = [...['vacations','exclusions'].flatMap(section=>state[section].filter(item=>overlaps(item,year)).map(item=>({section,item}))),
    ...occurrences(state.events,year).map(item=>({section:'events',item}))].sort((a,b)=>a.item.start.localeCompare(b.item.start));
  return `<div class="section-head"><div><h2>${icon('list')}${h('agenda')}</h2><p>${h('agendaHelp')}</p></div><div class="source-actions">${button('create-exclusion','newExclusion',null,'secondary')}${button('create-event','newEvent','plus','secondary')}</div></div>
  <div id="reminders" aria-label="${h('alerts')}"></div>
  ${rows.length ? rows.map(({item,section})=>{
    const warnings = section === 'vacations' && item.status!=='rejected' ? conflicts(item,state) : null;
    const total = section === 'vacations' ? Object.values(item.budget ?? {}).reduce((a,b)=>a+b,0) : item.budget;
    return `<article class="agenda-row"><div class="agenda-main"><span class="dot ${section}" ${item.color ? 'style="background:'+e(item.color)+'"' : ''}></span><div><h3>${e([item.icon,item.title].filter(Boolean).join(' '))}</h3><p>${e(range(item,state))}${item.slot&&item.slot!=='full'?' · '+h(item.slot):''} · ${h(item.type ?? section)}${item.repeat && item.repeat !== 'none' ? ' · '+h(item.repeat) : ''}</p>
    ${item.members ? '<p><strong>'+h(item.status??'approved')+'</strong>'+(item.label36?' · '+e(item.label36):'')+(item.actual!=null?' · '+h('actual')+' '+money(item.actual):'')+(item.due?' · '+h('due')+' '+e(item.due):'')+'</p>':''}
    ${item.members ? '<p>'+e(item.members.map(id=>state.family.find(member=>member.id===id)?.name).filter(Boolean).join(', '))+'</p>' : ''}${item.notes?'<p>'+e(item.notes)+'</p>':''}
    ${total ? '<p>'+h(section==='vacations'?'budgetLine':'eventBudgetLine',{total:money(total),person:money(total/(item.members?.length || 1))})+'</p>' : ''}
    ${warnings ? '<div class="warning">'+warnings.exclusion.map(conflict=>'<p>'+h('conflictExclusion',{title:conflict.title})+'</p>').join('')+
      (warnings.away.length?'<p>'+h('awayWarning',{names:warnings.away.join(', ')})+'</p>':'')+
      (warnings.missed.length ? '<p>'+h('missed',{count:warnings.missed.length})+'</p>' : '')+
      (warnings.uncertain.length ? '<p>'+h('schoolPendingConflict')+'</p>' : '')+
      warnings.events.map(event=>'<p>'+h('conflictEvent',{title:event.title})+'</p>').join('')+'</div>' : ''}
    </div></div><div class="entry-actions">${item.status==='rejected'?'':`<button class="secondary" type="button" data-calendar="${section}" data-id="${e(item.id)}" data-start="${item.start}" data-end="${item.end}">${icon('calendar')}${h('addCalendar')}</button>`}<button class="secondary" type="button" data-edit="${section}" data-id="${e(item.id)}">${h('edit')}</button></div></article>`;
  }).join('') : '<p class="agenda-empty">'+h('emptyAgenda')+'</p>'}`;
}
