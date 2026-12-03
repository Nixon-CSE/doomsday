# Option 1: "Crazy Doomsday". Ideation and validation for the project "Doomsday"

**Squad:** Crazy Ideas (Option 1). **Date:** 2026-12-02 (hacking opens Thu Dec 3, 22:30 IST).

**Scope:** ideation and validation only. No project code was written, as the From Scratch rule requires.

**Inputs read:**
- `winning.md` (sections D, G, H, I0, L, M, S).
- The ETHGlobal sponsor winner patterns report.
- The post-quantum agentic payments report.
- `winner_simplicity_and_pq_prior_art.md`.
- The live prize pages copied on 2026-12-01.
- Prior-art dataset `listing.jsonl` (5,684 projects) and `projects.jsonl` (winners), streamed with `python3 -I`.
- About 25 web searches and page reads (sources are in section 10).

Scratch notes are in `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/o1/` (`grep.py` and `evidence_notes.md`).

---

## 0. TL;DR

**CHAMPION: Doomsday, the Doomsday Clock for AI agents.**

> A public Doomsday Clock on Hedera, set by hard price bands plus a 2-of-3 council of AI agents. Every bound agent's vault obeys it:
> - near midnight, agents can only sell slowly;
> - at midnight, they cannot trade at all;
> - the clock itself can never move a cent.

**The problem:**
- On **30 Jun 2026** the Bank of England said AI trading agents acting "identically" could trigger a "market meltdown", and said it was assessing market-wide circuit breakers and AI "kill switches".
- On **21 Sep 2026** Deputy Governor Breeden said the idea is "very worth exploring" but that she is "not entirely clear" how it would work in practice.
- Crypto has no exchange-level circuit breaker. On **10 Oct 2025**, about **$19B** was liquidated in 24 hours.
- On **11 Jul 2026**, Hedera's largest lender, Bonzo, lost **$9.05M in 8 seconds** to a price that was inflated about 10¹²×.

Doomsday is a working, on-chain answer to "how would a kill switch for AI agents actually work?"

**Why it is strong:**
- **Originality:** zero prior hits for "doomsday clock", a "risk clock" or a market-wide agent breaker in 5,684 ETHGlobal projects. Per-agent kill switches exist; a shared clock does not.
- **Hedera fit:** it covers every "Smartest DeFi Agent" extra (live data, guardrails, HCS audit trail, multiple agents, x402 data, HCS-14 identity).
- **Watchable moment:** we replay 10/10/2025. A swarm of agents tries to "buy the dip" and every attempt is refused on HashScan, while orderly exits settle on SaucerSwap.

**RUNNER-UP: Doomsday as the *Domesday Book* for AI agents, or "Judgment Day for agent revenue".**
- **Problem:**
  - About 89% of x402 dollar volume is wash, test or internal activity (Visa + Artemis, data as of 21 Apr 2026).
  - TRM Labs (Sep 2026) found only 0.6–7.5% of filtered x402 commerce is plausibly agentic.
- **Product:** an agent that holds an inquest on any agent's books on Hedera and publishes a verdict anyone can re-run on HCS.
- **Best fit:** Hedera **Most Profitable Agent**.
- **Weaknesses:** less crazy, and awkward optics, because it effectively polices other teams.

**Confidence (honest):**
- Advance past async round 1 (top ~20%): **about 60%**.
- Top-10 finalist: **about 15–20%** (base rate for async finalists is 1–2%).
- Hedera Smartest DeFi placement (1st to 3rd): **about 35–40%**.
- Tachi placement if entered: **about 35–45%** (small and unknown field).

---

## 1. Constraints we designed against

- **The name is fixed as "Doomsday"** and has to explain the product in one breath.
- **72 hours, solo.** Strong Solidity and TypeScript; can build LLM agents.
- **Partners:**
  - **Hedera $15k.** Most Profitable $7k or Smartest DeFi $7k; one partner pick covers both.
  - **Uniswap $5k and ENS $5k.** Track text is still "coming soon".
  - **Tachi $1,750.** Guarded DeFi on Bitcoin Signet, showing one allowed and one rejected action.
- **Hard facts:**
  - Bonzo is paused, so there is no live lending on Hedera.
  - Uniswap v4 is not on Hedera.
  - Hedera has no post-quantum signatures until 2027.
- **Avoid the saturated list** in `winning.md` section H: chat copilots, LP rebalancers, fee/MEV/RFQ hooks, copy-trade bots, registries, hiring marketplaces, generic x402 sellers, iNFT pets, Q-Day wallets, dead-man switches and liquidation guardians.
- **Winning shape** (`winning.md` sections G and D):
  - a recognisable pain opened with a dated number;
  - one enforceable mechanism, with the LLM outside the trust boundary;
  - proof a stranger can check;
  - one watchable refusal followed by a settlement;
  - a one-line pitch.

---

## 2. Concept-mining table (concept → real problem → evidence → crazy twist)

