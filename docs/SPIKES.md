# Spike results

Throwaway tests that check a risky assumption before we build on it. The spike code is in `contracts/src/spike/` and is not part of Doomsday.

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
- **The pool is mispriced.** It priced 1 HBAR ≈ 2.34 USDC, which matches the kickoff kit's "about 48× too high". Drills must run on our own labelled pool (5.4); there's enough HBAR (about 990 left).
- **Refused calls must be sent with a fixed gas limit,** as expected.
