import {MixBar} from './sound-mixer';
import {stopMix} from './mix-engine';
import {useState,useSyncExternalStore} from 'react';
import './resonance-records.css';
export const library=[
 ['indie36-0', 'Puerto pixel', 'Indie · Chiptune', 132, '11-cover-neon'],
 ['indie36-1', 'Bosque de cristal', 'Indie · Fantasía', 82, '05-cover-focus'],
 ['indie36-2', 'Jefe final', 'Indie · Acción', 148, '07-cover-cosmos'],
 ['indie36-3', 'Menú orbital', 'Indie · Space', 100, '09-cover-divine'],
 ['indie36-4', 'Ruinas sumergidas', 'Indie · Ambient', 72, '10-cover-cosmic'],
 ['indie36-5', 'Carrera nocturna', 'Indie · Synthwave', 142, '11-cover-neon'],
 ['indie36-6', 'Puzzle mecánico', 'Indie · Puzzle', 112, '06-cover-creative'],
 ['indie36-7', 'Aldea del valle', 'Indie · Folk', 96, '08-cover-dream'],
 ['tokyo','Tokyo Rain','Lo-fi',74,'08-cover-dream'],
 ['coffee','Midnight Coffee','Jazz · Lo-fi',78,'06-cover-creative'],
 ['digital','Digital Dreams','Dreamwave',82,'11-cover-neon'],
 ['light','Aurora 528','Ambient',68,'12-cover-aurora'],
 ['celestial','Celestial 963','Space Ambient',60,'09-cover-divine'],
 ['neural','Neural Flow','Deep Focus',90,'05-cover-focus'],
 ['dragon','Dragon Sanctuary','Cinematic',72,'07-cover-cosmos'],
 ['horizon','Neon Horizon','Synthwave',110,'11-cover-neon'],
 ['memories','Pixel Memories','Chiptune',118,'06-cover-creative'],
 ['ocean','Ocean of Stars','Space Ambient',64,'10-cover-cosmic'],
 ['forest','Forest Echoes','Nature',70,'05-cover-focus'],
 ['baires','Buenos Aires Midnight','Lo-fi latino',80,'08-cover-dream']
] as const;
const seconds:Record<string,number>={'indie36-0':58.1818,'indie36-1':93.6585,'indie36-2':51.8919,'indie36-3':76.8000,'indie36-4':106.6667,'indie36-5':54.0845,'indie36-6':68.5714,'indie36-7':80.0000,"dream": 155.61, "forest": 141.19, "neon": 139.05, "neural": 121.36, "midnight": 154.91, "tokyo": 133.77, "celestial": 148.04, "horizon": 126.22, "dragon": 137.38, "baires": 136.05, "coffee": 127.11, "ocean": 139.05, "memories": 117.94, "pixel": 141.19, "divine": 164.05, "aurora": 152.61, "digital": 121.1, "light": 145.21};
export const clock34=(s:number)=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
export const trackDuration=(id:string)=>clock34(seconds[id]||0);
type State={id:string;title:string;market:boolean;running:boolean;time:number;error:boolean};
const empty:State={id:'',title:'',market:false,running:false,time:0,error:false};
let state=empty,player:HTMLAudioElement|undefined,volume=.58;
const listeners=new Set<()=>void>();
function listen(f:()=>void){listeners.add(f);return ()=>{listeners.delete(f)}}
function patch(p:Partial<State>){state={...state,...p};listeners.forEach(f=>f())}
export const useRecord=()=>useSyncExternalStore(listen,()=>state);
export function stopRecord(){
 stopMix();
 const a=player;player=undefined;
 if(a){a.pause();a.removeAttribute('src');a.load()}
 if(state.id)patch(empty);
}
function resume(a:HTMLAudioElement){
 patch({error:false});
 void a.play().catch(e=>{if(player===a&&e.name!=='AbortError')patch({error:true,running:false})});
}
export function playRecord(id:string,title:string,market=false){
 if(player&&state.id===id&&!state.error){if(player.paused)resume(player);else player.pause();return}
 stopRecord();
 const a=new Audio();player=a;a.volume=volume;
 patch({...empty,id,title,market});
 a.onplaying=()=>{if(player===a)patch({running:true})};
 a.onpause=()=>{if(player===a)patch({running:false})};
 a.ontimeupdate=()=>{if(player===a)patch({time:a.currentTime})};
 a.onerror=()=>{if(player===a)patch({error:true,running:false})};
 a.onended=()=>{if(player===a)stopRecord()};
 a.src='/resonance-p34/'+id+'.mp3';resume(a);
}
export function RecordBar({es,compact=false}:{es:boolean;compact?:boolean}){
 const s=useRecord();
 if(!s.id)return <MixBar es={es} compact={compact}/>;
 const pos=library.findIndex(i=>i[0]===s.id);
 const tr=(a:string,b:string)=>es?b:a;
 function next(){const song=library[(pos+1)%library.length];playRecord(song[0],song[1])}
 return <section className={'ox34-bar'+(compact?' ox34-mini':'')} aria-label={tr('Song player','Reproductor musical')}>
  <div><button aria-label={s.running?tr('Pause','Pausar'):tr('Play','Reproducir')} onClick={()=>playRecord(s.id,s.title,s.market)}>{s.running?'Ⅱ':'▶'}</button>
  <strong>{s.error?tr('Audio unavailable · Retry','Audio no disponible · Reintentar'):s.title}</strong>
  {!s.market&&<button aria-label={tr('Next song','Siguiente canción')} onClick={next}>❯</button>}
  <button aria-label={tr('Stop song','Detener canción')} onClick={stopRecord}>×</button></div>
  <div><small>{clock34(s.time)}</small><input aria-label={tr('Position','Posición')} type="range" min={0} max={seconds[s.id]} step=".1" value={s.time} onChange={e=>{if(player&&player.readyState)player.currentTime=Number(e.target.value)}}/><small>{trackDuration(s.id)}</small>
  {!compact&&<input className="ox34-vol" aria-label={tr('Volume','Volumen')} type="range" min="0" max="1" step=".01" defaultValue={volume} onChange={e=>{volume=Number(e.target.value);if(player)player.volume=volume}}/>}</div>
 </section>
}
export function SongShelf({es,before}:{es:boolean;before:()=>void}){
 const s=useRecord(),[query,search]=useState(''),[only,filter]=useState(false);
 const key='ox-record-likes-v1';
 const [likes,setLikes]=useState<string[]>(()=>{try{const x=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(x)?x:[]}catch{return []}});
 const tr=(a:string,b:string)=>es?b:a;
 const rows=library.filter(([id,name,genre,bpm])=>(!only||likes.includes(id))&&[name,genre,bpm].join(' ').toLowerCase().includes(query.toLowerCase().trim()));
 function like(id:string){
  const list=likes.includes(id)?likes.filter(x=>x!==id):[...likes,id];
  setLikes(list);try{localStorage.setItem(key,JSON.stringify(list))}catch{}
 }
 return <section className="ox34-shelf">
 <div className="ox34-find"><input type="search" aria-label={tr('Search songs','Buscar canciones')} placeholder={tr('Title, genre or BPM','Título, género o BPM')} value={query} onChange={e=>search(e.target.value)}/><button aria-pressed={only} onClick={()=>filter(!only)}>♥ {likes.length}</button></div>
 <small>ORIGINX ORIGINALS · {rows.length} / {library.length}</small>
 <div className="ox34-list">{rows.map(([id,title,genre,bpm,art])=><article key={id} data-current={s.id===id}>
 <button onClick={()=>{before();playRecord(id,title)}} aria-label={(s.id===id&&s.running?tr('Pause ','Pausar '):tr('Play ','Reproducir '))+title}>
 <img src={'/neon/'+art+'.webp'} alt=""/><span><b>{title}</b><small>{genre} · {bpm} BPM</small><small>{trackDuration(id)}</small></span>
 <i>{s.id===id&&s.running?'Ⅱ':'▶'}</i></button>
 <button aria-label={tr('Favorite ','Favorito ')+title} aria-pressed={likes.includes(id)} onClick={()=>like(id)}>{likes.includes(id)?'♥':'♡'}</button></article>)}</div>
 {!rows.length&&<button onClick={()=>{search('');filter(false)}}>{tr('Show all songs','Mostrar todas las canciones')}</button>}
 </section>
}
