import {validate,load,snapshots} from './storage.js';

const bytes=n=>crypto.getRandomValues(new Uint8Array(n));
const text=new TextEncoder();
const encode=data=>{
  const arr=new Uint8Array(data);
  let result='';
  for(let i=0;i<arr.length;i+=8192)result+=String.fromCharCode(...arr.subarray(i,i+8192));
  return btoa(result);
};
const decode=str=>Uint8Array.from(atob(str),ch=>ch.charCodeAt(0));
const keyFrom=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function derive(secret,salt){
  const key=await crypto.subtle.importKey('raw',text.encode(secret),'PBKDF2',false,['deriveBits']);
  return crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:decode(salt),iterations:600000},key,256);
}
async function seal(value,key,context){
  const iv=bytes(12);
  const buffer=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:text.encode(context)},key,text.encode(JSON.stringify(value)));
  return {iv:encode(iv),ciphertext:encode(buffer)};
}
async function unseal(box,key,context){
  const buffer=await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(box.iv),additionalData:text.encode(context)},key,decode(box.ciphertext));
  return JSON.parse(new TextDecoder().decode(buffer));
}
export async function pack(value,password){
  const salt=encode(bytes(16)),key=await keyFrom(await derive(password,salt));
  return {escale:'backup-1',salt,...await seal(value,key,'escale-backup-1')};
}
export async function unpack(box,password){
  if(box.escale!=='backup-1')throw Error('format');
  return unseal(box,await keyFrom(await derive(password,box.salt)),'escale-backup-1');
}

const days30=30*86400000;
export function household(name,plan){
  return {name,plan,trash:[],log:[],copies:[]};
}
export function checkWorkspace(value){
  if(value?.format!==1||!Array.isArray(value.homes)||!Number.isInteger(value.active)||!value.homes[value.active])throw Error('format');
  for(const entry of value.homes){
    validate(entry.plan);
    if(typeof entry.name!=='string'||!Array.isArray(entry.log)||!Array.isArray(entry.trash)||!Array.isArray(entry.copies))throw Error('format');
    for(const row of entry.copies)validate(row.plan);
    if(entry.log.some(r=>!Number.isFinite(r?.time)||!['add','edit','delete'].includes(r.action)||
      !['settings','family','vacations','events','holidays','schoolHolidays','exclusions'].includes(r.section)))throw Error('format');
    entry.trash=entry.trash.filter(row=>Number.isFinite(row.time)&&row.time>Date.now()-days30);
    for(const row of entry.trash){
      if(!['events','vacations','exclusions','holidays','schoolHolidays'].includes(row.section)||!row.item)throw Error('format');
    }
  }
  return value;
}
export function record(home,next){
  const time=Date.now();
  home.trash=home.trash.filter(row=>row.time>time-days30);
  const changes=[];
  for(const section of ['vacations','events','exclusions','holidays','schoolHolidays','family']){
    const before=home.plan[section],after=next[section];
    const identify=row=>row.id??JSON.stringify(row);
    const previous=new Map(before.map(row=>[identify(row),row]));
    for(const item of after){
      const old=previous.get(identify(item));
      previous.delete(identify(item));
      if(JSON.stringify(old)!==JSON.stringify(item))changes.push({section,action:old?'edit':'add',label:item.title??item.name??""});
    }
    for(const item of previous.values()){
      changes.push({section,action:'delete',label:item.title??item.name??""});
      if(section!=='family'&&(item.id||home.plan.year===next.year))home.trash.unshift({time,section,item});
    }
  }
  if(!changes.length)changes.push({section:'settings',action:'edit',label:String(next.year)});
  home.log=[...changes.map(change=>({...change,time})),...home.log].slice(0,200);
  home.plan=next;
}

let db,revision=0,protection={},rawKey,queue=Promise.resolve(),failure;
export let workspace;
export const current=()=>workspace.homes[workspace.active];
export const secured=()=>!!protection.salt;
export const biometric=()=>!!protection.device;
export function connect(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('escale-vault',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('vault');
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      db=req.result;
      const read=db.transaction('vault').objectStore('vault').get('account');
      read.onerror=()=>reject(read.error);
      read.onsuccess=()=>{
        const row=read.result;
        revision=row?.revision??0;
        protection=row?.protection??{};
        resolve(row);
      };
    };
  });
}
// Store older snapshots as top-level differences from the next newer plan.
// Portable encrypted exports still contain independent complete plans.
export function compact(value){
  const copy=structuredClone(value);
  for(const home of copy.homes){
    let newer=home.plan;
    home.copies=home.copies.map(({date,plan})=>{
      const fields=Object.entries(plan).filter(([k,v])=>JSON.stringify(v)!==JSON.stringify(newer[k]));
      const removed=Object.keys(newer).filter(k=>!Object.hasOwn(plan,k));
      newer=plan;
      return {date,fields,removed};
    });
  }
  copy.format=2;
  return copy;
}
export function expand(value){
  if(value?.format===1)return value;
  if(value?.format!==2)throw Error('format');
  const copy=structuredClone(value);
  for(const home of copy.homes){
    let newer=home.plan;
    home.copies=home.copies.map(({date,fields,removed})=>{
      if(!Number.isFinite(date)||!Array.isArray(fields)||!Array.isArray(removed))throw Error('format');
      const plan={...newer,...Object.fromEntries(fields)};
      for(const key of removed)delete plan[key];
      newer=plan;
      return {date,plan};
    });
  }
  copy.format=1;
  return copy;
}
async function checksum(value){
  return encode(await crypto.subtle.digest('SHA-256',text.encode(JSON.stringify(value))));
}

