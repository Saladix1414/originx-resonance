import {useState} from 'react';
import {frequencies} from './model';
import {levels,presets,validMix,useMix,startMix,toggleMix,modifyMix,stopMix,type Settings} from './mix-engine';
import './sound-mixer.css';
const key='ox-resonance-mixes-v1';
type Saved={name:string;mix:Settings};
type Props={es:boolean;songs:readonly (readonly [string,string,...unknown[]])[];before:()=>void};
export function MixBar({es,compact}:{es:boolean;compact:boolean}){
 const {status,title}=useMix();
 if(status==='idle')return null;
 return <div className={'ox34-bar mixbar'+(compact?' ox34-mini':'')}><div>
 <button aria-label={es?'Pausar o seguir':'Pause or resume'} disabled={status==='error'} onClick={toggleMix}>{status==='paused'?'▶':'Ⅱ'}</button>
 <strong role="status">{status==='error'?(es?'Audio no disponible':'Audio unavailable'):status==='starting'?'…':(es?'Mezcla · ':'Mix · ')+title}</strong>
 <button aria-label={es?'Detener mezcla':'Stop mix'} onClick={stopMix}>×</button></div></div>
}
export function SoundMixer({es,songs,before}:Props){
 const {mix:m,status}=useMix(),tr=(a:string,b:string)=>es?b:a;
 const [name,setName]=useState(''),[notice,say]=useState('');
 const [saved,setSaved]=useState<Saved[]>(()=>{try{
  const x=JSON.parse(localStorage.getItem(key)||'[]');
  return Array.isArray(x)?x.filter(v=>v&&typeof v.name==='string'&&validMix(v.mix,songs.map(s=>s[0]))).slice(0,12):[]
 }catch{return []}});
 const active=status==='running'||status==='starting',empty=levels.every(k=>!m[k]);
 function start(v:Settings){before();startMix(v,songs.find(s=>s[0]===v.song)?.[1]||v.song)}
 function choose(v:Settings){
  say('');
  if(v.song!==m.song&&active){start(v);return}
  if(v.song!==m.song)stopMix();
  modifyMix(v)
 }
 function persist(list:Saved[],message:string){
  try{localStorage.setItem(key,JSON.stringify(list));setSaved(list);say(message);setName('')}
  catch{say(tr('Storage unavailable','No se pudo guardar en este dispositivo'))}
 }
 function save(){
  const label=name.trim()||songs.find(s=>s[0]===m.song)![1];
  if(saved.some(s=>s.name===label))return say(tr('Choose another name','Elegí otro nombre para conservar ambas mezclas'));
  if(saved.length>=12)return say(tr('12 mixes saved. Remove one first.','Ya tenés 12 mezclas. Eliminá una para guardar otra.'));
  persist([{name:label,mix:m},...saved],tr('Saved on this device','Guardada en este dispositivo'))
 }
 const labels=es?['Música','Frecuencia','Lluvia','Olas','Fogata']:['Music','Tone','Rain','Waves','Fire'];
 return <section className="oxmix">
 <div className="oxmix-scenes">{presets.map((v,i)=><button key={v.song} aria-pressed={levels.every(k=>v[k]===m[k])&&v.song===m.song&&v.hz===m.hz} onClick={()=>choose(v)}>{(es?['Tokio','Océano','Café','Enfoque']:['Tokyo','Ocean','Café','Focus'])[i]}</button>)}</div>
 <div className="oxmix-pick">
 <label>{tr('Song','Canción')}<select value={m.song} onChange={e=>choose({...m,song:e.target.value})}>{songs.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select></label>
 <label>{tr('Tone','Tono')}<select value={m.hz} onChange={e=>choose({...m,hz:+e.target.value})}>{frequencies.map(f=><option key={f.hz} value={f.hz}>{f.hz} Hz</option>)}</select></label></div>
 <button className="oxmix-go" disabled={empty&&!active} onClick={()=>active||status==='paused'?toggleMix():start(m)}>{active?tr('Ⅱ Pause mix','Ⅱ Pausar mezcla'):empty?tr('Raise a level','Subí un volumen'):status==='paused'?tr('▶ Resume','▶ Continuar'):tr('▶ Play mix','▶ Reproducir mezcla')}</button>
 <div className="oxmix-console">{levels.map((k,i)=><label key={k}><span>{labels[i]}</span><input type="range" min="0" max="100" step="1" value={m[k]} aria-label={labels[i]} onChange={e=>choose({...m,[k]:+e.target.value})}/><output>{m[k]}%</output></label>)}</div>
 <small>{tr('Loops until stopped. Set any layer to 0 to mute it.','Se repite hasta que la detengas. Bajá una capa a 0 para silenciarla.')}</small>
 <div className="oxmix-save"><input maxLength={32} placeholder={tr('Name your mix','Nombre de tu mezcla')} aria-label={tr('Mix name','Nombre de mezcla')} value={name} onChange={e=>setName(e.target.value)}/><button onClick={save}>{tr('Save','Guardar')}</button></div>
 <small role="status">{notice}</small>
 {saved.length>0&&<b>{tr('My mixes','Mis mezclas')} · {saved.length}/12</b>}
 {saved.map(x=><div className="oxmix-save" key={x.name}><button onClick={()=>{choose(x.mix);say(tr('Mix loaded','Mezcla cargada'))}}>{x.name} · {x.mix.hz} Hz</button><button aria-label={tr('Delete ','Eliminar ')+x.name} onClick={()=>{if(window.confirm(tr('Delete ','¿Eliminar ')+x.name+'?'))persist(saved.filter(v=>v!==x),tr('Removed','Eliminada'))}}>×</button></div>)}
 </section>
}
