import {test} from 'node:test';
import assert from 'node:assert/strict';
import {nextFinanceStep,financePhase,recordedPrincipal} from '../src/finance-guidance.ts';
const base={connected:false,draft:false,fundingRecorded:false,fundingVerified:false,claimRecorded:false,claimVerified:false};
for(const [label,changes,step,phase] of [
 ['initial',{},1,'connect'],['connected',{connected:true},2,'setup'],['unsigned',{connected:true,draft:true},3,'setup'],['funded attempt',{fundingRecorded:true},4,'funding-pending'],['funding checked without wallet',{fundingRecorded:true,fundingVerified:true},1,'funding-verified'],['funding checked with wallet',{connected:true,fundingRecorded:true,fundingVerified:true},5,'funding-verified'],['claim attempt',{fundingRecorded:true,claimRecorded:true},6,'claim-pending'],['settled',{fundingRecorded:true,claimRecorded:true,claimVerified:true},6,'settled'],['no record cannot be settled',{claimVerified:true},1,'connect'],['pending claim wins over draft',{connected:true,draft:true,claimRecorded:true},6,'claim-pending']
])test(label,()=>{const state={...base,...changes};assert.equal(nextFinanceStep(state),step);assert.equal(financePhase(state),phase);});
test('recorded capital is formatted exactly',()=>assert.equal(recordedPrincipal('10000000'),'10.000000 tADA'));
test('malformed stored capital does not crash summary',()=>{for(const x of [null,undefined,10,'bad','0','-1','100000001','9999999999999999999999'])assert.equal(recordedPrincipal(x),'—');});
