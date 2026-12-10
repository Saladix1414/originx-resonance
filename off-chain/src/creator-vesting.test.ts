import { describe, expect, it } from "vitest";
import { lockParts, vestingScriptAddress, vestingDatumToData } from "@contracts-library/meshjs";
import { createCampaignDatum, estimateCampaignVesting, prepareCampaignFunding, type CreatorCampaignTerms } from "./creator-vesting.js";

const start = 1_800_000_000_000;
const day = 86_400_000;
const min = 2_000_000n;
const terms: CreatorCampaignTerms = {
  creatorKeyHash: "ab".repeat(28), sponsorKeyHash: "cd".repeat(28),
  principalLovelace: 600_000_000n, startTime: start,
  endTime: start + 60 * day, recoveryTime: start + 90 * day,
};

describe("Resonance Creator Vesting — official SDK funding adapter", () => {
  it("builds a key-authorized ADA-only datum", () => {
    expect(createCampaignDatum(terms)).toEqual({
      beneficiary: {kind: "key", hash: terms.creatorKeyHash},
      locker: {kind: "key", hash: terms.sponsorKeyHash},
      vesting: [{policyId: "", assetName: "", total: 600_000_000n}],
      startTime: terms.startTime, endTime: terms.endTime, recoveryTime: terms.recoveryTime,
    });
  });
  it("estimates before start and at start as zero", () => {
    for (const now of [start - 1, start]) expect(estimateCampaignVesting(terms, now).vestedLovelace).toBe(0n);
  });
  it("estimates day 15 as 150 ADA of 600", () => {
    expect(estimateCampaignVesting(terms, start + 15 * day)).toEqual({vestedLovelace: 150_000_000n, unvestedLovelace: 450_000_000n});
  });
  it("floors fractional lovelace using SDK math", () => {
    expect(estimateCampaignVesting({...terms, principalLovelace: 10n, endTime: start + 3}, start + 1).vestedLovelace).toBe(3n);
  });
  it("caps vested principal at the end", () => {
    for (const now of [terms.endTime, terms.recoveryTime]) expect(estimateCampaignVesting(terms, now).vestedLovelace).toBe(terms.principalLovelace);
  });
  it("rejects invalid schedules and times", () => {
    for (const change of [{endTime: start}, {recoveryTime: terms.endTime}, {startTime: -1}, {endTime: start+0.5}, {endTime: Infinity}]) {
      expect(() => createCampaignDatum({...terms,...change})).toThrow();
    }
    expect(() => estimateCampaignVesting(terms, NaN)).toThrow();
  });
  it("rejects nonpositive principal and malformed key credentials", () => {
    for (const change of [{principalLovelace: 0n}, {principalLovelace: -1n}, {creatorKeyHash: "00"}, {sponsorKeyHash: "zz".repeat(28)}]) {
      expect(() => createCampaignDatum({...terms,...change})).toThrow();
    }
  });
  it("rejects a principal below the explicit min UTxO", () => {
    expect(() => prepareCampaignFunding({...terms, principalLovelace: min-1n}, min)).toThrow();
    expect(() => prepareCampaignFunding(terms, 0n)).toThrow();
  });
  it("uses the real SDK lock builder and testnet script address", () => {
    const result = prepareCampaignFunding(terms, min);
    expect(result.scriptAddress).toBe(vestingScriptAddress(0));
    expect(result.scriptAddress).toMatch(/^addr_test1/);
    expect(result.inlineDatum).toEqual(vestingDatumToData(result.datum));
    expect(result.parts).toHaveLength(1);
    expect(result.parts).toEqual(lockParts({datum: result.datum, networkId: 0, minUtxoLovelace: min, lockAssets: [{unit: "lovelace", quantity: "600000000"}]}));
  });
});
