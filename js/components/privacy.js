import * as vault from '../modules/vault.js';
import {e,h,t,button} from '../ui.js?v=31';

const $=s=>document.querySelector(s);
const password=(name='secret',label='secret',min=8)=>`<label>${h(label)}<input name="${name}" type="password" autocomplete="new-password" minlength="${min}" required></label>`;
const date=n=>new Date(n).toLocaleString(document.documentElement.lang);
const action=(id,key)=>`<button class="secondary" type="button" id="${id}">${h(key)}</button>`;
const retry=()=>location.reload();
export async function startVault(initial){
  const row=await vault.connect();
  if(!vault.secured())return vault.initialize(row,initial,t('household')+' 1');
  const root=$('#startup');
  root.innerHTML=`<h1>Escale</h1><form id="unlock">${password('secret','unlockCode',1)}
    <p role="alert"></p><button class="primary">${h('unlock')}</button>
    ${vault.biometric()?action('platform','passkey'):''}</form>`;
  root.querySelector('input').autocomplete='current-password';
  root.querySelector('input').focus();
  return new Promise(resolve=>{
    let busy=false;
    const enter=async device=>{
      if(busy)return;
      busy=true;
      try{
        await vault.initialize(row,null,null,device?await vault.unlockDevice():root.querySelector('input').value);
        root.textContent='';resolve();
      }catch{root.querySelector('[role=alert]').textContent=t('unlockError');}
      finally{busy=false;}
    };
    $('#unlock').onsubmit=event=>{event.preventDefault();enter(false);};
    $('#platform')?.addEventListener('click',()=>enter(true));
  });
}

let last=Date.now(),locking=false;
async function lock(){
  if(locking)return;
  locking=true;
  document.documentElement.classList.add('locking');
  try{await vault.flush();retry();}
  catch{
    const gate=document.createElement('form');
    gate.id='emergency';
    gate.innerHTML=`<p>${h('saveFailed')}</p>${password('current','unlockCode',1)}<button class="primary">${h('unlock')}</button><p role="alert"></p>`;
    if($('#dialog')?.open)$('#dialog').close();
    document.body.inert=true;
    document.documentElement.append(gate);
    gate.onsubmit=async ev=>{
      ev.preventDefault();
      try{
        await vault.verify(gate.querySelector('input').value);
        gate.remove();document.body.inert=false;
        document.documentElement.classList.remove('locking');last=Date.now();locking=false;
      }catch{gate.querySelector('[role=alert]').textContent=t('unlockError');}
    };
  }
}
export function lockTimer(){
  last=Date.now();
  function check(){
    if(vault.secured()&&Date.now()-last>=vault.timeout()*60000)lock();
  }
  for(const name of ['keydown','pointerdown','wheel','input'])window.addEventListener(name,()=>{
    check();last=Date.now();
  },true);
  document.addEventListener('visibilitychange',check);
  window.addEventListener('pageshow',check);
  setInterval(check,5000);
}

// A separate projection never renders money, notes, names of participants or references.
function reading(plan,guest){
  const list=plan.vacations.filter(v=>v.status!=='rejected').concat(plan.events).sort((a,b)=>a.start.localeCompare(b.start));
  const html=`<main class="panel reader"><h2>${h(guest?'guest':'discreet')}</h2>
    <p>${h('readOnly')}</p>${action('exitReader','close')}
    ${list.map(v=>`<article><b>${e(v.start)} – ${e(v.end)}</b> · ${guest?e(v.title):h(v.type??'events')}</article>`).join('')||h('noBooking')}</main>`;
  $('#dialog').close();
  document.body.innerHTML=html;
  window.addEventListener('keydown',event=>event.stopImmediatePropagation(),true);
  window.addEventListener('click',event=>event.stopImmediatePropagation(),false);
  $('#exitReader').onclick=retry;
}

