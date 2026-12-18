import {account,month} from '../modules/allowance.js';
import {today} from '../modules/dates.js';
import {button,e,h,icon,range} from '../ui.js?v=31';
/** Render ranked bridge windows. */
export function recommendations(state, options, expanded) {
  return `<section class="panel bridge" id="ponts"><div class="panel-heading"><span class="panel-icon mint">${icon('sparkle')}</span><div><h2>${h('bridges')}</h2><p>${h('bridgesHelp')}</p></div></div>
    ${options.length ? options.slice(0,expanded ? 12 : 3).map((item,i)=>`<article class="suggestion"><div class="suggestion-top"><time datetime="${item.start}">${e(range(item,state))}</time><span class="score">×${new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:1}).format(item.score)}</span></div><h3>${e(item.holiday?.name ?? '') || h('schoolBreak')}</h3><div class="suggestion-bottom"><span>${h('reason',item)}</span><button type="button" class="recommend-button" data-idea="${i}" aria-label="${h('planFor',{dates:range(item,state)})}">${icon('arrow')}</button></div>${item.school ? '<p class="school-match">'+icon('check')+h('schoolMatch')+'</p>' : ''}</article>`).join('') : '<p class="empty">'+h('emptyIdeas')+'</p>'}
    ${options.length > 3 ? button('ideas',expanded ? 'lessIdeas' : 'allIdeas',null,'full-button') : ''}
  </section>`;
}
/** Render separate annual CP and RTT balances for each parent. */
export function balances(state) {
  const parents = state.family.filter(member=>member.role==='parent');
  return `<section class="panel" id="balances"><div class="panel-heading"><span class="panel-icon lavender">${icon('users')}</span><div><h2>${h('balances')}</h2><p>${h('balancesHelp')}</p></div></div>
  ${parents.map(member => {
    const a=account(state,member);
    const counts=[{type:'cp',used:a.usedCP,total:a.cp+a.usedCP},{type:'rtt',used:a.usedRTT,total:a.rtt+a.usedRTT}];
    const now=today(),m=state.year===Number(now.slice(0,4))?month(now):12;
    return `<div class="balance"><div class="person"><span class="avatar" style="--member:${e(member.color)}">${e(member.profile36?.avatar||member.name.trim().slice(0,1).toUpperCase())}</span><strong>${e(member.name)}</strong></div>${counts.map(({type,used,total})=>`<div class="balance-row ${used>total?'over':''}"><span>${h(type==='cp'?'cpShort':'rtt')}</span><progress max="${total || 1}" value="${Math.min(used,total)}" aria-label="${h(type)}"></progress><span>${h('balanceCount',{left:total-used,total})}</span></div>`).join('')}${member.accrual!=null?`<small>${h('earnedBalance')} · ${a.credit[m-1]}</small>`:''}
    ${member.expiry?.[state.year]||a.rttCredit?`<p class="${a.late||now>a.expiry?'warning':''}">RTT · ${h('expires')} ${a.expiry}</p>`:''}
    ${a.late||a.credit.some(n=>n<0)||a.rttCredit?.some(n=>n<0)?'<p class="warning">'+h('invalidCredit')+'</p>':''}
    ${counts.some(item=>item.used>item.total)?'<p class="warning">'+h('quotaExceeded')+'</p>':''}</div>`;
  }).join('') || '<p class="empty">'+h('emptyParents')+'</p>'}</section>`;
}
