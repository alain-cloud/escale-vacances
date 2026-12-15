import {weekday} from './dates.js';

export const works=(member,date)=>(member?.workdays??[1,2,3,4,5]).includes(weekday(date));

// The anchor is the first day at home. Extend the cycle in both directions.
export function atHome(child,date){
  if(!child.custody)return true;
  const delta=(Date.parse(date)-Date.parse(child.custody))/86400000;
  return ((delta%14)+14)%14<7;
}
