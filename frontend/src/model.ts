export const frequencies = [
  {hz:174,name:'Grounding',type:'Solfeggio',color:'#9fa8ff'},
  {hz:285,name:'Inner Balance',type:'Solfeggio',color:'#79d8d1'},
  {hz:396,name:'Release',type:'Solfeggio',color:'#fcb47e'},
  {hz:417,name:'New Beginnings',type:'Solfeggio',color:'#e89acb'},
  {hz:432,name:'Harmony',type:'Tuning',color:'#73d8aa'},
  {hz:440,name:'Reference A',type:'Tuning',color:'#a7a9ff'},
  {hz:528,name:'Love & Renewal',type:'Solfeggio',color:'#f4b675'},
  {hz:639,name:'Connection',type:'Solfeggio',color:'#ed94be'},
  {hz:741,name:'Clarity',type:'Solfeggio',color:'#67cbe7'},
  {hz:852,name:'Awakening',type:'Solfeggio',color:'#a79bff'},
  {hz:963,name:'Divine Resonance',type:'Solfeggio',color:'#e5c479'},
] as const;
export type Frequency = typeof frequencies[number];
export const categories = ['Worlds & Environments','Themes & Interface','Terminals & Technology','Digital Companions','Identity & Collectibles','Audio & Visual Experiences','Decoration & Lifestyle'] as const;
export const seasons = ['Analog Genesis','Neon District','Zen Garden','Cosmic Signals','Midnight Café','Dragon Sanctuary','Divine Frequencies','OriginX Arcade Pop'] as const;
export const rarity = [{name:'Common',day:2,cost:500},{name:'Rare',day:7,cost:1750},{name:'Epic',day:30,cost:7500},{name:'Legendary',day:40,cost:10000},{name:'Mythic',day:50,cost:12500}] as const;
const names = ['Rainy Apartment','Green Phosphor','Retro CRT','BitBot','Analog Badge','Cyber Spectrum','Midnight Coffee'];
const legacyItems = categories.map((category,i)=>({id:`s01-${i}`,category,...rarity[[2,0,1,1,3,4,0][i]],rarity:rarity[[2,0,1,1,3,4,0][i]].name,name:names[i]}));
export const signatureThemes = [
 {id:'s01-celestial-pearl',theme:'celestial-pearl',name:'Celestial Pearl',tier:1,art:'/neon/theme-celestial-pearl.webp'},
 {id:'s01-analog-pixel',theme:'analog-pixel',name:'Analog Pixel',tier:2,art:'/neon/theme-analog-pixel.webp'},
 {id:'s01-astral-noir',theme:'astral-noir',name:'Astral Noir',tier:3,art:'/neon/theme-astral-noir.webp'},
] as const;
export const items = [...legacyItems,...signatureThemes.map(t=>({id:t.id,category:categories[1],...rarity[t.tier],rarity:rarity[t.tier].name,name:t.name}))];
export const DAY = 86_400_000, COOLDOWN=30*60_000;
export type Progress={welcomeStar?:boolean;start:number;day:string;count:number;credits:number;xp:number;readyAt:number;owned:string[]};
export const utcDay=(now:number)=>new Date(now).toISOString().slice(0,10);
export const initial=(now:number):Progress=>({start:now,day:utcDay(now),count:0,credits:0,xp:0,readyAt:0,owned:[]});
export function refresh(p:Progress,now:number):Progress {return p.day===utcDay(now)?p:{...p,day:utcDay(now),count:0};}
export function seasonDay(p:Progress,now:number){return Math.max(1,Math.floor((now-p.start)/DAY)+1);}
export function activate(p:Progress,now:number):Progress {p=refresh(p,now);if(p.count>=25||now<p.readyAt)return p;const count=p.count+1;return {...p,count,credits:p.credits+10,xp:p.xp+10,readyAt:count%5===0?now+COOLDOWN:p.readyAt};}
export function buy(p:Progress,id:string,now:number):Progress {const item=items.find(x=>x.id===id);const day=seasonDay(p,now);if(!item||day>60||day<item.day||p.credits<item.cost||p.owned.includes(id))return p;return {...p,credits:p.credits-item.cost,owned:[...p.owned,id]};}

// P31: undefined = unclaimed, false = stored, true = displayed.
export function claimLoungeGift(p:Progress):Progress {
  return p.welcomeStar===undefined ? {...p,credits:p.credits+50,welcomeStar:true} : p;
}
export function toggleLoungeStar(p:Progress):Progress {
  return p.welcomeStar===undefined ? p : {...p,welcomeStar:!p.welcomeStar};
}