export function privacy({open,commit,notice,initial,exportFile,stop}){
  const home=vault.current(),plan=home.plan,secured=vault.secured();
  const recent=home.copies[0]?.date;
  const again=()=>privacy({open,commit,notice,initial,exportFile,stop});
  const summary=key=>`<summary>${h(key)}</summary>`;
  const line=(k,v)=>`<p class="statline"><span>${h(k)}</span><b>${e(v)}</b></p>`;
  const details=(k,body)=>`<details>${summary(k)}${body}</details>`;
  const backupTitle=recent&&Date.now()-recent<7*86400000?'healthy':'makeCopy';
  open(t('privacy'),`<div id="vault" class="finances">
    ${line('household',home.name)}${line('encryption',secured?'AES-GCM':t('off'))}
    ${line('localSize',(new Blob([JSON.stringify(vault.workspace)]).size/1024).toFixed(1)+' KB')}
    ${line(backupTitle,recent?date(recent):'—')}${line('copiesCount',home.copies.length)}
    <div class="quickline">${secured?action('lockNow','lock'):''}${action('discreet','discreet')}${action('guest','guest')}</div>
    ${details('households',`<form id="houseForm"><label>${h('household')}<select name="home">${vault.workspace.homes.map((x,i)=>`<option value="${i}" ${x===home?'selected':''}>${e(x.name)}</option>`).join('')}</select></label>
      <button class="secondary" value="switch">${h('switchHome')}</button>
      <label>${h('name')}<input maxlength="60" name="label"></label>
      <button class="secondary" value="rename">${h('renameHome')}</button><button class="primary" value="new">${h('newHome')}</button></form>`)}
    ${details('lockSettings',`<p>${h('pinHelp')}</p><form id="pinForm">${secured?password('current','unlockCode',1):''}${password()}${password('repeat','confirmCode')}
      <label>${h('timeout')}<input type="number" name="idle" min="1" max="120" required value="${vault.timeout()}"></label>
      <button class="primary">${h('save')}</button></form>
      ${secured?action('removePin','removePin')+(window.PublicKeyCredential?action('enroll','passkey'):''):''}`)}
    ${details('allData',`<p>${h('backupSecret')}</p>
      <form id="downloadAll">${password('secret','backupPassword',12)}${password('repeat','confirmCode',12)}
      <button class="primary">${h('allData')}</button></form>
      <form id="restoreAll"><label>${h('restoreAll')}<input required type="file" name="file" accept=".json"></label>
      ${password('secret','backupPassword',1)}<button class="secondary">${h('restore')}</button></form>`)}
    ${details('trash',home.trash.map(({time,item},i)=>`<p>${e(item.title??item.name)} · ${date(time)}
      <button class="secondary" data-recover="${i}">${h('restore')}</button></p>`).join('')||'—')}
    ${details('activityLog',home.log.map(r=>`<p>${date(r.time)} · ${h(r.action)} · ${h(r.section)} · ${e(r.label)}</p>`).join('')||'—')}
    ${button('backups','copies','download','secondary')}<p role="alert"></p></div>`);
  const root=$('#vault');
  const run=fn=>async ev=>{
    ev.preventDefault();
    if(root.inert)return;
    const form=ev.currentTarget;
    const data=form.tagName==='FORM'?new FormData(form):null;
    const command=ev.submitter?.value;
    root.inert=true;
    try{
      if(data?.has('repeat')&&data.get('secret')!==data.get('repeat'))throw Error('mismatch');
      if(secured&&['pinForm','removePin','enroll'].includes(form.id)){
        const field=$('#pinForm [name=current]');
        const secret=field.value;
        field.value='';
        await vault.verify(secret);
      }
      await fn(data,command);
    }catch(error){root.querySelector('[role=alert]').textContent=t(error.message==='mismatch'?'mismatch':'vaultError');}
    finally{root.inert=false;}
  };
  $('#houseForm').onsubmit=run(async(d,cmd)=>{
    const label=d.get('label').trim();
    if(cmd!=='switch'&&!label)throw Error('label');
    const data=structuredClone(vault.workspace);
    if(cmd==='new'){
      data.homes.push(vault.household(label,structuredClone(initial)));
      data.active=data.homes.length-1;
    }else if(cmd==='rename')data.homes[Number(d.get('home'))].name=label;
    else data.active=Number(d.get('home'));
    stop();await vault.replaceWorkspace(data);retry();
  });
  $('#pinForm').onsubmit=run(async d=>{
    stop();await vault.protect(d.get('secret'),Number(d.get('idle')));again();notice(t('saved'));
  });
  $('#removePin')?.addEventListener('click',run(async()=>{
    if(!confirm(t('removePin')+' ?'))return;
    stop();await vault.protect(null);again();
  }));
  $('#enroll')?.addEventListener('click',run(async()=>{await vault.enroll();notice(t('saved'));}));
  const enrollButton=$('#enroll');
  if(enrollButton&&PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable){
    PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().then(ok=>{if(!ok)enrollButton.hidden=true}).catch(()=>{});
  }
  $('#lockNow')?.addEventListener('click',lock);
  for(const id of ['guest','discreet'])$('#'+id)?.addEventListener('click',run(async()=>{
    stop();await vault.flush();reading(plan,id==='guest');
  }));
  $('#downloadAll').onsubmit=run(async d=>{
    const box=await vault.pack(vault.workspace,d.get('secret'));
    await exportFile('Escale-all-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(box),'application/json');
    $('#downloadAll')?.reset();
  });
  $('#restoreAll').onsubmit=run(async d=>{
    const file=d.get('file');
    if(file.size>100*1024*1024)throw Error();
    const data=vault.checkWorkspace(await vault.unpack(JSON.parse(await file.text()),d.get('secret')));
    if(!confirm(t('replaceAll')))return;
    stop();await vault.replaceWorkspace(data);retry();
  });
  for(const btn of root.querySelectorAll('[data-recover]'))btn.onclick=run(()=>{
    const index=Number(btn.dataset.recover),row=home.trash[index],rows=plan[row.section];
    if(rows.some(x=>x.id?x.id===row.item.id:JSON.stringify(x)===JSON.stringify(row.item)))throw Error();
    home.trash.splice(index,1);
    try{commit({...plan,[row.section]:[...rows,row.item]});}catch(error){home.trash.splice(index,0,row);throw error;}
    again();
  });
}
