import {useLocalKoios,localKoiosRead} from './koios-local';
import {KoiosProvider,TxBuilder,metadata,output,guard,validity,deserializeAddress} from '@meshsdk/core';
import {anchorCommitment,ANCHOR_LABEL,checkDraft,checkGenesis,checkWallet,koios,txHash} from './cardano-anchor-model';
import type {SignedCertificate} from './creator-identity';
type RawWallet={getNetworkId():Promise<number>;getChangeAddress():Promise<string>;getUtxos():Promise<string[]|null>;signTx(tx:string,partialSign?:boolean):Promise<string>;submitTx?(tx:string):Promise<string>};
export async function prepareAnchor(api:RawWallet,raw:SignedCertificate){
 const expected=await anchorCommitment(raw);
 const address=raw.address.toLowerCase();
 const validate=async()=>{checkWallet(await api.getNetworkId(),await api.getChangeAddress(),address);checkGenesis(await koios('genesis'));};
 await validate();
 if(typeof api.getUtxos!=='function'||typeof api.signTx!=='function')throw Error('Wallet does not support CIP-30 transactions');
 const local=useLocalKoios();
 let approvedHash:string|undefined;
 const upstream=new KoiosProvider('preprod');
 // Only queries go to Ubuntu; submission remains inside the wallet API.
 const readMethods=new Set(['fetchProtocolParameters','fetchAddressUTxOs','fetchUTxOs','fetchTxInfo','fetchCostModels']);
 const provider=local?new Proxy(upstream,{get(target,key,receiver){
  if(typeof key==='string'&&readMethods.has(key))return (...args:unknown[])=>localKoiosRead(key,args);
  if(key==='submitTx')return async(tx:string)=>{if(!approvedHash||!api.submitTx)throw Error('Explicit wallet submission unavailable');const actual=txHash(await api.submitTx(tx));if(actual!==approvedHash)throw Error('Wallet returned a different transaction hash');return actual;};
  const value=Reflect.get(target,key,receiver);
  if(typeof value==='function'&&key!=='constructor')return ()=>{throw Error('Unsupported local Mesh provider method: '+String(key));};
  return value;
 }}):upstream;
 const builder=new TxBuilder({network:'preprod',provider});
 const payer=api as unknown as Parameters<typeof builder.readPayer>[0];
 const {changeAddress}=await builder.readPayer(payer);
 const keyHash=address.slice(2,58);
 if(!changeAddress.startsWith('addr_test1')||deserializeAddress(changeAddress).pubKeyHash!==keyHash)throw Error('Payer mismatch');
 const built=await builder.build([metadata({metadataLabel:BigInt(ANCHOR_LABEL),value:expected}),output({address:changeAddress,value:{lovelace:2_000_000n}}),guard.pubKey({keyHash}),validity({until:Date.now()+10*60_000})],{payer});
 // Fail closed if SDK shape differs; verify that ALL inputs are unspent on the actual Preprod provider.
 checkDraft(built,changeAddress);
 const inputs=built.inputs;
 if(!inputs.length||inputs.length>50)throw Error('Unexpected number of inputs');
 async function verifyInputs(){
  for(const a of new Set(inputs.map(i=>i.address))){
   if(!a.startsWith('addr_test1'))throw Error('Non-testnet input');
   const known=await provider.fetchAddressUTxOs(a);
   for(const i of inputs.filter(u=>u.address===a))if(!known.some(u=>u.input.txHash===i.txHash&&u.input.outputIndex===i.outputIndex))throw Error('Input not unspent on Preprod; check wallet network');
  }
 }
 await verifyInputs();await validate();
 let attempted=false;
 return {hash:txHash(built.txHash),fee:built.fee.toString(),address:changeAddress,expected,
  async signAndSubmit(markAttempt:()=>void){
   if(attempted)throw Error('Already attempted; verify the same hash');
   await validate();await verifyInputs();checkDraft(built,changeAddress);
   await built.sign({partial:false});await validate();
   // Persist intent BEFORE the provider call. Never rebuild after uncertain submit.
   if(local&&typeof api.submitTx!=='function')throw Error('Wallet does not support CIP-30 submission');
   markAttempt();attempted=true;approvedHash=txHash(built.txHash);
   try{await built.submit();}finally{approvedHash=undefined;}
   return txHash(built.txHash);
  }};
}
