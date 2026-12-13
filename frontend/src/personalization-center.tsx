import {useRef,useState} from 'react';
import {collectionSlots,collectibleArt} from './personalization-model';
import {items,type Progress} from './model';
import {level,purchaseStatus,type Equipment} from './lounge-model';
import {itemNames,categoryNames,rarityColors} from './lounge-shop-model';
import './lounge-p32.css';

type Props={es:boolean;progress:Progress;gear:Equipment;equip:(id:string)=>void;now:number;details:(id:string)=>void;ads:()=>void;room:()=>void};
const labels=[['World','Mundo'],['Theme','Tema'],['Screen','Pantalla'],['Companion','Compañero'],['Badge','Insignia'],['Effects','Efectos'],['Decor','Decoración']];
const hints=[
 ['Change the room setting.','Cambiá el entorno de tu sala.'],
 ['Change colors across the app.','Cambiá la apariencia de toda la app.'],
 ['Customize your monitor.','Personalizá el monitor del escritorio.'],
 ['Invite a companion into your room.','Sumá un compañero a tu sala.'],
 ['Display your badge on the wall.','Mostrá tu insignia en la pared.'],
 ['Style the display signal.','Dale color a la señal de la pantalla.'],
 ['Add a detail to your desk.','Decorá tu escritorio.']
];
export function PersonalizationCenter({es,progress,gear,equip,now,details,ads,room}:Props){
 const tr=(en:string,sp:string)=>es?sp:en, fmt=(n:number)=>n.toLocaleString(es?'es-AR':'en-US');
 const slots=collectionSlots(progress,gear),active=slots.filter(x=>x.active).length;
 const [selected,setSelected]=useState('');
 const panel=useRef<HTMLDivElement>(null);
 const first=slots.find(s=>s.active)?.active??items[1];
 const item=items.find(i=>i.id===selected)??first;
 const index=slots.findIndex(s=>s.category===item.category),slot=slots[index];
 const options=items.filter(i=>i.category===slot.category);
 const current=slot.active?.id===item.id, owned=slot.owned.some(i=>i.id===item.id);
 const state=purchaseStatus(progress,item.id,now);
 const missing=Math.max(0,item.cost-progress.credits);
 const name=(i:typeof items[number])=>es?itemNames[items.indexOf(i)]:i.name;
 const pick=(id:string)=>{
  setSelected(id);
  requestAnimationFrame(()=>{panel.current?.focus({preventScroll:true});panel.current?.scrollIntoView({block:'nearest'})});
 };
 return <section className="oxl-panel ox-personalization ox32">
  <header><img src="/neon/04-avatar.webp" alt=""/><div>
   <span className="oxm-kicker">{level(progress.xp)} · {fmt(progress.xp)} XP</span>
   <h2>{tr('Customize your room','Personalizá tu sala')}</h2>
   <p aria-live="polite">{active}/7 {tr('categories equipped','categorías equipadas')}</p>
  </div></header>
  <p>{tr('Tap a category to explore. Equip one item per category and switch for free.','Tocá una categoría para explorar. Podés usar un objeto por categoría y cambiarlo gratis.')}</p>
  <div className="ox32-grid">{slots.map((s,k)=>{
    const sample=s.active??s.owned[0]??items.find(i=>i.category===s.category)!;
    return <button key={s.category} aria-pressed={index===k} onClick={()=>pick(sample.id)}>
     <img src={collectibleArt(sample.id)} alt=""/><span><b>{labels[k][es?1:0]}</b>
     <small>{s.active?'✓ '+tr('On','En uso'):s.owned.length?tr('Equip','Equipar'):tr('Explore','Explorar')}</small></span>
    </button>
  })}</div>
  <div ref={panel} tabIndex={-1} className="ox32-panel">
   <span className="oxm-kicker">{es?categoryNames[index]:slot.category}</span>
   <p>{hints[index][es?1:0]}</p>
   {options.length>1&&<div className="ox32-choices">{options.map(i=><button key={i.id} aria-pressed={item.id===i.id} onClick={()=>setSelected(i.id)}>{name(i)}</button>)}</div>}
   <div className="ox32-feature" key={item.id}>
    <img src={collectibleArt(item.id)} alt=""/>
    <div aria-live="polite"><b>{name(item)}</b>
    <small>{current?tr('Equipped','En uso'):owned?tr('In collection','En colección'):state==='ended'?tr('Season ended','Temporada finalizada'):fmt(item.cost)+' RC · '+tr('Day ','Día ')+item.day}</small>
    {!owned&&state!=='ended'&&<>
     <progress aria-label="RC" value={Math.min(progress.credits,item.cost)} max={item.cost} style={{accentColor:rarityColors[item.rarity]}}/>
     <small>{missing?tr('Need ','Faltan ')+fmt(missing)+' RC':tr('Enough RC','Saldo suficiente')}</small>
     {state==='locked'&&<small>{tr('Opens on day ','Se habilita el día ')}{item.day}</small>}
    </>}</div>
   </div>
   {owned?<button className="oxm-primary" onClick={()=>current?equip(slot.active!.id):equip(item.id)}>{current?tr('Unequip','Desequipar'):tr('Equip','Equipar')} · {name(item)}</button>:<>
    {missing>0&&state!=='ended'&&<button className="oxm-primary" onClick={ads}>{tr('Go to simulated ads','Ir a anuncios simulados')} ↗</button>}
    <button onClick={()=>details(item.id)}>{state==='ready'?tr('Review unlock','Revisar desbloqueo'):tr('View details','Ver detalles')}</button>
   </>}
   {owned&&<button onClick={room}>{tr('View room','Ver mi sala')} ↗</button>}
  </div>
  <small>{tr('Original is the default theme. The Aurora star is a bonus decoration outside these seven categories.','Original es el tema inicial. La Estrella Aurora es un regalo aparte y no ocupa ninguna de las siete categorías.')}</small>
 </section>
}