async function store(data,config){
  const digest=await checksum(data);
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('vault','readwrite'),table=tx.objectStore('vault');
    const req=table.get('account');
    req.onsuccess=()=>{
      if((req.result?.revision??0)!==revision){tx.abort();return;}
      table.put({revision:revision+1,protection:config,data,digest},'account');
    };
    tx.onabort=()=>reject(tx.error??Error('concurrent change'));
    tx.oncomplete=()=>{revision++;try{localStorage.setItem('escale-revision38',String(revision))}catch{}resolve();};
  });
}
// Compression happens before optional encryption. Portable exports retain their format.
export async function compressWorkspace(snapshot){
  if(!globalThis.CompressionStream||!globalThis.DecompressionStream)return snapshot;
  const raw=text.encode(JSON.stringify(snapshot));
  if(raw.length<65536)return snapshot;
  try{
    const zipped=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
    if(zipped.byteLength*4/3<raw.length)return {format:'gzip36',data:encode(zipped)};
  }catch{ /* Keep the uncompressed snapshot when the codec is unavailable. */ }
  return snapshot;
}
export async function decompressWorkspace(snapshot){
  if(snapshot?.format!=='gzip36')return snapshot;
  const stream=new Blob([decode(snapshot.data)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).json();
}
export function persist(){
  const snapshot=compact(workspace),key=rawKey,config=protection;
  const job=queue.then(async()=>{
    const compressed=await compressWorkspace(snapshot);
    const data=key?await seal(compressed,await keyFrom(key),'escale-local-1'):compressed;
    await store(data,config);
    failure=null;
  });
  queue=job.catch(error=>{failure=error;});
  return job;
}
export async function flush(){await queue;if(failure)throw failure;}
export async function initialize(row,initial,name,secret){
  if(row){
    const key=secured()?(typeof secret==='string'?await derive(secret,protection.salt):secret):null;
    if(row.digest&&await checksum(row.data)!==row.digest)throw Error('format');
    workspace=checkWorkspace(expand(await decompressWorkspace(key?await unseal(row.data,await keyFrom(key),'escale-local-1'):row.data)));
    rawKey=key;
    return;
  }
  const home=household(name,load()??structuredClone(initial));
  home.copies=snapshots();
  workspace=checkWorkspace({format:1,active:0,homes:[home]});
  await persist();
  localStorage.removeItem('escale-planner-v1');
  localStorage.removeItem('escale-snapshots-v1');
}
export async function verify(secret){
  const key=new Uint8Array(await derive(secret,protection.salt));
  const current=new Uint8Array(rawKey);
  let diff=key.length^current.length;
  for(let i=0;i<key.length;i++)diff|=key[i]^current[i];
  if(diff)throw Error('unlockError');
}
export async function protect(secret,minutes){
  const salt=encode(bytes(16));
  const key=secret?await derive(secret,salt):null;
  const config=key?{salt,minutes}:{};
  await flush();
  const snapshot=compact(workspace);
  const compressed=await compressWorkspace(snapshot);
  const data=key?await seal(compressed,await keyFrom(key),'escale-local-1'):compressed;
  await store(data,config);
  rawKey=key;
  protection=config;
}
export const timeout=()=>protection.minutes??5;
export async function replaceWorkspace(data){
  const original=workspace;
  workspace=checkWorkspace(data);
  try{await persist();}catch(error){workspace=original;throw error;}
}

// A platform credential must provide PRF output. A successful UI prompt alone
// cannot decrypt the vault. No password or raw key is stored with the credential.
async function deviceKey(device){
  const assertion=await navigator.credentials.get({publicKey:{
    challenge:bytes(32),userVerification:'required',timeout:60000,
    allowCredentials:[{type:'public-key',id:decode(device.id),transports:['internal']}],
    extensions:{prf:{eval:{first:decode(device.salt)}}}
  }});
  const result=assertion.getClientExtensionResults().prf?.results?.first;
  if(!result)throw Error('PRF unavailable');
  return keyFrom(result);
}
export async function enroll(){
  if(!rawKey)throw Error('lock');
  const credential=await navigator.credentials.create({publicKey:{
    challenge:bytes(32),rp:{name:'Escale'},user:{id:bytes(32),name:'Escale',displayName:'Escale'},
    pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
    authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required'},
    extensions:{prf:{}},timeout:60000
  }});
  if(!credential.getClientExtensionResults().prf?.enabled)throw Error('PRF unavailable');
  const device={id:encode(credential.rawId),salt:encode(bytes(32))};
  device.wrap=await seal(encode(rawKey),await deviceKey(device),'escale-device-1');
  protection={...protection,device};
  await persist();
}
export async function unlockDevice(){
  const d=protection.device;
  return decode(await unseal(d.wrap,await deviceKey(d),'escale-device-1'));
}
