import {useEffect,useRef,useState,type ReactNode} from 'react';
import {readToneWave} from './audio';
import './living-room.css';

const modes=['auto','dawn','night','neon'] as const;
const key='ox-room-light-v1';
function initialMode(){
 try{return modes.find(m=>m===localStorage.getItem(key))??'auto'}catch{return 'auto' as const}
}
type Props={children:ReactNode;es:boolean;bot:boolean;power:boolean;lamp:boolean;playing:boolean;now:number;signature:boolean;hz:number};
export function LivingRoom({children,es,bot,power,lamp,playing,now,signature,hz}:Props){
 const [mode,setMode]=useState(initialMode);
 const [hello,greet]=useState(0);
 const scene=useRef<HTMLDivElement>(null);
 const trace=useRef<SVGPathElement>(null);
 const hour=new Date(now).getHours();
 const light=mode==='auto'?(hour>=7&&hour<18?'dawn':hour>=18&&hour<22?'neon':'night'):mode;
 const names=es?['Auto','Día','Noche','Neón']:['Auto','Day','Night','Neon'];
 useEffect(()=>{try{localStorage.setItem(key,mode)}catch{}},[mode]);
 useEffect(()=>{
  if(!hello)return;
  const id=setTimeout(()=>greet(0),2400);
  return ()=>clearTimeout(id);
 },[hello]);
 useEffect(()=>{
  const root=scene.current,line=trace.current;
  if(!root||!line||!power||!playing)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const data=new Float32Array(512);
  let frame=0,last=-100,visible=true;
  function draw(t:number){
   if(!visible||document.hidden||reduced.matches)return;
   frame=requestAnimationFrame(draw);
   if(t-last<50)return;
   last=t;
   if(!readToneWave(data))return;
   let sum=0,path='';
   for(let i=0;i<144;i++){
    const v=data[i];sum+=v*v;
    path+=(i?'L':'M')+i+' '+(16-Math.max(-14,Math.min(14,v*180))).toFixed(1);
   }
   line?.setAttribute('d',path);
   root?.style.setProperty('--pulse',String(Math.min(1,Math.sqrt(sum/144)*12)));
  }
  function sync(){
   cancelAnimationFrame(frame);
   if(visible&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw);
   else {root?.style.removeProperty('--pulse');line?.removeAttribute('d')}
  }
  const io=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()});
  io?.observe(root);document.addEventListener('visibilitychange',sync);reduced.addEventListener('change',sync);sync();
  return ()=>{io?.disconnect();document.removeEventListener('visibilitychange',sync);reduced.removeEventListener('change',sync);cancelAnimationFrame(frame);root.style.removeProperty('--pulse');line.removeAttribute('d')};
 },[power,playing,signature]);
 return <>
  <div ref={scene} className="ox31-scene ox33" data-sky={light} data-signature={signature} data-play={power&&playing} data-lamp={lamp} data-hello={bot&&!!hello}>
   {children}
   <div aria-hidden="true" className="ox33-air">{Array.from({length:10},(_,i)=><i key={i} style={{left:(5+i*37%90)+'%',top:(9+i*19%60)+'%',animationDelay:-i*.77+'s'}}/>)}</div>
   {power&&playing&&<svg aria-hidden="true" className="ox33-wave" viewBox="0 0 144 32" preserveAspectRatio="none"><path ref={trace} stroke="currentColor" strokeWidth="2" fill="none"/></svg>}
   {bot&&<><button type="button" className="ox33-pet" aria-label={es?'Saludar a BitBot':'Greet BitBot'} onClick={()=>greet(n=>n+1)}/>
   <span role="status" className="ox33-talk">{hello?(playing?'♫ '+hz+' Hz':es?'¡Hola! ✦':'Hey! ✦'):''}</span></>}
  </div>
  <div className="ox33-chooser" role="group" aria-label={es?'Iluminación':'Lighting'}>
   {modes.map((m,i)=><button key={m} aria-pressed={mode===m} onClick={()=>setMode(m)}>{names[i]}</button>)}
  </div>
  <small>{mode==='auto'?(es?'Luz local · ':'Local light · ')+names[modes.indexOf(light)]:names[modes.indexOf(light)]} · {playing&&power?hz+' Hz':es?'Sala en reposo':'Room at rest'}{bot?(es?' · Tocá a BitBot':' · Tap BitBot'):''}</small>
 </>;
}
