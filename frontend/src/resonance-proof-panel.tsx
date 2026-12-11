import {DnaWorkflow,DnaStep} from './dna-workflow';
import {CreatorIdentityPanel} from './creator-identity-panel';
import {useState} from 'react';
import {localEvidenceAvailable,saveLocalEvidence} from './local-evidence-client';
import {createCertificate,verifyCertificate,readCertificate,LICENSES,MAX_AUDIO,type Certificate,type License} from './resonance-proof';
import {renderWav} from './studio-engine';
import type {Project} from './studio-model';
import './resonance-proof.css';
function save(blob:Blob,name:string){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000)}
export function ResonanceProofPanel({project,bars,es}:{project:Project;bars:number;es:boolean}){
 const tr=(en:string,spa:string)=>es?spa:en;
 const [creator,setCreator]=useState(''),[license,setLicense]=useState<License>('all-rights-reserved');
 const [busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[verificationNotice,setVerificationNotice]=useState('');
 const [result,setResult]=useState<{cert:Certificate;audio:Blob;name:string}|null>(null);
 const [certFile,setCertFile]=useState<File|null>(null),[audioFile,setAudioFile]=useState<File|null>(null);
 async function generate(){if(busy||!creator.trim())return;setBusy(true);setResult(null);setNotice('');try{
  // Freeze the exact project used by this render, not the mutable live state.
  const p:Project=JSON.parse(JSON.stringify(project));const audio=await renderWav(p,bars);
  const cert=await createCertificate(p,audio,creator,license,bars);
  const name=(p.name.trim()||'resonance').replace(/[^\p{L}\p{N} _-]/gu,'_').slice(0,60)+'-'+cert.certificateSha256.slice(0,12);
  setResult({cert,audio,name});setNotice(tr('Pair generated. Download both files.','Par generado. Descargá ambos archivos.'));
 }catch(e){setNotice(tr('Generation failed: ','Error al generar: ')+(e instanceof Error?e.message:String(e)))}finally{setBusy(false)}}
 async function backupPair(){if(!result||busy)return;setBusy(true);setNotice('');try{const id=result.cert.certificateSha256;await verifyCertificate(result.cert,result.audio);const wav=await saveLocalEvidence(id,'wav',result.audio);const json=await saveLocalEvidence(id,'cert',new Blob([JSON.stringify(result.cert,null,2)],{type:'application/json'}));setNotice(tr('Saved in Ubuntu: ','Guardado en Ubuntu: ')+wav+' · '+json);}catch(e){setNotice(tr('Local backup failed: ','Error de respaldo local: ')+(e instanceof Error?e.message:String(e)));}finally{setBusy(false);}}
 async function verify(){if(busy||!certFile)return;setBusy(true);setVerificationNotice('');try{
  if(audioFile&&audioFile.size>MAX_AUDIO)throw Error('WAV exceeds limit');
  const v=await verifyCertificate(await readCertificate(certFile),audioFile??undefined);
  setVerificationNotice((v.audioVerified?tr('Certificate and exact WAV match.','Certificado y WAV exacto coinciden.'):tr('Certificate internally consistent; audio not checked.','Certificado internamente consistente; audio no comprobado.'))+' SHA-256: '+v.certificateSha256);
 }catch(e){setVerificationNotice(tr('Verification failed: ','Verificación fallida: ')+(e instanceof Error?e.message:String(e)))}finally{setBusy(false)}}
 return <section className="oxs-panel ox-proof" aria-busy={busy}>
 <DnaWorkflow es={es}>
 <DnaStep id="create" note={result?tr('WAV + JSON ready','WAV + JSON listos'):undefined}>
  <div className="dna-fields"><div><label>{tr('Declared creator','Autor declarado')}<input disabled={busy} value={creator} maxLength={120} onChange={e=>setCreator(e.target.value)} placeholder={tr('Artist or alias','Artista o alias')}/></label><label>{tr('Declared license','Licencia declarada')}<select disabled={busy} value={license} onChange={e=>setLicense(e.target.value as License)}>{LICENSES.map(l=><option key={l} value={l}>{l}</option>)}</select></label><button type="button" disabled={busy||!creator.trim()} onClick={()=>void generate()}>{tr('Generate WAV + certificate','Generar WAV + certificado')} · {bars} {tr('bars','compases')}</button>
 {result&&<div className="ox-proof-result"><small>{tr('Saved render snapshot','Instantánea de la exportación')}</small><code>{result.cert.certificateSha256}</code><div className="ox-proof-actions"><button type="button" disabled={busy} onClick={()=>save(result.audio,result.name+'.wav')}>↓ WAV</button><button type="button" disabled={busy} onClick={()=>save(new Blob([JSON.stringify(result.cert,null,2)],{type:'application/json'}),result.name+'.json')}>↓ JSON</button>{localEvidenceAvailable()&&<button type="button" disabled={busy} onClick={()=>void backupPair()}>{tr('Save WAV + JSON to Ubuntu (DEV)','Guardar WAV + JSON en Ubuntu (DEV)')}</button>}</div></div>}</div></div>
 <p className="ox-proof-notice" role="status">{busy?tr('Processing locally…','Procesando localmente…'):notice}</p>
 </DnaStep>
 <DnaStep id="files"><div className="dna-fields"><div><label>{tr('Certificate JSON','Certificado JSON')}<input type="file" accept=".json,application/json" disabled={busy} onChange={e=>{setCertFile(e.target.files?.[0]??null);setVerificationNotice('')}}/></label><label>{tr('Original WAV (optional)','WAV original (opcional)')}<input type="file" accept=".wav,audio/wav" disabled={busy} onChange={e=>{setAudioFile(e.target.files?.[0]??null);setVerificationNotice('')}}/></label><button type="button" disabled={busy||!certFile} onClick={()=>void verify()}>{tr('Verify integrity','Verificar integridad')}</button></div></div>
 <p className="ox-proof-notice" role="status">{busy?tr('Processing locally…','Procesando localmente…'):verificationNotice}</p>
 </DnaStep>
 <CreatorIdentityPanel key={result?.cert.certificateSha256??"empty"} certificate={result?.cert??null} es={es}/>
 <small>{tr('No Internet uploads. Optional DEV backup stays on this device. A matching hash does not establish authorship, originality or legal rights.','Sin subidas a Internet. El respaldo DEV queda en este dispositivo. La coincidencia de hashes no demuestra autoría, originalidad ni derechos legales.')}</small>
 </DnaWorkflow>
 </section>
}
