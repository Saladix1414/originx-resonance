import { describe, expect, it } from "vitest";
import { claimParts, cancelParts, vestingScriptAddress } from "@contracts-library/meshjs";
import { createCampaignDatum, type CreatorCampaignTerms } from "./creator-vesting.js";
import { inspectCampaignUtxo, prepareCampaignClaim, prepareCampaignRecovery, type CampaignUtxo } from "./creator-vesting-spend.js";

const terms: CreatorCampaignTerms = {
  creatorKeyHash: "ab".repeat(28), sponsorKeyHash: "cd".repeat(28), principalLovelace: 20_000_000n,
  startTime: 1000, endTime: 5000, recoveryTime: 9000,
};
const min = 2_000_000n;
// Independent CBOR fixture: Constr 0 [key creator, key sponsor,
// [Constr 0 [empty bytes, empty bytes, 20000000]], 1000, 5000, 9000].
const cbor = "d87986d87981581c" + terms.creatorKeyHash + "d87981581c" + terms.sponsorKeyHash + "81d8798340401a01312d001903e8191388192328";
function utxo(balance = 20_000_000n): CampaignUtxo {
  return { input: { txHash: "12".repeat(32), outputIndex: 0 }, output: { address: vestingScriptAddress(0), amount: [{unit: "lovelace", quantity: balance.toString()}], plutusData: cbor } };
}
describe("Creator Vesting — verified spend parts", () => {
  it("checks actual inline datum and principal", () => {
    expect(inspectCampaignUtxo(terms, utxo())).toEqual({ datum: createCampaignDatum(terms), balanceLovelace: 20_000_000n });
  });
  it("rejects unexpected script address, missing datum and wrong ref", () => {
    const u = utxo();
    expect(() => inspectCampaignUtxo(terms,{...u,output:{...u.output,address:"invalid"}})).toThrow();
    expect(() => inspectCampaignUtxo(terms,{...u,output:{...u.output,plutusData:undefined}})).toThrow();
    expect(() => inspectCampaignUtxo(terms,{...u,input:{...u.input,outputIndex:-1}})).toThrow();
  });
  it("rejects substituted terms and malformed datum", () => {
    const u=utxo();
    for (const changed of [{creatorKeyHash:"ef".repeat(28)}, {sponsorKeyHash:"ef".repeat(28)}, {principalLovelace:21_000_000n}, {endTime:6000}]) expect(() => inspectCampaignUtxo({...terms,...changed},u)).toThrow();
    expect(() => inspectCampaignUtxo(terms,{...u,output:{...u.output,plutusData:"d87980"}})).toThrow();
  });
  it("rejects non-ADA and unexpected excess balance", () => {
    const u=utxo();
    expect(() => inspectCampaignUtxo(terms,utxo(20_000_001n))).toThrow();
    expect(() => inspectCampaignUtxo(terms,{...u,output:{...u.output,amount:[...u.output.amount,{unit:"ab".repeat(28),quantity:"1"}]}})).toThrow();
  });
  it("builds official partial claim parts", () => {
    const u=utxo();
    const r=prepareCampaignClaim(terms,u,terms.creatorKeyHash,3000,min);
    expect(r.grossClaimLovelace).toBe(10_000_000n);
    expect(r.continuationLovelace).toBe(10_000_000n);
    expect(r.parts).toEqual(claimParts({vestingUtxo:u,datum:createCampaignDatum(terms),validFrom:3000,minUtxoLovelace:min}));
  });
  it("accounts for previous claims and rejects zero incremental claim", () => {
    expect(prepareCampaignClaim(terms,utxo(12_000_000n),terms.creatorKeyHash,3000,min).grossClaimLovelace).toBe(2_000_000n);
    expect(() => prepareCampaignClaim(terms,utxo(10_000_000n),terms.creatorKeyHash,3000,min)).toThrow();
  });
  it("keeps the minimum continuation and releases all at end", () => {
    expect(prepareCampaignClaim(terms,utxo(5_000_000n),terms.creatorKeyHash,4900,min).continuationLovelace).toBe(min);
    expect(prepareCampaignClaim(terms,utxo(min),terms.creatorKeyHash,5000,min).grossClaimLovelace).toBe(min);
  });
  it("rejects wrong actor, early claim and invalid time", () => {
    for (const [actor,now] of [[terms.sponsorKeyHash,3000],[terms.creatorKeyHash,1000],[terms.creatorKeyHash,NaN]] as const) expect(() => prepareCampaignClaim(terms,utxo(),actor,now,min)).toThrow();
  });
  it("rejects premature or unauthorized recovery", () => {
    expect(() => prepareCampaignRecovery(terms,utxo(),terms.sponsorKeyHash,8999)).toThrow();
    expect(() => prepareCampaignRecovery(terms,utxo(),terms.creatorKeyHash,9000)).toThrow();
  });
  it("builds official recovery at the deadline for remaining value", () => {
    const u=utxo(3_000_000n);
    const r=prepareCampaignRecovery(terms,u,terms.sponsorKeyHash,9000);
    expect(r.grossRecoveryLovelace).toBe(3_000_000n);
    expect(r.parts).toEqual(cancelParts({vestingUtxo:u,datum:createCampaignDatum(terms),validFrom:9000}));
  });
});
