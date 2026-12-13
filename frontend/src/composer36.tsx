import {catalog,song38} from './songs38'
import {Select38} from './Select38'
import {pattern37,titles} from './melody37'
import {useState,useRef,useEffect,useMemo} from 'react'
import {midi,scene,palette,lookup,play,bounce,bus,note,freq,loadSounds,type Song,type Hit,type Lane} from './score36'
import {prepareSample} from './studio-samples'
import type {Project} from './studio-model'
import './composer36.css'

const key='ox-composer36-'
function read<T>(id:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key+id)||'null')??fallback}catch{return fallback}}
function valid(p:Song){return p&&Array.isArray(p.lanes)&&p.lanes.length>=8&&p.lanes.length<=12&&p.lanes.every(l=>lookup(l.id)&&Array.isArray(l.notes))&&[16,32,64].includes(p.len)&&p.bpm>=50&&p.bpm<=200}
const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
const groups=[...new Set(palette.map(s=>s.group))]
const scales={'Mayor':[0,2,4,5,7,9,11,12],'Menor':[0,2,3,5,7,8,10,12],'Pentatónica':[0,2,4,7,9,12],'Cromática':[0,1,2,3,4,5,6,7,8,9,10,11,12]}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
export function Composer36({classic,playing,toggle}:{classic:Project,playing:boolean,toggle:()=>void}){
 const [p,set]=useState<Song>(()=>{const v=read('draft',scene(0));return valid(v)?v:scene(0)})
 const [bank,choose]=useState('Todos'),[search,find]=useState(''),[page,more]=useState(16)
 const [fav,star]=useState<string[]>(()=>read('stars',[])),[saved,save]=useState<Song[]>(()=>read<Song[]>('songs',[]).filter(valid))
 const [row,select]=useState(0),[base,root]=useState(60),[scale,mode]=useState<keyof typeof scales>('Mayor')
 const [part,section]=useState(0),[velocity,vel]=useState(.8),[duration,gate]=useState(2)
 const [cursor,move]=useState(-1),[busy,wait]=useState(false),[msg,info]=useState(''),[preset,pick]=useState(()=>Math.max(0,catalog.indexOf(p.name)))
 const [history,push]=useState<Song[]>([]),[future,redo]=useState<Song[]>([])
 const [clip,copy]=useState<Hit[]|null>(null),[loop,repeat]=useState(false)
 const live=useRef<AudioContext|null>(null),preview=useRef<AudioContext|null>(null),timer=useRef(0),latest=useRef(p),only=useRef(false),startAt=useRef(0)
 latest.current=p
 const lane=p.lanes[row],offset=part*16
 const view=useMemo(()=>palette.filter(s=>(bank==='Todos'||(bank==='★'?fav.includes(s.id):s.group===bank))&&clean(s.name+' '+s.alias+' '+s.group).includes(clean(search))),[search,bank,fav])
 function write(k:string,v:unknown){try{localStorage.setItem(key+k,JSON.stringify(v));return true}catch{info('No se pudo guardar. Revisá el espacio del navegador.');return false}}
 useEffect(()=>{write('draft',p)},[p])
 function quiet(){if(preview.current)void preview.current.close();preview.current=null}
 function stop(){window.clearInterval(timer.current);if(live.current)void live.current.close();live.current=null;move(-1);quiet()}
 useEffect(()=>()=>{window.clearInterval(timer.current);void live.current?.close();live.current=null;quiet()},[])
 useEffect(()=>{if(playing)stop()},[playing])
 function change(next:Song,reset=false){
  if(reset){stop();section(0)}
  push([...history.slice(-29),p]);redo([]);set(next);info('')
 }
 function patch(d:Partial<Lane>){change({...p,lanes:p.lanes.map((l,i)=>i===row?{...l,...d}:l)})}
 function load(next:Song){change(next,true);select(0);root(clamp(next.lanes[0].notes[0]?.n||60,24,84));mode('Cromática')}
 async function listen(id:string,n=69){
  if(playing)toggle()
  quiet()
  try{const ctx=new AudioContext();preview.current=ctx;await ctx.resume();await prepareSample(ctx,id)
   if(preview.current!==ctx)return
   play(ctx,ctx.destination,{...lane,id,mute:false,level:.56},{n,at:0,d:duration,v:velocity},ctx.currentTime+.01,p)
   window.setTimeout(()=>{if(preview.current===ctx)quiet()},4200)
  }catch{info('No se pudo escuchar este sonido.')}
 }
 async function run(song=p,from=offset){
  if(live.current){stop();return}
  if(playing)toggle()
  quiet();info('')
  const ctx=new AudioContext();try{live.current=ctx;await ctx.resume();await loadSounds(ctx,song);if(live.current!==ctx)return
   const dest=bus(ctx,song);let at=ctx.currentTime+.06,index=loop?from:0;only.current=loop;startAt.current=from
   const queue:{at:number,index:number}[]=[]
   const tick=()=>{
    const now=ctx.currentTime,s=latest.current
    if(at<now-.1)at=now+.03
    while(at<now+.085){
     for(const l of s.lanes)for(const h of l.notes)if(h.at===index)play(ctx,dest,l,h,at,s)
     queue.push({at,index});at+=15/s.bpm;index=only.current?startAt.current+(index+1)%16:(index+1)%s.len
    }
    while(queue.length&&queue[0].at<=now)move(queue.shift()!.index)
   };tick();timer.current=window.setInterval(tick,22)
  }catch{if(live.current!==ctx)return;stop();info('Revisá la disponibilidad de las muestras.')}
 }
 async function wav(){
  if(!p.lanes.some(l=>!l.mute&&l.level>0&&l.notes.some(h=>h.at<p.len))){info('Activá una pista con notas para exportar.');return}
  wait(true);info('Renderizando el loop completo…')
  try{const file=await bounce(p),a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=(p.name||'OriginX').replace(/[^\p{L}\p{N}_ -]/gu,'_')+'.wav';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);info('WAV estéreo · 44,1 kHz · '+(p.len*15/p.bpm).toFixed(2)+' s')}
  catch{info('Falló la exportación. Revisá las muestras o probá menos compases.')}finally{wait(false)}
 }
 function hit(at:number,n:number){
  const exists=lane.notes.some(h=>h.at===at&&h.n===n)
  if(!exists&&lane.notes.filter(h=>h.at===at).length>=4){info('Máximo de cuatro notas simultáneas por pista.');return}
  patch({notes:exists?lane.notes.filter(h=>h.at!==at||h.n!==n):[...lane.notes,{at,n,v:velocity,d:duration}]})
  if(!exists&&!live.current)void listen(lane.id,n)
 }
 useEffect(()=>highlight(-1),[row,part])
 const [fill37,newBeat]=useState(false)
 const [shape,chooseShape]=useState(0),[all,scope]=useState(false),[sel,highlight]=useState(-1)
 const other=lane.notes.filter(h=>h.at<offset||h.at>=offset+16)
 const visible=lane.notes.filter(h=>h.at>=offset&&h.at<offset+16)
 const selection=visible.slice().sort((a,b)=>a.at-b.at||a.n-b.n)
 const active=selection[sel]
 const fixed=/^v(7[2-9]|9[0-5]|88|89)$/.test(lane.id)||['kick','hat','coin','rain','sweep','ox-triangle','ox-shaker'].includes(lane.id)||lane.id.startsWith('ox-bank/')
 const inside=(h:Hit)=>all?h.at<p.len:visible.includes(h)
 function locate(n:number){root(clamp(n-5,24,84));mode('Cromática')}
 function modify(h:Hit){
  if(lane.notes.some(x=>x!==active&&x.at===h.at&&x.n===h.n)){info('Esa nota ya existe en el paso.');return}
  if(h.at!==active.at&&lane.notes.filter(x=>x.at===h.at).length>=4){info('Paso completo.');return}
  const notes=lane.notes.map(x=>x===active?h:x)
  patch({notes})
  highlight(notes.filter(x=>x.at>=offset&&x.at<offset+16).sort((a,b)=>a.at-b.at||a.n-b.n).indexOf(h))
  if(!live.current)void listen(lane.id,h.n)
 }
 function shift(by:number){
  if(lane.notes.some(h=>inside(h)&&(h.n+by<24||h.n+by>96))){info('Límite de C1 a C7.');return}
  patch({notes:lane.notes.map(h=>inside(h)?{...h,n:h.n+by}:h)})
 }
 function apply(){
  const picked=lane.notes.filter(inside)
  if(new Set(picked.map(x=>x.at)).size<picked.length&&!confirm('Los acordes se convertirán en una línea de melodía. ¿Aplicar?'))return
  patch({notes:pattern37(fill37?lane.notes.filter(h=>!inside(h)):lane.notes,offset,p.len,all,base,scales[scale],shape,velocity,duration)})
  highlight(-1)
 }
 const piano=scales[scale].map(x=>base+x).reverse()
 const hidden=visible.filter(h=>!piano.includes(h.n))
 const source=useMemo(()=>song38(preset),[preset])
 const [src,sourceRow]=useState(0)
 function swap(next:Song,whole=false){
  const resume=!!live.current
  stop();highlight(-1)
  if(whole)load(next);else change(next)
  latest.current=next
  if(resume)void run(next,whole?0:offset)
 }
 function replaceLane(item:Lane){
  swap({...p,lanes:p.lanes.map((l,i)=>i===row?item:l)})
  if(item.notes.length)locate(item.notes[0].n)
 }
 function undo(){
  const last=history.at(-1)
  if(!last)return
  stop();section(Math.min(part,last.len/16-1));select(Math.min(row,last.lanes.length-1));highlight(-1)
  redo([...future,p]);set(last);push(history.slice(0,-1))
 }
 function store(){
  const title=p.name.trim();if(!title){info('Dale un nombre a tu composición.');return}
  if(saved.some(s=>s.name===title)&&!confirm('¿Reemplazar la versión guardada de '+title+'?'))return
  const next=[{...p,name:title},...saved.filter(s=>s.name!==title)]
  if(write('songs',next)){save(next);info('Proyecto guardado en este navegador.')}
 }
 return <section className="pro36 oxs-panel">
 <div className="s36line"><b>ORIGINX / COMPOSITOR</b><small>{palette.length} sonidos</small></div>
 <div className="s36line"><input aria-label="Proyecto Pro" value={p.name} maxLength={48} onChange={e=>set({...p,name:e.target.value})}/><button onClick={store}>Guardar</button></div>
 <div className="rack38">
 <b>Biblioteca · {catalog.length-1} temas</b>
 <div className="move38"><button aria-label="Anterior" onClick={()=>pick((preset+catalog.length-1)%catalog.length)}>‹</button>
 <Select38 aria-label="Elegir tema" value={preset} onChange={e=>pick(+e.target.value)}>{catalog.map((x,i)=><option key={x} value={i}>{x}</option>)}</Select38>
 <button aria-label="Siguiente" onClick={()=>pick((preset+1)%catalog.length)}>›</button></div>
 <small>{source.bpm} BPM · {source.len} pasos · Reemplaza el proyecto en edición</small>
 <div className="s36line"><button className="action38" onClick={()=>swap(source,true)}>Cargar tema</button><button onClick={undo} disabled={!history.length}>↶ Deshacer</button></div>
 </div>
 <details><summary>Mis proyectos · {saved.length} guardados</summary>
 <p>La sesión se guarda localmente. Usá Guardar para conservar una versión con nombre.</p>
 <button onClick={()=>{const s=scene(9);s.name=classic.name;s.bpm=classic.bpm;classic.tracks.forEach((l,i)=>{s.lanes[i]={...l,id:l.sound,notes:l.steps.flatMap((v,at)=>v?[{at,n:Math.round(69+12*Math.log2(l.hz/440))+(l.pitch?.[at]??0),d:1,v:l.strength?.[at]??1}]:[])}});load(s)}}>Copiar patrón rápido</button>
 <p>La copia conserva los pasos y aproxima los Hz a la nota más cercana.</p>
 {saved.map(s=><div className="s36line" key={s.name}><button onClick={()=>load(s)}>{s.name}</button><button onClick={()=>{if(confirm('¿Eliminar '+s.name+'?')){const next=saved.filter(v=>v!==s);if(write('songs',next))save(next)}}}>Eliminar</button></div>)}
 </details>
 <div className="s36line"><label>BPM <input type="number" key={'b'+p.bpm} min={50} max={200} defaultValue={p.bpm} onBlur={e=>{const bpm=clamp(+e.target.value||p.bpm,50,200);e.target.value=String(bpm);if(bpm!==p.bpm)change({...p,bpm})}}/></label>
 <label>La4 · Hz<input type="number" key={'f'+p.hz} defaultValue={p.hz} min={32} max={1200} step=".01" onBlur={e=>{const hz=clamp(+e.target.value||p.hz,32,1200);e.target.value=String(hz);if(hz!==p.hz)change({...p,hz})}}/></label>
 <label>Pasos<Select38 aria-label="Pasos" value={p.len} onChange={e=>change({...p,len:+e.target.value},true)}>{[16,32,64].map(n=><option key={n}>{n}</option>)}</Select38></label></div>
 <div className="s36transport"><button className="s36go" onClick={()=>run()}>{cursor<0?'▶ Reproducir':'■ Detener'}</button><b>{String(cursor+1).padStart(2,'0')}/{p.len}</b><button disabled={busy} onClick={wav}>{busy?'…':'↓ WAV'}</button></div>
 <div role="status">{msg}</div>
 <div className="s36tracks">{p.lanes.map((l,i)=><button key={i} aria-pressed={row===i} onClick={()=>{select(i);sourceRow(i%8);const n=l.notes.find(h=>h.at>=offset&&h.at<offset+16)?.n;if(n){root(clamp(n,24,84));mode('Cromática')}}}><b>{String(i+1).padStart(2,'0')}</b> {l.mute?'M':lookup(l.id).name}<span>{Array.from({length:16},(_,j)=><i key={j} className={cursor===j+offset?'now':l.notes.some(h=>h.at===j+offset)?'lit':''}/>)}</span></button>)}</div>
 <div className="s36line"><b>{p.lanes.length}/12 pistas</b>
 <button disabled={p.lanes.length>=12} onClick={()=>{change({...p,lanes:[...p.lanes,{...lane,mute:false,notes:[]}]});select(p.lanes.length);sourceRow(0)}}>＋ Añadir pista</button></div>
 <div className="rack38"><b>Cambiar pista {row+1} · {lookup(lane.id).name}</b>
 <p>Elegí de dónde copiar. Se conserva el tempo y la mezcla de tu proyecto.</p>
 <div className="s36line"><Select38 aria-label="Tema de origen" value={preset} onChange={e=>pick(+e.target.value)}>{catalog.map((x,i)=><option key={x} value={i}>{x}</option>)}</Select38>
 <Select38 aria-label="Pista de origen" value={src} onChange={e=>sourceRow(+e.target.value)}>{source.lanes.map((l,i)=><option key={i} value={i}>{i+1} · {lookup(l.id).name} ({l.notes.length})</option>)}</Select38></div>
 <div className="s36line"><button disabled={!source.lanes[src].notes.length} onClick={()=>replaceLane({...lane,notes:source.lanes[src].notes})}>Solo notas</button>
 <button className="action38" disabled={!source.lanes[src].notes.length} onClick={()=>replaceLane({...lane,notes:source.lanes[src].notes,id:source.lanes[src].id})}>Notas + sonido</button></div>
 {!source.lanes[src].notes.length?<p>Origen vacío. Elegí otra pista.</p>:<small>{fixed?'Solo notas cambia el ritmo de este sonido fijo.':'Solo notas conserva tu instrumento.'} Se reemplazan todos los bloques de P{row+1}.</small>}
 </div>
 <details className="s36lib"><summary>♫ Cambiar sonido · P{row+1} · {lookup(lane.id).name}</summary>
 <div className="s36line"><input type="search" aria-label="Buscar en catálogo" placeholder="Buscar sonido" value={search} onChange={e=>{find(e.target.value);more(16)}}/><Select38 aria-label="Familia" value={bank} onChange={e=>{choose(e.target.value);more(16)}}>{['Todos','★',...groups].map(g=><option key={g}>{g}</option>)}</Select38></div>
 <small>{view.length} resultados · ▶ escuchar · nombre para asignar</small>
 <div className="s36list">{view.slice(0,page).map(s=><div key={s.id} className="s36line"><button aria-label={'Escuchar '+s.name} onClick={()=>listen(s.id)}>▶</button><button aria-pressed={lane.id===s.id} onClick={()=>{replaceLane({...lane,id:s.id})}}>{s.name}<small>{s.group}</small></button><button aria-label={'Favorito '+s.name} aria-pressed={fav.includes(s.id)} onClick={()=>{const a=fav.includes(s.id)?fav.filter(x=>x!==s.id):[...fav,s.id];star(a);write('stars',a)}}>★</button></div>)}
 {page<view.length&&<button onClick={()=>more(page+24)}>Ver más</button>}</div></details>
 <div className="s36line"><button onClick={()=>patch({mute:!lane.mute})} aria-pressed={lane.mute}>{lane.mute?'Activar':'Silenciar'}</button>
 <label>Nivel<input type="range" min="0" max="1" step=".01" value={lane.level} onChange={e=>patch({level:+e.target.value})}/></label>
 <label>Pan<input type="range" min="-1" max="1" step=".05" value={lane.pan} onChange={e=>patch({pan:+e.target.value})}/></label></div>
 <div className="s36line">{['Inicio','Base','Variación','Cierre'].slice(0,p.len/16).map((n,i)=><button key={i} onClick={()=>{if(loop)stop();section(i)}} aria-pressed={part===i}>{n}</button>)}</div>
 <div className="s36line"><b>Piano roll · P{row+1}</b><button aria-pressed={loop} onClick={()=>{stop();repeat(!loop)}}>{loop?'↻ Este bloque':'↻ Todo'}</button></div>
 <div className="card37">
 {fixed?<><p>Esta pista usa percusión, ambiente o una muestra de tono fijo. Podés editar el ritmo y la intensidad.</p><button onClick={()=>{select(0);section(0);stop();locate(p.lanes[0].notes[0]?.n??60)}}>Ir a pista 1 · {lookup(p.lanes[0].id).name}</button></>:<>
 <b>Cambiar melodía</b>
 <div className="tools37"><Select38 aria-label="Diseño melódico" value={shape} onChange={e=>chooseShape(+e.target.value)}>{titles.map((x,i)=><option key={x} value={i}>{x}</option>)}</Select38>
 <button onClick={()=>scope(!all)} aria-pressed={all}>{all?'Toda la pista':'Este bloque'}</button></div>
 <div className="tools37"><button onClick={()=>shift(-12)}>−12</button><button onClick={()=>shift(-1)}>−1</button><button onClick={()=>shift(1)}>+1</button><button onClick={()=>shift(12)}>+12</button></div>
 <button aria-pressed={fill37} onClick={()=>newBeat(!fill37)}>{fill37?'Ritmo nuevo · 8 notas':'Mantener ritmo'}</button>
 <p>Los botones transportan las notas en semitonos. La base y la escala cambian la vista y guían la próxima melodía.</p></>}
 <div className="s36line"><Select38 aria-label="Nota base" value={base} onChange={e=>root(+e.target.value)}>{Array.from({length:61},(_,j)=><option key={j} value={24+j}>{note(24+j)}</option>)}</Select38><Select38 aria-label="Escala" value={scale} onChange={e=>mode(e.target.value as keyof typeof scales)}>{Object.keys(scales).map(x=><option key={x}>{x}</option>)}</Select38><button onClick={()=>{root(69);mode('Mayor');listen(lane.id)}}>La4</button></div>
 {!fixed&&<button className="apply37" onClick={apply}>Aplicar melodía · {titles[shape]}</button>}
 <div className="tools37"><button disabled={!history.length} onClick={undo}>↶ Deshacer</button>
 <button onClick={()=>{if(visible.length)locate(visible[0].n)}} disabled={!visible.length}>Ver notas</button></div>
 <details><summary>Editar notas existentes · {visible.length}</summary>
 <Select38 aria-label="Nota a editar" value={active?sel:-1} onChange={e=>highlight(+e.target.value)}><option value={-1}>Elegí una nota</option>{selection.map((h,i)=><option key={i} value={i}>Paso {h.at-offset+1} · {note(h.n)}</option>)}</Select38>
 {active&&<><div className="tools37"><button disabled={fixed||active.n<=24} onClick={()=>modify({...active,n:active.n-1})}>♭ −1</button><button disabled={fixed||active.n>=96} onClick={()=>modify({...active,n:active.n+1})}>♯ +1</button>
 <button disabled={active.at===offset} onClick={()=>modify({...active,at:active.at-1})}>←</button><button disabled={active.at===offset+15} onClick={()=>modify({...active,at:active.at+1})}>→</button></div>
 <label>Intensidad · {Math.round(active.v*100)}%<input aria-label="Intensidad de nota" type="range" min=".05" max="1" step=".01" value={active.v} onChange={e=>modify({...active,v:+e.target.value})}/></label>
 <label>Duración · {active.d} pasos<input aria-label="Duración de nota" type="range" min="1" max="16" value={active.d} onChange={e=>modify({...active,d:+e.target.value})}/></label>
 <button onClick={()=>{patch({notes:lane.notes.filter(h=>h!==active)});highlight(-1)}}>Eliminar nota</button></>}</details></div>
 <div className="s36line"><label>Intensidad · {Math.round(velocity*100)}%<input type="range" min=".05" max="1" step=".05" value={velocity} onChange={e=>vel(+e.target.value)}/></label><label>Duración<Select38 aria-label="Duración" value={duration} onChange={e=>gate(+e.target.value)}>{[1,2,3,4,6,8,12,16].map(x=><option key={x} value={x}>{x} pasos</option>)}</Select38></label></div>
 <p>Tocá una tecla para escucharla y una celda para poner o quitar una nota. Intensidad y duración se aplican a notas nuevas.</p>
 {hidden.length>0&&<button onClick={()=>{root(clamp(hidden[0].n-5,24,84));mode('Cromática')}}>{hidden.length} notas fuera de vista · Mostrar</button>}
 <div className="s36roll"><div><span/>{Array.from({length:16},(_,j)=><small key={j}>{j+1}</small>)}</div>{piano.map(n=><div key={n}><button className="s36key" onClick={()=>listen(lane.id,n)}>{note(n)}<small>{freq(n,p.hz).toFixed(1)}</small></button>
 {Array.from({length:16},(_,j)=>{const h=visible.find(v=>v.n===n&&v.at===j+offset),tail=visible.some(v=>v.n===n&&v.at<j+offset&&v.at+v.d>j+offset);return <button key={j} className={(tail?'tail ':'')+(cursor===j+offset?'now':'')} aria-label={note(n)+' paso '+(j+1)} aria-pressed={!!h} onClick={()=>hit(offset+j,n)}>{h?'●':''}</button>})}</div>)}</div>
 <div className="s36line"><button disabled={!history.length} onClick={undo}>↶ Volver</button><button disabled={!future.length} onClick={()=>{stop();section(0);select(0);highlight(-1);push([...history,p]);set(future.at(-1)!);redo(future.slice(0,-1))}}>↷ Rehacer</button></div>
 <div className="s36line"><button onClick={()=>copy(visible.map(h=>({...h,at:h.at-offset})))}>Copiar</button><button disabled={!clip} onClick={()=>clip&&patch({notes:[...other,...clip.map(h=>({...h,at:h.at+offset}))]})}>Pegar</button><button onClick={()=>patch({notes:other})}>Limpiar P{row+1}</button></div>
 <p>Edición del bloque actual de la pista {row+1}. Al acortar el patrón, los bloques ocultos se conservan. El WAV incluye todos los bloques activos.</p>
 <details><summary>Mezcla · Espacio, eco y ecualizador</summary>
 {(['space','echo','bass','air'] as const).map((k,i)=><label key={k}>{['Reverb','Delay','Graves','Agudos'][i]} · {i<2?Math.round(p[k]*100)+'%':p[k]+' dB'}<input type="range" min={i<2?0:-9} max={i<2?.6:9} step={i<2?.01:1} value={p[k]} onChange={e=>{stop();change({...p,[k]:+e.target.value})}}/></label>)}
 <p>Al ajustar un efecto se detiene la reproducción. Tocá Reproducir para escuchar el cambio.</p></details>
 <button onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(midi(p));a.download=(p.name||'OriginX')+'.mid';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}}>↓ Exportar MIDI · {p.lanes.length} pistas</button>
 <p>El MIDI conserva notas, intensidad y tempo. Asigná instrumentos en tu editor. Para conservar afinación, timbres y efectos usá WAV.</p>
 <p>Para una frecuencia exacta elegí Seno puro, ajustá La4 y colocá la nota A4. La percusión, los efectos y algunas muestras tienen tono o duración propios.</p>
 </section>
}
