# Spike results

Throwaway tests that check a risky assumption before we build on it. The spike code is in `contracts/src/spike/` and `ports/bloxchain/src/spike.ts` and is not part of Doomsday. The Solidity in `contracts/src/spike/` is frozen as deployed, so it matches the on-chain bytecode; it is excluded from `forge fmt` and lint for that reason.

## 1.1–1.2 · A contract can swap on SaucerSwap V2 and refuse with a readable error (Fri 4 Dec, ~02:20 IST, H4)

Contract `SwapSpike`: `0.0.11718689` (`0xA8C645518b6C99695E67ef932dfAFc5e4f748621`) on Hedera testnet, deployed from `0.0.11700509`. Pool `0.0.9283328` (USDC `0.0.5449` / WHBAR `0.0.15058`, fee 3000) through the V2 router `0.0.1414040`.

| Step | Result | Gas used | Tx |
|---|---|---|---|
| Deploy | SUCCESS | | [`0x9ccbe963…a815`](https://hashscan.io/testnet/transaction/0x9ccbe96316b6d73d065cc071849764c40ddebca7821249c8e6d710fa23c8a815) |
| Associate USDC + WHBAR via `0x167` | SUCCESS, response code 22 | 1,435,999 | [`0xc61f5c2d…f7b5`](https://hashscan.io/testnet/transaction/0xc61f5c2dcf5f49a01d1eca07d8c43650762917e46e14cd49cc87dfbb3332f7b5) |
| Read `slot0` on-chain | SUCCESS | 28,866 | [`0x93e4042d…e960`](https://hashscan.io/testnet/transaction/0x93e4042d5cd3f7474a6a1c3b2814aa9c6918078512aebef199b6c9c77cf9e960) |
| Buy: 5 HBAR → 11.689224 USDC (`multicall[exactInput, refundETH]`) | SUCCESS | 209,413 | [`0x8a1bd379…9dcc`](https://hashscan.io/testnet/transaction/0x8a1bd3799b2ce59c06f06361c5b6e954b725d2fba7cf122c0e87cfaca4589dcc) |
| Sell: approve on the HTS facade, then `exactInput` 1 USDC → 0.42542914 WHBAR | SUCCESS | 850,434 | [`0xa6315520…4d44`](https://hashscan.io/testnet/transaction/0xa6315520da49ab6cd69af16fd9aeee8606a5ccd74c2e893370a3f46e5f544d44) |
| Forced refusal `Sealed(3, 180, "Midnight: …")` | CONTRACT_REVERT_EXECUTED | 21,435 | [`0x1f56bf21…6a6d`](https://hashscan.io/testnet/transaction/0x1f56bf217cb547300d92628fc07e4a2e84d5941d35fc5b126a46159b98c06a6d) |

What we learned:

- **The gate passes.** The BunkerVault pattern (associate → approve on the facade → `exactInput`) works from a contract. No fallback is needed.
- **The mirror node returns the full revert data.** The selector `0xc6f6d77c` is `Sealed(uint8,uint64,string)`, and the state, the seconds and the reason are all readable. Nexus can decode it with the ABI.
- **Association is expensive.** It used 1.44M gas for two tokens, close to our 1.5M limit. The vault constructor or init needs a limit of at least 2M.
- **The pool is mispriced.** It priced 1 HBAR ≈ 2.34 USDC, which matches the kickoff kit's "about 48× too high". Drills must run on our own labelled pool (5.4). At the end of phase 1 the operator held 884.7 HBAR, after funding the 10 role accounts, which is enough for the ~210 HBAR pool.
- **Refused calls must be sent with a fixed gas limit,** as expected.

## 1.4 · An agent pays the Herald per read with x402 on Hedera (Fri 4 Dec, ~02:22 IST, H4)

This is the first increment of the real Herald (`herald/`), not throwaway code.

- **Setup:** Herald runs as Express with `@x402/express` 2.33.0 and `ExactHederaScheme`. Its facilitator is Blocky402's hosted testnet (fee payer `0.0.7162784`). The price is 0.001 HBAR (100,000 tinybars) per page, paid to Herald's account `0.0.11718836`.
- **Payer:** Variant Alpha `0.0.11718839`, using `@x402/fetch` with spend controls capped at 0.002 HBAR per payment.
- **Flow:** `GET /items` returns 402 with `PAYMENT-REQUIRED`. The client signs, retries, and gets 200 with the items and a `PAYMENT-RESPONSE`.
- **Settlement:** `0.0.7162784@1796331123.642799060`, [HashScan](https://hashscan.io/testnet/transaction/0.0.7162784%401796331123.642799060). The mirror node shows SUCCESS, CRYPTOTRANSFER, `0.0.11718839 −100000`, `0.0.11718836 +100000`, and the facilitator paid the fee (398,657 tinybars).

What we learned:
- **x402 on Hedera works end to end** with the hosted facilitator. We don't need to run our own.
- **The agent never pays the network fee;** the facilitator does. A Variant's cost per read is exactly the price.
- **Pin `@hiero-ledger/sdk` to 2.90.1,** the version `@x402/hedera` 2.33.0 depends on, so there's one SDK copy.
- **npm 10.8 crashes resolving `@x402/paywall`'s peer set.** The repo's `.npmrc` sets `legacy-peer-deps=true`.

Role accounts created the same hour from the operator, each with ECDSA and unlimited auto-association:
- Herald `0.0.11718836`; Mirage `0.0.11718837`.
- Variants: Alpha `0.0.11718839`, Beta `0.0.11718845`, Gamma `0.0.11718846`, Delta `0.0.11718849`, Epsilon `0.0.11718852`.
- Judges: A `0.0.11718853`, B `0.0.11718854`, C `0.0.11718855`.

## 1.3 · A Bloxchain governed account allows one transfer and refuses another (Fri 4 Dec, ~03:05 IST, H4.5)

This ran on Base Sepolia with `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0, using the official addresses (BasicFactory `0xd0B7fb73…8Da8`). Script: `ports/bloxchain/src/spike.ts`.

**Wallets:**
- owner `0x4fE0f57d549b5ca855cd555fC943CB7028e71969` (a plain wallet, which the mint requires);
- broadcaster `0x45B19eab1f9e720656cB50dCCB111088AD7a2264`;
- recovery: a separate generated address.

| Step | Result | Gas used | Tx |
|---|---|---|---|
| Mint BasicAccount `0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5` (index 0, timelock 1 day) | SUCCESS | 16,156,001 | [`0x5c33dd67…19a0`](https://sepolia.basescan.org/tx/0x5c33dd67725221d8c0cbf6f5274306999280a21f7a79973a43c96ff1110d19a0) |
| Drill token A `0x3D49…514f` (1,000 to the account) | SUCCESS | | [`0x6f2f546f…a156`](https://sepolia.basescan.org/tx/0x6f2f546fb7fb37ea2b11fa67927a2902747fc25772347cf63c66c56135eda156) |
| Drill token B `0xb692…F7F2` (1,000 to the account) | SUCCESS | | [`0x68b4f91d…20c8`](https://sepolia.basescan.org/tx/0x68b4f91d7ea31b47bdff3ff7688820293b0b9afb0bf7d736943648acad6720c8) |
| Guard batch: whitelist token A for `transfer` | SUCCESS, inner COMPLETED | | [`0x01977a7c…f8b`](https://sepolia.basescan.org/tx/0x01977a7c16882b24edeab5197d9ca37165c3fc9bd37fd1c400cdc710db9bbf8b) |
| Role batch: owner signs, broadcaster executes `transfer` | SUCCESS, inner COMPLETED | | [`0xfdd9b281…e086`](https://sepolia.basescan.org/tx/0xfdd9b2811bfa0fcb7a811358b188e7691fc01d09e110f34a181dafc52056e086) |
| **ALLOWED:** governed transfer of 1 token A to the owner | SUCCESS, inner COMPLETED | 478,424 | [`0x9cf523da…aab7`](https://sepolia.basescan.org/tx/0x9cf523da3f2a1436a43a176240781ca02c92cc149f575f08d16e48dec6b6aab7) |
| **REFUSED:** the same call on token B (not whitelisted) | Reverted `TargetNotWhitelisted(0xb692…F7F2, 0xa9059cbb)` | 102,791 | [`0xe4d842c4…bdf4`](https://sepolia.basescan.org/tx/0xe4d842c468bc0d8ede8d2608d9962fff695d60a27718116e45cf1ef4cef0bdf4) |

Checked afterwards on-chain:
- the owner holds 1 token A, and the account 999 token A;
- the account still holds all 1,000 token B.

What we learned:
- **The gate passes,** so ParticleCS stays in. Phase 6 replaces the drill tokens with the Base Sepolia Bunker vault: whitelist only its `swap` and `requestExit`. A call straight to the Uniswap router then gets `TargetNotWhitelisted`, just as here.
- **The mint fits Base Sepolia's per-transaction cap,** using 16,156,001 of 16,777,216.
- **Costs:**
  - the mint cost about 0.0001 ETH;
  - everything else cost about 0.00003 ETH;
  - about 0.00025 ETH is left on the owner and 0.00009 on the broadcaster.
- **Two habits to keep:**
  - **Viem clients must be cast to the SDK's generic `PublicClient`/`WalletClient` types,** because Base's chain types widen viem's.
  - **Check the inner status after every batch,** as the SDK warns.
- **Still to do:** submit the Bloxchain Builder Feedback Form (https://forms.gle/DKkTisEkeEeh7nay7) before submission.
