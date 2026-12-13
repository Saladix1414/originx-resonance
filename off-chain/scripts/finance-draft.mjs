import { KoiosProvider, TxBuilder, deserializeAddress, toUtxo, toMeshUtxo, minCoin } from '@meshsdk/core';
import { CreatorVestingTransactions, prepareCampaignFunding, assertCampaignNetwork, inspectCampaignUtxo } from '../dist/index.js';
import { validRequest,checkedGenesis,checkedTip,plainInput,matchWalletInputs,checkFundingDraft } from './finance-draft-policy.mjs';
import {fundingAction,validateRecord,assertFundingSession,assembleFunding} from './finance-funding-session.mjs';
const sessions=new Map();
const base='https://preprod.koios.rest/api/v1/';
async function networkRead(path) {
  if(path!=='genesis'&&path!=='tip')throw Error('Unsupported network query');
  const r=await fetch(base+path,{headers:{accept:'application/json'},signal:AbortSignal.timeout(20_000),redirect:'error',cache:'no-store'});
  if(!r.ok)throw Error('Preprod '+path+' HTTP '+r.status);return r.json();
}
function keyHash(address) {
  if(typeof address!=='string'||!address.startsWith('addr_test1'))throw Error('Expected testnet payment address');
  const h=deserializeAddress(address).pubKeyHash;
  if(typeof h!=='string'||!/^[0-9a-f]{56}$/i.test(h))throw Error('Only payment-key addresses are supported');
  return h.toLowerCase();
}
// Only public wallet snapshots and witness sets. No server signing or submission.
function verifyFundingDatum(built,index,terms){
 const output=built.outputs[index];
 if(!output||output.datum?.type!=='inline')throw Error('Expected an inline vesting datum');
 const u=toMeshUtxo({...output,txHash:built.txHash,outputIndex:index});
 if(inspectCampaignUtxo(terms,u).balanceLovelace!==terms.principalLovelace)throw Error('Funding datum or amount mismatch');
}
async function observeFunding(record){
 const terms=validateRecord(record);
 checkedGenesis(await networkRead('genesis'));
 const expected=prepareCampaignFunding(terms,1n);
 if(expected.scriptAddress!==record.scriptAddress)throw Error('Unexpected vesting address');
 const response=await fetch(base+'tx_status',{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({_tx_hashes:[record.txHash]}),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});
 if(!response.ok)throw Error('Preprod status HTTP '+response.status);
 const rows=await response.json();
 if(!Array.isArray(rows))throw Error('Invalid status response');
 const common={schema:'originx.resonance.finance-preview.v1',network:'preprod',genesisMagic:1,status:'funding-observation',txHash:record.txHash};
 if(!rows.length)return {...common,observed:false,confirmations:0};
 if(rows.length!==1||rows[0].tx_hash!==record.txHash)throw Error('Unexpected transaction status');
 const n=rows[0].num_confirmations;
 const confirmations=typeof n==='string'&&/^\d+$/.test(n)?Number(n):n;
 if(!Number.isSafeInteger(confirmations)||confirmations<0)throw Error('Invalid confirmation count');
 if(confirmations===0)return {...common,observed:false,confirmations};
 const provider=new KoiosProvider('preprod');
 const outputs=await provider.fetchUTxOs(record.txHash);
 const matches=outputs.filter(u=>u.input.txHash===record.txHash&&u.input.outputIndex===record.outputIndex);
 if(matches.length!==1)throw Error('Funding output not uniquely available from indexer');
 const inspected=inspectCampaignUtxo(terms,matches[0]);
 if(inspected.balanceLovelace!==terms.principalLovelace)throw Error('Funding output principal mismatch');
 return {...common,observed:true,confirmations};
}
export async function financeDraft(raw) {
  if(['claim-prepare','claim-review','claim-assemble','claim-observe'].includes(raw?.action))return (await import('./finance-claim.mjs')).claimDraft(raw);
  const action=fundingAction(raw);
  if(action==='observe')return observeFunding(raw.record);
  const reviewing=action==='review'||action==='assemble';
  const request=validRequest(reviewing?{action:'inspect',snapshot:raw.snapshot}:raw);
  const magic=checkedGenesis(await networkRead('genesis'));
  const upstream=new KoiosProvider('preprod');
  const provider=new Proxy(upstream,{get(target,prop){
    if(prop==='get')return async(path)=>{if(path==='genesis')return {network_magic:magic};throw Error('Unsupported provider GET');};
    if(prop==='submitTx'||prop==='submitTxAsync')return async()=>{throw Error('Submission disabled in funding preview');};
    const value=Reflect.get(target,prop,target);return typeof value==='function'?value.bind(target):value;
  }});
  await assertCampaignNetwork({mode:'preprod',network:'preprod',provider});
  const w=request.snapshot;
  const snapshotWallet={getNetworkId:async()=>0,getChangeAddress:async()=>w.changeAddress,getUtxos:async()=>[...w.utxos],getCollateral:async()=>[],signTx:async()=>{throw Error('Signing disabled');},submitTx:async()=>{throw Error('Submission disabled');}};
  const builder=new TxBuilder({network:'preprod',provider});
  const payer=await builder.readPayer(snapshotWallet);
  const sponsorKeyHash=keyHash(payer.changeAddress);
  // Deliberately limited to ADA-only outputs under the change-address payment
  // credential. This is an eligible subset, NOT a whole-wallet balance.
  const candidates=payer.utxos.filter(u=>plainInput(u)&&keyHash(u.address)===sponsorKeyHash);
  const addresses=[...new Set(candidates.map(u=>u.address))];
  if(addresses.length>8)throw Error('Too many eligible payment addresses; use a dedicated test account');
  const indexed=[];
  for(const address of addresses){
    const items=await provider.fetchAddressUTxOs(address);
    if(!Array.isArray(items)||items.length>1000)throw Error('Unexpected Preprod UTxO response');
    indexed.push(...items.map(u=>toUtxo(u)));
  }
  const verified=matchWalletInputs(candidates,indexed);
  const available=verified.reduce((n,u)=>n+u.value.lovelace,0n);
  const observedAt=checkedTip(await networkRead('tip'));
  const common={schema:'originx.resonance.finance-preview.v1',network:'preprod',genesisMagic:magic,observedAt,changeAddress:payer.changeAddress,sponsorKeyHash,eligibleLovelace:available.toString(),eligibleCount:verified.length};
  if(reviewing){
    const entry=sessions.get(raw.txHash);
    assertFundingSession(entry,{rawAddress:w.changeAddress,changeAddress:payer.changeAddress,sponsorKeyHash,tip:observedAt});
    const minimum=minCoin(prepareCampaignFunding(entry.terms,1n).parts[0],await provider.fetchProtocolParameters());
    if(minimum!==entry.context.minimum)throw Error('Network minimum changed; prepare a fresh draft');
    const review=checkFundingDraft(entry.built,{...entry.context,verified});
    verifyFundingDatum(entry.built,review.outputIndex,entry.terms);
    if(action==='review')return entry.summary;
    const signedTx=await assembleFunding(entry,raw.witness);
    return {...entry.summary,status:'signed-funding',signedTx};
  }
  if(request.action==='inspect')return {...common,status:'wallet-observed'};
  const beneficiaryAddress=request.beneficiary==='self'?payer.changeAddress:request.beneficiary;
  const terms={creatorKeyHash:keyHash(beneficiaryAddress),sponsorKeyHash,principalLovelace:request.principalLovelace,startTime:observedAt+300_000,endTime:observedAt+300_000+request.durationMinutes*60_000,recoveryTime:observedAt+300_000+(request.durationMinutes+request.recoveryMinutes)*60_000};
  if(available<=terms.principalLovelace)throw Error('Eligible test ADA must cover principal and fees');
  const first=prepareCampaignFunding(terms,1n);
  if(first.parts.length!==1)throw Error('Unexpected official funding parts');
  const params=await provider.fetchProtocolParameters();
  const minimum=minCoin(first.parts[0],params);
  if(typeof minimum!=='bigint'||minimum<=0n||minimum>terms.principalLovelace)throw Error('Principal below the network minimum for this contract output');
  // Mesh supports a static payer with known UTxOs; use only indexer-verified
  // inputs, not the browser's asserted values. No signers are attached.
  const wallet={changeAddress:payer.changeAddress,utxos:verified};
  const engine=new CreatorVestingTransactions({mode:'preprod',network:'preprod',provider,wallet});
  const result=await engine.fund(terms,minimum);
  if(result.scriptAddress!==first.scriptAddress)throw Error('Vesting address changed during preparation');
  const context={principal:terms.principalLovelace,minimum,scriptAddress:result.scriptAddress,changeAddress:payer.changeAddress,verified};
  const review=checkFundingDraft(result.built,context);
  verifyFundingDatum(result.built,review.outputIndex,terms);
  const expires=Math.min(Date.now()+120_000,terms.startTime);
  const summary={...common,status:'unsigned-draft',...review,minimumLovelace:minimum.toString(),scriptAddress:result.scriptAddress,beneficiaryAddress,terms:{...terms,principalLovelace:terms.principalLovelace.toString()},unsignedTx:result.built.tx,expires};
  // Keep only the exact reviewed object. Expired drafts cannot be authorized.
  for(const [hash,entry] of sessions)if(entry.expires<=Date.now())sessions.delete(hash);
  if(sessions.size>=16)sessions.delete(sessions.keys().next().value);
  sessions.set(summary.txHash,{built:result.built,context,terms,summary,expires,rawAddress:w.changeAddress});
  return summary;
}
