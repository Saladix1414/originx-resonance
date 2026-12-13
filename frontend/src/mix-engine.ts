import {useSyncExternalStore} from 'react';
import {frequencies} from './model';

export type Settings={song:string;hz:number;music:number;tone:number;rain:number;sea:number;fire:number};
export const levels=['music','tone','rain','sea','fire'] as const;
export const initialMix:Settings={song:'tokyo',hz:432,music:54,tone:8,rain:24,sea:0,fire:0};
export const presets:Settings[]=[initialMix,{...initialMix,song:'ocean',hz:528,rain:0,sea:44,tone:9},{...initialMix,song:'coffee',hz:440,rain:9,fire:43,tone:0},{...initialMix,song:'neural',hz:174,rain:0,sea:10,tone:6}];
export function validMix(v:unknown,ids:string[]):v is Settings{
 if(!v||typeof v!=='object')return false;
 const m=v as Settings;
 return ids.includes(m.song)&&frequencies.some(f=>f.hz===m.hz)&&levels.every(k=>Number.isInteger(m[k])&&m[k]>=0&&m[k]<=100);
}
type Status='idle'|'starting'|'running'|'paused'|'error';
type Session={ctx:AudioContext;a:HTMLAudioElement;osc:OscillatorNode;channels:Record<typeof levels[number],GainNode>;want:boolean;rev:number};
let live:Session|undefined;
let state:{mix:Settings;status:Status;title:string}={mix:initialMix,status:'idle',title:''};
const subscribers=new Set<()=>void>();
const listen=(fn:()=>void)=>{subscribers.add(fn);return ()=>{subscribers.delete(fn)}};
function publish(status:Status,mix=state.mix,title=state.title){state={mix,status,title};subscribers.forEach(fn=>fn())}
export function useMix(){return useSyncExternalStore(listen,()=>state)}
function apply(s:Session,m:Settings){
 const t=s.ctx.currentTime;
 s.osc.frequency.setTargetAtTime(m.hz,t,.025);
 for(const k of levels)s.channels[k].gain.setTargetAtTime(m[k]/100*({music:.88,tone:.045,rain:.13,sea:.21,fire:.21})[k],t,.032);
}
export function modifyMix(m:Settings){if(live)apply(live,m);publish(state.status,m)}
function release(){
 const s=live;live=undefined;
 if(!s)return;
 s.a.pause();s.a.removeAttribute('src');s.a.load();void s.ctx.close().catch(()=>{});
}
export function stopMix(){release();if(state.status!=='idle')publish('idle')}
function fail(s:Session){if(live===s){release();publish('error')}}
function run(s:Session){
 const rev=++s.rev;s.want=true;publish('starting');
 void Promise.all([s.ctx.resume(),s.a.play()]).then(()=>{
  if(live===s&&s.rev===rev&&s.want)publish('running')
 }).catch(()=>{if(live===s&&s.rev===rev)fail(s)});
}
export function toggleMix(){
 const s=live;if(!s)return;
 if(!s.want){run(s);return}
 s.want=false;s.rev++;s.a.pause();void s.ctx.suspend().catch(()=>fail(s));publish('paused')
}
function bed(c:AudioContext,kind:'rain'|'fire'|'sea',out:GainNode){
 const rate=c.sampleRate,n=rate*(kind==='sea'?12:6),buf=c.createBuffer(2,n,rate);
 for(let k=0;k<2;k++){
  const a=buf.getChannelData(k);let crack=0;
  for(let i=0;i<n;i++){
   const noise=Math.random()*2-1;
   if(kind==='fire'){crack=Math.random()<14/rate?.4+Math.random()*.55:crack*.991;a[i]=noise*(.08+crack)}
   else if(kind==='sea'){const phase=2*Math.PI*i/n;a[i]=noise*(.49+.32*Math.sin(2*phase+k*.24)+.15*Math.sin(3*phase))}
   else a[i]=noise*(.46+.08*Math.sin(4*Math.PI*i/n)+.1*Math.sin(10*Math.PI*i/n+k));
  }
 }
 const src=c.createBufferSource(),lo=c.createBiquadFilter(),hi=c.createBiquadFilter();
 src.buffer=buf;src.loop=true;hi.type='highpass';hi.frequency.value=kind==='rain'?450:65;
 lo.type='lowpass';lo.frequency.value=kind==='sea'?880:kind==='fire'?5400:3500;
 src.connect(hi).connect(lo).connect(out);src.start()
}
export function startMix(m:Settings,title:string){
 release();publish('starting',m,title);
 let c:AudioContext|undefined;
 try{
  c=new AudioContext();const ctx=c,a=new Audio(),osc=ctx.createOscillator(),bus=ctx.createDynamicsCompressor();
  bus.threshold.value=-10;bus.ratio.value=5;bus.knee.value=7;bus.connect(ctx.destination);
  const channels=Object.fromEntries(levels.map(k=>{const g=ctx.createGain();g.gain.value=0;g.connect(bus);return [k,g]})) as Session['channels'];
  const s:Session={ctx,a,osc,channels,want:true,rev:0};live=s;
  a.loop=true;a.onerror=()=>fail(s);
  a.onpause=()=>{if(live===s&&s.want&&a.paused)toggleMix()};
  a.src='/resonance-p34/'+m.song+'.mp3';
  ctx.createMediaElementSource(a).connect(channels.music);
  osc.frequency.value=m.hz;osc.connect(channels.tone);osc.start();
  for(const k of ['rain','sea','fire'] as const)bed(ctx,k,channels[k]);
  apply(s,m);run(s)
 }catch{if(live)release();else void c?.close().catch(()=>{});publish('error')}
}
