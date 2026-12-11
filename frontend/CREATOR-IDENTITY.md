# Creator Identity v1

An optional, locally verifiable envelope around the existing unsigned Resonance certificate. CIP-30 `signData(addressHex,payloadHex)` and CIP-8 un-hashed COSE_Sign1. The domain-separated message binds the certificate digest and exact address. No transaction, API key, secret seed or remote upload. Download the signed JSON separately; the WAV and original certificate remain unchanged.

Verification checks the original certificate, optional exact WAV, protected address, payload bytes, COSE key parameters, BLAKE2b-224 payment credential and Ed25519 signature over the COSE Sig_structure. It accepts testnet Shelley key-payment base/enterprise addresses only; testnet network ID 0 cannot distinguish Preview and Preprod. Hashed payloads, script addresses, pointer addresses and unsupported CBOR variants fail closed. Browser must support Web Crypto Ed25519 on a secure context (localhost or HTTPS). Android wallet injection depends on wallet/browser compatibility.

This is a hackathon prototype, not an audited cryptographic library. The bounded CBOR parser and specialized BLAKE2b implementation need independent review before production. Tests use actual Ed25519 keys and independent Python hashlib BLAKE2b-224 vectors, not a live wallet. A signature establishes control of the signing key for this message, not legal authorship, licensing rights, a trusted date or on-chain anchoring. No server login/replay protection is claimed.

References: https://cips.cardano.org/cip/CIP-30 ; https://cips.cardano.org/cip/CIP-8 ; https://cips.cardano.org/cip/CIP-19 ; https://www.rfc-editor.org/rfc/rfc7693
