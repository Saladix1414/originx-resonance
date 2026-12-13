import {sounds,wavBytes,type SoundId} from './studio-model'
import {voice} from './studio-engine'
import {prepareSample} from './studio-samples'

export const families=['Frecuencias','Teclas','Cuerdas','Vientos','Campanas','Bajos','Pads','Chip','Leads','Batería','Arcade FX','Atmósferas']
const names=[
 'Seno puro|Triángulo|Cuadrada|Sierra|Quinta pura|Octava suave|Batido 3 Hz|Batido 7 Hz',
 'Piano de fieltro|Tines FM|Órgano de tubos|Clavi seco|Celesta|Piano eléctrico|Caja musical|Órgano soul',
 'Arpa|Pizzicato|Violín|Viola|Cello|Laúd|Koto|Guitarra de nylon',
 'Flauta|Clarinete|Oboe|Ocarina|Corno|Fagot|Flauta de pan|Brass synth',
 'Vidrio|Gamelán|Templo|Gotas|Cristal|Carillón|Gong|Vibráfono',
 'Sub redondo|Bajo ácido|Bajo FM|Pulso grave|Bajo elástico|Bajo de madera|Reese|Bajo pixel',
 'Aurora|Coral|Cinta|Nebulosa|Hielo|Nube|Horizonte|Velo',
 'Pulso 12%|Pulso 25%|Pulso 37%|Pulso 50%|Triángulo NES|Sierra arcade|Eco bit|Arpegio chip',
 'Neón|Láser melódico|Sintetizador de latón|Silbido|Vórtice|Híbrido FM|Satélite|Voz digital',
 'Kick club|Caja seca|Hi-hat cerrado|Hi-hat abierto|Tom grave|Clap|Rim|Bombo 8 bit',
 'Salto|Moneda doble|Portal|Confirmación|Error|Vida extra|Aparecer|Teletransporte',
 'Lluvia de cinta|Mar lunar|Viento ártico|Caverna|Bosque nocturno|Motor distante|Radio antigua|Polvo espacial']
export const palette=[...names.flatMap((line,f)=>line.split('|').map((name,i)=>({id:'v'+(f*8+i),name,group:families[f],alias:''}))),
 ...sounds.map(s=>({id:String(s.id),name:s.es,alias:s.en,group:({Ambient:'Ambiente',Arcade:'Arcade',Instruments:'Instrumentos',Beats:'Ritmos',Effects:'Efectos',Sessions:'Sesiones',Interface:'Interfaz',Foley:'Foley','Sci-fi':'Ciencia ficción',Worlds:'Paisajes',Synthesis:'Síntesis',Frequencies:'Frecuencias'} as Record<string,string>)[s.bank]||s.bank}))]
