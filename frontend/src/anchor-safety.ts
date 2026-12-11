import {canonical} from './resonance-proof.ts';
import {attemptKey,type Commitment} from './cardano-anchor-model.ts';

export function assertSameCommitment(expected:Commitment,current:Commitment){
 if(canonical(expected)!==canonical(current))throw Error('Certificate changed; cancel the draft and prepare again');
}
export interface AnchorLocks {
 request<T>(name:string, callback:()=>Promise<T>):Promise<T>;
}
// Web Locks serialize submission for a signed envelope across tabs of this origin.
// Fail closed if the browser cannot coordinate. The persistent attempt record is
// still required; neither mechanism prevents submissions from other origins/devices.
export async function withAnchorLock<T>(locks:AnchorLocks|undefined,envelope:string,work:()=>Promise<T>):Promise<T>{
 if(!locks)throw Error('Browser Web Locks unavailable; submission disabled. Verification remains available.');
 return locks.request(attemptKey(envelope),work);
}
