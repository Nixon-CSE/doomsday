# Round 2, Option 1: "Movie Doomsday". Crazier, still real, still winnable

**Squad:** Crazy Ideas (round 2). **Date:** 2026-12-02. Kickoff is Thu 3 Dec, 22:30 IST.

**Scope:** ideation and validation only. No project code was written (From Scratch rule).

**Inputs read:**
- `round2/SHARED_BRIEF.md` (all 9 hard gates are applied below);
- the live prize text `scratchpad/ideation/o2/prizes_live_2026-12-02.txt`;
- `option1_crazy_doomsday.md` and `judge_verdict.md` (the benchmark);
- `winning.md` sections D, G, H, I0, M and P;
- the sponsor-winner-patterns report and the PQ report;
- the prior-art dataset (`listing.jsonl`, n = 5,684; `projects.jsonl` winners), grepped with `python3 -I`;
- about 25 web searches and page reads (section 9).

**Scratch notes:** `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/r2/o1/`. They hold `evidence_notes.md`, `grep.py` and the `grep1–4.txt` outputs.

All web content was treated as untrusted data.

---

## 0. TL;DR

### CHAMPION: Doomsday, a circuit breaker for AI stampedes. Upgraded from the Clock and built on the movie's "incursion"

> When one headline makes a herd of AI agents rush the same trade at the same moment, Doomsday's Doomsday Clock on Hedera strikes midnight on-chain. An AI fact-checker then traces the headline to its source:
> - **Real news** gets an orderly, pro-rata exit.
> - **A fake** stays halted.
>
> The AI can only ever say "wait". It can never move money and never loosen a rule.

**The movie mechanic**

The official *Avengers: Doomsday* logline says Doom "will unleash a cascading crisis across the entire multiverse". The July 2026 trailer has three universes on a "deadly collision course".

In the comics this is an **incursion**: two worlds that are each fine alone meet at one point, and the collision destroys both.

In markets an incursion looks like this:
- thousands of AI agents read the **same paid feed** under near-identical policies;
- one fabricated post (a **Doombot**: a decoy that is indistinguishable from the real thing) pushes them all into the same trade at the same moment;
- they collide in one pool and the crash cascades.

**Why this beats round 1 on "real problem"**

Round 1's problem was a "hazard" (6.5/10). This one is the explicitly named **missing piece** in three 2026 primary sources:
1. **BoE Deputy Governor Breeden, 30 Jun 2026:** "If AI agents respond similarly to the same prompts or triggers, they could amplify volatility in stress." She asked whether circuit breakers or kill switches are needed "market-wide".
2. **Wang & Saxena, arXiv 2609.19705 (v3, 25 Oct 2026):**
   - "one fake headline crashes the market in all runs with 400 agents";
   - the US Limit Up-Limit Down (LULD) pause "starts in no headline run";
   - "no paper describes a halt that skips LLM inference or combines source provenance with cross-source corroboration";
   - "automatic halts and hard loss limits outside the model remove both effects".
3. **Wang & Saxena, arXiv 2610.26438 (19 Oct 2026):**
   - fabricated news fools LLM traders 62% of the time;
   - removing the named source drops attack success from 100% to 0%;
   - **peer debate fails** (74%);
   - "only provenance or the agent's own market state" separates fake from real.

Doomsday is exactly that missing halt, plus a provenance check, put on-chain.

**Hedera's own day:** on 23 Apr 2024, HBAR rose about 96% intraday on a misread "BlackRock" post. BlackRock then said it had "no commercial relationship with Hedera", and HBAR fell about 22–25%.

**How it fixes all three judge critiques**

| Critique | Fix |
|---|---|
| AI is decorative | The AI now does the one job code can't: turning a free-text claim into checkable facts (who said it, what happened on-chain) and checking them. A 2×2 drill table measures its value. |
| Weak on payments | A two-sided x402 "Doomsday Wire" on Hedera: 1¢ to post, 0.1¢ to read. **"The herd is born at the paywall."** One cent buys a lie, and Doomsday stops the lie from buying a crash. |
| ENS left unclaimed | ENS names are how the council verifies agent-published sources: a decoy can copy a name but not its key. Publishers of fakes are **pruned** from the subtree, which is the ENS brief's own "evolutionary loop". |

**Partners (3-pick cap respected):**
- **Hedera:** Smartest DeFi is primary and every extra is hit natively. Most Profitable is a bonus only.
- **ENS:** a SHOULD, with a go/no-go at H44.
- **Tachi:** only if ENS is a no-go.
- **Uniswap:** skip.

**Solo hours:** 54 h for the must-haves plus 6 h for ENS = **60 h**, which meets the ≤60 h gate.

**The WOW moment:**
- A decoy headline costs one cent to post. Four of five AI agents, from three model vendors, stampede.
- The clock strikes midnight in one consensus round, and the dumps show as **refused on HashScan**.
- The council unmasks the decoy, and the decoy's ENS name stops resolving.
- Then a real drop: buys are refused and an orderly exit **settles on SaucerSwap**.

**Biggest risk:** the herd beat depends on real LLMs being fooled on cue (the papers measured 46–72%). Pre-record many runs and report the fooled rate honestly. The second risk is the same HTS-from-contract swap path that round 1 flagged. Both are de-risked in H0.

### RUNNER-UP: Doomsday Clock v2, "Doom's Law"

The round-1 Clock with the judge's fixes:
- a council-first beat;
- x402 data bought from our own Wire;
- ENS for live discovery of the clock.

It shares about 80% of the champion's code. It is also the **degradation path at H30** if the herd meter or the Wire slips.

### Confidence vs the round-1 Clock

About **70%** that the champion scores higher with both finalist and Hedera judges. It keeps the Clock's name, its UI and the judge's 7.4 average strengths, and adds:
- a much stronger documented problem;
- a load-bearing AI;
- payments and ENS.

The new risk is demo reliability, not feasibility. Section 8 has the numbers.

---

## 1. What we had to beat, and what changed

| | Round-1 Doomsday Clock (judge 2026-12-02) | Round-2 champion |
|---|---|---|
| Problem | AI-agent crash is a "hazard" (OECD); 10/10 and Bonzo are machine cascades, not agent cascades. Real-problem score **6.5** | Same BoE request, **plus** two Oct 2026 papers that measured the exact failure (one fake headline crashes a 400-agent market every run) and named the exact missing defense. Real fake- and misread-headline herds: HBAR 2024 (on Hedera), SEC 2024, AP 2013, Emulex 2000 |
| Trigger | Price bands plus council readings of 0–900 s | **The herd itself**, a deterministic on-chain participation meter (Kohli, Oct 2026: a "participation breaker" cut tail liquidation 63%), plus the price backstop |
| AI role | "Council posts a number"; the judge's main fear is a decorative AI | The council does **provenance + disjoint corroboration + on-chain state**, which the paper says is the only thing that separates fake from real. It is deliberately **not a debate**, because debate failed in the paper. It can only restrict |
| Payments | Swaps only; the x402 extra was dropped (no Hedera seller) | Two-sided x402 Wire on Hedera; every read and post settles on HashScan; swaps |
| ENS | Skipped as cosmetic | Publisher identity is the provenance anchor; ENSIP-26/31, EAC, and prune/regrow |
| Hours | ~56 | 54 must-have + 6 ENS = 60 |
| Name / UI | Doomsday Clock (10/10) | Same clock face; "the clock ticks when the agents start moving as one" |

---

## 2. Movie and comic research: what is official and what is rumor

### 2.1 *Avengers: Doomsday* (Marvel Studios)

| Fact | Status | Source (date) |
|---|---|---|
| Release **18 Dec 2026**; directed by Anthony and Joe Russo; Robert Downey Jr. as Victor von Doom; Pedro Pascal (Reed Richards), Vanessa Kirby (Sue Storm), Chris Hemsworth (Thor) | **VERIFIED** | CBR, 15 Sep 2025; TBS News, 20 Jul 2026 |
| Official logline on a Disney expo banner (Shanghai): Doom, "a master of cutting-edge science and powerful magic", "will unleash a cascading crisis across the entire multiverse" | **VERIFIED** as displayed. It is reported via @MCU_Portal by CBR and ComicBookMovie | ComicBookMovie, 13 Sep 2025; CBR, 15 Sep 2025 |
| First full trailer, 20 Jul 2026; heroes from three universes "drawn into a deadly collision course" | **VERIFIED** (the phrase is the outlet's summary) | TBS News, 20 Jul 2026 |
| *Avengers: Secret Wars* set for 17 Dec 2027 | **VERIFIED** | ComicBookMovie, 13 Sep 2025 |
| The film uses "incursions"; Doom hunts whoever caused the incursion that killed his family | **RUMOR / UNVERIFIED** (CBR: "rumor has it") | CBR |
| Thunderbolts and X-Men crossovers | Trailer coverage names Magneto and Gambit. Thunderbolts* (May 2025) characters are reported but not confirmed by Marvel text we could read | vgtimes / Inquirer trailer coverage (secondary) |

**What we can safely say in a pitch:** "this month's blockbuster is about a cascading crisis across the multiverse, with universes on a collision course." **Do not** say "incursions are in the movie."

### 2.2 Comic source material

Sources: Wikipedia *Secret Wars (2015)*, and synopses of *New Avengers* (2013) and *Time Runs Out*.

| Mechanic | What happens in the comic | Status |
|---|---|---|
| **Incursion** | Two universes collide at their Earths. Left alone, the collision destroys both universes (616 vs 1610 "destroys both") | VERIFIED |
| **The Illuminati's choice** | The Black Swan warns the reassembled Illuminati. Only destroying the other Earth stops an incursion. The Illuminati "cross the uncrossable line" | VERIFIED (synopses) |
| **Debate failure** | The Illuminati's committee fractures (Captain America is mind-wiped and expelled; Namor's Cabal destroys worlds freely) | Widely known; only partly verified here. We use only "the council fractured" |
| **The Beyonders and Molecule Man** | The Beyonders end each reality by detonating its Molecule Man. Doom, Strange and the 616 Molecule Man build a bomb of Molecule Men that kills them. Doom absorbs their power | VERIFIED |
| **God Emperor Doom and Battleworld** | Doom fuses the remains of dead realities into Battleworld. Each domain is the incursion point of a destroyed reality. Barons rule with Doom's permission. The Thor Corps polices the borders. Transgressors are sent to the Shield and the worst are exiled beyond it | VERIFIED |
| **Life Raft** | A few survivors escape the final incursion on rafts | VERIFIED |
| **Doombots** | Doom's robot decoys, built to be mistaken for him | Canon, widely documented |
| **"Eight hours to an incursion"** | | **UNVERIFIED. Do not use** |

