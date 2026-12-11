import {items,categories,type Progress} from './model.ts';
import {purchaseStatus} from './lounge-model.ts';
export const itemNames=['Apartamento lluvioso','Fósforo verde','CRT retro','BitBot','Insignia Analog','Espectro cibernético','Café de medianoche','Celestial Pearl','Analog Pixel','Astral Noir'];
export const categoryNames=['Mundos y entornos','Temas e interfaz','Terminales y tecnología','Compañeros digitales','Identidad y coleccionables','Experiencias audiovisuales','Decoración y estilo de vida'];
export const itemColors=['#a78bfa','#65efad','#56d8ff','#ef83e5','#f9bb64','#c487ff','#f5a4a0','#ead0ff','#ff81ce','#edc58e'];
export const rarityColors={Common:'#a2b2c9',Rare:'#56c6f3',Epic:'#bb8aff',Legendary:'#ffc365',Mythic:'#fa82d7'};
export type ShopFilter='all'|'ready'|'locked'|'owned';
const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function shopEntries(p:Progress,now:number,o:{query:string;category:string;tier:string;filter:ShopFilter;inventory:boolean}){return items.map((item,index)=>({item,index})).filter(({item,index})=>{const state=purchaseStatus(p,item.id,now);return (!o.inventory||state==='owned')&&(o.category==='all'||o.category===item.category)&&(o.tier==='all'||o.tier===item.rarity)&&(o.inventory||o.filter==='all'||state===o.filter)&&normalize(`${item.name} ${itemNames[index]} ${item.category} ${categoryNames[categories.indexOf(item.category)]} ${item.rarity}`).includes(normalize(o.query));});}
