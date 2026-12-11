export const sounds=[
 {id:'tone',bank:'Frequencies',en:'Pure resonance',es:'Resonancia pura'},
 {id:'pad',bank:'Ambient',en:'Aurora pad',es:'Pad aurora'},
 {id:'rain',bank:'Ambient',en:'Soft rain',es:'Lluvia suave'},
 {id:'arcade',bank:'Arcade',en:'Neon lead',es:'Lead neón'},
 {id:'coin',bank:'Arcade',en:'Pixel coin',es:'Moneda pixel'},
 {id:'pluck',bank:'Instruments',en:'Crystal keys',es:'Teclas cristal'},
 {id:'bass',bank:'Instruments',en:'Sub bass',es:'Subgrave'},
 {id:'kick',bank:'Beats',en:'Deep kick',es:'Bombo profundo'},
 {id:'hat',bank:'Beats',en:'Hi-hat',es:'Hi-hat'},
 {id:'sweep',bank:'Effects',en:'Cosmic sweep',es:'Barrido cósmico'},
] as const;
export type SoundId=typeof sounds[number]['id'];
export type Track={sound:SoundId;hz:number;steps:boolean[];level:number;pan:number;mute:boolean;solo:boolean};
export type Project={name:string;bpm:number;master:number;tracks:Track[]};
export const hzOptions=[174,285,396,417,432,440,528,639,741,852,963];
export const initialProject=():Project=>({name:'Neon Odyssey',bpm:96,master:.65,tracks:(['tone','pad','arcade','kick'] as const).map((sound,r)=>({sound,hz:[432,528,432,174][r],steps:Array.from({length:16},(_,i)=>r===0?i%8===0:r===1?i===0:r===2?i%4===2:i%4===0),level:[.5,.32,.38,.55][r],pan:[0,-.25,.25,0][r],mute:false,solo:false}))});
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
export function normalizeProject(raw:unknown):Project{const base=initialProject();if(!raw||typeof raw!=='object')return base;const p=raw as Partial<Project>;const num=(v:unknown,d:number,min:number,max:number)=>typeof v==='number'&&Number.isFinite(v)?clamp(v,min,max):d;return {name:typeof p.name==='string'?p.name.slice(0,60):base.name,bpm:Math.round(num(p.bpm,96,60,180)),master:num(p.master,.65,0,1),tracks:base.tracks.map((d,i)=>{const t=p.tracks?.[i];if(!t||typeof t!=='object')return d;return {sound:sounds.some(s=>s.id===t.sound)?t.sound:d.sound,hz:hzOptions.includes(t.hz)?t.hz:d.hz,steps:Array.isArray(t.steps)&&t.steps.length===16?t.steps.map(v=>v===true):d.steps,level:num(t.level,d.level,0,1),pan:num(t.pan,d.pan,-1,1),mute:t.mute===true,solo:t.solo===true}})}}
export function audible(p:Project,i:number){const t=p.tracks[i];return !!t&&!t.mute&&(!p.tracks.some(x=>x.solo)||t.solo)}
export function stepSeconds(bpm:number){return 60/bpm/4}
export function stepEvents(p:Project,step:number){return p.tracks.filter((t,i)=>audible(p,i)&&t.steps[step]&&t.level>0)}
export function wavBytes(channels:Float32Array[],rate:number){const count=channels[0]?.length||0;const n=channels.length;if(!n||channels.some(x=>x.length!==count))throw Error('Invalid PCM');const out=new ArrayBuffer(44+count*n*2),v=new DataView(out);const str=(offset:number,s:string)=>{for(let i=0;i<s.length;i++)v.setUint8(offset+i,s.charCodeAt(i))};str(0,'RIFF');v.setUint32(4,out.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,n,true);v.setUint32(24,rate,true);v.setUint32(28,rate*n*2,true);v.setUint16(32,n*2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,count*n*2,true);for(let i=0;i<count;i++)for(let j=0;j<n;j++){const x=clamp(channels[j][i],-1,1);v.setInt16(44+(i*n+j)*2,x<0?x*32768:x*32767,true)}return out}