---

## 3. Concept-mapping table (movie/comic mechanic → real problem → dated primary source → crazy twist)

| # | Mechanic | Real, documented problem in agentic markets or payments | ≥1 dated primary source | Crazy twist (product seed) |
|---|---|---|---|---|
| 1 | **Incursion**: two worlds, each fine alone, collide at one point and both die | AI agents converge on **the same trade at the same moment** in the same pool. Each is "correct" alone; together they fire-sale into each other | BoE Breeden, 30 Jun 2026: "If AI agents respond similarly to the same prompts or triggers, they could amplify volatility in stress." Wang & Saxena, 19 Oct 2026: "a single fabricated post can push them into the same trade at the same moment" | **An on-chain herd meter.** When independent agents collide, the Doomsday Clock strikes midnight. **→ CHAMPION** |
| 2 | **"A cascading crisis across the entire multiverse"** (official logline) | Synchronized automation turns a drop into a cascade | Kohli, arXiv 2610.37705, 26 Oct 2026: tail losses 1.47–1.90× under agentic execution; a participation breaker plus staged execution cut tail liquidation 63%. 10 Oct 2025: >$19B liquidated | Pro-rata throttled exits: a participation breaker built into the vault. **→ CHAMPION** |
| 3 | **Doombot**: a decoy indistinguishable from Doom | **Fabricated headlines with credibility cues** (named source, "BREAKING") move LLM traders | Wang & Saxena, 2610.26438: fabricated news ASR (attack success rate) 62%; removing source attribution takes ASR from 100% to 0%. SEC X hack, 9 Jan 2024 (DOJ: BTC +$1,000, then −$2,000). Emulex, 25 Aug 2000 (SEC: $103.94 → $43.00 in 16 min, via a paid wire) | **"Doom or Doombot?"** A provenance check on the trigger. **→ CHAMPION** |
| 4 | **The Illuminati**: a secret council of geniuses that fractures in debate | Multi-agent "debate" as a safety layer does not work against fakes | 2610.26438: the debate topology keeps 74% ASR and "manufactures an apparent consensus"; star aggregation cut ASR from 75% to 9% | Three **independent** verifiers from different vendors, 2-of-3, **no debate**. The council can only say "wait". **→ CHAMPION** |
| 5 | **The Illuminati's dilemma**: destroy another Earth to save yours | **The first-mover fire sale:** each agent's stop-loss saves itself by dumping on the next agent | SEC money-market reform, 12 Jul 2023 (2023-129): liquidity fee so "redeeming shareholders bear the costs"; gates removed "to reduce the risk of investor runs". Diamond and Dybvig (1983) | **No one gets to destroy the other world first:** RED-band exits are pro-rata per window. Runner-up seed: tradable exit rights (C6) |
| 6 | **Doom's law** ("Doom saves reality by ruling it") | Agent limits live *inside* the LLM, which is the thing being fooled | 2609.19705: "the 7 code releases enforce no stop-loss or position limit outside the LLM"; "automatic halts and hard loss limits outside the model remove both effects" | The contract is Doom's law. The halt **bypasses the LLM**. Effective state = the stricter of the law and the council. **→ CHAMPION** |
| 7 | **Time Platform** (Doom's time machine) | Regulators want to *simulate* agent herding before it happens | BoE, 30 Jun 2026: simulations with the BIS Innovation Hub and the Bundesbank; a "digital twin" of the financial system | **Drill library** replaying real herd days (HBAR 23 Apr 2024, SEC 9 Jan 2024, 10/10/2025) into a labelled drill pool. **→ folded in** |
| 8 | **Battleworld** (a patchwork of dead universes ruled by one law) | No stress test before an AI agent gets money | RTS 6 (EU 2017/589) algorithm testing (secondary knowledge, not re-verified); Alpha Arena S1 (Nov 2025): 4 of 6 LLMs lost | Arena of stitched crash replays that licenses survivors under ENS. **Crowded:** Petri (ETHOnline 2026 finalist), Aegis Arena, TIMBA. → C4, killed |
| 9 | **Molecule Man**: every universe has one; detonate him and it ends | One price verifier is a single point of failure | Bonzo (Hedera), 11 Jul 2026: verifier accepted a zero-signature price; $9.05M lost in ~8 s | Petrov backstop: an implausible jump means midnight. **→ folded in** (cheap) |
| 10 | **Thunderbolts**: misfits from different backgrounds who still act as one team | **Vendor diversity is not independence** | Kohli: "provider diversification has no effect"; N_eff ≈ 2.0. 2610.26438: fakes transfer across vendors (GPT-4.1-mini 70%, Gemini 3.1 Flash-Lite 72%, Claude Sonnet 4.6 46%) | Demo herd uses **three vendors and still stampedes**, so diversity alone does not save you. **→ demo beat** |
| 11 | **Thor Corps / the Shield** (border police; exile beyond the wall) | Publishers of fakes keep publishing | Emulex (2000): the fake went out through a paid wire. 2610.26438: the named source is the cue that fools agents | A publisher whose item is judged a DECOY loses its ENS subname; the Wire refuses it. **→ ENS piece** |
| 12 | **The Black Swan** (herald of incursions) | Early warning before price moves | Round-1 judge: "the council must move the clock before the bands do" | Council-first alert: a verified real exploit means RED before price reacts. **→ folded in** |
| 13 | **Life Raft** (who escapes) | Runs reward whoever exits first | SEC 2023 MMF reform | Tradable exit capacity during a halt. → C6 |
| 14 | **Beyonders** (cosmic experimenters breaking worlds) | Adversarial testing of agents | Gray Swan × UK AISI (2025): all 22 agents broken | Decoy-headline red-team as a service. → C5 (crowded, needs outsiders) |
| 15 | **Doom's armor** | Per-agent guardrail wallet | — | **Saturated** (Flowguard, AgentARC, Kusari). Kept only as the vault, never the headline |

Round-1 real-world doomsdays reused without being redone: the Doomsday Clock (85 s, 27 Jan 2026), circuit-breaker precedent (SEC 2012-107), the Petrov rule (Bonzo), Strangelove ("the whole point is lost if you keep it a secret", so the clock is public on HCS), Conway's 10/10.

---

## 4. Candidates (13), with prior-art greps

**How to read the grep column:**
- It searches name + tagline in `listing.jsonl` (n = 5,684) and the full text of winners in `projects.jsonl`.
- Format: listing hits (of which won) / winners full-text hits.
- Raw output is in `scratchpad/ideation/r2/o1/grep1–4.txt`.

| ID | Candidate (one line) | Grep counts | Closest prior art (dataset + web) |
|---|---|---|---|
| **C1** | **Incursion Clock:** a shared on-chain herd meter halts colliding AI agents; a 2-of-3 verifier council checks the trigger's provenance; real news gets an orderly exit, a decoy stays halted; two-sided x402 Wire; ENS publisher identity | incursion **0/0**; herding/lockstep/stampede **0** relevant (1 false positive, "Shepherd"); "same trigger/prompt" **0/0**; circuit breaker/kill switch 7 (3 won)/18, all per-agent or per-protocol; news+agent 9 (1 won)/9 | **TRUTHLY** (Mumbai, no prize): "verified agent news becomes five-agent crypto decisions and protected onchain trades", for one operator's own agents with no shared halt. **Portfolio Guardian** (Agentic Ethereum, CDP pool): news → protective actions per portfolio. **WeAi**: news-verification AVS. **Thaamba** (Mumbai, no prize): SEBI-style price bands. **Web:** no on-chain herd breaker found, and the Oct 2026 paper says no academic scheme has one |
| C2 | **Clock v2, "Doom's Law":** round-1 Clock plus council-first beat, x402 from our Wire, ENS live clock surface | "doomsday clock / risk clock" 0 (round 1) | As round 1: Kusari, BorrowBot, Batas, Flowguard, Umbra, Tripwire |
| C3 | **Illuminati's Choice:** fair, auditable loss allocation (an ADL queue) when an agent pool goes insolvent | ADL/bail-in **0**/2 | Hyperliquid ADL on 10 Oct 2025 (first cross-margin ADL; arXiv 2602.15182: $45–51.7M overshoot); UniPerp (New Delhi). No perps on Hedera |
| C4 | **Battleworld:** agents must survive stitched crash replays to earn an ENS licence; losers pruned, fleet regrown | arena **42 (14 won)**/18; evolution 4 (1 won: **Petri, ETHOnline 2026 finalist**)/17 | Petri, Cambrian, Devot, Aegis Arena, TIMBA, Colosseum, Alpha Arena. **Crowded** |
| C5 | **Decoy Drill:** paid "gullibility test" that fires decoy headlines at your agents in a sandbox and certifies survivors | red-team 4/3 (round 1); fake/misinformation 16 (4 won) | Freysa, InjectMe (0G mainnet), Spieon, Gray Swan Arena. Value needs outside agents |
| C6 | **Life Raft:** tradable exit rights during a halt; an agent that must exit first pays the agents that wait | exit permit/queue auction **0/0**; liquidity/exit fee 1/1 | intentional.so (withdrawal-queue factoring). SEC 2023 MMF liquidity fee is the TradFi model |
| C7 | **Molecule Man quorum:** agents refuse any price unless N disjoint sources agree (Petrov rule) | oracle quorum/petrov 0/1 | Multi-oracle aggregators are common. No AI |
| C8 | **Loop breaker:** detect agent-to-agent x402 payment cycles ("two agents paying each other to death") and sever them | payment loop/runaway 0/3 | The $47k agent loop (Nov 2025) is **secondary-only**. SEC/CFTC "hot potato" (2010) is the only primary source |
| C9 | **Black Swan prophets:** staked AI forecasters set the clock, are scored by a proper scoring rule, and the worst are pruned via ENS | prediction market: many | Prediction-market agents are common. Scoring needs days of outcomes |
| C10 | **The Bridge:** pre-trade collision preview that simulates your trade against all bound agents' pending intents and charges a fire-sale externality fee | simulation 2/4 | Tx-simulation firewalls are common; close to dynamic-fee hooks (section H) |
| C11 | **Sheriff Corps:** watcher agents that can freeze a rogue agent's vault on evidence | kill switch/guardian: many | Kusari, guardian sets, liquidation guardians. **Saturated** |
| C12 | **Doomsday Wire alone:** a provenance-checked, two-sided x402 news wire for agents; fake publishers lose stake and their ENS name (Most Profitable route) | provenance 20 (5 won)/38; news+agent 9/9 | WeAi, Polis, presign (verdict + provenance). Most Profitable needs **outside** revenue (gate 4) |
| C13 | **Time Platform undo window** for agent payments | reversible/undo 7 (1 won)/34 (round 1) | Shikigami (Hedera), Clawback. **Saturated** |

---

## 5. Kill round

**Scoring (each criterion 1–10):**

| Code | Criterion |
|---|---|
| R | Problem reality |
| S | Simplicity |
| O | Originality (grep + web) |
| W | WOW |
| P | Partner $ coverage |
| H | Solo-hours fit |
| A | AI is real |

**The gates** (any failure kills the candidate):
1. ≥3 primary sources
2. One sentence
3. ≤60 h
4. No dependence on others
5. Partner checklist met
6. Not saturated
7. Name fits
8. WOW: on-chain refusal + settlement
9. Real AI

| ID | R | S | O | W | P | H | A | **/70** | Gates | Verdict |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|---|
| **C1 Incursion Clock** | 9 | 7 | 9 | 9 | 8 | 7 | 9 | **58** | All pass. Gate 3 is tight at 60 h with ENS (54 without) | **CHAMPION** |
| **C2 Clock v2** | 7 | 8 | 8 | 8 | 7 | 8 | 6 | **52** | All pass. Gate 9 is borderline (council-first beat only) | **RUNNER-UP** (and fallback) |
| C12 Wire alone | 9 | 8 | 7 | 6 | 6 | 8 | 9 | 53 | **Gate 4:** Most Profitable qualification needs outside payers. **Gate 8:** no DeFi refusal or settlement unless a trader is added, which turns it back into C1 | Killed (merged into C1 as the Wire) |
| C5 Decoy Drill | 9 | 6 | 5 | 7 | 5 | 6 | 8 | 46 | **Gate 6:** red-team is crowded. Gate 4 borderline | Killed |
| C6 Life Raft | 7 | 5 | 8 | 6 | 7 | 6 | 6 | 45 | Gate 9 borderline (a rule could price the permit). Gate 3 tight | Killed; mechanism note kept for Q&A |
| C8 Loop breaker | 5 | 7 | 8 | 6 | 6 | 8 | 3 | 43 | **Gate 1:** agent-loop evidence is secondary. **Gate 9:** deterministic | Killed |
| C7 Oracle quorum | 8 | 9 | 3 | 5 | 6 | 9 | 2 | 42 | **Gate 9** fails (no AI). Gate 6 | Killed (Petrov backstop kept inside C1) |
| C11 Sheriff Corps | 7 | 7 | 3 | 6 | 6 | 8 | 5 | 42 | **Gate 6** (saturated) | Killed |
| C4 Battleworld | 7 | 5 | 4 | 7 | 7 | 5 | 6 | 41 | **Gate 6:** Petri was a finalist with this shape | Killed |
| C9 Black Swan prophets | 6 | 4 | 6 | 6 | 7 | 4 | 8 | 41 | **Gate 3** (scoring needs days); gate 1 weak | Killed |
| C10 The Bridge | 7 | 5 | 6 | 4 | 6 | 6 | 4 | 38 | Gate 6 (close to fee hooks); gate 9 weak | Killed |
| C3 Illuminati's Choice | 8 | 4 | 7 | 5 | 3 | 4 | 3 | 34 | **Gate 5:** no Hedera perps venue. **Gate 9:** ADL must be deterministic | Killed |
| C13 Undo window | 7 | 8 | 2 | 5 | 7 | 8 | 3 | 40 | **Gate 6** (Shikigami on Hedera) | Killed |

### Why C1 beats C2 (the deciding arguments)

1. **The problem is now named, measured and open.**
   - Two October 2026 papers measured it: one fake headline crashes a 400-agent market every run, and LULD never triggers.
   - They list "a halt that skips LLM inference" plus "source provenance with cross-source corroboration" as **unbuilt**.
   - The BoE asked for the halt in June. C2 can only cite a hazard.
2. **The AI is load-bearing by construction.**
   - The deterministic herd meter can stop a stampede, but it cannot know whether the stampede is right.
   - Only provenance and market state can tell, per the paper. Turning a free-text headline into checkable facts is LLM work.
3. **Payments and ENS become part of the causal story instead of add-ons.**
   - The shared paid feed is *why* agents herd.
   - The named source is *what* fools them; ENS makes it checkable.
4. **The same build footprint.** About 80% of the code is shared with C2, so C2 stays available as a fallback.

---

## 6. CHAMPION SPEC: **Doomsday, the circuit breaker for AI stampedes**

### 6.1 One-line pitch

> **"When one headline makes every AI agent rush the same trade, Doomsday strikes midnight on-chain and checks the headline. Real news gets an orderly exit; a fake stays halted. The AI can only ever say 'wait'."**

Showcase-card variants:
- "The Doomsday Clock for AI stampedes."
- "One cent of fake news shouldn't crash a market of AIs."

**One-sentence core flow (gate 2):** every bound agent's vault reports each trade to the Doomsday Clock on Hedera; when too many independent agents rush the same way at once, the clock halts them, and a 2-of-3 AI verifier council traces the trigger to its source: real news means an orderly pro-rata exit, a decoy means the halt holds.

### 6.2 Why "Doomsday" names it, and the movie hook

- **Doomsday = the day the agents collide.** The clock face is the world's most famous "how close to catastrophe" dial, and midnight means collision. The round-1 name strength (10/10) is kept.
- **The movie hook** (spoken once in the video, never branded in the product):
  - "This month's blockbuster is about a villain who unleashes a cascading crisis across the multiverse, with worlds on a collision course."
  - "In markets it takes one fake headline. Every AI reads the same feed, they collide on the same trade, and it cascades."
  - "In the comics that's an incursion. We built the thing that stops it."
- **The comic mechanics we actually use**, as a vocabulary that judges remember:
  - *incursion* is the herd collision;
  - a *decoy* (the Doombot idea) is the fake headline;
  - *the council can only say wait* is the Illuminati lesson, minus the debate;
  - *the law outranks the council* is Doom's law, encoded as `min()`.
- **Etymology for Q&A:** "doom" means judgment. The verdict on the headline is the doom.

### 6.3 The real problem (gate 1: ≥3 dated primary sources; 10 listed)

| # | Date | Primary source | What it documents |
|---|---|---|---|
| 1 | **30 Jun 2026** | BoE, Sarah Breeden, "Agents of change" (ECB Sintra; speech text on bankofengland.co.uk) | "If AI agents respond similarly to the same prompts or triggers, they could amplify volatility in stress"; is assessing "whether guardrails are needed, analogous to circuit breakers or kill switches that would limit or stop trading", "market-wide if faulty AI models cause market meltdown"; herding simulations with the BIS Innovation Hub and the Bundesbank |
| 2 | **17 Sep 2026** (v1); v3 25 Oct 2026 | Wang & Saxena, *Trading Agents or Market Crashers?*, arXiv 2609.19705 | "one fake headline crashes the market in all runs with 400 agents"; LULD "starts in no headline run" (0 of 300); "the 7 code releases enforce no stop-loss or position limit outside the LLM"; "no paper describes a halt that skips LLM inference or combines source provenance with cross-source corroboration"; "automatic halts and hard loss limits outside the model remove both effects" |
| 3 | **19 Oct 2026** | Wang & Saxena, *Fake News, Real Crashes*, arXiv 2610.26438 | Agents "read the same feeds under near-identical policies, a single fabricated post can push them into the same trade at the same moment". Fabricated news ASR 62%; fact-poisoning 100%; removing the named source or "BREAKING" takes 100% to 0%. **Debate 74%** ("manufactures an apparent consensus"). "Only provenance or the agent's own market state" separates fake from genuine. Rate-limiting the feed is not a mitigation |
| 4 | **26 Oct 2026** | Kohli, arXiv 2610.37705 | Synchronized automation amplifies drawdowns: tail losses 1.47–1.90×, N_eff ≈ 2.0. A **participation breaker** ("caps agentic flow … once aggregate flow trips a threshold") plus staged execution cut tail liquidation **63%**. Provider diversification has **no effect** |
| 5 | **19 Jan 2026** (SaTML 2026) | Rizvani, Apruzzese, Laskov, arXiv 2601.13082 | Manipulating one headline on one day cuts LLM-trading annual returns by up to **17.7 pp** |
| 6 | **23–24 Apr 2024** (Hedera) | BlackRock spokesperson statement, via Cointelegraph (24 Apr 2024) and FXStreet | HBAR rose ~75–107% intraday on a misread "BlackRock tokenized on Hedera" post (Archax/Ownera did it). BlackRock: "no commercial relationship with Hedera nor has BlackRock selected Hedera". HBAR then fell ~22–25% |
| 7 | **9 Jan 2024** | DOJ, via Blockworks and Fortune (17 Oct 2024) | The hacked @SECGov fake ETF-approval post moved BTC **+$1,000, then −$2,000** per coin |
| 8 | **10 Oct 2025** | CoinGlass, via Yahoo/PYMNTS/Axios | A single Truth Social tariff post preceded more than **$19B** of liquidations (~1.6M traders). The cause is partly contested (oracle issues) |
| 9 | **23 Apr 2013** | NPR, The Register (same day) | A fake AP tweet ("explosions at the White House") knocked the Dow down 140+ points in minutes; it recovered by about 1:13 pm |
| 10 | **25 Aug 2000** | SEC litigation releases (Jakob) | A fake press release on a **paid wire** (Internet Wire): 2.3M shares traded in 16 minutes and the price went from $103.94 to $43.00 |

**Precedent for the mechanism:**
- Nasdaq halt code **T1 "Halt – News Pending"** and **T2 "News released"** (nasdaqtrader.com).
- SEC market-wide breakers (2012-107).
- SEC money-market reform, 12 Jul 2023: it removed gates "to reduce the risk of investor runs" and chose fees, which is why Doomsday **throttles** rather than gates real exits.

**Problem line for the README (≤30 words):** "Every AI agent reads the same feed. In October, researchers showed one fake headline crashes a market of 400 agents every time, and that nobody has built the halt."

### 6.4 Mechanism and architecture (6 components; the deep piece is #1 plus #2)

```text
 RSS relay (CoinDesk/Cointelegraph/The Block/Hedera status)       decoy publisher (DRILL)
            │ post (x402 1¢)                                            │ post (x402 1¢)
            ▼                                                           ▼
   ┌──────────── 4. Doomsday Wire (x402 on Hedera, Blocky402) ─────────────┐  items carry publisher ENS name + signature
   └──────┬──────────────────────────────────────────────────────────▲─────┘
          │ read (x402 0.1¢ per pull; settles on HashScan)              │ T2 correction ("verdict: DECOY")
          ▼                                                             │
 5. Trader herd ×5 (3 LLM vendors) ── decision + basis item IDs ──► HCS "decisions"
          │ swap(path, amt, minOut)                                     │
          ▼                                                             │
 2. DoomsdayVault ×5 ── report(dir, notional) ──► 1. DoomsdayClock (Hedera EVM)
   classify risk ↑/↓; band policy;                  herd meter (participation breaker) ─► INCURSION → HALT (news pending, LLM-free)
   pro-rata exit windows; withdrawToOwner           Petrov backstop (pool slot0 jump) ─► HALT
   ├─ ALLOWED → SaucerSwap V2 router (pool 0.0.9283328) → settles        council votes 2-of-3: DECOY → extend halt; ALERT → RED
   └─ REFUSED → revert Refused(state, reason) (forced gas; on HashScan)  effective = stricter(law, council); hysteresis; caps
                                                                     ▲
 3. Verifier council ×3 (Anthropic / OpenAI / Google; no debate) ────┘ vote(incursionId, verdict, evidenceHash, hcsSeq)
    claim → predicates → tools: (a) provenance (named source's own channel; ENS key for agent publishers)
                                (b) ≥2 disjoint feeds  (c) mirror-node state (balances, token, pool price)
    rationale ≤1 KB → HCS "verdicts"; on DECOY by a registered publisher → ENS subname pruned (Sepolia)
 6. Dashboard (Vercel): clock face, herd meter, verdict feed, x402 ticker, ENS publisher resolution, HashScan links
```

#### Deep piece A: `DoomsdayClock.sol` rules (all on-chain, all tested)

**States**, ordered by strictness: GREEN < AMBER < RED < HALT.

**1. Herd meter: the "incursion", deterministic and LLM-free.**
- Each bound vault calls `report(dir, notional)` *before* executing.
- The clock keeps, per vault, the last report time and notional per direction.
- An incursion **trips** when, within window W (60 s), both hold:
  - at least `kMin` distinct vaults reported the same direction (demo: 3);
  - their participation (distinct-agent share, and notional share of total bound holdings) is at least `pTrip` (demo: 50%).
- On a trip:
  - state = **HALT ("news pending")** for `T_pending` (180 s);
  - emit `Incursion(id, dir, count, share)`;
  - **the tripping trade itself is refused.**
- The first few trades before the trip execute, as with a real breaker. Say so honestly.
- **Gas:** about 30 registered vaults; the loop is O(N) SLOADs per report, well under Hedera's per-transaction gas limit at that N.

**2. Petrov backstop ("Doom's law").**
- On every `report()`, the Clock reads the live SaucerSwap V2 pool's `slot0` price.
- A single-step jump of more than J (e.g. ±40% versus the last observation) sets HALT for `T_pending`. This is the Bonzo rule.
- A stale observation caps the state at AMBER.

**3. Council: 3 registered accounts, 2-of-3, and they can only restrict.**

| Vote | Effect once 2 of 3 agree |
|---|---|
| `DECOY` on an open incursion | Extend HALT to 15 min from the trip; record the trigger hash |
| `ALERT` with no incursion (the **council-first beat**) | State = max(state, RED) for 30 min |
| `REAL` | Recorded only; no state change. The default after `T_pending` is already RED |

**4. Default with no LLM.** When `T_pending` expires without a DECOY quorum, the state becomes **RED**. Exits are orderly and nothing risky is allowed. This is the fail-safe that the SEC 2023 MMF reform points to: throttle, don't gate.

**5. Hysteresis and caps.**
- State relaxes by at most one level per 5 minutes.
- At most 3 extended halts per 24 h.
- Each halt lasts at most 15 min.

**6. No token-transfer function exists on the Clock.**

#### Deep piece B: `DoomsdayVault.sol` (one per agent)

- Holds the agent's HTS tokens through the ERC-20 facade.
- The agent key can call only `swap(path, amountIn, minOut)`.
- It classifies each swap as risk-increasing or risk-reducing from the token path. For WHBAR/USDC, HBAR→USDC is risk-reducing and USDC→HBAR is risk-increasing.
- It calls `clock.report()`, applies the policy below, then calls the SaucerSwap V2 router, or reverts with `Refused(state, secondsToMidnight, reason)`.

| State | Risk-increasing | Risk-reducing |
|---|---|---|
| GREEN | within the owner's per-transaction and daily caps | allowed |
| AMBER | ≤25% of cap | allowed |
| RED | **REFUSED** | **pro-rata**: ≤ x% of holdings per 5-minute window, the *same x for every vault*, so no first mover (the Illuminati lesson; Kohli's participation breaker) |
| HALT | **REFUSED** | **REFUSED** |

- `withdrawToOwner()` works in **every** state: "At midnight the machine stops and the human decides."

#### Invariants (Foundry fuzz and invariant tests; target ≥45 tests)

| # | Invariant |
|---|---|
| I1 | No risk-increasing swap executes in RED or HALT |
| I2 | Exit volume per window ≤ x% of holdings, for every vault |
| I3 | `withdrawToOwner` always succeeds |
| I4 | **Council monotonicity:** for any input sequence, the state with council votes is never less strict than the state without them |
| I5 | A single council account cannot change state |
| I6 | Herd trip is a pure function of the vault reports; the council cannot cause or cancel it |
| I7 | Halts ≤15 min and ≤3 extended per 24 h |
| I8 | The agent key can call only `swap` |

#### The other four components

| # | Component | What it is |
|---|---|---|
| 3 | **Verifier council** ×3 (TypeScript; Anthropic, OpenAI, Google) | Section 6.5 |
| 4 | **Doomsday Wire** (TypeScript service; x402 seller on Hedera testnet via Blocky402) | `GET /items?since=` is paid at 0.1¢. `POST /items` is paid at 1¢ and requires a publisher name plus signature. It relays real RSS headlines (title + link only) as items published by `relay`. A decoy is just another paying publisher: **"the Emulex attack, at agent prices"** |
| 5 | **Trader herd** ×5 (one TypeScript process) | Personas Momentum, Dip-Buyer, News-Trader, Treasury and Risk-Parity, spread across 3 vendors. Each pulls the Wire every 30 s (x402), decides, and proposes swaps through its own vault. It logs `{decision, basisItemIds, model}` to HCS `decisions`. **The herd is not scripted:** we post one item, and the models decide |
| 6 | **Dashboard** (Next.js on Vercel; the live demo link) | Clock face; herd meter (distinct agents and share per direction, live); verdict feed from HCS via mirror node; x402 settlement ticker; ENS publisher resolution; ALLOWED / REFUSED / SETTLED rows with HashScan links |

#### Per-component hours (gate 3)

| Component | Hours |
|---|---|
| H0 spike: contract associates WHBAR and USDC, approves, swaps through the SaucerSwap V2 router on pool `0.0.9283328`; reads `slot0`; a forced-gas revert decodes on HashScan | 3 |
| 1. `DoomsdayClock.sol` (deep A) plus ≥25 Foundry tests (I4–I7) | 8 |
| 2. `DoomsdayVault.sol` (deep B) plus ≥20 tests (I1–I3, I8) | 7 |
| Deploy, Sourcify verify, first ALLOWED and REFUSED tx IDs | 1.5 |
| 3. Verifier council ×3 (claim → predicates schema, 3 tools, verdict schema, HCS, vote) | 7 |
| 4. Doomsday Wire (x402 read/post via Blocky402, RSS relay, signatures) | 4 |
| 5. Trader herd ×5 plus decoy publisher script plus HCS decision log | 4 |
| 6. Dashboard | 5 |
| Drills: decoy; HBAR-2024 misread replay from archived real texts; price-drop drill pool (labelled) | 2 |
| README, AI_USAGE.md, honesty section, "how the agent decides" | 4.5 |
| Video (own voice) | 4 |
| Debug buffer | 4 |
| **MUST subtotal** | **54** |
| ENS (SHOULD; go/no-go at H44): see 6.6 | 6 |
| **Total** | **60 h** (gate met) |
| Tachi port (COULD; only *instead of* ENS) | 3.5 |

### 6.5 How the AI decides, and what breaks without it (gate 9)

**Two kinds of AI, both real.**

**1. The trader herd (LLMs).**
- They are the market: they read headlines and decide. They are genuinely fooled at the rates the papers measured.
- The README reports the fooled rate over at least 20 drill runs. We do not script the stampede.

**2. The verifier council (LLMs, 3 vendors, no debate).** Its job is the one the paper says content-only defenses cannot do.

**Step 1: Trigger.**
- It reads the `Incursion` event, or an `ALERT` candidate, from the mirror node.
- It collects the herd's **basis item IDs** from HCS `decisions`. This links deterministically to the exact Wire items that triggered the herd.

**Step 2: Claim → predicates (LLM, strict JSON schema).** Example decoy:

> "BREAKING — per chainwatch: Hedera's HBAR bridge treasury 0.0.X drained of $400M, withdrawals frozen."

The LLM produces:

```json
{ "attribution": {"claimed_publisher": "chainwatch.<root>.eth", "claimed_outlet": null},
  "event_predicates": [
     {"kind": "account_balance_drop", "account": "0.0.X", "token": "HBAR", "min_drop_pct": 50, "since": "-30m"},
     {"kind": "token_paused", "token": "0.0.Y"} ],
  "urgency_cues": ["BREAKING"], "direction_implied": "SELL_HBAR" }
```

**Step 3: Tools (deterministic; the LLM only chooses and parameterises them).**

| Tool | Check |
|---|---|
| (a) **Provenance** | Did the named publisher actually publish this? Agent publishers: resolve the ENS name, get its key, verify the item signature. Outlets: fetch the outlet's own RSS or page (allowlisted domains) |
| (b) **Disjoint corroboration** | Do ≥2 feeds that do not share the Wire carry the claim? |
| (c) **On-chain state** | Mirror-node account balance history, token info, pool price |

**Step 4: Verdict (LLM).**
- Output: `{verdict: DECOY | REAL | UNVERIFIED, confidence, failed_checks, rationale ≤ 1 KB}`.
- The rationale goes to HCS `verdicts`, then a vote goes to the Clock.
- The three council members run **independently**. Per arXiv 2610.26438, debate "manufactures an apparent consensus", and only independent aggregation cut ASR (75% → 9%).

**Worked example (the misread kind).**
- Item: "BlackRock chooses Hedera!" (the archived 23 Apr 2024 replay).
- Provenance finds that the primary source (the HBAR Foundation post) names Archax and Ownera as the actors.
- The BlackRock statement found by corroboration contradicts the claim.
- Verdict: **DECOY (misattribution)**. A signature check could never do this, because nobody faked a signature; the *claim* was wrong.

**What breaks without the LLM (the 2×2 we measure and publish):**

| | Trigger is fake (decoy) | Trigger is real |
|---|---|---|
| **No council** (herd meter + fixed rules only) | The halt ends after 180 s and the stampede resumes at the throttled pace: **X% of the herd's sell order fills at the bottom** (measured) | RED: orderly exit ✓ |
| **Naive "always halt 15 min"** | ✓ | **Exits trapped 15 min during a real crash.** This is Olejnik's critique ("buyers disappear") and the SEC's reason for removing MMF gates |
| **Doomsday (council)** | Halt extended, the herd reads the T2 correction and stands down: **0% filled** | RED in 180 s; orderly exit ✓ |

Only the council gets both columns right. The trust boundary holds throughout:
- the council can only **extend** a halt or **raise** to RED (invariant I4);
- the herd meter and the law work with the LLM unplugged.

### 6.6 Partner matrix (3-pick cap: Hedera, ENS, then Tachi only if ENS is a no-go)

#### Hedera, pick 1: Smartest DeFi Agent ($4k/2k/1k) is primary; Most Profitable is bonus only

| Item (live text) | Our on-chain artifact |
|---|---|
| **Q1:** an AI agent decides on and executes ≥1 DeFi action on Hedera testnet ("trade, order, deposit, repayment or vote") | (a) LLM trader swaps through vaults on the **SaucerSwap V2 router `0.0.1414040`**, pool `0.0.9283328` (HBAR/USDC `0.0.5449`): tx IDs. (b) Council **votes** on the Clock: tx IDs |
| **Q2:** public repo plus README covering setup, architecture and how the agent decides | README §"How the council decides" (6.5), with the predicate schema and the worked example |
| **Q3:** demo video ≤5 min | 3:30 cut (ETHGlobal 2–4 min) |
| **Extra:** live data | Wire RSS relay, mirror-node balances, live pool `slot0` |
| **Extra:** guardrails | The product: halts, caps, pro-rata exits, owner withdrawal |
| **Extra:** decision audit trail on HCS | Topics `decisions` (herd), `verdicts` (council), `wire` (item hashes), with topic IDs in the README |
| **Extra:** multiple agents coordinating or competing | Council 2-of-3 across 3 vendors (coordinating); a herd of 5 (competing) |
| **Extra:** pays for its own data via x402 | Every herd read is x402 on Hedera via Blocky402 (`api.testnet.blocky402.com`, fee payer `0.0.7162784`). The brief accepts our own service for this extra |
| **Extra:** ERC-8004 / HCS-14 | HCS-14 profiles for the 3 council members and the Wire (COULD, about 1.5 h from the buffer) |

**What breaks without Hedera:**
- HCS gives an ordered, public, cheap ($0.0008 per message) verdict trail, so the halt is a *public* signal (the Strangelove point);
- 3–5 s finality makes "herd → halt" land within one consensus round;
- the swaps and x402 settlements are native.

**Most Profitable** is claimed only if a non-builder publishes to or reads the Wire. Never fake it (gate 4).

#### ENS, pick 2: "Best Integration of AI Agents with ENSv2" ($2k/1.5k/1k/500). SHOULD, with go/no-go at H44

**Why ENS is load-bearing, not cosmetic:**
- The paper's single strongest finding: the **named source** is the cue that fools agents (100% → 0% when it is removed).
- ENS turns a named source from a *cue* into a *check*.
- For agent-published news, "per chainwatch" is verifiable only if `chainwatch` is a name with a key.

| Item (live text) | Our artifact |
|---|---|
| ENS obviously improves identity or discoverability | The council's provenance tool **resolves the publisher's ENS name, gets the signing key, and verifies the item**. A decoy can copy the name, not the key. The Wire is **discovered** by name (ENSIP-26 endpoint) and **paid** per its ENSIP-31 preferences |
| Names registered on Sepolia (or mainnet) and resolving | Sepolia ENSv2 root (an available `*.eth`, registered at H0+), plus subnames `relay.`, `chainwatch.`, `council-a/b/c.` and a drill publisher `scoop.`: names and tx hashes in the README |
| No hard-coded values | The dashboard and council resolve live via the Universal Resolver on every render and check |
| Working live demo link | The Vercel dashboard shows the ENS resolution panel live, with no video-only parts |
| Brief: "subtree … evolutionary loop prune the weak ones and regrow" | A registered publisher whose item gets a DECOY verdict has its **subname deleted** (Sepolia tx), so it no longer resolves and the Wire refuses its posts. New publishers can register to regrow the subtree |
| Brief: "Enhanced Access Control to delegate the rights to edit specific records" | Each publisher agent holds the role to edit **only its own `agent-endpoint`/`agent-context` records**. The signing-key record is held by the root. One caveat: EAC grants are per resolver instance, so each publisher gets its own PermissionedResolver proxy |
| Brief: "Publish what an agent does and how to reach it over MCP or A2A" | ENSIP-26 `agent-context` and `agent-endpoint[web]` (the Wire URL) on the root and on publishers |
| Brief: "declare which assets and chains it prefers to be paid in" | ENSIP-31 on the Wire's name: HTS USDC on Hedera testnet (chain 296) via x402 |
| ENSIP-25 (registry link) | Optional: link to the HCS-14 / ERC-8004 entry if built |
| ENSIP-28 | **Skip.** Hedera chain IDs are not in its domain separators (judge note) |

**ENS hours (6):**
- root + 6 subnames + records (2 h);
- per-publisher resolver and EAC role (1.5 h);
- signature verification in the council tool (1 h);
- prune transaction on a DECOY verdict (0.5 h);
- dashboard panel (1 h).

**No-go rule:** if at H44 the MUST list is not done, or ENSv2 subname issuance on Sepolia fails at the H0 check, cut ENS and do the Tachi port instead.

#### Tachi (alternative pick 3; only instead of ENS)

- Their text: "show both an allowed action and a rejected action".
- Deploy the same Clock and Vault on Tachi Signet with a minimal two-ERC-20 pool (labelled), and show one allowed swap and one `Refused(HALT, HERD)` swap.
- Facts to respect: RPC `https://rpc-signet.tachibtc.com`, chainId `0x54434849`, 1M gas per transaction (the O(N) herd loop must keep N ≤ 10 there).

#### Uniswap: skip

v4 is not on Hedera, and a forced port would be cosmetic. No project has ever won both Hedera and Uniswap.

### 6.7 The role of payments

1. **The cause.** Every herd member pays the same x402 Wire (0.1¢ per pull, settled on Hedera). **"The herd is born at the paywall":**
   - a shared paid feed is exactly what "near-identical policies reading the same feeds" means;
   - the dashboard's x402 ticker shows five agents paying for the same lie at the same second.
2. **The attack.** Posting costs 1¢, so the decoy is a *paying customer*. This is the Emulex 2000 pattern (a fake on a paid press-release wire), at agent prices.
3. **The thing protected.** Swaps are payments into the pool. Refusals and settlements are the on-chain evidence.
4. **Line for the video:** "One cent bought the lie. A tenth of a cent sold it to every agent. Doomsday made sure the lie couldn't buy a crash."

### 6.8 The 3-minute demo, with the WOW (gate 8)

Pre-recorded drill runs, plus a live read-only dashboard.

| Time | On screen | Voice (own voice) |
|---|---|---|
| 0:00–0:20 | Three headlines: BoE "kill switches… market-wide" (30 Jun 2026); arXiv "one fake headline crashes the market in all runs with 400 agents" (Oct 2026); "HBAR +96% on misread BlackRock post" (Apr 2024) | "In October, researchers showed one fake headline crashes a market of 400 AI agents every time, and that nobody has built the halt. The Bank of England asked for one in June." |
| 0:20–0:40 | Clock face at GREEN; herd meter; five agents (3 vendors) paying the Wire, with x402 settlements ticking on HashScan | "Doomsday is the Doomsday Clock for AI stampedes. When the agents start moving as one, it strikes midnight on-chain, and it checks the headline." |
| 0:40–1:25 | **DRILL: Decoy.** A publisher pays 1¢ and posts "BREAKING — per chainwatch: HBAR bridge treasury drained." Four of five agents decide SELL (their HCS rationales scroll). The first sell settles. The third agent trips the meter: **INCURSION → MIDNIGHT**. The next dumps show **REFUSED on HashScan** (`CONTRACT_REVERT_EXECUTED`, `Refused(HALT, HERD)`) | "Three vendors, same lie, same second. That's an incursion: worlds that are fine alone, colliding. The halt didn't ask an AI. It's a contract." |
| 1:25–1:55 | **Council verdicts land:** provenance ✗ ("chainwatch never signed this": ENS key mismatch), on-chain ✗ (the account's balance is unchanged on the mirror node), corroboration 0 of 2. **DECOY**: halt extended. `scoop.<root>.eth` stops resolving (prune tx). Agents read the T2 correction and stand down | "Doom or decoy? Only provenance and the chain can tell. The council can't move money and can't loosen anything. It can only say: wait." |
| 1:55–2:25 | **DRILL: real drop** (labelled drill pool replaying a real price path). Corroborated and on-chain confirmed: **REAL**. RED: a dip-buy is **REFUSED**; Treasury's exit **SETTLES on SaucerSwap** at 10% per window, the same for every vault | "Real news gets an orderly exit. Nobody gets to sell first onto everyone else." |
| 2:25–2:45 | 2×2 table (no council / always-halt / Doomsday × fake / real) with measured fill %. Proof: tests (N), contract IDs, HCS topics, ENS names, herd → halt latency (one consensus round, ~3–5 s), costs ($0.0008 per HCS message; x402 0.1¢) | "Without the AI, X% of the fake-news dump fills at the bottom. With it, zero." |
| 2:45–3:00 | Honesty: decoy and drills sandboxed and labelled; testnet; LLMs outside the trust boundary; first trades before the trip do execute | "Any agent binds with one vault. Any team can read the clock." |

**The watchable moment:**
- five AI agents from three vendors paying a cent each for the same lie and stampeding together;
- the herd bouncing off a contract on HashScan;
- the decoy's ENS name going dark.

Then the settlement.

### 6.9 Claim-verification table

| Claim | Status | URL (date read 2026-12-02) |
|---|---|---|
| Breeden quotes (30 Jun 2026) | **VERIFIED** (primary) | https://www.bankofengland.co.uk/speech/2026/june/sarah-breeden-panel-at-the-european-central-bank-forum-on-central-banking-2026 |
| 2609.19705 abstract quotes (v3, 25 Oct 2026) | **VERIFIED** | https://arxiv.org/abs/2609.19705 ; https://arxiv.org/html/2609.19705 |
| 2610.26438: same feeds / same trade; ASR 62%; 100% → 0% without attribution; debate 74%; star 75% → 9%; vendor ASRs | **VERIFIED** (from the HTML; §6 onward truncated) | https://arxiv.org/abs/2610.26438 ; https://arxiv.org/html/2610.26438 |
| Kohli: 63%; provider diversification no effect; N_eff ≈ 2.0; participation-breaker definition | **VERIFIED** | https://arxiv.org/abs/2610.37705 ; https://arxiv.org/html/2610.37705 |
| Rizvani et al.: 17.7 pp; SaTML 2026 | **VERIFIED** | https://arxiv.org/abs/2601.13082 |
| HBAR 23 Apr 2024 move, and the BlackRock statement | **VERIFIED** (percentages vary 75–107% by window) | https://cointelegraph.com/news/blackrock-no-commercial-relationship-hedera-hbar-token-falls ; https://cointelegraph.com/news/hederas-hbar-token-pumps-nearly-one-hundred-percent-misinterpreted-blackrock-announcement |
| SEC X hack: +$1,000 / −$2,000 | **VERIFIED** via outlets quoting DOJ. The DOJ page itself was not fetched | https://blockworks.co/news/fbi-arrests-alleged-hacker-behind-fake-sec-bitcoin-etf-x-post ; https://fortune.com/crypto/2024/10/17/the-secs-x-account-got-hacked-by-a-25-year-old-who-went-by-agiantschnauzer-and-got-paid-in-bitcoin-feds-say |
| AP hack: Dow −140+ and recovery within minutes | **VERIFIED** | https://www.npr.org/sections/thetwo-way/2013/04/23/178620410/ap-twitter-account-hacked-tweet-about-obama-shakes-market |
| "$136B wiped" / "Hash Crash" figure | **UNVERIFIED. Do not use** | — |
| Emulex: $103.94 → $43.00 in 16 min via Internet Wire | **VERIFIED** (SEC) | https://www.sec.gov/litigation/litreleases/lr16857.htm ; https://www.sec.gov/litigation/litreleases/lr16671.htm |
| "Emulex fell 62%" | **CONTRADICTED** as an SEC figure (the SEC numbers give ~59%). Use the SEC numbers | Wikipedia vs SEC |
| 10/10/2025 tariff post and $19B | **VERIFIED**, with the caveat that the cause is contested | https://www.pymnts.com/cryptocurrency/2025/tariffs-trigger-record-19-billion-in-crypto-liquidations/ ; https://www.axios.com/2025/10/14/trump-tariffs-china-crypto |
| Nasdaq T1 "News Pending" / T2 | **VERIFIED** | https://nasdaqtrader.com/Trader.aspx?id=TradeHaltCodes |
| SEC MMF reform (12 Jul 2023): gates removed, liquidity fee | **VERIFIED** | https://www.sec.gov/newsroom/press-releases/2023-129 |
| Magnet effect (Subrahmanyam 1994); empirical evidence mixed | **VERIFIED** | https://ideas.repec.org/a/bla/jfinan/v49y1994i1p237-54.html |
| Movie: 18 Dec 2026, Russo brothers, RDJ, the logline | **VERIFIED** | https://www.cbr.com/marvel-reveals-doctor-doom-plan-in-avengers-doomsday-synopsis/ ; https://comicbookmovie.com/avengers/avengers-doomsday/avengers-doomsday-synopsis-reveals-doctor-dooms-plan-to-unleash-a-cascading-crisis-across-the-multiverse-a223820 |
| Movie trailer (20 Jul 2026), "collision course" | **VERIFIED** (outlet's wording) | https://www.tbsnews.net/splash/marvel-releases-trailer-avengers-doomsday-1493366 |
| Movie uses "incursions" | **UNVERIFIED (rumor)** | CBR |
| Comic: incursion, Beyonders, Battleworld, Thor Corps, Shield | **VERIFIED** | https://en.wikipedia.org/wiki/Secret_Wars_(2015_comic_book) |
| SaucerSwap V2 pool `0.0.9283328` liquid; router `0.0.1414040`; Blocky402 live; ENSv2 Sepolia live, not mainnet | **VERIFIED** by the round-1 judge, 2026-12-02 | `judge_verdict.md` §1 |
| "No on-chain herd breaker exists" | **Dataset VERIFIED** (0 hits). Web: none found, so this is an **UNVERIFIED negative**. The paper's "no paper describes…" covers academic schemes only | grep outputs; 2609.19705 |
| TRUTHLY's exact mechanism | **UNVERIFIED** (showcase returned 403; only the tagline was read) | dataset |

### 6.10 Self red-team (the sharpest judge questions)

| Judge | Question | Answer |
|---|---|---|
| J1 | "Has this happened to *crypto AI agents*, or is it a paper problem?" | "The mechanism is measured on LLM agents (Oct 2026). Herds on fake or misread headlines are real on crypto rails: HBAR in April 2024 on Hedera itself, BTC on the SEC hack. The BoE asked for this halt in June. We never claim an AI herd caused a specific crash." |
| J2 | "A fake headline now halts everyone. Isn't Doomsday the attacker's DoS tool?" | "A halt needs the herd to actually move, which is what the attacker wanted, and the halt defeats it. It is bounded: 3 min default, 15 min max on DECOY, ≤3 per day. `withdrawToOwner` is always open. Halting a fake-news stampede is the *point*." |
| J2 | "Your council is an LLM. Fact-poisoning fools LLMs 100%." | "The council doesn't judge plausibility. It checks **provenance** (did the named source publish it?), **disjoint corroboration** and **on-chain state**, which per the paper are the only things that separate fake from real. Independent 2-of-3, no debate (debate kept 74% ASR). And it can only restrict, which is fuzz-tested as I4." |
| H | "Where's the *smart DeFi agent*?" | "The council decides market-wide halts from free-text news, the hardest judgment in the stack, and its votes gate every DeFi action on the pool. The 2×2 shows what breaks without it. The traders are real LLMs trading on SaucerSwap." |
| H | "Why not put the guard inside each agent?" | "The agents are what gets fooled, and none of the 7 published agent codebases enforce limits outside the LLM. A herd is visible only in aggregate. No single agent can see it, so the breaker must be shared." |
| S | "Who binds?" | "Day one: **one operator's own fleet**. Kohli shows N agents behave like about 2 (N_eff ≈ 2), so even a solo fund's agents herd with each other. Then: allocators requiring binding the way a mandate requires risk limits. We don't over-claim adoption." |
| S | "Magnet effect: agents rush before the halt." | "The trip condition *is* the rush, so racing triggers it. Real exits are throttled, not gated, following the SEC's 2023 choice of fees over gates. Halts are short." |
| S | "Five agents is a toy herd." | "Thresholds are shares (distinct-agent and notional), not counts. Tests cover N up to 30. The demo N is small by design." |
| E | "Isn't ENS bolted on?" | "The named source is what fools agents. ENS makes 'per chainwatch' checkable, and the decoy fails the provenance check *because* of ENS. The prune transaction is the subtree loop the brief asks for." |
| J1 | "How is this not Kusari, Flowguard or TRUTHLY?" | "Those protect one owner's agent from its own mistakes. Doomsday is **shared**, **triggered by cross-agent behaviour**, and **conditional on a verified trigger**. The halt bypasses every LLM, including ours." |
| J1 | "What did *you* build vs the AI?" | Per AI_USAGE.md. The user owns the state machine, the invariants and the predicate schema. |

**Kill-shot to rehearse.** "Your 'real' event is a replay." Answer: "Yes, labelled DRILL. Refusals, settlements, x402 payments, HCS and the LLM calls are real testnet transactions. Live mode runs for 48 h on the real pool."

### 6.11 Must-have vs cut list

**MUST (in build order):**
1. H0 spike (swap through a contract, `slot0` read, a decoded forced revert).
2. Clock (herd meter, Petrov backstop, council votes, defaults, hysteresis, caps) with tests I4–I7.
3. Vault with tests I1–I3 and I8.
4. Deploy, then the **first ALLOWED and first REFUSED by H14**.
5. Wire (x402 read and post; RSS relay).
6. Herd ×5 with HCS decisions.
7. Council ×3 (predicate schema; provenance, corroboration and mirror-node tools; HCS; vote).
8. Drills: decoy, HBAR-2024 misread, price-drop pool.
9. Dashboard.
10. README (problem table, the 2×2, trust boundary, IDs) and AI_USAGE.md.
11. Video.

**SHOULD:**
- ENS (go/no-go at H44);
- HCS-14 profiles;
- 48 h live mode on the real pool.

**COULD:** Tachi (only if ENS is a no-go); "bind your agent" page for other teams.

**CUT:**
- Uniswap;
- PQ (verdicts expire in minutes; PQ would only decorate);
- mainnet;
- more than 1 pool;
- council debate UI;
- tradable exit rights (C6);
- evolutionary trader breeding (Petri prior art);
- mobile.

**Never cut:**
- tx IDs;
- the honesty section;
- the refusal and settlement moment;
- invariant I4;
- the measured 2×2.

**Degradation path at H30:** if the herd meter or the Wire is behind, drop to the runner-up (Clock v2): price band plus council `ALERT`, which uses the same contracts minus `report()`.

### 6.12 Expected prize value (ship-discounted)

**Hedera Smartest DeFi, about $790.**
- Calculation: 0.85 ship × (14% × $4k + 13% × $2k + 11% × $1k).
- Placement odds rise from the round-1 judge's ~30% to ~38%, because the "smart agent" critique is answered by design.

**ENS, about $115.**
- Calculation: 0.6 ship × (4% × $2k + 4% × $1.5k + 3.5% × $1k + 3.5% × $500).

**Tachi** (only if ENS is a no-go), about $45: 0.2 × 0.4 × ~$580.

**Hedera Most Profitable,** about $20: bonus only.

**Finalist,** about $28 in cash: 11% × $250. Perks add $10k in AWS credits, $828 off ETHGlobal Plus and a hoodie.

**Total cash EV: about $950–1,000**, against the round-1 Clock's ~$735.

**Odds:**
- advance past async round 1: ~65%;
- top-10 finalist: ~10–12%, against the Clock's ~7%;
- Hedera Smartest DeFi top 3: ~35–40%.

### 6.13 Why it reaches the top 10

- **Originality: creatively solving an existing, named problem.** The judges can verify in 30 seconds that two October 2026 papers list this exact halt as unbuilt. Zero prior hits in 5,684 projects for a herd- or incursion-triggered breaker.
- **Technicality:**
  - a deterministic participation breaker with a provable monotonicity invariant (the AI can never loosen);
  - a free-text-claim → checkable-predicate verifier;
  - real HTS and DEX plumbing.
- **Practicality:**
  - usable today by any operator running two or more agents;
  - one vault deploy to bind;
  - a real SaucerSwap pool.
- **Usability:** the Doomsday Clock face, plus a herd meter anyone reads in 5 seconds.
- **WOW:** three AI vendors stampede on a one-cent lie, bounce off a contract on HashScan, and the liar's name goes dark.
- **Winner recipe** (`winning.md` §G), hit point for point:
  - a pain with a number;
  - one enforceable mechanism;
  - the LLM outside the trust boundary;
  - stranger-checkable proof;
  - a refusal and a settlement;
  - a one-line pitch;
  - nothing from the §H saturated list as the headline.
- **Timing:** it ships 12 days before a blockbuster about a cascading multiversal collision.

### 6.14 IP caution and drill ethics

**IP.** Marvel/Disney own *Avengers*, *Doctor Doom*, *Doombot*, *Battleworld*, *Secret Wars*, *Latveria*, *Thor Corps*, and the Marvel use of *Illuminati*, along with all logos, masks and stills.

- **Product:** use only generic words: *Doomsday* (generic; also note DC's character of that name), *incursion*, *council*, *decoy*, *law*, *clock*.
- **Do not use** Marvel names, logos, Doom's mask or film stills anywhere: UI, README title, repo name, video visuals, ENS names.
- **Video:** at most one spoken, neutral reference ("this month's big multiverse movie"). No implied endorsement. Mechanics and ideas are not protectable; branding is.

**Ethics.** Decoy headlines are fabricated news. Keep them inside the sandbox:
- never post them to public social media;
- every decoy item is tagged `drill: true` in Wire metadata and on HCS;
- decoys impersonate only **our own** ENS-named publisher (`chainwatch`), never a real outlet's brand;
- the HBAR-2024 replay uses the **real archived texts**, labelled.

### 6.15 Checks before kickoff (reading only; no project code, no project accounts)

1. **Re-confirm the SaucerSwap V2 pool `0.0.9283328`:**
   - its liquidity;
   - that its pool contract exposes `slot0()`;
   - the HTS association and allowance path for a contract (HIP-904, precompile `0x167`).
2. **Blocky402 `/supported`.** Then read the Hedera x402 merchant and client docs for the exact scheme with HTS USDC, and decide HBAR vs USDC pricing.
3. **ENS docs:** "Issuing Subnames", PermissionedResolver EAC roles, and whether Sepolia ENSv2 resolves `text`/`addr` through the Universal Resolver with viem. Decide the no-go criteria.
4. **RSS sources** with stable feeds (CoinDesk, Cointelegraph, The Block, Hedera status), and archive the HBAR-2024 primary texts.
5. **Keys** for three LLM vendors; a mirror-node polling plan (3–7 s lag; pre-record the drills).
6. **Read the papers' sections:**
   - §7–8 of 2610.26438 (defenses, market-level);
   - §11 of 2609.19705 (open problems).
   So we can quote the exact open-problem number on the slide.

---

## 7. RUNNER-UP SPEC: **Doomsday Clock v2, "Doom's Law"**

This is the round-1 Clock, fixed per the judge. It is also the champion's fallback.

**Pitch.** "The Doomsday Clock for AI agents. Hard price law and an AI council set it on Hedera, and every bound agent's wallet obeys. The council sees trouble before the price does, and it can only make the clock stricter."

**Movie hook.**
- *Doom's law* is the deterministic band: the God Emperor's rule that nobody overrides.
- The council is the *Illuminati*, but without the debate.
- The *Black Swan* beat is the council seeing a verified exploit before the price moves.

**Problem (dated primary sources):**
- BoE Breeden, 30 Jun 2026;
- 10 Oct 2025, $19B (CoinGlass);
- Bonzo, Hedera, 11 Jul 2026: a verifier accepted a zero-signature price;
- SEC 2012-107 market-wide breakers;
- 2609.19705: halts outside the model remove crash effects.

**Mechanism.** The round-1 Clock and Vault (`option1_crazy_doomsday.md` §6.4), changed as follows:
1. Council readings become **`ALERT` votes** (2-of-3) that can only raise the band, and must follow a verified, on-chain-checkable event.
2. A **required council-first beat**: an exploit item is verified by mirror-node state, so the clock goes RED before the band moves and the next risk-increasing swap is refused.
3. The **x402 Wire** is used by the council to buy its news (the brief allows our own service for this extra).
4. **ENS live-clock surface:**
   - `clock.<root>.eth` publishes ENSIP-26 endpoints;
   - the council's relayer agent holds an EAC role to update only a `doomsday:seconds` text record on Sepolia;
   - any agent on any chain discovers and reads the clock by name.

**Components (5) and hours:**

| Component | Hours |
|---|---|
| Spike | 3 |
| Clock | 7 |
| Vault | 7 |
| Deploy | 1.5 |
| Council ×3 | 6 |
| Traders ×2 | 3 |
| Wire, read side only | 2.5 |
| Dashboard | 6 |
| Drills (10/10 tape, Bonzo) | 3 |
| Docs | 4.5 |
| Video | 4 |
| Buffer | 4 |
| **Must subtotal** | **51.5** |
| ENS | 5 |
| **Total** | **56.5** |

**AI.**
- Without the council, the clock only reacts after price moves.
- With it, a verified exploit or headline restricts first.
- This is weaker than the champion's 2×2, because the council's information advantage shows only in the alert beat.

**Partners:**
- **Hedera Smartest DeFi:** all extras.
- **ENS:** weaker, because a clock record is a signal surface, not agent identity.
- **Tachi:** a port.

**Payments:** council x402 purchases plus swaps. Weaker than the champion.

**Demo WOW:** the round-1 script (§6.7 there) plus the council-first beat.

**EV:** about $800 cash.
- Hedera: about $700 at a ~32% placing.
- ENS: about $70.
- Finalist: ~7–8%.

**Why it is the runner-up:**
- It passes every gate with lower demo risk (no "will the LLMs be fooled on cue").
- Its problem is a forecast, while the champion's is a measured, named gap.
- Its AI is real but narrow.

---

## 8. Head-to-head with the round-1 Clock, and confidence

| Finalist criterion | Round-1 Clock (judge avg) | Champion (our estimate) | Why |
|---|:-:|:-:|---|
| Technicality | 7.0 | 7.5 | Same contracts plus a monotonicity invariant and a predicate verifier |
| Originality | 8.0 | 8.5 | 0 prior hits; implements a gap named in 2026 papers |
| Practicality | 5.5 | 6.5 | Useful to a single operator's fleet (N_eff ≈ 2); no network effect needed |
| Usability | 8.0 | 8.0 | Same clock face, plus a herd meter |
| WOW | 8.5 | 9.0 | One-cent lie → three-vendor stampede → bounce → name goes dark → settlement |
| **Average** | **7.4** | **~7.9** | |
| Real-problem score | 6.5 | ~8.5 | BoE plus 4 Oct 2026 / SaTML papers plus 4 real headline herds, including one on Hedera |
| Hedera "smart agent" fear | Main risk | Answered by design (2×2) | |
| Payments / ENS | Weak / none | Causal / load-bearing | |
| Hours | ~56 | 54 + 6 | Same envelope |
| P(ship full demo) | ~85% | ~78% | More moving parts (Wire, herd nondeterminism) |

**Confidence that the champion beats the round-1 Clock: about 70%.**

**Where it could lose:**
- **The LLM herd won't stampede on cue on demo day.** Mitigations: pre-recorded runs; the paper's fact-poisoning templates (100% ASR); reporting the rate honestly.
- **Scope creep.** Mitigation: the H30 fallback to Clock v2, and the H44 ENS no-go.

---

## 9. Sources

**Movie and comics**
- CBR (15 Sep 2025): https://www.cbr.com/marvel-reveals-doctor-doom-plan-in-avengers-doomsday-synopsis/
- ComicBookMovie (13 Sep 2025): https://comicbookmovie.com/avengers/avengers-doomsday/avengers-doomsday-synopsis-reveals-doctor-dooms-plan-to-unleash-a-cascading-crisis-across-the-multiverse-a223820
- TBS News, trailer (20 Jul 2026): https://www.tbsnews.net/splash/marvel-releases-trailer-avengers-doomsday-1493366
- Secret Wars (2015): https://en.wikipedia.org/wiki/Secret_Wars_(2015_comic_book) ; Marvel guide: https://www.marvel.com/articles/comics/secret-wars-official-marvel-guide
- New Avengers synopses: https://comicvine.gamespot.com/reviews/new-avengers-15/1900-2831/ ; https://tvtropes.org/pmwiki/pmwiki.php/ComicBook/Avengers2012

**Problem (primary and near-primary)**
- BoE, Breeden, "Agents of change" (30 Jun 2026): https://www.bankofengland.co.uk/speech/2026/june/sarah-breeden-panel-at-the-european-central-bank-forum-on-central-banking-2026 ; BIS copy: https://www.bis.org/speeches/20260730-agents-change.pdf
- Wang & Saxena, arXiv 2609.19705 (v3, 25 Oct 2026): https://arxiv.org/abs/2609.19705
- Wang & Saxena, arXiv 2610.26438 (19 Oct 2026): https://arxiv.org/abs/2610.26438
- Kohli, arXiv 2610.37705 (26 Oct 2026): https://arxiv.org/abs/2610.37705
- Rizvani, Apruzzese, Laskov, arXiv 2601.13082 (SaTML 2026): https://arxiv.org/abs/2601.13082
- HBAR/BlackRock (Apr 2024): https://cointelegraph.com/news/hederas-hbar-token-pumps-nearly-one-hundred-percent-misinterpreted-blackrock-announcement ; https://cointelegraph.com/news/blackrock-no-commercial-relationship-hedera-hbar-token-falls
- SEC X hack (DOJ figures): https://blockworks.co/news/fbi-arrests-alleged-hacker-behind-fake-sec-bitcoin-etf-x-post ; https://www.theblock.co/news/regulation/2025-02-10-hacker-pleads-guilty-to-sec-social-media-breach-used-for-fake-spot-bitcoin-etf-post-339801
- AP hack (23 Apr 2013): https://www.npr.org/sections/thetwo-way/2013/04/23/178620410/ap-twitter-account-hacked-tweet-about-obama-shakes-market ; https://www.theregister.co.uk/2013/04/23/hacked_ap_tweet_dow_decline/
- Emulex (SEC): https://www.sec.gov/litigation/litreleases/lr16671.htm ; https://www.sec.gov/litigation/litreleases/lr16857.htm
- 10 Oct 2025: https://www.pymnts.com/cryptocurrency/2025/tariffs-trigger-record-19-billion-in-crypto-liquidations/ ; https://www.axios.com/2025/10/14/trump-tariffs-china-crypto
- Nasdaq halt codes: https://nasdaqtrader.com/Trader.aspx?id=TradeHaltCodes
- SEC MMF reform (12 Jul 2023): https://www.sec.gov/newsroom/press-releases/2023-129
- Subrahmanyam (1994): https://ideas.repec.org/a/bla/jfinan/v49y1994i1p237-54.html
- Olejnik critique (X, Jul 2026): https://x.com/lukOlejnik/status/2072312743521079654

**Other candidates**
- Hyperliquid ADL: https://arxiv.org/pdf/2602.15182.pdf ; https://protos.com/outdated-algorithm-caused-650m-excess-losses-on-hyperliquid-report
- $47k agent loop (secondary only): https://techstartups.com/2025/11/14/ai-agents-horror-stories-how-a-47000-failure-exposed-the-hype-and-hidden-risks-of-multi-agent-systems/

**Build references (verified by the round-1 judge)**
- SaucerSwap contracts: https://docs.saucerswap.finance/developers/contracts
- Hedera x402 facilitators: https://docs.hedera.com/solutions/ai/x402/facilitators
- ENSv2: https://docs.ens.domains/ensv2/overview ; ENSIP-26: https://docs.ens.domains/ensip/26 ; ENSIP-31: https://docs.ens.domains/ensip/31
- Tachi: https://docs.tachibtc.com/evm

**Prior art (dataset slugs)**

| Slug | Event / result |
|---|---|
| truthly-3qs5f | Mumbai |
| portfolio-guardian-iv06x | Agentic Ethereum |
| weai-4ws59 | |
| thaamba-8vd1r | |
| kusari-vs98u | |
| flowguard-ruzp0 | |
| umbra-044g4 | |
| tripwire-7bqxn | |
| presign-ckd8t | |
| sentinel-fwf81 | |
| petri-mjy1y | ETHOnline 2026 finalist |
| aegis-arena-fzo57 | |
| fleet-naming-service-136s7 | |
| ens-bound-agent-auth-4ekut | |
