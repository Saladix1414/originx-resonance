import {KoiosProvider,TxBuilder,deserializeAddress,toUtxo,minCoin,collateral} from '@meshsdk/core';
import {prepareCampaignFunding,prepareCampaignClaim,fetchCampaignUtxo,inspectCampaignUtxo,assertCampaignNetwork} from '../dist/index.js';
import {validRequest,checkedGenesis,checkedTip,plainInput,matchWalletInputs,outRef} from './finance-draft-policy.mjs';
import {campaign,claimAction,assertClaimSession,checkClaimReview,assembleClaim,confirmationCount,validateClaimRecord} from './finance-claim-session.mjs';
const claimSessions=new Map();
import {CLAIM_HASH,chooseCollateral,checkClaimDraft} from './finance-claim-policy.mjs';
const base='https://preprod.koios.rest/api/v1/';
async function read(path){const r=await fetch(base+path,{headers:{accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(20000),cache:'no-store'});if(!r.ok)throw Error('Preprod '+path+' HTTP '+r.status);return r.json();}
const key=a=>deserializeAddress(a).pubKeyHash?.toLowerCase();
export async function claimDraft(raw){
 if(raw?.action==='claim-observe')return observeClaim(raw);
 const action=claimAction(raw),record=raw.record,terms=campaign(record);
 const reviewing=action!=='claim-prepare',entry=reviewing?claimSessions.get(raw.txHash):undefined;
 if(reviewing)assertClaimSession(entry,{rawAddress:raw.snapshot?.changeAddress,record});
 if(record.txHash!==CLAIM_HASH||record.outputIndex!==0||terms.principalLovelace!==10_000_000n||terms.creatorKeyHash!==terms.sponsorKeyHash)throw Error('Only existing self-funded campaign #001 is supported');
 const w=validRequest({action:'inspect',snapshot:raw.snapshot}).snapshot;
 if(!Array.isArray(raw.collateral)||raw.collateral.length>10||raw.collateral.some(v=>typeof v!=='string'||v.length>16384||!/^(?:[a-f0-9]{2})+$/i.test(v)))throw Error('Invalid CIP-30 collateral response');
 const magic=checkedGenesis(await read('genesis')),tip=checkedTip(await read('tip'));
 if(tip<terms.endTime)throw Error('Full claim awaits end of vesting: '+new Date(terms.endTime).toISOString());
 const upstream=new KoiosProvider('preprod');const provider=new Proxy(upstream,{get(t,p){if(p==='get')return async path=>{if(path==='genesis')return {network_magic:magic};throw Error('Unsupported provider query');};if(p==='submitTx'||p==='submitTxAsync')return async()=>{throw Error('Submission disabled');};const v=Reflect.get(t,p,t);return typeof v==='function'?v.bind(t):v;}});
 await assertCampaignNetwork({mode:'preprod',network:'preprod',provider});
 const builder=new TxBuilder({network:'preprod',provider});
 const payer=await builder.readPayer({getNetworkId:async()=>0,getChangeAddress:async()=>w.changeAddress,getUtxos:async()=>w.utxos,getCollateral:async()=>[],signTx:async()=>{throw Error('Signing disabled');},submitTx:async()=>{throw Error('Submission disabled');}});
 const address=payer.changeAddress;if(!address.startsWith('addr_test1')||key(address)!==terms.creatorKeyHash)throw Error('Wallet is not the campaign beneficiary');
 const candidates=payer.utxos.filter(u=>plainInput(u)&&key(u.address)===terms.creatorKeyHash);
 const offered=raw.collateral.map(u=>toUtxo(u));
 if(offered.some(u=>!plainInput(u)||!u.address.startsWith('addr_test1')||key(u.address)!==terms.creatorKeyHash))throw Error('Unexpected collateral owner or assets');
 const addresses=[...new Set([...candidates,...offered].map(u=>u.address))];if(addresses.length>8)throw Error('Too many eligible addresses');
 const indexed=[];for(const a of addresses){const xs=await provider.fetchAddressUTxOs(a);if(!Array.isArray(xs)||xs.length>1000)throw Error('Invalid indexer outputs');indexed.push(...xs.map(u=>toUtxo(u)));}
 const verified=matchWalletInputs(candidates,indexed),col=chooseCollateral(offered,indexed);
 const spendable=verified.filter(u=>outRef(u)!==outRef(col));
 const funding=prepareCampaignFunding(terms,1n);if(funding.scriptAddress!==record.scriptAddress)throw Error('Campaign script mismatch');
 const live=await fetchCampaignUtxo(provider,terms,record);if(inspectCampaignUtxo(terms,live).balanceLovelace!==terms.principalLovelace)throw Error('Original campaign balance mismatch');
 const floor=minCoin(funding.parts[0],await provider.fetchProtocolParameters());
 const p=prepareCampaignClaim(terms,live,terms.creatorKeyHash,tip,floor);if(p.continuationLovelace!==0n||p.grossClaimLovelace!==terms.principalLovelace)throw Error('Only full claim permitted');
 const built=reviewing?entry.built:await builder.build([...p.parts,collateral({utxo:col})],{payer:{changeAddress:address,utxos:spendable},topUpCollateral:false,collateralReturn:true});
 const checked=checkClaimDraft(built,{contract:toUtxo(live),collateral:col,spendable,address});
 if(checked.collateralLovelace!=='5000000'||BigInt(checked.collateralAtRiskLovelace)>1_500_000n||BigInt(checked.collateralReturnLovelace)<=0n)throw Error('Expected 5 tADA collateral with explicit bounded return');
 if(reviewing){assertClaimSession(entry,{rawAddress:raw.snapshot.changeAddress,record});checkClaimReview(entry,checked);if(action==='claim-review')return entry.summary;const signedTx=await assembleClaim(entry,raw.witness);assertClaimSession(entry,{rawAddress:raw.snapshot.changeAddress,record});return {...entry.summary,status:'signed-claim',signedTx};}
 const expires=Date.now()+120_000;
 const summary={schema:'originx.resonance.finance-preview.v1',network:'preprod',genesisMagic:1,status:'unsigned-claim',...checked,observedAt:tip,unsignedTx:built.tx,expires,outputLovelace:built.outputs.map(o=>o.value.lovelace.toString())};
 for(const [id,x] of claimSessions)if(x.expires<=Date.now())claimSessions.delete(id);if(claimSessions.size>=8)claimSessions.delete(claimSessions.keys().next().value);
 claimSessions.set(summary.txHash,{built,summary,record,rawAddress:raw.snapshot.changeAddress,expires});return summary;
}

async function observeClaim(raw){
 if(!raw||Object.keys(raw).sort().join(',')!=='action,claim')throw Error('Unexpected claim observation fields');
 const r=validateClaimRecord(raw.claim),terms=campaign(r.funding);
 checkedGenesis(await read('genesis'));if(key(r.recipient)!==terms.creatorKeyHash||prepareCampaignFunding(terms,1n).scriptAddress!==r.funding.scriptAddress)throw Error('Claim record credential or script mismatch');
 const res=await fetch(base+'tx_status',{method:'POST',headers:{'content-type':'application/json',accept:'application/json'},body:JSON.stringify({_tx_hashes:[r.txHash]}),signal:AbortSignal.timeout(20000),redirect:'error',cache:'no-store'});if(!res.ok)throw Error('Claim status HTTP '+res.status);
 const confirmations=confirmationCount(await res.json(),r.txHash),common={schema:'originx.resonance.finance-preview.v1',network:'preprod',genesisMagic:1,status:'claim-observation',txHash:r.txHash,confirmations};
 if(!confirmations)return {...common,observed:false};
 const provider=new KoiosProvider('preprod'),outputs=(await provider.fetchUTxOs(r.txHash)).map(toUtxo);
 if(outputs.length!==r.outputLovelace.length||outputs.some(o=>o.txHash!==r.txHash||o.address!==r.recipient||!plainInput(o)||r.outputLovelace[o.outputIndex]!==o.value.lovelace.toString())||new Set(outputs.map(o=>o.outputIndex)).size!==outputs.length)throw Error('Claim outputs do not match the saved draft');
 const live=await provider.fetchAddressUTxOs(r.funding.scriptAddress);if(live.some(u=>u.input.txHash===r.funding.txHash&&u.input.outputIndex===r.funding.outputIndex))return {...common,observed:false};
 return {...common,observed:true};
}
