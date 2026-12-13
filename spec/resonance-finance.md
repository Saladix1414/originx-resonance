# Resonance Creator Finance — MVP specification

Status: proposed; no deployment or implementation claim. Target: Cardano Preprod only.

## Actors and scope

- Sponsor: funds an ADA-denominated creator campaign from their own wallet.
- Creator: designated beneficiary of a fixed linear vesting schedule.
- Buyer: purchases an original composition license (separate later milestone).
- Operator: manages the application and existing Settings instance; has no implied right to withdraw campaign funds.

## Campaign V1 — official linear vesting candidate

Use the installed ContractsLibrary version if its ABI and security constraints match this specification. Otherwise review an explicit, tested version migration. Do not silently upgrade. Confirm the exact installed lock/claim/recovery API before wiring transactions.

Each campaign has an immutable beneficiary, locker, positive ADA principal in integer lovelace, start and end timestamps, and a disclosed recovery timestamp strictly after the end if supported/required by the chosen validator. Campaign identifiers and transaction references are recorded separately from wallet secrets. Chain time and the validator's validity-range rules govern actual availability; UI estimates are not authorization.

The sponsor signs funding; the creator signs claims; recovery is restricted to the authorized locker and only under the deployed validator's recovery conditions. Partial claims must preserve the contract's required continuation and remaining principal. Never advertise an unconditional no-recovery schedule if the underlying contract permits recovery. Fees and minimum UTxO requirements must be displayed separately. No mainnet funds during the hackathon.

## Licensing V1 — later independent operation

A buyer pays the quoted ADA price; the transaction must enforce the required payouts and delivery of an on-chain receipt if implemented. Payment splits use integer lovelace with a deterministic remainder rule and sum exactly to the price. A receipt identifies the work digest and license terms; it does not establish copyright ownership or guarantee availability of external audio. Prevent double satisfaction and unauthorized cancellation; explicitly define repeat-sale semantics before implementation.

## Separation and Settings

R-Credits are nontransferable off-chain cosmetic credits, never convertible to ADA or earned as monetary rewards for ads. Staking is independent. Existing Settings is preserved; no claim that it controls an upstream vesting validator unless composition is implemented and tested. Do not introduce an admin withdrawal path or a pause that silently prevents recovery of user funds.

## Acceptance tests (required before Preprod)

- Valid campaign funding and beneficiary claim; before start, partial, final and repeated claims.
- Reject wrong signer, excessive claim, malformed continuation, replay and unauthorized/premature recovery.
- Verify the exact boundary and rounding semantics against the chosen library version; test min-UTxO and fee treatment.
- Recovery after the documented deadline, if supported, must follow the validator's rules.
- Confirm real Devnet transactions, then Preprod transaction IDs and deployed script addresses; distinguish unit tests from E2E.
- Keep the original scaffold tests until replacement coverage is implemented. No skipped E2E accepted as evidence.

## Architecture

Preserve AGENTS.md: CIP-57 blueprint for project-owned validators, package-provided scripts for official library contracts where applicable, shared root .env connection seam, wallet secrets untracked. No new dependency without review. Update this spec to match actual tested behavior before release.

## P1.4 — Funding adapter (implementation candidate)

The adapter creates an ADA-only datum with key credentials, estimates cumulative vested principal using the SDK's `vestedQuantity`, and prepares the official `lockParts` output with an explicit min-UTxO floor. It does not sign, submit, verify provider network, or implement claims or recovery. The caller must calculate current minimum UTxO and fees and enforce Preprod before signing; network ID 0 alone also covers Preview. Estimates are not available balances. On-chain funding, claims, recovery, duplicate campaign handling and E2E remain unverified. No production readiness claim.

## P1.5 — Claim and recovery parts (implementation candidate)

The adapter checks the selected testnet script UTxO's inline datum against all expected terms, requires ADA-only value, checks actor key hashes and uses the official claim/cancel parts. Gross claim estimates subtract the required continuation, including the supplied minimum UTxO floor, from the observed balance. After recovery time the locker can compete to spend the remainder; no guarantee of recovery or beneficiary priority is implied. The module does not establish UTxO liveness, campaign identity from a trusted ref, network identity, payer/change ownership, valid chain time, fees, signing or submission. These are required before building and submitting a live transaction. Repeated claims must fetch the current continuation; a spent input cannot be reused on chain. Unit tests do not demonstrate validator enforcement.

## P1.6 — Transaction boundary and devnet integration candidate

