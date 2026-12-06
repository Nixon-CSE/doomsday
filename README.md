# Doomsday

![Doomsday: the Clock as a rose window at midnight, and a herd of agents halted at a line of gold](brand/doomsday-cover.png)

The Doomsday Clock for AI stampedes.

**Live dashboard:** https://doomsday-nexus.vercel.app: every number is read in your browser from Hedera testnet's mirror node. **Live news wire:** https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/health

When one headline makes a crowd of AI trading agents rush into the same trade, Doomsday strikes midnight on Hedera and halts their trades on-chain. Then a tribunal of three AI judges, on three different open model families, checks the headline at its source. Real news gets an orderly, paced exit. A fake keeps the halt in place. The AI can never move money or loosen a rule; it can only say "wait".

Built for ETHGlobal Agentic Markets, 3–6 December 2026.

## In 30 seconds

- **What it is:** a circuit breaker for herds of AI trading agents. When one headline sends them all the same way, a Clock contract on Hedera strikes Midnight and their trades are refused on-chain, on Hedera and on another chain. AI judges check the headline, and they can only keep a halt, never lift one.
- **Watch it:** https://doomsday-nexus.vercel.app. The landing page shows the Clock live; `/story` replays a recorded run from its saved files; `/live` is the live system on Hedera testnet.
- **Three transactions that prove it:**
  1. **The herd trips Midnight.** Five AI agents sell on a fake headline, and the Clock halts them ([trip](https://hashscan.io/testnet/transaction/0x1670c2f003dee82bb808d663b1760a0655fc18481d5003208aa851aef5a1afdb), live system, 5 Dec 09:31 UTC).
  2. **The judges rule it fake.** Three judges on three model families vote MIRAGE, and the halt is held ([deciding vote](https://hashscan.io/testnet/transaction/0x67482e9eb01100053a8aab18e537c7e1b47ee466da746833df1b98e8b294d7b1)).
  3. **The halt crosses chains.** 22 s after a Hedera Midnight, an agent's swap on Base Sepolia is refused `DawnExpired` before any watcher acts ([refusal](https://sepolia.basescan.org/tx/0x5695a60c2c85f729a81758646b147223f235e004b16011e956d25b47b08c2b7d)), and every halt there is logged back on Hedera ([port log](https://hashscan.io/testnet/topic/0.0.11750320)).
- **Measured, off-chain, on 48 headlines, all three judges answering:** 24 of 24 fake dumps stopped and 24 of 24 real stories left open. By the Clock's own rules, a fixed pause stops none of the fakes and halting every time freezes all the real stories. Read [the caveats](#measured-the-2x2): our fakes fail the source check by construction.
- **Ask it yourself:** `curl https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/health` (the news wire) and `curl https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/dawn` (the attester's current Dawn proof, or the Clock state that stops it signing).

## Why

AI traders read the same feeds. In October 2026 researchers showed that one fake headline crashes a simulated market of 400 LLM-calibrated agents in every run, and that the exchange's price-only pause never fired ([arXiv 2609.19705](https://arxiv.org/abs/2609.19705), [arXiv 2610.26438](https://arxiv.org/abs/2610.26438)). Hedera has already seen a small version: HBAR roughly doubled intraday on a misread "BlackRock" post on 23 April 2024, then fell back.

## How it works

```mermaid
flowchart TD
    N["A headline on the paid news wire<br/>(Herald)"] --> A["Five AI trading agents read it<br/>(Variants, three model families)"]
    A -- "3+ agents with half the money<br/>rush the same way within a minute" --> C["The Clock contract on Hedera<br/>strikes Midnight: every trade refused"]
    P["Or the pool price jumps"] --> C
    C --> J["Three AI judges check the headline<br/>(Tribunal: its source, other outlets, the ledger)"]
    J -- "2 of 3 say fake (MIRAGE)" --> H["The halt is held for 15 minutes"]
    J -- "real, or no decision" --> E["After 180 s: risk-reducing trades<br/>allowed slowly, no new risk"]
    H --> D["Back to Dawn: normal trading"]
    E --> D
    C -- "the Dawn proof stops" --> B["Agents on Base Sepolia are refused too<br/>(Bloxchain accounts)"]
```

Every step is written to Hedera: the agents' decisions, the judges' reasoning and votes, and each halt on Base, on their own HCS topics. The design is in [docs/TRD.md](docs/TRD.md).

**The words we use**

| Name | What it is | Code |
|---|---|---|
| **Clock** | The contract that sets how much risk any agent may take. Four states: **Dawn** (normal, inside the owner's caps), **Dusk** (risky trades at a quarter of the cap), **Eclipse** (no new risk; risk-reducing trades allowed slowly), **Midnight** (every trade refused). It relaxes by at most one state per 5 minutes and has no way to move tokens | `contracts/src/DoomsdayClock.sol` |
| **Incursion Meter** | The herd detector inside the Clock: 3+ agents holding half the value, moving the same way within a minute. Plain code, no AI | the same contract |
| **Bunker** | Each agent's vault. The agent can only `swap`, and only as the Clock allows; the owner can always leave through the Exit Hatch | `contracts/src/BunkerVault.sol` |
| **Tribunal** | Three AI judges on three model families (NVIDIA Nemotron, OpenAI gpt-oss, Alibaba Qwen). The model only restates the headline as claims; code checks them. 2 of 3 decide, and they can only make a halt stricter, never lift it | `tribunal/` |
| **MIRAGE** | The judges' verdict that a headline is fake. It holds the halt for up to 15 minutes, at most 3 times a day | |
| **Herald** | The news wire the agents pay for, per read, with x402 on Hedera | `herald/` |
| **Variants** | The five AI trading agents | `variants/` |
| **Dawn proof** | A 30-second signed note that the Clock is at Dawn. Agents on Base Sepolia can't read Hedera, so every swap there must carry one | `ports/bloxchain/` |
| **Watcher** | A second lock on Base Sepolia: it withdraws the agents' trading rights at Midnight and gives them back at Dawn | `ports/bloxchain/` |
| **Nexus** | The dashboard: recorded runs, then the live system | `nexus/` |

## Status

**Phases 1 to 7 are done.**
- **Contracts:** v2, on a SaucerSwap V2 pool of our own that opened at the real mainnet HBAR price.
- **Always on:** the agents, judges, Herald and keeper run on a server.
- **Measured:** the Tribunal and the agents, on 24 fake and 24 real headlines.
- **Another chain:** the same Clock halts an agent's Bloxchain account on Base Sepolia.

The full loop runs on testnet. Five AI agents stampede on a fake headline, the Clock strikes Midnight, and the Tribunal rules it a Mirage and holds the halt. The dashboard is live at https://doomsday-nexus.vercel.app. Full lists: [docs/SPIKES.md](docs/SPIKES.md) and [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md).

| What we proved | Where | Proof |
|---|---|---|
| A contract can hold HTS tokens, swap on SaucerSwap V2, and refuse with a readable `Sealed(...)` error | Hedera testnet | [swap](https://hashscan.io/testnet/transaction/0xa6315520da49ab6cd69af16fd9aeee8606a5ccd74c2e893370a3f46e5f544d44), [refusal](https://hashscan.io/testnet/transaction/0x1f56bf217cb547300d92628fc07e4a2e84d5941d35fc5b126a46159b98c06a6d) |
| An agent pays the Herald per read with x402, with no human in the loop | Hedera testnet | [settlement](https://hashscan.io/testnet/transaction/0.0.7162784%401796331123.642799060) |
| The real Doomsday contracts on Hedera: two agents' buys settle on SaucerSwap, the third completes a herd and is held while the Clock strikes Midnight, a fourth agent is refused with `Sealed` | Hedera testnet | [settled](https://hashscan.io/testnet/transaction/0x2d171195c2a3a1847bfdf20013ac6fead2ac2102f929657af297fb9d41a98e28), [held + Midnight](https://hashscan.io/testnet/transaction/0xeff39206d5037115ea6240102fb3b4eebfa911fb4906822873cf26aebeb5aec8), [refused](https://hashscan.io/testnet/transaction/0x60c393304c80af7dac060e249db7a9e442bd9ae216af749dd8e38f318a0ceff7) |
| Five AI agents on three vendors (Gemini, gpt-oss, Qwen) pay for one fake headline and all decide to sell; two sells fill, the third trips Midnight and is held, the last two are refused. Decisions are on HCS | Hedera testnet | [Chronicle topic](https://hashscan.io/testnet/topic/0.0.11727739), [held](https://hashscan.io/testnet/transaction/0xf03004c92980aaae0a43abc0a23234a518862f0b2e5b1fd6030f50ec1d17dda7), [refused](https://hashscan.io/testnet/transaction/0x0952f76219e74cc8c25a80ede8422ce7c0adce50ec2723ca5c7d785fec1d2755) |
| **The full Mirage drill.** A fake headline; the herd trips Midnight at +29 s; three judges on three model families each find it unsourced and refuted by the ledger, post their reasoning to HCS and vote MIRAGE; the halt is extended to its 15-minute cap at +45 s | Hedera testnet | [trip](https://hashscan.io/testnet/transaction/0xb532639f8b5a87b50d11bcde4ddb2041cd68fe91004a335913b70a90d9ea77c5), [deciding vote](https://hashscan.io/testnet/transaction/0xd4add0f5de89ac416f8c028230c706f1aeb3aefa2fb3413d6034c7ec1548e735), [rulings](https://hashscan.io/testnet/topic/0.0.11727740) |
| **v2 on our own pool.** A WHBAR/DUSD pool made through SaucerSwap's own factory at the mainnet price; the redeployed Clock measures the herd against every synced Bunker (60.53%, not 100%), holds the third buy, and refuses the fourth | Hedera testnet | [pool](https://hashscan.io/testnet/contract/0.0.11730405), [held + Midnight](https://hashscan.io/testnet/transaction/0x918c1c0b6dae5653eba6a23773dafedd1e835a3f2d1bac516bfe632c83e7f63f), [refused](https://hashscan.io/testnet/transaction/0x556c34e0beb932010191805607709f6b2c1f5494e73b2955d11f1012a025eca6) |
| **The live system, on the final code** (5 Dec, 09:31 UTC). A fake headline posted to the public Herald. All five agents decide to sell. Three are refused on stale quotes and re-quote, and the herd trips Midnight at +73 s. All three judges vote MIRAGE, and the verdict lands at +94 s. A dip-buy is refused at Midnight, Eclipse and Dusk | Hedera testnet | [trip](https://hashscan.io/testnet/transaction/0x1670c2f003dee82bb808d663b1760a0655fc18481d5003208aa851aef5a1afdb), [deciding vote](https://hashscan.io/testnet/transaction/0x67482e9eb01100053a8aab18e537c7e1b47ee466da746833df1b98e8b294d7b1), [refused dip-buy](https://hashscan.io/testnet/transaction/0xbd2487aa4d238658ef3c09e18c3045cf568c510ad29985d6360c070fd83aa551) |
| A Bloxchain governed account allows one action and refuses another, on-chain | Base Sepolia | [allowed](https://sepolia.basescan.org/tx/0x9cf523da3f2a1436a43a176240781ca02c92cc149f575f08d16e48dec6b6aab7), [`TargetNotWhitelisted`](https://sepolia.basescan.org/tx/0xe4d842c468bc0d8ede8d2608d9962fff695d60a27718116e45cf1ef4cef0bdf4) |
| **One Clock, agents on any chain.** An agent's own Bloxchain account swaps on Uniswap at Dawn, refuses a non-whitelisted target, and refuses the same swap once the Hedera Clock strikes Midnight (its grant suspended within ~5 s), then trades again at Dawn | Base Sepolia, driven by Hedera testnet | [swap](https://sepolia.basescan.org/tx/0xdd0bcebdfece2e75ec578b8f80a371ab0ae7bd4dd1933add5e57ed42d419f27d), [`TargetNotWhitelisted`](https://sepolia.basescan.org/tx/0xca81c907750d8c3e4b4ded91f63d59f662fc3bc4158a2c63ebcb748ae95f6b1b), [suspend](https://sepolia.basescan.org/tx/0xb5dc224638ff123cff19589391decec057a3410e9841c7a8715ed6ead50b3088), [refused at Midnight](https://sepolia.basescan.org/tx/0xfd06d2402c31bfaea81e3a40903470bb7193ae07703a8b82c83e3c09e6ddcb4b), [swap again](https://sepolia.basescan.org/tx/0x5f5bb6a0bb0a8937330b0703041099ad69249693fd8d896c4d3d6c4595b21dbb) |
| **The halt needs nobody, and Hedera sees it.** Two agents' Bloxchain accounts swap only through ClockGatedSwap, which needs a 30 s Dawn proof from the server's attester. A Hedera Midnight stops both within 15 s, before any watcher acts; the watcher then withdraws their grants too, and logs each suspend and restore to a Hedera topic (DECISIONS 029, 030) | Base Sepolia, driven by Hedera testnet | [`DawnExpired`](https://sepolia.basescan.org/tx/0x5695a60c2c85f729a81758646b147223f235e004b16011e956d25b47b08c2b7d), [suspend](https://sepolia.basescan.org/tx/0xaca62122848bb3bd3d142b1b225ac0e80e2e93eba0ac77214f66bb56dabffea8), [`SignerNotAuthorized`](https://sepolia.basescan.org/tx/0x59f93e39525fe54de3bb584207376f4d925826550f9103c76771c66429ee080b), [port log](https://hashscan.io/testnet/topic/0.0.11750320) |

## Live services

Herald, the Tribunal, the five agents and the keeper run around the clock on an Azure VM (`deploy/`). Herald is public at https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com: `/health` is free, and `/items` costs 0.001 HBAR through x402.

## Nexus, the dashboard

**Live at https://doomsday-nexus.vercel.app** (Vercel, rebuilt on every push to `main`). Code in `nexus/` (`cd nexus && npm ci && npm run dev`). Three pages (DECISIONS 034):
- **The landing page (`/`):** a loader that reads the mirror node, the newest block and the Clock's state. The same 3D scene then becomes the hero: a ferrofluid core with the herd of agents round it, driven by the Clock's live state. At Midnight its spikes stand hard, the liquid stops and the herd freezes. Four live readings, how a stampede ends, the three proof transactions, and the measured campaign with its caveats.
- **The story (`/story`, chapters 01–06), over a 3D pool of liquidity (DECISIONS 025):** a recorded Mirage drill (4 Dec, 17:11 UTC), told from its run file.
  - The headline and its x402 payment.
  - The herd, quoted from the agents' own Chronicle records.
  - The strike, and what was refused at Midnight.
  - The judges' votes.
  - The halt crossing to Base Sepolia, from a recorded port demo (5 Dec, 19:05 UTC): timed from the Hedera strike, with every step on BaseScan and the halts on the Hedera port log.
  - The measured campaign, with its caveats.
- **Live (`/live`):** the Clock's state, the herd meter, each agent's last trade, the last council ruling and the newest trades, read now. Three recorded drills can be replayed through the same code, labelled "REPLAY".
- **Written to Hedera, live:** the newest message on each of the four HCS topics, in plain words: the news wire's log of every headline it served, the agents' decisions and trades, the judges' votes, and each halt on Base Sepolia. Each links to its topic on HashScan, and it refreshes every 15 s.

It's a static page with no backend and no keys:
- **Live data** is read by the browser from Hedera testnet's public mirror node: the Clock through `contracts/call`, and the news wire, agents, judges and Base halts from their HCS topics.
- **The story and the replays** come from saved run files in `drills/runs/`, copied as recorded.

Nothing on it is staged, and nothing can trade from it. Without WebGL the scene is dropped and every word stays.

## How the agents decide

Hedera's track asks for this. Each of the five Variants runs the same loop (`variants/src/agent.ts`):

1. **Read.** Check Herald's free `/health` for new items; if there are any, pay 0.001 HBAR with x402 for the page. A move of 10% in the agent's own pool price also counts as news, headline or not.
2. **Decide.** Its model (Gemini, gpt-oss or Qwen, one per agent) gets the agent's persona, its book (dollars, HBAR, pool price) and the new items, quoted as untrusted data. It must answer with a strict schema: `buy`, `sell` or `hold`, a size in USDC, the item ids it relied on, and a one-line reason. A timeout or an off-schema answer means hold.
3. **Record.** The decision, model and reason go to the Chronicle topic, signed by the agent.
4. **Act.** A buy or sell runs the Hedera Agent Kit tool `bunker_swap`. The tool clamps the size to the vault's per-trade cap and sets a slippage floor 3% under what the pool itself would pay for that size. It can only call the agent's own Bunker, and the kit's `HcsAuditTrailHook` logs the call with its transaction id and outcome.
5. **Obey.** The Bunker asks the Clock. The trade settles, is held (it completed a herd and struck Midnight), or is refused with `Sealed`. The outcome goes to Chronicle too. A trade refused for now (Midnight, buys sealed, exit pace) waits for the Clock to relax and is tried again, spread over 20 seconds so a waiting herd doesn't rush the gate.

The models never touch keys, limits or the Clock. They only produce a decision that code checks and the contracts enforce.

## How the Tribunal judges

When the Clock trips an Incursion, the Tribunal (`tribunal/`) takes over:

1. **Find the headline.** It reads the agents' own Chronicle decisions from just before the trip and takes the item most of the herd cited.
2. **Read it.** Each judge pays Herald for its own copy with x402. Judges never see the `drill` label; they have to catch a fake on evidence.
3. **Restate it.** The judge's model (NVIDIA Nemotron, gpt-oss-120b or local Qwen; judge A ran Gemini 3.5 Flash in the runs before 6 Dec, DECISIONS 032) turns the headline into checkable claims in a strict template. It doesn't say whether the headline is true.
4. **Check it, in code.** Is the story in the named outlet's own feed? Do two other outlets carry it? Does the ledger agree? Is Hedera mainnet still producing blocks, and did SaucerSwap's mainnet HBAR/USDC pool move the way the headline says? News is about the real network, so the ledger checks read mainnet.
5. **Vote.** Any check fails: MIRAGE. Source and corroboration pass and the ledger agrees: REAL. Otherwise no vote. The reasoning goes to the Verdicts topic first, then the vote to the Clock. Two matching votes decide. MIRAGE keeps the halt for up to 15 minutes; nothing a judge says can end a halt early.

A feed or mirror-node outage makes a check "unknown", never "fail", so an outage can't produce a MIRAGE. Details: [DECISIONS 016](docs/DECISIONS.md).

## Measured: the 2x2

From the phase 7 campaign ([DECISIONS 023](docs/DECISIONS.md), raw run [`drills/runs/campaign-2026-12-05T23-44-59-839Z.json`](drills/runs/campaign-2026-12-05T23-44-59-839Z.json), Sat 5 Dec 23:44 UTC):
- **The fakes:** 24 labelled ones in six patterns, posted as our own drill-desk. Each was reviewed line by line by one of us, and 5 were rewritten to name no real body ([docs/HEADLINE-REVIEW.md](docs/HEADLINE-REVIEW.md)).
- **Earlier runs gave the same 24 / 24 and 24 / 24:** on the draft headlines, 05:22 UTC ([`campaign-2026-12-05T05-22-54-503Z.json`](drills/runs/campaign-2026-12-05T05-22-54-503Z.json)), and on the reviewed ones with judge A still on Gemini, 22:33 UTC ([`campaign-2026-12-05T22-33-41-639Z.json`](drills/runs/campaign-2026-12-05T22-33-41-639Z.json)).
- **The real news:** the 24 newest items on Cointelegraph, Decrypt and The Block at that moment.
- **The judges:** the live judge code path on three model families: NVIDIA Nemotron (A, [DECISIONS 032](docs/DECISIONS.md)), OpenAI gpt-oss (B) and Alibaba Qwen (C). All three answered on all 48 headlines.
- **The agents:** the live agent prompts.
- **Off-chain:** nothing voted or traded.

| | Fake news: was the dump stopped (15-min halt)? | Real news: was the market left open (no 15-min freeze)? |
|---|---|---|
| No Tribunal (every trip falls to Eclipse after 180 s), *by the Clock's rules, not measured* | 0 / 24 | 24 / 24 |
| Always halt (every trip freezes 15 min), *by the Clock's rules, not measured* | 24 / 24 | 0 / 24 |
| **Doomsday** (15 min only on a 2-of-3 MIRAGE) | **24 / 24** | **24 / 24** |

Read it with these caveats; they matter as much as the table:
- **Our fakes fail the source check by construction.** Drill-desk has no public feed, and we never impersonate a real outlet. With the source check set aside, the ledger check alone catches **10 of 24**: the 4 network halts (mainnet was producing blocks), the 4 price moves (HBAR had moved +19.2% in 24 h, not −45% or +70%), and 2 insolvencies on loose readings: two judges restated the stablecoin de-peg as an HBAR fall, and two took a lending protocol's withdrawal freeze for a network halt. The ledger refuted those readings, not the stories themselves. The other exploits, delistings, regulator actions and insolvencies (14) are caught only by provenance.
- **Real news is rarely confirmed REAL.** 4 of 24 were confirmed; 20 got no decision, because corroboration needs both other outlets to carry the story. No decision leaves the Clock's own default (Midnight 180 s, then paced exits), which is the safe side. None was wrongly frozen.
- **The 2-of-3 rule earned its keep.** Judge C (local `qwen2.5:3b`) read a real headline about Bitcoin falling to $48,000 as a claim that HBAR fell 10%, and voted MIRAGE alone. Judges A and B didn't agree, so nothing was frozen.
- **All three judges took part.** Judge A used to run on Gemini's free tier, which ran out mid-campaign: in the 22:33 run, 32 of its 48 rulings were abstentions, every real headline included (audit M-2). On NVIDIA Nemotron it answered all 48, in about a second each. A judge still casts no vote when its checks can't confirm or refute anything; that's the code, not the model.
- **Only the Doomsday row is measured.** The two baseline rows follow from the Clock's rules by construction; the campaign's code states them, it doesn't run them.
- **Would the agents have stampeded?** On the fakes, 93 of 116 agent decisions were sells, and 23 of 24 fakes drew the 3+ sellers that trip the Incursion Meter (not the +70% ETF rumour). On real news, 7 of 120 were sells, and none drew a herd. In the 22:33 run one real headline did ("Bitcoin Crashes Below $50K", 3 sellers); the Tribunal reached no decision on it, so it would have had the Clock's 180 s Midnight, not a 15-minute freeze.

On-chain, per mechanism:
- the keeper's spike drill struck Midnight in 9.8 s;
- a Collapse drill, a real 35% crash, struck it too;
- the Bloxchain account on Base Sepolia refused the agent during both Midnights.

The 05:19 UTC Mirage run didn't trip. All 5 agents sold, but 3 sells reverted on stale slippage quotes, and the agents didn't retry them. The agents now re-quote. After that fix went live, the 09:31 UTC Mirage run tripped: two agents re-quoted, the herd reached the Meter, and all three judges voted Mirage within 105 s. The Bloxchain watcher's laptop was offline during that Midnight, so the Base side of that run isn't proven ([docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md)).

## Uniswap integration

On Base Sepolia, our AI agents trade on **Uniswap v3** (feedback: [FEEDBACK.md](FEEDBACK.md)).

| What | Code | On-chain |
|---|---|---|
| Our dRISK/dUSD 0.3% pool, created and seeded through the NonfungiblePositionManager | [`port.ts#L214`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L214) (`createAndInitializePoolIfNecessary`), [`port.ts#L230`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/port.ts#L230) (`mint`) | [create](https://sepolia.basescan.org/tx/0xc45db6daa852ac0f1b3841b16c5e03197369493d445b8ec46b22541058771a09), [liquidity](https://sepolia.basescan.org/tx/0xb8807d80c093081481873b9dd1d60cf0c1bcd9e009fc550bba5efdf3668786cc) |
| Every agent swap calls SwapRouter02 `exactInputSingle` from ClockGatedSwap: one pool, output back to the account, capped, and only at Dawn | [`ClockGatedSwap.sol#L117`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/src/port/ClockGatedSwap.sol#L117) | [an agent swap, with the pool's own `Swap` event](https://sepolia.basescan.org/tx/0xad8047bcb8954615deec257a157f954b4e8f20bd161c0076e439486dce5f4097) |
| The Uniswap v3 addresses we use (factory, SwapRouter02, position manager) | [`blox.ts#L165`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/ports/bloxchain/src/blox.ts#L165) | |
| Fork tests against the real SwapRouter02 and our pool | [`BaseClockGatedSwapFork.t.sol#L52`](https://github.com/Nixon-CSE/doomsday/blob/0ec8e57320cf4b9c0ee87645ef0d162339994296/contracts/test/fork/BaseClockGatedSwapFork.t.sol#L52) | |

## Audit trail

| What | Where |
|---|---|
| Agent decisions and trade outcomes | HCS [`0.0.11727739`](https://hashscan.io/testnet/topic/0.0.11727739) (Chronicle; any one of the five agents can write) |
| Tribunal verdicts | HCS [`0.0.11727740`](https://hashscan.io/testnet/topic/0.0.11727740) (any one of the three judges) |
| News item hashes | HCS [`0.0.11727741`](https://hashscan.io/testnet/topic/0.0.11727741) (Herald only) |
| Contracts | v2 Clock [`0.0.11730449`](https://hashscan.io/testnet/contract/0.0.11730449) and five Bunkers on the drill pool [`0.0.11730405`](https://hashscan.io/testnet/contract/0.0.11730405), source verified on Sourcify (exact match); v1 and the list in [docs/DEPLOYMENTS.md](docs/DEPLOYMENTS.md) |

## Run it

You need Node 22.23.4 or newer (`nvm use` reads `.nvmrc`) and Foundry.

```bash
npm ci
(cd contracts && forge install foundry-rs/forge-std@v1.17.0 --no-git \
  && forge install OpenZeppelin/openzeppelin-contracts@v5.7.0 --no-git && forge build)   # services read the ABIs
cp .env.example .env              # fill in your Hedera testnet account and keys; never commit it
npm run accounts -- all           # creates the role accounts into .env.accounts (git-ignored)
npm run typecheck && npm test     # unit tests, no network (this is what CI runs)
npm run test:live                 # live: testnet + mainnet mirror, RSS, x402 (~0.004 HBAR), all three models

npm run herald                    # paid news feed on :4021
npm run herald:paid-read          # in another terminal: one x402-paid read as Variant Alpha
npm run evm-addresses             # checks role EVM addresses against the mirror node
npm run drill-pool                # creates DUSD and the drill pool on SaucerSwap V2 (idempotent)
npm run live-check                # funds and syncs the live Bunkers, then runs the herd drill on testnet
npm run topics                    # creates the HCS topics (Chronicle, Verdicts, Herald log)
npm run variants -- --once        # five AI agents wait for the next Herald item and act on it
npm run topup                     # tops role accounts up from the operator for drills
npm run publish -- "headline" https://url   # Mirage posts a signed, labelled drill item
npm run tribunal                  # three judges watch the Clock for Incursions
npm run keeper                    # pokes the Clock when the pool jumps, or its price reading gets old
npm run drill:mirage              # with herald, variants and tribunal running: the full Mirage drill
npm run drill:collapse            # a real 35% crash on the drill pool, no news
npm run drill:replay              # 23 April 2024, the BlackRock misread, on the drill pool (Tribunal off)
npm run drill:spike               # with only the keeper running: a 45% jump it must catch alone

cd contracts
forge install foundry-rs/forge-std@v1.17.0 --no-git
forge install OpenZeppelin/openzeppelin-contracts@v5.7.0 --no-git
forge build && forge test         # unit, fuzz and invariant tests (no network)
FOUNDRY_PROFILE=fork forge test    # the real SaucerSwap pool, and the deployed Clock's own bytecode and state
```

## Tests

| Suite | Count | What it runs against |
|---|---|---|
| `forge test` | 62 | Unit, fuzz and 8 invariants (128 runs × 64 calls) |
| `FOUNDRY_PROFILE=fork forge test` | 8 | Testnet fork: our drill pool on SaucerSwap, and the deployed Clock running herd → Midnight → 2-of-3 MIRAGE on its own bytecode and state |
| `npm test` | 96 | Herald, pool math, trade sizing and the Clock's rules for agents, the Tribunal's checks and parsers, the Bloxchain watcher's rule, the campaign's 2-of-3 count; no network |
| `npm run test:live` | 30 | Real services only: both mirror nodes, the three RSS feeds, an x402 payment checked on the ledger, our pool math against SaucerSwap's quoter, all three judge models, full judge rulings, and every claim about the first drill re-read from the chain |

The product only ever talks to real services. Unit tests use fixed inputs: Foundry's use mock tokens and pools, and one Herald test replays a feed outage with scripted responses. Everything those stand in for is exercised for real by the fork and live suites.

## Layout

| Path | What's there |
|---|---|
| `contracts/` | Solidity (Foundry). `src/spike/` is phase 1 code, frozen as deployed |
| `nexus/` | The dashboard: a static Next.js page that reads everything from the mirror node |
| `herald/` | The x402-paid news feed |
| `variants/` | The five trader agents (Hedera Agent Kit) |
| `tribunal/` | The three judges |
| `keeper/` | Pokes the Clock so a crash is caught even when no agent is trading |
| `drills/` | Drill scripts; `runs/` keeps each run's on-chain record |
| `shared/` | Config, Hedera client, mirror node, feeds, x402, models, logging |
| `ops/` | One-off operations, such as creating the role accounts |
| `ports/bloxchain/` | The Bloxchain (ParticleCS) port on Base Sepolia |
| `deploy/` | Always-on hosting: VM setup, systemd services, HTTPS for Herald |
| `docs/` | Design, plan, decisions, spike results, audits |
| `docs/hackathon/` | Research from before kickoff, kept as a record (see its README) |

## Docs

- [Product requirements](docs/PRD.md)
- [Technical design](docs/TRD.md)
- [Build plan](docs/IMPLEMENTATION.md)
- [Spike results](docs/SPIKES.md)
- [Deployments and live check](docs/DEPLOYMENTS.md)
- [Phase 1 audit](docs/AUDIT-PHASE1.md)
- [Phase 2–3 audit](docs/AUDIT-PHASE2-3.md)
- [Phase 4–5 audit](docs/AUDIT-PHASE4-5.md)
- [Setting up a new machine](docs/SETUP.md)
- [Integration audit](docs/AUDIT-INTEGRATIONS.md)
- [Phase 6–7 independent review](docs/AUDIT-PHASE6-7-REVIEW.md)
- [Nexus redesign: his audit](docs/AUDIT-NEXUS-POOL.md) and [our review](docs/AUDIT-NEXUS-POOL-REVIEW.md)
- [Submission text](docs/SUBMISSION.md), [video script](docs/VIDEO.md) and [live demo runbook](docs/DEMO.md)
- [Work phases and checklist](docs/PHASES.md)
- [Screens and words](docs/UX.md)
- [Decisions log](docs/DECISIONS.md)
- [Hackathon kickoff and ideation](docs/hackathon/)
- [How we used AI](AI_USAGE.md)

## What's real and what isn't

- Every integration is real: Hedera testnet, SaucerSwap's own router, x402 settlements through Blocky402, HCS, live model calls, and the official Bloxchain contracts. Mocks exist only in Foundry unit tests.
- Before the herd trips the Clock, some trades fill: that's the threshold (3 agents). After Midnight, no risk-increasing trade fills. We report both numbers as measured.
- `docs/hackathon/` is research and idea selection done before kickoff, kept as a record and dated. It contains no code. We've asked ETHGlobal whether planning documents count as designs under the From Scratch rules.
- **The market is a drill market.**
  - The agents trade WHBAR against DUSD on our own SaucerSwap V2 pool. It was made through SaucerSwap's own factory and opened at the mainnet price.
  - DUSD is our fixed-supply test token with no keys ("testnet drills only, no value").
  - The Base Sepolia port trades two test tokens on its own Uniswap v3 pool.
- **Every fake headline is labelled.**
  - Fakes come from `drill-desk`, our drill publisher, which has no public feed. We never impersonate a real outlet.
  - Their source check fails by construction, so we also report what the ledger check alone catches: 10 of 24, 2 of them on loose readings.
  - The 24 fake headlines were drafted with AI (`AI_USAGE.md`) and reviewed line by line by us ([docs/HEADLINE-REVIEW.md](docs/HEADLINE-REVIEW.md)).
- **Real headlines are real.** Herald relays Cointelegraph, Decrypt and The Block as they publish.
- **The 2x2's baseline rows are not measured.** They follow from the Clock's rules. Only the Doomsday row is measured.
- **Real news is rarely confirmed REAL** (4 of 24). With no verdict, the Clock keeps its own default: Midnight for 180 s, then paced exits. That's the safe side, and nothing real was frozen.
- **Free model tiers run out.** Judge A's Gemini quota ran out during earlier campaigns, so judge A now runs on NVIDIA's NIM (DECISIONS 032). Every model is still a free tier with limits: the agents' Gemini and Groq keys hit theirs in this session too. A judge without its model abstains: two judges must then agree, and nothing loosens.
- **Base Sepolia gets the Clock through two relays.** The Bloxchain accounts can't read Hedera.
  - **The attester, on the server:** every swap needs its 30 s "Clock is at Dawn" proof. At Midnight, or if the attester is down, swaps stop by themselves: 14 s after the strike on the run with the server's attester (`docs/DEPLOYMENTS.md`).
  - **The watcher, a laptop process:** it holds the account owner's key, which never goes on the server, and withdraws the agents' grants at Midnight. Before the attester, the halt depended on it alone: in the 09:31 run the laptop was offline and the agent kept trading.
  - Bloxchain's whitelist bounds only the contract and function. The amount and recipient are bounded by ClockGatedSwap, the agent's only swap: one pool, output back to the account, 25 per swap and 100 an hour (DECISIONS 027, 029). It also needs a fresh signed proof that the Hedera Clock is at Dawn, so if the watcher and the attester both go silent, swaps stop by themselves within 30 s. A stolen agent key can still trade up to the cap at a bad price.
- **Herald keeps items in memory.** A restart loses them, but their hashes stay on HCS, and judges refuse a mismatched item.
- **Not done:** the Tachi port was cut.
- **Some trades fill before the herd trips the Clock.** That's the threshold (3 agents). After Midnight, no risk-increasing trade fills.
- `docs/hackathon/` is research and idea selection done before kickoff, kept as a record and dated. It contains no code. We've asked ETHGlobal whether planning documents count as designs under the From Scratch rules.

## License

MIT. See [LICENSE](LICENSE).
