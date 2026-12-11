import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {frequencies,initial,refresh,type Progress,type Frequency} from './model';
import {playTone,stopTone,volumeTone} from './audio';
import './style.css';
import {NeonStudio} from './neon-studio';
import {NeonMarket} from './neon-market';
import {NeonFinance} from './neon-finance';
import {NeonLounge} from './neon-lounge';
import {NeonHome,type Locale,type Theme,type NeonPage} from './neon-home';
import {toggleEquipment,type Equipment} from './lounge-model';
import {equippedTheme,loadEquipment,saveEquipment} from './theme-model';
import './global-theme.css';
type Page=NeonPage;
function App(){const [page,setPage]=useState<Page>('Home');const [locale,setLocale]=useState<Locale>(()=>{try{return localStorage.getItem('ox-neon-locale')==='es-419'?'es-419':'en'}catch{return 'en'}});const [theme,setTheme]=useState<Theme>(()=>{try{return localStorage.getItem('ox-neon-theme')==='light'?'light':'dark'}catch{return 'dark'}});useEffect(()=>{document.documentElement.lang=locale;document.documentElement.dataset.theme=theme;try{localStorage.setItem('ox-neon-locale',locale);localStorage.setItem('ox-neon-theme',theme)}catch{}},[locale,theme]);const [selected,setSelected]=useState<Frequency>(frequencies[10]);const [playing,setPlaying]=useState(false);const [vol,setVol]=useState(.32);const [notice,setNotice]=useState('');const [now,setNow]=useState(Date.now());const [progress,setProgress]=useState<Progress>(()=>{try{const p=JSON.parse(localStorage.getItem('ox-resonance-demo-v1')||'null');return p&&typeof p.start==='number'&&Array.isArray(p.owned)&&typeof p.credits==='number'?refresh(p,Date.now()):initial(Date.now());}catch{return initial(Date.now());}});
const [gear,setGear]=useState<Equipment>(()=>{try{return loadEquipment(window.localStorage,progress.owned)}catch{return {}}});
const cosmetic=equippedTheme(gear,progress.owned);
useEffect(()=>{document.documentElement.dataset.oxCosmetic=cosmetic;try{saveEquipment(window.localStorage,gear,progress.owned)}catch{}},[cosmetic,gear,progress.owned]);
function equip(id:string){setGear(g=>toggleEquipment(g,id,progress.owned))}
useEffect(()=>{const id=setInterval(()=>{const t=Date.now();setNow(t);setProgress(p=>refresh(p,t));},1000);return()=>clearInterval(id)},[]);useEffect(()=>{try{localStorage.setItem('ox-resonance-demo-v1',JSON.stringify(progress))}catch{}},[progress]);useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(id)},[notice]);
async function select(f:Frequency,start=false){setSelected(f);if(playing||start){try{await playTone(f.hz,vol);setPlaying(true)}catch{setPlaying(false);setNotice('Audio unavailable.')}}}async function toggleTone(){if(playing){stopTone();setPlaying(false)}else{try{await playTone(selected.hz,vol);setPlaying(true)}catch{setNotice('Tap again to enable audio.')}}}function go(p:Page){setPage(p);window.scrollTo({top:0,behavior:'auto'});}
if(page==='Home'||page==='Library')return <><NeonHome page={page} locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} selected={selected} playing={playing} volume={vol} setVolume={v=>{setVol(v);volumeTone(v)}} select={(f,start)=>void select(f,start)} toggle={()=>void toggleTone()} go={go} credits={progress.credits} xp={progress.xp}/>{notice&&<div role="status" className="toast">{notice}</div>}</>;
if(page==='Studio')return <NeonStudio locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} credits={progress.credits}/>;
if(page==='Market')return <NeonMarket locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} pauseTone={()=>{stopTone();setPlaying(false)}} credits={progress.credits}/>;
if(page==='Finance')return <NeonFinance locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} credits={progress.credits}/>;
return <NeonLounge locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} progress={progress} now={now} update={setProgress} gear={gear} equip={equip}/>;}
createRoot(document.getElementById('root')!).render(<App/>);
