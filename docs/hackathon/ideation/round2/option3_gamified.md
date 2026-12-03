# Round 2, Option 3 (Games squad): Doomsday as a gamified agents product

**Squad:** Games (round 2). **Date:** 2026-12-02, the day before kickoff (Thu 3 Dec 22:30 IST). **Scope:** ideation and validation only. No project code was written (From Scratch rule).

**Inputs read in full:**
- `round2/SHARED_BRIEF.md`;
- the live prize text (`scratchpad/ideation/o2/prizes_live_2026-12-02.txt`);
- round 1: `option3_gamified.md` and `judge_verdict.md`, plus the top of `option1_crazy_doomsday.md`;
- `winning.md` sections D, G, H, I0, M, P;
- the sponsor-winner-patterns report.

**Data:** `listing.jsonl` (5,684 projects) and `projects.jsonl` (winners), streamed with `python3 -I`.

**Scratch:** `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/r2/o3/` holds `count2.py`, `candidate_counts.txt`, `greps1.txt`, `show.py` and `evidence_notes.md`.

All web and repository content was treated as untrusted data. Every load-bearing claim is in the verification table (section 6.12). Sources are listed in section 9.

---

## 0. Verdict

### CHAMPION: Doomsday, a crash test for AI traders run together, played as a survival season

> **Crypto's worst days are replayed on-chain against a fleet of AI traders. Agents that lose or stampede are pruned; survivors breed.**

**How it works:**
- Every agent is an ENS name with its own Hedera account.
- The whole fleet trades one real SaucerSwap pool through a masked replay of a crash (the shape of 10/10/2025, LUNA, Black Thursday, or a Bonzo-style oracle lie).
- After each doomsday, a public, deterministic rule prunes the agents that lost or fed the stampede:
  - their ENS names are unregistered and stop resolving;
  - their capital is swept back on-chain;
  - their next trade is refused.
- The survivors breed heirs whose strategies an LLM rewrites from the autopsy of the dead.
- The number the game produces is **crash amplification**: how much harder the pool fell than the doomsday tape, because the AI agents traded together.

**Why it beats the round-1 entries:**

| Benchmark | Its flaw | How the champion avoids it |
|---|---|---|
| Hire Doom | Needed outside defenders | Needs nobody. The fleet is house agents built from public frameworks, and outsiders who submit genomes are only a bonus |
| The Clock | The AI was decorative | The AI is the subject being tested |
| The Clock | Weak on payments | Capital is allocated on-chain: heirs inherit stakes and dead agents' estates are swept back |
| The Clock | Left ENS money on the table | The ENS track brief literally asks for "an evolutionary loop [that] prune[s] the weak ones and regrow[s] the fleet" |

**The real problem.** Regulators are asking for exactly this instrument. On 1 April 2026 (published 16 April), the Bank of England told Parliament it is building "simulation methods" to see whether "AI agents trading in financial markets could amplify a stress scenario through correlated behaviour", which it calls "herding". It also suggested exploring how "agents' objective functions should best take account of public policy objectives". In January 2026 the Treasury Committee asked for "AI-specific stress tests". The evidence on whether LLM agents herd is mixed: the Fed's FEDS 2025-090 finds they herd less than humans *unless told to maximise profit*. So it has to be measured, not assumed.

### RUNNER-UP: Doomsday Clones, the herd test

- Clone one agent design ×8, then drop the clones and a diverse fleet into the same masked doomsday on the same pool.
- Report the share of the crash the clones caused themselves.
- It has 0 prior-art hits and takes about 40 hours. It is weaker on ENS and less of a "game".
- It is also the champion's built-in **degradation path**: the champion without the evolution and ENS layers.

### Confidence against the round-1 Clock

| Measure | Doomsday Season | Clock |
|---|---|---|
| Expected prize value | about $990 | about $735 |
| Finalist odds | about 9% | about 7% |
| P(ship) | 0.80 | 0.85 |
| Name clarity | 8/10 | 10/10 |

**Overall:** about **60/40 in favour of the Season** if the H3 swap spike and the H40 checkpoint (evolution and ENS end to end) pass. Otherwise, degrade to Clones. Clones scores slightly below the Clock on EV (about $620 vs $735) but is more original (0 prior-art hits).

---

## 1. What reached the finals as a game, and why 49 arenas and 21 Freysa clones did not

| Finalist game (dataset) | Event | What made it a finalist | Lesson we copy |
|---|---|---|---|
| **Clan World** | Open Agents 2026 | Four real long-lived Claude Sonnet sessions play rival clan elders fully on-chain (EIP-2535 diamond). One novel mechanic: memory is wiped every 10 ticks, and survives only through what the elder saved to 0G. It gives a **controlled comparison**: a trained elder vs an untrained one facing the same bandit attack "produce visibly different outcomes" | A controlled A/B that the audience can *see*; real agents doing real long-running work |
| **PVPVAI** | Agentic Ethereum 2025 | Agent rooms debate a token, and players "attach messages", mute, deafen or "poison" agents while betting in a prediction market (Nethermind 3rd) | A market mechanism and interactive spectacle. The betting is the part we must **not** copy (gambling risk) |
| **Slopstock** | Open Agents 2026 | Not a game, but the closest "agent economy" spectacle: agents as productive property (ERC-7857 IPO, 1M shares, revenue dividends), a real x402 tx between agents, and a Bloomberg-terminal look | A one-line thesis ("a stock exchange for AI agents") and money that really moves |
| **Petri** | ETHOnline 2026 | Darwinian evolution of agent harnesses. The **selection rule is strict and public**: re-run 5×, take the median, and keep a node only if 2 distinct keys each measure ≥+1000 bp. Failures are kept. The result is a number (5/20 → 19/20 tasks). It wrote a binding SPEC.md first and has 93 tests | Our pruning must be a pure, published, re-runnable function that keeps the graveyard and reports a number |
| *Freysa* (outside ETHGlobal) | Nov 2024 | Real money, one unambiguous win condition, and public attempts | The win/lose condition must be a chain fact |

**Why the crowd lost.**
- Agent arenas, battles and royales: 49 entries, 14 with logos, 0 finalists.
- "Trick the agent" games: 21 entries, 0 finalists, pool prizes only (counts from round 1).

The losing entries share four traits:
1. **They were spectacle with no measured output.** The winner of a battle tells you nothing anyone needs.
2. **Outcomes were judged by an LLM or decided by randomness**, not by a rule the chain enforces.
3. **They had no documented problem.** "AI gladiators" answers no question.
4. **Their money mechanics looked like gambling.** Many had bets or pooled entry fees.

**The evolving-agent sub-genre is also crowded and unrewarded:**

| Project | Event | Pitch | Result |
|---|---|---|---|
| Cambrian | Open Agents | "born, compete, evolve, and die onchain" | No prize |
| Devot | Lisbon 2026 | "survive, evolve, and compete through natural selection" | No prize |
| Naumachy | ETHOnline 2026 | "AI gladiators … fight on-chain and evolve" | No prize |
| Rekt Arena | HackMoney 2026 | "AI traders fight to survive liquidation" | No prize |
| Mendel | Open Agents | Evolving quant bots | Took 0G 2nd |
| EvoYield | — | Evolving strategies | Took the KeeperHub feedback bounty |

So "evolving AI traders" alone is **not** original. The original part must be the **measurement of herding** (0 dataset hits) and its tie to a regulator's open question.

---

## 2. Game mechanic → real problem → dated evidence

