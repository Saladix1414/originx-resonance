import {
  assertValidBundle,
  lockParts,
  vestedQuantity,
  vestingScriptAddress,
  vestingDatumToData,
} from "@contracts-library/meshjs";

export type CampaignDatum = Parameters<typeof lockParts>[0]["datum"];

/** Key credentials only in the MVP. All monetary values are integer lovelace;
 * all times are nonnegative POSIX milliseconds. No wallet keys are accepted. */
export interface CreatorCampaignTerms {
  creatorKeyHash: string;
  sponsorKeyHash: string;
  principalLovelace: bigint;
  startTime: number;
  endTime: number;
  recoveryTime: number;
}

function keyHash(value: string): string {
  if (!/^[0-9a-fA-F]{56}$/.test(value)) throw new Error("Invalid payment key hash");
  return value.toLowerCase();
}

export function createCampaignDatum(terms: CreatorCampaignTerms): CampaignDatum {
  if (typeof terms.principalLovelace !== "bigint" || terms.principalLovelace <= 0n) {
    throw new Error("Principal must be positive integer lovelace");
  }
  const { startTime, endTime, recoveryTime } = terms;
  if (![startTime, endTime, recoveryTime].every(t => Number.isSafeInteger(t) && t >= 0) ||
      !(startTime < endTime && endTime < recoveryTime)) {
    throw new Error("Invalid campaign schedule");
  }
  const datum: CampaignDatum = {
    beneficiary: { kind: "key", hash: keyHash(terms.creatorKeyHash) },
    locker: { kind: "key", hash: keyHash(terms.sponsorKeyHash) },
    vesting: [{ policyId: "", assetName: "", total: terms.principalLovelace }],
    startTime, endTime, recoveryTime,
  };
  assertValidBundle(datum.vesting);
  return datum;
}

/** Cumulative vested principal, NOT an authorization or remaining claimable
 * balance. Prior claims, minimum UTxO, fees and chain time are not included. */
export function estimateCampaignVesting(terms: CreatorCampaignTerms, now: number) {
  const datum = createCampaignDatum(terms);
  if (!Number.isSafeInteger(now) || now < 0) throw new Error("Invalid estimate time");
  const vested = vestedQuantity(terms.principalLovelace, datum.startTime, datum.endTime, now);
  return { vestedLovelace: vested, unvestedLovelace: terms.principalLovelace - vested };
}

/** Build official lock output parts only. No signing or submission. The caller
 * must use a Preprod provider/wallet (test addresses alone do not identify it),
 * calculate the required minimum UTxO using current protocol parameters,
 * and present the exact datum, value, recovery deadline and fees for approval. */
export function prepareCampaignFunding(terms: CreatorCampaignTerms, minUtxoLovelace: bigint) {
  const datum = createCampaignDatum(terms);
  if (typeof minUtxoLovelace !== "bigint" || minUtxoLovelace <= 0n ||
      terms.principalLovelace < minUtxoLovelace) {
    throw new Error("Principal must cover the supplied minimum UTxO");
  }
  const parts = lockParts({
    datum,
    networkId: 0,
    minUtxoLovelace,
    lockAssets: [{ unit: "lovelace", quantity: terms.principalLovelace.toString() }],
  });
  return { datum, inlineDatum: vestingDatumToData(datum), scriptAddress: vestingScriptAddress(0), parts };
}
