import type {Project,SoundId} from './studio-model';
export type Genre='spiritual'|'ambient'|'arcade';
export type Listing={id:string;en:string;es:string;genre:Genre;price:number;cover:string;bpm:number;hz:number;voices:SoundId[]};
export const listings:Listing[]=[
 {id:'divine',en:'Divine Resonance — Soundscape',es:'Resonancia divina — Paisaje sonoro',genre:'spiritual',price:100,cover:'market-divine.webp',bpm:72,hz:963,voices:['pad','tone','pluck']},
 {id:'neon',en:'Neon Transmission',es:'Transmisión neón',genre:'arcade',price:75,cover:'market-neon.webp',bpm:128,hz:432,voices:['arcade','bass','kick','hat']},
 {id:'midnight',en:'Midnight Atmosphere',es:'Atmósfera nocturna',genre:'ambient',price:50,cover:'market-midnight.webp',bpm:70,hz:432,voices:['pad','rain','pluck']},
 {id:'aurora',en:'Aurora Bloom',es:'Aurora radiante',genre:'spiritual',price:65,cover:'market-aurora.webp',bpm:84,hz:528,voices:['tone','pad','pluck']},
 {id:'dream',en:'Dreamwave',es:'Onda de ensueño',genre:'ambient',price:55,cover:'market-dream.webp',bpm:76,hz:639,voices:['pad','bass','rain']},
 {id:'pixel',en:'Pixel Stardust',es:'Polvo estelar pixel',genre:'arcade',price:85,cover:'market-pixel.webp',bpm:140,hz:440,voices:['coin','arcade','kick','hat']},
];
export type Filter='all'|'saved'|Genre;
export type Sort='featured'|'low'|'high';
export const titleOf=(l:Listing,es:boolean)=>es?l.es:l.en;
export const genreOf=(g:Genre,es:boolean)=>({spiritual:es?'Espiritual':'Spiritual',ambient:es?'Ambiental':'Ambient',arcade:'Arcade'}[g]);
export function normalizeSaved(raw:unknown):string[]{return Array.isArray(raw)?[...new Set(raw.filter((id):id is string=>typeof id==='string'&&listings.some(l=>l.id===id)))]:[]}
export function toggleSaved(saved:string[],id:string){const clean=normalizeSaved(saved);if(!listings.some(l=>l.id===id))return clean;return clean.includes(id)?clean.filter(x=>x!==id):[...clean,id]}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export function filterListings(query:string,filter:Filter,sort:Sort,saved:string[]){const q=norm(query);const result=listings.filter(l=>(filter==='all'||(filter==='saved'?saved.includes(l.id):l.genre===filter))&&norm(`${l.en} ${l.es} ${genreOf(l.genre,true)} ${genreOf(l.genre,false)} ${l.hz}`).includes(q));return sort==='featured'?result:result.sort((a,b)=>sort==='low'?a.price-b.price:b.price-a.price)}
export function quote(l:Listing){const total=l.price*1_000_000;const fee=Math.floor(total*5/100);return {total,fee,creator:total-fee}}
export function previewProject(l:Listing):Project{return {name:l.en,bpm:l.bpm,master:.55,tracks:l.voices.map((sound,i)=>({sound,hz:i===1&&l.genre==='arcade'?l.hz/2:l.hz,level:[.44,.27,.34,.20][i],pan:[-.18,.18,0,.12][i],mute:false,solo:false,steps:Array.from({length:16},(_,j)=>sound==='pad'||sound==='rain'?j%4===0:sound==='kick'?j%4===0:sound==='hat'?j%2===1:sound==='tone'?j%8===0:j%4===2)}))}}
