export const LOVELACE=1_000_000;
export type FinanceTab='campaigns'|'royalties'|'stake';
export type VestingInput={principal:number;duration:number;elapsed:number;claimed:number};
function integer(n:number,min:number,max:number,label:string){if(!Number.isSafeInteger(n)||n<min||n>max)throw new RangeError(label);return n}
// Illustrative linear schedule, not a transaction builder or on-chain authorization.
export function vesting(input:VestingInput){
 const principal=integer(input.principal,1,Number.MAX_SAFE_INTEGER,'principal');
 const duration=integer(input.duration,1,365,'duration');
 const elapsed=integer(input.elapsed,0,duration,'elapsed');
 const vested=Number(BigInt(principal)*BigInt(elapsed)/BigInt(duration));
 const claimed=integer(input.claimed,0,vested,'claimed');
 return {principal,vested,claimed,claimable:vested-claimed,unvested:principal-vested,locked:principal-claimed,progress:elapsed/duration};
}
export function royalty(price:number,sales:number){
 integer(price,1,Number.MAX_SAFE_INTEGER,'price');integer(sales,0,10000,'sales');
 const gross=price*sales;if(!Number.isSafeInteger(gross))throw new RangeError('gross');
 // Apply per-sale rounding, matching the market's 5% example.
 const fee=Number(BigInt(price)*5n/100n)*sales;
 return {gross,fee,creator:gross-fee};
}
export function formatAda(amount:number,es:boolean){return (amount/LOVELACE).toLocaleString(es?'es-AR':'en-US',{minimumFractionDigits:2,maximumFractionDigits:6})+' ADA'}
export const poolProfiles=[{id:'community',en:'Community pool',es:'Pool comunitario',enDesc:'Community-operated infrastructure.',esDesc:'Infraestructura operada por una comunidad.'},{id:'independent',en:'Independent pool',es:'Pool independiente',enDesc:'Individual stake pool operator.',esDesc:'Operador independiente de stake pool.'},{id:'mission',en:'Mission-driven pool',es:'Pool con propósito',enDesc:'Pool with a stated social or creative mission.',esDesc:'Pool con una misión social o creativa declarada.'}] as const;
