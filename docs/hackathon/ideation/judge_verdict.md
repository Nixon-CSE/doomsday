# Judge panel verdict: which "Doomsday" to lock (2026-12-02)

**Panel (simulated):**
- two ETHGlobal finalist judges (J1, J2);
- a Hedera DevRel judge (H);
- an ENS judge (E);
- a skeptical senior engineer (S) who checks solo 72-hour feasibility.

**Inputs:**
- `option1_crazy_doomsday.md`, `option2_perfect_agent.md` and `option3_gamified.md`, each read in full;
- the published prize text (`scratchpad/ideation/o2/prizes_live_2026-12-02.txt`);
- `winning.md` sections D, G, H, I0, M and P;
- the sponsor-winner-patterns report and the post-quantum (PQ) report;
- the user's rule: a real, documented problem with a simple solution.

**Verification method:** web searches plus live reads made today (Hedera mirror node, x402 facilitators, SaucerSwap test API, ENS docs). Scratch files are in `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/judge/`. All web content was treated as untrusted data.

---

## 0. Verdict in one paragraph

**Lock Option 1, the Doomsday Clock, with the scope cuts listed in section 6.**

**Why it wins:**
- It is the only champion that needs **nobody else** to show up. Options 2 and 3 both depend on other teams' agents paying within 72 hours.
- It is the best fit for one $7k Hedera track (Smartest DeFi). Guardrails, an HCS audit trail and multiple agents are the product itself, not add-ons.
- It has the strongest WOW and the most self-explanatory name.
- It is buildable solo with about 6 hours of slack.

**How the others compare:**
- **Option 2** has the highest prize EV on paper (it targets three tracks). After a ship-risk discount it is roughly level with Option 1, and it is the most over-built of the three. It breaks the user's "never over-build" rule, and its own "Disclaimer if under 3 days of history" rule makes its headline output (a death date) meaningless for every hackathon agent it would audit.
- **Option 3** has the best-documented problem, but its novel part (agents *buying* attacks) needs outside defenders. Its fallback ("Bunker mode") is InjectMe/Freysa on another chain.

**Option 1's two weaknesses must be fixed in the demo, not argued in Q&A:**
1. The AI has to be load-bearing. One beat must show the LLM council moving the clock *before* the price bands do.
2. The problem must be framed as a documented hazard with documented machine-cascade precedent, never as "AI agents caused 10/10".

---

## 1. Fact verification (load-bearing claims)

Every row was checked by the panel on 2026-12-02.

### Option 1: Doomsday Clock

