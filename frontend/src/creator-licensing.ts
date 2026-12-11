import {canonical, sha256, type License} from './resonance-proof.ts';
import {inspectProof, inspectChain, type ChainInspection} from './proof-explorer.ts';
import type {SignedCertificate} from './creator-identity.ts';
export const DRAFT_SCHEMA='originx.resonance.license-draft.v1';
export function quoteDraft(license:License, value:string):string|null {
 if(license!=='all-rights-reserved'){
  if(value.trim()!=='')throw Error('Open licenses do not use this proposed price field');
  return null;
 }
 const s=value.trim();
 if(!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,6})?$/.test(s))throw Error('Enter a price from 0.000001 to 999999.999999 ADA');
 const [whole,frac='']=s.split('.');const amount=BigInt(whole)*1000000n+BigInt(frac.padEnd(6,'0'));
 if(amount<=0n)throw Error('Proposed price must be positive');return amount.toString();
}
export async function prepareLicenseDraft(raw:unknown,audio:Blob,title:string,price:string,hash='',query?:Parameters<typeof inspectChain>[2]){
 const name=title.trim();if(!name||name.length>120)throw Error('Invalid listing title');
 const signed=JSON.parse(canonical(raw)) as SignedCertificate;
 const proof=await inspectProof(signed,audio);
 if(proof.kind!=='signed'||!proof.audioVerified||!proof.commitment)throw Error('Signed certificate and exact WAV are required');
 const proposedLovelace=quoteDraft(proof.certificate.license,price);
 const chain:ChainInspection|null=hash.trim()?await inspectChain(proof,hash,query):null;
 if(chain&&chain.state!=='observed')throw Error('Matching anchor not yet observed; omit hash for a local draft');
 const body={schema:DRAFT_SCHEMA, title:name, status:'local-draft' as const, licenseDeclared:proof.certificate.license, creatorDeclared:proof.certificate.creator, paymentAddress:proof.address, proposedLovelace, certificateSha256:proof.certificate.certificateSha256, audioSha256:proof.certificate.audio.sha256, signedEnvelopeSha256:proof.commitment.envelope, anchor:chain?{network:'preprod',source:'Koios indexer',hash:chain.hash,confirmations:chain.confirmations}:null, limitation:'Unsigned local offer draft; no payment, publication, license grant or legal authorship verification.'};
 return {...body,draftSha256:await sha256(canonical(body))};
}
export type LicenseDraft=Awaited<ReturnType<typeof prepareLicenseDraft>>;
