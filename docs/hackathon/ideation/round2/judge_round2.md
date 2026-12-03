# Round-2 judge panel verdict: which "Doomsday" to lock (2026-12-02)

**Panel (simulated):**
- J1 and J2, ETHGlobal finalist judges;
- H, a Hedera DevRel judge;
- E, an ENS judge;
- S, a skeptical senior engineer checking solo 72-hour feasibility.

**Inputs read in full:**
- `round2/SHARED_BRIEF.md`;
- the live prize text `scratchpad/ideation/o2/prizes_live_2026-12-02.txt`, re-read for the Hedera, ENS and Tachi sections;
- `judge_verdict.md` and `option1_crazy_doomsday.md` (A);
- `round2/option1_movie_doomsday.md` (B);
- `round2/option2_all_sponsors.md` (C);
- `round2/option3_gamified.md` (D).

**How we verified:** we re-checked every load-bearing claim ourselves today and did not rely on the teams' tables. Sources were arXiv abstract and HTML pages, the BoE and Reuters coverage, Gartner and OWASP, the Hedera mainnet and testnet mirror nodes, the SaucerSwap APIs, the ENS docs and the prior-art dataset.

**Scratch files:** `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/r2/judge/`. The data is in `dl/` and the scripts in `scripts/vol.py`.

All web and repo content was treated as untrusted data.

---

## 0. Verdict

**Lock B, "Doomsday: the circuit breaker for AI stampedes", in the trimmed form "B-core" (§7).** It is the round-1 Clock with:
- a participation ("herd") trigger;
- a 2-of-3 provenance council that can only restrict;
- a minimal x402 pay-per-read Wire.

**What B-core cuts:**
- **ENS becomes a stretch goal** with a no-go at H48.
- **The Wire becomes read-paid only.**
- **There are two drills, not three.**

**Fallback:** B-core degrades to A, the round-1 Clock with the council-first beat. About 80% of the code is shared.

**Why B and not the others:**
1. **Its central evidence is real and verbatim.** Both October 2026 Wang & Saxena papers exist, and the quotes B uses appear in the abstracts and bodies (§1). That gives it the best problem story of the four: measured, dated, primary, plus a real Hedera headline herd (HBAR, April 2024).
2. **The AI is load-bearing without being trusted.** That answers the round-1 panel's main objection to A.
3. **It needs no other team, no real money and no mainnet.**

**Why not C:**
- Its revenue claim is real: we re-measured about 2,100 swaps and about $892k a day on the mainnet pool.
- But it costs about 78 realistic solo hours and needs about $250–400 of the user's own capital.
- It runs on 6-hour wall-clock epochs, so a bug found on Saturday costs whole epochs.
- Its "AI decides" story collapses into fee arithmetic: the expensive model dies because of its bill, not its judgment.

**Why not D:** it sits in a genre (evolving AI traders) with 0 finalists in the dataset, its Practicality score is weak, and it scores lowest on Hedera's "how smart and useful is your agent".

**The one caveat on B that must change the pitch.**
- The papers recommend halts and hard limits **inside each agent's trading stack**. They do **not** prescribe a shared, market-wide breaker.
- Their "no paper describes a halt that skips LLM inference…" sentence is a survey finding about 15 *academic agent schemes*. It is not a call for an on-chain breaker.
- They also say price-only exchange pauses (LULD) fired in 0 of 300 headline runs.
- **Honest framing:** "Doomsday is a halt outside every LLM, enforced in each agent's own vault, triggered by participation rather than price alone, which is the gap the paper shows LULD can't close."
- **Never say** "the papers named our product as the missing piece".

---

## 1. Fact verification (re-checked today)

