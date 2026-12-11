import {DnaStep} from './dna-workflow';
import {ProofExplorer} from './proof-explorer-panel';
import {useEffect,useRef,useState} from 'react';
import {assertSameCommitment,withAnchorLock} from './anchor-safety';
import {MAX_CERT} from './resonance-proof';
import type {SignedCertificate} from './creator-identity';
import {anchorCommitment,attemptKey,observe,txHash,ANCHOR_LABEL,type Commitment} from './cardano-anchor-model';
import type {prepareAnchor} from './cardano-anchor-mesh';
import './cardano-anchor.css';
type Draft=Awaited<ReturnType<typeof prepareAnchor>>;
type Provider={name?:string;enable():Promise<Parameters<typeof prepareAnchor>[0]>};
function wallets(){const root=(window as unknown as {cardano?:Record<string,unknown>}).cardano;return Object.entries(root??{}).filter(([,v])=>!!v&&typeof v==='object'&&typeof (v as Provider).enable==='function').map(([id,v])=>({id,provider:v as Provider}));}
function download(data:unknown,name:string){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);}
export function CardanoAnchorPanel({signed,es}:{signed:SignedCertificate|null;es:boolean}){
 const tr=(en:string,spa:string)=>es?spa:en;
 const [file,setFile]=useState<File|null>(null),[available,setAvailable]=useState<ReturnType<typeof wallets>>([]),[choice,setChoice]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[commitment,setCommitment]=useState<Commitment|null>(null),[draft,setDraft]=useState<Draft|null>(null),[hash,setHash]=useState(''),[seen,setSeen]=useState<{hash:string;confirmations:number}|null>(null);
 const lock=useRef(false);
 const latestSigned=useRef(signed);latestSigned.current=signed;
 useEffect(()=>{if(!file){setCommitment(null);setDraft(null);setHash('');setSeen(null);setNotice('');}},[signed,file]);
 function reset(){setCommitment(null);setDraft(null);setHash('');setSeen(null);setNotice('');}
 async function run(fn:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setNotice('');try{await fn()}catch(e){setNotice(tr('Error: ','Error: ')+(e instanceof Error?e.message:String(e)))}finally{lock.current=false;setBusy(false)}}
 async function getSigned(){if(file&&file.size>MAX_CERT+65536)throw Error('Signed certificate too large');const raw=file?JSON.parse(await file.text()):latestSigned.current;if(!raw)throw Error('Generate or import a signed certificate first');return raw as SignedCertificate;}
 async function inspect(){setDraft(null);setSeen(null);const c=await anchorCommitment(await getSigned());setCommitment(c);const old=localStorage.getItem(attemptKey(c.envelope));setHash(old?txHash(old):'');setNotice(old?tr('Previous submission attempt found. Verify the same transaction; do not rebuild.','Intento anterior encontrado. Verificá la misma transacción; no reconstruyas.'):tr('Signed certificate verified locally. Only digests will be published.','Certificado firmado verificado localmente. Solo se publicarán hashes.'));}
 async function build(){setDraft(null);setSeen(null);const raw=await getSigned(),c=await anchorCommitment(raw);setCommitment(c);const old=localStorage.getItem(attemptKey(c.envelope));if(old){setHash(txHash(old));throw Error('Previous submission attempt exists; verify its hash instead');}const p=available.find(v=>v.id===choice);if(!p)throw Error('Select a CIP-30 wallet');const api=await p.provider.enable();const mesh=await import('./cardano-anchor-mesh');const d=await mesh.prepareAnchor(api,raw);assertSameCommitment(d.expected,await anchorCommitment(await getSigned()));setDraft(d);setHash(d.hash);setNotice(tr('Unsigned draft ready. Review fee and destination.','Borrador sin firmar listo. Revisá comisión y destino.'));}
 async function submit(){if(!draft)return;const d=draft,key=attemptKey(d.expected.envelope);
  await withAnchorLock(navigator.locks,d.expected.envelope,async()=>{
   const source=latestSigned.current;
   assertSameCommitment(d.expected,await anchorCommitment(await getSigned()));
   if(localStorage.getItem(key))throw Error('Submission already attempted; verify the original hash');
   let marked=false;try{await d.signAndSubmit(()=>{
    if(!file&&latestSigned.current!==source)throw Error('Certificate changed during wallet approval; submission cancelled');
    if(localStorage.getItem(key))throw Error('Submission already attempted');localStorage.setItem(key,d.hash);marked=true;
   });setDraft(null);setNotice(tr('Submitted, not confirmed. Check Preprod.','Enviada, todavía sin confirmar. Consultá Preprod.'));
   }catch(e){if(marked){setDraft(null);throw Error('Submission outcome unknown. Check the saved hash before any new attempt.');}throw e;}
  });
 }
 async function verify(){setSeen(null);const c=await anchorCommitment(await getSigned());setCommitment(c);const id=txHash(hash.trim().toLowerCase());const result=await observe(id,c);setSeen(result);setNotice(!result?tr('Not indexed yet, or transaction not found. No confirmation claimed.','Aún no indexada o transacción inexistente. Sin confirmación.'):result.confirmations>0?tr('Matching anchor observed on Preprod.','Anclaje coincidente observado en Preprod.'):tr('Metadata found, awaiting confirmations.','Metadata encontrada, esperando confirmaciones.'));}
 return <><DnaStep id="anchor" note={seen?tr('Metadata matched','Metadata coincidente'):draft?tr('Draft ready','Borrador listo'):undefined}><section className="ox-anchor" aria-busy={busy}><p>{tr('Publish only cryptographic digests. Test ADA fees apply. No minting or third-party payment.','Publicá solo huellas criptográficas. Se cobra una comisión en ADA de prueba. Sin acuñación ni pago a terceros.')}</p>
 <label>{tr('Signed certificate JSON (optional if signed above)','Certificado JSON firmado (opcional si firmaste arriba)')}<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);reset()}}/></label>
 <button type="button" disabled={busy||(!file&&!signed)} onClick={()=>void run(inspect)}>{tr('Validate signed certificate','Validar certificado firmado')}</button>
 {commitment&&<div className="ox-proof-result"><small>{tr('Public metadata label','Etiqueta pública')} {ANCHOR_LABEL}</small><pre>{JSON.stringify(commitment,null,2)}</pre><button type="button" disabled={busy} onClick={()=>download({[ANCHOR_LABEL]:commitment},'originx-preprod-metadata.json')}>{tr('Export metadata JSON','Exportar metadata JSON')}</button></div>}
 <button type="button" disabled={busy} onClick={()=>{const w=wallets();setAvailable(w);setChoice(w[0]?.id??'');setDraft(null);if(!w.length)setNotice(tr('No CIP-30 wallet detected. Use a compatible wallet browser. You can still verify an existing transaction.','No se detectó una wallet CIP-30. Usá un navegador compatible. Aún podés verificar una transacción existente.'));}}>{tr('Detect wallets','Detectar wallets')}</button>
 {available.length>0&&<><label>Wallet<select value={choice} disabled={busy} onChange={e=>{setChoice(e.target.value);setDraft(null)}}>{available.map(w=><option key={w.id} value={w.id}>{w.provider.name??w.id}</option>)}</select></label><button type="button" disabled={busy||!!draft||(!signed&&!file)} onClick={()=>void run(build)}>{tr('Prepare Preprod transaction','Preparar transacción Preprod')}</button></>}
 {draft&&<div className="ox-proof-result"><strong>{tr('Unsigned transaction','Transacción sin firmar')}</strong><small>{tr('Fee (lovelace)','Comisión (lovelace)')}: {draft.fee}</small><small>{tr('Own wallet output + change','Salida a tu wallet + cambio')}: {draft.address}</small><small>Tx: {draft.hash}</small><button type="button" disabled={busy} onClick={()=>void run(submit)}>{tr('Approve in wallet and submit','Aprobar en wallet y enviar')}</button><button type="button" disabled={busy} onClick={()=>setDraft(null)}>{tr('Cancel draft','Cancelar borrador')}</button></div>}
 <h4>{tr('Verify on Preprod','Verificar en Preprod')}</h4><label>Transaction hash<input value={hash} disabled={busy||!!draft} maxLength={64} onChange={e=>{setHash(e.target.value);setSeen(null);setNotice('')}} placeholder="64 hex characters"/></label><button type="button" disabled={busy||!!draft||(!signed&&!file)||!hash} onClick={()=>void run(verify)}>{tr('Check blockchain metadata','Consultar metadata blockchain')}</button>
 {seen&&<div className="ox-proof-result"><strong>{tr('Matching metadata','Metadata coincidente')}</strong><small>{tr('Confirmations','Confirmaciones')}: {seen.confirmations}</small><button type="button" onClick={()=>download({schema:'originx.resonance.anchor-observation.v1',network:'preprod',txHash:seen.hash,confirmations:seen.confirmations,commitment,observedAt:new Date().toISOString()},'originx-anchor-observation.json')}>{tr('Download observation','Descargar comprobante de consulta')}</button></div>}
 <p role="status">{busy?tr('Working…','Procesando…'):notice}</p><small>{tr('Indexer observations are not independent chain proofs. The label is project-specific. No legal authorship claim.','Las consultas al indexador no son pruebas independientes de consenso. La etiqueta es propia del proyecto. No acredita autoría legal.')}</small></section></DnaStep><ProofExplorer es={es} signed={signed}/></>;
}
