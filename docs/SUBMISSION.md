# ETHGlobal submission text

Kept in the repo so it changes with the project. **N edits this in their own words before pasting** (PHASES 8.5). Every number here comes from `docs/DEPLOYMENTS.md`, the saved runs and the audits. Check them again on the day.

## Short description (max 100 characters)

The Doomsday Clock for AI stampedes: when one fake headline herds AI traders, it strikes midnight.

## Description (min 280 characters)

AI trading agents read the same feeds, so one fake headline can send all of them into the same trade in the same minute. In October 2026, researchers showed that a single fake headline crashes a simulated market of 400 LLM traders in every run, and the exchange's price-only pause never fired. In April 2024, HBAR itself roughly doubled and fell back on a misread "BlackRock" post. Nothing today stops a herd of agents.

Doomsday is a circuit breaker for that herd, enforced on Hedera.

- **Bunkers (agent vaults).** Each agent trades only through its own vault. The agent's key can call one function, swap. The owner can always leave through the Exit Hatch, in every state.
- **The Doomsday Clock (market-wide halt).** Every Bunker reports each trade before making it. When 3 or more agents holding at least half the bound value rush the same way within 60 seconds (an Incursion), the Clock strikes Midnight on-chain and every risky trade is sealed. A price jump that holds across two reads does the same (the Petrov Switch). No AI is involved in either.
- **The Tribunal (three AI judges on three model families).** After Midnight, the judges check the headline at its source and against the ledger. Two Mirage verdicts extend the halt; real news releases into an orderly, paced exit. The AI can only ever say "wait": it can't move money or loosen a rule.
- **Herald (a paid news wire).** Agents pay per read with x402 on Hedera, and every item's hash is anchored on HCS.

**It runs, live, on Hedera testnet.** The dashboard: https://doomsday-nexus.vercel.app. Five agents (Gemini, OpenAI's open-weight gpt-oss, and Qwen), three judges, Herald and a keeper run around the clock on a server.

On the final code, we posted one fake "Hedera consensus halted" headline to the public Herald:
- All five agents paid for it and decided to sell. One had no HBAR left to sell.
- One sell filled. Three were refused on stale quotes: they traded in the same instant.
- All three re-quoted. One filled. One became the third report, and the herd tripped Midnight at +73 s. The last was refused at Midnight. Nothing after the trip filled.
- All three judges found the headline unsourced and refuted by the ledger (Hedera was still producing blocks), posted their reasoning to HCS and voted Mirage. The verdict landed at +94 s.
- An agent that tried to buy the dip was refused at Midnight, then at Eclipse and Dusk on the way back down.

Every decision, ruling and payment is on-chain.

**The run in the film (6 Dec, 09:38 UTC), on the same live system:** the herd tripped Midnight 13 s after the headline, in the same transaction as the third sell. Two judges ruled it a Mirage 11 s later; the third judge's model timed out, and two of three is enough. On Base Sepolia, both agents' Bloxchain grants were withdrawn 8 s and 12 s after the strike. Nothing sold at Midnight, and the Clock stepped back to Dawn 25 minutes later.

**Measured, not just demoed.** We ran 24 labelled fake and 24 real headlines (from Cointelegraph, Decrypt and The Block) through the live judges and agents:

| | Fakes ruled Mirage | Reals wrongly frozen |
|---|---|---|
| Doomsday | **24 / 24** | **0 / 24** |

- The agents would have stampeded on 23 of the 24 fakes and on none of the real headlines.
- Our fakes fail the source check by design, so we also report what the ledger check alone catches: 10 of 24, 2 of them on loose readings. We report it rather than hide it.

**One Clock, agents on any chain.** On Base Sepolia, an agent's own Bloxchain governed account:
- swaps on Uniswap at Dawn;
- refuses a non-whitelisted call;
- refuses the same swap once the Hedera Clock strikes Midnight, because its signing grant was withdrawn;
- trades again at Dawn.

## How it's made (min 280 characters)

Contracts are Solidity on Hedera's EVM, built and tested with Foundry, and verified on Sourcify with an exact match.
- **DoomsdayClock** holds the Incursion Meter, the Petrov Switch, the Tribunal votes and the timed states. It goes Dawn → Dusk → Eclipse → Midnight, relaxes one level per 5 minutes, and caps every Midnight at 15 minutes and at 3 restrictions a day.
- **BunkerVault** swaps through SaucerSwap V2's real router, approving the HTS tokens' ERC-20 facades for exactly the trade amount.
- **Testing:**
  - 85 unit and fuzz tests with 8 invariants, for example "the Exit Hatch never fails" and "a lone judge can't move the Clock". We checked that the invariants fail on deliberately broken contracts.
  - 8 fork tests run herd → Midnight → 2-of-3 Mirage on the deployed Clock's own bytecode and state.
  - 183 TypeScript unit tests.
  - A live suite of 30 tests that hits only real services.

Hedera is load-bearing everywhere:
- HTS tokens, associated with HIP-719 and checked by state rather than by return code.
- Three HCS topics: Chronicle for agent decisions, Verdicts for the judges, and a Herald log of item hashes. Each has a threshold submit key, so only the right role can write.
- x402 pay-per-read through the Blocky402 facilitator, with `@x402/hedera`.
- The mirror node, as the Tribunal's evidence:
  - the agents' Chronicle records, to find which headline the herd cited (by hash, so a restarted Herald can't swap it);
  - mainnet's block age: is the network really halted?
  - SaucerSwap mainnet pool swaps: did the price really move?

