import { MAX_CERT, PROOF_SCHEMA, verifyCertificate, type Certificate } from './resonance-proof.ts';
import { ID_SCHEMA, verifyIdentity, type SignedCertificate } from './creator-identity.ts';
import { anchorCommitment, observe, txHash } from './cardano-anchor-model.ts';

export async function readProof(file: Blob): Promise<unknown> {
  if (file.size > MAX_CERT + 65536) throw Error('Proof file too large');
  return JSON.parse(await file.text());
}
export async function inspectProof(raw: unknown, audio?: Blob) {
  if (!raw || typeof raw !== 'object') throw Error('Invalid proof');
  const schema = (raw as {schema?: unknown}).schema;
  if (schema === ID_SCHEMA) {
    const envelope = raw as SignedCertificate;
    const result = await verifyIdentity(envelope, audio);
    return { kind: 'signed' as const, certificate: envelope.certificate, address: result.address, audioVerified: result.audioVerified, commitment: await anchorCommitment(envelope) };
  }
  if (schema === PROOF_SCHEMA) {
    const result = await verifyCertificate(raw, audio);
    return { kind: 'unsigned' as const, certificate: raw as Certificate, address: null, audioVerified: result.audioVerified, commitment: null };
  }
  throw Error('Unsupported proof schema');
}
export type ProofInspection = Awaited<ReturnType<typeof inspectProof>>;
export async function inspectChain(proof: ProofInspection, hash: string, query: typeof observe = observe) {
  if (!proof.commitment) throw Error('A signed certificate is required for blockchain verification');
  const id = txHash(hash.trim().toLowerCase());
  const result = await query(id, proof.commitment);
  if (result === null) return { state: 'not-observed' as const, hash: id, confirmations: null };
  if (result.hash !== id || !Number.isSafeInteger(result.confirmations) || result.confirmations < 0) throw Error('Invalid observation');
  return { state: result.confirmations > 0 ? 'observed' as const : 'awaiting' as const, hash: id, confirmations: result.confirmations };
}
export type ChainInspection = Awaited<ReturnType<typeof inspectChain>>;
export function verificationReport(proof: ProofInspection, chain: ChainInspection | null, now = new Date().toISOString()) {
  return { schema:'originx.resonance.verification-report.v1', checkedAt:now, certificateSha256:proof.certificate.certificateSha256, audioSha256:proof.certificate.audio.sha256, projectSha256:proof.certificate.projectSha256, creatorDeclared:proof.certificate.creator, licenseDeclared:proof.certificate.license, certificateIntegrity:'verified', signature:proof.kind==='signed'?'verified':'absent', paymentAddress:proof.address, audio:proof.audioVerified?'verified':'not-checked', blockchain:chain?{network:'preprod',source:'Koios indexer',...chain}:null, limitation:'Local report; not a signed attestation, legal authorship proof or independent consensus proof.' };
}
