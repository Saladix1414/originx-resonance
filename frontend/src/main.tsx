/* OriginX P34 */
/// <reference types="vite/client" />
import {useEffect,useState} from 'react';
import {Onboarding39} from './onboarding39';
import {displayedCosmetic,themePreviewAllowed,resolveThemePreview,type PreviewTheme} from './theme-preview-model';
import {ThemePreviewBar} from './theme-preview';
import {createRoot} from 'react-dom/client';
import {frequencies,initial,refresh,type Progress,type Frequency} from './model';
import {playTone,stopTone,volumeTone} from './audio';
import {RecordBar,stopRecord} from './resonance-records';
import './style.css';
import {NeonStudio} from './neon-studio';
import {NeonMarket} from './neon-market';
import {NeonFinance} from './neon-finance';
import {NeonLounge} from './neon-lounge';
import {NeonHome,type Locale,type Theme,type NeonPage} from './neon-home';
import {toggleEquipment,type Equipment} from './lounge-model';
import {equippedTheme,loadEquipment,saveEquipment} from './theme-model';
import './global-theme.css';
import {SignatureHome} from './signature-home';
import './signature-modules.css';
import './personalization.css';
import {isSignatureSkin,destinationRoute,type Destination} from './signature-home-model';
type Page=NeonPage;
function App(){const [page,setPage]=useState<Page>('Home');useEffect(()=>{if(page==='Studio'||page==='Market')stopRecord()},[page]);const [locale,setLocale]=useState<Locale>(()=>{try{return localStorage.getItem('ox-neon-locale')==='es-419'?'es-419':'en'}catch{return 'en'}});const [theme,setTheme]=useState<Theme>(()=>{try{return localStorage.getItem('ox-neon-theme')==='light'?'light':'dark'}catch{return 'dark'}});useEffect(()=>{document.documentElement.lang=locale;document.documentElement.dataset.theme=theme;try{localStorage.setItem('ox-neon-locale',locale);localStorage.setItem('ox-neon-theme',theme)}catch{}},[locale,theme]);const [selected,setSelected]=useState<Frequency>(frequencies[10]);const [playing,setPlaying]=useState(false);const [vol,setVol]=useState(.32);const [notice,setNotice]=useState('');const [now,setNow]=useState(Date.now());const [progress,setProgress]=useState<Progress>(()=>{try{const p=JSON.parse(localStorage.getItem('ox-resonance-demo-v1')||'null');return p&&typeof p.start==='number'&&Array.isArray(p.owned)&&typeof p.credits==='number'?refresh(p,Date.now()):initial(Date.now());}catch{return initial(Date.now());}});
const [gear,setGear]=useState<Equipment>(()=>{try{return loadEquipment(window.localStorage,progress.owned)}catch{return {}}});
const previewAllowed=themePreviewAllowed(import.meta.env.DEV,window.location.href);
const [previewTheme,setPreviewTheme]=useState<PreviewTheme|null>(null);
const [homePlayer,setHomePlayer]=useState(false);
const [loungeEntry,setLoungeEntry]=useState<'terminal'|'shop'>('terminal');
const [financeEntry,setFinanceEntry]=useState<'campaigns'|'stake'>('campaigns');
const cosmetic=displayedCosmetic(equippedTheme(gear,progress.owned),previewTheme,previewAllowed);
function startPreview(value:PreviewTheme){if(previewAllowed){setPreviewTheme(resolveThemePreview(value));setHomePlayer(false)}}
useEffect(()=>{document.documentElement.dataset.oxCosmetic=cosmetic},[cosmetic]);
useEffect(()=>{try{saveEquipment(window.localStorage,gear,progress.owned)}catch{}},[gear,progress.owned]);
function equip(id:string){setGear(g=>toggleEquipment(g,id,progress.owned))}
useEffect(()=>{const id=setInterval(()=>{const t=Date.now();setNow(t);setProgress(p=>refresh(p,t));},1000);return()=>clearInterval(id)},[]);useEffect(()=>{try{localStorage.setItem('ox-resonance-demo-v1',JSON.stringify(progress))}catch{}},[progress]);useEffect(()=>{if(!notice)return;const id=setTimeout(()=>setNotice(''),4000);return()=>clearTimeout(id)},[notice]);
async function select(f:Frequency,start=false){setSelected(f);if(playing||start){stopRecord();try{await playTone(f.hz,vol);setPlaying(true)}catch{setPlaying(false);setNotice('Audio unavailable.')}}}async function toggleTone(){stopRecord();if(playing){stopTone();setPlaying(false)}else{try{await playTone(selected.hz,vol);setPlaying(true)}catch{setNotice('Tap again to enable audio.')}}}function go(p:Page){if(p==='Studio'||p==='Market')stopRecord();setPage(p);setHomePlayer(false);setLoungeEntry('terminal');setFinanceEntry('campaigns');window.scrollTo({top:0,behavior:'auto'});}
function openDestination(d:Destination){const route=destinationRoute(d);go(route.page);setLoungeEntry(route.lounge);setFinanceEntry(route.finance);}
function openPlayer(full:boolean){setHomePlayer(full);window.scrollTo({top:0,behavior:'auto'});}
const signatureDashboard=page==='Home'&&isSignatureSkin(cosmetic)&&!homePlayer;
const previewControl=previewAllowed&&previewTheme?<ThemePreviewBar es={locale!=='en'} active={previewTheme} change={startPreview} close={()=>setPreviewTheme(null)}/>:null;
function renderPage(){
if(page==='Home'||page==='Library'){const showSignature=page==='Home'&&isSignatureSkin(cosmetic)&&!homePlayer;return <>{showSignature&&isSignatureSkin(cosmetic)&&<SignatureHome skin={cosmetic} locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} progress={progress} now={now} selected={selected} playing={playing} volume={vol} setVolume={v=>{setVol(v);volumeTone(v)}} toggle={()=>void toggleTone()} select={(f,start)=>void select(f,start)} open={openDestination} full={()=>openPlayer(true)} preview={previewControl}/>}<div className="oxsig-original" hidden={showSignature} style={showSignature?undefined:{display:'contents'}}><NeonHome cosmetic={cosmetic} page={page} locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} selected={selected} playing={playing} volume={vol} setVolume={v=>{setVol(v);volumeTone(v)}} select={(f,start)=>void select(f,start)} toggle={()=>void toggleTone()} go={go} credits={progress.credits} xp={progress.xp}/></div>{page==='Home'&&isSignatureSkin(cosmetic)&&homePlayer&&<button className="oxsig-player-back" onClick={()=>openPlayer(false)}>{locale==='en'?'‹ Main menu':'‹ Menú principal'}</button>}{notice&&<div role="status" className="toast">{notice}</div>}</>;}
if(page==='Studio')return <NeonStudio locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} credits={progress.credits}/>;
if(page==='Market')return <NeonMarket locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} pauseTone={()=>{stopTone();setPlaying(false)}} credits={progress.credits}/>;
if(page==='Finance')return <NeonFinance initialTab={financeEntry} locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} credits={progress.credits}/>;
return <NeonLounge cosmetic={cosmetic} initialTab={loungeEntry} locale={locale} theme={theme} setLocale={setLocale} setTheme={setTheme} go={go} selected={selected} playing={playing} toggle={()=>void toggleTone()} progress={progress} now={now} update={setProgress} gear={gear} equip={equip} previewTheme={previewAllowed?startPreview:undefined}/>;}
const modulePreview=page!=='Home'&&page!=='Library';
return <><Onboarding39 page={page} go={go} locale={locale}/>{modulePreview&&previewControl&&<div className="ox-module-preview">{previewControl}</div>}{renderPage()}{page!=='Market'&&page!=='Library'&&page!=='Studio'&&<RecordBar es={locale!=='en'} compact/>}{!modulePreview&&!signatureDashboard&&previewControl}</>;}
createRoot(document.getElementById('root')!).render(<App/>);
