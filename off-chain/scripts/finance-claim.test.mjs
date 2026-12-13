import {test} from 'node:test';import assert from 'node:assert/strict';
import {chooseCollateral,checkClaimDraft} from './finance-claim-policy.mjs';
const addr='addr_test1wallet',script='addr_test1script';
const u=(h,n,address=addr)=>({txHash:h.repeat(64),outputIndex:0,address,value:{lovelace:n}});
const campaign=u('a',10_000_000n,script),small=u('b',2_000_000n),large=u('c',9_000_000_000n);
const ctx={contract:campaign,collateral:small,spendable:[large],address:addr};
function fixture(){return {txHash:'d'.repeat(64),tx:'abcd',fee:500_000n,inputs:[campaign],outputs:[{address:addr,value:{lovelace:9_500_000n}}],redeemers:[{}],referenceInputs:[],collateral:{inputs:[small],total:1_000_000n,return:{address:addr,value:{lovelace:1_000_000n}}}};}
test('only selects small verified offered collateral',()=>assert.equal(chooseCollateral([large,small],[small,large]),small));
test('rejects missing, oversized and substituted collateral',()=>{for(const [a,b] of [[[],[small]],[[large],[large]],[[{...small,value:{lovelace:1n}}],[small]]])assert.throws(()=>chooseCollateral(a,b));});
test('checks full claim, fee and collateral return',()=>assert.equal(checkClaimDraft(fixture(),ctx).netLovelace,'9500000'));
test('checks full collateral at risk when no return',()=>{const b=fixture();b.collateral={inputs:[small],total:2_000_000n};assert.equal(checkClaimDraft(b,ctx).collateralAtRiskLovelace,'2000000')});
test('rejects collateral also used as regular input',()=>{const b=fixture();b.inputs.push(small);assert.throws(()=>checkClaimDraft(b,ctx),/collateral regular/)});
test('rejects change to another address and token outputs',()=>{for(const o of [{address:'evil',value:{lovelace:9_500_000n}},{address:addr,value:{lovelace:9_500_000n,token:1n}}]){const b=fixture();b.outputs=[o];assert.throws(()=>checkClaimDraft(b,ctx));}});
test('rejects a wrong script output and duplicate input',()=>{for(const ins of [[large],[campaign,campaign],[{...campaign,value:{lovelace:1n}}]]){const b=fixture();b.inputs=ins;assert.throws(()=>checkClaimDraft(b,ctx));}});
test('rejects excessive fee or broken value conservation',()=>{for(const fee of [1_000_001n,400_000n,0n]){const b=fixture();b.fee=fee;assert.throws(()=>checkClaimDraft(b,ctx));}});
test('rejects collateral return theft and overlarge collateral',()=>{const b=fixture();b.collateral.return.address='evil';assert.throws(()=>checkClaimDraft(b,ctx));const c=fixture();c.collateral.inputs=[large];assert.throws(()=>checkClaimDraft(c,ctx));});
test('rejects missing script redeemer or reference inputs',()=>{for(const patch of [{redeemers:[]},{referenceInputs:[campaign]}])assert.throws(()=>checkClaimDraft({...fixture(),...patch},ctx));});

// Eternl requires a dedicated ADA-only collateral UTxO of at least 5 tADA.
const eternlFive=u('e',5_000_000n),tooMuch=u('f',5_000_001n);
test('accepts exact 5 tADA verified collateral from Eternl',()=>assert.equal(chooseCollateral([eternlFive],[eternlFive]),eternlFive));
test('rejects 5 tADA plus one lovelace and keeps large output excluded',()=>{assert.throws(()=>chooseCollateral([tooMuch,large],[tooMuch,large]),/No verified/);assert.equal(chooseCollateral([large,tooMuch,eternlFive],[large,tooMuch,eternlFive]),eternlFive);});
test('checks explicit 5 tADA collateral with return to beneficiary',()=>{const b=fixture();b.collateral={inputs:[eternlFive],total:1_000_000n,return:{address:addr,value:{lovelace:4_000_000n}}};const r=checkClaimDraft(b,{...ctx,collateral:eternlFive});assert.equal(r.collateralAtRiskLovelace,'1000000');assert.equal(r.collateralReturnLovelace,'4000000');});
test('rejects oversized collateral even if draft matches selected input',()=>{const b=fixture();b.collateral={inputs:[tooMuch],total:1_000_000n,return:{address:addr,value:{lovelace:4_000_001n}}};assert.throws(()=>checkClaimDraft(b,{...ctx,collateral:tooMuch}),/collateral at risk/);});
test('reports all 5 tADA at risk if no collateral return is present',()=>{const b=fixture();b.collateral={inputs:[eternlFive],total:5_000_000n};assert.equal(checkClaimDraft(b,{...ctx,collateral:eternlFive}).collateralAtRiskLovelace,'5000000');});

