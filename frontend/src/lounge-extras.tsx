import {useEffect,useState} from 'react';
import {items,seasonDay,type Progress} from './model';
import {itemNames} from './lounge-shop-model';
import './lounge-extras.css';

const key='ox-lounge-room-p31';
export function roomSetting(name:string):boolean{
 try{return JSON.parse(localStorage.getItem(key)||'{}')[name]!==false}catch{return true}
}
export function saveRoom(prefs:Record<string,boolean>){
 try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}
}
const timerKey='ox-lounge-focus-until';
function readEnd(){
 try{return Number(localStorage.getItem(timerKey))||0}catch{return 0}
}
export function LoungeExtras({es,now,progress,shop,rain}:{es:boolean;now:number;progress:Progress;shop:()=>void;rain:boolean}){
 const tr=(a:string,b:string)=>es?b:a;
 const [end,setEnd]=useState(readEnd);
 const [volume,setVolume]=useState(0);
 const [error,setError]=useState(false);
 useEffect(()=>{try{localStorage.setItem(timerKey,String(end))}catch{}},[end]);
 useEffect(()=>{
   if(!rain||!volume)return;
   let ctx:AudioContext|undefined;
   try{
     ctx=new AudioContext();
     const buffer=ctx.createBuffer(1,ctx.sampleRate*4,ctx.sampleRate);
     const data=buffer.getChannelData(0);
     for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*(.8+.2*Math.sin(i/data.length*Math.PI*6));
     const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
     source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=2100;
     gain.gain.value=volume*.001;
     source.connect(filter).connect(gain).connect(ctx.destination);source.start();
     setError(false);void ctx.resume().catch(()=>setError(true));
   }catch{setError(true)}
   return ()=>{void ctx?.close().catch(()=>{})};
 },[rain,volume]);
 const left=Math.max(0,Math.ceil((end-now)/1000));
 const next=items.filter(i=>!progress.owned.includes(i.id)).sort((a,b)=>a.cost-b.cost)[0];
 const day=seasonDay(progress,now);
 return <div className="ox31-tools">
  {next&&day<=60&&<button className="ox31-goal" onClick={shop}>
   <small>{tr('Next collectible','Próximo coleccionable')} · {tr('Day','Día')} {next.day}</small>
   <b>{es?itemNames[items.indexOf(next)]:next.name} ↗</b>
   <progress aria-label="RC" value={Math.min(next.cost,progress.credits)} max={next.cost}/>
   <small>{progress.credits} / {next.cost} RC · {progress.credits<next.cost?tr('Need ','Faltan ')+(next.cost-progress.credits)+' RC':day<next.day?tr('Locked by date','Bloqueado por fecha'):tr('Available','Disponible')}</small>
  </button>}
  <details><summary>{tr('Focus and rain','Concentración y lluvia')}</summary>
   {left>0?<button onClick={()=>setEnd(0)}>{Math.floor(left/60)}:{String(left%60).padStart(2,'0')} · {tr('Stop','Detener')}</button>:<>
    {end>0&&<p role="status">{tr('Session complete','Sesión completada')}</p>}
    {[15,25,50].map(n=><button key={n} onClick={()=>setEnd(Date.now()+60000*n)}>{n} min</button>)}</>}
   <label>{rain?tr('Rain sound','Sonido de lluvia'):tr('Turn on rain in your room','Activá la lluvia en tu sala')} · {rain?volume:0}%
    <input type="range" min="0" max="100" step="10" disabled={!rain} value={volume} onChange={e=>setVolume(Number(e.target.value))}/>
   </label>
   {error&&<small>{tr('Audio unavailable','Audio no disponible')}</small>}
  </details>
 </div>
}
