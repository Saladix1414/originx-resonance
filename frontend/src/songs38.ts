import {scene,scenes,type Song} from './score36'
import {shapes} from './melody37'
// Título, BPM, tónica MIDI, modo menor, grados armónicos, ataques, voz, bajo, colchón
const songs:[string,number,number,boolean,number[],number[],number,number,number][]=[
 ['Jardín lunar',78,62,false,[0,4,5,3],[0,3,6,8,12],16,45,53],
 ['Cataratas de hielo',94,64,true,[0,5,2,6],[0,2,4,7,9,11,14],12,40,52],
 ['Arcade infinito',154,60,false,[0,3,4,5],[0,2,3,6,8,10,11,14],56,47,60],
 ['Cripta de cobre',116,57,true,[0,1,5,4],[0,1,4,6,9,10,12],22,43,49],
 ['Costa violeta',84,65,false,[0,2,3,4],[0,3,5,9,12,14],13,42,48],
 ['Último faro',72,60,true,[0,6,3,5],[0,4,7,10,13],24,45,50],
 ['Estación orbital',122,63,true,[0,3,6,2],[0,2,4,6,8,10,12,14],69,40,51],
 ['Duelo de neón',162,59,true,[0,5,6,4],[0,1,3,4,6,8,11,12],61,46,31],
 ['Niebla del valle',68,62,true,[0,2,6,3],[0,5,8,11],30,45,54],
 ['Turbo nocturno',138,64,true,[0,6,5,6],[0,3,4,6,8,9,12,14],64,41,48],
 ['Cometa azul',108,67,false,[0,5,1,4],[0,2,5,6,8,11,13],39,44,55],
 ['Créditos finales',88,60,false,[3,4,5,0],[0,3,6,10,12,15],8,45,18]
]
export const catalog=[...scenes.slice(0,9),...songs.map(s=>s[0]),scenes[9]]
export function song38(index:number):Song{
 if(index<9||index===catalog.length-1)return scene(index<9?index:9)
 const i=index-9,[name,bpm,key,minor,chords,times,a,b,c]=songs[i]
 const s=scene(9),soft=bpm<100
 const scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11]
 const pitch=(degree:number)=>key+scale[degree%7]+12*Math.floor(degree/7)
 const ids=[a,b,c,i%2?79:72,soft?78:i%2?73:77,74,32+i%6,soft?14:17]
 s.lanes.forEach((l,j)=>{l.id='v'+ids[j]})
 chords.forEach((degree,bar)=>{
  const add=(j:number,t:number,n:number,d:number,v:number)=>s.lanes[j].notes.push({at:16*bar+t,n,d:Math.min(d,16-t),v})
  const hook=shapes[i+6]
  times.forEach((t,k)=>{
   const step=bar===3&&k===times.length-1?0:hook[(k+(bar===1?2:bar===3?4:0))%8]
   add(0,t,pitch(degree+step),Math.max(1,(times[k+1]??16)-t-(soft?0:1)),k%2?.63:.88)
  })
  for(const z of [0,2,4])add(2,0,pitch(degree+z)-12,soft?15:7,.42)
  const kicks=soft?[0,10]:[[0,4,8,12],[0,3,8,11,14],[0,6,8,10],[0,2,7,8,14]][i%4]
  kicks.forEach(t=>{add(3,t,48,1,soft?.53:.87);add(1,t,pitch(degree+(t>=10?4:0))-24,soft?5:2,.78)})
  for(const t of soft?[8]:[4,12])add(4,t,60,1,.52)
  for(let t=2;t<16;t+=soft?4:2)add(5,t,72,1,t%4?.46:.23)
  if(bar%2)for(const t of [8,11,14])add(6,t,pitch(degree+(14-t)/3)+12,2,.46)
  if(bar!==3)for(const t of [2,6,10,14])add(7,t,pitch(degree+[0,2,4,2][(t-2)/4])-12,2,.47)
 })
 return {...s,name,bpm,len:64,space:soft?.24:.1,echo:soft?.15:.07}
}
