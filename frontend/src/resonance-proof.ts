// Versioned local integrity certificate. No signature, trusted clock or chain claim.
export const PROOF_SCHEMA='originx.resonance.certificate.v1' as const;
export const MAX_AUDIO=100*1024*1024;
export const MAX_CERT=512*1024;
export const LICENSES=['all-rights-reserved','cc-by-4.0','cc0-1.0'] as const;
export type License=typeof LICENSES[number];
export type Json=null|boolean|number|string|Json[]|{[key:string]:Json};
const enc=new TextEncoder();
const hex=/^[0-9a-f]{64}$/;
function object(v:unknown):v is Record<string,unknown>{return v!==null&&typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null)}
// Canonical JSON v1: UTF-16 key order, JSON.stringify primitive encoding, finite numbers only.
export function canonical(v:unknown,depth=0):string{
 if(depth>32)throw Error('JSON nesting exceeds limit');
 if(v===null||typeof v==='boolean'||typeof v==='string')return JSON.stringify(v);
 if(typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);
 if(Array.isArray(v))return '['+Array.from(v,x=>canonical(x,depth+1)).join(',')+']';
 if(object(v))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k],depth+1)).join(',')+'}';
 throw Error('Invalid JSON value');
}
export async function sha256(data:string|ArrayBuffer):Promise<string>{
 if(!globalThis.crypto?.subtle)throw Error('Web Crypto unavailable (use localhost or HTTPS)');
 const bytes=typeof data==='string'?enc.encode(data).buffer:data;
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function snapshot(project:unknown):Json{
 const s=canonical(project);if(!object(project)||enc.encode(s).length>256*1024)throw Error('Invalid project size or shape');return JSON.parse(s) as Json;
}
export async function hashAudio(audio:Blob){
 if(audio.size<44||audio.size>MAX_AUDIO)throw Error('WAV size out of range');
 const head=new Uint8Array(await audio.slice(0,12).arrayBuffer());
 if(String.fromCharCode(...head.slice(0,4))!=='RIFF'||String.fromCharCode(...head.slice(8,12))!=='WAVE')throw Error('Expected RIFF/WAVE');
 return {format:'wav' as const,bytes:audio.size,sha256:await sha256(await audio.arrayBuffer())};
}
export type CertificateBody={schema:typeof PROOF_SCHEMA;algorithm:'SHA-256';creator:string;license:License;createdAt:string;bars:number;project:Json;projectSha256:string;audio:Awaited<ReturnType<typeof hashAudio>>};
export type Certificate=CertificateBody&{certificateSha256:string};
function checkMetadata(creator:unknown,license:unknown,createdAt:unknown,bars:unknown){
 if(typeof creator!=='string'||creator.length<1||creator.length>120||creator!==creator.trim())throw Error('Invalid creator');
 if(!LICENSES.includes(license as License))throw Error('Invalid license');
 if(typeof createdAt!=='string'||!Number.isFinite(Date.parse(createdAt))||new Date(createdAt).toISOString()!==createdAt)throw Error('Invalid timestamp');
 if(typeof bars!=='number'||![1,4,8,16].includes(bars))throw Error('Invalid bars');
}
export async function createCertificate(project:unknown,audio:Blob,creator:string,license:License,bars:number,createdAt=new Date().toISOString()):Promise<Certificate>{
 creator=creator.trim();checkMetadata(creator,license,createdAt,bars);
 const p=snapshot(project);
 const body:CertificateBody={schema:PROOF_SCHEMA,algorithm:'SHA-256',creator,license,createdAt,bars,project:p,projectSha256:await sha256(canonical(p)),audio:await hashAudio(audio)};
 return {...body,certificateSha256:await sha256(canonical(body))};
}
function keys(v:Record<string,unknown>,expected:string[]){return Object.keys(v).length===expected.length&&expected.every(k=>Object.prototype.hasOwnProperty.call(v,k))}
export async function verifyCertificate(raw:unknown,audio?:Blob):Promise<{certificateSha256:string;audioVerified:boolean}>{
 if(!object(raw)||!keys(raw,['schema','algorithm','creator','license','createdAt','bars','project','projectSha256','audio','certificateSha256']))throw Error('Invalid certificate fields');
 if(raw.schema!==PROOF_SCHEMA||raw.algorithm!=='SHA-256')throw Error('Unsupported certificate');
 checkMetadata(raw.creator,raw.license,raw.createdAt,raw.bars);
 if(typeof raw.projectSha256!=='string'||!hex.test(raw.projectSha256)||typeof raw.certificateSha256!=='string'||!hex.test(raw.certificateSha256))throw Error('Invalid digest');
 const a=raw.audio;if(!object(a)||!keys(a,['format','bytes','sha256'])||a.format!=='wav'||typeof a.bytes!=='number'||!Number.isSafeInteger(a.bytes)||a.bytes<44||a.bytes>MAX_AUDIO||typeof a.sha256!=='string'||!hex.test(a.sha256))throw Error('Invalid audio metadata');
 const p=snapshot(raw.project);if(await sha256(canonical(p))!==raw.projectSha256)throw Error('Project digest mismatch');
 const {certificateSha256,...body}=raw;if(await sha256(canonical(body))!==certificateSha256)throw Error('Certificate digest mismatch');
 if(audio){const observed=await hashAudio(audio);if(observed.bytes!==a.bytes||observed.sha256!==a.sha256)throw Error('Audio digest mismatch')}
 return {certificateSha256,audioVerified:audio!==undefined};
}
export async function readCertificate(file:Blob):Promise<unknown>{if(file.size>MAX_CERT)throw Error('Certificate exceeds limit');return JSON.parse(await file.text())}
