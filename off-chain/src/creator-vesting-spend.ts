import { deserializeDatum } from "@meshsdk/core";
import { claimParts, cancelParts, requiredRemainder, vestingScriptAddress } from "@contracts-library/meshjs";
import { createCampaignDatum, type CreatorCampaignTerms } from "./creator-vesting.js";

export type CampaignUtxo = Parameters<typeof claimParts>[0]["vestingUtxo"];

type PlutusNode = { constructor?: number | bigint; fields?: PlutusNode[]; list?: PlutusNode[]; bytes?: string; int?: number | bigint | string };
function fields(node: PlutusNode | undefined, count: number): PlutusNode[] {
  if (!node || (node.constructor !== 0 && node.constructor !== 0n) || !Array.isArray(node.fields) || node.fields.length !== count) {
    throw new Error("Invalid campaign inline datum constructor");
  }
  return node.fields;
}
function bytes(node: PlutusNode | undefined): string {
  if (typeof node?.bytes !== "string" || !/^(?:[0-9a-fA-F]{2})*$/.test(node.bytes)) throw new Error("Invalid datum bytes");
  return node.bytes.toLowerCase();
}
function integer(node: PlutusNode | undefined): bigint {
  const n = node?.int;
  if (typeof n === "bigint") return n;
  if (typeof n === "number" && Number.isSafeInteger(n)) return BigInt(n);
  if (typeof n === "string" && /^-?\d+$/.test(n)) return BigInt(n);
  throw new Error("Invalid datum integer");
}
function timestamp(now: number) {
  if (!Number.isSafeInteger(now) || now < 0) throw new Error("Invalid chain timestamp");
}
function assertActor(actual: string, expected: string) {
  if (!/^[0-9a-fA-F]{56}$/.test(actual) || actual.toLowerCase() !== expected.toLowerCase()) throw new Error("Unexpected campaign actor");
}

/** Check the selected UTxO against the campaign's immutable terms. This is a
 * structural check, not proof that the UTxO is live or belongs to Preprod.
 * Supply a freshly fetched UTxO from the selected network and campaign ref. */
export function inspectCampaignUtxo(terms: CreatorCampaignTerms, utxo: CampaignUtxo) {
  const datum = createCampaignDatum(terms);
  if (!/^[0-9a-fA-F]{64}$/.test(utxo.input.txHash) || !Number.isSafeInteger(utxo.input.outputIndex) || utxo.input.outputIndex < 0) throw new Error("Invalid UTxO reference");
  if (utxo.output.address !== vestingScriptAddress(0)) throw new Error("Unexpected vesting script address");
  if (!utxo.output.plutusData) throw new Error("Campaign requires an inline datum");
  const [beneficiary, locker, bundle, start, end, recovery] = fields(deserializeDatum<PlutusNode>(utxo.output.plutusData), 6);
  if (!Array.isArray(bundle.list) || bundle.list.length !== 1) throw new Error("Expected an ADA-only vesting bundle");
  const [policy, name, total] = fields(bundle.list[0], 3);
  if (bytes(fields(beneficiary, 1)[0]) !== datum.beneficiary.hash || bytes(fields(locker, 1)[0]) !== datum.locker.hash ||
      bytes(policy) !== "" || bytes(name) !== "" || integer(total) !== terms.principalLovelace ||
      integer(start) !== BigInt(terms.startTime) || integer(end) !== BigInt(terms.endTime) || integer(recovery) !== BigInt(terms.recoveryTime)) {
    throw new Error("Campaign inline datum does not match expected terms");
  }
  const assets = utxo.output.amount;
  if (assets.length !== 1 || assets[0].unit !== "lovelace" || !/^\d+$/.test(assets[0].quantity)) throw new Error("Expected ADA-only UTxO value");
  const balanceLovelace = BigInt(assets[0].quantity);
  if (balanceLovelace <= 0n || balanceLovelace > terms.principalLovelace) throw new Error("Unexpected campaign balance");
  return { datum, balanceLovelace };
}

/** Claim the maximum currently releasable amount with the official builder.
 * validFrom must come from the chain clock. The supplied minimum must cover
 * the current protocol parameters and continuation datum. No signing/submission.
 * The actual beneficiary signature and correct payer/change are checked later. */
export function prepareCampaignClaim(terms: CreatorCampaignTerms, utxo: CampaignUtxo, actorKeyHash: string, validFrom: number, minUtxoLovelace: bigint) {
  timestamp(validFrom);
  assertActor(actorKeyHash, terms.creatorKeyHash);
  const { datum, balanceLovelace } = inspectCampaignUtxo(terms, utxo);
  if (typeof minUtxoLovelace !== "bigint" || minUtxoLovelace <= 0n) throw new Error("Invalid minimum UTxO");
  if (validFrom <= terms.startTime) throw new Error("No vested amount at this time");
  const remainder = requiredRemainder(datum, validFrom).reduce((sum, a) => sum + a.total, 0n);
  const continuationLovelace = remainder === 0n ? 0n : remainder > minUtxoLovelace ? remainder : minUtxoLovelace;
  if (balanceLovelace <= continuationLovelace) throw new Error("No positive claimable balance after continuation floor");
  return {
    parts: claimParts({ vestingUtxo: utxo, datum, validFrom, minUtxoLovelace }),
    grossClaimLovelace: balanceLovelace - continuationLovelace,
    continuationLovelace,
  };
}

/** Recovery competes for the remaining UTxO after the disclosed deadline.
 * The SDK includes locker authorization; the supplied actor is not a signature.
 * The actual locker wallet must be the payer/change owner before submission. */
export function prepareCampaignRecovery(terms: CreatorCampaignTerms, utxo: CampaignUtxo, actorKeyHash: string, validFrom: number) {
  timestamp(validFrom);
  assertActor(actorKeyHash, terms.sponsorKeyHash);
  if (validFrom < terms.recoveryTime) throw new Error("Recovery deadline not reached");
  const { datum, balanceLovelace } = inspectCampaignUtxo(terms, utxo);
  return { parts: cancelParts({ vestingUtxo: utxo, datum, validFrom }), grossRecoveryLovelace: balanceLovelace };
}
