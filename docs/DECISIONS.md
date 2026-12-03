# Decisions log

Short records of choices we made and why, newest first. If we change one, we add a new entry instead of editing the old one.

### 010 · Spike contracts are frozen as deployed (4 Dec)

`contracts/src/spike/` holds the exact source of the contracts we deployed in phase 1, so anyone can match it against the bytecode on HashScan and BaseScan. We don't reformat or "fix" them; `foundry.toml` keeps them out of `forge fmt` and lint. Doomsday's real contracts live elsewhere and follow the full standard.

### 009 · Base Sepolia for the Bloxchain port (4 Dec)

The official BasicAccount mint used 16,156,001 of Base Sepolia's 16,777,216 per-transaction gas cap. It fits, and 2-second blocks suit a live demo. Sepolia stays the fallback (same addresses; it's a config change) if a later mint fails twice.

### 008 · Toolchain pins (4 Dec)

- `@hiero-ledger/sdk` is pinned to 2.90.1, the version `@x402/hedera` 2.33.0 depends on, so there is one SDK copy and one `PrivateKey` class.
- `.npmrc` sets `legacy-peer-deps=true` because npm 10.8 crashes resolving `@x402/paywall`'s peer set. Peers we need are listed explicitly instead.
- Tests use Node's built-in runner (`node:test` via `tsx`), because Vitest 5 needs Node 22 and we run Node 20.
- `ws` is overridden to 8.23.1, which clears all seven `npm audit` advisories (four high) that came in through viem and ethers.
- Exact versions only (`save-exact`).

### 007 · Hosted Blocky402 as the x402 facilitator (4 Dec)

Blocky402's hosted testnet settles Hedera x402 payments with no API key, and its fee payer (`0.0.7162784`) pays the network fee. Agents pay exactly the price, and Herald holds no private key at all (it only names its account as `payTo`). We don't self-host. If Blocky402 is down, x402.org's facilitator (fee payer `0.0.9185802`) is the fallback; it's one environment variable.

### 006 · Scaffold HBAR: borrow the UI parts, keep our own layout (4 Dec)

Scaffold HBAR generates a `packages/foundry` + `packages/nextjs` monorepo, needs Node 22.23.4 or newer, and uses Yarn. Our docs already set the layout (`contracts/`, `herald/`, `variants/`, `tribunal/`, `nexus/`), and the services run on Node 20. Moving to the generated layout at H4 costs time and adds a lot of template code that we'd have to mark as not ours under the From Scratch rules. So we keep our layout and use only the Scaffold UI React packages (`@scaffold-hbar-ui/components`, `/hooks`) in Nexus, for addresses, balances and HBAR formatting. If Nexus slips, we revisit this.

### 005 · Variants run on the Hedera Agent Kit (4 Dec)

The five trader agents use `@hashgraph/hedera-agent-kit` v4 through its Vercel AI SDK toolkit, which works with Gemini, Groq and Ollama. Three parts of the kit fit Doomsday directly:
- **A Doomsday plugin.** One tool, `bunker_swap`, calls the agent's BunkerVault. This is the only trade tool the agent gets.
- **A policy.** It refuses any tool call that would reach a DEX router directly. This is the off-chain twin of the on-chain rule.
- **The kit's HCS audit-trail hook.** It writes every agent action to the Chronicle topic.

This makes Doomsday something any Agent Kit agent can drop in, which the PRD names as a target user. The contracts still enforce everything on their own; the kit layer is convenience and evidence, not the trust boundary.

### 004 · Free and open models only (4 Dec)

We don't have paid API keys. The Tribunal and the Variants run on the Gemini free tier, Groq's free tier (open-weight Llama or Qwen) and a local open model through Ollama. Three families keep the judges independent, which matters more than model size here. The cost is weaker claim extraction from the small local model; that's acceptable because the actual checks are code.

### 003 · Sponsors: Hedera, then Bloxchain, then Tachi (3 Dec)

Hedera's Smartest DeFi Agent track is the main target, because every extra point it lists is part of the product. Bloxchain's brief describes our Bunker almost exactly, so it's second. Tachi's guarded-DeFi idea fits too, but it needs a slim contract on a non-standard chain, so it's third and cut first. We dropped ENS (our use was narrow) and Uniswap (not on Hedera).

### 002 · The AI can only tighten (2 Dec)

The Incursion Meter and the Petrov Switch work without any model. Tribunal votes can extend a halt or raise the state, never relax it. This keeps the model outside the trust boundary, and it's tested as an invariant.

### 001 · Pace real exits instead of blocking them (2 Dec)

When news is real, everyone gets the same small exit allowance every five minutes instead of a freeze. A long freeze during a real crash traps people. The SEC removed money-market fund gates in 2023 for the same reason.
