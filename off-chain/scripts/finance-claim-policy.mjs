import {adaOnly,plainInput,outRef,matchWalletInputs} from './finance-draft-policy.mjs';
export const CLAIM_HASH='63f863aec94dc5b4edb6041513f03b5ff4b1f3a10ddac954a419c1fdbb527f45';
export const MAX_COLLATERAL=5_000_000n;
const fail=m=>{throw Error(m)};
export function chooseCollateral(offered,verified){
 if(!Array.isArray(offered)||!offered.length)fail('Eternl did not provide CIP-30 collateral; configure a small testnet collateral output');
 const checked=matchWalletInputs(offered,verified,'claim/collateral');
 const eligible=checked.filter(u=>plainInput(u)&&u.value.lovelace<=MAX_COLLATERAL).sort((a,b)=>a.value.lovelace>b.value.lovelace?-1:a.value.lovelace<b.value.lovelace?1:0);
 if(!eligible.length)fail('No verified CIP-30 collateral <= 5 tADA; large wallet output will not be used');
 return eligible[0];
}
export function checkClaimDraft(built,{contract,collateral,spendable,address}){
 if(typeof built?.txHash!=='string'||!/^[a-f0-9]{64}$/.test(built.txHash)||typeof built.tx!=='string'||!/^(?:[a-f0-9]{2})+$/i.test(built.tx))fail('Invalid draft');
 if(typeof built.fee!=='bigint'||built.fee<=0n||built.fee>1_000_000n)fail('Claim fee outside 1 tADA limit');
 if(!Array.isArray(built.inputs)||!Array.isArray(built.outputs)||!built.outputs.length)fail('Missing claim inputs or outputs');
 if((built.referenceInputs?.length??0)!==0||!Array.isArray(built.redeemers)||built.redeemers.length!==1)fail('Unexpected script/reference inputs');
 const c=outRef(contract),k=outRef(collateral),seen=new Set();let normal=0n,scriptCount=0;
 for(const u of built.inputs){const ref=outRef(u);if(seen.has(ref)||ref===k)fail('Duplicate or collateral regular input');seen.add(ref);if(ref===c){if(u.address!==contract.address||!adaOnly(u)||u.value.lovelace!==contract.value.lovelace)fail('Campaign input mismatch');scriptCount++;}else normal+=matchWalletInputs([u],spendable,'claim/input')[0].value.lovelace;}
 if(scriptCount!==1)fail('Expected exact campaign input');
 let returned=0n;for(const o of built.outputs){if(o.address!==address||!plainInput(o))fail('Unexpected claim destination or asset');returned+=o.value.lovelace;}
 if(returned+built.fee!==normal+contract.value.lovelace)fail('Claim value conservation failed');
 const col=built.collateral;
 if(!col||!Array.isArray(col.inputs)||col.inputs.length!==1||outRef(col.inputs[0])!==k)fail('Unexpected collateral selection');
 matchWalletInputs(col.inputs,[collateral],'claim/collateral-review');
 if(typeof col.total!=='bigint'||col.total<=0n||col.total>collateral.value.lovelace||collateral.value.lovelace>MAX_COLLATERAL)fail('Unexpected collateral at risk');
 let collateralReturn=0n;if(col.return){if(col.return.address!==address||!plainInput(col.return))fail('Unexpected collateral return');collateralReturn=col.return.value.lovelace;}
 if(col.total+collateralReturn!==collateral.value.lovelace)fail('Collateral conservation failed');
 return {txHash:built.txHash,feeLovelace:built.fee.toString(),grossLovelace:contract.value.lovelace.toString(),netLovelace:(contract.value.lovelace-built.fee).toString(),collateralLovelace:collateral.value.lovelace.toString(),collateralAtRiskLovelace:col.total.toString(),collateralReturnLovelace:collateralReturn.toString(),collateralRef:k,recipient:address,inputCount:built.inputs.length};
}