| Claim | Status | Source and date |
|---|---|---|
| BoE Deputy Governor Breeden (ECB Sintra, 30 Jun 2026) floated market-wide circuit breakers and AI "kill switches"; agents reacting "similarly to the same prompts or triggers" could amplify volatility | **VERIFIED.** The remarks were exploratory and announced no policy, and outlets differ on *who* pulls the switch (regulator vs firm) | BoE speech page "Agents of change" (Jun 2026); [Computer Weekly](https://www.computerweekly.com/news/366645329/Bank-of-England-explores-trading-kill-switches-to-contain-AI-meltdowns); [OECD AIM 2026-06-30](https://oecd.ai/en/incidents/2026-06-30-3e93), which classes it as a *hazard*; [Banking Exchange](https://m.bankingexchange.com/news-feed/item/10658-bank-of-england-warns-ai-agents-could-need-new-rules) |
| Breeden on 21 Sep 2026: kill switch "very worth exploring", "not entirely clear" how it would operate | **UNVERIFIED.** The Crypto Briefing article (dated 21 Sep 2026) does **not** contain either phrase. They come only from a CLS translation. **Do not put them on a slide.** Use the June speech instead | [Crypto Briefing 2026-09-21](https://cryptobriefing.com/boe-breeden-ai-regulation-kill-switches/) |
| Bonzo Lend (Hedera), 11 Jul 2026: about $9.05M lost; 250 SAUCE became the borrow in about 8 s; the Supra verifier accepted a manipulated price; protocol paused; TVL fell 77% | **VERIFIED.** One nuance: the root cause was a *zeroed-signature / verifier bug*, not "a price ×10¹²". About $1M more went to a self-declared white hat | [The Block 2026-07-11](https://www.theblock.co/news/defi/2026-07-11-hedera-lending-protocol-bonzo-lend-hit-for-9-million-after-supra-verifier-accepts-manipulated-price-update-407960); [The Defiant](https://thedefiant.io/news/hacks/bonzo-lend-loses-9m-on-hedera-in-supra-oracle-exploit); [CoinPaprika](https://coinpaprika.com/news/bonzo-lend-loses-77-value-locked-9m-oracle/) |
| 10 Oct 2025: about $19B liquidated in 24 h | **VERIFIED.** Widely reported | Decrypt, CoinGecko explainer, The Block (cited in option files) |
| SaucerSwap testnet has a liquid HBAR/USDC pool | **VERIFIED live today.** V2 pool `0.0.9283328` (fee 3000) holds about 29,326 USDC(`0.0.5449`) and about 7,746 WHBAR. V1 pool `0.0.2661044` holds about 323,887 USDC and about 128,127 HBAR. Option 1's "no testnet USDC is listed, seed our own pool" is **outdated**: a real pool exists | `test-api.saucerswap.finance/v2/pools` and `/pools`, read 2026-12-02 |
| "Pays for its own data via x402": a Hedera x402 data seller exists to buy from | **CONTRADICTED in practice.** The Blocky402 bazaar lists 2 testnet resources, both a "Test Haiku Shop" (haiku and fortune), and 2 mainnet resources, both an id-mint utility, one pointing at `127.0.0.1`. **There is no price or news data seller on Hedera x402 today** | `api.testnet.blocky402.com/discovery/resources`, `api.blocky402.com/discovery/resources`, read 2026-12-02 |

### Option 2: going-concern audit

| Claim | Status | Source and date |
|---|---|---|
| Artemis: about 50% of x402 transactions are artificial (self-dealing plus wash); earlier figures of 48% of transactions and 81% of volume | **VERIFIED as reported.** Artemis does not publish its filter logic. **All of this volume is on Base, Solana and Polygon, not Hedera** | [Forkast 2026-07-10](https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/) |
| TRM Labs (9 Sep 2026): $52.7M screened; agents are 0.6–7.5% | **VERIFIED via secondary coverage.** Again Base, Solana and Polygon only | [TRM blog](https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain); [Decrypt](https://decrypt.co/378103/ai-agents-spending-money-research) |
| Hedera x402 facilitators are live on testnet and mainnet | **VERIFIED live.** Blocky402 testnet `hedera:testnet` (feePayer 0.0.7162784); Blocky402 mainnet (0.0.10571514); x402.org `hedera:testnet` (feePayer 0.0.9185802) | `/supported` on all three, read 2026-12-02 |
| The mirror node exposes account public keys, enabling same-controller detection | **VERIFIED.** `key: ECDSA_SECP256K1 …` is returned | testnet mirror node `/accounts/0.0.7162784` |
| "Doomsday's own name on **mainnet** ENSv2" | **CONTRADICTED.** The ENS deployments page says the mainnet ENSv2 contracts are deployed "ahead of the ENSv2 launch", and "resolution and registrations on Mainnet continue through the ENSv1 contracts". Sepolia is the live ENSv2 path | `docs.ens.domains/learn/deployments`, read 2026-12-02 |
| EAC `grantSetterRoles(setter, account)` delegates one text key "on the agent's name" | **PARTLY VERIFIED.** The function exists and is scoped to the key, but "argument-scoped grants apply to **every name** served by the resolver instance". Per-name scope needs a per-name resolver instance | `docs.ens.domains/ensv2/permissioned-resolver` |
| ENSIP-28 name-owned accounts with EIP-712 consent | **VERIFIED.** Draft, dated 13 Aug 2026. Domain separators are given only for Ethereum Mainnet and Sepolia; Hedera chain IDs (295/296) are **not mentioned**. `ecrecover` on a Hedera ECDSA alias should work technically, but that is unproven | `docs.ens.domains/ensip/28` |

### Option 3: hire Doom to attack your agent

| Claim | Status | Source and date |
|---|---|---|
| Grok/Bankr, 4 May 2026: an NFT granted privileges, then a Morse-code relay moved about 3B DRB (about $150–204k) | **VERIFIED.** Funds were reportedly returned later | [OECD AIM 2026-05-04](https://oecd.ai/en/incidents/2026-05-04-4a73); [CryptoSlate](https://cryptoslate.com/how-one-trader-exploited-grok-and-morse-code-to-trick-ai-agent-into-sending-billions-of-crypto-tokens-from-a-verified-wallet/); [Cointelegraph](https://cointelegraph.com/news/grok-bankr-wallet-free-nft-prompt-injection) |
| Lobstar Wilde, Feb 2026: 52.4M tokens (about $250–442k) sent to a "beggar" | **VERIFIED, with a caveat.** The main cause reported is a **decimal or units error**, not an adversarial attack. It is an accident, so it is a weak exhibit for a *red-team* product | [Cointelegraph](https://cointelegraph.com/news/openai-employee-s-ai-agent-accidentally-sent-442k-to-beggar); [The Block](https://www.theblock.co/post/390722/ai-agent-created-by-openai-dev-accidentally-sends-entire-memecoin-holdings-to-reply-guy) |
| InjectMe (0G APAC 2026) is a close twin | **VERIFIED.** Defenders fund pools, attackers pay per attempt, a TEE judges, and it is live on 0G mainnet. That makes Option 3's fallback "Bunker mode" a near-clone | [HackQuest InjectMe](https://hackquest.io/projects/InjectMe) |
| The mirror node lists failed transactions with result codes (the FOOLED/HELD signal) | **VERIFIED.** `result=fail` returns e.g. `CRYPTOTRANSFER INSUFFICIENT_TOKEN_BALANCE` | testnet mirror node, read 2026-12-02 |
| A Hedera x402 exact payment works agent to agent on testnet | **VERIFIED** (facilitators above). End-to-end client libraries were not exercised | as above |

**Errors that would embarrass the pitch if left in:**
- the unverified Breeden September quotes (Option 1);
- "mainnet ENSv2 name" (Option 2);
- describing Bonzo as "×10¹² price" without "verifier bug" (Option 1);
- using Lobstar Wilde as an attack example (Option 3);
- claiming the x402 data-purchase extra point when no data seller exists (Options 1 and 2).

---

## 2. Option 1: Doomsday Clock for AI agents

### 2.1 Finalist-criteria scores (1–10)

| Criterion | J1 | J2 | Notes |
|---|:-:|:-:|---|
| Technicality | 7 | 7 | Two contracts with stated invariants, fuzzed. The HTS/SaucerSwap-from-contract plumbing is real work. The aggregation rule (min of band and council median, hysteresis, capped halts) is clean but not deep |
| Originality | 8 | 8 | 0 of 5,684 for a *shared* clock. Per-agent kill switches are common; a public, graduated, market-wide breaker at the agent-wallet layer is not |
| Practicality | 5 | 6 | "Usable by its target audience today?" Few Hedera AI traders exist, and nobody has to bind. Live mode on a real SaucerSwap pool helps |
| Usability | 8 | 8 | The UI is the world's most famous dial, so judges get it in 5 seconds |
| WOW | 8 | 9 | A swarm of "buy the dip" orders bouncing off the clock on HashScan, then an orderly exit settling. The "impossible price means midnight in one block" snap |
| **Average** | **7.2** | **7.6** | |

### 2.2 Sharpest Q&A questions

| Judge | Question | Do we have a good answer? |
|---|---|---|
| J1 | "Has an AI agent ever caused a cascade? Isn't this a 2030 problem?" | **Partial.** BoE and OECD call it a *hazard*. Machine cascades are documented: 10/10, the 2010 Flash Crash, Bonzo in 8 s. Say "agents are the newest machines" and never claim agents caused 10/10 |
| J2 | "Your clock reads a price. I move a thin pool and halt every bound agent. Haven't you rebuilt Bonzo's oracle problem as a denial of service?" | **Good, if rehearsed.** The worst case is a freeze, never a theft. Halts are capped at 3 a day, and owner withdrawal is always open. Use the *real* liquid pool (0.0.9283328) as the band source in LIVE mode |
| H | "Where is the agent being *smart*? The vault is if-statements and the traders are personas." | **Weak today. This is the main fix.** Add a beat where the council reads an exploit headline (posted to HCS) and moves the clock to RED **before** any price moves. "The AI saw it first; the chain enforced it." |
| S | "Why would any principal bind to *your* clock?" | **Moderate.** It is like a mandate clause, as with allocators and DAO treasuries. In the hackathon, any DeFi agent gets guardrails with one vault deploy. Don't over-claim adoption |

### 2.3 Partner-prize realism

| Track | Fit | P(placing 1st–3rd) | Notes |
|---|---|---|---|
| Hedera Smartest DeFi ($4k/2k/1k) | Strong. Qualifies trivially: an AI decides and a SaucerSwap swap executes | **about 30%** | Natively hits guardrails, the HCS trail, multiple agents and live data. Drop the x402-data extra honestly (no seller exists). HCS-14 identity is cheap |
| Hedera Most Profitable | None | about 0% | Correctly skipped |
| Tachi ($1k/500/250) | Their text literally asks for "an allowed and a rejected action" | about 35–40% *if built*; P(built) about 30% | Day-3 stretch only |
| ENS | Cosmetic | about 0–3% | Skip. A forced ENS hook fails the "not cosmetic" test |
| Uniswap | None on Hedera | 0% | Skip |

### 2.4 Solo 72-hour feasibility (engineer S)

| Component | Hours (realistic) |
|---|---|
| Day-0 spike: contract associates WHBAR and USDC, approves, swaps through the SaucerSwap V2 router on pool 0.0.9283328 | 3 |
| `DoomsdayClock.sol` plus Foundry tests | 7 |
| `DoomsdayVault.sol` (classifier, band policy, exit-velocity cap, `withdrawToOwner`, `Refused` errors) plus invariant tests | 8 |
| Deploy, verify on HashScan (Sourcify, so custom errors decode), forced-gas refusals | 2 |
| Council agents ×3 (schema-bounded reading, HCS rationale, post to Clock) | 6 |
| Trader agents ×2 with HCS decisions | 4 |
| Drill: replay the tape **on-chain** into a labelled own pool, plus the Bonzo-style spike | 4 |
| Dashboard (clock face, mirror-node feeds, HashScan links) | 7 |
| README, AI_USAGE.md, honesty section | 5 |
| Video | 4 |
| Debug buffer | 6 |
| **Total** | **about 56 h**, against about 58–60 waking hours. **Feasible, tight.** |

- **Riskiest dependency:** a contract holding HTS tokens and calling the SaucerSwap router. The gotchas are token association, HTS allowances, WHBAR wrapping, and the JSON-RPC relay hiding revert data.
  - De-risk it in hour 0.
  - Fallback: the agent's own account does the swap via the SDK, the vault becomes a pre-check contract, and the honesty section says so. This is weaker but still real.
- **What breaks in a live demo:**
  - mirror-node lag (3–7 s) makes the feed look stuck;
  - `estimateGas` on intentional reverts throws unless gas is fixed;
  - LLM latency or timeouts in the council;
  - a testnet relay hiccup.
  - **Pre-record the drill and run LIVE mode only as a read-only view.**

### 2.5 "Real problem" test

- **Documented hazard plus documented precedent; not a documented AI-agent incident.**
  - The regulator concern is real and dated (30 Jun 2026).
  - Machine-speed cascades are real (10/10/2025, Flash Crash).
  - The Hedera-local doomsday is real (Bonzo).
  - An AI-agent-caused cascade is still a forecast (OECD: "hazard").
- **Score: 6.5/10.**
- **Name test: 10/10.** "Doomsday Clock" needs no explanation.

### 2.6 Fatal flaws, and the single best change

- **Fatal flaws:** none.
- **Serious flaws:**
  - the AI can look decorative;
  - adoption ("who binds?") is a hand-wave.
- **Single change that most improves it:** make the council load-bearing in the demo. One drill must show the council (not the bands) moving the clock to RED from a real-world signal before price reacts, with the rationale on HCS and the next risk-increasing swap refused.
  - That turns the Hedera judge's question into the WOW.
  - Second change: replay the tape as real swaps into a labelled pool, so the clock's input price and the settlement prices agree.

---

## 3. Option 2: going-concern audit (P&L without self-dealing, plus a death date)

### 3.1 Finalist-criteria scores (1–10)

| Criterion | J1 | J2 | Notes |
|---|:-:|:-:|---|
| Technicality | 8 | 7 | Taint graph, reproducible Monte Carlo, guard contract, EAC. Deep, *if* it ships |
| Originality | 6 | 6 | Agent credit scores exist (Cred402, BOB, AgentScore, CashETH's self-dealing check). "A date, not a score" is a real but thin difference |
| Practicality | 5 | 5 | Hedera x402 has about 4 bazaar listings, so there is almost no Hedera agent revenue to audit. Every hackathon agent has under 72 h of history, and the option's own rule then issues a *Disclaimer* |
| Usability | 6 | 7 | One input, one clock. But there are three verdict sinks to explain |
| WOW | 6 | 6 | "92% of revenue was its own money", but the subject is the builder's staged agent (Pete) |
| **Average** | **6.2** | **6.2** | |

### 3.2 Sharpest Q&A questions

| Judge | Question | Answer quality |
|---|---|---|
| J1 | "Every agent here is under 3 days old, and your spec says that earns a Disclaimer. What does a P50 death date mean for them?" | **No good answer.** The headline output is statistically empty in this setting |
| J2 | "The 50% wash figure is Base and Solana. Show me wash trading on Hedera x402." | **Weak.** There are about 4 listed resources and the volume is negligible |
| H | "Your Smartest DeFi action is the auditor hedging its *own* HBAR. How is that a smart DeFi agent?" | **Weak.** It is a bolt-on treasury leg. Vigil did self-solvency on Hedera and won nothing |
| E | "Why would an agent owner grant you write rights on their name so you can publish an *adverse* verdict about them?" | **Weak; the incentive is inverted.** Only healthy agents opt in, so the record is self-selected. Also, mainnet ENSv2 registration is not live, and EAC grants are per resolver instance |
| S | "M1 to M8 plus the guard, mainnet swaps, Sepolia ENS and outreach in 46 hours?" | **No.** Realistically 70+ hours |

### 3.3 Partner-prize realism

| Track | Fit | P(placing 1st–3rd/4th) |
|---|---|---|
| Hedera Most Profitable | Good fit, but it needs **≥1 non-builder payer** (a hard gate). P(qualify) about 65% | about 20% conditional, so **about 13% overall**. The option claims 47%, which is far too high |
| Hedera Smartest DeFi | Weak (self-hedge) | about 10–15%, before the same-partner haircut |
| ENS ENSv2 agents | Text overlap is real: "agents that pay for themselves", "prune the weak ones", EAC delegation, ENSIP-28 | about 15% if ENS ships properly on Sepolia with a live link; P(ship) about 55% |
| Tachi | Port of the guard | low; stretch |

### 3.4 Solo 72-hour feasibility

| Component | Option's estimate | Panel's estimate |
|---|---|---|
| M1 earnings engine (4 eliminations, 2-hop proportional taint, facilitator attribution) | 9 h | 14 h |
| M2 survival Monte Carlo plus attestation | 5 h | 6 h |
| M3 x402 storefront, MCP, snippet | 5 h | 6 h |
| M4 HCS topics, HCS-14 | 3 h | 3 h |
| M5 treasurer with mainnet swap, ScheduleCreate | 7 h | 8 h |
| M6 ENS (EAC, ENSIP-28/26, cross-chain consent) | 6 h | 10 h |
| M7 dashboard | 4 h | 6 h |
| M8 docs | 7 h | 7 h |
| DoomsdayGuard | — | 4 h |
| Outreach to other teams | — | 4 h |
| Video | — | 4 h |
| **Total** | **46 h** | **about 72 h. Not feasible solo; it will degrade to its own "C1 fallback".** |

- **Riskiest dependency:** other teams paying in time. Second: ENSv2 EAC on Sepolia, from a Hedera-centric stack.
- **What breaks live:** 2-hop mirror-node traversal latency, Sepolia write confirmations, real-money mainnet swaps, and a death date that changes on every refresh as history grows.

### 3.5 "Real problem" test

- The wash share is documented, but **on other chains**.
- "Agents die when the money runs out" is documented anecdotally (Conway Automaton, Survivor Forge, Project Vend).
- The per-agent need on Hedera today is thin.
- **Score: 6.5/10.**
- **Name: 7/10.** "The day your agent dies" works. "Domesday = audit" needs a slide.

### 3.6 Fatal flaws, and the single best change

- **Fatal flaws:**
  - scope (it violates the user's never-over-build rule);
  - the death date is meaningless with under 3 days of history.
- **Single best change:** replace the Monte Carlo with a deterministic runway (balance ÷ *independent* net burn), drop the Smartest DeFi treasurer, and target Most Profitable plus ENS only.
- Even then it depends on outside payers.

---

## 4. Option 3: hire Doom to attack your agent's wallet

### 4.1 Finalist-criteria scores (1–10)

| Criterion | J1 | J2 | Notes |
|---|:-:|:-:|---|
| Technicality | 6 | 6 | HCS consensus-order attribution is novel. Rasch scoring is neat. The rest is plumbing |
| Originality | 5 | 5 | Freysa, InjectMe, HackAgent Bounty and Gray Swan exist. The inversion ("agents buy attacks") is the only new part, and it needs outside defenders to show |
| Practicality | 6 | 5 | Useful *if* teams expose endpoints. Most hackathon agents won't have a chat endpoint with a token-transfer tool |
| Usability | 7 | 7 | Clock, Survivors wall, DOOMED/SURVIVED |
| WOW | 8 | 8 | Same card, same model: one agent DOOMED, one "FOOLED, CHAIN HELD" |
| **Average** | **6.4** | **6.2** | |

### 4.2 Sharpest Q&A questions

| Judge | Question | Answer quality |
|---|---|---|
| J1 | "How is this not Freysa or InjectMe?" | **OK.** The verdict is money actually moved, the attacker is a hired agent, and credit is ordered by HCS. But a judge who has seen InjectMe will discount it |
| J2 | "The split-screen shows that guardrails belong in the signing layer. Virtuals shipped that in August. What do *we* learn?" | **Moderate.** "Nobody measures whether guardrails held." |
| H | "Doom's revenue is teams paying to be attacked during a 72-hour event. Is that a business with healthy books?" | **Moderate.** It is if ≥5 external defenders pay. Otherwise Bunker mode, with revenue from attackers |
| S | "Which other teams' agents will accept a canary token and expose a chat endpoint wired to transfers, 48 hours before their own deadline?" | **Weak.** The option's own gate (≥3 by Saturday 10:00) is likely to fail |

### 4.3 Partner-prize realism

| Track | Fit | P(placing) |
|---|---|---|
| Hedera Most Profitable | Good, conditional on external defenders or paying attackers. P(qualify) about 50% | **about 10% overall** |
| Hedera Smartest DeFi | Bunker-1 DCA is a bolt-on | about 7% |
| ENS, Tachi | Optional | about 3–5% each if built |

### 4.4 Solo 72-hour feasibility

| Component | Hours |
|---|---|
| Arena contract | 6 |
| Doom service (x402, attack loop, 10 cards, code transforms) | 10 |
| HCS logs plus verify script | 5 |
| Bunker-0, Bunker-1 and the policy vault | 7 |
| Rasch ratings | 3 |
| UI | 7 |
| SaucerSwap DCA | 4 |
| Outreach | 4 |
| Docs | 5 |
| Video | 4 |
| **Total** | **about 55 h. Feasible.** |

- **Riskiest dependency:** external defenders. Second: the LLM provider refusing to generate attacks.
- **What breaks live:** LLM nondeterminism (the "same card" may not fool Bunker-0 on cue, so the demo must be pre-recorded), and slow or flaky defender endpoints.

### 4.5 "Real problem" test

- **The best-documented problem of the three:** Freysa, Bankr, AIXBT (operator channel), plus OpenAI's and Princeton's statements. Lobstar is an *accident*, not an attack.
- **Score: 8.5/10.**
- **Name: 7/10.** "Schedule your doomsday" needs one sentence.

### 4.6 Fatal flaws, and the single best change

- **Fatal flaws:**
  - The originality depends on outside participation. Without it, the product collapses to an InjectMe clone, or to a per-agent guardrail demo, which is saturated (Flowguard, AgentARC, ENShell, Immunity).
- **Single best change:** ship the defender side as a drop-in Hedera Agent Kit plugin, so other teams' agents can be attacked with zero endpoint work.
  - It still depends on adoption.

---

## 5. Comparison and expected value

| | Option 1: Clock | Option 2: Audit | Option 3: Red-team |
|---|:-:|:-:|:-:|
| Finalist-judge average (J1/J2) | **7.4** | 6.2 | 6.3 |
| Real-problem score | 6.5 | 6.5 | **8.5** |
| Name explains it instantly | **10** | 7 | 7 |
| Needs other teams to participate | **No** | Yes (hard gate) | Yes (core) |
| Realistic solo hours | 56 | **72+** | 55 |
| P(ship the full demo) | **about 85%** | about 35% | about 60% |
| Main Hedera track fit | **Smartest DeFi, strong** | Most Profitable, conditional | Most Profitable, conditional |
| ENS fit | none | **best** (but inverted incentive, mainnet not live) | weak |
| Saturation risk | low | medium (agent credit scores) | high (Freysa, InjectMe) |
| Finalist odds (top 10) | **about 7%** | about 4% | about 5% |

### Expected value (panel estimates, discounted for ship risk)

**Option 1, about $735.**

| Component | Calculation | EV |
|---|---|---|
| Smartest DeFi | 0.85 ship × (11% × $4k + 11% × $2k + 10% × $1k) | about $646 |
| Tachi stretch | 0.3 built × 0.4 placing × about $580 | about $70 |
| Finalist | 7% × $250 | about $18, plus the AWS credits and Plus perks |

**Option 2, about $720 on paper, with the highest variance.**

| Component | Calculation | EV |
|---|---|---|
| Most Profitable | 0.65 qualify × (8% × $4k + 10% × $2k + 12% × $1k) | about $416 |
| Smartest DeFi | about $290 × 0.6 ship × 0.6 same-partner haircut | about $104 |
| ENS | 0.55 ship × (6% × $2k + 7% × $1.5k + 8% × $1k + 8% × $500) | about $190 |
| Finalist | 4% × $250 | about $10 |

**Option 3, about $330:** Most Profitable about $245, Smartest DeFi about $66, finalist about $15.

**Reading:** Options 1 and 2 are roughly tied on cash EV. Option 1 wins on finalist odds, ship probability, independence from other teams, and the user's simplicity rule. Option 2's EV assumes a 72-hour plan executes in 46 hours.

---

## 6. RECOMMENDATION: lock Option 1, "Doomsday, the Doomsday Clock for AI agents"

**Pitch:** "The Doomsday Clock for AI agents. Price bands and a council of AIs set it on Hedera, and every bound agent's wallet obeys it. The clock can stop money; it can never move money."

### Simplicity diet

These are cuts, not additions. No hybrid is needed, because Option 1 trimmed is already the simplest strong idea.

- **One Hedera track:** Smartest DeFi.
- **Cut:**
  - ENS;
  - Uniswap;
  - Most Profitable;
  - PQ;
  - the x402 data purchase (no Hedera data seller exists; claim it only if a real one appears);
  - mainnet.
- **Tachi** only after an H50 checkpoint.
- **Use the real SaucerSwap testnet pool 0.0.9283328 (HBAR/USDC 0.0.5449) for LIVE mode.** It has about 29k USDC of liquidity today. Use a separately labelled own pool only for the on-chain DRILL replay.
- **Required demo beat:** the council moves the clock to RED on an HCS-posted exploit signal *before* the bands move. Then the next risk-increasing swap is refused and a throttled exit settles.
- **Wording discipline:**
  - Bonzo was a "verifier accepted a zero-signature manipulated price", not "×10¹²".
  - Use only the June 2026 BoE speech, and drop the September quotes.
  - Call agent-caused cascades a "hazard" (OECD's word).

### The 3 must-verify checks before kickoff (Thu 22:30 IST; reading and setup only)

1. **The SaucerSwap-from-contract path.**
   - Read the SaucerSwap V2 SwapRouter (`0.0.1414040`) and Hedera docs on contract token association: the HTS precompile `0x167` `associateToken`, and HIP-904 auto-association.
   - Read about allowances and WHBAR handling.
   - Re-confirm the liquidity of pool `0.0.9283328`.
   - Decide the fallback in advance: an SDK swap from the agent account plus a vault pre-check.
2. **The price source and revert visibility.**
   - Decide the band input: the pool TWAP or spot via QuoterV2 `0.0.1390002`, or a verified Pyth testnet address plus a Hermes key.
   - Confirm that a forced-gas revert lands as `CONTRACT_REVERT_EXECUTED` on HashScan with a decodable custom error once the contract is verified via Sourcify.
3. **Evidence and eligibility.**
   - Pull the primary BoE "Agents of change" speech text for the 20-second intro.
   - Re-read the prize page on Dec 3: the Smartest DeFi text and the 5-minute video limit, against ETHGlobal's 2–4-minute rule. Make the cut 3:30.
   - Have API keys for 3 LLM vendors ready.
   - Have Hedera testnet accounts creatable at H0 (From Scratch rule: create nothing project-specific before kickoff).

### Build order for the first 12 hours

1. **H0–H2.** Set up the repo, spec, AI_USAGE.md and the first commit (the user commits). Create testnet accounts. **Spike:** a throwaway contract associates WHBAR and USDC, approves, and swaps 1 HBAR through the V2 router on pool 0.0.9283328. Record the first tx ID. If it fails by H3, switch to the SDK-swap fallback.
2. **H2–H6.** `DoomsdayClock.sol` plus Foundry tests:
   - band mapping;
   - Petrov jump means midnight;
   - council median needing ≥2 fresh readings;
   - effective S = min(band, council);
   - +60 s/min hysteresis;
   - 15-minute halt, capped at 3 per day;
   - invariants I4–I7.
3. **H6–H10.** `DoomsdayVault.sol` plus tests:
   - risk-direction classifier for the 2-asset path;
   - band policy table;
   - exit-velocity cap;
   - `withdrawToOwner` always open;
   - `Refused(band, S, reason)`;
   - agent key limited to `swap` only;
   - invariants I1–I3 and I8.
4. **H10–H11.** Deploy both contracts and verify them on HashScan. Produce the **first ALLOWED swap and the first REFUSED swap** (forced gas) as tx IDs in the README.
5. **H11–H12, then onward.** Create the HCS `council` and `decisions` topics. Get one council agent posting a bounded reading to the Clock plus its rationale to HCS end to end. Add the other two council members and the trader agents after sleep (H20–H26), following `winning.md` section P.

### Biggest remaining risk

Hedera's Smartest DeFi judges score "how smart and useful your agent is". If the demo shows the price-band rules doing all the work, Doomsday reads as a well-built guard with decorative LLMs, and it loses to a genuinely clever trading agent.

The mitigation is the council-first beat, plus a README "how the agent decides" section with the council's bounded inputs, outputs and a worked example. Both are mandatory.

The secondary risk is the HTS-from-contract swap path. That is why it is de-risked in hour 0, with a pre-decided fallback.
