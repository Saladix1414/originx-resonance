import {activate,buy,refresh,seasonDay,items,type Progress} from './model.ts';
export const DAILY_LIMIT=25, BATCH_SIZE=5, SEASON_LENGTH=60;
export type Equipment=Record<string,string>;
export function signalStatus(p:Progress,now:number){const current=refresh(p,now);const cooldown=Math.max(0,Math.ceil((current.readyAt-now)/1000));return {count:current.count,cooldown,remaining:Math.max(0,DAILY_LIMIT-current.count),batch:Math.min(5,Math.floor(current.count/5)+1-(cooldown>0&&current.count>0&&current.count%5===0?1:0)),filled:current.count%5||(current.count>0&&(cooldown>0||current.count>=25)?5:0),ready:current.count<DAILY_LIMIT&&cooldown===0};}
export function purchaseStatus(p:Progress,id:string,now:number){const item=items.find(i=>i.id===id);if(!item)return 'missing';if(p.owned.includes(id))return 'owned';const day=seasonDay(p,now);if(day>SEASON_LENGTH)return 'ended';if(day<item.day)return 'locked';if(p.credits<item.cost)return 'funds';return 'ready';}
export function demoSignal(p:Progress,now:number){return activate(p,now)}
export function redeem(p:Progress,id:string,now:number){return buy(p,id,now)}
export function cleanEquipment(raw:unknown,owned:string[]):Equipment{const out:Equipment={};if(!raw||typeof raw!=='object')return out;for(const item of items)if(owned.includes(item.id)&&(raw as Equipment)[item.category]===item.id)out[item.category]=item.id;return out;}
export function toggleEquipment(e:Equipment,id:string,owned:string[]):Equipment{const item=items.find(i=>i.id===id);if(!item||!owned.includes(id))return e;const next={...e};if(next[item.category]===id)delete next[item.category];else next[item.category]=id;return next;}
export function level(xp:number){return xp>=7500?'Master':xp>=3500?'Quantum':xp>=1500?'Cyber':xp>=500?'Digital':'Analog'}