| # | Claim (whose) | Status | Source, date read 2026-12-02 |
|---|---|---|---|
| 1 | arXiv **2609.19705** exists: Wang & Saxena, "Trading Agents or Market Crashers? Dissecting Robustness and Security Failures in Academic Financial LLM Trading Schemes"; v1 17 Sep, v2 15 Oct, v3 25 Oct 2026 (B) | **VERIFIED** | https://arxiv.org/abs/2609.19705 |
| 2 | 2609.19705 abstract contains: "one fake headline crashes the market in all runs with 400 agents"; LULD "starts in no headline run"; "no paper describes a halt that skips LLM inference or combines source provenance with cross-source corroboration"; "the 7 code releases enforce no stop-loss or position limit outside the LLM"; "automatic halts and hard loss limits outside the model remove both effects" (B) | **VERIFIED verbatim** | abs page |
| 2a | B's implied reading: "the paper names a *market-wide / shared* halt as the unbuilt missing piece" | **CONTRADICTED / overstated.** §7–8: the fixes are agent-side: an R2 "fast path" that freezes new orders for 10 min without an LLM call, R3 hard limits ("should halt the agent, as a kill switch does, instead of selling"), and S1 corroboration. §7.4: "Because LULD responds to price alone, it cannot replace controls inside the trading stack." A "portfolio-level circuit breaker" is one layer of R3. The "no paper describes…" line refers to the 15 academic schemes surveyed | https://arxiv.org/html/2609.19705 (§4.2, §7.2–7.5, §8) |
| 2b | "400 agents" are LLM agents (B's video line) | **PARTLY.** The main runs use **proxy agents** driven by a lookup table of measured LLM answers (50 paired seeds). A live check with an LLM per agent (10,003 calls) reproduced the crash in 5 of 5 runs with 400 agents and 9 of 10 with 200. **Say "simulated market of 400 LLM-calibrated agents".** The setting is US stocks, not crypto | html §7.1–7.5 |
| 3 | arXiv **2610.26438** exists: Wang & Saxena, "Fake News, Real Crashes: Information Injection Attacks on LLM Financial Trading Agents", 19 Oct 2026 (B) | **VERIFIED** | https://arxiv.org/abs/2610.26438 |
| 3a | Fabricated news ASR 62%; removing "a named source or a 'BREAKING' tag" takes 100% to 0%; "Because they read the same feeds under near-identical policies, a single fabricated post can push them into the same trade at the same moment" | **VERIFIED** (abstract). The 100→0 applies to credibility cues generally, not only to the source name | abs |
| 3b | Debate 74%; star aggregation 75% → 9%; "Only provenance or the agent's own market state separates them"; vendor ASRs 70% / 72% / 46% | **VERIFIED** (body: §6, Table 17, §3, Table 13). The vendor numbers come from the 12 strongest prompts on 3 tickers under "blended" injection, so they are **not** benchmark-wide. §5.4: "rate-limiting the feed therefore does not mitigate the attack" | https://arxiv.org/html/2610.26438 |
| 4 | Kohli, arXiv 2610.37705 (26 Oct 2026): tail losses 1.47–1.90×; N_eff ≈ 2.0; provider diversification "has no effect"; participation breaker cuts tail liquidation 63% (B) | **VERIFIED with a correction.** The 63% is for three measures **together** (dispersed overlays + staged execution + participation breaker), not the breaker alone | https://arxiv.org/abs/2610.37705 |
| 5 | BoE letter to the Treasury Committee, dated 1 Apr 2026 and published 16 Apr: "simulation methods" for AI agents amplifying stress via correlated behaviour ("herding"); "agents' objective functions should best take account of public policy objectives" (D) | **VERIFIED** (Reuters syndication quotes; BoE PDF exists) | https://finance.yahoo.com/economy/policy/articles/bank-england-says-testing-ai-142517397.html ; https://www.bankofengland.co.uk/-/media/boe/files/letter/2026/response-to-tsc-inquiry-report-on-ai-in-financial-services.pdf |
| 6 | Treasury Committee report, 20 Jan 2026, recommends "AI-specific stress tests"; witnesses said AI trading may amplify herding (D) | **VERIFIED** (Reuters, Bloomberg; report text not read directly) | https://www.yahoo.com/news/articles/britain-needs-ai-stress-tests-000309143.html ; https://www.bloomberg.com/news/articles/2026-01-20/uk-lawmakers-call-for-ai-stress-tests-on-banks-as-risks-mount |
| 7 | Gartner, 25 Jun 2025: ">40% of agentic AI projects will be canceled by end of 2027" (costs, unclear value, risk controls) (C) | **VERIFIED** (press release title and wide coverage; gartner.com returned 403 to direct fetch) | https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027 |
| 7a | C's use: "cancelled **on cost**", as evidence that agents don't pay for themselves | **Stretched.** It is a forecast about enterprise projects, and cost is only one of three reasons. "Agent washing" is the bigger theme. Not evidence about on-chain agents | as above |
| 8 | OWASP NHI Top 10 2025: NHI1 = "Improper Offboarding" (C) | **VERIFIED** | https://owasp.github.io/www-project-non-human-identities-top-10/2025 |
| 8a | C's use: it applies to agents that lose money | **Stretched.** It concerns machine identities and secrets in IT. It is relevant to "kill means really kill", not to solvency | — |
| 9 | Alpha Arena S1: 4 of 6 lost; Qwen +22%; GPT-5 about −62% (C, D) | **VERIFIED, secondary only** (ForkLog, GN Crypto); about 17 days of data; nof1 itself warns about luck | https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/ ; https://www.gncrypto.news/news/qwen-wins-alpha-arena-season-1-with-22-percent-returns/ |
| 10 | Mainnet SaucerSwap V2 USDC/HBAR pool `0.0.3964804`: ~2,214 swaps and ~$953k in 24 h (C) | **VERIFIED in magnitude.** Our own mirror-node count today: **2,100 swaps and ~$892k USDC-side notional in 24 h**, from **5 distinct `sender`s** (routers and aggregators) and 32 recipients. Fee tier 0.15%; ≈ $1.1k a day to LPs at 5/6. HBAR ≈ $0.0507 | `scripts/vol.py`; `api.saucerswap.finance/v2/pools/full` |
| 10a | LP economics: a $40 position earns ~$0.95/day at ±1% while in range (C) | **VERIFIED in order of magnitude.** Our calculation from on-chain liquidity L = 2.38e14: **$0.84/day at ±1%, $0.42 at ±2%, $0.17 at ±5%**, assuming always in range and uniform L. HBAR's daily range regularly exceeds 1%, so a ±1% position needs frequent recentring at ≈ $0.10–0.15 each plus 0.15% swap fees plus IL. **Expected net is near zero or negative**; the books will be dominated by fixed costs | `dl/pools_full.json` |
| 11 | HBAR +96% on a misread BlackRock post, 23 Apr 2024; BlackRock "no commercial relationship with Hedera" (B) | **VERIFIED.** Figures vary from 75% to 107% by window; the fall afterwards was 25–35%. The post was the HBAR Foundation's, about Archax and Ownera tokenizing BlackRock's ICS fund. It was a **misread, not a fake** | https://cointelegraph.com/news/hederas-hbar-token-pumps-nearly-one-hundred-percent-misinterpreted-blackrock-announcement ; https://fxstreet.com/cryptocurrencies/news/hederas-hbar-token-pumps-96-on-misinterpreted-blackrock-announcement-202404241142 |
| 12 | Contract swaps of HTS tokens via SaucerSwap: "Safe approve failed" reverts are real (D) | **VERIFIED.** Of the last 100 calls to the testnet **V1** RouterV3 `0.0.19264`: 14 "Safe token transfer failed!", 2 "Safe approve failed!", and single cases of "Safe multiple associations failed!", "Safe single association failed!", INSUFFICIENT_OUTPUT and EXPIRED. That is about 22% failures, all association, allowance or slippage errors. Of the last 100 calls to the testnet **V2** SwapRouter `0.0.1414040` (about 5 h): **100% success**. The path works if association and approval are done right; still spike it at H0 | testnet mirror node `contracts/<id>/results`, read today |
| 13 | Testnet V2 pool `0.0.9283328` is liquid (round 1; used by A, B and D) | **VERIFIED, with two new caveats.** It holds 29.3k USDC (`0.0.5449`) and 7.7k WHBAR (`0.0.15058`), fee 3000. (1) Its **tick (37240) implies HBAR ≈ $2.4**, about 48× the real price. (2) Its **last log was ~174 h ago** (idle 7 days). Fine for labelled mechanics. Useless as a "live price" for news-driven trading or as a Petrov oracle for real HBAR | `test-api.saucerswap.finance/v2/pools`; mirror node logs |
| 14 | Hedera account deletion by a 1-of-2 KeyList (C) | **Plausible / standard.** It requires zero token balances (TCK: `TRANSACTION_REQUIRES_ZERO_TOKEN_BALANCES`), so the LP NFT must be burned and HTS balances swept first. Not exercised | Hedera docs and TCK (C's citation; not re-run) |
| 15 | ENSv2 `unregister(anyId)` sets expiry to now (needs ROLE_UNREGISTER, bit 12); `getResolver` returns 0 if expired; `renew` cannot reduce expiry (C, D, B) | **VERIFIED (docs).** "Unregistered name stops resolving via UniversalResolverV2" is an **inference**, so H0 must test it | https://docs.ens.domains/ensv2/permissioned-registry |
| 16 | ENSv2 is live on Sepolia, not on mainnet (all) | **VERIFIED.** Mainnet registration and resolution still use ENSv1. Sepolia ENSv2 is pinned at commit `07e55a05…`; UniversalResolverV2 `0x24e1…2d72` | https://docs.ens.domains/learn/deployments |
| 17 | Prior art: herd or stampede breaker | **VERIFIED 0** in 5,684 taglines. Circuit-breaker/kill-switch: 7 hits (Kusari, Flowguard, Tripwire, …), all per-agent. Evolve/breed/darwin + agent: 30. LP/market-making: 95 | `listing.jsonl`, our grep |

**Errors to strike from the pitches:**
- B: "the papers name our shared breaker as the missing piece" (2a); "400 LLM agents" without "simulated / LLM-calibrated" (2b); "participation breaker cut 63%" alone (4).
- C: "Gartner: cancelled on cost" as proof about agents (7a); OWASP NHI as proof agents lose money (8a).
- A, B and D: calling `0.0.9283328` "the real HBAR/USDC market" (13).

---

## 2. Candidate A: round-1 Doomsday Clock, trimmed to Hedera Smartest DeFi

| Criterion | J1 | J2 | Note |
|---|:-:|:-:|---|
| Technicality | 7 | 7 | Two contracts with invariants; the HTS swap path |
| Originality | 8 | 7 | A shared clock has 0 hits; per-agent kill switches are common |
| Practicality | 5 | 5 | "Who binds?" |
| Usability | 8 | 8 | The clock face |
| WOW | 8 | 8 | Swaps bouncing off the clock |
| **Average** | **7.2** | **7.0** | |

**Sharpest questions:**
- **H:** "Where is the *smart* agent? The bands do the work."
  - Answer: still only a council-first ALERT beat. **Partial.**
- **J1:** "Has an AI herd ever caused this?"
  - Answer: "hazard". **Partial.**

**Prizes:** Smartest DeFi top-3 about 28–30%. Tachi is a stretch.

**Hours:** about 56 (round-1 estimate). Re-estimate: **60–62**.

**Demo fragility:** low. Mirror-node lag, and fixed gas needed for refusals.

**Real problem:** 6.5/10. A forecast hazard (BoE 30 Jun 2026) plus machine-cascade precedent.

**Name:** 10/10.

**Gates:**
- All pass.
- Gate 9 is borderline: the AI can look decorative.

**Fatal flaw:** none.

**Best change:** the council moves the clock first. That change, plus a herd trigger, *is* B.

**Capital and legal:** none.

---

## 3. Candidate B: Doomsday, the circuit breaker for AI stampedes

| Criterion | J1 | J2 | Note |
|---|:-:|:-:|---|
| Technicality | 8 | 7 | Participation breaker; monotonicity invariant (the AI can only restrict); claim → predicate verifier; real HTS/DEX plumbing |
| Originality | 8 | 8 | Herd trigger has 0 hits; provenance-gated halt |
| Practicality | 6 | 5 | Works for one operator's own fleet (Kohli N_eff ≈ 2); "who binds" remains |
| Usability | 8 | 8 | Clock plus herd meter |
| WOW | 9 | 8 | One-cent lie → three-vendor stampede → refused on HashScan → unmasked |
| **Average** | **7.8** | **7.2** | **~7.5** vs A's ~7.1 |

### Sharpest Q&A, and whether the answer holds

| Judge | Question | Answer quality |
|---|---|---|
| J1 | "Your paper says put the halt *inside each agent's stack*. Why a shared clock?" | **Good if phrased right.** The halt *is* inside each stack: every vault enforces it, outside the LLM. The *trigger* is shared because a herd is only visible in aggregate. The paper shows the price-only exchange pause fired in 0 of 300 runs. Must be rehearsed; the current file over-claims |
| J2 | "You built the fake and the checker. Of course provenance fails on your own decoy." | **Moderate.** The defence is the HBAR-2024 *misread* replay, where no signature was forged and the claim itself was wrong. That needs archived texts, labelled. The 2×2 must show a case the deterministic meter alone gets wrong |
| H | "Where's the smart DeFi agent?" | **Good.** The council decides market-wide halts from free text, and its votes gate every swap. The 2×2 measures what breaks without it |
| S | "Five agents, kMin = 3. You tuned the threshold to the demo." | **Moderate.** Thresholds are shares; tests cover N up to 30. Admit that the demo N is small |
| E | "Is ENS cosmetic?" | **Moderate.** Publisher key lookup is real but narrow; a plain registry would also do. The prune is a nice touch. Hence ENS becomes a stretch goal |

### Prize placement (live text)
- **Hedera Smartest DeFi:** top-3 about **33–36%**.
  - It hits every extra natively: live data, guardrails, the HCS trail, multiple agents, x402 via our own Wire, HCS-14.
  - "News trader" is literally on Hedera's idea list, and Doomsday is its guardian.
- **ENS:** about 12% if built. P(built) about 0.3 under B-core.
- **Most Profitable:** about 0. It is never claimed without outside payers.
- **Tachi:** only instead of ENS.

### Solo hours, panel re-estimate

| Component | B's hours | Panel's hours |
|---|:-:|:-:|
| H0 spike | 3 | 3 |
| Clock (herd, Petrov, council, hysteresis, caps) + tests | 8 | 10 |
| Vault + tests | 7 | 8 |
| Deploy and verify | 1.5 | 2 |
| Council ×3 (schema, 3 tools, HCS, vote) | 7 | 10 |
| Wire (x402 read and post, RSS, signatures) | 4 | 7 |
| Herd ×5 + decoy script | 4 | 5 |
| Dashboard | 5 | 8 |
| Drills ×3 | 2 | 4 |
| Docs | 4.5 | 5 |
| Video | 4 | 4 |
| Buffer | 4 | 4 |
| **Must subtotal** | **54** | **≈ 70** |
| ENS | 6 | 8 |
| **Total** | **60** | **≈ 78. FAILS gate 3 as written** |

**B-core (§7) cuts it to about 58 h.**

### Demo fragility
- LLMs might not stampede on cue. Mitigation: use the paper's fact-poisoning templates and pre-record ≥20 runs.
- Blocky402 or x402 client friction.
- Council latency of 3 vendors × tools, against a 180 s `T_pending`.
- Mirror-node lag.
- The testnet pool is mispriced (HBAR ≈ $2.4), which looks odd on screen. Label it.

### Real problem
- **8/10.** Strongest of the four after verification:
  - BoE speech (Jun 2026) and letter (Apr 2026);
  - two primary papers that measured the failure;
  - real headline herds: HBAR 2024, the SEC hack 2024, AP 2013.
- Minus the shared-vs-in-stack overstatement, and the fact that the paper's crash is a simulation.

### Name
9/10: "the Doomsday Clock for AI stampedes".

### Gates
- **Gate 3 fails** as written. **It passes as B-core.**
- All others pass.

### Fatal flaws
None once trimmed.

### Single best change
Reframe the problem line and cut scope:
- ENS → stretch;
- Wire → read-paid x402 only;
- 2 drills.

### Capital and legal
- $0 capital.
- The fabricated headline must stay sandboxed, impersonate only our own publisher, and be tagged `drill`.
- Use no Marvel IP.

---

## 4. Candidate C: Judgment Day for AI agents (mainnet LP fleet)

| Criterion | J1 | J2 | Note |
|---|:-:|:-:|---|
| Technicality | 8 | 8 | Mainnet LP, KeyList kill, ENSv2 lifecycle, reproducible books |
| Originality | 6 | 5 | Cambrian, Petri, Provenance and Fleet Naming Service are twins; LP bots are saturated |
| Practicality | 5 | 6 | Real money, but the "operator funding many agents" audience is thin |
| Usability | 6 | 7 | Tree, books, countdown |
| WOW | 8 | 8 | Refusal → account deleted → name gone → birth |
| **Average** | **6.6** | **6.8** | |

### Sharpest Q&A

| Judge | Question | Answer quality |
|---|---|---|
| J1 | "Your frontier agent died because it called a $0.02 model every 15 min against $0.84/day of fees. Isn't that a spreadsheet, not a judgment of intelligence?" | **Weak.** The deaths are set by fixed costs: mint $0.05, associations, recentres of $0.10–0.15, and inference. They are not set by decision quality |
| H (Most Profitable) | "Are LP fees 'payment for work done', and is your Inference Desk your own wallet?" | **Moderate.** The "Market agent… funds itself from the spread" idea helps. The Desk is builder-owned, so the cost side is circular unless the agent pays a real vendor |
| E | "Strong text match. Will the live demo show register/renew/unregister working on Sepolia with no hard-coded values?" | **Good if it ships.** P(ship) is the issue |
| S | "Mainnet LP mint/burn with tick math, KeyList deletes, a cross-chain kill chain, a breeder and ENSv2 VerifiableFactory registries, all solo with 6-hour wall-clock epochs?" | **No.** See hours |

### Prize placement
- **Most Profitable:** top-3 about 25% *if* the mainnet books ship.
  - Mainnet revenue from strangers is a real differentiator in "healthiest books".
  - Thin or negative net weakens it.
- **Smartest DeFi:** about 15%, then the same-partner haircut.
- **ENS:** about 20% if the lifecycle ships. It has the best literal fit of the four.

### Solo hours, panel re-estimate

| Component | C's hours | Panel's hours |
|---|:-:|:-:|
| Executor (V2 LP on mainnet) | 9 | 14 |
| Brain | 7 | 7 |
| Line | 6 | 6 |
| Judge + Breeder | 12 | 16 |
| ENS | 8 | 11 |
| Dashboard | 6 | 8 |
| Smoke tests, docs, video | 10 | 12 |
| Buffer | 2 | 4 |
| **Total** | **60** | **≈ 78. Fails gate 3** |

Exchange on-ramp and KYC withdrawal to Hedera mainnet, plus account funding, adds 1–3 h of calendar risk.

### Demo fragility
- High.
- Real-money keys.
- An out-of-range position earns $0.
- If nothing dies, the demo needs a labelled drill.
- 6-hour epochs give only about 5 Doomsdays.
- Sepolia and mainnet consistency.

### Real problem
- **5.5/10.** The sources are real (Gartner, OWASP, Alpha Arena), but each is stretched (§1, rows 7a and 8a).
- The specific problem ("judge agents' solvency and execute the insolvent") is mostly the sponsor's prompt, not a documented incident.

### Name
7/10. "Doom = judgment" needs a beat.

### Gates
- **Gate 3: fail.**
- **Gate 1: weak.**
- **Gate 9: weak.** The LLM picks range and cadence, but the verdict is arithmetic and deaths are cost-driven.
- **Gate 6: medium.**
- Gate 4 passes, which is the real strength.

### Fatal flaw
- The scope, combined with wall-clock epochs and real capital.

### Single best change
- Collapse it to its runner-up, K5 "Last Agent Standing": one agent and about 42 h.
- That keeps Most Profitable with mainnet stranger revenue, but loses ENS and the WOW.

### Capital and legal
- **$250–400 of the user's own funds on mainnet.**
- Expected IL plus costs over 72 h is about −$15–40. The tail is a key leak or a bad tick-math mint.
- **India:** 30% tax on gains plus 1% TDS on exchange transfers. Buying HBAR or USDC and withdrawing to Hedera takes KYC time.
- LP on a public DEX is legal; there is no third-party money.

---

## 5. Candidate D: Doomsday Season (masked crash replays vs an 8-agent fleet)

| Criterion | J1 | J2 | Note |
|---|:-:|:-:|---|
| Technicality | 7 | 7 | Exact CPMM attribution, consensus order, verify CLI |
| Originality | 6 | 6 | The herding *measurement* is new. Evolving traders: Cambrian, Devot, Naumachy, Rekt Arena, all without finalist placing |
| Practicality | 4 | 4 | A closed synthetic testnet pool. A regulator won't use it, and a builder must submit a genome |
| Usability | 7 | 7 | |
| WOW | 8 | 7 | Names vanish; "2.3×" amplification |
| **Average** | **6.4** | **6.2** | |

### Sharpest Q&A
- **J2:** "Gen-0 is 8 clones of one prompt, so of course they herd, and your fitness penalises herding. Isn't the result baked in?"
  - Answer: the A/B on λ helps. **Moderate.**
- **H:** "Your agents are *test subjects* built to fail. Which one is the smart DeFi agent?"
  - **Weak.**

### Prize placement
- Smartest DeFi top-3 about 22%.
- ENS about 15% if it ships (literal prune/regrow).

### Hours
- D claims 60 h (52 must).
- **Panel: about 68–70 h.**
  - Vault 10;
  - market and tape player 8;
  - runtime 7;
  - Judge + Mutator 12;
  - ENS 9;
  - UI 9;
  - docs and video 8;
  - season runs 5.

### Demo fragility
- Medium. Tape calibration means amplification might read about 1.0, which makes a boring headline.
- LLM timeouts across 8 agents × 30 ticks × 5 generations.

### Real problem
- **7.5/10.** BoE letter, Treasury Committee, IMF and FSB are all verified.
- But the product is a simulation, which the BoE already does.

### Name
7/10. It needs "together".

### Gates
- Gate 3 is borderline.
- Gate 6 is borderline (genre).
- The rest pass.

### Fatal flaw
- The genre has 0 finalists, and Practicality is the weakest finalist criterion.

### Best change
- Drop evolution and ship the runner-up "Clones" (about 40 h).
- But then ENS goes and the EV drops to about $500.

### Capital and legal
- None. The tokens are synthetic and labelled.

---

## 6. Comparison and risk-adjusted EV

**Method:** EV = P(ship) × Σ(P(place k) × prize) per track, plus finalist odds × $250 cash.

The perks (AWS credits, Plus discount) are excluded. Our numbers, not the teams' own.

| | A Clock | **B-core** | B as written | C Judgment Day | D Season |
|---|:-:|:-:|:-:|:-:|:-:|
| Finalist average (J1/J2) | 7.1 | **7.5** | 7.5 | 6.7 | 6.3 |
| Real-problem score (after verification) | 6.5 | **8** | 8 | 5.5 | 7.5 |
| Name | **10** | 9 | 9 | 7 | 7 |
| Realistic solo hours | 61 | **58** | 78 | 78 | 69 |
| P(ship full demo) | 0.85 | **0.80** | 0.55 | 0.40 | 0.65 |
| Needs other teams | No | No | No | No | No |
| User capital | $0 | $0 | $0 | **$250–400** | $0 |
| Hedera SD EV | 0.85×(.10×4k+.10×2k+.09×1k) = **$587** | 0.80×(.13×4k+.12×2k+.10×1k) = **$688** | 0.55×860 = $473 | 0.4×(.04×4k+.05×2k+.06×1k)×0.6 = $77 | 0.65×(.08×4k+.08×2k+.07×1k) = $358 |
| Hedera MP EV | 0 | 0 | 0 | 0.6×(.07×4k+.08×2k+.10×1k) = **$324** (degraded K5 also counts) | 0 |
| ENS EV | 0 | 0.3×(.05×2k+.05×1.5k+.05×1k+.04×500) = $74 | 0.5×245 = $122 | 0.45×(.10×2k+.09×1.5k+.08×1k+.07×500) = **$203** | 0.5×(.08×2k+.08×1.5k+.07×1k+.06×500) = $190 |
| Tachi EV | $40 | $20 (only if ENS is a no-go) | $20 | $15 | $15 |
| Finalist cash EV | 7%×250 = $18 | 10%×250 = $25 | 8%×250 = $20 | 6%×250 = $15 | 6%×250 = $15 |
| **Risk-adjusted cash EV** | **≈ $645** | **≈ $805** | ≈ $635 | ≈ $635, minus about $25 expected capital loss = **≈ $610** | **≈ $580** |
| Top-10 finalist odds | 7% | **10%** | 8% | 6% | 6% |

**Reading:**
- B-core leads on EV, finalist odds and real-problem strength, at A's risk level with $0 capital.
- C's paper EV of $1.5k assumed 0.85 qualification and 60 hours. At realistic hours it falls to the pack.
- D trails.
- The teams' own figures were: B $950–1,000, C $1.5k, D $990. Each was 25–60% too optimistic, mostly on hours and P(ship).

---

## 7. RECOMMENDATION: lock B-core, "Doomsday: the Doomsday Clock for AI stampedes"

**Pitch:** "When one headline makes every AI agent rush the same trade, Doomsday strikes midnight on-chain, outside every LLM, and checks the headline. Real news gets an orderly exit; a fake stays halted. The AI can only ever say 'wait'."

**Problem line** (≤30 words; only verified wording):

> "Every AI trader reads the same feeds. In October, researchers showed one fake headline crashes a simulated market of 400 LLM-calibrated agents in every run, and the exchange's price-only pause never fired."

### Scope

**MUST (about 50 h):**
- **H0 spike.**
- **`DoomsdayClock.sol`:**
  - herd meter: kMin and pTrip as shares;
  - Petrov backstop;
  - 2-of-3 council DECOY/ALERT votes;
  - RED default;
  - hysteresis and caps;
  - invariants I4–I7.
- **`DoomsdayVault.sol`:**
  - risk classifier, band policy and pro-rata exits;
  - `withdrawToOwner`;
  - `Refused`;
  - invariants I1–I3 and I8.
- **Herd ×5** on 3 vendors with the HCS `decisions` topic.
- **Council ×3** with no debate. Predicate schema and 2 tools:
  - (a) provenance: the allowlisted outlet's own RSS, or a publisher signature checked against a key registry;
  - (b) mirror-node on-chain state.
  - Corroboration is "≥2 allowlisted RSS feeds", which is a cheap third check.
- **Minimal Wire:** an x402 *read* paywall on our own feed (0.1¢), with posting via a signed item. Pay-per-post only if x402 proves trivial.
- **2 drills:**
  - the decoy;
  - the real drop in a labelled pool, or on `0.0.9283328`.
  - The HBAR-2024 misread replay is a SHOULD.
- **Dashboard.**
- **README:**
  - the 2×2;
  - the trust boundary;
  - the honesty section, stating that the papers recommend in-stack halts, the testnet pool's price is synthetic, and the drills are labelled.
- **Video.**

**SHOULD:**
- the HBAR-2024 misread drill;
- HCS-14 profiles;
- 48 h live read-only mode.

**STRETCH (H48 go/no-go):**
- the ENS publisher-key registry on Sepolia ENSv2;
- pruning of DECOY publishers;
- ENSIP-26 for the Wire.
- **If no-go:** use an on-chain key registry and HCS, and leave ENS unclaimed. Never ship ENS cosmetically.

**CUT:**
- Uniswap;
- Most Profitable;
- mainnet;
- PQ;
- tradable exit rights;
- breeding;
- a third drill.

### Three must-verify checks before kickoff (reading only, no project code)

**1. The swap path and the pool choice.**
- Read the SaucerSwap V2 SwapRouter `0.0.1414040` `exactInput` path encoding: USDC `0.0.5449`, fee 3000, WHBAR `0.0.15058`.
- Read about contract token association (HIP-904 `maxAutoAssociations` at contract create, or precompile `0x167`) and the ERC-20 facade `approve`.
- Today's V1 router failures are exactly association and allowance errors; V2 is 100% clean.
- **Decide now** between:
  - `0.0.9283328`: real third-party liquidity, but HBAR ≈ $2.4 and idle 7 days;
  - a labelled own pool at a realistic price.
- **Pre-decide the fallback:** an SDK swap from the agent account plus a vault pre-check.

**2. x402 on Hedera, end to end.**
- Confirm `api.testnet.blocky402.com/supported` lists `hedera:testnet`.
- Confirm a maintained x402 *client and server* package supports the Hedera "exact" scheme with HBAR or HTS USDC, from the Hedera x402 docs and samples.
- If not, the Wire uses plain HBAR micro-transfers, and the "x402" extra point is **not** claimed.

**3. Can the herd actually be fooled, and what exactly can we quote?**
- Read 2610.26438 §5 and its appendix for the fact-poisoning and credibility-cue templates (the 100% ASR settings), and pick the decoy wording.
- Read 2609.19705 §7.4 and §8 for the exact sentences to quote: LULD fired in 0 of 300 runs; "halt… instead of selling"; the fast path.
- Have keys ready for 3 vendors (Anthropic, OpenAI, Google) and price the about 20×5 drill calls.

### Build order, H0–H12 (H0 = Thu 22:30 IST)

| Block | Work | Exit criterion |
|---|---|---|
| **H0–H1** | Repo, SPEC.md (states, invariants, thresholds), AI_USAGE.md; testnet accounts (operator, 5 herd, 3 council) | The spec is committed by the user |
| **H1–H3** | **Spike:** a throwaway contract associates WHBAR and USDC, approves, swaps 1 USDC via the V2 router on the chosen pool, reads `slot0`, and makes a fixed-gas revert with a custom error that decodes on HashScan after Sourcify | Three tx IDs. **If it fails by H3 → the SDK-swap fallback** |
| **H3–H7** | `DoomsdayClock.sol` + Foundry tests: herd window, trip, Petrov, council 2-of-3 (DECOY extends, ALERT → RED), default RED, hysteresis, caps; invariants I4–I7 | ≥20 tests green |
| **H7–H10** | `DoomsdayVault.sol` + tests: classifier, policy table, pro-rata window, `withdrawToOwner`, `Refused`, agent key limited to `swap`; invariants I1–I3, I8 | ≥15 tests green |
| **H10–H11** | Deploy both, verify, bind 5 vaults | **First ALLOWED and first REFUSED tx IDs in the README** |
| **H11–H12** | HCS topics (`decisions`, `verdicts`, `wire`); one herd agent reading a static item and calling `vault.swap`; its decision on HCS | One end-to-end herd decision → swap |
| H12–H20 | Sleep | |

### Fallback checkpoints

| Checkpoint | Condition | Action |
|---|---|---|
| **H3** | The contract swap path fails | SDK swap from the agent account plus a vault pre-check; disclose in the honesty section |
| **H14** | No ALLOWED and REFUSED pair on-chain | Stop adding features; fix the contracts first |
| **H30** | Herd → trip → council DECOY vote not working end to end | **Degrade to A** (Clock v2): price bands plus council ALERT, the same contracts minus `report()`. Keep the Wire as the council's paid feed |
| **H40** | Wire x402 not settling | Plain HBAR pay-per-read; drop the x402 claim |
| **H48** | MUST list not complete, or the ENS H0 resolution test failed | **ENS no-go**; consider the Tachi port (3.5 h) only if ≥8 h of slack remain |
| **H56** | | Feature freeze. Record ≥20 drill runs and report the fooled rate |
| **H60–H68** | | Video (3:30) and README |
| **H70** | | Submit (2 h buffer) |

### Biggest remaining risk

The council's information advantage may look staged. We built the decoy, so provenance failing on it proves little.

**Mitigations:**
1. Make the 2×2 table the centrepiece: what breaks with no council, with "always halt 15 min", and with Doomsday.
2. Ship the HBAR-2024 *misread* drill, where no signature is forged and only reading the primary source exposes the error.
3. Never claim the papers prescribe a shared breaker.

**Secondary risk:** the herd might not stampede on cue in the recorded runs. Use the paper's templates, pre-record, and report the measured rate honestly.

### Decisions the user must make today

1. **Lock B-core**, or keep A as the conservative choice. The EV gap is about $160 and the finalist gap about 3 percentage points; both are testnet with $0 capital.
2. **Reject C's mainnet capital.** If the user really wants Most Profitable, the only sane version is K5 (one agent, about $50) as a *separate* future build, not this one.
3. **Pool choice:** the real but mispriced and idle `0.0.9283328`, or a labelled own pool.
4. **ENS policy:** stretch with a hard H48 no-go. It is never cosmetic.
5. **LLM vendors and budget for 3 vendors:** about $20–40 for drills and the council.

---

## Sources (all read 2026-12-02)

**Papers:**
- arXiv 2609.19705: https://arxiv.org/abs/2609.19705 ; https://arxiv.org/html/2609.19705
- arXiv 2610.26438: https://arxiv.org/abs/2610.26438 ; https://arxiv.org/html/2610.26438
- arXiv 2610.37705: https://arxiv.org/abs/2610.37705

**Regulators:**
- BoE letter coverage: https://finance.yahoo.com/economy/policy/articles/bank-england-says-testing-ai-142517397.html ; https://www.pymnts.com/artificial-intelligence-2/2026/bank-of-england-probes-ai-threats-to-uk-financial-stability/ ; PDF https://www.bankofengland.co.uk/-/media/boe/files/letter/2026/response-to-tsc-inquiry-report-on-ai-in-financial-services.pdf
- Treasury Committee: https://www.yahoo.com/news/articles/britain-needs-ai-stress-tests-000309143.html ; https://www.bloomberg.com/news/articles/2026-01-20/uk-lawmakers-call-for-ai-stress-tests-on-banks-as-risks-mount

**C's problem sources:**
- Gartner: https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027
- OWASP NHI 2025: https://owasp.github.io/www-project-non-human-identities-top-10/2025
- Alpha Arena: https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/ ; https://www.gncrypto.news/news/qwen-wins-alpha-arena-season-1-with-22-percent-returns/

**HBAR 2024:** https://cointelegraph.com/news/hederas-hbar-token-pumps-nearly-one-hundred-percent-misinterpreted-blackrock-announcement ; https://fxstreet.com/cryptocurrencies/news/hederas-hbar-token-pumps-96-on-misinterpreted-blackrock-announcement-202404241142

**SaucerSwap and Hedera:**
- `api.saucerswap.finance/v2/pools/full`;
- `test-api.saucerswap.finance/v2/pools`;
- `mainnet.mirrornode.hedera.com/api/v1/contracts/0.0.3964804/results/logs`;
- `testnet.mirrornode.hedera.com/api/v1/contracts/{0.0.19264,0.0.1414040}/results`;
- `testnet.mirrornode.hedera.com/api/v1/contracts/0.0.9283328/results/logs`.

**ENS:** https://docs.ens.domains/ensv2/permissioned-registry ; https://docs.ens.domains/learn/deployments

**Live prize text:** `scratchpad/ideation/o2/prizes_live_2026-12-02.txt`, lines 131–205 and 290–294.
