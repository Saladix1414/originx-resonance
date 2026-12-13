// Presentation only. Records are not proof of settlement.
export type FinanceStep = 1|2|3|4|5|6;
export type FinanceProgress = {connected:boolean;draft:boolean;fundingRecorded:boolean;fundingVerified:boolean;claimRecorded:boolean;claimVerified:boolean};
export function nextFinanceStep(s:FinanceProgress):FinanceStep {
 if(s.claimRecorded)return 6;
 if(s.fundingRecorded){if(!s.fundingVerified)return 4;return s.connected?5:1;}
 if(!s.connected)return 1;
 return s.draft?3:2;
}
export function recordedPrincipal(value:unknown):string {
 if(typeof value!=='string'||!/^\d{1,9}$/.test(value))return '—';
 const amount=BigInt(value);if(amount<=0n||amount>100_000_000n)return '—';
 return `${amount/1_000_000n}.${(amount%1_000_000n).toString().padStart(6,'0')} tADA`;
}
export function financePhase(s:FinanceProgress){
 if(s.claimRecorded)return s.claimVerified?'settled':'claim-pending';
 if(s.fundingRecorded)return s.fundingVerified?'funding-verified':'funding-pending';
 return s.connected?'setup':'connect';
}
