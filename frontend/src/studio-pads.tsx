import {Select38} from './Select38'
import {useState,useRef,useMemo,type CSSProperties} from 'react'
import {audible,sounds,hzOptions,type Project,type Track,type SoundId} from './studio-model'
import './studio-pads.css'

import {titles,shapes} from './melody37'
import './edit37.css'
type Pattern=Pick<Track,'steps'|'pitch'|'strength'>
type Edit={row:number,before:Pattern,after:Pattern}
const pack=(t:Track):Pattern=>({steps:t.steps,pitch:t.pitch,strength:t.strength})
type Props = {
 project:Project, track:number, setTrack:(i:number)=>void, colors:string[], es:boolean,
 running:boolean, cursor:number, start:()=>void, stop:()=>void,
 preview:(sound:SoundId,i:number,transpose?:number,power?:number)=>void, update:(i:number,p:Partial<Track>)=>void,
 restore:()=>void
}
export function StudioPads({project,track,setTrack,colors,es,running,cursor,start,stop,preview,update,restore}:Props){
 const tr=(en:string,spa:string)=>es?spa:en
 const [wide,show]=useState(true)
 const [copy,save]=useState<Pattern|null>(null)
 const [search,find]=useState('')
 const [undo,setUndo]=useState<Edit[]>([]),[redo,setRedo]=useState<Edit[]>([])
 const [opened,open]=useState(false);const dialog=useRef<HTMLDialogElement>(null)
 const t=project.tracks[track], pattern=t.steps
 const soundLabel=(id:SoundId)=>{const s=sounds.find(x=>x.id===id)!;return es?s.es:s.en}
 const options=useMemo(()=>sounds.map(s=><option key={s.id} value={s.id}>{es?s.es:s.en}</option>),[es])
 function change(i:number,patch:Partial<Track>){setTrack(i);update(i,patch)}
 const [mode,tool]=useState(0),[spot,focus]=useState(0),[style,pick]=useState(0)
 const pitch=t.pitch??Array(16).fill(0),strength=t.strength??Array(16).fill(1)
 const fixed=['kick','hat','rain','coin','sweep','ox-triangle','ox-shaker'].includes(t.sound)||t.sound.startsWith('ox-bank/')
 function record(row:number,steps:boolean[],pitch=project.tracks[row].pitch,strength=project.tracks[row].strength){
   const before=pack(project.tracks[row]),after={steps:steps.slice(),pitch,strength}
   setTrack(row)
   if(JSON.stringify(before)===JSON.stringify(after))return
   setUndo([...undo.slice(-39),{row,before,after}]);setRedo([])
   update(row,after)
 }
 function hit(row:number,n:number){
   const current=project.tracks[row]
   focus(n);setTrack(row)
   if(wide&&mode){if(!running)preview(current.sound,row,pitch[n],strength[n]);return}
   record(row,current.steps.map((v,j)=>j===n?!v:v))
   if(!running&&!current.steps[n]&&audible(project,row)&&current.level>0)preview(current.sound,row,current.pitch?.[n],current.strength?.[n])
 }
 function tweak(n:number,v:number){
   record(track,pattern.map((x,i)=>x||i===spot),pitch.map((x:number,i:number)=>i===spot?n:x),strength.map((x:number,i:number)=>i===spot?v:x))
   if(!running)preview(t.sound,track,n,v)
 }
 function rotate(by:number){
  const shift=(a:any[])=>a.map((_,i)=>a[(i+by+16)%16])
  record(track,shift(pattern),shift(pitch),shift(strength))
 }
 function phrase(fill=false){
  let j=0
  const seq=count&&!fill?pattern:pattern.map((_,i)=>i%2===0)
  record(track,seq,seq.map(v=>v?[0,2,4,5,7,9,11,12][shapes[style][j++%8]]:0))
 }
 const back=undo.at(-1),forward=redo.at(-1)
 const count=pattern.filter(Boolean).length
 const label=tr('Track','Pista')
 return <section className="oxs-panel oxs-sequencer pads35" style={{'--stripe':colors[track]} as CSSProperties}>
 <div className="oxs-panel-head"><h2>{tr('Sequencer','Secuenciador')}</h2>
 <button onClick={()=>show(!wide)}>{wide?tr('All tracks','Ver 4 pistas'):tr('Large pads','Ampliar pasos')}</button></div>
 <div className="p35bar">
 <button className="p35play" onClick={()=>running?stop():start()}>{running?tr('■ Stop','■ Detener'):tr('▶ Play','▶ Reproducir')}</button>
 <b>{String(cursor+1).padStart(2,'0')}/16</b><small>{project.bpm} BPM</small>
 </div>
 {wide?<><div className="p35tracks">{project.tracks.map((item,i)=><button key={i} aria-pressed={track===i} onClick={()=>setTrack(i)} style={{'--stripe':colors[i]} as CSSProperties}>
 <strong>0{i+1}</strong> {soundLabel(item.sound)}
 <span>{item.steps.map((v,j)=><i key={j} className={cursor===j?'now':v?'lit':''}/>)}</span>
 </button>)}</div>
 <div className="p35sound"><button aria-label={tr('Preview track','Escuchar pista')} onClick={()=>preview(t.sound,track)}>▶</button>
 <button onClick={()=>{find('');open(true);dialog.current?.showModal()}}>{soundLabel(t.sound)} ▾</button>
 <Select38 aria-label={tr('Frequency','Frecuencia')} value={t.hz} onChange={e=>update(track,{hz:Number(e.target.value)})}>{hzOptions.map(hz=><option key={hz} value={hz}>{hz} Hz</option>)}</Select38></div>
 <div className="p35caption"><strong>{label} {track+1}</strong><small>{!audible(project,track)||!t.level?tr('Muted','Silenciada'):count+' / 16 '+tr('active','activos')}</small></div>
 <div className="tools37">{['Ritmo','Editar paso'].map((x,i)=><button key={x} aria-pressed={mode===i} onClick={()=>tool(i)}>{x}</button>)}<button aria-pressed={t.mute} onClick={()=>update(track,{mute:!t.mute})}>{t.mute?'Activar':'Mute'}</button><button aria-pressed={t.solo} onClick={()=>update(track,{solo:!t.solo})}>Solo</button></div>
 <div className="p35grid">{pattern.map((v,j)=><button key={j} aria-label={label+' '+(track+1)+tr(', step ',', paso ')+(j+1)} aria-pressed={v} className={(cursor===j?'now ':'')+(mode&&spot===j?'focus37':'')} onClick={()=>hit(track,j)}>{j+1}{v&&<span style={{opacity:.55+.45*strength[j]}}>{fixed?'':pitch[j]>0?'+'+pitch[j]:pitch[j]} · {Math.round(strength[j]*100)}</span>}</button>)}</div>
 {mode===1&&<div className="card37"><b>Paso {spot+1} · {pattern[spot]?'Activo':'Apagado'}</b>
 <div className="tools37"><Select38 disabled={fixed} aria-label="Semitonos" value={pitch[spot]} onChange={e=>tweak(+e.target.value,strength[spot])}>{Array.from({length:49},(_,j)=><option key={j} value={j-24}>{j-24} st</option>)}</Select38>
 <Select38 aria-label="Fuerza" value={strength[spot]} onChange={e=>tweak(pitch[spot],+e.target.value)}>{[.2,.4,.6,.8,1].map(n=><option key={n} value={n}>{n*100}%</option>)}</Select38>
 <button onClick={()=>record(track,pattern.map((v,i)=>i===spot?!v:v))}>{pattern[spot]?'Apagar':'Activar'}</button></div>
 <small>Elegí un paso. Cambiar tono o intensidad lo activa.</small></div>}
 {fixed?<p className="tip37">Sonido de tono fijo. Elegí un instrumento melódico para cambiar notas.</p>:<div className="tools37"><Select38 aria-label="Frase de pads" value={style} onChange={e=>pick(+e.target.value)}>{titles.map((x,i)=><option value={i} key={x}>{x}</option>)}</Select38><button onClick={()=>phrase()}>Aplicar melodía</button><button onClick={()=>phrase(true)}>8 notas</button></div>}
 <dialog onClose={()=>open(false)} ref={dialog} className="p35dialog">
 <div className="p35caption"><b>{label} {track+1}</b><button onClick={()=>dialog.current?.close()}>{tr('Close','Cerrar')}</button></div>
 <input type="search" placeholder={tr('Search all banks','Buscar en todos los bancos')} value={search} onChange={e=>find(e.target.value)}/>
 <div>{opened?<SoundList {...{es,search,choose:(id:SoundId)=>{update(track,{sound:id});dialog.current?.close()},listen:(id:SoundId)=>preview(id,track)}}/>:null}</div>
 </dialog></>:<><div className="oxs-ruler"><span/>{Array.from({length:16},(_,i)=><span key={i} className={cursor===i?'current':''}>{i%4===0?i+1:'·'}</span>)}</div>{project.tracks.map((t,i)=><div className={'oxs-track '+(track===i?'selected':'')} key={i} style={{'--track':colors[i]} as CSSProperties}><div className="oxs-track-info"><button className="oxs-track-number" onClick={()=>setTrack(i)} aria-pressed={track===i}>0{i+1}</button><Select38 aria-label={tr('Sound track ','Sonido pista ')+(i+1)} value={t.sound} onChange={e=>change(i,{sound:e.target.value as SoundId})}>{options}</Select38><Select38 aria-label={tr('Frequency track ','Frecuencia pista ')+(i+1)} value={t.hz} onChange={e=>change(i,{hz:Number(e.target.value)})}>{hzOptions.map(hz=><option key={hz} value={hz}>{hz} Hz</option>)}</Select38></div><div className="oxs-steps"><button className="oxs-audition" onClick={()=>{setTrack(i);void preview(t.sound,i)}} aria-label={tr('Preview track ','Escuchar pista ')+(i+1)}>▶</button>{t.steps.map((v,j)=><button key={j} className={`${v?'on ':''}${cursor===j?'cursor ':''}${j%4===0?'beat':''}`} aria-label={`${tr('Track','Pista')} ${i+1}, ${tr('step','paso')} ${j+1}`} aria-pressed={v} onClick={()=>hit(i,j)}/>)}</div></div>)}</>}
 <div className="p35tools">
 <button onClick={()=>record(track,pattern.map((_,i)=>i%4===0))}>{tr('Pulse','Pulso')}</button>
 <button onClick={()=>record(track,pattern.map((_,i)=>i%4===2))}>{tr('Offbeat','Contratiempo')}</button>
 <button onClick={()=>record(track,pattern.map((_,i)=>[0,3,6,8,10,13].includes(i)))}>{tr('Groove','Síncopa')}</button>
 <button onClick={()=>rotate(1)}>← 1</button>
 <button onClick={()=>save(pack(t))}>{tr('Copy','Copiar')}</button>
 <button disabled={!copy} onClick={()=>copy&&record(track,copy.steps,copy.pitch??Array(16).fill(0),copy.strength??Array(16).fill(1))}>{tr('Paste','Pegar')}</button>
 <button onClick={()=>rotate(-1)}>1 →</button>
 <button disabled={!back||project.tracks[back.row].steps!==back.after.steps} onClick={()=>{if(back){change(back.row,back.before);setUndo(undo.slice(0,-1));setRedo([...redo,back])}}}>↶ {tr('Undo','Deshacer')}</button>
 <button disabled={!forward||project.tracks[forward.row].steps!==forward.before.steps} onClick={()=>{if(forward){change(forward.row,forward.after);setRedo(redo.slice(0,-1));setUndo([...undo,forward])}}}>↷ {tr('Redo','Rehacer')}</button>
 <button disabled={!count} onClick={()=>record(track,Array(16).fill(false),Array(16).fill(0),Array(16).fill(1))}>{tr('Clear','Limpiar')} {track+1}</button>
 </div>
 <details><summary>{tr('Pattern tools','Ayuda y restauración')}</summary>
 <p>{tr('Tap a step to toggle it. Copy and undo affect steps only. Changing the sound stops playback.','Tocá un paso para activarlo o apagarlo. Copiar y deshacer incluyen tono e intensidad. «8 notas» reemplaza el ritmo por ocho pulsos iguales. Cambiar de sonido detiene la reproducción.')}</p>
 <button onClick={()=>{if(window.confirm(tr('Replace the entire project with the preset?','¿Reemplazar todo el proyecto por el original?'))){setUndo([]);setRedo([]);restore()}}}>{tr('Restore preset','Restaurar preset')}</button></details>
 </section>
}
function SoundList({es,search,choose,listen}:{es:boolean,search:string,choose:(id:SoundId)=>void,listen:(id:SoundId)=>void}){
 const clean=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
 const list=sounds.filter(s=>clean(s.es+' '+s.en).includes(clean(search)))
 return <>{!list.length&&(es?'Sin resultados':'No matches')}{list.map(s=><div key={s.id}><button aria-label={(es?'Escuchar ':'Preview ')+(es?s.es:s.en)} onClick={()=>listen(s.id)}>▶</button><button onClick={()=>choose(s.id)}>{es?s.es:s.en}</button></div>)}</>
}
