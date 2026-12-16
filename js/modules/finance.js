import {round} from './allowance.js';

export const currencies=['EUR','USD','CAD','GBP','CHF','MAD','TND','JPY','AUD'];
export const categories=['transport','lodging','activities','meals','otherCost'];
export const fuel=(km,litres,price)=>round(km*litres*price/100);
export function validFinance(f){
  const cash=n=>Number.isFinite(n)&&n>=0&&n<=1e10;
  return f && cash(f.saved)&&cash(f.monthly)&& (f.limit==null||cash(f.limit))&&Array.isArray(f.parties)&&f.parties.length<=1000&&
    f.parties.every(p=>p&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=100&&cash(p.deposit)&&cash(p.paid)&&Number.isInteger(p.shares)&&p.shares>0&&p.shares<=1000);
}

// Split only the money actually paid. Distribute residual cents deterministically.
export function settle(parties){
  const payments=parties.map(p=>Math.round(p.paid*100)+Math.round(p.deposit*100));
  const sum=payments.reduce((n,x)=>n+x,0),weight=parties.reduce((n,p)=>n+p.shares,0);
  let cumulative=0,allocated=0;
  const rows=parties.map((p,i)=>{
    cumulative+=p.shares;
    const target=cumulative===weight?sum:Math.round(sum*(cumulative/weight));
    const share=target-allocated;
    allocated=target;
    return {...p,share:share/100,balance:payments[i]-share};
  });
  const transfers=[];
  const credits=rows.filter(p=>p.balance>0);
  for(const debtor of rows.filter(p=>p.balance<0)){
    while(debtor.balance<0){
      const creditor=credits[0],value=Math.min(creditor.balance,-debtor.balance);
      transfers.push({from:debtor.name,to:creditor.name,amount:value/100});
      creditor.balance-=value;debtor.balance+=value;
      if(!creditor.balance)credits.shift();
    }
  }
  return {paid:sum/100,rows,transfers};
}
export function totals(v){
  const f=v.finance??{saved:0,monthly:0,parties:[]};
  const result=settle(f.parties);
  const planned=round(Object.values(v.budget??{}).reduce((a,b)=>a+b,0));
  const total=v.actual??planned;
  const remaining=round(total-result.paid);
  const needed=Math.max(0,round(remaining-f.saved));
  return {...result,total,planned,remaining,needed,months:needed&&f.monthly?Math.ceil(needed/f.monthly):0,
    excess:f.limit==null?0:Math.max(0,round(Math.max(total,result.paid)-f.limit))};
}
