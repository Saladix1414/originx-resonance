import { deserializeAddress, networkConfig, TxBuilder, YaciProvider, type NetworkInput, type TxWallet } from "@meshsdk/core";
import { vestingScriptAddress } from "@contracts-library/meshjs";
import { type GiftCardProvider } from "./contract.js";
import { chainTime } from "./settings.js";
import { createCampaignDatum, prepareCampaignFunding, type CreatorCampaignTerms } from "./creator-vesting.js";
import { inspectCampaignUtxo, prepareCampaignClaim, prepareCampaignRecovery, type CampaignUtxo } from "./creator-vesting-spend.js";

export type CampaignRef = { txHash: string; outputIndex: number };
export type CampaignNetworkMode = "preprod" | "devnet";
export type CampaignTransactionInput = { provider: GiftCardProvider; wallet: TxWallet; network: NetworkInput; mode: CampaignNetworkMode };

/** Test networks only. Preprod and Preview share address network id 0, so
 * require the provider's genesis magic in addition to the configured network.
 * A trusted provider is still required; this is not independent chain proof. */
export async function assertCampaignNetwork(input: Pick<CampaignTransactionInput,"provider"|"network"|"mode">) {
  if (input.mode !== "preprod" && input.mode !== "devnet") throw new Error("Unsupported campaign network mode");
  if (networkConfig(input.network).networkId !== 0) throw new Error("Mainnet is disabled for campaign transactions");
  if (input.mode === "preprod") {
    if (input.network !== "preprod" || input.provider instanceof YaciProvider) throw new Error("Preprod configuration required");
    const genesis = await input.provider.get("genesis");
    if (genesis?.network_magic !== 1 && genesis?.network_magic !== "1") throw new Error("Provider genesis is not verified as Preprod");
  } else {
    // The devnet slot clock must come from resolveNetwork, not a public name.
    if (!(input.provider instanceof YaciProvider) || typeof input.network !== "object" || input.network === null) throw new Error("Yaci custom devnet configuration required");
  }
}

export function assertCampaignPayer(address: string, expectedHash: string): string {
  if (!address.startsWith("addr_test1")) throw new Error("Expected a testnet payment address");
  const { pubKeyHash } = deserializeAddress(address);
  if (!/^[0-9a-f]{56}$/i.test(expectedHash) || !pubKeyHash || pubKeyHash.toLowerCase() !== expectedHash.toLowerCase()) throw new Error("Wallet payment credential does not match campaign actor");
  return pubKeyHash.toLowerCase();
}

function normalizedRef(ref: CampaignRef): CampaignRef {
  if (!/^[0-9a-f]{64}$/i.test(ref.txHash) || !Number.isSafeInteger(ref.outputIndex) || ref.outputIndex < 0) throw new Error("Invalid campaign output reference");
  return { txHash: ref.txHash.toLowerCase(), outputIndex: ref.outputIndex };
}

/** Look up the exact currently observed output at the script address; do not
 * accept a caller-provided datum or pick the first matching campaign. Provider
 * indexes can lag: actual unspentness is ultimately enforced by the node. */
export async function fetchCampaignUtxo(provider: Pick<GiftCardProvider,"fetchAddressUTxOs">, terms: CreatorCampaignTerms, ref: CampaignRef): Promise<CampaignUtxo> {
  const expected = normalizedRef(ref);
  const all = await provider.fetchAddressUTxOs(vestingScriptAddress(0));
  const matches = all.filter(u=>u.input.txHash.toLowerCase()===expected.txHash && u.input.outputIndex===expected.outputIndex);
  if (matches.length !== 1) throw new Error("Campaign output not uniquely present in provider UTxOs");
  inspectCampaignUtxo(terms,matches[0]);
  return matches[0];
}

/** Builds unsigned transactions; the caller must present the body, fees and
 * outputs for consent before signing. No keys, signing or submission here. */
export class CreatorVestingTransactions {
  private readonly builder: TxBuilder;
  constructor(private readonly input: CampaignTransactionInput) {
    this.builder = new TxBuilder({network:input.network,provider:input.provider});
  }
  private async actor(expectedHash: string) {
    await assertCampaignNetwork(this.input);
    const {changeAddress} = await this.builder.readPayer(this.input.wallet);
    return assertCampaignPayer(changeAddress,expectedHash);
  }
  private async now() {
    const time=await chainTime(this.input.provider);
    if (!Number.isSafeInteger(time)||time<=0) throw new Error("Invalid chain time");
    return time;
  }
  async fund(terms: CreatorCampaignTerms,minUtxoLovelace: bigint) {
    terms={...terms};
    createCampaignDatum(terms);
    await this.actor(terms.sponsorKeyHash);
    const prepared=prepareCampaignFunding(terms,minUtxoLovelace);
    const built=await this.builder.build(prepared.parts,{payer:this.input.wallet});
    return {built,scriptAddress:prepared.scriptAddress,datum:prepared.datum};
  }
  async claim(terms: CreatorCampaignTerms,ref: CampaignRef,minUtxoLovelace: bigint) {
    terms={...terms}; ref=normalizedRef(ref);
    const actor=await this.actor(terms.creatorKeyHash);
    const utxo=await fetchCampaignUtxo(this.input.provider,terms,ref);
    const prepared=prepareCampaignClaim(terms,utxo,actor,await this.now(),minUtxoLovelace);
    const built=await this.builder.build(prepared.parts,{payer:this.input.wallet});
    return {built,grossClaimLovelace:prepared.grossClaimLovelace,continuationLovelace:prepared.continuationLovelace};
  }
  async recover(terms: CreatorCampaignTerms,ref: CampaignRef) {
    terms={...terms}; ref=normalizedRef(ref);
    const actor=await this.actor(terms.sponsorKeyHash);
    const utxo=await fetchCampaignUtxo(this.input.provider,terms,ref);
    const prepared=prepareCampaignRecovery(terms,utxo,actor,await this.now());
    const built=await this.builder.build(prepared.parts,{payer:this.input.wallet});
    return {built,grossRecoveryLovelace:prepared.grossRecoveryLovelace};
  }
}
