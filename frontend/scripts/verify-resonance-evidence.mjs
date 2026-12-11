// Read-only verification of real user-exported evidence. Never signs or submits.
import {open} from 'node:fs/promises';
import {MAX_AUDIO,MAX_CERT} from '../src/resonance-proof.ts';
import {readProof,inspectProof,inspectChain,verificationReport} from '../src/proof-explorer.ts';
async function bounded(path,max){
 const f=await open(path,'r');try{
  const s=await f.stat();if(!s.isFile()||s.size>max)throw Error('Invalid file or size: '+path);
  const buf=Buffer.alloc(s.size+1);let n=0;
  while(n<buf.length){const r=await f.read(buf,n,buf.length-n,n);if(!r.bytesRead)break;n+=r.bytesRead;}
  if(n!==s.size)throw Error('File size changed: '+path);
  return new Blob([buf.subarray(0,n)]);
 }finally{await f.close()}
}
async function main(){
 const args=process.argv.slice(2);
 if(args.length===1&&args[0]==='--help'){console.log('Usage: node --experimental-strip-types frontend/scripts/verify-resonance-evidence.mjs SIGNED.json EXACT.wav [--tx HASH]');return}
 if(!(args.length===2||args.length===4&&args[2]==='--tx'&&/^[0-9a-fA-F]{64}$/.test(args[3])))throw Error('Expected SIGNED.json EXACT.wav [--tx HASH]; use --help');
 const raw=await readProof(await bounded(args[0],MAX_CERT+65536));
 const proof=await inspectProof(raw,await bounded(args[1],MAX_AUDIO));
 if(proof.kind!=='signed'||!proof.audioVerified)throw Error('Signed certificate and exact WAV required');
 const chain=args.length===4?await inspectChain(proof,args[3]):null;
 console.log(JSON.stringify(verificationReport(proof,chain),null,2));
 if(chain&&chain.state!=='observed')process.exitCode=2;
}
main().catch(e=>{console.error('Verification failed:',e instanceof Error?e.message:String(e));process.exitCode=1});