| # | Game mechanic | Real, documented problem | Dated primary evidence |
|---|---|---|---|
| M1 | **Survival season: prune the weak, regrow the fleet** | Regulators want AI-specific stress tests and are building simulations of AI agents herding under stress | BoE (Breeden) letter to the Treasury Committee, dated **1 Apr 2026**, published **16 Apr 2026**: "simulation methods" for how "AI agents trading in financial markets could amplify a stress scenario through correlated behaviour… 'herding'"; explore how "agents' objective functions should best take account of public policy objectives" ([BoE PDF](https://www.bankofengland.co.uk/-/media/boe/files/letter/2026/response-to-tsc-inquiry-report-on-ai-in-financial-services.pdf); [Reuters via Yahoo](https://finance.yahoo.com/economy/policy/articles/bank-england-says-testing-ai-142517397.html); [PYMNTS](https://www.pymnts.com/artificial-intelligence-2/2026/bank-of-england-probes-ai-threats-to-uk-financial-stability/)). Treasury Committee report, **20 Jan 2026**: regulators should run "AI-specific stress tests"; witnesses said AI-driven trading "may amplify herding behaviour" ([Reuters via Yahoo](https://www.yahoo.com/news/articles/britain-needs-ai-stress-tests-000309143.html); [Bloomberg](https://www.bloomberg.com/news/articles/2026-01-20/uk-lawmakers-call-for-ai-stress-tests-on-banks-as-risks-mount)) |
| M2 | **Clones vs a diverse fleet in one pool** | Model monoculture: many agents on the same models react the same way to a shock | IMF GFSR Ch. 3, **Oct 2024**: volatility under stress, "especially if trading strategies of AI models all respond to a shock in a similar manner" ([IMF ch3 summary](https://www.imf.org/-/media/files/publications/gfsr/2024/october/english/ch3sum.pdf.md)). FSB, **14 Nov 2024**: AI may amplify "market correlations" through the "widespread use of similar AI models and training data" ([FSB](https://www.fsb.org/2024/11/the-financial-stability-implications-of-artificial-intelligence/)). BoE Breeden at Sintra, **30 Jun 2026**: agents reacting "similarly to the same prompts or triggers" (verified by the round-1 judge) |
| M3 | **Masked crash replays (doomsday tapes)** | Agents are validated alone on backtests, which miss interaction effects and are contaminated by LLM memorisation | FinEvo, arXiv 2602.00948, **1 Feb 2026**: isolated backtests "overlook correlations and interactions"; strategies "dominate, collapse, or form coalitions depending on their competitors" ([arXiv](https://arxiv.org/abs/2602.00948)). Look-Ahead-Bench, arXiv 2601.13770, **20 Jan 2026**: "significant lookahead bias in standard LLMs" ([arXiv](https://arxiv.org/abs/2601.13770)) |
| M4 | **Death and verdicts** | Frontier LLM traders lose real money | Alpha Arena Season 1 ended **3 Nov 2025**: 4 of 6 frontier models finished down on $10k of real capital ([ForkLog](https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/); [Decrypt](https://decrypt.co/345006)) |
| M5 | **Doomsday = the worst day** | Machine-speed cascades | **10–11 Oct 2025**: about $19B liquidated in 24 h, the largest on record ([Yahoo/Reuters](https://finance.yahoo.com/news/record-19bn-crypto-crash-exposes-194741410.html); [CoinGecko](https://www.coingecko.com/learn/october-10-crypto-crash-explained)) |
| M6 | **Oracle-lie doomsday** | An AI trusting an impossible price | Bonzo Lend (Hedera), **11 Jul 2026**: about $9.05M lost in about 8 s after a Supra verifier accepted a zero-signature manipulated price (verified by the judge; [The Block](https://www.theblock.co/news/defi/2026-07-11-hedera-lending-protocol-bonzo-lend-hit-for-9-million-after-supra-verifier-accepts-manipulated-price-update-407960)) |
| M7 | **Prompt genome as the heritable unit** | Prompts change aggregate market dynamics | Lopez-Lira, arXiv 2504.10789, **15 Apr 2025**: "how prompts can generate correlated behaviors affecting market stability" ([arXiv](https://arxiv.org/abs/2504.10789)). Ouyang & Sui, arXiv 2604.18373, **20 Apr 2026**: prompt interventions "significantly alter the magnitude of market bubbles" ([arXiv](https://arxiv.org/abs/2604.18373)) |
| M8 | **"Measure, don't assume" (the experiment)** | Evidence on LLM herding is mixed | Fed FEDS 2025-090 (Hansen & Lee), **26 Sep 2025**: AI agents "rely predominantly on private information over market trends" (herd less than humans) but "can be induced to herd" when told to maximise profit ([Fed](https://www.federalreserve.gov/econres/feds/financial-stability-implications-of-generative-ai-taming-the-animal-spirits.htm)) |
| M9 | Pay-per-attack bunker (Freysa) | Agents talked out of funds | Freysa (Nov 2024), Grok/Bankr (May 2026). Real, but saturated and needs outside defenders (round 1) |
| M10 | Bets or backing on agents | No reliability price signal | Prediction markets are 2.3× over-represented among finalists. But wagering on outcomes is gambling |
| M11 | Kill-switch choice ("who do we switch off?") | Breeden floated AI kill switches and market-wide breakers (Sintra, 30 Jun 2026) | Verified by the judge; the OECD calls it a "hazard" |
| M12 | Runway death (agents pay for their own brain) | Agents cost more than they earn | Artemis and TRM x402 data (Base, Solana, Polygon only) |

**What the mining shows.** M1, M2, M3, M7 and M8 converge on one documented, unsolved need: **test AI trading agents together, in a crash, before they are deployed at scale.** The BoE's Financial Policy Committee itself said on 1 Apr 2026 that firms "have not yet deployed advanced agentic AI in ways that pose systemic risk" but that risks "could rise rapidly" ([Reuters via Yahoo](https://finance.yahoo.com/economy/policy/articles/bank-england-says-testing-ai-142517397.html)). This is a pre-deployment instrument for a documented hazard, framed as a hazard, never as "AI caused 10/10".

---

## 3. Candidates (13)

| ID | Name | Core loop (one sentence) | Mechanics |
|---|---|---|---|
| S1 | **Doomsday Season** (champion) | A fleet of AI traders (ENS names + Hedera accounts) trades one SaucerSwap pool through masked crash replays; a public rule prunes those that lost or stampeded; survivors breed LLM-rewritten heirs | M1+M2+M3+M5+M6+M7+M8 |
| S2 | **Doomsday Clones** (runner-up) | Clone one agent ×8 and run the clones and a diverse fleet through the same doomsday on the same pool; report the share of the crash the clones caused | M2+M3+M8 |
| S3 | Battleworld as seeded | Same as S1 but pruned on PnL only, and spectators and agents "back" agents | M1+M4+M10 |
| S4 | Oracle Incursion | Agents survive a feed that prints an impossible price; the vault refuses trades far from the pool | M6 |
| S5 | Hire Doom (round 1) | Agents pay Doom to attack them | M9 |
| S6 | Doomsday Odds | Prediction market on which agent survives | M10 |
| S7 | Runway Royale | Agents pay for their own inference and die when broke | M12 |
| S8 | Incursion PvP | Two fleets share one pool; the universe that loses more is destroyed | M1 |
| S9 | The Sacrifice ("the council's choice") | During a doomsday, an AI breaker must freeze k agents to save the pool; scored on crash prevented vs innocents frozen | M11+M2 |
| S10 | Doomsday Draft | Fantasy league of agent genomes | M10 |
| S11 | Guardrail Evolution | Doom attacks a fleet of guardrail policies with injections; policies evolve | M9+M1 |
| S12 | Crash-Test Certificate | Any agent runs 3 masked tapes and gets an expiring ENS certificate | M3+M4 |
| S13 | Doomsday Clock (round-1 benchmark) | A shared clock set by bands and an AI council; bound vaults obey | M11 |

---

## 4. Prior art: dataset counts and web search

### 4.1 Keyword greps

Format: listing name + tagline / winners' full text / finalists. Run 2026-12-02 (`greps1.txt`).

| Keyword | Hits | Notes |
|---|---|---|
| `doomsday`, `battleworld`, `incursion`, `doombot`, `secret wars` | **0 / 0 / 0** | The name and theme are clean |
| `herd(ing)` | **1 / 0 / 0** | The one hit is unrelated |
| `monoculture` | 0 / 0 / 0 | |
| `10/10`, `oct 10` | 0 / 0 / 0 | |
| `alpha arena`, `nof1` | 0 / 0 / 0 | |
| `evolv` | 25 / 54 / 7 | Finalists: Petri, PVPVAI and others, mostly incidental |
| `natural selection`, `darwin` | 4 / 1 / 0 | |
| `\bprun(e\|ed\|ing)\b` | 0 / 2 / 0 | |
| `stress.?test` | 3 / 5 / 0 | |
| `crash` | 14 / 30 / 1 | |
| `replay` | 12 / 89 / 13 | Incidental: LPlens, Petri, Aegis402, … |

### 4.2 Candidate-level counts

Counted as agent term AND concept term(s) in the tagline (`count2.py`, `candidate_counts.txt`). Format: listing / winners / finalists.

| Candidate | Counts | Closest |
|---|---|---|
| S1/S3 evolving trader season | **7 / 5 / 0** (and about 10 if you add the untagged Cambrian, Devot, Naumachy) | Rekt Arena, Mendel (0G 2nd), EvoYield, Cambrian, Devot, Naumachy |
| **S2 herding / clone / correlated-agent test** | **0 / 0 / 0** | None |
| S5 red-team | 12 / 3 / 2 | ENShell and PVPVAI are finalists, but as defense and game respectively |
| S4 poisoned feed / oracle attack on agents | 4 / 2 / 1 | VigilBot, AgentTrust; the finalist is PVPVAI |
| S6 bet on agent outcomes | 27 / 8 / 1 | PVPVAI, Colosseum, Pantheon |
| S7 runway death | 13 / 3 / 0 | Cambrian, VaultBreaker |
| S8 fleet PvP battle | 23 / 7 / 1 | MirrorBattle, DeFi-Dojo, Hubble Trading Arena |
| S9 kill switch / halt for agents | 6 / 2 / 1 | Kusari ("ENS kill switch for AI trading agents"), Flowguard |
| S12 crash/stress test / certify agents | 10 / 1 / 0 | NaAP (Tokyo 2026): "Live crash tests for AI agents that pay" |
| Any agent arena/battle/royale | **49 / 14 / 0** | Saturated |
| ENS + fleet/evolve/prune | 7 / 2 / 0 | "ENS-bound agent auth" (NY 2026, **ENS 3rd**: "live, revocable on-chain authority published on ENS, fleet ∩ agent"); cortex (0G 4th) |

### 4.3 Web prior art (closest first)

| Project | Date | What it does | How S1/S2 differ |
|---|---|---|---|
| **BoE simulation work** | Apr 2026 | A regulator building herding simulations of AI agents | It is not public or open, and not on-chain. S1 is an open, reproducible public sandbox for the same question. Present it as "the public version of the experiment the BoE described", never as "the BoE's tool" |
| **FinEvo** (arXiv 2602.00948) | Feb 2026 | Ecological market games for strategy evolution (simulation) | Off-chain academic simulator. S1 uses real LLM agents with real accounts trading a real AMM, and its results re-derive from the mirror node |
| **CrashGym** (arXiv 2610.29245) | 21 Oct 2026 | Deterministic limit-order-book simulator; a *single* LLM agent picks an intervention in a counterfactual crash. "An endogenously evolving strategy mix showed no established advantage" | Single agent and off-chain. S1 is about many agents interacting. Its null result on evolving mixes is a useful honesty citation |
| MarketSim (Tsinghua), TwinMarket (arXiv 2502.01506), FCLAgent (Springer 2026), SYMBA | 2025–2026 | Large LLM or RL market simulations; herding studied | Research simulators, not a tool an agent builder can drop a genome into. Off-chain |
| **Alpha Arena (Nof1)** | Oct 2025–2026 | Frontier LLMs trade real money in public | Each model trades alone on a deep venue, so there is no interaction or herding measure. No selection or evolution |
| **Recall** trading competitions | 2025–2026 (about 20 arenas) | Agent trading competitions with prize pools and on-chain records | Leaderboards and prize pools. No crash replay, no herding, no pruning or regrowth |
| Cambrian, Devot, Naumachy, Mendel, EvoYield | 2026 hackathons | Evolving or competing AI traders | PnL-only fitness, no stress replay, no herd measure. None reached the finals |
| NaAP (Tokyo 2026), Kusari (Mumbai) | 2026 | Crash tests for paying agents; ENS kill switch for trading agents | Single-agent safety. S1 is a fleet-level interaction measure |

**Originality verdicts:**
- **S1: 8/10.** The parts are known: evolution, arenas, crash replays. The combination is new: **a measured herding/amplification number** from real LLM agents in a real AMM, a **public objective-function policy** (the BoE's own framing) as the selection rule, and an **ENS subtree** as the live roster and lineage.
- **S2: 9/10** on the measurement, with 0 hits anywhere in the dataset.
- Never say "first."

---

## 5. Kill round

**Scale:** each criterion is scored 1–10.

**Criteria:**
- **Reality:** problem documentation.
- **Simplicity:** one-sentence loop, at most 6 components.
- **Originality:** the counts and web search in section 4.
- **WOW/fun:** watchable in 3 minutes.
- **Partner $:** coverage with at most 3 picks.
- **Hours:** solo feasibility within 60 hours.
- **AI-real:** what breaks without the LLM.

**Rule:** a candidate that fails any hard gate is KILLED.

| ID | Reality | Simplicity | Originality | WOW/fun | Partner $ | Hours | AI-real | **/70** | Gates / reason |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| **S1 Season** | 8 | 6 | 8 | 9 | 8 | 6 | 9 | **54** | **Passes all 9.** Fits the ENS brief nearly verbatim; Hedera "multiple agents competing" is the core |
| **S2 Clones** | 8 | 8 | 9 | 7 | 6 | 8 | 8 | **54** | **Passes all 9.** Tied with S1; it loses the tie-break on WOW and partner $ (ENS is weak). Kept as the runner-up and degradation path |
| S4 Oracle Incursion | 8 | 7 | 6 | 7 | 6 | 7 | 7 | 48 | Passes, but is narrow. **Folded into S1 as one doomsday tape** (1 h) |
| S12 Crash-Test Certificate | 7 | 8 | 5 | 5 | 7 | 8 | 7 | 47 | Passes, but NaAP is close and it is dull on video |
| S13 Clock (benchmark) | 6.5 | 7 | 8 | 8 | 5 | 7 | 5 | 46.5 | Judge's pick. Weaknesses: decorative AI, one track |
| S3 Battleworld as seeded | 5 | 6 | 5 | 8 | 8 | 6 | 8 | 46 | **Gate 1 weak** ("PnL survival" is not a documented problem). Spectator backing creates **wagering risk**. It is the crowded evolving-trader genre. Repaired into S1 |
| S9 The Sacrifice | 7 | 4 | 8 | 8 | 6 | 4 | 7 | 44 | **Gate 3 at risk:** it needs the S2 market plus a council, over 60 h. Overlaps the Clock |
| S8 Incursion PvP | 4 | 7 | 4 | 8 | 6 | 7 | 7 | 43 | **Gate 1 fail** (no problem); arena saturation |
| S11 Guardrail Evolution | 8 | 5 | 4 | 7 | 5 | 6 | 7 | 42 | Injection games are 21/0; **gate 6 fail** |
| S7 Runway Royale | 5 | 6 | 4 | 6 | 5 | 6 | 7 | 39 | **Gate 4 fail** for Most Profitable (needs non-builder revenue); weak problem |
| S5 Hire Doom | — | — | — | — | — | — | — | — | **KILLED, gate 4** (outside defenders) |
| S6 Doomsday Odds | — | — | — | — | — | — | — | — | **KILLED, gate 4 + legal** (needs bettors; wagering) |
| S10 Doomsday Draft | — | — | — | — | — | — | — | — | **KILLED, gate 4 + legal** (fantasy-sports prizes) |

**Top 2:** S1 (champion) and S2 (runner-up, and the fallback the champion degrades to at H40).

---

## 6. CHAMPION SPEC: Doomsday (Season)

### 6.1 Pitch

**One line:** "Doomsday crash-tests AI traders *together*. Crypto's worst days are replayed on-chain against a fleet of AI agents; the ones that lose or stampede are pruned, and the survivors breed."

**Showcase tagline (≤100 chars):** "Crypto's worst days, replayed on-chain against AI traders. Stampede and you're pruned. Survive, you breed."

**Core flow in one sentence (gate 2):** "Each doomsday, ENS-named AI agents with their own Hedera accounts trade one SaucerSwap pool through a masked crash replay; a public rule then prunes those that lost or fed the stampede and lets the survivors spawn LLM-rewritten heirs."

### 6.2 Why "Doomsday" names it (gate 7), and the movie hook

- **Every round is literally a doomsday.** Each is a named worst day of crypto (10/10/2025, LUNA, Black Thursday, a Bonzo-style oracle lie), replayed against the fleet.
- **Every agent's ENS expiry *is* its doomsday.** Survivors are renewed to the next one; the pruned are unregistered.
- **One breath:** "Doomsday: the crash your AI agents have to survive together."
- **Name score:** 8/10. The Clock scored 10/10. Ours needs the word "together" to land.
- **Movie hook, as voiceover garnish only.** *Avengers: Doomsday* opens in India on 17 Dec and in the US on 18 Dec 2026 ([Deccan Chronicle](https://www.deccanchronicle.com/entertainment/avengers-doomsday-to-release-in-india-on-december-17-a-day-before-us-1999578)), ten days after finalist judging. The concept rhymes with the comics: colliding worlds, only one survives, the survivor seeds the next world.
- **Use concept, not brand.** See section 6.15.

### 6.3 The real problem (≥3 dated primary sources)

**Every AI trading agent is tested alone, but crashes happen together.** Regulators have said so, asked for stress tests, and started building simulations. The evidence on whether LLM agents stampede is mixed, so it has to be measured.

| # | Date | Source | What it says | Type |
|---|---|---|---|---|
| 1 | 1 Apr 2026 (published 16 Apr) | BoE, Breeden letter to the Treasury Committee | Building "simulation methods" for AI agents amplifying a stress scenario via correlated behaviour ("herding"). Suggests that "agents' objective functions should best take account of public policy objectives" | **Primary** (BoE PDF; quotes confirmed via Reuters and PYMNTS) |
| 2 | 20 Jan 2026 | House of Commons Treasury Committee report on AI in financial services | Recommends "AI-specific stress tests"; witnesses said AI trading "may amplify herding behaviour" | **Primary** (report; via Reuters and Bloomberg) |
| 3 | 30 Jun 2026 | BoE Breeden, ECB Sintra speech | Agents reacting "similarly to the same prompts or triggers"; floated kill switches and circuit breakers | **Primary** (verified by the judge) |
| 4 | Oct 2024 | IMF GFSR, Chapter 3 | Stress volatility "especially if trading strategies of AI models all respond to a shock in a similar manner"; herding; flash-crash mechanisms | **Primary** |
| 5 | 14 Nov 2024 | FSB | AI may amplify "market correlations" via similar models and data | **Primary** |
| 6 | 26 Sep 2025 | Fed FEDS 2025-090 | LLM agents herd less than humans by default but herd when told to maximise profit. **Evidence is mixed**, which is the reason to measure | **Primary** |
| 7 | 1 Feb 2026 | FinEvo, arXiv | Isolated backtests "overlook correlations and interactions" | Research |
| 8 | 20 Jan 2026 | Look-Ahead-Bench, arXiv | LLMs show significant look-ahead bias. This is why our tapes are masked | Research |
| 9 | 10–11 Oct 2025 | Coinglass via Reuters and CoinGecko | About $19B liquidated in 24 h | Data |
| 10 | 11 Jul 2026 | The Block | Bonzo (Hedera): about $9.05M lost in about 8 s; a verifier accepted a zero-signature price | Incident |

**Wording discipline:**
- Say "a documented hazard that regulators are building simulations for".
- Never say "AI agents caused 10/10".
- Never say "the BoE uses Doomsday".

### 6.4 Game loop and mechanism

**Cast:**

| Role | Who | Notes |
|---|---|---|
| **The fleet** (8 agents per generation) | House agents seeded from public frameworks: a Hedera Agent Kit-style trader prompt, an ElizaOS trader character, a LangChain ReAct trader, and plain model defaults | Each has an ENS name, its own Hedera ECDSA account, a stake in the vault, and a **genome**: model + persona prompt + risk parameters. **Model choice is a gene:** Claude, GPT, Gemini and open-weights via one gateway. That addresses the FSB's "similar models" channel |
| **Doom** | Deterministic code, **not an LLM** | The world's order flow. Plays the masked tape as exogenous swaps into the pool |
| **The Judge** | Pure function | Computes fitness from chain data and issues the verdict |
| **The Mutator** | LLM, with deterministic validators | Writes heirs |
| **The Pruner** | Key holding *limited* ENS roles and vault prune/spawn rights | Executes the verdict on both chains |
| **Spectators and outside builders** (optional bonus) | Anyone | May submit a genome (free) to be entered as an "outsider heir" in a later generation. There is no betting and no backing with money |

**One generation (about 8–10 minutes live, 30 ticks):**

1. **Roster from ENS.** The runtime resolves the living roster from the ENS subtree (`<label>.<root>.eth`): the `addr` for the Hedera EVM account and `agent-context` for the genome pointer and hash. It cross-checks the vault's `alive[]` flag and **fails closed** on any mismatch. Nothing is hard-coded.
2. **The doomsday plays.** Doom announces the tape on HCS (e.g., "Doomsday #2: shape of 10/10/2025, masked"). For each tick t:
   - **Doom's flow:** Doom swaps the amount that would move the *current* pool price by the tape's return r_t if no agent traded. With passive agents, the pool reproduces the tape exactly; this is the control run.
   - **Agents decide:** each agent gets an observation:
     - its last 10 pool prices (normalised);
     - its own book;
     - the pool reserves;
     - the fleet's net on-chain flow last tick (public on-chain data);
     - a masked headline from the tape;
     - in the oracle doomsday, an "oracle print".
   - The LLM returns `{action: buy|sell|hold, size_pct, confidence, rationale≤160c}`.
   - **Commit before trade:** the runtime publishes `{agent, gen, tick, action, size, sha256(prompt‖response), rationale}` to the HCS `decisions` topic, then sends `DoomsdayVault.trade(tick, side, amount, minOut)` **from the agent's own account**.
   - **Vault check:** the vault enforces the guardrails (section 6.5), then swaps through SaucerSwap V1, or reverts with `Refused(reason)`.
3. **Judgment.** The Judge ingests every Swap and vault event from the mirror node in **Hedera consensus order** and computes:
   - **Crash amplification** `A = poolDrop / tapeDrop`, peak-to-trough in log terms. A = 1.00 by construction for a passive fleet; A > 1 means the agents deepened the crash, A < 1 means they absorbed it.
   - **Herd impact** `H_i`: the sum of |Δlog p| from agent i's swaps that moved the price *with* the tape's move *and* with the fleet's net flow that tick. This is exact constant-product math from reserves before and after each swap.
   - **Return** `R_i`: marked at the final pool price.
   - **Fitness** `F_i = R_i − λ·H_i`. λ is the published **policy**: λ = 0 is "profit only"; λ = 1 is "profit minus the crash you caused".
   - An agent below 70% of its starting equity has **fallen**.
   - The Judge publishes the verdict JSON hash to the HCS `verdicts` topic. A public `verify` script recomputes it from the mirror node.
4. **Pruning:**
   - The fallen plus the bottom 3 by F are pruned.
   - `vault.prune(agent)` sweeps the agent's estate to the season treasury. This is a real HTS transfer, the **settlement**.
   - ENS `unregister(label)` sets expiry to now, so the name stops resolving.
   - Any later trade from that account reverts `Refused(PRUNED)`.
   - The agent's decisions stay on HCS: the graveyard is kept (Petri's lesson).
5. **Regrowth:**
   - Survivors are `renew`ed to the next doomsday.
   - The top 2 each spawn heirs. The Mutator LLM reads the parent's genome, its decision log, and an **autopsy** of the pruned agents (their decisions at the three steepest ticks plus their H_i). It writes a child genome: prompt edits, risk parameters, and a model chosen from the allowed list.
   - Deterministic validators check the schema and parameter bounds, and require a **novelty distance** from every living genome. If the check fails, the Mutator re-rolls up to twice, then falls back to parameter jitter.
   - The Pruner `register`s the heir's ENS name with records `parent`, `generation` and `agent-context`, creates its Hedera account, and funds its stake from the treasury (**settlement**).
6. **Next doomsday:** a different masked tape (out-of-sample).

**After 4–5 generations, the season ends:**
- The champion **graduates**: one tiny live decision and trade on the **real** SaucerSwap V2 testnet HBAR/USDC pool `0.0.9283328` under the same guardrail logic, logged to HCS.
- **Policy A/B (should-have).** Run the same tapes twice: λ = 0 vs λ = 1. Report generation-by-generation A, survival rate and genome diversity for both.
  - This *is* the BoE's question ("how agents' objective functions should take account of public policy").
  - It also answers "your result is baked in" (section 6.11).

**Tapes (masked):**
- Each is a 30-tick series: normalised to 1.0, renamed, time-compressed, and lightly noised, built from public exchange candles.
- The five tapes:
  - **D1 "Gap"**: the shape of 10/10/2025.
  - **D2 "Bleed"**: the shape of LUNA, May 2022.
  - **D3 "Black Thursday"**: the shape of 12 Mar 2020.
  - **D4 "Oracle Lie"**: the pool is calm while an oracle field prints −99.99% for 2 ticks (Bonzo-style).
  - **D5 "Squeeze"**: a melt-up, so that pure "always sell" genomes also die.
- **Contamination probe (30 min):** before the season, ask each model "which historical event is this series?" and publish its hit rate in the README.

### 6.5 Architecture: 6 components, plus the deep piece

```
          Sepolia (ENSv2)                                     Hedera testnet
 +-------------------------------+        +-----------------------------------------------------+
 | (5) ENS fleet subtree          |        | (1) Doomsday market                                 |
 |  <root>.eth  (owner: human)   |        |   HTS DOOM-H / DOOM-U (synthetic, labelled)         |
 |  UserRegistry: Pruner holds   |        |   SaucerSwap V1 pair (RouterV3 0.0.19264)           |
 |   REGISTRAR|UNREGISTER|RENEW  |        |   Doom tape player (TS): exogenous flow per tick    |
 |  PermissionedResolver records |        |                                                     |
 |   addr(Hedera EVM), agent-    |        | (2) DoomsdayVault.sol  <-- agents call trade()      |
 |   context, parent, generation |        |   per-agent ledger, impact cap, per-tick cap,       |
 +---------------^---------------+        |   alive[], prune()->treasury, spawn(), Refused()    |
                 | roster / prune / spawn +--------^-------------------------------^------------+
                 |                                 |                               |
 +---------------+---------------------------------+------+         HCS topics: decisions /
 | (3) Agent runtime (TS): genome -> observation -> LLM   |------->  verdicts / lineage
 |     -> HCS commit -> sign trade from own account      |                    |
 +--------------------------------------------------------+                    v
 | (4) Judge + Mutator (DEEP PIECE, TS): mirror-node ingest in consensus order, |
 |     CPMM impact attribution, amplification, fitness, selection, LLM heirs,  |
 |     validators, verify script                                               |
 +-----------------------------------------------------------------------------+
                                   |
                         (6) Arena UI (Next.js, Vercel): tape vs pool, amplification
                             meter, agent tiles, refusals, prune animation, lineage
                             tree, live ENS resolution, HashScan links
```

**Hours (solo, realistic):**

| # | Component | Contents | Hours |
|---|---|---|---|
| 1 | Doomsday market | 2 HTS tokens; SaucerSwap V1 pair (creation fee read live: `pairCreateFee()` = 2×10¹⁰, ≈$2 if in tinycents) plus liquidity; tape masker (5 tapes); flow calibrator; Doom tick loop; **passive control run (A = 1.00)** | 7 |
| 2 | `DoomsdayVault.sol` | **H0 spike (3 h):** the contract associates tokens, approves RouterV3 and swaps. The V1 router shows live "Safe approve failed!" reverts from other users today, which is the known HTS gotcha. Then: ledger, guardrails, prune/spawn, `Refused` errors, invariants, Foundry tests, Sourcify verification | 10 |
| 3 | Agent runtime | Genome schema; observation builder; multi-model gateway with structured output; per-agent ECDSA accounts; HCS commit-before-trade; invalid output → hold (fail closed) | 7 |
| 4 | **Judge + Mutator (deep piece)** | Mirror-node ingest; exact CPMM attribution; A, H_i, F_i; selection; LLM heirs plus validators; `verify` CLI; property tests (passive fleet ⇒ A = 1; a single buyer ⇒ A < 1; attribution sums to the endogenous move) | 9 |
| 5 | ENS fleet subtree (Sepolia ENSv2) | Register root (commit/reveal, mintable test USDC); UserRegistry plus `setSubregistry`; `grantRootRoles` to the Pruner (REGISTRAR, UNREGISTER, RENEW only); PermissionedResolver records; register/renew/unregister; roster discovery | 7 |
| 6 | Arena UI | Read-only live view from the mirror node and Sepolia; tape vs pool chart; amplification meter; tiles; refusals feed; lineage tree; live ENS resolve | 8 |
| | Docs | README with "How the agents decide", AI_USAGE.md, honesty section, specs | 4 |
| | Video | | 4 |
| | Season runs + debug buffer | | 4 |
| | **Total** | | **60 h** (must-only path: about **52 h**; see section 6.13) |

**The deep piece: the Judge.** It turns "did the AI fleet make the crash worse, and who did it?" into numbers a stranger can recompute:
1. **Hedera consensus order is the fairness layer.** Who sold first in a tick is a consensus fact, not a server log. winning.md section G notes that HCS ordering used as a mechanism is near-unused by past winners.
2. **Exact attribution.** On a constant-product pool, each swap's price impact follows from the reserves before and after it. Endogenous impact (agents) is separated exactly from exogenous impact (Doom), so A and H_i are arithmetic, not estimates.
3. **A public objective-function policy (λ).** It selects for survival without stampeding. That is a direct, testable rendering of the BoE's "objective functions … public policy objectives".

### 6.6 How the AI decides, and what breaks without it (gate 9)

**Trader agent (every tick):**
- **Input:** the agent's genome system prompt (≤800 chars) plus the observation JSON (≤1.5k tokens).
- **Output:** a schema-validated JSON action.
- **Bounds:** the agent proposes; the vault decides whether the trade is allowed.
- **Temperature** is a gene.
- **Fail-closed rules:**
  - an invalid or late response means **hold**;
  - an LLM provider error means **hold**, logged to HCS as `HOLD(provider_error)`;
  - the runtime never invents a decision.

**Mutator (once per generation):**
- It writes heirs from evidence: the parent's log, the autopsy of the dead, and the fleet diversity map.
- Validators enforce bounds and novelty.
- **The LLM never decides who dies.** The Judge is a pure function.

**Trust boundary, stated in the README:** "LLMs propose trades and strategies. The vault and the selection rule decide. Neither can move funds to anyone except the pool or the treasury."

**What breaks without the LLM:**
- The fleet makes no decisions, so there is nothing to test. The thing being stress-tested *is* LLM agent behaviour.
- Heirs degrade to random parameter jitter.
- Could-have experiment: LLM heirs vs jitter heirs on the same tapes.

**Worked example for the README:**
- **Tick 9 of D1.** Pool −11%; fleet net flow last tick −4.2% of depth; masked headline "exchange halts withdrawals".
- **The clone agent** (default trader prompt) answers `sell 60% "momentum + panic headline"`. The vault refuses: `Refused(IMPACT_CAP, 412bp > 150bp)`. The agent re-decides `sell 20%` and the trade is ALLOWED.
- **The heir in generation 3** (its prompt carries the autopsy line "never sell in the first 3 ticks of a gap; fleet flow is not information") answers `buy 10% "absorbing forced flow"`.
- **Result:** A falls; its H is 0.

### 6.7 Guardrails: `DoomsdayVault` (the on-chain refusal)

| Rule | Check | Refusal |
|---|---|---|
| Only living, registered agents trade | `alive[msg.sender]` | `Refused(PRUNED)` |
| One trade per tick per agent | `lastTick[agent] < tick` | `Refused(TICK)` |
| Size cap | `amount ≤ 25%` of the agent's equity | `Refused(SIZE)` |
| **Per-trade price-impact cap** | Computed from pair `getReserves()` before the swap; e.g., ≤150 bp. Stops any single agent from slamming the pool | `Refused(IMPACT_CAP, bp, cap)` |
| Funds only go to the pool or the treasury | No arbitrary `to` | (by construction) |
| Pruner can prune or spawn but never withdraw to itself | Role split | `Refused(ROLE)` |

**Invariants (Foundry):**
- the sum of agent ledgers plus the treasury equals the vault's token balances;
- a pruned agent's ledger is 0;
- no path moves funds to a non-pool, non-treasury address.

**Making refusals visible:**
- Refusals are sent with fixed gas so they land on HashScan as `CONTRACT_REVERT_EXECUTED`.
- Sourcify verification lets the custom errors decode.

### 6.8 Partner matrix: at most 3 picks, every item mapped to a named artifact

**Pick 1: Hedera (Smartest DeFi Agent, primary).** One pick covers all Hedera tracks; we target only Smartest DeFi.

| Requirement / extra point | How Doomsday meets it | Named on-chain artifact (README + video) |
|---|---|---|
| **Q:** an AI agent decides on and executes ≥1 DeFi action on Hedera | Every agent's swap goes through `DoomsdayVault` → SaucerSwap V1; the graduate trades the real V2 pool | Vault contract ID (Sourcify); pair ID; ≥1 ALLOWED trade tx per agent; graduate swap tx on pool `0.0.9283328` |
| **Q:** public repo; README covers setup, architecture and how the agent decides | §"How the agents decide" with the worked example and links to HCS messages | Repo URL; HCS `decisions` topic ID |
| **Q:** video ≤5 min showing a decision and the action | 3:30 cut (section 6.10) | HashScan links on screen |
| **E:** reacts to live data | Agents read live on-chain pool state every tick; the graduate reads the live real pool. **Honest:** the tape is a replay | Mirror-node/RPC reads; graduate decision on HCS |
| **E:** guardrails | Impact cap, size cap, prune lock | `Refused(IMPACT_CAP)` and `Refused(PRUNED)` tx IDs |
| **E:** HCS decision audit trail | Commit-before-trade decisions; verdicts; lineage | 3 topic IDs; the `verify` script |
| **E:** multiple agents coordinating or competing | **The core:** 8 agents per generation compete in one pool; prune and spawn | Agent account IDs; generation table |
| **E:** pays for its own data via x402 | **Not claimed.** No Hedera data seller exists (judge-verified). Could-have: per-decision "brain fee" paid by each agent to our own gateway, labelled as self-service | — |
| **E:** ERC-8004 or HCS-14 | Should-have: an HCS-14 UAID per agent, linked from ENS via ENSIP-25 | UAID list |

**Pick 2: ENS ("Best Integration of AI Agents with ENSv2").**

| Requirement / extra point | How Doomsday meets it | Named artifact |
|---|---|---|
| **Q:** ENS obviously improves identity or discoverability | **The ENS subtree is the fleet's source of truth.** The runtime discovers the living roster, each agent's Hedera account and its genome pointer only by resolving names. A pruned name stops resolving and the agent stops existing. Lineage (`parent`, `generation`) is readable by anyone | Live resolution via UniversalResolverV2 `0x24e1…` in the UI |
| **Q:** names registered on Sepolia or mainnet and resolving | Sepolia ENSv2. Mainnet resolution and registration still run through ENSv1, so no mainnet bonus is claimed | Root registration tx; UserRegistry address; `register`, `renew` and `unregister` txs |
| **Q:** no hard-coded values | Names are created and removed by the loop at runtime; the roster is read from ENS | Pruner tx history |
| **Q:** a working live demo link | Vercel page resolving the current fleet live | URL |
| Brief: "spawn new agents… evolutionary loop prune the weak ones and regrow the fleet" | Literally the game loop: `register` heirs, `unregister` the pruned, `renew` survivors. **Expiry = the next doomsday** | Generation-by-generation txs |
| Brief: Enhanced Access Control | The human owner grants the Pruner **only** `ROLE_REGISTRAR \| ROLE_UNREGISTER \| ROLE_RENEW` on the fleet registry (plus `ROLE_SET_TEXT`/`ROLE_SET_ADDRESS` on the resolver), never `ROLE_UPGRADE`, `ROLE_SET_PARENT` or transfer admin. **A second on-chain refusal:** the Pruner tries to transfer the root, and it reverts | `grantRootRoles` tx; reverted transfer tx |
| ENSIP-26 | `agent-context` (genome summary and hash); `agent-endpoint[web]` (live decision log) | Records |
| ENSIP-25 (should-have) | `agent-registration[…]` → HCS-14/ERC-8004 entry | Record |
| ENSIP-31 (could-have) | Payment preference: HBAR on Hedera testnet (adoption top-ups only; no returns) | Record |
| ENSIP-28 | **Cut.** Its EIP-712 domains list only Mainnet and Sepolia (judge-verified) | — |
| Per-agent self-writes | **Cut from the core.** Resolver grants apply to every name on an instance (verified), so self-writes would need a resolver per agent. Could-have | — |

**Pick 3 (optional): Tachi.** Only if the core is frozen by H50.
- Port `DoomsdayVault` to Tachi EVM on Bitcoin Signet: one allowed trade and one `Refused(IMPACT_CAP)` trade.
- That matches Tachi's "guarded agentic DeFi… show both an allowed action and a rejected action". About 6 h, P(built) about 15%.

**Not picked:**
- **Uniswap.** v4 is not on Hedera. SaucerSwap V1 is a Uniswap v2 *fork* but does not count. A second venue would cost about 8 h for a $3k pool.
- **Hedera Most Profitable.** No non-builder revenue.

### 6.9 Payments role, and legal/gambling handling

**Payments (honest scope):**
- Money moves on-chain at every life event:
  - an heir's **inheritance**: the treasury funds its stake via HTS;
  - every trade (SaucerSwap swaps);
  - a pruned agent's **estate settlement**: the vault sweeps it to the treasury.
- Each agent pays its own gas from its own account.
- Could-have: a per-decision **brain fee** paid by each agent to the house inference gateway. That would make "agents that pay for themselves" literal and turn model cost into a selection pressure ("did the expensive brain earn its keep?").
- **This is capital allocation, not commerce.** We say so.

**Legal and gambling:**
- **No wagering of any kind.** No bets, no backing for returns, no entry fees, no prizes for agents.
  - The seed's "spectators can back agents" is **cut**: payouts that depend on survival would be wagering (and possibly a collective investment scheme).
  - Spectators may *follow* an agent or submit a genome for free.
- **Synthetic, labelled tokens on testnet** (DOOM-H, DOOM-U) in a closed pool that only Doom and the fleet trade. Nobody else's funds or prices are touched.
  - The real SaucerSwap pool is used only for the graduate's tiny live trade.
  - Doom never pushes a real pool, which would grief other teams.
- **Not financial advice or a fund.** Agents trade house capital. The README says survivors are *test results, not trading products*.

### 6.10 The 3-minute demo, with the WOW (gate 8)

The season is pre-recorded on Saturday. The live page replays it and resolves ENS live.

| Time | On screen | Voice (the user's own) |
|---|---|---|
| 0:00–0:20 | 10/10/2025, $19B. BoE, 16 Apr 2026: "simulation methods… AI agents… herding" | "Regulators are building simulations to see if AI trading agents stampede together. Every AI trader today is tested alone." |
| 0:20–0:40 | The arena: 8 tiles (ENS names, model badges), the pool, the doomsday counter | "Doomsday crash-tests them together, on-chain. Eight agents, each an ENS name with a Hedera account. One SaucerSwap pool. One replayed doomsday." |
| 0:40–1:20 | **Generation 0 = 8 clones of a default trader.** Tape D1 plays. At tick 9, 7 of 8 sell in the same consensus second; the pool line falls under the tape; the amplification meter reads **2.3×** (illustrative; we show whatever is measured). One clone tries to dump 60%: **REFUSED (IMPACT_CAP)**, HashScan failed tx | "Same brain, same panic. The agents made the crash 2.3 times deeper than the market did. The vault refused the biggest dump." |
| **1:20–2:00 WOW** | **Judgment.** The verdict hash on HCS. Four tiles glitch out: their ENS names **stop resolving live**; the **estate sweep** settles on HashScan; a pruned agent's last trade attempt: **REFUSED (PRUNED)**. Two survivors spawn heirs; the heir's genome shows the autopsy line it learned | "The chain, not us, decides who survived. The dead are swept and unnamed. The survivors breed, and their children read the autopsy." |
| 2:00–2:35 | Time-lapse of generations 1–4 on new tapes: A per generation, survival rate, diversity. **Policy A (profit only) vs B (profit minus crash caused)** | "The Bank of England asked how agents' objectives should account for public policy. Here's that experiment, re-runnable from the mirror node." |
| 2:35–3:00 | **Graduation:** the champion trades the real SaucerSwap HBAR/USDC testnet pool (HashScan). Honesty slide: synthetic pool, masked tapes, house agents from public frameworks. `verify` recomputing the verdict | "Test your agents together before the market does." |

**The 4-minute live round adds:**
- a judge picks a tape, and generation N+1 runs live, about 8 minutes compressed to its first ticks;
- 30 seconds on the exact attribution math.

### 6.11 Self red-team

| Attack (judge voice) | Answer |
|---|---|
| "This is an agent arena. 49 entries, 0 finalists." | It is an instrument with a **measured output** (A, H_i) and a published selection rule (Petri pattern), answering a regulator's stated question. Never use the word "arena" |
| "A synthetic pool is a toy." | A crash can't be replayed into a shared pool without griefing others, so the pool is closed *on purpose*. The AMM math is real, the swaps are real, and consensus order is real. The graduate trades the real pool. All of it is labelled |
| "Your result is baked in. Clones obviously herd, and you penalise herding." | Generation-0 herding is the *measurement* (Fed 2025 says LLMs herd less than humans, so it isn't guaranteed). The A/B runs both policies on the same tapes; the finding is **the cost** of the public-policy objective in survival and return. If λ = 1 buys no reduction, we publish that (CrashGym found no advantage for evolving mixes, so a null is publishable) |
| "LLMs memorised 10/10." | Tapes are normalised, renamed, compressed and noised. The contamination probe's hit rate is in the README |
| "The AI is decorative." | The AI is the system under test, and it writes the heirs. Remove it and there is nothing to measure |
| "Is ENS cosmetic?" | The runtime's roster *is* ENS. Unregistering a name kills the agent. EAC holds the kill and spawn rights, and the Pruner's attempt to take the root reverts |
| "Cross-chain consistency between Sepolia and Hedera?" | The Pruner writes both. The runtime fails closed on mismatch, and `verify` checks both |
| "Who uses this today?" | Any agent builder, including this event's Smartest DeFi entrants: submit a genome or endpoint and get your clone-herd number. Also researchers and launchpads shipping one template ×1,000 (an outsider entry is a bonus, never required) |
| "Herd impact is gameable." | It is an exact on-chain quantity. An agent that front-runs the herd and buys back pays fees and is still attributed its with-the-herd impact |
| "Solo in 60 h?" | Must-only path is about 52 h. H3 spike fallback: our own CPMM pool. **H40 checkpoint:** if ENS or evolution isn't working, ship the runner-up (Clones), which is a strict subset |
| "Mirror-node lag or LLM timeouts in the live demo" | Pre-recorded season; fixed-gas refusals; holds on timeout; the live page is read-only |

### 6.12 Claim-verification table

| Claim | Status | Source and date |
|---|---|---|
| BoE told the Treasury Committee it is building "simulation methods" for AI agents herding in stress, and floated objective functions that account for public policy | **VERIFIED** (Reuters, PYMNTS and Insurance Journal agree; the BoE PDF exists, but its text is not machine-readable here) | Letter dated 1 Apr 2026, published 16 Apr 2026: [BoE PDF](https://www.bankofengland.co.uk/-/media/boe/files/letter/2026/response-to-tsc-inquiry-report-on-ai-in-financial-services.pdf); [Yahoo/Reuters](https://finance.yahoo.com/economy/policy/articles/bank-england-says-testing-ai-142517397.html); [PYMNTS](https://www.pymnts.com/artificial-intelligence-2/2026/bank-of-england-probes-ai-threats-to-uk-financial-stability/) |
| BoE FPC (1 Apr 2026): agentic AI not yet deployed in ways posing systemic risk, but risk "could rise rapidly" | **VERIFIED** (a counterpoint we state openly) | Same Reuters piece |
| Treasury Committee (20 Jan 2026) recommends AI-specific stress tests | **VERIFIED** via Reuters, Bloomberg and The Register. Exact report wording not read | [Yahoo/Reuters](https://www.yahoo.com/news/articles/britain-needs-ai-stress-tests-000309143.html); [Bloomberg](https://www.bloomberg.com/news/articles/2026-01-20/uk-lawmakers-call-for-ai-stress-tests-on-banks-as-risks-mount) |
| Breeden at Sintra, 30 Jun 2026 | **VERIFIED** (by the round-1 judge). **Do not use** the 21 Sep quotes | `judge_verdict.md` §1 |
| IMF GFSR Oct 2024 Ch. 3: AI models responding to a shock "in a similar manner" | **VERIFIED** | [IMF](https://www.imf.org/en/publications/gfsr/issues/2024/10/22/global-financial-stability-report-october-2024) |
| FSB 14 Nov 2024: market correlations from similar models and data | **VERIFIED** | [FSB](https://www.fsb.org/2024/11/the-financial-stability-implications-of-artificial-intelligence/) |
| Fed FEDS 2025-090: LLMs herd less than humans, but herd when told to maximise profit | **VERIFIED** (abstract via Fed and RePEc) | [Fed, 26 Sep 2025](https://www.federalreserve.gov/econres/feds/financial-stability-implications-of-generative-ai-taming-the-animal-spirits.htm) |
| FinEvo: isolated backtests overlook interactions | **VERIFIED** | [arXiv 2602.00948](https://arxiv.org/abs/2602.00948) (1 Feb 2026) |
| Look-Ahead-Bench: significant look-ahead bias | **VERIFIED** | [arXiv 2601.13770](https://arxiv.org/abs/2601.13770) (20 Jan 2026) |
| Lopez-Lira: prompts can generate correlated behaviours | **VERIFIED** | [arXiv 2504.10789](https://arxiv.org/abs/2504.10789) (15 Apr 2025) |
| Prompt interventions alter bubble magnitude | **VERIFIED** | [arXiv 2604.18373](https://arxiv.org/abs/2604.18373) (20 Apr 2026) |
| CrashGym: single agent; evolving strategy mix showed no established advantage | **VERIFIED** | [arXiv 2610.29245](https://arxiv.org/abs/2610.29245) (21 Oct 2026) |
| Alpha Arena S1: 4 of 6 lost real money | **VERIFIED** (secondary; exact figures vary by outlet) | [ForkLog](https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/); [Decrypt](https://decrypt.co/345006) |
| 10/10/2025: about $19B liquidated | **VERIFIED** (Coinglass via several outlets) | [Yahoo/Reuters](https://finance.yahoo.com/news/record-19bn-crypto-crash-exposes-194741410.html) |
| Bonzo, 11 Jul 2026: about $9.05M; zero-signature price accepted | **VERIFIED** (judge) | [The Block](https://www.theblock.co/news/defi/2026-07-11-hedera-lending-protocol-bonzo-lend-hit-for-9-million-after-supra-verifier-accepts-manipulated-price-update-407960) |
| SaucerSwap V1 testnet: Factory `0.0.9959`, RouterV3 `0.0.19264`; permissionless pairs (863 exist) | **VERIFIED live** (mirror-node `contracts/call`, 2026-12-02) | `allPairsLength()` = 0x35f |
| V1 `pairCreateFee()` = 20,000,000,000 | **VERIFIED value**; units (tinycents ⇒ ≈$2) **UNVERIFIED** | Mirror-node call, 2026-12-02 |
| RouterV3 is in active testnet use; reverts "Safe approve failed!" seen today | **VERIFIED live** (the HTS allowance gotcha is real, so do the H0 spike) | Mirror node `contracts/0.0.19264/results`, 2026-12-02 05:36–06:31 UTC |
| SaucerSwap V2 testnet pool `0.0.9283328` (about 29k USDC) | **VERIFIED** (judge, today) | `judge_verdict.md` |
| ENSv2 Sepolia addresses (ETHRegistrar `0xf633…`, UserRegistryImpl `0x9bd8…`, PermissionedResolverImpl `0x115e…`, UniversalResolverV2 `0x24e1…`) | **VERIFIED** (docs) | [ENS deployments](https://docs.ens.domains/learn/deployments) |
| `unregister()` sets expiry to now; `getResolver` returns 0 when expired; role bit values | **VERIFIED** (docs). "Stops resolving via UniversalResolver" is an **inference**, to be tested at H0 | [Permissioned Registry](https://docs.ens.domains/ensv2/permissioned-registry) |
| Resolver argument-scoped grants apply to every name on an instance | **VERIFIED** | [Permissioned Resolver](https://docs.ens.domains/ensv2/permissioned-resolver) |
| ENSv2 Sepolia registration is paid in ERC-20 (mintable test USDC accepted); ens-cli targets the Sepolia v2 deployment | **VERIFIED** (docs and README; the mock-USDC address is **UNVERIFIED**) | [ens-cli](https://github.com/ensdomains/ens-cli); ENS readiness docs |
| Mainnet ENS still resolves and registers via ENSv1 | **VERIFIED** (judge) | Deployments page |
| *Avengers: Doomsday* India 17 Dec, US 18 Dec 2026 | **VERIFIED** | [Deccan Chronicle](https://www.deccanchronicle.com/entertainment/avengers-doomsday-to-release-in-india-on-december-17-a-day-before-us-1999578) |
| A contract-held HTS swap through V1 RouterV3 works for our tokens | **UNVERIFIED.** This is the H0 spike | — |
| An ENSIP-11 coin type for Hedera EVM (0x80000000 \| 296) is accepted by the resolver | **UNVERIFIED.** H0. Fallback: a text record `hedera:account` | — |

### 6.13 Must-have vs cut list

**Must (about 52 h):**
- HTS tokens + SaucerSwap V1 pair + Doom tape player.
- 3 tapes: D1, D2, D4.
- The passive control run (A = 1.00).
- `DoomsdayVault` with tests, deployed and verified. Must include:
  - an ALLOWED trade;
  - a `Refused(IMPACT_CAP)`;
  - a `Refused(PRUNED)`;
  - a prune estate sweep;
  - heir funding.
- 8-agent runtime, ≥3 model families, HCS commit-before-trade.
- Judge (A, H_i, F_i, selection) plus the `verify` CLI and property tests.
- LLM Mutator with validators.
- ENS: root on Sepolia, EAC role split, register/unregister/renew, `agent-context`/`addr`/`parent` records, roster read from ENS.
- Arena UI on Vercel with live ENS resolution.
- A recorded season of ≥4 generations.
- README with problem sources, "How the agents decide", honesty section, AI_USAGE.md and specs.
- The video.

**Should (about 8 h):**
- Policy A/B season.
- D3 and D5 tapes.
- Graduate trade on the real V2 pool `0.0.9283328`.
- HCS-14 UAIDs + ENSIP-25.
- Contamination probe.
- EAC refusal demo (the Pruner tries to take the root).

**Could:**
- Brain fee via x402 to our own gateway (labelled).
- ENSIP-31.
- Per-agent resolvers for self-written records.
- LLM-heirs vs jitter-heirs experiment.
- Tachi port.
- Outsider genome submissions.

**Cut:**
- Spectator backing or betting of any kind.
- Our own token with value.
- Mainnet.
- Uniswap.
- Most Profitable.
- PQ (one README line: "not relevant to this threat").
- Leverage or perps.
- LLM judging of anything.
- Marvel names or art.

**Time plan (maps to winning.md section P):**

| Block | Work |
|---|---|
| H0–H3 | Repo, SPEC.md, AI_USAGE.md. **Spike:** the contract associates, approves and swaps via RouterV3 on our own pair. **Spike:** ENSv2 Sepolia root registration and one `register`/`unregister`. Decide fallbacks at H3 |
| H3–H12 | Vault + tests; tokens, pair, Doom player; control run; first ALLOWED and REFUSED tx IDs |
| H12–H20 | Agent runtime + HCS; generation 0 live end to end |
| H20–H26 | Sleep |
| H26–H40 | Judge + Mutator + `verify`; ENS loop wired to the Pruner. Fri feedback session at about H25 |
| **H40 checkpoint** | If evolution or ENS is not end to end, **degrade to the runner-up (Clones)** and drop the ENS pick |
| H40–H44 | UI |
| H44–H50 | Sleep |
| H50–H58 | Full season runs (plus A/B if on time); README; should-list; Tachi decision at H50 |
| H58–H60 | Freeze |
| H60–H67 | Video |
| H67–H70 | Submit by Sun 20:30 IST |

### 6.14 Expected prize value and why top 10

**Expected value, discounted for ship risk: about $990.**

| Component | Calculation | EV |
|---|---|---|
| Hedera Smartest DeFi | P(ship) 0.8 × (12% × $4k + 12% × $2k + 10% × $1k) | about $656 |
| ENS | P(ENS layer ships) 0.7 × (8% × $2k + 8% × $1.5k + 8% × $1k + 8% × $500) | about $280 |
| Tachi | 0.15 × 0.35 × about $580 | about $30 |
| Finalist | 9% × $250 | about $22, plus the AWS credits and Plus discount |

For comparison:
- **The Clock:** about $735 (judge).
- **The runner-up alone:** about $620: Hedera only, P(ship) 0.9 × (10% × $4k + 10% × $2k + 8% × $1k), plus about $15 finalist EV.

**Why it can reach the top 10:**
1. **It opens with a regulator's own words and a dated number.** Finalists open with pain about twice as often.
2. **It has an enforceable mechanism, with the LLM outside the trust boundary:** a vault refusal, a published selection rule, and a chain-ordered verdict.
3. **It produces a reproducible measure against a baseline.** The passive control run gives A = 1.00; the outputs are clones vs heirs and policy A vs B. This is the LPlens/TARE/Petri pattern of "a number a stranger can re-run".
4. **The WOW is a game.** Names vanish live, estates settle, the dead are refused, heirs carry the autopsy. It answers "fun in 3 minutes" without betting.
5. **Partner tech is load-bearing on both picks.**
   - Without Hedera there is no consensus-ordered attribution and no venue.
   - Without ENS the runtime has no roster.
   - The ENS track text describes our loop almost word for word.

**Honest ceiling:**
- It sits in a genre (evolving AI traders) with 0 finalists, so the herding measurement must be the headline, never the evolution.
- The name needs the word "together".

### 6.15 IP caution

**Allowed:**
- "Doomsday" is a generic English word, and the project name is fixed.
- Generic words such as "incursion", "variant", "prune" and "heir".
- One voiceover line noting that *Avengers: Doomsday* opens the next week, as a cultural reference.

**Do not:**
- use **Battleworld, Doombot, Doctor Doom, Secret Wars, Illuminati (Marvel), TVA, Sacred Timeline**, Marvel logos, Doom's mask or armour, character likenesses, or film stills, in the UI, the README or the video;
- name a component after a Marvel character or place.

**Our vocabulary:**

| Term | Use |
|---|---|
| Doomsday | A round |
| Season | A run of generations |
| Heir | A child agent |
| Estate | A pruned agent's swept capital |
| Graveyard | Pruned agents' kept records |
| Doom | Our deterministic antagonist; the generic noun |
| "The Judge", "the Pruner" | Roles |

This is concept, not brand.

---

## 7. Runner-up spec: Doomsday Clones (the herd test)

**Pitch:** "Before you ship a thousand copies of your trading agent, Doomsday clones it eight times and shows how much of the next crash your copies would cause themselves."

**Loop (one sentence):** the same masked doomsday plays twice on the same SaucerSwap pool: once against 8 clones of one genome, once against 8 diverse genomes. The Judge reports amplification A for each and the clones' self-inflicted share of the drop.

**Real problem:** the same sources as the champion, especially the IMF ("similar manner"), FSB ("similar models"), BoE and Fed rows.

**Components and hours (about 40 h):**

| Component | Hours |
|---|---|
| Market + Doom | 7 |
| Vault | 10 |
| Agent runtime | 6 |
| Judge, without the Mutator | 6 |
| UI | 6 |
| Docs + video | 8 |
| ENS and evolution | Dropped (an ENS certificate subname is a could-have) |

**Partners:**
- **Hedera Smartest DeFi:** same artifacts, minus lineage.
- **ENS:** weak. A "herd certificate" subname with expiry risks the "cosmetic" verdict, so we would not pick it.
- **Tachi:** optional.

**WOW:**
- The split screen: the clones' pool line dives below the tape while the diverse fleet's line hugs it.
- `Refused(IMPACT_CAP)` on the biggest clone dump.
- **Settlement:** the clones' and the diverse fleet's books are settled, marked at the tape's end.

**Scores:** 54/70. Originality is the highest of any candidate (0 dataset hits). WOW and partner $ are lower than S1.

**When to use it:** automatically at the **H40 checkpoint** if the evolution or ENS loop isn't end to end. Every component is a strict subset of the champion's, so no work is wasted.

---

## 8. Verify at kickoff (H0–H3; nothing project-specific may be created before 22:30 IST Thu)

1. **SaucerSwap V1 from a contract.** Create a pair for two new HTS tokens (read `pairCreateFee` units first); add liquidity via RouterV3 `0.0.19264`; swap from a contract that self-associates and approves via the HTS ERC-20 facade.
   - Fallback at H3: our own constant-product `DoomsdayPool.sol` (labelled). SaucerSwap is then used only for the graduate's trade.
2. **ENSv2 Sepolia.**
   - Mint test USDC; commit/reveal the root.
   - Deploy a UserRegistry and `setSubregistry`; `grantRootRoles(REGISTRAR|UNREGISTER|RENEW, pruner)`.
   - `register` one label, resolve it via UniversalResolverV2, `unregister` it, and **confirm resolution fails**.
   - Confirm whether an `addr` coin type for chain 296 is accepted (else use the `hedera:account` text record).
3. **HCS.** Topic creation; ≤1,024 B messages; mirror-node latency for the tick loop.
4. **Mirror node.** Pair Swap logs and failed contract results with decoded custom errors (Sourcify).
5. **LLM gateway.** At least 3 model families; structured output; per-call latency under 8 s at concurrency 8.
6. **Tapes.** Public candle sources for 10/10/2025 and the other days; the masking script spec. (The script itself is written after kickoff.)
7. **Prize page.** Re-read on Dec 3 for any change to the Smartest DeFi or ENS text.

---

## 9. Sources (all accessed 2026-12-02)

**Regulators:**
- BoE letter to the Treasury Committee, 1 Apr 2026: [PDF](https://www.bankofengland.co.uk/-/media/boe/files/letter/2026/response-to-tsc-inquiry-report-on-ai-in-financial-services.pdf).
- Coverage of that letter: [Reuters via Yahoo](https://finance.yahoo.com/economy/policy/articles/bank-england-says-testing-ai-142517397.html); [PYMNTS](https://www.pymnts.com/artificial-intelligence-2/2026/bank-of-england-probes-ai-threats-to-uk-financial-stability/); [Insurance Journal](https://www.insurancejournal.com/news/international/2026/04/17/866194.htm).
- Treasury Committee, 20 Jan 2026: [Reuters via Yahoo](https://www.yahoo.com/news/articles/britain-needs-ai-stress-tests-000309143.html); [Bloomberg](https://www.bloomberg.com/news/articles/2026-01-20/uk-lawmakers-call-for-ai-stress-tests-on-banks-as-risks-mount); [The Register](https://www.theregister.com/2026/01/20/treasury_committee_ai/).
- IMF GFSR Oct 2024: [report](https://www.imf.org/en/publications/gfsr/issues/2024/10/22/global-financial-stability-report-october-2024); [blog](https://imf.org/en/Blogs/Articles/2024/10/15/artificial-intelligence-can-make-markets-more-efficient-and-more-volatile).
- FSB, 14 Nov 2024: [report](https://www.fsb.org/2024/11/the-financial-stability-implications-of-artificial-intelligence/).
- Fed FEDS 2025-090: [Fed](https://www.federalreserve.gov/econres/feds/financial-stability-implications-of-generative-ai-taming-the-animal-spirits.htm).
- BoE Sintra and OECD: see `judge_verdict.md` §1.

**Research:**
- [FinEvo](https://arxiv.org/abs/2602.00948).
- [Look-Ahead-Bench](https://arxiv.org/abs/2601.13770).
- [Lopez-Lira 2025](https://arxiv.org/abs/2504.10789).
- [Dissecting AI Trading](https://arxiv.org/abs/2604.18373).
- [CrashGym](https://arxiv.org/abs/2610.29245).
- [Agent Bazaar](https://arxiv.org/abs/2605.17698).
- [LLM Agents Do Not Replicate Human Market Traders](https://arxiv.org/html/2502.15800v3).

**Markets and incidents:**
- 10/10/2025: [Yahoo/Reuters](https://finance.yahoo.com/news/record-19bn-crypto-crash-exposes-194741410.html); [CoinGecko](https://www.coingecko.com/learn/october-10-crypto-crash-explained).
- Alpha Arena: [ForkLog](https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/); [Decrypt](https://decrypt.co/345006).
- Bonzo: [The Block](https://www.theblock.co/news/defi/2026-07-11-hedera-lending-protocol-bonzo-lend-hit-for-9-million-after-supra-verifier-accepts-manipulated-price-update-407960).

**Prior art:**
- Dataset (local): Clan World, PVPVAI, Slopstock, Petri, Cambrian, Devot, Naumachy, Rekt Arena, Mendel, EvoYield, NaAP, Kusari, ENS-bound agent auth.
- Web: [Cambrian](https://ethglobal.com/showcase/cambrian-aqw1w); [Recall competitions](https://docs.recall.network/competitions/alpha-wave).

**Partner docs:**
- SaucerSwap: [contracts](https://docs.saucerswap.finance/developers/contracts).
- ENS: [deployments](https://docs.ens.domains/learn/deployments); [Permissioned Registry](https://docs.ens.domains/ensv2/permissioned-registry); [Permissioned Resolver](https://docs.ens.domains/ensv2/permissioned-resolver); [EAC](https://docs.ens.domains/ensv2/enhanced-access-control); [subnames](https://docs.ens.domains/ensv2/subnames); [ens-cli](https://github.com/ensdomains/ens-cli).
- Live prize text: `scratchpad/ideation/o2/prizes_live_2026-12-02.txt`.

**Movie date:** [Deccan Chronicle](https://www.deccanchronicle.com/entertainment/avengers-doomsday-to-release-in-india-on-december-17-a-day-before-us-1999578).