import {claimAction,assertClaimSession,checkClaimReview,assembleClaim,confirmationCount,validateClaimRecord} from './finance-claim-session.mjs';
import {CLAIM_HASH} from './finance-claim-policy.mjs';
const rec={txHash:CLAIM_HASH,outputIndex:0,scriptAddress:script,terms:{creatorKeyHash:'ab'.repeat(28),sponsorKeyHash:'ab'.repeat(28),principalLovelace:'10000000',startTime:1,endTime:2,recoveryTime:3}};
const request={action:'claim-review',record:rec,snapshot:{},collateral:[],txHash:'12'.repeat(32)};
test('claim review restricted to exact campaign and fields',()=>{assert.equal(claimAction(request),'claim-review');for(const r of [{...request,unexpected:1},{...request,record:{...rec,outputIndex:1}},{...request,txHash:'invalid'},{...request,action:'claim-submit'}])assert.throws(()=>claimAction(r));});
test('claim assembly rejects malformed witness',()=>{assert.equal(claimAction({...request,action:'claim-assemble',witness:'abcd'}),'claim-assemble');assert.throws(()=>claimAction({...request,action:'claim-assemble',witness:'no'}));});
const session=()=>({rawAddress:'aa',record:rec,expires:100,summary:{txHash:request.txHash,unsignedTx:'abcd',feeLovelace:'123'},built:{tx:'abcd',txHash:request.txHash,missing:[],signedTx:'abcd12',async addWitnesses(){}}});
test('claim session checks expiry and wallet and campaign',()=>{const e=session(),ctx={rawAddress:'aa',record:rec,now:99};assert.doesNotThrow(()=>assertClaimSession(e,ctx));for(const c of [{...ctx,now:100},{...ctx,rawAddress:'bb'},{...ctx,record:{...rec,outputIndex:1}}])assert.throws(()=>assertClaimSession(e,c));});
test('claim review rejects changed fee and body',()=>{const e=session();checkClaimReview(e,{feeLovelace:'123'});assert.throws(()=>checkClaimReview(e,{feeLovelace:'124'}));e.built.tx='ffff';assert.throws(()=>checkClaimReview(e,{feeLovelace:'123'}));});
test('claim assembly requires complete witnesses and immutable body',async()=>{const e=session();assert.equal(await assembleClaim(e,'aa'),'abcd12');e.built.missing=['key'];await assert.rejects(assembleClaim(e,'aa'));e.built.missing=[];e.built.tx='bb';await assert.rejects(assembleClaim(e,'aa'));});
test('confirmation parser treats absent/null as pending and rejects wrong hash or malformed count',()=>{const h=request.txHash;assert.equal(confirmationCount([],h),0);assert.equal(confirmationCount([{tx_hash:h,num_confirmations:null}],h),0);assert.equal(confirmationCount([{tx_hash:h,num_confirmations:'3'}],h),3);for(const x of [{tx_hash:'bad',num_confirmations:3},{tx_hash:h,num_confirmations:-1},{tx_hash:h,num_confirmations:'NaN'}])assert.throws(()=>confirmationCount([x],h));});
test('saved claim checks campaign, fee and output value',()=>{const r={txHash:request.txHash,funding:rec,recipient:addr,outputLovelace:['9500000'],feeLovelace:'500000'};assert.equal(validateClaimRecord(r),r);for(const x of [{...r,feeLovelace:'1000001'},{...r,outputLovelace:['1']},{...r,txHash:CLAIM_HASH}])assert.throws(()=>validateClaimRecord(x));});
