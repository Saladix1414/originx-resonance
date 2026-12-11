import {useLocalKoios,localKoiosRead} from './koios-local.ts';
import {canonical,sha256,MAX_CERT} from './resonance-proof.ts';
import {verifyIdentity,type SignedCertificate} from './creator-identity.ts';
export const ANCHOR_LABEL=1328124248; // application-specific demo label; not a registered CIP
export const ANCHOR_SCHEMA='originx.resonance.anchor.v1';
export const KOIOS='https://preprod.koios.rest/api/v1';
export const MAX_FEE=1_000_000n;
const digest=/^[0-9a-f]{64}$/;
export function txHash(raw:unknown):string{if(typeof raw!=='string'||!digest.test(raw))throw Error('Invalid transaction hash');return raw;}
export async function anchorCommitment(raw:unknown){
 const signed=JSON.parse(canonical(raw)) as SignedCertificate;
 if(new TextEncoder().encode(canonical(signed)).length>MAX_CERT+65536)throw Error('Signed certificate too large');
 await verifyIdentity(signed);
 // Bind the entire signed envelope, not just the unsigned certificate.
 return {schema:ANCHOR_SCHEMA,certificate:signed.certificate.certificateSha256,envelope:await sha256(canonical(signed)),audio:signed.certificate.audio.sha256};
}
export type Commitment=Awaited<ReturnType<typeof anchorCommitment>>;
export function checkGenesis(raw:unknown){if(!Array.isArray(raw)||raw.length!==1||!([1,'1'].includes(raw[0]?.networkmagic)))throw Error('Provider genesis is not Preprod');}
export function checkWallet(network:number,address:string,expected:string){if(network!==0||typeof address!=='string'||address.toLowerCase()!==expected.toLowerCase())throw Error('Switch to Preprod and the same signing wallet');}
export function checkDraft(draft:{fee:bigint;outputs:readonly {address:string}[];txHash:string},address:string){txHash(draft.txHash);if(typeof draft.fee!=='bigint'||draft.fee<=0n||draft.fee>MAX_FEE)throw Error('Unexpected fee (maximum 1 test ADA)');if(!draft.outputs.length||draft.outputs.some(o=>o.address!==address))throw Error('Unexpected transaction destination');}
export function checkObserved(hash:string,expected:Commitment,metadata:unknown,status:unknown){
 txHash(hash);if(!Array.isArray(status)||!Array.isArray(metadata))throw Error('Invalid indexer response');
 if(!status.length||!metadata.length)return null;
 if(status.length!==1||metadata.length!==1||status[0]?.tx_hash!==hash||metadata[0]?.tx_hash!==hash)throw Error('Unexpected indexer transaction');
 const actual=metadata[0]?.metadata?.[String(ANCHOR_LABEL)];
 if(!actual||canonical(actual)!==canonical(expected))throw Error('On-chain metadata does not match the signed certificate');
 const n=status[0]?.num_confirmations;
 const count=typeof n==='string'&&/^\d+$/.test(n)?Number(n):n;
 if(!Number.isSafeInteger(count)||count<0)throw Error('Invalid confirmation count');
 return {hash,confirmations:count};
}
export async function koios(path:'genesis'|'tx_metadata'|'tx_status',hash?:string){
 if(useLocalKoios())return localKoiosRead(path,path==='genesis'?[]:[txHash(hash)]);
 const res=await fetch(`${KOIOS}/${path}`,{method:path==='genesis'?'GET':'POST',headers:path==='genesis'?{accept:'application/json'}:{accept:'application/json','content-type':'application/json'},...(path==='genesis'?{}:{body:JSON.stringify({_tx_hashes:[txHash(hash)]})}),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});
 if(!res.ok)throw Error(`Preprod provider HTTP ${res.status}`);return res.json() as Promise<unknown>;
}
export async function observe(hash:string,expected:Commitment){checkGenesis(await koios('genesis'));const [metadata,status]=await Promise.all([koios('tx_metadata',hash),koios('tx_status',hash)]);return checkObserved(hash,expected,metadata,status);}
export function attemptKey(envelope:string){if(!digest.test(envelope))throw Error('Invalid envelope hash');return 'originx.anchor.preprod.v1.'+envelope;}
