// Pure checks for the funding-draft boundary. All values are integer lovelace.
const hash64 = /^[0-9a-f]{64}$/i;
const hex = /^(?:[0-9a-f]{2})+$/i;
const paymentAddress = /^addr_test1[02-9ac-hj-np-z]{20,180}$/;
export const MAX_FUND = 100_000_000n;
export const MAX_FEE = 1_000_000n;
const bad = (message) => { throw new Error(message); };
function exactKeys(obj, keys) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj) || Object.keys(obj).length !== keys.length || keys.some(k => !Object.hasOwn(obj,k))) bad('Unexpected request fields');
}
export function adaToLovelace(value) {
  if (typeof value !== 'string' || !/^(?:0|[1-9]\d{0,2})(?:\.\d{1,6})?$/.test(value)) bad('Enter ADA as a decimal with at most six decimal places');
  const [whole, fraction=''] = value.split('.');
  const amount = BigInt(whole) * 1_000_000n + BigInt(fraction.padEnd(6,'0'));
  if (amount <= 0n || amount > MAX_FUND) bad('Test funding must be greater than 0 and no more than 100 tADA');
  return amount;
}
export function validRequest(raw) {
  const preparing = raw?.action === 'prepare';
  if (!preparing && raw?.action !== 'inspect') bad('Only read-only wallet inspection and unsigned preparation are allowed');
  exactKeys(raw, preparing ? ['action','snapshot','beneficiary','principalAda','durationMinutes','recoveryMinutes'] : ['action','snapshot']);
  const w = raw.snapshot;
  exactKeys(w,['network','changeAddress','utxos']);
  if (w.network !== 0) bad('Select Preprod in your wallet');
  if (typeof w.changeAddress !== 'string' || w.changeAddress.length > 300 || !hex.test(w.changeAddress) || (parseInt(w.changeAddress.slice(0,2),16)&15)!==0) bad('Invalid testnet CIP-30 change address');
  if (!Array.isArray(w.utxos) || !w.utxos.length || w.utxos.length > 50 || w.utxos.some(x => typeof x !== 'string' || x.length > 16384 || !hex.test(x)) || new Set(w.utxos.map(x=>x.toLowerCase())).size !== w.utxos.length) bad('Unsupported wallet UTxO snapshot (1–50 distinct CBOR UTxOs required)');
  const snapshot={network:0,changeAddress:w.changeAddress.toLowerCase(),utxos:w.utxos.map(x=>x.toLowerCase())};
  if (!preparing) return {action:'inspect',snapshot};
  if (raw.beneficiary!=='self' && (typeof raw.beneficiary!=='string'||!paymentAddress.test(raw.beneficiary))) bad('Use a testnet payment address for the beneficiary');
  for(const [value,min,max] of [[raw.durationMinutes,5,10080],[raw.recoveryMinutes,5,43200]]) if (!Number.isSafeInteger(value)||value<min||value>max) bad('Invalid campaign timing');
  return {action:'prepare',snapshot,beneficiary:raw.beneficiary,principalLovelace:adaToLovelace(raw.principalAda),durationMinutes:raw.durationMinutes,recoveryMinutes:raw.recoveryMinutes};
}
export function checkedGenesis(raw) {
  if (!Array.isArray(raw)||raw.length!==1||![1,'1'].includes(raw[0]?.networkmagic)) bad('Provider is not verified as Preprod (genesis magic 1)');
  return 1;
}
export function checkedTip(raw, now=Date.now()) {
  if (!Array.isArray(raw)||raw.length!==1) bad('Invalid Preprod tip');
  const seconds=raw[0]?.block_time;
  const ms=(typeof seconds==='string'&&/^\d+$/.test(seconds)?Number(seconds):seconds)*1000;
  if (!Number.isSafeInteger(ms)||ms<=0||ms>now+60_000||now-ms>900_000) bad('Preprod tip is stale or device clock is incorrect');
  return ms;
}
export function outRef(u) {
  if (!u||typeof u.txHash!=='string'||!hash64.test(u.txHash)||!Number.isSafeInteger(u.outputIndex)||u.outputIndex<0) bad('Invalid UTxO reference');
  return `${u.txHash.toLowerCase()}#${u.outputIndex}`;
}
export function adaOnly(u) {
  return !!u?.value && Object.keys(u.value).length===1 && typeof u.value.lovelace==='bigint' && u.value.lovelace>0n;
}
export function plainInput(u) {return adaOnly(u)&&u.datum==null&&u.script==null;}
export function matchWalletInputs(wallet, indexed) {
  if (!wallet.length) bad('No eligible ADA-only UTxOs at the selected payment key');
  const index=new Map();
  for(const u of indexed){const key=outRef(u);if(index.has(key))bad('Duplicate indexed UTxO');index.set(key,u);}
  const keys=new Set();
  return wallet.map(u=>{
    const key=outRef(u);if(keys.has(key))bad('Duplicate wallet UTxO');keys.add(key);
    const v=index.get(key);
    if(!plainInput(u)||!plainInput(v)||u.address!==v.address||u.value.lovelace!==v.value.lovelace)bad('Wallet UTxO not verified on Preprod; refresh wallet and network');
    return v;
  });
}
export function checkFundingDraft(built, {principal,minimum,scriptAddress,changeAddress,verified}) {
  if(!paymentAddress.test(scriptAddress)||!paymentAddress.test(changeAddress)||scriptAddress===changeAddress)bad('Invalid funding destinations');
  if(typeof principal!=='bigint'||principal<=0n||principal>MAX_FUND||typeof minimum!=='bigint'||minimum<=0n||minimum>principal)bad('Invalid principal or minimum UTxO');
  if(!built||typeof built.txHash!=='string'||!hash64.test(built.txHash)||typeof built.tx!=='string'||!hex.test(built.tx))bad('Invalid unsigned transaction');
  if(typeof built.fee!=='bigint'||built.fee<=0n||built.fee>MAX_FEE)bad('Fee exceeds the 1 tADA review limit');
  if(!Array.isArray(built.inputs)||!built.inputs.length||!Array.isArray(built.outputs)||!built.outputs.length)bad('Missing transaction inputs or outputs');
  if((built.collateral?.inputs?.length??0)>0||(built.referenceInputs?.length??0)>0||(built.redeemers?.length??0)>0)bad('Unexpected script spend, collateral or reference inputs in funding');
  const inputs=matchWalletInputs(built.inputs,verified);
  let contractIndex=-1, change=0n, sum=0n;
  for(let i=0;i<built.outputs.length;i++){
    const o=built.outputs[i];if(!adaOnly(o))bad('Unexpected non-ADA output');
    const n=o.value.lovelace;sum+=n;
    if(o.address===scriptAddress){if(contractIndex!==-1||n!==principal)bad('Funding contract output must be unique and exact');contractIndex=i;}
    else if(o.address===changeAddress)change+=n;
    else bad('Unexpected third-party output');
  }
  if(contractIndex<0)bad('Missing vesting contract output');
  if(inputs.reduce((n,u)=>n+u.value.lovelace,0n)!==sum+built.fee)bad('Lovelace conservation failed');
  return {txHash:built.txHash.toLowerCase(),feeLovelace:built.fee.toString(),changeLovelace:change.toString(),outputIndex:contractIndex,inputCount:inputs.length};
}
