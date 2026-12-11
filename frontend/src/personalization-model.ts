import {categories,items,signatureThemes,type Progress} from './model.ts';
import {cleanEquipment,type Equipment} from './lounge-model.ts';
const slugs=['rainy-apartment','green-phosphor','retro-crt','bitbot','analog-badge','cyber-spectrum','midnight-coffee'] as const;
export function collectibleArt(id:unknown):string {const signature=signatureThemes.find(t=>t.id===id);if(signature)return signature.art;const i=items.slice(0,7).findIndex(t=>t.id===id);return `/collectibles/${slugs[i<0?4:i]}.svg`;}
export const visualizerStyles={
 'celestial-pearl':{name:'Lotus Wave',colors:['#b9a4ff','#fff1d0','#75d8f1'],kind:'lotus'},
 'analog-pixel':{name:'Pixel Signal',colors:['#63efda','#ff80dd','#9978f4'],kind:'pixel'},
 'astral-noir':{name:'Astral Orbit',colors:['#f7d59a','#d58ce7','#d3a365'],kind:'orbit'},
} as const;
export function visualizerFor(value:unknown){return typeof value==='string'&&Object.hasOwn(visualizerStyles,value)?visualizerStyles[value as keyof typeof visualizerStyles]:null;}
export function signalAmplitude(data:ArrayLike<number>,index:number,total:number){if(!data.length||!Number.isFinite(index)||!Number.isFinite(total)||total<=0)return 0;const value=data[Math.min(data.length-1,Math.max(0,Math.floor(index/total*data.length)))];return Number.isFinite(value)?Math.min(1,Math.abs(value)*9):0;}
export function collectionSlots(progress:Progress,gear:Equipment){const clean=cleanEquipment(gear,progress.owned);return categories.map(category=>({category,active:items.find(i=>i.id===clean[category])??null,owned:items.filter(i=>i.category===category&&progress.owned.includes(i.id))}));}
