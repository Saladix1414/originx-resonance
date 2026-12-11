# P2.13G — Blockchain safety and startup budget

Mesh is already dynamically imported only by the explicit Prepare Preprod transaction action. This change does not split vendor code arbitrarily or alter the SDK version. `dist/bundle-audit.json` reports raw and gzip JavaScript sizes for entry/static-reachable and deferred chunks, identifies Mesh/Scalus modules and vm-browserify, and blocks static blockchain imports into the startup graph. It measures build graph reachability, not browser network timing or all third-party dependencies. Inspect browser Network for runtime confirmation. Deferred size can remain unchanged.

Submission now requires Web Locks (localhost or HTTPS; supported browser). Within one origin the envelope-specific lock serializes attempts across tabs; the existing persistent attempt marker is checked under the lock and saved before the submit call. The current signed certificate must match the draft, including after SDK preparation. Changing the source while the wallet approval is open prevents submission before the marker. No guarantee of global idempotency across browsers/devices, deleted storage, or origins. No automatic retry after uncertain submission. Verification does not require Web Locks. No private keys are requested.

## Local diagnostics (read-only, no npm audit fix)

```sh
cd frontend
node -e 'const r=require("./dist/bundle-audit.json");console.log(r.initial,r.deferred);console.table(r.chunks)'
npm ls @meshsdk/core vite vite-plugin-node-polyfills --depth=0
npm explain vm-browserify
npm audit --omit=dev
npm audit
```

`npm audit` needs registry access and may exit nonzero when advisories exist; inability to reach the registry is not a pass. The presence of vm-browserify and the Rollup eval warning is not itself a verified exploit. Review advisory paths, runtime use and upstream changes; do not suppress warnings or blindly force updates. This is targeted hardening, not an independent security audit. Preprod real transactions and CIP-30 wallet compatibility still need manual validation.
