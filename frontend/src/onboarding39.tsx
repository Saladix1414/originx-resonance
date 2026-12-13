import {useLayoutEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import type {NeonPage} from './neon-home'
import './onboarding39.css'

type Step=[NeonPage,string,string,string,string,string]
const tour:Step[]=[
 ['Home','.neon-play,.oxsig-play','Despertá la señal','Soy Nova. Bajá el volumen y tocá ▶ para escuchar tu primera frecuencia.','Wake the signal','I’m Nova. Lower the volume and tap ▶ to hear your first tone.'],
 ['Home','.neon-transport button:nth-child(4),.oxsig-transport button:nth-child(3)','Cambiá la frecuencia','Tocá la flecha de avance. Escuchá cómo cambia el tono y mirá el valor en Hz.','Change the tone','Tap next. Listen for the new pitch and watch the frequency in Hz.'],
 ['Home','.neon-play,.oxsig-play','Pausá la señal','Tocá el botón central para pausar antes de explorar las canciones.','Pause the signal','Tap the center button to pause before exploring songs.'],
 ['Home','.neon-dock button:nth-child(2),.neon-nav nav button:first-child,.oxsig-library,.oxsig-dock button:nth-child(2)','Tu primera escucha','Tocá Biblioteca para descubrir las canciones y frecuencias.','Your first listen','Open Library to discover tracks and tones.'],
 ['Library','.ox34-list article button:first-child','Elegí una canción','Tocá la portada de cualquier tema para escucharlo. Volvé a tocarla para pausar.','Choose a song','Tap any cover to listen. Tap again to pause.'],
 ['Library','.ox34-tabs button:nth-child(2)','Probá otro sonido','Tocá Frecuencias para ver los tonos disponibles. El corazón guarda tus favoritos.','Explore tones','Tap Frequencies to browse tones. Use the heart to save favorites.'],
 ['Library','.ox34-tabs button:nth-child(3)','Combiná sonidos','Abrí Mezclador para combinar capas de audio y ajustar sus niveles.','Layer sounds','Open Mixer to combine sounds and adjust levels.'],
 ['Library','.ox-lib-close','Volvé al inicio','Cerrá la biblioteca con la cruz. Vamos a crear música en el Estudio.','Back to Home','Close the library with the cross. Next, make music in Studio.'],
 ['Home','.neon-dock button:nth-child(3),.neon-nav nav button:nth-child(2),.oxsig-studio,.oxsig-dock button:nth-child(3)','De escuchar a crear','Tocá Estudio para entrar al secuenciador.','From listening to creating','Open Studio to reach the sequencer.'],
 ['Studio','.s36mode button:nth-child(2)','Abrí Compositor Pro','Los Pads sirven para armar ritmos. Tocá Compositor Pro para editar pistas y melodías.','Open Pro Composer','Use Pads for beats. Tap Pro Composer to edit tracks and melodies.'],
 ['Studio','.s36tracks button','Elegí una pista','Tocá una pista para editarla. Podés cambiar sus notas o su instrumento por separado.','Choose a track','Select any track. You can change its notes and instrument separately.'],
 ['Studio','.s36go','Escuchá tu proyecto','Tocá para reproducir o detener la mezcla. WAV exporta el audio y MIDI guarda las notas.','Hear your project','Tap to play or stop. WAV exports audio and MIDI saves notes.'],
 ['Studio','.oxs-bottom nav button:nth-child(4)','De la mezcla al Mercado','Podés detener la reproducción con el mismo botón. Cuando quieras, tocá Mercado.','From mix to Market','Use the same button to stop playback. Open Market when ready.'],
 ['Market','.oxm-feature-actions button:first-child','Escuchá antes de elegir','Tocá Escuchar para oír la obra destacada. La vista previa no compra una licencia.','Preview a work','Tap Preview to hear the featured work without buying a license.'],
 ['Market','.oxm-bottom nav button:nth-child(5)','Del precio al reparto','Cuando termines de escuchar, tocá Finanzas para explorar el reparto de una licencia.','From price to revenue','When ready, open Finance to explore how a license is split.'],
 ['Finance','.oxf-tabs button:nth-child(2)','Explorá las regalías','Tocá Regalías para simular cómo se distribuyen los ingresos de una licencia.','Explore royalties','Tap Royalties to simulate a license revenue split.'],
 ['Finance','.oxf-tabs button:nth-child(3)','Conocé Stake Hub','Abrí la vista previa de delegación. Esta demo no delega ni genera ADA.','Explore Stake Hub','Open the delegation preview. This demo does not delegate or earn ADA.'],
 ['Finance','.oxm-bottom nav button:nth-child(6)','Visitá Hash Lounge','Podés explorar los perfiles de ejemplo. Tocá Lounge para personalizar tu espacio.','Visit Hash Lounge','Explore example pool profiles or tap Lounge to customize your room.'],
 ['Hash Lounge','.oxl-tabs button:first-child','Entrá a tu sala','Tocá Mi sala para ver tu habitación y sus controles.','Enter your room','Tap My room to see your room and its controls.'],
 ['Hash Lounge','.oxl-room-controls button:nth-child(2)','Cambiá el ambiente','Tocá la lámpara para cambiar la iluminación. Podés volver a tocarla cuando quieras.','Set the mood','Tap the lamp to switch the lighting. Tap again to reverse it.'],
 ['Hash Lounge','.oxl-tabs button:nth-child(3)','Tu colección','Tocá Colección para ver y equipar objetos. Los RC son créditos cosméticos sin canje por ADA.','Your collection','Tap Collection to equip items. Cosmetic RC cannot be exchanged for ADA.']
]
const key='ox-prologue42'
const chapters=[
 [0,4,'Primera señal','First signal'],[4,8,'Biblioteca','Library'],
 [8,13,'Estudio','Studio'],[13,15,'Mercado','Market'],
 [15,18,'Cardano','Cardano'],[18,21,'Hash Lounge','Hash Lounge']
] as const
function replay(){return new URLSearchParams(location.search).get('tutorial')==='1'}
function first(p:NeonPage){return tour.findIndex(t=>t[0]===p)}
function initial(){if(replay())return true;try{return localStorage.getItem(key)!=='done'}catch{return true}}
export function Onboarding39({page,go,locale}:{page:NeonPage,go:(p:NeonPage)=>void,locale:string}){
 const [won,win]=useState(false)
 const [open,show]=useState(initial),[i,set]=useState(()=>first(page))
 const [host,mount]=useState<HTMLElement>(document.body)
 const [missing,absent]=useState(false)
 const box=useRef<HTMLElement>(null),ring=useRef<HTMLDivElement>(null)
 const es=locale!=='en',step=tour[i]
 const chapter=chapters.findIndex(c=>i<c[1])
 const [start,end,title,enTitle]=chapters[chapter]
 useLayoutEffect(()=>{if(replay()){const u=new URL(location.href);u.searchParams.delete('tutorial');history.replaceState(history.state,'',u)}},[])
 useLayoutEffect(()=>{if(!won)return;const id=setTimeout(()=>win(false),3600);return()=>clearTimeout(id)},[won])
 function exit(){show(false);try{localStorage.setItem(key,'done')}catch{}}
 function jump(n:number){
  if(n>=tour.length){win(true);exit();return}
  if(n<0)return
  set(n)
  if(page!==tour[n][0])go(tour[n][0])
 }
 useLayoutEffect(()=>{
  const sync=()=>mount(document.querySelector<HTMLElement>('dialog.neon-library-dialog[open]')||document.body)
  sync()
  const watcher=new MutationObserver(sync)
  watcher.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
  return ()=>watcher.disconnect()
 },[page])
 useLayoutEffect(()=>{
  if(!open)return
  if(step[0]!==page){set(page==='Home'&&step[0]==='Library'?8:first(page));return}
  const card=box.current,halo=ring.current
  if(!card||!halo)return
  let frame=0,arrived=false
  const targets=()=>Array.from(document.querySelectorAll<HTMLElement>(step[1])).filter(x=>x.getClientRects().length&&x.offsetWidth&&x.offsetHeight)
  function layout(){
   if(!card||!halo)return
   const W=innerWidth,H=innerHeight
   const buttons=targets()
   let el=buttons.find(x=>{const r=x.getBoundingClientRect();return r.top>=0&&r.bottom<H-5})||buttons[0]
   if(!el&&page==='Library'&&i===4)el=document.querySelector<HTMLElement>('.ox34-tabs button:first-child')!
   const foreign=document.querySelector('dialog[open]:not(.neon-library-dialog)')
   card.hidden=!!foreign
   halo.hidden=true
   if(foreign)return
   absent(!buttons.length)
   if(el&&!arrived){
    arrived=true
    const r=el.getBoundingClientRect()
    if(r.top<12||r.bottom>H-125&& !el.closest('nav,.oxm-bottom,.oxs-bottom'))el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})
   }
   const r=el?.getBoundingClientRect(),h=card.offsetHeight,w=card.offsetWidth
   const cx=r?r.left+r.width/2:W/2
   const left=Math.max(9,Math.min(W-w-9,cx-w/2))
   let top=12,arrow=''
   if(r&&r.bottom>0&&r.top<H&&r.width){
    Object.assign(halo.style,{left:r.left-3+'px',top:r.top-3+'px',width:r.width+6+'px',height:r.height+6+'px'})
    halo.hidden=false
    if(r.top>h+42&&(r.bottom+h+46>H-95||r.top>H/2)){top=r.top-h-32;arrow='down'}
    else if(r.bottom+h+41<H){top=r.bottom+32;arrow='up'}
    else top=r.top>H/2?8:H-h-8
   }else top=H-h-140
   card.style.top=Math.max(8,Math.min(H-h-8,top))+'px'
   card.style.left=left+'px'
   card.style.setProperty('--pin',Math.max(19,Math.min(w-19,cx-left))+'px')
   card.dataset.arrow=arrow
  }
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}
  function clicked(e:MouseEvent){
   const node=e.target
   if(!(node instanceof Element)||node.closest('.guide41'))return
   if(node.closest(step[1])){
    if(i===0&&node.closest('button')?.querySelector('svg')&&/paus/i.test(node.closest('button')?.getAttribute('aria-label')||''))jump(3)
    else jump(i+1)
   }
   else if(page==='Library'&&node.closest('.ox-lib-close,.ox-lib-footer'))jump(8)
   else if(page==='Studio'&&node.closest('.s36mode button:first-child'))set(9)
   else if(page==='Library'&&node.closest('.ox34-tabs button:first-child'))set(4)
   else if(page==='Hash Lounge'&&node.closest('.oxl-tabs button:not(:first-child)'))set(tour.length-1)
   schedule()
  }
  function escape(e:KeyboardEvent){if(e.key==='Escape'&&!document.querySelector('dialog[open]:not(.neon-library-dialog)')){e.preventDefault();exit()}}
  const resize=new ResizeObserver(schedule)
  resize.observe(card);resize.observe(document.body)
  const observer=new MutationObserver(schedule)
  observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['open']})
  layout()
  window.addEventListener('resize',schedule)
  window.addEventListener('scroll',schedule,true)
  document.addEventListener('click',clicked,true)
  document.addEventListener('keydown',escape)
  return ()=>{resize.disconnect();observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',schedule);window.removeEventListener('scroll',schedule,true);document.removeEventListener('click',clicked,true);document.removeEventListener('keydown',escape)}
 },[open,page,i,host,locale])
 if(!open)return won?createPortal(<div className="win42" role="status">✦ {es?'Prólogo completado · Explorá a tu ritmo':'Prologue complete · Explore freely'}</div>,host):null
 function skipStep(){
  if(i===0||i===1){jump(3);return}
  if(i===9&&!document.querySelector('.s36tracks')){jump(12);return}
  if(i===18&&!document.querySelector('.oxl-room-controls')){jump(20);return}
  jump(i+1)
 }
 return createPortal(<><div hidden ref={ring} className="ring41" aria-hidden="true"/>
 <aside className="guide41" ref={box} aria-label={es?'Prólogo interactivo':'Interactive prologue'}>
 <div className="head41"><strong>{es?'MISIÓN':'MISSION'} {chapter+1}/6　·　{es?title:enTitle}</strong><button onClick={exit}>{es?'Omitir':'Skip'} ×</button></div>
 <div className="talk42" aria-live="polite" aria-atomic="true" key={i}>
 <img src="/neon/04-avatar.webp" alt="Nova"/>
 <div><b>{step[es?2:4]}</b>
 <p>{missing?(es?'Este control está en otra vista. Cambiá de pestaña o saltá este paso.':'This control is in another view. Switch tabs or skip this step.'):step[es?3:5]}</p></div></div>
 <div className="go42"><div aria-label={es?'Progreso':'Progress'}>{Array.from({length:end-start},(_,j)=><i key={j} className={j+start<i?'done':j+start===i?'now':''}/>)}</div>
 <button onClick={skipStep}>{es?'Saltar paso':'Skip step'} ›</button></div>
 </aside></>,host)
}
