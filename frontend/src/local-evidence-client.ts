import {sha256} from './resonance-proof';
export const localEvidenceAvailable=()=>import.meta.env.DEV&&location.protocol==='http:'&&location.hostname==='127.0.0.1';
export async function saveLocalEvidence(id:string,kind:'wav'|'cert'|'signed',blob:Blob){
 if(!localEvidenceAvailable()||! /^[a-f0-9]{64}$/.test(id))throw Error('Local development export unavailable');
 const digest=await sha256(await blob.arrayBuffer());
 const response=await fetch('/__originx_evidence/'+id+'/'+kind,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-OriginX-Local-Evidence':'1','X-Content-SHA256':digest},body:blob,cache:'no-store',credentials:'same-origin'});
 if(!response.ok)throw Error('Local export unavailable or rejected (HTTP '+response.status+'). Start with ORIGINX_LOCAL_EVIDENCE=1.');
 const value=await response.json();
 if(value.sha256!==digest||value.bytes!==blob.size||value.id!==id||value.file!==({wav:"audio.wav",cert:"certificate.json",signed:"signed.json"}[kind]))throw Error('Invalid local export acknowledgement');
 return '~/.originx-evidence/'+id+'/'+value.file;
}
