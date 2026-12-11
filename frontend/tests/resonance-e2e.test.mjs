import test from 'node:test';
import assert from 'node:assert/strict';
import {initialProject,wavBytes} from '../src/studio-model.ts';
import {createCertificate,canonical,sha256} from '../src/resonance-proof.ts';
import {keyHash,toHex,fromHex,prepareIdentity,signIdentity} from '../src/creator-identity.ts';
import {anchorCommitment,ANCHOR_LABEL,observe} from '../src/cardano-anchor-model.ts';
import {inspectProof,inspectChain,verificationReport,readProof} from '../src/proof-explorer.ts';
import {prepareLicenseDraft} from '../src/creator-licensing.ts';

// Offline integration fixture: real Ed25519, real PCM16 bytes, simulated CIP-30 and Koios.
// Never import this wallet into production or use it to submit a transaction.
const enc=new TextEncoder();
const cat=(...parts)=>Buffer.concat(parts.map(p=>Buffer.from(p)));
function length(major,n){return n<24?[major+n]:n<256?[major+24,n]:[major+25,n>>8,n&255]}
function cb(v){
 if(v instanceof Uint8Array)return cat(length(64,v.length),v);
 if(typeof v==='string'){const b=enc.encode(v);return cat(length(96,b.length),b)}
 if(typeof v==='number')return Buffer.from(v>=0?length(0,v):length(32,-1-v));
 if(typeof v==='boolean')return Buffer.from([v?245:244]);
 if(Array.isArray(v))return cat(length(128,v.length),...v.map(cb));
 if(v instanceof Map)return cat(length(160,v.size),...[...v].flatMap(([k,x])=>[cb(k),cb(x)]));
 throw Error('Unsupported fixture value');
}
const keys=await crypto.subtle.generateKey('Ed25519',false,['sign','verify']);
const pk=new Uint8Array(await crypto.subtle.exportKey('raw',keys.publicKey));
const address='60'+toHex(keyHash(pk));
const wallet={getNetworkId:async()=>0,getChangeAddress:async()=>address,async signData(addr,payload){
 const body=fromHex(payload),prot=cb(new Map([[1,-8],['address',fromHex(addr)]]));
 const signature=new Uint8Array(await crypto.subtle.sign('Ed25519',keys.privateKey,cb(['Signature1',prot,new Uint8Array(),body])));
 return {signature:toHex(cb([prot,new Map([['hashed',false]]),body,signature])),key:toHex(cb(new Map([[1,1],[3,-8],[-1,6],[-2,pk]])))};
}};
const rate=44100;
const pcm=Float32Array.from({length:rate},(_,i)=>.2*Math.sin(2*Math.PI*432*i/rate));
const wav=new Blob([wavBytes([pcm,pcm],rate)],{type:'audio/wav'});
const altered=await wav.arrayBuffer();new Uint8Array(altered)[44]^=1;
const wrongWav=new Blob([altered],{type:'audio/wav'});
const project=initialProject();
const cert=await createCertificate(project,wav,'OriginX test creator','all-rights-reserved',4,'2026-12-11T00:00:00.000Z');
const signed=await signIdentity(wallet,await prepareIdentity(wallet,cert));
const signedFile=new Blob([JSON.stringify(signed)]);
const hash='ab'.repeat(32);
const commitment=await anchorCommitment(signed);
async function withIndexer(run,{metadata=commitment,confirmations=3,missing=false,fail=false,magic=1}={}){
 const original=globalThis.fetch;const calls=[];
 globalThis.fetch=async(url,init)=>{
  calls.push(url);assert.ok(url.startsWith('https://preprod.koios.rest/api/v1/'));
  if(url.endsWith('/genesis'))return {ok:true,json:async()=>[{networkmagic:magic}]};
  assert.deepEqual(JSON.parse(init.body),{_tx_hashes:[hash]});
  if(fail)return {ok:false,status:503};
  if(url.endsWith('/tx_metadata'))return {ok:true,json:async()=>missing?[]:[{tx_hash:hash,metadata:{[ANCHOR_LABEL]:metadata}}]};
  if(url.endsWith('/tx_status'))return {ok:true,json:async()=>[{tx_hash:hash,num_confirmations:confirmations}]};
  throw Error('Unexpected URL');
 };
 try{return await run(calls)}finally{globalThis.fetch=original}
}
test('E2E: export PCM16 -> certificate -> CIP-8 signature -> observation -> report -> Market draft',async()=>{
 const restored=await readProof(signedFile);
 const proof=await inspectProof(restored,wav);
 assert.equal(proof.kind,'signed');assert.equal(proof.audioVerified,true);assert.equal(proof.address,address);
 await withIndexer(async calls=>{
  const chain=await inspectChain(proof,hash);assert.equal(chain.state,'observed');
  const report=verificationReport(proof,chain);assert.equal(report.signature,'verified');assert.equal(report.audio,'verified');assert.equal(report.blockchain.hash,hash);
  const draft=await prepareLicenseDraft(restored,wav,'E2E track','1.000001',hash);
  assert.equal(draft.status,'local-draft');assert.equal(draft.proposedLovelace,'1000001');assert.equal(draft.anchor.hash,hash);
  assert.equal(draft.certificateSha256,report.certificateSha256);assert.equal(draft.audioSha256,report.audioSha256);assert.equal(draft.signedEnvelopeSha256,commitment.envelope);
  const {draftSha256,...body}=draft;assert.equal(draftSha256,await sha256(canonical(body)));assert.equal(calls.length,6);
 });
});
test('E2E: one changed PCM byte blocks explorer and Market',async()=>{
 await assert.rejects(inspectProof(signed,wrongWav),/Audio digest mismatch/);
 await assert.rejects(prepareLicenseDraft(signed,wrongWav,'Track','1'));
});
test('E2E: modified project or license fails before observation',async()=>{
 for(const c of [{...cert,project:{...cert.project,bpm:123}},{...cert,license:'cc0-1.0'}])await assert.rejects(inspectProof({...signed,certificate:c},wav));
});
test('E2E: unsigned certificate cannot query an anchor or enter Market',async()=>{
 const p=await inspectProof(cert,wav);assert.equal(p.kind,'unsigned');await assert.rejects(inspectChain(p,hash));await assert.rejects(prepareLicenseDraft(cert,wav,'Track','1'));
});
test('E2E: mismatched envelope metadata fails closed',async()=>{
 await withIndexer(async()=>{await assert.rejects(observe(hash,commitment),/does not match/);await assert.rejects(prepareLicenseDraft(signed,wav,'Track','1',hash))},{metadata:{...commitment,envelope:'cd'.repeat(32)}});
});
test('E2E: missing and zero-confirmation records cannot produce anchored drafts',async()=>{
 const proof=await inspectProof(signed,wav);
 for(const [opts,state] of [[{missing:true},'not-observed'],[{confirmations:0},'awaiting']])await withIndexer(async()=>{assert.equal((await inspectChain(proof,hash)).state,state);await assert.rejects(prepareLicenseDraft(signed,wav,'Track','1',hash))},opts);
});
test('E2E: provider failure and wrong genesis cannot report success',async()=>{
 const proof=await inspectProof(signed,wav);
 await withIndexer(async()=>assert.rejects(inspectChain(proof,hash),/503/),{fail:true});
 await withIndexer(async()=>assert.rejects(inspectChain(proof,hash),/not Preprod/),{magic:2});
});
test('E2E: offline draft and no-audio report do not assert an anchor or WAV validation',async()=>{
 const p=await inspectProof(signed);const r=verificationReport(p,null);assert.equal(r.audio,'not-checked');assert.equal(r.blockchain,null);
 const d=await prepareLicenseDraft(signed,wav,'Track','1');assert.equal(d.anchor,null);
});
