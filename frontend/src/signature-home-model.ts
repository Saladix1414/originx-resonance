export const signatureSkins = ['celestial-pearl','analog-pixel','astral-noir'] as const;
export type SignatureSkin=typeof signatureSkins[number];
export function isSignatureSkin(value:unknown):value is SignatureSkin{return signatureSkins.some(s=>s===value)}
export const destinations=['Library','Studio','Hash Lounge','Seasonal Shop','Market','Finance','Stake Hub'] as const;
export type Destination=typeof destinations[number];
export function destinationRoute(d:Destination){if(d==='Seasonal Shop')return {page:'Hash Lounge',lounge:'shop',finance:'campaigns'} as const;if(d==='Stake Hub')return {page:'Finance',lounge:'terminal',finance:'stake'} as const;return {page:d,lounge:'terminal',finance:'campaigns'} as const;}
export function seasonPercent(day:number){return Math.min(100,Math.max(0,day/60*100))}