| # | Doomsday concept | Real, documented problem in agentic markets or payments it maps to | Evidence (dated) | Crazy twist (product seed) |
|---|---|---|---|---|
| 1 | **Doomsday Clock** (Bulletin of the Atomic Scientists; **85 s to midnight**, set 27 Jan 2026, the closest ever; set yearly by the Science & Security Board) | No shared, public "how close to catastrophe" signal that machine traders must obey. Crypto has no market-wide circuit breaker. | BoE (Breeden) 30 Jun 2026: AI agents could trigger a "market meltdown"; BoE assessing "market-wide circuit breakers" and AI "kill switches". Breeden 21 Sep 2026: "not entirely clear" how it would work. Oct 10 2025: ~$19B liquidated in 24 h. | **A Doomsday Clock that AI money must obey.** Price bands plus an AI council set it; bound agents' vaults refuse risk near midnight. → **CHAMPION** |
| 2 | **Circuit breakers** (NYSE/SEC market-wide breakers adopted Oct 1988 after Black Monday; revised 1 Jun 2012 to 7/13/20% after the 6 May 2010 Flash Crash, when the old breakers never fired) | DeFi and agent wallets have nothing equivalent. ERC-7265 (Jul 2023) proposed protocol outflow limits and was never widely adopted. | SEC release 2012-107; ERC-7265 coverage (The Block, 2023-07-04) | Port the market-wide breaker to the **agent's wallet**, not the venue. That is the only layer an agent cannot route around. (Folded into #1.) |
| 3 | **Stanislav Petrov, 26 Sep 1983** (refused to launch on a single false sensor) | Agents and protocols act on **one price source**. | Bonzo (Hedera) 11 Jul 2026: Supra verifier accepted a tampered price (~10¹²×) and $9.05M left in 8 s. Binance's internal-orderbook oracle on 10 Oct 2025 led to $283M in compensation. | **"Petrov rule":** a single implausible jump sets the clock to midnight. (Folded into #1 as the deterministic band.) |
| 4 | **Soviet "Dead Hand" / Perimeter** (automatic retaliation; fail-deadly) | Automated actions that cannot be stopped once triggered. Agents are talked into moving money. | Grok/Bankr wallet drained ~$150–204k via a hidden instruction, 4 May 2026 (OECD AI incident 2026-05-04). | "The Soviets built a Dead Hand that fails deadly. We built one that **fails safe**." It is the champion's design principle, not a product. |
| 5 | **Domesday Book (1086)**, William's ledger of who holds what, for the geld tax; called "the Book of Judgment" because, like the Last Judgment, it could not be appealed | **Fake agent revenue.** Agent-payment metrics are mostly wash, test or self-dealing, and directories, lenders and judges can't tell. | Visa + Artemis (data as of 21 Apr 2026): $135.7M raw → $15.0M adjusted (89% removed). TRM Labs (Sep 2026): $52.7M → $25.62M plausible, 0.6–7.5% agentic. a16z/Allium (Dec 2025): $24M reported vs $1.6M filtered. Artemis via Forkast (10 Jul 2026): ~50% artificial. | **Judgment Day for agent revenue:** an inquest agent publishes a re-runnable verdict on HCS. → **RUNNER-UP** |
| 6 | **Doctor Doom's Doombots** (decoys sent in his place) | Agents are broken by adversarial prompts; nobody tests them with real money before attackers do. | Gray Swan × UK AISI challenge (8 Mar–6 Apr 2025): 1.8M attempts, 62k successful breaks, all 22 agents broken. Grok/Bankr (May 2026). | **We send Doombots to rob your agent first.** Paid red-teaming where a payment to a canary account is the objective breach proof. → #3 |
| 7 | **Avengers: Doomsday** (release 18 Dec 2026; RDJ as Doom; "incursions", where universes collide, are likely but unconfirmed) | Agents that are each other's price input loop into runaway prices (reflexive pricing). | 2011 Amazon "Making of a Fly" listing at $23,698,655.93 from two repricing bots. Knight Capital lost $440M in 45 min (1 Aug 2012). | "Incursion breaker" that detects agent-to-agent price loops. **No crypto-agent incident documented**, so this is R2 (plausible but unevidenced). |
| 8 | **Doom's time platform** (time travel) | Irreversible agent payments. | x402 is pay-first. | "Undo window" for agent payments. **Saturated:** Shikigami (Hedera undo escrow, Mumbai), Clawback, UnSend, VerifyPay. |
| 9 | **Latveria** (sovereign state run by one man; diplomatic immunity) | Agents as legal or economic entities. | Agent legal entity and IPO projects already exist (e.g. Slopstock, a finalist). | Not pursued (prior art). |
| 10 | **Svalbard Global Seed Vault** (black-box deposits; first withdrawal by ICARDA in 2015 after Aleppo's genebank was lost) | Agent state, keys or funds stranded when the host dies. | Generic key-loss data only; weak for agents. | "Agent resurrection vault". R2/R3, close to dead-man switches. Not pursued. |
| 11 | **Thwaites "Doomsday Glacier"** (slow melt, then tipping point) | Yield-bearing stables quietly losing backing, then collapsing. | xUSD/deUSD collapses (Nov 2025); USDe on Binance at $0.65 (Oct 2025). | Backing-melt monitor. Crowded: depeg monitors and hooks (7 listings; Canary, a NY 2026 finalist). |
| 12 | **E-4B "doomsday plane" / Looking Glass** (continuity of command) | Agent operations die with a single facilitator, LLM or cloud outage. | AWS us-east-1 outage (20 Oct 2025); Cloudflare outage (18 Nov 2025). | Failover command post for agents. Ops-heavy, low WOW. Not pursued. |
| 13 | **Preppers / go-bags** | Exiting during exploits and depegs before humans wake up. | Bybit $1.46B (21 Feb 2025); USDC at $0.87 (11 Mar 2023). | Pre-packed exits. **Saturated:** Umbra, Panic Protocol, Bunkermode, Heartbeat, Lazarus, Agent-911. |
| 14 | **Doomsday argument / Gott's Lindy** | How much to trust a new counterparty agent. | Weak. | Age-based exposure caps. Thin. Not pursued. |
| 15 | **Conway's Doomsday rule** (4/4, 6/6, 8/8, 10/10 and 12/12 share a weekday every year) | None; it is a hook only. | 2025's doomsday was Friday, and **Fri 10/10/2025 was the $19B day**. | Video line only: "In Conway's calendar 10/10 is always a doomsday. Last year it was literal." |
| 16 | **Nuclear two-person rule / PAL** | A single compromised agent signs alone. | Bankr (2026); Gray Swan transfer results (attacks transfer from robust models to weaker ones, not the reverse). | Two different-vendor AIs as a Hedera ThresholdKey. Crowded: 7 winners used ThresholdKey co-signing. |
| 17 | **Dr. Strangelove's Doomsday Machine** ("the whole point… is lost if you keep it a secret!") | Commitment devices only deter if they are public and automatic. | Film (1964); deterrence theory. | Supports the champion: the clock must be **public**, on HCS, to coordinate agents. |
| 18 | **Q-Day** | Long-lived payment evidence (see the PQ report). | NIST IR 8547 (final 27 Oct 2026). | Belongs to the PQ squads. **Not used here**: clock readings expire in minutes, so PQ would only decorate. |
| 19 | **Financial doomsdays** (bank runs, depegs, exploits) | Lockstep machine selling turns drops into cascades. | Oct 10 2025: ~75% of liquidations happened before USDe even deviated (Binance data). Breeden warns agents act "identically". | A stop-loss **is** a cascade (everyone's trigger is the same level); a circuit breaker **stops** one. That insight is the core of #1. |
| 20 | **AI doomsday / p(doom) / kill switches** | Agent kill switches are per-operator, not market-wide. | Axios, 10 Sep 2026: "The scramble to build AI kill switches before disaster strikes". KILLSWITCH.md spec (docs only). Search found no open, shared, cross-operator stop protocol. | Market-wide, graduated, public kill switch. That is #1. |

---

## 3. Candidates (10) and prior-art greps

The greps run over the name and tagline in `listing.jsonl` (n = 5,684) and the full text of `projects.jsonl` winners. "won" means the listing has any prize. The web check is summarised per row.

| ID | Candidate (one line) | Dataset grep (listing hits / won · winners full text) | Closest prior art (web + dataset) |
|---|---|---|---|
| **C1** | **Doomsday Clock:** a market-wide, graduated circuit breaker that bound agents' vaults obey; set by price bands plus a 2-of-3 AI council on Hedera | "doomsday clock / risk clock / defcon / seconds to midnight": **0 / 0 · 0**. Taglines containing "clock": **0**. Agent kill switch: 1 / 0 (Kusari) · 4 (BorrowBot finalist, Batas ENS 2nd, Capsule, Monte Carlo). Circuit breaker / kill switch / panic: 8 / 3 · 19. "Council of agents": 1 / 0. Hedera winners with circuit-breaker language: **0** relevant. | All **per-agent or per-protocol**: Kusari (ENS kill switch per owner), BorrowBot (ENS "constitution" with a kill switch), Batas (revocable ENSv2 mandate), Flowguard/CircuitBreaker (per-tx firewall), Tripwire (protocol pause), Umbra (auto-evacuate, which sells *into* the crash), ERC-7265 (protocol outflow limits). Chainlink hack-26: Aegis AI and SentinelCRE (per-protocol). Web: no shared, market-wide agent stop protocol found. TradFi market-wide breakers are the model. |
| **C2** | **Domesday:** inquest of an agent's revenue (arm's-length vs self-dealt), verdict on HCS, sold to lenders, directories and agents | wash / fake volume: 1 / 0 (Plainsight). Revenue verification / attestation: 2 / 0 · 15 (none on agent revenue). | Artemis and TRM filters (analytics reports), x402stats (dashboard), Plainsight (launchpad wash catch). **No per-agent, re-runnable, on-chain verdict** that a contract consumes. |
| **C3** | **Doombots:** paid red-team that tries to rob your agent; a payment to a canary account proves the breach; bounty escrow; expiring "survived" certificate | red-team / jailbreak / Freysa: 4 / 0 · 3. honeypot / canary / decoy / tripwire: 5 / 1 (unrelated). | Freysa (Nov 2024, $47k game), Gray Swan Arena, Lakera Gandalf, Spieon (Open Agents, no prize). |
| C4 | **Dead Hand tripwire:** bait secrets in an agent's context; using the bait atomically freezes the real vault | honeypot etc.: 5 / 1. | Thinkst canary tokens, Rebuff canary words. Covers exfiltration, **not** payment hijacking, which is a coverage gap. |
| C5 | **Two-Key Launch:** two different-vendor AIs must both sign transfers above X (Hedera ThresholdKey) | two-man / dual control: 0 / 0 · 7. | ThresholdKey co-signing (7 Hedera winners), Zuno's critic, maker-checker. |
| C6 | **Doomsday Cover:** an AI insurer agent sells parametric depeg or exploit cover to other agents | insurance: **40 / 9** · 45. Agent insurance: 8 / 2. | **Surety** (Tokyo 2026: parametric insurance for AI agents with ENSv2 policies), **Canary** (NY 2026 finalist: depeg cover markets), REPAYD, Ensura. **Saturated.** |
| C7 | **Go-Bag:** pre-packed exits that an agent can trigger but never redirect | evacuate / rescue: 9 / 2 · 10. | Umbra, Panic Protocol, Bunkermode, Heartbeat, Lazarus, Agent-911. **Saturated.** |
| C8 | **Time Platform:** undo window for agent payments (Hedera Scheduled Tx) | reversible / undo / chargeback: 7 / 1 · 34. | Shikigami (**Hedera** undo escrow), Clawback, UnSend, VerifyPay, Aegis402. **Saturated.** |
| C9 | **Incursion breaker:** detect and halt agent-to-agent reflexive price loops | loop / collusion / cascade: 6 / 2 · 17. | No direct prior art, but also no documented crypto-agent incident (R2). |
| C10 | **Agent Living Will:** an on-chain resolution plan (pro-rata refunds) when an agent goes insolvent | bankrupt / insolvent / solvency: 10 / 4 · 9. | Vigil (Hedera agent solvency surveillance), Lazarus (heirs). Agent-specific harm is weakly documented. |

---

## 4. Scores (1–10) and ranking

- **Reality:** a documented, dated problem.
- **Simplicity:** a one-sentence flow and 4–6 parts.
- **Originality:** greps plus web checks.
- **WOW:** a remembered, watchable moment.
- **Partner:** Hedera, ENS, Uniswap or Tachi tech that is load-bearing.
- **72h:** buildable solo in 72 hours.

| ID | Reality | Simplicity | Originality | WOW | Partner | 72h | **Total /60** | Note |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| **C1 Doomsday Clock** | 9 | 8 | 9 | 9 | 9 | 8 | **52** | Central-bank-documented need, a real Hedera exploit and a $19B day; zero prior art for a shared clock; every Hedera DeFi extra covered |
| **C2 Domesday (revenue)** | 9 | 7 | 7 | 7 | 8 | 7 | **45** | Hardest numbers; Most Profitable fit; less crazy; the LLM risks looking decorative |
| **C3 Doombots red-team** | 8 | 6 | 6 | 9 | 6 | 6 | **41** | Jaw-dropping, but Freysa and Gray Swan prior art; depends on other teams exposing endpoints |
| C5 Two-Key Launch | 7 | 8 | 4 | 6 | 7 | 9 | 41 | Crowded (ThresholdKey co-sign) |
| C4 Dead Hand tripwire | 7 | 7 | 7 | 8 | 5 | 7 | 41 | Doesn't stop payment hijacking |
| C7 Go-Bag | 8 | 9 | 2 | 5 | 6 | 9 | 39 | Saturated |
| C6 Doomsday Cover | 8 | 6 | 3 | 7 | 8 | 6 | 38 | Surety and Canary prior art |
| C8 Time Platform | 7 | 8 | 2 | 5 | 7 | 8 | 37 | Shikigami on Hedera already |
| C10 Living Will | 4 | 7 | 6 | 5 | 7 | 8 | 37 | Weak agent evidence |
| C9 Incursion breaker | 5 | 5 | 8 | 8 | 5 | 5 | 36 | Undocumented for crypto agents |

**Top 3:** C1 Doomsday Clock (champion), C2 Domesday (runner-up), C3 Doombots.

---

## 5. Why C1 beats C2 and C3 (the deciding arguments)

1. **The problem is named by the most credible possible authority, recently, and left unsolved.**
   - A central bank said publicly (30 Jun 2026) it wants a kill switch for AI traders.
   - Three months later (21 Sep 2026) it said it did not know how one would work.
   - We demo one that works.
2. **It has its own Hedera doomsday.** Bonzo, 11 Jul 2026: $9.05M in 8 seconds via a ~10¹²× price. That gives the Hedera judges a local, painful reason to care. The "Petrov rule" (an implausible jump means instant midnight) is exactly the missing guard.
3. **A crisp, non-obvious insight that judges remember:** "A stop-loss *is* a cascade, because every bot's trigger sits at the same level. A circuit breaker is how markets *stop* one." Per-agent kill switches protect one owner; only a **shared** clock coordinates many agents, which is the BoE's lockstep concern.
4. **The LLM sits fully outside the trust boundary, by construction.** The council can only *restrict* (it can push the clock toward midnight); it can never move funds. The trader LLM can propose anything, and the vault enforces. The tagline is **"The clock can stop money. It can never move money."**
5. **Maximum Hedera "Smartest DeFi Agent" coverage:** a real DeFi action on SaucerSwap, live data, guardrails, an HCS decision trail, multiple agents coordinating and competing, x402-paid data, and HCS-14/ERC-8004 identity. All six extras are natural, not bolted on.
6. **C2 is the better business but the weaker show.** C3 is the better show but has weaker originality and depends on other teams.

---

## 6. CHAMPION SPEC: **Doomsday, the Doomsday Clock for AI agents**

### 6.1 One-line pitch

**"Doomsday is the Doomsday Clock for AI agents. It is set on Hedera by hard price bands and a council of AI agents, and every bound agent's wallet obeys it. Near midnight agents can only exit slowly; at midnight they can't trade at all; and the clock itself can never move a cent."**

Shorter versions for the showcase card:
- "A market-wide kill switch for AI traders that actually works."
- "The Doomsday Clock, but AI money has to obey it."

### 6.2 Why the name "Doomsday" says what it is

- Everyone already knows the Doomsday Clock: a public dial of how close we are to catastrophe, where **midnight = disaster**.
- So "Doomsday" plus a clock face explains the product with no words: a public clock, and when it nears midnight the machines stop.
- It also rides two zeitgeists:
  - the real clock was set at **85 seconds to midnight** on 27 Jan 2026;
  - *Avengers: Doomsday* opens **18 Dec 2026**, 12 days after submission.
- Etymology bonus for Q&A: "doom" means *judgment*. Like the Domesday Book, the clock's ruling can't be appealed by the agent; only its human owner can step in.

### 6.3 The real problem (dated sources)

| # | Date | Source | What it documents |
|---|---|---|---|
| 1 | **30 Jun 2026** | BoE Deputy Governor Sarah Breeden at ECB Sintra (The Next Web 30 Jun 2026; OECD AI Incidents Monitor entry 2026-06-30-3e93 lists FT "Put a 'kill switch' in AI traders to stop meltdown, says Bank of England", Telegraph, Reuters 7 Jul) | AI trading agents could trigger a "market meltdown" and "amplify volatility in stress" by acting "identically". The BoE is assessing "market-wide circuit breakers", AI "kill switches" and recovery mechanisms. The OECD classes it as an *AI hazard*: no agent-caused crash yet. |
| 2 | **21 Sep 2026** | Breeden, reported by CLS (22 Sep) and Crypto Briefing (21 Sep) | Kill switch is "very worth exploring", but she is "not entirely clear" how it would operate. Requiring human approval of every agent action is unrealistic. **The design gap is officially open.** |
| 3 | **10–11 Oct 2025** | CoinGlass via Yahoo/Decrypt; The Block (12 Oct 2025); CoinGecko explainer | About $19B liquidated in 24 h across ~1.6–1.7M accounts, the largest ever. USDe hit ~$0.65 on Binance's internal oracle; Binance paid $283M. ~75% of liquidations happened before USDe deviated, so it was a **machine cascade**. Crypto has no market-wide breaker. |
| 4 | **11 Jul 2026** | The Block, Cointelegraph, The Defiant | **Hedera's** Bonzo Lend: 250 SAUCE turned into $9.05M borrowed in **8 seconds** after the Supra verifier accepted a tampered (~10¹²×) price. Protocol paused; TVL fell 77%. |
| 5 | **17 Oct–3 Nov 2025** | Alpha Arena Season 1 (Forklog, GNcrypto, Decrypt) | 4 of 6 frontier LLMs lost real money trading autonomously. Nof1's founder: "It's not yet feasible to directly hand over money to an LLM and let it trade on its own." |
| 6 | **4 May 2026** | OECD AI incident 2026-05-04; Cointelegraph | The Grok-linked Bankr agent was talked into sending ~$150–204k. Agents can be *told* to take risk; a clock-bound vault refuses regardless of the instruction. |
| 7 | **1 Jun 2012** (Oct 1988) | SEC release 2012-107 | The TradFi precedent: market-wide breakers adopted after Black Monday, revised to 7/13/20% after the 2010 Flash Crash, during which the old breakers never fired. |
| 8 | **Jul 2023** | ERC-7265 (Ethereum Magicians; The Block, 4 Jul 2023) | DeFi tried *protocol* circuit breakers (outflow rate limits). Never widely adopted, and none exist at the **agent-wallet** layer. |

**Problem line for the README (25 words):** "Regulators want a kill switch for AI traders but don't know how it would work. Crypto has no circuit breaker. On 10/10/2025, $19B vanished."

### 6.4 Mechanism

**One-sentence core flow:** price bands and a 2-of-3 AI council set the clock on Hedera; every swap a bound agent proposes goes through its Doomsday vault, which checks the clock and either settles on SaucerSwap or refuses on-chain.

**Components (5, plus one deep piece):**

| # | Component | What it is |
|---|---|---|
| 1 | `DoomsdayClock.sol` (Hedera EVM) | **Deep piece, part A.** Computes `secondsToMidnight` from the deterministic price band and fresh council readings; enforces hysteresis and halts; public view `secondsToMidnight()` and `band()` for any contract. |
| 2 | `DoomsdayVault.sol` (one per bound agent, Hedera EVM) | **Deep piece, part B.** Holds the agent's HTS tokens (ERC-20 facade). The agent key can only call `swap(...)`. Classifies each swap as risk-increasing or risk-reducing from its token path; applies the band policy (caps and exit-velocity limiter); calls the SaucerSwap router; reverts with `Refused(band, seconds, reason)`. `withdrawToOwner()` always works. |
| 3 | Council agents ×3 (TypeScript, one model vendor each) | Each reads live data (reference price, SaucerSwap pool state, one news or risk feed bought over **x402** on Hedera through Blocky402). Each produces a reading (0–900 s) with a rationale. The rationale goes to **HCS** topic `council` (chunked ≤1 KB) and the reading plus evidence hash and HCS sequence goes to the Clock. Identity via **HCS-14** (or ERC-8004 on Hedera EVM). |
| 4 | Trader agents ×2–3 (TypeScript, LLM) | Distinct personas: "Dip-Buyer", "Momentum", "Treasury". They read the clock and market, then propose swaps through their vaults. Decisions go to HCS topic `decisions`. Refusals are force-submitted with a fixed gas limit (skipping `estimateGas`) so they land on-chain as `CONTRACT_REVERT_EXECUTED` and are visible on HashScan. |
| 5 | Dashboard (Next.js) | A clock face in the Bulletin's style, the council feed (mirror node), and a per-agent feed of ALLOWED / REFUSED / SETTLED with HashScan links. A **Drill** panel replays "10/10/2025" or "Bonzo 7/11/2026". |

**Deep piece A: clock rules (all on-chain, all tested).**
- **Dial:** S ∈ [0, 900] s. Bands:
  - GREEN: S > 300
  - AMBER: 120 < S ≤ 300
  - RED: 0 < S ≤ 120
  - MIDNIGHT: S = 0
- **Band clock ("Petrov rule"):**
  - S_band falls with 5-minute and 60-minute drawdowns of the reference price (linear map, clamped).
  - **Any single update that moves more than J (e.g. ±50%, or ×10) sets S_band = 0 at once**; this is the Bonzo rule.
  - A stale feed caps S at AMBER (fail-safe).
- **Council clock:** each registered member posts (S_i, evidenceHash, hcsSeq). Readings expire after 10 min. councilS = **median of fresh readings, needing at least 2**. One member alone cannot move it.
- **Effective clock:** S = min(S_band, councilS). Any credible alarm wins, and the council can never override a hard-band midnight.
- **Hysteresis:** S may fall instantly but may rise at most +60 s per minute ("easy to raise the alarm, slow to stand down").
- **Midnight halt:** a 15-minute halt, mirroring market-wide breaker levels 1 and 2. At most 3 halts per 24 h; after the third, the clock stays RED for the rest of the day (the level 3 analogue).

**Deep piece B: vault policy.**

| Band | Risk-increasing (safe → risky) | Risk-reducing (risky → safe) |
|---|---|---|
| GREEN | allowed within the owner's per-tx and daily caps | allowed |
| AMBER | ≤25% of the GREEN cap | allowed |
| RED | **REFUSED** | allowed **up to X% of holdings per 5-minute window** (orderly exit, no fire sale; the anti-lockstep piece) |
| MIDNIGHT (halt) | **REFUSED** | **REFUSED** |

`withdrawToOwner()` works in every band, including MIDNIGHT: **"At midnight the machine stops and the human decides."** This answers Breeden's point that a human cannot approve every agent action; the human is pulled in only for the crisis moment.

**Invariants (Foundry fuzz/invariant tests; target ≥40 tests):**
- **I1.** No risk-increasing swap executes while the band is RED or worse.
- **I2.** Exit volume never exceeds the velocity cap in any window.
- **I3.** `withdrawToOwner` always succeeds.
- **I4.** Effective S is never above S_band.
- **I5.** No single council member can change councilS.
- **I6.** S rises by no more than 60 s per minute.
- **I7.** No more than 3 halts per 24 h.
- **I8.** The agent key cannot call anything but `swap`.

**Trust boundary (put it in the README in bold):**
- The LLMs, both council and traders, are **outside** the trust boundary. They propose; the contracts enforce.
- The council's worst case is a capped freeze, never a theft.
- The Clock has no function that transfers tokens.

### 6.5 Architecture

```text
            live price (Pyth on Hedera, or SaucerSwap QuoterV2)        news/risk feed (x402 → Blocky402, HBAR/USDC)
                         │                                                    │
                         ▼                                                    ▼
 ┌──────────────── DoomsdayClock.sol (Hedera EVM) ◄── readings ── Council agents ×3 (3 LLM vendors, HCS-14 ids)
 │  S = min(S_band, median(council)); Petrov jump→0;          │            │ rationale (chunked)
 │  hysteresis; 15-min halts; max 3/day                       │            ▼
 └──────────┬─────────────────────────────────────────────────┘     HCS topic "council"  ──► mirror node ──► Dashboard
            │ secondsToMidnight()                                                                   ▲
            ▼                                                                                       │
 DoomsdayVault.sol (one per agent) ◄── swap(path,amt,minOut) ── Trader agents ×2–3 (LLM) ── HCS "decisions"
   classify risk ↑/↓ ; band policy ; exit-velocity cap                                             │
   ├─ ALLOWED → SaucerSwap router (testnet) → HTS tokens settle  ──► HashScan ──────────────────────┘
   └─ REFUSED → revert Refused(band,S,reason) (force-submitted; visible on HashScan)
   withdrawToOwner() — always open (human override)
```

### 6.6 Exact sponsor integration

**Hedera (primary; one partner pick).** Track: **Smartest DeFi Agent ($7k)**.
- **Qualification:** an AI agent decides on and executes a DeFi action on Hedera testnet. Swaps run on **SaucerSwap testnet**:
  - V1 RouterV3 `0.0.19264`;
  - V2 SwapRouter `0.0.1414040`;
  - QuoterV2 `0.0.1390002`;
  - WHBAR token `0.0.15058`;
  - SAUCE `0.0.1183558`.
  - No testnet USDC is listed. Use a labelled HTS test stable minted by us, and seed our own SaucerSwap V1 pool through Factory `0.0.9959` if no pool has liquidity.
- **Extras, all hit natively:**
  - live data (reference price + pool state);
  - guardrails (the whole product);
  - useful decision audit trail on HCS (council rationale + trader decisions + vault verdicts, ordered by consensus timestamp);
  - multiple agents coordinating (council 2-of-3) and competing (traders);
  - pays for its own data via x402 (one council member buys a feed, settled by Blocky402 testnet `https://api.testnet.blocky402.com`, fee payer `0.0.7162784`; ideally from **another team's** x402 service, otherwise a public Hedera x402 service; never our own, which would be self-dealing);
  - HCS-14 / ERC-8004 identity for council members.
- **What breaks without Hedera:**
  - HCS gives the public, ordered, cheap ($0.0008/msg) audit trail that makes the clock a *public* signal (the Strangelove point);
  - 3–5 s finality makes "clock moved → next swap refused" credible;
  - the DeFi action runs on SaucerSwap.
- **Most Profitable Agent: optional, not chased.**
  - Only if at least one *non-builder* team binds a vault by Day 2. In that case the vault pays a 5 bps guard fee per allowed swap to the Clock treasury, the treasury pays the council's x402 data, and the ledger goes on HCS.
  - Otherwise skip it. Faking counterparties is disqualifying.

**Tachi ($1,750): load-bearing for that track, low cost.**
- Their inspiration list literally says "guarded DeFi … show both an allowed action and a rejected action".
- Deploy the same `DoomsdayClock` + `DoomsdayVault` on **Tachi EVM (Bitcoin Signet)**. Facts to respect:
  - RPC `https://rpc-signet.tachibtc.com`, chainId `0x54434849`;
  - Cancun EVM;
  - **1M gas per tx**;
  - no native BTC inside contracts, so use ERC-20s.
- Add a minimal constant-product pool of two ERC-20s, labelled. Show one allowed and one rejected swap.
- **Day 3 only, if ahead** (estimate 3–4 h).

**ENS ($5k): not load-bearing in the MVP.**
- Conditional stretch if the published ENS track is ENSv2 "agents as namespaces": `*.bound.doomsday.eth` subnames whose Hedera address record (ENSIP-11 coinType `0x80000128` for chainId 296) resolves to the agent's **vault**, written by a Permissioned Resolver that Doomsday's registry controls.
- Then an allocator or lender resolving the agent's name provably gets a clock-bound vault, never a raw key.
- Only build this if the track text rewards it. It adds a component and a chain. Otherwise skip, because a cosmetic ENS add-on loses.

**Uniswap ($5k): skip.**
- v4 is not on Hedera.
- A circuit-breaker hook is close to the saturated depeg and dynamic-fee hooks.
- No project has ever won both Hedera and Uniswap.

**Quantum: not used, deliberately.** Clock readings expire in minutes, and the PQ report's verdict is that PQ matters only for long-lived evidence. Say so in Q&A; that shows discipline.

### 6.7 The 3-minute demo (with the watchable WOW)

| Time | On screen | Voice (own voice, no TTS) |
|---|---|---|
| 0:00–0:20 | Headlines: BoE "kill switch" (30 Jun 2026); "$19B liquidated" (10 Oct 2025); "Bonzo $9.05M in 8 s" (11 Jul 2026) | "In June the Bank of England said AI traders could cause a meltdown and floated a kill switch. In September it admitted it doesn't know how one would work. Crypto has none. On 10/10/2025, $19B vanished in a day." |
| 0:20–0:40 | Clock face at 14:00 to midnight (LIVE mode, real prices, council rationales scrolling from HCS) | "Doomsday is the Doomsday Clock for AI agents. Hard price bands and a council of three AIs set it on Hedera, and every bound agent's wallet obeys it. The clock can stop money; it can never move money." |
| 0:40–1:30 | Press **DRILL: replay 10/10/2025** (historical tape, clearly labelled). Band clock drops; council posts "AMBER → RED" with reasons (HCS links). Clock reads **1:30 to midnight**. | "This is October 10th, replayed against live agents on Hedera testnet." |
| 1:30–1:55 | **WOW moment.** "Dip-Buyer" says "buy the dip, all in". Its vault **REFUSES**: HashScan shows `CONTRACT_REVERT_EXECUTED`, `Refused(RED, 90, RISK_INCREASING)`. "Momentum" tries to dump 100% and gets 10% **SETTLED** on SaucerSwap (HashScan). The other 90% waits for the next window. A swarm panel shows every risky proposal bouncing at once. | "The agent was *sure*. The clock said no, on-chain. Exits still work, but slowly. That's the whole point: a stop-loss *is* a cascade; a circuit breaker stops one." |
| 1:55–2:15 | **DRILL: Bonzo**: one price update ×10¹². The clock snaps to **MIDNIGHT** in one block and a 15-minute halt starts. The owner clicks **Withdraw**, which settles. | "Hedera's own doomsday: Bonzo lost $9M to one impossible price. Our Petrov rule: one impossible jump means midnight. And at midnight the machine stops and the human decides." |
| 2:15–2:40 | Proof slide: contract addresses, HCS topic IDs, N Foundry tests (invariants I1–I8), gas per guarded swap, clock-to-enforcement latency (~1 consensus round, 3–5 s), cost per council reading (HCS $0.0008 + x402 fee) | |
| 2:40–3:00 | Honesty slide: drills replay history; testnet; LLMs off-chain and outside the trust boundary; what's live (48 h of LIVE-mode readings on HCS). Close: "Any agent can bind with one vault deploy." | |

**The watchable moment:** a confident AI agent's "buy the dip" bounces off the clock **on HashScan**, then an orderly exit settles on SaucerSwap. Then the "impossible price → midnight in one block" snap.

### 6.8 Prior art and how Doomsday differs

| Prior art | What it does | Difference |
|---|---|---|
| Kusari (Mumbai 2026, no prize); BorrowBot (HackMoney 2026 finalist); Batas (ETHOnline 2026, ENS 2nd) | **Per-owner** kill switch or revocable mandate for one agent | Doomsday is a **shared, public, graduated** clock that many independent agents bind to. It addresses coordination (lockstep), not one owner's off button. |
| Flowguard / CircuitBreaker (NY 2026, Ledger 5th); AgentARC (Open Agents) | Per-transaction policy firewall for one agent | Doomsday's policy is driven by a **market-state signal**, with an exit-velocity limiter (anti-fire-sale) |
| Umbra (Lisbon 2026, Uniswap 3rd); Bunkermode; Heartbeat | Auto-**evacuate** on a crisis score | These **sell into** the crash, which adds to the cascade. Doomsday **throttles** selling and refuses risk: it is the opposite design. |
| Tripwire (Tokyo 2026); ERC-7265 (2023); Chainlink hack-26 Aegis AI and SentinelCRE | **Protocol-side** pause or outflow limits | Doomsday sits at the **agent-wallet** layer, where every agent's money passes, whatever venue it uses |
| Alternative.me Fear & Greed index | Public sentiment dial | Not enforced; Doomsday's dial is binding |
| TradFi market-wide breakers / LULD | Exchange-level halts | No crypto venue enforces them; Doomsday ports them to agents |
| KILLSWITCH.md (2026) | A documentation convention | A doc, not a mechanism |
| Dataset | "doomsday clock / risk clock / seconds to midnight": **0 of 5,684**; "clock" in taglines: **0**; Hedera winners with market-wide breakers: **0** | |

### 6.9 Top risks and mitigations

| Risk | Mitigation |
|---|---|
| **"Agent-caused crashes haven't happened yet" (the OECD calls it a hazard)** | Lead with *machine-speed* doomsdays that did happen: Bonzo (Hedera, 8 s), 10/10 (~75% of liquidations before the depeg), and the Flash Crash. Agents are simply the newest machines. Name the BoE's request explicitly. Never claim agents caused 10/10. |
| "Isn't this just a stop-loss or kill switch?" | One-liner: "A stop-loss is a cascade; a kill switch protects one owner; a shared clock coordinates everyone." Show the exit-velocity limiter. |
| SaucerSwap testnet has no liquid pool for our pair | Day-0 check (reading only). Otherwise seed our own V1 pool via Factory `0.0.9959` with HTS test tokens, labelled. It is still a real SaucerSwap swap. |
| HTS-from-contract gotchas (token association, HTS allowances, 0.0.x ↔ EVM addresses, tinybar gas, relay hides revert data) | First 2 hours: a spike tx (associate, approve, swap through a contract). Use the ERC-20 facade. Force-submit refusals with a fixed gas limit. Verify the contract on HashScan (Sourcify) so custom errors decode. |
| Oracle availability (the Pyth Hedera testnet address is unverified; Hermes has required an API key since 26 Aug 2026) | Before kickoff: verify the address and get a key. Fallback: the SaucerSwap QuoterV2 spot as reference, labelled. Drills use a `ReplayFeed` flagged `DRILL` in every event and HCS message. |
| Drill looks fake | Clear labels. Run LIVE mode for 48 h, so real council readings sit on HCS even if green. The refusals and settlements are real testnet transactions in both modes. |
| Council LLM latency or nonsense | Readings expire; a median needs at least 2; S_band is a deterministic backstop; stale means AMBER (fail-safe). Council output is a bounded integer plus rationale, validated by schema. |
| Griefing by a compromised council | It can only push toward midnight. Halts are capped at 3 per day. Owner withdrawal is always open. Unbinding has a timelock. Readings are evidence-hashed on HCS for accountability. |
| No x402 data seller on Hedera testnet | Ask in the Discord on Day 1 for another team's x402 service; else a public Hedera x402 demo service. Never pay ourselves. If none exists, drop the extra honestly. |
| Scope creep (ENS, Tachi, Most Profitable) | Strict cut rule (6.10). Hedera Smartest DeFi is the only must. |

### 6.10 72-hour must-have vs cut list

**MUST (in build order):**
1. Day-0 spike: an HTS swap through a contract on the SaucerSwap testnet router.
2. `DoomsdayClock.sol` (band, council median, Petrov jump, hysteresis, halts) with Foundry unit and invariant tests (≥40, I1–I8).
3. `DoomsdayVault.sol` (classifier, band policy, exit-velocity cap, `withdrawToOwner`, `Refused` errors) with tests.
4. Deploy to Hedera testnet; first allowed and first refused swap by **H14**.
5. Three council agents (3 LLM vendors) posting readings to the Clock and rationale to HCS.
6. Two trader agents posting decisions to HCS.
7. Drill feeds: a 10/10/2025 tape and a Bonzo ×10¹² spike, labelled.
8. Dashboard: clock face, council feed, ALLOWED/REFUSED/SETTLED feed with HashScan links.
9. README:
   - problem with sources;
   - architecture;
   - trust boundary;
   - addresses, topic IDs and tx IDs;
   - "How it's made" with numbers;
   - honesty section.
10. AI_USAGE.md and spec files.
11. A 3-minute video in your own voice.

**SHOULD:**
- One council member pays for data via x402 (Blocky402).
- HCS-14 (or ERC-8004) identity for the three council members.
- LIVE mode running 48 h.
- A "bind your agent" one-pager for other teams.

**COULD (only after the H50 checkpoint):**
- Tachi Signet deploy with an allowed and a rejected swap.
- The Most Profitable fee path, if a non-builder binds.

**CUT:**
- ENS (unless the published track demands agents-as-namespaces and there is spare time).
- Uniswap.
- Any PQ.
- Mainnet.
- Multi-asset indices.
- More than one news source.
- Fancy council debate UI.
- Mobile.

**Cut rule:** never cut a tx ID, the honesty section, the refusal/settlement moment, or the invariant tests.

### 6.11 Q&A prep (the five questions we will get)

1. **"Why would any agent bind voluntarily?"**
   - The *principal* requires it: DAO treasuries, funds and allocators delegating to AI traders, which is like a risk-limit clause in a mandate.
   - Lenders and insurers can price bound agents lower.
   - The BoE is signalling regulation.
   - Plus, in this hackathon, any DeFi agent gets real guardrails by deploying one vault.
2. **"Who controls the clock?"**
   - Nobody alone.
   - Hard bands are deterministic.
   - The council needs 2 of 3, and it can only push toward safety.
   - Every reading is public on HCS with an evidence hash.
3. **"Doesn't blocking sells trap people?"** Exits are throttled, not blocked, until midnight. Owner withdrawal is never blocked: the human decides.
4. **"What's real vs simulated?"**
   - Real: contracts, swaps, refusals, HCS logs and council LLM calls on Hedera testnet.
   - Replayed: the historical price tapes, labelled as DRILL.
5. **"What did you build vs the AI?"** Answer per AI_USAGE.md. The user owns the clock and vault design decisions and the invariants.

### 6.12 Why it reaches the top 10

- **Originality: a creative answer to an existing, documented problem.** A central bank asked the question in 2026 and admitted it has no design; nobody in 5,684 ETHGlobal projects has built a shared clock.
- **Technicality: one deep, verifiable mechanism.** A fail-safe aggregation rule plus a risk-direction classifier with velocity limits. Stated invariants, fuzz-tested, on a chain with real HTS and DEX quirks.
- **Practicality:** any Hedera DeFi agent can bind today with one vault deploy. Real SaucerSwap swaps; no mocks presented as live.
- **Usability:** the UI is the world's most famous dial. Judges understand the product before you speak.
- **WOW:** a swarm of AI "buy the dip" orders bouncing off a Doomsday Clock on HashScan during a replay of the biggest liquidation day in crypto history. That is memorable after 100 demos.
- **It matches the winner recipe in `winning.md` section G point for point:**
  - a pain with a number;
  - an enforceable mechanism;
  - the LLM outside the trust boundary;
  - stranger-checkable proof;
  - a refusal and a settlement;
  - a one-line pitch.
- It also avoids every item on the section H saturated list.

---

## 7. RUNNER-UP SPEC: **Doomsday as the Domesday Book of AI agents ("Judgment Day for agent revenue")**

### 7.1 Pitch

"Before you lend to, list, invest in or award an AI agent, Doomsday tells you how much of its income is real. It holds an inquest on the agent's books on Hedera and publishes a verdict anyone can re-run."

### 7.2 Name

The Domesday Book (1086) was William's survey of who held what, made for tax. It was nicknamed "Domesday", meaning the Day of Judgment, because its rulings could not be appealed. "Doomsday" is literally the original name.

### 7.3 Problem (dated)

- **Visa + Artemis (data as of 21 Apr 2026):** $135.7M raw x402 volume, $15.0M adjusted. 89% of dollar volume was wash, test or internal. About 4,000 wallets drive 90% of the adjusted volume.
- **TRM Labs (Sep 2026):**
  - $52.7M raw became $25.62M plausible commerce;
  - only 0.6–7.5% of that is agentic ($5–11k per month);
  - filters used: self-payments, one or two payers carrying the bulk, and sellers with fewer than 10 buyers.
  - TRM also noted that agent registries declaring ownership are "voluntary and currently not utilized by the majority".
- **a16z / Allium (Dec 2025):** $24M reported vs $1.6M after wash filtering.
- **Artemis via Forkast (10 Jul 2026):** ~50% of x402 transactions are artificial; the boom is "largely a mirage".
- **Hedera's own Most Profitable rule:** "Payments from your own wallets do not count." The judges need exactly this check.

### 7.4 Mechanism (5 parts)

1. **Inquest engine (TypeScript; the deep piece).** For an agent account, it pulls inbound payments from the mirror node.
   - For each payer, it walks the funding ancestry. On Hedera every account has a creation transaction with a payer, which makes common-funder analysis unusually clean.
   - It applies TRM-style filters plus Hedera ancestry intersection (k hops) and round-trip detection.
   - It classifies each payment as ARM'S-LENGTH, SELF-DEALT or UNKNOWN.
2. **Verdict on HCS.** Period, totals by class, method version, and a Merkle root of classified tx IDs. Anyone can recompute it ("don't trust us, re-run us").
3. **x402 endpoint.** Agents pay for an inquest; lenders pay to read verdicts.
4. **`VerifiedCredit.sol` (optional).** A credit line sized at k × *verified* monthly revenue. Self-dealt revenue gets `REFUSED`.
5. **UI.** A funding-graph animation.

### 7.5 Sponsor fit

- **Primary: Hedera Most Profitable Agent.** It earns from other teams' agents, who want proof of non-builder revenue for this very track, and from lenders. It pays its inputs: HCS fees, and data or inference via x402. The ledger is on HCS. It is discoverable.
- **ENS:** verdict as a text record, but that is cosmetic, so skip.
- **Uniswap:** none.

### 7.6 WOW

- An agent claiming $X revenue is shown, live, to have 91% of it come from accounts created by its own funder. Its credit line is **refused**.
- An honest agent's verified revenue unlocks a credit **settlement** on HashScan.

### 7.7 Prior art

- Artemis and TRM reports and x402stats are analytics dashboards.
- Plainsight is a launchpad that catches wash trading.
- None issues **per-agent, re-runnable, on-chain verdicts** consumed by contracts.

### 7.8 Risks

- **Optics:** it polices other teams. Demo on our own seeded honest and dishonest agents, plus aggregate statistics only.
- **False positives** in the heuristics.
- **"Where's the AI?"** Give the LLM a real job: choosing which leads to investigate and writing the finding, while classification stays deterministic.
- **Few real Hedera agents** to inquest.

### 7.9 Score

45/60. **Choose it instead of the Clock if** the team decides Most Profitable is the target track, or if judges' Day-2 feedback calls the Clock "future-facing".

---

## 8. #3: Doombots ("We rob your agent before someone else does")

- **What it is:** paid adversarial testing for wallet-holding agents.
  - The operator escrows a bounty in the agent's vault.
  - Doombots (an attacker LLM agent) and outside attackers pay per attempt via x402.
  - A breach counts **only** when the target pays a designated canary account on Hedera. That is an objective, on-chain breach oracle.
  - Survivors get an expiring, revocable "survived Doomsday" certificate.
- **Evidence:**
  - Gray Swan × UK AISI (2025): 1.8M attempts, 62k breaks, all 22 agents broken.
  - Grok/Bankr (4 May 2026).
- **Fit:** Most Profitable (earns from other teams' bounties).
- **Prior art:** Freysa, Gray Swan Arena, Spieon.
- **Score and risk:** 41/60. Depends on other teams exposing chat endpoints during a 72-hour event; ethics and optics.

---

## 9. Checks to finish before kickoff (research only, no project code)

1. **SaucerSwap testnet.** Confirm router `0.0.19264` / `0.0.1414040`; list pools with liquidity (mirror node); decide own-pool vs existing.
2. **Pyth on Hedera testnet.** Confirm the contract address (a forum report says `0x8a01ce8A5A8A47ED9f27265C979fe682247B116D`, unverified) and get a Hermes API key. Otherwise plan the QuoterV2 reference.
3. **Blocky402.** Call `GET https://api.testnet.blocky402.com/supported`; find one non-team x402 data service on Hedera testnet.
4. **Tachi.** Read the Signet tutorial; check how to fund sats.
5. **Partner pages.** Re-read the ENS and Uniswap prize pages on Dec 3 and adjust section 6.6.
6. **Historical tape.** Collect the 10/10/2025 tape (public OHLC, e.g. BTC/USD 1-minute, 20:00–23:00 UTC Oct 10) as data, not code.
7. **Video.** Line up the BoE, Bonzo and CoinGlass headline screenshots for the 20-second intro.

---

## 10. Sources

**Doomsday Clock and culture**
- Bulletin of the Atomic Scientists, "It is 85 seconds to midnight" (27 Jan 2026): https://thebulletin.org/2026/01/press-release-it-is-85-seconds-to-midnight/
- Avengers: Doomsday release date (18 Dec 2026) and plot status: https://www.gamesradar.com/entertainment/marvel-movies/avengers-doomsday-release-date-cast-plot-trailer

**Bank of England kill-switch remarks**
- Breeden, 30 Jun 2026: https://thenextweb.com/news/boe-breeden-ai-agents-market-risk ; OECD AI Incidents Monitor: https://oecd.ai/en/incidents/2026-06-30-3e93 ; Computer Weekly: https://www.computerweekly.com/news/366645329/Bank-of-England-explores-trading-kill-switches-to-contain-AI-meltdowns
- Breeden, 21 Sep 2026: https://www.cls.cn/detail/2489463 ; https://cryptobriefing.com/boe-breeden-ai-regulation-kill-switches/
- Axios, "The scramble to build AI kill switches" (10 Sep 2026): https://axios.com/2026/09/10/ai-doomsday-doom-fear-kill-switch ; KILLSWITCH.md: https://killswitch-md.pages.dev/

**Crashes and exploits**
- 10 Oct 2025 crash and Binance compensation: https://www.theblock.co/news/markets/2025-10-12-binance-pays-283-million-in-compensation-following-fridays-depegs-covering-user-losses-374295 ; https://decrypt.co/344026 ; https://www.coingecko.com/learn/october-10-crypto-crash-explained
- Bonzo Lend exploit (11 Jul 2026): https://www.theblock.co/news/defi/2026-07-11-hedera-lending-protocol-bonzo-lend-hit-for-9-million-after-supra-verifier-accepts-manipulated-price-update-407960 ; https://thedefiant.io/news/hacks/bonzo-lend-loses-9m-on-hedera-in-supra-oracle-exploit

**AI agents with money**
- Alpha Arena Season 1: https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/ ; https://www.gncrypto.news/news/qwen-wins-alpha-arena-season-1-with-22-percent-returns/
- Grok/Bankr (4 May 2026): https://oecd.ai/en/incidents/2026-05-04-4a73 ; https://cointelegraph.com/news/grok-bankr-wallet-free-nft-prompt-injection
- Gray Swan × UK AISI challenge: https://www.grayswan.ai/blog/uk-aisi-x-gray-swan-agent-red-teaming-challenge-results-snapshot ; https://www.aisi.gov.uk/publications/security-challenges-in-ai-agent-deployment-insights-from-a-large-scale-public-competition

**Circuit-breaker precedent**
- SEC market-wide circuit breakers: https://sec.gov/news/press/2012/2012-107.htm ; https://www.investor.gov/introduction-investing/investing-basics/glossary/stock-market-circuit-breakers
- ERC-7265: https://ethereum-magicians.org/t/eip-7265-circuit-breaker-standard/14909 ; https://www.theblock.co/news/regulation/2023-07-04-ethereum-erc-7265-circuit-breaker-defi-hacks-237671

**x402 wash volume**
- Forkast (10 Jul 2026): https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/
- TRM Labs (Sep 2026), as summarised: https://www.spotedcrypto.com/trm-labs-x402-ai-agent-payments-report-2026/
- a16z, "The honest number behind AI agent payments": https://a16zcrypto.com/posts/article/ai-agent-payments-honest-number
- Visa/Artemis adjusted volume: https://thedefiant.io/converge/infrastructure/visa-s-sheffield-pegs-adjusted-x402-volume-at-19m
- $24M vs $1.6M: https://www.kucoin.com/news/flash/analyst-ai-agents-30-day-x402-protocol-transaction-volume-at-1-6m-not-24m-as-reported

**Build references**
- SaucerSwap contracts (testnet IDs): https://docs.saucerswap.finance/developers/contracts
- Tachi EVM: https://docs.tachibtc.com/evm
- Blocky402 / Hedera x402 facilitators: https://docs.hedera.com/solutions/ai/x402/facilitators
- Pyth on Hedera: https://docs.hedera.com/evm/integrations/oracles/pyth ; https://pyth.network/blog/pyth-price-feeds-launch-on-hedera

**ETHGlobal prior art (showcase)**
- Kusari: https://ethglobal.com/showcase/kusari-vs98u
- BorrowBot: https://ethglobal.com/showcase/borrowbot-o41nr
- Batas: https://ethglobal.com/showcase/batas-ns7pr
- Flowguard: https://ethglobal.com/showcase/flowguard-ruzp0
- Umbra: https://ethglobal.com/showcase/umbra-044g4
- Tripwire: https://ethglobal.com/showcase/tripwire-7bqxn
- Bunkermode: https://ethglobal.com/showcase/bunkermode-9qoyi
- AgentARC: https://ethglobal.com/showcase/agentarc-protocol-mq5y8
- Sentinel: https://ethglobal.com/showcase/sentinel-fwf81
- Surety: https://ethglobal.com/showcase/surety-ms4gx
- Canary: https://ethglobal.com/showcase/canary-kh3h7
- REPAYD: https://ethglobal.com/showcase/repayd-qad62
- Shikigami: https://ethglobal.com/showcase/shikigami-perg6
- Clawback: https://ethglobal.com/showcase/clawback-vpmw2
- Panic Protocol: https://ethglobal.com/showcase/panic-protocol-2o6w4
- Spieon: https://ethglobal.com/showcase/spieon-6jh5j
- Plainsight: https://ethglobal.com/showcase/plainsight-cota2
- Vigil: https://ethglobal.com/showcase/vigil-nk1zz

**Background read for this work**
- `/Users/nixon/agentic-markets/winning.md`
- `/Users/nixon/reports/ETHGlobal sponsor winner patterns.md`
- `/Users/nixon/reports/Post quantum agentic payments research.md`
- `/Users/nixon/research_notes/Post quantum agentic payments research/winner_simplicity_and_pq_prior_art.md`
- `/Users/nixon/research_notes/Post quantum agentic payments research/live_pages_2026-12-01/prizes*.clean.txt`

**Notes on source quality**
- Some 2026 figures come from secondary coverage; for example, the FT and Telegraph headlines were seen only via the OECD AI monitor list.
- Several exact quotes (Breeden, 21 Sep) are translations from CLS.
- Re-verify the wording before putting quotes on a slide.
- Avengers plot details (incursions) are unconfirmed by Marvel.
