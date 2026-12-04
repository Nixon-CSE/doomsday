# Deployments

## Hedera testnet (Fri 4 Dec 2026, ~13:00 IST, H14)

Deployed with `contracts/script/Deploy.s.sol` from the operator `0.0.11700509`. The addresses are in `contracts/deployments/hedera-testnet.json`.

| Contract | Hedera ID | EVM address | Agent |
|---|---|---|---|
| DoomsdayClock | `0.0.11724790` | `0xCc2d809826675dE357834E8F333D3622D4686335` | judges: Judge A/B/C accounts |
| Bunker (Variant Alpha) | `0.0.11724791` | `0x31Eb1Dbd3224f197E03Ff67ebED4EF0d6bF414EA` | `0.0.11718839` |
| Bunker (Variant Beta) | `0.0.11724795` | `0x483c188bf394bBF1e16582965167A0867ad90836` | `0.0.11718845` |
| Bunker (Variant Gamma) | `0.0.11724798` | `0x1A1Af255ea262c976A52EEd8B80643eA6968E7bf` | `0.0.11718846` |
| Bunker (Variant Delta) | `0.0.11724800` | `0x9D8B7Da7F03CA56C67880B124672a465847A6aa4` | `0.0.11718849` |
| Bunker (Variant Epsilon) | `0.0.11724802` | `0xDee57876226d6B9968273573d305C96c606F54C7` | `0.0.11718852` |

**Wiring:**
- the real SaucerSwap V2 router `0.0.1414040` and USDC/WHBAR pool `0.0.9283328`;
- USDC `0.0.5449`, WHBAR `0.0.15058`.

**Caps:** 2 USDC per trade, 6 USDC per day. The thresholds match the tests: herd of 3 holding ≥50% within 60 s, 180 s pending, and so on.

**This pool is mispriced** (1 HBAR ≈ $2.32). Drills move to our own labelled pool at PHASES 5.4, with a redeploy.

## Live check (PHASES 2.7)

`npm run live-check` runs the whole sequence with the real agent keys and real SaucerSwap liquidity. Each run is saved in `contracts/deployments/live-check-*.json`.

**Funding:**
- The operator bought USDC with 30 HBAR on SaucerSwap ([`0xb68d14e7…a62a`](https://hashscan.io/testnet/transaction/0xb68d14e73a7dc0624e0cdf85d0b7255cb04e6ae59a56637896ca3083cfa5a62a)).
- It associated each Bunker with USDC and WHBAR (HIP-719) and funded each with 6 USDC.

**The herd drill:**

| Step | Result | Tx |
|---|---|---|
| poke the clock (fresh price anchor) | success | [`0x1b6ee6c2…a8f3`](https://hashscan.io/testnet/transaction/0x1b6ee6c25d2fb319df5321517df14be0b4a59f6bbe01eb27addccb9ce381a8f3) |
| VARIANT_ALPHA buys 1 USDC of HBAR | success | [`0x2d171195…8e28`](https://hashscan.io/testnet/transaction/0x2d171195c2a3a1847bfdf20013ac6fead2ac2102f929657af297fb9d41a98e28) |
| VARIANT_BETA buys 1 USDC of HBAR | success | [`0x15078541…d681`](https://hashscan.io/testnet/transaction/0x150785410baa95bd305f47e66f1bba378b469f7a2d6ef4c36053ecda6a21d681) |
| VARIANT_GAMMA buys 1 USDC of HBAR | success | [`0xeff39206…aec8`](https://hashscan.io/testnet/transaction/0xeff39206d5037115ea6240102fb3b4eebfa911fb4906822873cf26aebeb5aec8) |
| VARIANT_DELTA buys 1 USDC of HBAR | reverted | [`0x60c39330…eff7`](https://hashscan.io/testnet/transaction/0x60c393304c80af7dac060e249db7a9e442bd9ae216af749dd8e38f318a0ceff7) |

**What happened:**
- Alpha and Beta's buys settled on SaucerSwap (1 USDC → ~0.432 HBAR each, Clock at Dawn).
- Gamma's buy completed the herd. The Clock emitted `IncursionTripped(1, Increase, herd 3)` and struck Midnight. The vault emitted `Held` and moved no tokens, and the transaction succeeded, so the halt stayed.
- Delta, in a separate transaction from another vault, was refused: `Sealed(Midnight, relaxesAt, Midnight)`, `CONTRACT_REVERT_EXECUTED` on the mirror node.

**Known gap (PHASES 2.8):** the herd share read 100% because the Clock only learns a vault's value when that vault trades, so Delta and Epsilon still counted as zero. The true share was 60%, so the trip was right, but the number isn't. A `sync()` that registers holdings without trading lands with the 5.4 redeploy.
