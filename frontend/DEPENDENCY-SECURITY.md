# Dependency Security — 2026-12-11

## Verified production build

- Build: PASS (48.81 seconds).
- Initial JavaScript: 399.52 KB.
- Initial gzip: 122.22 KB.
- Mesh and Scalus are deferred.
- Package manifests and lockfile unchanged.

## Dependency reachability

Not emitted into browser bundles:
- @fastify/busboy
- undici
- @connectrpc/connect-node

Present in deferred bundles:
- @utxorpc/sdk
- elliptic
- crypto-browserify
- vm-browserify
- @meshsdk/provider

## Security decision

- Preserve Mesh SDK 2.0.1.
- Do not force incompatible dependency upgrades.
- Six production dependency findings remain.
- Twelve total npm audit findings remain.
- Browser bundle reachability does not eliminate
  installed dependency vulnerabilities.
- Elliptic and vm-browserify require further review.
- Testnet only. Not approved for Mainnet production.
- Real Preprod transaction validation pending.