export const lookup=(id:string)=>palette.find(x=>x.id===id)!
export type Hit={at:number,n:number,v:number,d:number}
export type Lane={id:string,level:number,pan:number,mute:boolean,notes:Hit[]}
export type Song={name:string,bpm:number,hz:number,len:number,space:number,echo:number,bass:number,air:number,lanes:Lane[]}
export const freq=(n:number,hz:number)=>hz*2**((n-69)/12)
export const note=(n:number)=>'C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ')[n%12]+(Math.floor(n/12)-1)
export const scenes=['Puerto pixel','Bosque de cristal','Jefe final','Menú orbital','Ruinas sumergidas','Carrera nocturna','Puzzle mecánico','Aldea del valle','Señal 432','Lienzo vacío']
export function scene(i:number):Song{
 const [bpm,a,b,c,root]=[[132,57,47,60,60],[82,16,45,50,62],[148,64,46,27,57],[100,9,40,49,60],[72,34,42,53,57],[142,61,41,48,62],[112,14,43,11,60],[96,30,45,23,65],[66,0,4,5,69],[120,8,40,48,60]][i]
 const lanes=[a,b,c,72,73,74,32+i%8,80+i%8].map((x,j):Lane=>({id:'v'+x,level:[.7,.66,.37,.86,.52,.3,.4,.34][j],pan:[.08,0,-.28,0,.12,.32,-.4,.38][j],mute:false,notes:[]}))
 const put=(j:number,at:number,n:number,d=1,v=.82)=>lanes[j].notes.push({at,n,d,v})
 const minor=[2,4,5].includes(i),soft=[1,3,4,7].includes(i)
 if(i===8){put(0,0,69,16);put(1,0,57,16,.4);put(2,8,76,8,.42)}
 if(i<8)for(let bar=0;bar<4;bar++){
  const rel=[[0,7,9,5],[0,5,9,7],[0,-2,-4,-2],[0,9,5,7],[0,-4,-2,-5],[0,3,-2,5],[0,2,5,7],[0,5,7,0]][i][bar]
  const r=root+rel,k=bar*16,third=(minor?[0,5]:[2,9]).includes(rel)?3:4
  for(const z of [0,third,7])put(2,k,r-12+z,soft?15:7,.55)
  const motif=[[0,4,2,1,2,3,2,1],[2,3,4,2,1,2,0,1],[0,0,2,1,4,3,2,1],[4,2,1,2,0,1,2,3],[2,1,0,3,2,1,4,3],[0,2,3,4,3,2,1,2],[0,1,2,4,1,3,2,0],[1,2,4,3,2,1,0,2]][i]
  ;(soft?[0,3,6,10,12]:[0,2,3,6,8,10,12,14]).forEach((s,j)=>put(0,k+s,r+[0,third,7,9,12][motif[(j+(bar%2)*2)%8]],soft?3:1,j%2?.65:.95))
  for(const s of soft?[0,10]:[0,3,6,8,12,14])put(1,k+s,r-24+(s===10||s===14?7:0),soft?5:2)
  for(const s of soft?[0,10]:i===2?[0,2,6,8,11,14]:[0,4,8,12])put(3,k+s,48)
  for(const s of soft?[8]:[4,12])put(4,k+s,60,1,.66)
  for(let s=2;s<16;s+=soft?4:2)put(5,k+s,72,1,s%4?.66:.32)
  if(bar%2)for(const s of [9,12,14])put(6,k+s,r+(s===12?7:12),2,.56)
 }
 return {name:scenes[i],bpm,hz:i===8?432:440,len:i>=8?16:64,space:soft?.25:i>=8?0:.09,echo:soft?.18:i>=8?0:.08,bass:0,air:0,lanes}
}
export function bus(ctx:BaseAudioContext,p:Song){
 const input=ctx.createGain(),low=ctx.createBiquadFilter(),high=ctx.createBiquadFilter(),out=ctx.createGain()
 low.type='lowshelf';low.frequency.value=210;low.gain.value=p.bass
 high.type='highshelf';high.frequency.value=3800;high.gain.value=p.air
 input.connect(low).connect(high).connect(out)
 if(p.echo){const delay=ctx.createDelay(1),wet=ctx.createGain(),fb=ctx.createGain();delay.delayTime.value=45/p.bpm;wet.gain.value=p.echo;fb.gain.value=.28;high.connect(delay).connect(wet).connect(out);delay.connect(fb).connect(delay)}
 if(p.space){const conv=ctx.createConvolver(),wet=ctx.createGain(),ir=ctx.createBuffer(2,ctx.sampleRate,ctx.sampleRate)
 for(let ch=0;ch<2;ch++){const arr=ir.getChannelData(ch);for(let i=0;i<arr.length;i++)arr[i]=Math.sin((i+ch*422)**2*1.79)*(1-i/arr.length)**4}
 conv.buffer=ir;wet.gain.value=p.space;high.connect(conv).connect(wet).connect(out)}
 out.gain.value=.77;out.connect(ctx.destination);return input
}
const noise=new WeakMap<BaseAudioContext,AudioBuffer>()
export function play(ctx:BaseAudioContext,dest:AudioNode,l:Lane,h:Hit,time:number,p:Song){
 const step=15/p.bpm,hz=freq(h.n,p.hz),amp=l.level*h.v
 if(!amp||l.mute)return
 if(!l.id.startsWith('v')){voice(ctx,dest,{sound:l.id as SoundId,level:amp,pan:l.pan,mute:false,solo:false,hz,steps:[]},time,step);return}
 const code=Number(l.id.slice(1)),g=Math.floor(code/8),j=code%8
 const gain=ctx.createGain(),pan=ctx.createStereoPanner();pan.pan.value=l.pan;gain.connect(pan).connect(dest)
 const a=[.008,.005,j<2||j>=5?.003:.06,.045,.002,.006,.14,.002,.012,.001,.003,.2][g]
 const d=g===9?[.36,.21,.065,.34,.28,.17,.087,.23][j]:g===10?.16+j*.052:Math.min(16*step,h.d*step)+[.015,.21,.16,.1,.45,.042,.4,.025,.08,0,0,.33][g]
 const peak=amp*(g===9?.36:.16)
 gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(peak,time+Math.min(a,d*.35))
 if(![1,4,9,10].includes(g)&&!(g===2&&(j<2||j>=5)))gain.gain.setValueAtTime(peak*.85,time+d*.78)
 gain.gain.exponentialRampToValueAtTime(.00001,time+d)
 function osc(type:OscillatorType,f:number,vol=1,to?:number,offset=0,mod=0){
  const o=ctx.createOscillator(),v=ctx.createGain();o.type=type;v.gain.value=vol
  o.frequency.setValueAtTime(Math.min(19000,f),time+offset)
  if(to)o.frequency.exponentialRampToValueAtTime(Math.min(19000,to),time+d*.92)
  if(mod){const m=ctx.createOscillator(),x=ctx.createGain();m.frequency.value=f*mod;x.gain.setValueAtTime(f*.63,time);x.gain.exponentialRampToValueAtTime(.01,time+d);m.connect(x).connect(o.frequency);m.start(time);m.stop(time+d)}
  o.connect(v).connect(gain);o.start(time+offset);o.stop(time+d)
 }
 function hiss(f:number,vol:number){
  let b=noise.get(ctx);if(!b){b=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const a=b.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;noise.set(ctx,b)}
  const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),v=ctx.createGain();src.buffer=b;src.loop=true;filter.type='bandpass';filter.frequency.value=f;v.gain.value=vol;src.connect(filter).connect(v).connect(gain);src.start(time);src.stop(time+d)
 }
 const sine='sine',tri='triangle',sq='square',saw='sawtooth'
 switch(g){
 case 0:osc(([sine,tri,sq,saw] as OscillatorType[])[j]||sine,hz);if(j>=4)osc(sine,[hz*1.5,hz*2,hz+3,hz+7][j-4],.48);break
 case 1:osc(sine,hz,1,undefined,0,[0,2,0,3,4,1,5,0][j]);osc(j===3?saw:sine,hz*[2,3,1.5,2,3,2,4,3][j],.12+j*.035);if(j%2===0)osc(sine,hz*3.01,.1);break
 case 2:osc(tri,hz);osc(saw,hz*1.003,.12+.05*j);osc(sine,hz*(j%3+2),.21,undefined,0,j*.27);break
 case 3:osc(sine,hz);osc(j%2?sq:tri,hz*(j%3+1),.09+.04*j);hiss(700+j*415,.12);break
 case 4:osc(sine,hz);osc(sine,hz*[2.7,1.52,2.01,3.4,4.07,5.4,1.41,3][j],.38,undefined,0,j*.22);break
 case 5:osc(sine,hz,1,undefined,0,j===2?1:0);osc(j%2?saw:tri,hz*(j===6?1.016:2),.09+j*.068,j===4?hz:undefined);break
 case 6:osc(tri,hz);osc(j%2?saw:sine,hz*(1.001+j*.001),.35);osc(sine,hz*[2,1.5,3,1.25,4,2.5,1.5,2][j],.22);break
 case 7:if(j<4){const o=ctx.createOscillator(),real=new Float32Array(33),imag=new Float32Array(33);for(let n=1;n<33;n++)real[n]=Math.sin(Math.PI*n*(j+1)/8)/n;o.setPeriodicWave(ctx.createPeriodicWave(real,imag));o.frequency.value=hz;o.connect(gain);o.start(time);o.stop(time+d)}
 else{osc(j===4?tri:j===5?saw:sq,hz,.7);if(j>=6)osc(sq,hz*(j===6?2:1.5),.35,undefined,d*.36)}break
 case 8:osc(j%2?tri:saw,hz,.55,undefined,0,j*.49);osc(sine,hz*(1+j*.002),.52);break
 case 9:if([0,4,7].includes(j))osc(j===7?tri:sine,j===4?210:156,1,j===4?88:46)
 else {hiss([0,2600,9200,7400,0,1400,4600][j],1.6);if(j===1||j===6)osc(sine,j===1?190:520,.5,144)}break
 case 10:osc(j%2?tri:sq,hz,.55,hz*[2,1.5,.33,1.25,.55,3,2.7,.18][j]);if(j%2)osc(sine,hz*2,.8,undefined,d*.38);break
 case 11:hiss([5400,550,1150,340,3300,150,2200,7600][j],1.2);osc(sine,hz,.18,hz*(.72+j*.08))
 }
}
export async function loadSounds(ctx:BaseAudioContext,p:Song){await Promise.all(p.lanes.filter(l=>l.notes.length&&!l.mute).map(l=>prepareSample(ctx,l.id)))}
export async function bounce(p:Song){
 const rate=44100,size=Math.round(rate*p.len*15/p.bpm),ctx=new OfflineAudioContext(2,size*2,rate),dest=bus(ctx,p)
 await loadSounds(ctx,p)
 for(const l of p.lanes)for(const h of l.notes)if(h.at<p.len)for(let r=0;r<2;r++)play(ctx,dest,l,h,(r*size/rate)+h.at*15/p.bpm,p)
 const b=await ctx.startRendering(),channels=[0,1].map(i=>b.getChannelData(i).slice(size))
 let peak=.9;for(const a of channels)for(const x of a)peak=Math.max(peak,Math.abs(x))
 for(const a of channels)for(let i=0;i<size;i++)a[i]*=.9/peak*Math.min(1,i/96,(size-1-i)/96)
 return new Blob([wavBytes(channels,rate)],{type:'audio/wav'})
}