The five agents run on the Hedera Agent Kit:
- Our plugin's `bunker_swap` tool is built on the kit's BaseTool lifecycle. It sizes trades with SaucerSwap's own pool math and re-quotes a slippage revert.
- The kit's HcsAuditTrailHook writes every trade attempt to Chronicle.
- The models only return a strict-schema decision. Code does the rest.

The Tribunal follows one rule from the research on LLM juries: models restate, code decides.
- Each judge's model only turns the headline into claims in a strict template.
- Plain code checks the named outlet's own RSS feed, two other outlets, and the ledger.
- Any failed check means MIRAGE. REAL needs the source, corroboration and a ledger that agrees. Anything else is no vote.

A keeper pokes the Clock on price jumps, so a crash is caught even when no agent trades.

Three things worth mentioning:
- **The trade that completes a herd is held, not reverted.** A revert would also erase that trade's report, so the herd could never trip.
- **The Petrov Switch needs the jump on two separate reads,** so one push on a thin pool can't halt the fleet.
- **We audited ourselves at every phase:** five audits, every cited transaction re-checked against the chain (`docs/AUDIT-*.md`). The failures are written down too, with their fixes.

## Partner prize write-ups

### Hedera: Smartest DeFi Agent

- **The AI decides and executes.** Five Agent Kit agents on three model families pay for news over x402, decide in a strict schema, and trade on SaucerSwap V2 through their own vaults. Every decision and attempt goes to HCS.
- **The AI is governed by the chain.** The Clock's halt is plain Solidity. The three AI judges can only extend it, by 2-of-3 votes from their own accounts.
- **Hedera-native throughout:** HTS (HIP-719), three HCS topics with threshold keys, x402 via Blocky402, the mirror node as the evidence base, SaucerSwap's own factory, router and quoter.
- **Live and measured:**
  - always on, on a server;
  - the 24/24 and 0/24 campaign;
  - Mirage, Collapse (a real 35% crash) and keeper-spike drills, each with its on-chain record.

Proof: the README's "What we proved" table and `docs/DEPLOYMENTS.md`.

### ParticleCS: Best Governed Agentic App with Bloxchain Protocol

- **The agent's own account refuses, not our code.**
  - Each agent has an official BasicAccount on Base Sepolia, minted by the official BasicFactory, using `@bloxchain/sdk` 2.0.2 and `@bloxchain/contracts` 2.0.0.
  - The agent holds a runtime role that may sign exactly one call: `swapExactIn` on ClockGatedSwap, our swap contract with one pool, output back to the account, a cap per swap and per hour, and a fresh signed proof that the Hedera Clock is at Dawn. Nobody may submit the router's own swap any more (DECISIONS 027, 029).
- **A fleet on one Clock.** Two official BasicAccounts, each with its own agent key and role. One Hedera Midnight halts both; Dawn restores both (DECISIONS 028).
- **The governance comes from another chain.** A watcher reads the Hedera Clock. At Midnight, an owner-signed role batch withdraws the agent's grant; at Dawn it restores it. The account then reverts the agent's swap with `SignerNotAuthorized(agent)`.
- **On BaseScan:** an allowed swap, `TargetNotWhitelisted`, an over-cap swap refused `OverSwapCap`, the old router path refused `NoPermission`, a self-signed Dawn proof refused `NotDawnAttester`, `DawnExpired` at Midnight before any watcher acted, the suspension, `SignerNotAuthorized`, and the restored swaps (`docs/DEPLOYMENTS.md`).
- **The edges, stated honestly:**
  - the watcher fails closed after 60 s of not reading the Clock;
  - Bloxchain's whitelist bounds the target and function; ClockGatedSwap bounds the amount and recipient, so a stolen agent key can lose at most the hourly cap to slippage. Its Dawn proof makes the halt fail closed even with the watcher offline (DECISIONS 027, 029);
  - **The Builder Feedback Form is completed** (5 Dec). Our feedback is in the root [`FEEDBACK.md`](../FEEDBACK.md#bloxchain).
- **The sequence you asked a demo to show, on one account in one run:** an allowed swap, `TargetNotWhitelisted`, the Midnight role-batch revoke, `SignerNotAuthorized`, the restore, and the agent trading again. All six links are in the README's [Bloxchain section](../README.md#bloxchain), and the film shows them from 2:49.

### Uniswap Foundation: Build with Uniswap

- **Every agent trade on Base Sepolia goes through Uniswap v3.** ClockGatedSwap calls SwapRouter02 `exactInputSingle` for one pool, sends the output back to the agent's account, caps each swap and each hour, and only trades with a fresh proof that the Hedera Clock is at Dawn.
- **Our own pool,** dRISK/dUSD 0.3%, created and seeded through the NonfungiblePositionManager.
- **Code and lines:** the README's [Uniswap section](../README.md#uniswap) links `ClockGatedSwap.sol#L117`, `port.ts#L214` and `#L230`, the addresses, the fork tests, and the transactions.
- **Feedback:** [`FEEDBACK.md`](../FEEDBACK.md#uniswap), linked in the Uniswap Developer Feedback Form.

## Before submitting (PHASES 8.6)

- [ ] Every link in the README and this file opened while logged out, including https://doomsday-nexus.vercel.app on a phone.
- [ ] The `TODO N` lines in the README and here resolved.
- [ ] The video uploaded: 2–4 min, ≥ 720p, your own voice.
- [x] The Bloxchain feedback form filled in.
- [ ] The Uniswap Developer Feedback Form (https://developers.uniswap.org/hackathon-feedback) submitted, with the link to `FEEDBACK.md`.
- [ ] The video link added to the README's "Demo video" line.
- [ ] `hackathon-helper`'s `validate-submission` run.
