import {SoundMixer} from './sound-mixer';
import {useMix} from './mix-engine';
/* OriginX P34 */
import {useEffect,useId,useRef,useState,type CSSProperties} from 'react';
import type {Frequency} from './model';
import {filterLibrary,libraryFilters,type LibraryFilter} from './library-model';
import type {Locale} from './neon-home';
import './neon-library.css';
import {library,SongShelf,RecordBar,stopRecord} from './resonance-records';

type Props={locale:Locale;selected:Frequency;playing:boolean;favorites:number[];name:(f:Frequency)=>string;onFavorite:(hz:number)=>void;onSelect:(f:Frequency,start?:boolean)=>void;onToggle:()=>void;onDismiss:()=>void};
const covers:Record<number,string>={174:'05-cover-focus.webp',285:'08-cover-dream.webp',396:'07-cover-cosmos.webp',417:'12-cover-aurora.webp',432:'06-cover-creative.webp',440:'11-cover-neon.webp',528:'07-cover-cosmos.webp',639:'08-cover-dream.webp',741:'06-cover-creative.webp',852:'05-cover-focus.webp',963:'09-cover-divine.webp'};
const copy={en:{title:'Frequency library',subtitle:'Free frequencies · No wallet or ads required',search:'Search by name or Hz',close:'Back to player',All:'All',Solfeggio:'Solfeggio',Tuning:'Tuning',Favorites:'Favorites',empty:'No frequencies match your search.',play:'Play',pause:'Pause',favorite:'Favorite',results:'frequencies',now:'Now selected'},'es-419':{title:'Biblioteca de frecuencias',subtitle:'Frecuencias gratuitas · Sin billetera ni anuncios',search:'Buscar por nombre o Hz',close:'Volver al reproductor',All:'Todas',Solfeggio:'Solfeggio',Tuning:'Afinación',Favorites:'Favoritos',empty:'No hay frecuencias que coincidan con tu búsqueda.',play:'Reproducir',pause:'Pausar',favorite:'Favorito',results:'frecuencias',now:'Seleccionada'}} as const;
export function NeonLibrary(p:Props){
  const {status}=useMix();const es=p.locale!=='en',[tab,setTab]=useState(status==='idle'?0:2);const t=copy[p.locale], dialog=useRef<HTMLDialogElement>(null), id=useId();
  const [query,setQuery]=useState(''),[filter,setFilter]=useState<LibraryFilter>('All');
  const filtered=filterLibrary(query,filter,p.favorites,p.name);
  useEffect(()=>{const node=dialog.current;if(node&&!node.open)node.showModal()},[]);
  return <dialog ref={dialog} className="neon-library-dialog neon-glass" aria-labelledby={id} onClose={p.onDismiss}>
    <div className="ox-lib-header"><div><span className="ox-lib-kicker">ORIGINX / RESONANCE</span><h2 id={id}>{es?'Biblioteca musical':'Music library'}</h2><p>{es?'20 canciones y 11 frecuencias · Gratis':'20 songs and 11 tones · Free'}</p></div><button type="button" className="ox-lib-close" onClick={()=>dialog.current?.close()} aria-label={t.close} title={t.close}>×</button></div>
    <div className="ox34-tabs">{(es?['Canciones','Frecuencias','Mezclador']:['Songs','Frequencies','Mixer']).map((label,i)=><button key={label} aria-pressed={tab===i} onClick={()=>setTab(i)}>{label}</button>)}</div>
 <RecordBar es={es}/>
 {tab===2?<SoundMixer es={es} songs={library} before={()=>{if(p.playing)p.onToggle();stopRecord()}}/>:tab===0?<SongShelf es={es} before={()=>{if(p.playing)p.onToggle()}}/>:<>
 <div className="ox-lib-toolbar"><label className="ox-lib-search"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input aria-label={t.search} placeholder={t.search} value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="ox-lib-filters" role="group" aria-label={t.title}>{libraryFilters.map(f=><button key={f} type="button" aria-pressed={filter===f} className={filter===f?'is-on':''} onClick={()=>setFilter(f)}>{f==='Favorites'?'♡ ':''}{t[f]}</button>)}</div></div>
    <p className="ox-lib-count" aria-live="polite">{filtered.length} {t.results}</p>
    <div className="ox-lib-grid">{filtered.map(f=>{const current=p.selected.hz===f.hz, active=current&&p.playing, favorite=p.favorites.includes(f.hz);return <article key={f.hz} className={`ox-lib-card ${current?'ox-lib-selected':''}`} style={{'--lib-cover':`url('/neon/${covers[f.hz]}')`,'--lib-accent':f.color} as CSSProperties}><button className="ox-lib-main" type="button" aria-label={`${active?t.pause:t.play} ${f.hz} Hz ${p.name(f)}`} onClick={()=>{stopRecord();active?p.onToggle():p.onSelect(f,true)}}><span className="ox-lib-play" aria-hidden="true">{active?'Ⅱ':'▶'}</span><span><strong>{f.hz} <small>Hz</small></strong><b>{p.name(f)}</b><small>{t[f.type]}</small></span></button><button className="ox-lib-heart" type="button" aria-label={`${t.favorite} ${f.hz} Hz`} aria-pressed={favorite} onClick={()=>p.onFavorite(f.hz)}>{favorite?'♥':'♡'}</button>{current&&<span className="ox-lib-current">{t.now}</span>}</article>})}</div>
    {!filtered.length&&<p className="ox-lib-empty">{t.empty}</p>}
    </>}<div className="ox-lib-footer"><button type="button" onClick={()=>dialog.current?.close()}>← {t.close}</button></div>
  </dialog>;
}