export function midi(s:Song){
 const bytes=(v:number)=>[v>>>24,(v>>>16)&255,(v>>>8)&255,v&255]
 function delta(n:number){const arr=[n&127];while((n>>=7)>0)arr.unshift((n&127)|128);return arr}
 const file=[77,84,104,100,0,0,0,6,0,1,0,s.lanes.length+1,1,224]
 const chunk=(a:number[])=>file.push(77,84,114,107,...bytes(a.length),...a)
 const total=s.len*120
 chunk([0,255,81,3,...bytes(Math.round(60000000/s.bpm)).slice(1),...delta(total),255,47,0])
 s.lanes.forEach((l,i)=>{
  const name=Array.from(new TextEncoder().encode(lookup(l.id).name))
  const track=[0,255,3,...delta(name.length),...name]
  const events:{t:number,n:number,v:number}[]=[]
  if(!l.mute&&l.level>0)for(const h of l.notes)if(h.at<s.len){
   const end=l.notes.reduce((end,x)=>x.n===h.n&&x.at>h.at?Math.min(end,x.at):end,Math.min(s.len,h.at+h.d))
   events.push({t:h.at*120,n:h.n,v:Math.max(1,Math.round(127*h.v*l.level))},{t:end*120,n:h.n,v:0})
  }
  let last=0
  for(const e of events.sort((a,b)=>a.t-b.t||a.v-b.v)){
   track.push(...delta(e.t-last),144+i+(i>=9?1:0),e.n,e.v);last=e.t
  }
  chunk([...track,...delta(total-last),255,47,0])
 })
 return new Blob([new Uint8Array(file)],{type:'audio/midi'})
}
