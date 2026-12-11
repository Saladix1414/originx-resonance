import {DnaStep} from './dna-workflow';
import {useState,useRef} from 'react';
import type {SignedCertificate} from './creator-identity';
import {readProof,inspectProof,inspectChain,verificationReport,type ProofInspection,type ChainInspection} from './proof-explorer';
import './proof-explorer.css';
export function ProofExplorer({es,signed}:{es:boolean;signed:SignedCertificate|null}) {
 const tr=(en:string,sp:string)=>es?sp:en;
 const [file,setFile]=useState<File|null>(null),[audio,setAudio]=useState<File|null>(null),[hash,setHash]=useState(''),[result,setResult]=useState<ProofInspection|null>(null),[chain,setChain]=useState<ChainInspection|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const lock=useRef(false);
 function clear(){setResult(null);setChain(null);setError('')}
 async function run(task:()=>Promise<void>){if(lock.current)return;lock.current=true;setBusy(true);setError('');try{await task()}catch(e){setError(e instanceof Error?e.message:String(e))}finally{lock.current=false;setBusy(false)}}
 async function local(){clear();const raw=file?await readProof(file):signed;setResult(await inspectProof(raw,audio??undefined))}
 async function lookup(){setChain(null);if(!result)return;setChain(await inspectChain(result,hash))}
 function save(){if(!result)return;const url=URL.createObjectURL(new Blob([JSON.stringify(verificationReport(result,chain),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='originx-verification-report.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
 return <DnaStep id="explorer" note={result?tr('Local proof verified','Prueba local verificada'):undefined}><section className="ox-explorer" aria-busy={busy}>
 <p>{tr('Verify a certificate independently, without connecting a wallet. Files remain local; only the transaction hash is queried on Preprod.','Verificá un certificado de forma independiente, sin conectar una wallet. Los archivos quedan en tu dispositivo; solo se consulta el hash de transacción en Preprod.')}</p>
 <label>{tr('Certificate JSON (signed or unsigned)','Certificado JSON (firmado o sin firma)')}<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{setFile(e.target.files?.[0]??null);clear()}}/></label>
 {!file&&signed&&<small>{tr('Using the certificate signed above.','Se utiliza el certificado firmado arriba.')}</small>}
 <label>{tr('Exact WAV (optional)','WAV exacto (opcional)')}<input type="file" accept=".wav,audio/wav" disabled={busy} onChange={e=>{setAudio(e.target.files?.[0]??null);clear()}}/></label>
 <button type="button" disabled={busy||(!file&&!signed)} onClick={()=>void run(local)}>{tr('Verify local proof','Verificar prueba local')}</button>
 {result&&<div className="ox-explorer-result"><h4>{tr('Verification layers','Capas de verificación')}</h4><dl>
 <dt>{tr('Certificate and project','Certificado y proyecto')}</dt><dd data-state="ok">{tr('Integrity verified','Integridad verificada')}</dd>
 <dt>{tr('Creator signature','Firma del creador')}</dt><dd data-state={result.kind==='signed'?'ok':'neutral'}>{result.kind==='signed'?tr('Signature verified','Firma verificada'):tr('Not signed','Sin firma')}</dd>
 <dt>{tr('Audio bytes','Bytes del audio')}</dt><dd data-state={result.audioVerified?'ok':'neutral'}>{result.audioVerified?tr('Exact WAV verified','WAV exacto verificado'):tr('Not checked','No comprobado')}</dd>
 <dt>{tr('Declared creator','Creador declarado')}</dt><dd>{result.certificate.creator}</dd><dt>{tr('Declared license','Licencia declarada')}</dt><dd>{result.certificate.license}</dd>
 <dt>SHA-256</dt><dd><code>{result.certificate.certificateSha256}</code></dd></dl></div>}
 <h4>{tr('Preprod observation','Consulta Preprod')}</h4><label>Transaction hash<input value={hash} maxLength={64} disabled={busy} onChange={e=>{setHash(e.target.value);setChain(null);setError('')}} placeholder="64 hex characters"/></label>
 <button type="button" disabled={busy||!result?.commitment||!hash.trim()} onClick={()=>void run(lookup)}>{tr('Check matching anchor','Consultar anclaje coincidente')}</button>
 {chain&&<p role="status" data-state={chain.state==='observed'?'ok':'neutral'}>{chain.state==='not-observed'?tr('Not observed by indexer. No confirmation claimed.','No observado por el indexador. Sin confirmación.'):tr('Matching metadata; confirmations: ','Metadata coincidente; confirmaciones: ')+chain.confirmations}</p>}
 {error&&<p role="alert" data-state="error">{error}</p>}{busy&&<p role="status">{tr('Working…','Procesando…')}</p>}
 {result&&<button type="button" disabled={busy} onClick={save}>{tr('Download verification report','Descargar informe de verificación')}</button>}
 <small>{tr('An integrity match does not establish legal authorship. Indexer observations are not independent chain proofs. Reports are local and unsigned.','La integridad no acredita autoría legal. La consulta al indexador no prueba consenso de forma independiente. Los informes son locales y sin firma.')}</small>
 </section></DnaStep>
}
