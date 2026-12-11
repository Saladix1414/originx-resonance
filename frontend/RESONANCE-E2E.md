# Resonance E2E — P2.13F

`tests/resonance-e2e.test.mjs` exercises the existing Studio PCM encoder, certificate model, real Ed25519 signatures using ephemeral test keys, CIP-8 encoding, anchor commitment, Proof Explorer, and Creator Licensing. The wallet adapter and Koios responses are fixtures. No test sends a transaction or requires network access. The tests do not exercise browser rendering, Mesh transaction construction or real wallet approval.

From the repository root:

```sh
node --experimental-strip-types --test frontend/tests/resonance-e2e.test.mjs
just -f frontend/Justfile test
just -f frontend/Justfile build
```

## Manual Preprod acceptance

1. In Studio, create a composition and export the WAV and JSON in the same operation.
2. Use a compatible CIP-30 wallet with a funded Preprod account (test ADA only). Review and sign the certificate; keep the signed JSON and the exact WAV.
3. In Cardano Anchoring, load the signed JSON, prepare a transaction, review the destination and fee, and explicitly approve it. Save the transaction hash. If submission is uncertain, verify that hash before attempting anything else.
4. Use Proof Explorer to verify the signed JSON and WAV and check the matching anchor. An absent or zero-confirmation observation is not acceptance.
5. In Market, import the same signed JSON and WAV, supply the observed hash, and export the local draft. It is not a published listing, payment, or license grant.
6. Independently repeat the read-only verification from Termux:

```sh
node --experimental-strip-types frontend/scripts/verify-resonance-evidence.mjs /path/to/signed.json /path/to/exact.wav --tx TRANSACTION_HASH
```

Replace the paths and transaction hash with the actual values. Omit `--tx` for a fully offline check. Only the transaction hash is queried from Koios; the files remain local. Exit 0: local proof valid and, when requested, matching positive confirmation count observed. Exit 2: chain not observed or awaiting confirmation. Exit 1: invalid proof, mismatch, I/O, or provider failure. Report is unsigned and not a legal authorship attestation or independent consensus proof. Keep the WAV and JSON privately; do not commit personal evidence or wallet credentials.
