// Strict local funding session boundary. No submission or secret key handling.
const hash=/^[a-f0-9]{64}$/;
const cbor=/^(?:[a-f0-9]{2})+$/i;
function exact(o,keys){if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.hasOwn(o,k)))throw Error('Unexpected funding request fields');}
export function fundingAction(raw){
 const action=raw?.action;
 if(action==='review'||action==='assemble'){
  exact(raw,action==='review'?['action','snapshot','txHash']:['action','snapshot','txHash','witness']);
  if(typeof raw.txHash!=='string'||!hash.test(raw.txHash))throw Error('Invalid reviewed transaction hash');
  if(action==='assemble'&&(typeof raw.witness!=='string'||raw.witness.length>16384||!cbor.test(raw.witness)))throw Error('Invalid wallet witness CBOR');
  return action;
 }
 if(action==='observe'){
  exact(raw,['action','record']);validateRecord(raw.record);return action;
 }
 return action;
}
export function validateRecord(r){
 exact(r,['txHash','outputIndex','terms','scriptAddress']);
 if(typeof r.txHash!=='string'||!hash.test(r.txHash)||!Number.isSafeInteger(r.outputIndex)||r.outputIndex<0||r.outputIndex>20||typeof r.scriptAddress!=='string'||!r.scriptAddress.startsWith('addr_test1'))throw Error('Invalid funding reference');
 const t=r.terms;exact(t,['creatorKeyHash','sponsorKeyHash','principalLovelace','startTime','endTime','recoveryTime']);
 if(!/^[a-f0-9]{56}$/.test(t.creatorKeyHash)||t.creatorKeyHash!==t.sponsorKeyHash||typeof t.principalLovelace!=='string'||!/^\d{1,8}$/.test(t.principalLovelace)||BigInt(t.principalLovelace)<=0n||BigInt(t.principalLovelace)>10_000_000n||![t.startTime,t.endTime,t.recoveryTime].every(x=>Number.isSafeInteger(x)&&x>0)||!(t.startTime<t.endTime&&t.endTime<t.recoveryTime))throw Error('Invalid self-funded Preprod test terms');
 return {...t,principalLovelace:BigInt(t.principalLovelace)};
}
export function assertFundingSession(entry,{rawAddress,changeAddress,sponsorKeyHash,tip,now=Date.now()}){
 if(!entry||now>=entry.expires||tip>=entry.summary.terms.startTime||now>=entry.summary.terms.startTime)throw Error('Draft expired; prepare a new draft before signing');
 if(entry.rawAddress!==rawAddress||entry.summary.changeAddress!==changeAddress||entry.summary.sponsorKeyHash!==sponsorKeyHash)throw Error('Wallet changed since funding draft');
 const t=entry.summary.terms;
 if(t.creatorKeyHash!==t.sponsorKeyHash||BigInt(t.principalLovelace)>10_000_000n)throw Error('Live test limited to self-funded campaigns up to 10 tADA');
}
export async function assembleFunding(entry,witness){
 await entry.built.addWitnesses(witness);
 if(!Array.isArray(entry.built.missing)||entry.built.missing.length!==0)throw Error('Missing required funding signature');
 const tx=entry.built.signedTx;
 if(typeof tx!=='string'||!cbor.test(tx)||entry.built.txHash!==entry.summary.txHash)throw Error('Signed transaction does not match reviewed draft');
 return tx;
}
