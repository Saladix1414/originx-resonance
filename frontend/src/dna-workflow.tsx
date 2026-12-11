import {createContext,useContext,useId,useState,type ReactNode} from 'react';
import './dna-workflow.css';
const steps=[
 {id:'create',icon:'wave',en:'Create certificate',es:'Crear certificado',hint:'Generate WAV + JSON from your composition',hintEs:'Generá WAV + JSON desde tu composición',tag:'WAV + JSON',short:'Create',shortEs:'Crear',action:'Open creation',actionEs:'Crear certificado'},
 {id:'files',icon:'file',en:'Verify files',es:'Verificar archivos',hint:'Check certificate integrity and exact audio',hintEs:'Comprobá integridad del certificado y audio exacto',tag:'SHA-256',short:'Files',shortEs:'Archivos',action:'Open file verification',actionEs:'Verificar archivos'},
 {id:'sign',icon:'user',en:'Creator Identity',es:'Creator Identity',hint:'Sign a certificate with a Cardano testnet wallet',hintEs:'Firmá un certificado con una wallet Cardano testnet',tag:'CIP-30 / CIP-8',short:'Sign',shortEs:'Firmar',action:'Open identity',actionEs:'Configurar identidad'},
 {id:'anchor',icon:'cube',en:'Cardano Anchoring',es:'Cardano Anchoring',hint:'Prepare and check an anchor on Preprod',hintEs:'Prepará y comprobá un anclaje en Preprod',tag:'PREPROD',short:'Anchor',shortEs:'Anclar',action:'Open anchoring',actionEs:'Anclar en Cardano'},
 {id:'explorer',icon:'shield',en:'Proof Explorer',es:'Proof Explorer',hint:'Inspect evidence without connecting a wallet',hintEs:'Inspeccioná evidencias sin conectar una wallet',tag:'READ ONLY',short:'Verify',shortEs:'Verificar',action:'Open Proof Explorer',actionEs:'Abrir Proof Explorer'},
] as const;
type StepId=typeof steps[number]['id'];
type Workflow={es:boolean;prefix:string;active:StepId|null;open:(id:StepId)=>void;toggle:(id:StepId)=>void};
const Context=createContext<Workflow|null>(null);
function useWorkflow(){const context=useContext(Context);if(!context)throw Error('Missing DNA workflow');return context;}
const paths:Record<string,string>={wave:'M3 12h2m3-5v10m4-15v20m4-16v12m4-8v4',file:'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6m-6 4h6',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21v-2a8 8 0 0 1 16 0v2',cube:'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10',shield:'M12 2l9 4v6c0 5-4 8-9 10-5-2-9-5-9-10V6z M8 12l3 3 5-6',dna:'M5 2c0 9 14 11 14 20M19 2c0 9-14 11-14 20M6 5h12M8 9h8M8 15h8M6 19h12'};
function Icon({name}:{name:string}){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>}
export function DnaWorkflow({es,children}:{es:boolean;children:ReactNode}){
 const prefix=useId(),[active,setActive]=useState<StepId|null>(null);
 const open=(id:StepId)=>{setActive(id);document.getElementById(prefix+'-card-'+id)?.scrollIntoView({block:'nearest'});};
 const toggle=(id:StepId)=>setActive(prev=>prev===id?null:id);
 const nav=steps.filter(s=>s.id!=='files');
 return <Context.Provider value={{es,prefix,active,open,toggle}}><div className="dna-workflow">
 <header className="dna-header"><div className="dna-emblem"><Icon name="dna"/></div><div className="dna-title"><h2>Resonance DNA</h2><p>{es?'Certificación, identidad y anclaje':'Certification, identity and anchoring'}</p></div><span className="dna-tag">SHA-256 / CIP</span><svg className="dna-decoration" viewBox="0 0 300 90" aria-hidden="true" fill="none">{Array.from({length:7},(_,i)=><path key={i} d={`M0 ${30+i*4} C75 ${-34+i*10} 95 ${115-i*6} 155 ${46+i*2} S245 ${-20+i*6} 300 ${35+i*4}`} stroke="currentColor" strokeOpacity={.16+i*.04}/>)}</svg></header>
 <nav className="dna-nav" aria-label={es?'Accesos de Resonance DNA':'Resonance DNA shortcuts'}>{nav.map(s=><button key={s.id} type="button" className="dna-shortcut" aria-expanded={active===s.id} aria-controls={prefix+'-body-'+s.id} onClick={()=>open(s.id)}><Icon name={s.icon}/><span>{es?s.shortEs:s.short}<small>{s.tag}</small></span></button>)}</nav>
 <p className="dna-guide">{es?'Creá, firmá y anclá tu composición. Podés verificar archivos o pruebas de forma independiente.':'Create, sign and anchor your composition. Verify files or proofs independently.'}</p>
 <div className="dna-steps">{children}</div></div></Context.Provider>
}
export function DnaStep({id,note,children}:{id:StepId;note?:string;children:ReactNode}){
 const {es,prefix,active,toggle}=useWorkflow(),step=steps.find(s=>s.id===id)!;const expanded=active===id;
 const index=steps.indexOf(step)+1,bodyId=prefix+'-body-'+id,headingId=prefix+'-heading-'+id;
 return <section className="dna-step" id={prefix+'-card-'+id} data-step={id} data-open={expanded} aria-labelledby={headingId}>
 <div className="dna-index" aria-hidden="true">{String(index).padStart(2,'0')}</div><div className="dna-card"><div className="dna-card-heading"><div className="dna-step-icon"><Icon name={step.icon}/></div><div className="dna-card-copy"><h3 id={headingId}>{es?step.es:step.en}</h3><p>{es?step.hintEs:step.hint}</p>{note&&<small className="dna-note">{note}</small>}</div><span className="dna-tag">{id==='explorer'&&es?'SOLO LECTURA':step.tag}</span></div>
 <button type="button" className="dna-expand" aria-expanded={expanded} aria-controls={bodyId} onClick={()=>toggle(id)}><span>{expanded?(es?'Plegar opciones':'Collapse options'):(es?step.actionEs:step.action)}</span><span aria-hidden="true">{expanded?'−':'＋'}</span></button>
 <div className="dna-body" id={bodyId} hidden={!expanded}>{children}</div></div></section>
}
