import { MeshWallet, YaciProvider, deserializeAddress, type BuiltTx } from "@meshsdk/core";
import { vestingScriptAddress } from "@contracts-library/meshjs";
import { describe, expect, it } from "vitest";
import { resolveNetwork, waitForTx } from "./node.js";
import { chainTime } from "./settings.js";
import { CreatorVestingTransactions, fetchCampaignUtxo } from "./creator-vesting-transactions.js";
import { inspectCampaignUtxo } from "./creator-vesting-spend.js";
import type { CreatorCampaignTerms } from "./creator-vesting.js";

// Deliberately use ONLY the explicit loopback endpoints exported by the
// scaffold's ephemeral devnet-test.sh. Never load wallet seeds or public API
// credentials from .env. The only signing/submission here is in the test.
const url=(process.env.INDEXER_URL??"").trim();
const admin=(process.env.YACI_ADMIN_URL??"").trim();
const requireDevnet=Boolean(process.env.CARDANO_INIT_REQUIRE_DEVNET);
const canRun=url==="http://localhost:8080/api/v1/" && admin==="http://localhost:10000";
if (requireDevnet && (url||admin) && !canRun) {
  it("requires explicit local Yaci endpoints for campaign E2E",()=>{throw new Error("Unexpected devnet endpoints");});
}
const sleep=(ms:number)=>new Promise(r=>setTimeout(r,ms));
async function until<T>(read:()=>Promise<T>,ok:(x:T)=>boolean):Promise<T>{
  const deadline=Date.now()+180_000;
  while(Date.now()<deadline){try{const x=await read();if(ok(x))return x;}catch{}await sleep(2000);}
  throw new Error("Campaign E2E indexer timeout");
}
async function submit(built:BuiltTx,provider:YaciProvider,address?:string){
  await built.sign();await built.submit();await waitForTx(provider,built.txHash,address);expect(built.txHash).toMatch(/^[0-9a-f]{64}$/);return built.txHash;
}
(canRun?describe:describe.skip)("Creator vesting on an ephemeral Yaci devnet",()=>{
  it("funds, partially claims, fully claims and recovers using distinct wallets",async()=>{
    const provider=new YaciProvider(url,admin);
    const makeWallet=async()=>{
      const brewed=MeshWallet.brew();const words=Array.isArray(brewed)?brewed:String(brewed).split(" ");
      const wallet=new MeshWallet({networkId:0,fetcher:provider,submitter:provider,key:{type:"mnemonic",words}});await wallet.init();
      const address=await wallet.getChangeAddress();const hash=deserializeAddress(address).pubKeyHash;expect(hash).toMatch(/^[0-9a-f]{56}$/i);
      // Separate fee/collateral outputs and ordinary funds.
      await provider.addressTopup(address,"10");await provider.addressTopup(address,"1000");await provider.addressTopup(address,"1000");
      await until(()=>provider.fetchAddressUTxOs(address),u=>u.length>=3);
      return {wallet,address,hash,words};
    };
    const sponsor=await makeWallet();const creator=await makeWallet();expect(sponsor.hash).not.toBe(creator.hash);
    const network=await resolveNetwork({network:"preview",networkId:0,provider:{kind:"yaci",url,adminUrl:admin},mnemonic:sponsor.words},provider);
    const s=new CreatorVestingTransactions({mode:"devnet",network,provider,wallet:sponsor.wallet});
    const c=new CreatorVestingTransactions({mode:"devnet",network,provider,wallet:creator.wallet});
    const script=vestingScriptAddress(0);const floor=3_000_000n;
    const base=await chainTime(provider);
    const common={creatorKeyHash:creator.hash,sponsorKeyHash:sponsor.hash,principalLovelace:60_000_000n};
    const partial:CreatorCampaignTerms={...common,startTime:base-600_000,endTime:base+1_800_000,recoveryTime:base+3_600_000};
    const vested:CreatorCampaignTerms={...common,startTime:base-600_000,endTime:base-60_000,recoveryTime:base+3_600_000};
    const expired:CreatorCampaignTerms={...common,startTime:base-600_000,endTime:base-120_000,recoveryTime:base-60_000};
    async function findOutput(txHash:string,terms:CreatorCampaignTerms){
      const utxos=await until(()=>provider.fetchAddressUTxOs(script),us=>us.some(u=>u.input.txHash===txHash));
      const matches=utxos.filter(u=>u.input.txHash===txHash);expect(matches).toHaveLength(1);
      return fetchCampaignUtxo(provider,terms,matches[0].input);
    }
    async function assertConsumed(ref:{txHash:string;outputIndex:number}){
      await until(()=>provider.fetchAddressUTxOs(script),us=>!us.some(u=>u.input.txHash===ref.txHash&&u.input.outputIndex===ref.outputIndex));
    }
    async function fund(terms:CreatorCampaignTerms){
      const r=await s.fund(terms,floor);const id=await submit(r.built,provider,script);const u=await findOutput(id,terms);expect(inspectCampaignUtxo(terms,u).balanceLovelace).toBe(terms.principalLovelace);return u;
    }
    await expect(c.fund(partial,floor)).rejects.toThrow();
    const u=await fund(partial);
    await expect(s.claim(partial,u.input,floor)).rejects.toThrow();
    await expect(s.recover(partial,u.input)).rejects.toThrow();
    const p=await c.claim(partial,u.input,floor);expect(p.grossClaimLovelace).toBeGreaterThan(0n);expect(p.continuationLovelace).toBeGreaterThan(0n);expect(p.grossClaimLovelace+p.continuationLovelace).toBe(partial.principalLovelace);
    const pid=await submit(p.built,provider,script);await assertConsumed(u.input);
    const continuation=await findOutput(pid,partial);expect(inspectCampaignUtxo(partial,continuation).balanceLovelace).toBe(p.continuationLovelace);
    const full=await fund(vested);const f=await c.claim(vested,full.input,floor);expect(f.continuationLovelace).toBe(0n);expect(f.grossClaimLovelace).toBe(vested.principalLovelace);
    const fid=await submit(f.built,provider,creator.address);await assertConsumed(full.input);
    expect((await provider.fetchUTxOs(fid)).some(x=>x.output.address===creator.address)).toBe(true);
    const e=await fund(expired);const r=await s.recover(expired,e.input);expect(r.grossRecoveryLovelace).toBe(expired.principalLovelace);
    const rid=await submit(r.built,provider,sponsor.address);await assertConsumed(e.input);
    expect((await provider.fetchUTxOs(rid)).some(x=>x.output.address===sponsor.address)).toBe(true);
    console.log("Resonance vesting E2E: confirmed partial, full and recovery transactions",{partial:pid,full:fid,recovery:rid});
  },900_000);
});