The transaction adapter uses the existing Mesh TxBuilder with a supplied wallet/provider and builds unsigned funding, claim and recovery bodies. It checks the configured test network, requires Preprod genesis magic 1 for public-chain preparation, checks the payer change-address payment credential, reads chain time for spending, and resolves an exact script output reference against the observed UTxO set. Provider trust, eventual indexer consistency, wallet consent, fee/output review and minimum UTxO calculation remain caller responsibilities. No public-chain signing/submission is performed here.

The new integration test signs/submits only on the ephemeral loopback Yaci devnet with two disposable faucet-funded wallets. It attempts to verify partial continuation, full claim and eligible recovery, and rejects wrong actors and premature recovery at the application boundary. These checks are not yet independent adversarial validator tests. The fixed 3 ADA min-UTxO floor is a devnet test fixture only; live Preprod must calculate the actual minimum from protocol parameters. The test suite runs serially to avoid concurrent faucet activity; the original integration test is preserved. CI evidence is required before claiming live transaction coverage. No Mainnet usage or production readiness.

## P3.0C.2A — Local Creator Finance funding preview

This increment exposes an explicitly enabled development-only loopback gateway from the existing Finance campaign tab. The wallet supplies public CIP-30 change-address and UTxO CBOR values, never keys or signed transactions. The gateway fixes Koios to Preprod and checks genesis magic, chain-tip time and exact eligible ADA-only UTxOs under the selected payment credential. The eligible amount is not a whole-wallet balance. The current preview limits a draft to 100 tADA, a 1 tADA fee ceiling, and a configurable vesting/recovery schedule beginning five minutes after the observed tip. A beneficiary address supplied by the user must be verified independently; testnet address prefixes alone do not establish a beneficiary's network.

The gateway invokes the existing off-chain funding adapter and transaction engine with live protocol parameters and the SDK minimum-coin function. It checks the unique exact contract output, own change, selected verified inputs and lovelace conservation. No signers are attached. No signing or submission endpoint exists; no transaction bytes are delivered for external signing. Future signing support must rebuild a fresh draft, verify its inline datum and body, recheck current inputs/parameters and wallet consent, and persist submission attempts before sending. This is not deployment evidence or an independent chain proof. Production hosting and real claims/recovery remain separate work.

## P3.0C.2B — Local self-funded Preprod test

This increment supersedes the unsigned-only restriction for a single explicit self-funded test up to 10 tADA. Drafts are held in local process memory for at most two minutes and before the vesting start. The server rechecks Preprod genesis, payer, exact live inputs, minimum coin, lovelace conservation and inline datum before signing review and witness assembly. Mesh verifies the wallet witness against the unchanged transaction body. The server has no submission or private-key endpoint. The browser alone invokes CIP-30 signTx and submitTx after explicit review, records the exact hash and terms before submission, and serializes attempts with Web Locks. One attempt is allowed per browser origin; an uncertain result must be verified, not rebuilt. This is a local application timeout, not an on-chain validity deadline. Verification checks the observed transaction output and datum; it does not prove consensus or current unspentness. Claims, recovery UI, public deployment and production security remain pending.

## P3.0C.3B — Unsigned full claim preview

Local Preprod only, restricted to the existing self-funded campaign #001. Requires the observed chain tip to reach the end, original live output and exact datum, beneficiary wallet, and an ADA-only CIP-30 collateral output of at most 2 tADA independently matched against the indexer. Uses existing claim parts and explicit collateral, disables collateral top-up, and reviews full value conservation, fee cap, recipient, and collateral return. No claim signing or submission is exposed. Actual SDK behavior and Preprod evaluation must be validated before enabling authorization; recovery remains pending.

## P3.0C.3B.1 — Eternl collateral compatibility

The local unsigned Preprod claim preview now allows one verified ADA-only CIP-30 collateral input of at most 5 tADA (previously 2 tADA). The 1 tADA fee cap, exact live campaign datum, beneficiary checks, explicit collateral selection, disabled collateral top-up, value conservation and collateral return checks remain unchanged. The actual amount at risk is displayed; it may be the entire collateral input if no return is present. No signing, submission or recovery is enabled by this change.

## P3.0C.3C — Claim authorization candidate

Local Preprod, campaign #001 only. Full withdrawal with explicitly verified 5 tADA collateral, 1 tADA fee ceiling and 1.5 tADA maximum collateral loss. Browser wallet signs and submits only after exact review, current UTxO checks and durable attempt record. Server only builds, reviews, assembles witnesses and reads chain state; no submission endpoint. A matching indexed output set and absence of the original unspent output are observations, not independent consensus proofs. Recovery UI remains pending.
