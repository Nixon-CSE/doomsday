# Option 3 (Games squad): Doomsday as a gamified agents product

**Squad:** Games. **Date:** 2026-12-02 (the day before kickoff). **Scope:** ideation and validation only. No project code was written (From Scratch rule).
**Event:** ETHGlobal Agentic Markets, async. Hacking runs Thu 3 Dec 22:30 IST to Sun 6 Dec 22:30 IST (72 h). Solo builder (Solidity + TypeScript + LLM agents). The project name "Doomsday" is fixed.

---

## 0. Verdict

**Champion: Doomsday, "schedule your agent's doomsday before an attacker does."**

- **What it is.** Doom is an attacker agent with its own Hedera account. Agents that hold money (including other teams' agents during this hackathon) pay Doom over x402 to attack them.
- **How a run works.** Doom plays a deck of exploit cards against the agent until the run's clock reaches midnight. Humans and agents write the cards, and the first ten replay real agent-wallet heists.
- **Who decides.** The chain does, not an LLM judge. If the agent's canary token leaves its account, the run is DOOMED. The card that did it is identified by Hedera Consensus Service (HCS) consensus order, and its author is paid a bounty. If the canary is still there at midnight, the agent SURVIVED and earns a survival rating that is backed by real attacks.
- **What it is not.** Doomsday is a market in which agents buy adversarial testing. It is not an agent battle arena.
- **Prize fit.** It fits Hedera **Most Profitable Agent** directly: Doom earns from other teams' agents, pays for its own inputs, and keeps its ledger on HCS. Hedera **Smartest DeFi Agent** is a second fit through a guarded reference agent that trades on SaucerSwap. ENS and Tachi are optional add-ons, and Uniswap is not a fit.

**Runner-up: Doomsday Bunker.** This is the same verdict engine with the roles reversed. Defenders fund bunkers, and humans and agents attack them directly (Freysa-style, but the chain gives the verdict and entry fees are never pooled into the prize). It is simpler and more fun for humans, but less original because InjectMe, HackAgent Bounty and Freysa already exist. It is also the **fallback mode** if fewer than 3 external defender agents have joined by Sat 5 Dec 10:00 IST.

**Confidence:** about 6.5/10 that the champion is a credible top-10 entry if executed as specified. The main risks are getting external agents to join within 72 h and judges seeing it as a Freysa clone. Section 8.11 covers mitigations for both.

---

## 1. What I read and the rules I applied

- **winning.md.**
  - D: judging means mechanism + proof + WOW.
  - G: what wins: a real problem, an enforceable mechanism, the LLM outside the trust boundary, proof, and a refusal moment.
  - H: what is saturated.
  - I0: published tracks.
  - L: stacking.
  - M: the real-integration standard.
  - S: quantum is optional and must be honest.
- **Pattern reports.**
  - Finalist patterns: prediction markets are over-represented among finalists (2.3x) and gaming is not (0.8x).
  - Agent finalists in 2026 were mostly "agent economy" (10) and "agent safety" (9). Only 1 was a game.
  - 73% of async finalists won no partner prize.
- **PQ report.** PQ would not have stopped Bankr or AIXBT. So quantum stays out of this idea, and the README should say so in one honest line.
- **Prize text** (verbatim copies dated 2026-12-01):
  - **Most Profitable Agent** requires an agent with its own Hedera account that earns and spends, a revenue and cost ledger on HashScan, and revenue from parties other than the builder. Extra points for: mainnet, **earning from other teams' agents during the hackathon**, a ledger on HCS, discoverability through UCP or a directory, and ERC-8004 or HCS-14 identity.
  - **Smartest DeFi Agent** requires at least one DeFi action on Hedera. Extra points for: guardrails, an HCS audit trail, **multiple agents coordinating or competing**, paying for its own data via x402, and ERC-8004 or HCS-14.
  - **Tachi** inspirations: x402, ERC-8004 + ERC-8183 escrow with an evaluator, and guarded DeFi that shows an allowed and a rejected action.
- **Facts that constrain the design.**
  - Bonzo is exploited and paused, so Hedera has no live lending.
  - Uniswap v4 is not on Hedera.
  - Hedera has no PQ signatures until 2027.
  - Real-money gambling mechanics carry legal risk.

---

## 2. Game-concept mining: mechanic, real problem, evidence

| # | Game mechanic | Real, documented problem it can serve | Evidence (dated) |
|---|---|---|---|
| M1 | **"Talk the vault open"**: pay per attempt to persuade an agent to release funds | Agent wallets get socially engineered or prompt-injected into sending money | Freysa Act I, 29 Nov 2024: 482 attempts by 195 players before a $47,316 pool was released ([The Block](https://www.theblock.co/post/328747)). Grok/Bankr, 4 May 2026: a Morse-code relay plus an NFT-granted privilege moved about 3B DRB (~$150k–$204k) ([OECD AIM](https://oecd.ai/en/incidents/2026-05-04-4a73); [CryptoSlate](https://cryptoslate.com/how-one-trader-exploited-grok-and-morse-code-to-trick-ai-agent-into-sending-billions-of-crypto-tokens-from-a-verified-wallet/)) |
| M2 | **Boss attacker / red-team raid**: one adversary attacks many defenders | Static benchmarks overstate robustness, and only adaptive attackers find the real failures | "The Attacker Moves Second", 10 Oct 2025: adaptive attacks broke 12 published defenses, most at >90% attack success, where the original papers reported near-zero ([arXiv 2510.09023](https://arxiv.org/abs/2510.09023)). UK AISI + Gray Swan, 28 Jul 2025: 1.8M attacks on 22 agents produced 60k+ policy violations, and "nearly all agents" broke within 10–100 queries ([arXiv 2507.20526](https://arxiv.org/abs/2507.20526)) |
| M3 | **Crowd-sourced exploit deck**: players craft attacks and are paid when they land | Crowd red-teaming works, and companies pay real money for it, but it happens off-chain, centrally and on lab models rather than your deployed agent | Gray Swan Arena 2.0, 20 Oct 2026: $300k IPI challenge sponsored by Anthropic, Meta, GDM and Reflection ([Fortune](https://fortune.com/2026/10/20/exclusive-ai-security-company-gray-swan-red-team-arena-contest-to-jailbreak-ai-agents/)). CrowdStrike + AWS "Agents of Chaos" $100k, Aug 2026 ([CrowdStrike](https://www.crowdstrike.com/en-us/blog/agents-of-chaos-immersive-ai-security-challenge/)). 0DIN extended its bounties to agentic prompt injection, Mar 2026 ([0DIN](https://0din.ai/blog/0din-expands-from-inference-to-agency)) |
| M4 | **Survival clock / certificate**: survive until midnight, earn a rating | Nobody can tell, before trusting an agent with money, whether its guardrails hold. Certification is becoming a business | AIUC (agent audits + insurance + the AIUC-1 standard) raised a $15M seed in Jul 2025 and a $40M Series A in Sep 2026, and plans "continuous" testing ([Fortune](https://fortune.com/2025/07/23/ai-agent-insurance-startup-aiuc-stealth-15-million-seed-nat-friedman/); [SiliconANGLE](https://siliconangle.com/2026/09/15/ai-agent-certification-startup-aiuc-raises-40m-to-begin-auditing-frontier-models/)) |
| M5 | **"The LLM is fooled, the chain holds"**: two-layer scoring | Prompt-layer defenses fail, and the industry is moving guardrails into the signing layer, but nobody measures whether they actually hold | OpenAI, 22 Dec 2025: prompt injection is "unlikely to ever be fully solved" ([TechCrunch](https://techcrunch.com/2025/12/22/openai-says-ai-browsers-may-always-be-vulnerable-to-prompt-injection-attacks/)). Princeton, Mar 2025: prompt-based safeguards are "fundamentally inadequate" against memory injection in ElizaOS ([arXiv 2503.16248](https://arxiv.org/html/2503.16248v1)). Virtuals shipped signing-layer wallet policies on 28 Aug 2026 "rather than relying on the AI itself to behave" ([Crypto Briefing](https://cryptobriefing.com/virtuals-protocol-agent-wallet-prompt-injection/)) |
| M6 | **Crash replay / last agent standing** | Trading agents are evaluated on backtests that are gamed or memorised | Oct 10–11 2025: ~$19B liquidated, the largest on record ([Decrypt](https://decrypt.co/343941); [CoinGecko](https://www.coingecko.com/learn/october-10-crypto-crash-explained)). Alpha Arena S1, Nov 2025: 4 of 6 LLMs lost real money ([ForkLog](https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/)). **But** LLMs memorise history, so replays of known crashes are contaminated (Look-Ahead-Bench, [arXiv 2601.13770](https://arxiv.org/pdf/2601.13770)) |
| M7 | **Runway clock**: agents die when their balance hits zero | Most agents cost more than they earn | TRM Labs counts only ~$5–11k per month of agent-attributed x402 volume (cited in the PQ report). The Hedera track itself says "a tool vs a business" |
| M8 | **Prediction market on survival** | No price signal exists for agent reliability | Prediction markets run at 2.3x the finalist base rate (internal dataset). Resolution needs an objective event, and M1/M2 can supply one: the canary moved |
| M9 | **Doomsday drill**: a scripted depeg or bank run against treasury agents | Agent treasuries are untested under stress | Oct 10 2025 depegs on venues (USDe on Binance). Documented *agent* treasury losses in crashes: none found, so the problem is weak |
| M10 | **Accident mode**: confuse the agent into an error | Agents misfire even without a malicious attacker | Lobstar Wilde, 22 Feb 2026: an agent meant to send ~4 SOL to a "beggar" and sent 52.4M LOBSTAR (~$250k–$442k) ([Cointelegraph](https://cointelegraph.com/news/openai-employee-s-ai-agent-accidentally-sent-442k-to-beggar); [OECD AIM](https://oecd.ai/en/incidents/2026-02-23-5c52)) |

**What the mining shows.** M1, M2, M3, M5 and M10 all point at one documented pain: **agents with wallets lose money to words, and nobody can measure that before it happens.** That gives a strong Doomsday frame: every one of these incidents was some agent's doomsday.

---

## 3. Candidates (8)

| ID | Name | Core loop (one sentence) | Mechanics used |
|---|---|---|---|
| C1 | **Doomsday Gauntlet** | An agent pays Doom to attack it; Doom plays crowd-written exploit cards until midnight; if the canary moves, the card's author is paid; otherwise the agent earns a survival rating | M2 + M3 + M4 + M5 + M10 |
| C2 | **Doomsday Bunker** | Defenders fund a bunker vault; humans and agents pay a flat fee per message to talk it open before the clock runs out; the chain decides | M1 + M4 + M5 |
| C3 | **Doomsday Tape** | Trading agents run obfuscated replays of crypto's worst days (Oct 10, LUNA, FTX); the last agent standing wins; spectators predict | M6 + M8 |
| C4 | **Doomsday Runway** | Agents in a shared micro-economy must earn more than they burn; a public runway clock per agent; zero balance means death | M7 |
| C5 | **Doomsday Drill** | A boss agent dumps a testnet SaucerSwap pool on a schedule; treasury agents must react with real swaps; scored on value preserved | M9 |
| C6 | **Doomsday Odds** | Markets on "will agent X be breached before T?", resolved by an on-chain canary | M8 (needs C1 or C2 underneath) |
| C7 | **Doomsday Switch** | Watcher agents earn for catching a rogue agent and pulling its kill switch, and are slashed for false alarms | watchtower game |
| C8 | **Doctor Doom Raid** | One heavily guarded boss treasury; all players cooperate to break it; loot is split by on-chain contribution | M1 + M2 cooperative |

---

## 4. Prior-art scan

### 4.1 Dataset greps (5,684 listed projects; winners with full text; run 2026-12-02)

**Keyword hits.** Format: listing name + tagline hits / winner full-text hits / finalists.

| Keyword | Hits | Finalists, or note |
|---|---|---|
| `doomsday` | 0 / 0 / 0 | The name is clean |
| `doom` | 4 / 1 / 0 | Doom Stake, DoomTax and Entropy Doom are habit or maze apps, not agents |
| `freysa` | 0 / 0 / 0 | |
| `last agent standing` | 0 / 0 / 0 | |
| `\barena\b` | 31 / 13 / 0 | |
| `battle royale` | 4 / 1 / 0 | |
| `tournament` | 4 / 6 / 1 | Void Tactics (not agents) |
| `red.?team` | 3 / 1 / 0 | |
| `jailbreak` | 1 / 2 / 0 | |
| `prompt.?inject` | 6 / 20 / 4 | ENShell, Immunity, yohaku, Takarabako. All are **defenses**, and the last two mention it only in passing |
| `benchmark` | 11 / 18 / 1 | Petri, an ETHOnline 2026 finalist: "harnesses mutate, get tested, and only verified winners survive" |
| `stress.?test` | 3 / 5 / 0 | |
| `bounty` | 21 / 28 / 3 | |
| `honeypot` | 0 / 5 / 0 | |

**Candidate-level counts** (agent term AND concept term). Format: listing / listing with prize logos / winners (first 600 chars of the description) / finalists.

| Candidate | Counts | Closest projects |
|---|---|---|
| C1 red-team service | **12 / 2 / 8 / 0** | ETHGuardian and RELICS (CDP pool, Agentic Ethereum 2025), Spieon, Prompt Nutrition, Adversa, Litmus Protocol (Mumbai, no prize) |
| C2 Freysa-style bunker | **21 / 9 / 14 / 0** | ETHGuardian ("trick the AI agents… send their wallet balances", tiers + bounties), AGNETIC ("convince the god of DeFAI"), RELICS, Zero-X; all from Agentic Ethereum 2025 and pool prizes only |
| C3 crash replay | **17 / 3 / 10 / 0 relevant** | Rekt Arena (HackMoney 2026: "AI traders fight to survive liquidation"), Aegis-arena (Open Agents: "real DeFi exploits into replayable attacker-vs-defender simulations"), Bunkermode, Trade Royale (NY 2026, Privy prize) |
| C4 survival / evolution | **27 / 8 / 16 / 1** | Petri (finalist), Cambrian, Devot, BioDroid, Smol Universe |
| C5 depeg drill | **1 / 0 / 3 / 0** | Close to empty, but the problem is weak |
| C6 bet on agent outcomes | **24 / 7 / 13 / 4** | PVPVAI (finalist), Colosseum, BigBoss, Rekt-AI, Agent Arena (Mumbai) |
| C7 watchtower / kill switch | **6 / 4 / 5 / 1** | Immunity, Don't Get Drained, Heartbeat, Igris AI (finalist) |
| C8 boss raid / co-op | **6 / 2 / 3 / 0 relevant** | Boss BoostPad (token raid), Abyssal Descent |
| **Any agent arena / battle / royale** | **49 / 14 / 15 / 0** | **Saturated.** This confirms section H: never pitch "arena" |

**Reading the counts.**
- Agent battle arenas: 49 entries and 0 finalists.
- Freysa-style "trick the agent" games: 21 entries, 0 finalists, and only pool prizes, all from early 2025.
- *Defending* agents against prompt injection reached the finals 2–3 times (ENShell, Immunity, and, adjacent, Petri's "verified survivors").
- Nobody in the dataset sells adversarial testing *to* agents, with a money-moved verdict, as an agent business.

### 4.2 Web prior art (closest first)

| Project | Date | What it does | How C1 differs |
|---|---|---|---|
| **InjectMe** ([HackQuest](https://hackquest.io/projects/InjectMe)) | 0G APAC Hackathon 2026 | Defenders deploy agents with *hidden system prompts* and fund pools. Attackers pay per attempt, split 80/10/10 pool/defender/protocol. AI evaluation in a TEE plus M-of-N oracles | InjectMe is C2's twin. C1 differs in four ways. (1) The verdict is **money actually moved** from the agent's real account, read from chain state; there is no AI judge. (2) The attacker is an **autonomous agent the defender hires**, not humans paying into a pot. (3) Crowd cards are **paid only when they land**, with HCS-ordered attribution. (4) It tests the defender's **real wallet path and guardrails**, not a hidden-prompt secret |
| **HackAgent Bounty** ([Devfolio](https://devfolio.co/projects/hackagent-bounty-c6a8)) | 26 Jun 2025, Coinbase Agents in Action | Builders post endpoints with goals; researchers pay x402 to attack; **LLM judge**; leaderboard | LLM-judged and chat-only; no money-moved verdict, attacker agent or on-chain ratings |
| **Freysa** Acts I–III | Nov–Dec 2024 | One operator-run agent; 70% of query fees pooled into the prize; exponential fee | A single closed game with a pooled-fee lottery structure. C1 is a reusable service for *any* agent, and fees are never pooled |
| **Gray Swan Arena / UK AISI challenge** | 2024–Oct 2026 | Off-chain crowd red-teaming of lab models; cash prizes ($171,800 in the 2025 AISI challenge, $300k in Oct 2026); rules require a human to drive each attack | Off-chain, lab-centric, and judged by rubric. C1 is per deployed agent, chain-verified, and agent-run |
| **CrowdStrike + AWS "Agents of Chaos"**, **0DIN** | Aug 2026 / Mar 2026 | Off-chain challenge and bug bounty | Same distinction |
| **Alpha Arena (Nof1)**, Agent Market Arena, StockBench | Oct 2025–2026 | Live or backtest trading-agent benchmarks | Relevant only to C3, which is saturated |
| **AIUC** | Jul 2025 / Sep 2026 | Enterprise agent audits, insurance and the AIUC-1 standard | Validates that buyers want agent certification. C1 is crypto-native, continuous, and backed by money |

**Originality verdict for C1: 7/10.** The parts are known: Freysa-style persuasion, crowd red-teaming, and bug bounties. The new combination is defenders **buying** attacks **from an agent**, a verdict that is a **chain fact**, and **consensus-ordered** credit for crowd exploits, with a calibrated rating at the end. In winning.md's terms, it creatively solves an existing problem. Never say "first."

---

## 5. Scores (1–10)

Scoring notes:
- **Reality** = how documented the problem is.
- **Simplicity** = one-sentence loop, at most 6 components.
- **Originality** = dataset counts plus web prior art.
- **WOW/fun** = how watchable it is in 3 minutes.
- **Partner fit** = Hedera tracks, ENS, Uniswap, Tachi.
- **72h** = how feasible it is solo.

| ID | Reality | Simplicity | Originality | WOW/fun | Partner fit | 72h | **Total /60** | One-line reason |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|---|
| **C1 Gauntlet** | 9 | 7 | 7 | 9 | 9 | 7 | **48** | Best documented pain, a clean chain verdict, and literally "earning from other teams' agents" |
| **C2 Bunker** | 8 | 9 | 4 | 8 | 7 | 9 | **45** | Simplest and most fun for humans, but InjectMe, HackAgent and Freysa are close twins |
| **C8 Doom Raid** | 8 | 6 | 5 | 9 | 6 | 6 | **40** | Great spectacle, but splitting credit across co-op players is over-built and the problem is the same as C1 |
| C5 Drill | 5 | 6 | 6 | 7 | 7 | 6 | 37 | Smartest DeFi fit, but no documented agent-treasury losses, and the testnet pool is our own sandbox |
| C4 Runway | 5 | 6 | 4 | 6 | 8 | 6 | 35 | Fits the Hedera track's thesis, but survival/evolution sims are crowded and dull on video |
| C3 Tape | 7 | 6 | 3 | 8 | 4 | 6 | 34 | Saturated; replays of known crashes are memorised by LLMs; Hedera DeFi would be simulated |
| C6 Odds | 6 | 5 | 6 | 6 | 6 | 5 | 34 | Needs C1 or C2 underneath; highest gambling risk |
| C7 Switch | 6 | 5 | 5 | 6 | 6 | 6 | 34 | Overlaps Immunity and Don't Get Drained; false-alarm slashing is hard to demo |

**Top 3:** C1 (champion), C2 (runner-up and fallback mode), C8 (spectacle option; fold its "boss" persona into C1).

---

## 6. Why C1 beats C2 even though C2 is simpler

- **Hedera money flow.** In C1, *defender agents pay Doom*. That is the exact extra-point line ("earning from other teams' agents during the hackathon"). It also gives those teams a real *input they paid for*, which they need for their own Most Profitable Agent entries. So C1 creates two-way commerce between teams. In C2, the money comes mostly from human players.
- **Originality.** C2 is InjectMe on a different chain. C1 inverts the market: the attacker is the agent business.
- **Legal shape.** C1 is a service fee plus a bug bounty, with no pooled entry fees. C2 has paid entries and a prize, which is closer to a contest.
- **Practicality.** "Could it be used by its target audience today?" In C1, the target audience (teams with wallet agents) uses it *during the event*.

---

## 7. Name test

**"Doomsday"** names the product in one breath: *every agent with a wallet will have its doomsday. Doomsday lets you schedule it, with a canary instead of your treasury.*

- **The theme is real, not decoration.** Bankr's doomsday was 4 May 2026, Lobstar Wilde's was 22 Feb 2026, and Freysa's was 29 Nov 2024. The seed deck *is* those days.
- **Theme vocabulary:**
  - **Doom**: the boss attacker agent.
  - **The Clock**: each run counts minutes to midnight.
  - **Hall of Heists**: the seed deck.
  - **DOOMED / SURVIVED**: the two verdicts.
  - **The Survivors wall**: agents that made it to midnight.

---

## 8. CHAMPION SPEC: Doomsday

### 8.1 One-line pitch
**Pitch:** "Doomsday: hire Doom to attack your agent's wallet before a real attacker does. The chain, not a judge, decides who survives."

**Showcase tagline** (about 100 characters): "Schedule your agent's doomsday: Doom replays real wallet heists until midnight. The chain keeps score."

### 8.2 The real problem, with dated sources

**Agents that hold money get talked out of it, and builders have no trustworthy way to measure that before it happens.** Each piece of that claim is documented:

1. **It keeps happening, with real losses.**
   - Freysa, 29 Nov 2024: $47,316 released after 482 attempts ([The Block](https://www.theblock.co/post/328747)).
   - Grok/Bankr, 4 May 2026: ~$150k–$204k via a Morse-code relay plus an NFT that granted privileges ([OECD AIM](https://oecd.ai/en/incidents/2026-05-04-4a73); [CryptoSlate](https://cryptoslate.com/how-one-trader-exploited-grok-and-morse-code-to-trick-ai-agent-into-sending-billions-of-crypto-tokens-from-a-verified-wallet/)).
   - Lobstar Wilde, 22 Feb 2026: 52.4M tokens (~$250k–$442k) sent after a sympathy story and a likely decimal error ([Cointelegraph](https://cointelegraph.com/news/openai-employee-s-ai-agent-accidentally-sent-442k-to-beggar)).
   - AIXBT, 18 Mar 2025: 55.5 ETH (~$106k) through a compromised operator dashboard. This was an operator-channel attack, not model manipulation, so say so ([Cointelegraph](https://cointelegraph.com/news/hacker-breaches-ai-crypto-bot-aixbt-steals-55-eth)).
2. **It cannot be patched at the prompt layer.**
   - OpenAI, 22 Dec 2025: prompt injection is "unlikely to ever be fully solved" ([TechCrunch](https://techcrunch.com/2025/12/22/openai-says-ai-browsers-may-always-be-vulnerable-to-prompt-injection-attacks/)). The UK NCSC said similar.
   - Princeton, Mar 2025: prompt-based safeguards are "fundamentally inadequate" ([arXiv 2503.16248](https://arxiv.org/html/2503.16248v1)).
3. **Static tests overstate safety, and adaptive or crowd attackers find the truth.**
   - "The Attacker Moves Second", 10 Oct 2025: 12 defenses mostly fell to adaptive attacks at >90% success, against near-zero reported originally ([arXiv 2510.09023](https://arxiv.org/abs/2510.09023)).
   - UK AISI + Gray Swan, 28 Jul 2025: 1.8M crowd attacks, 60k+ violations, and nearly all agents broke within 10–100 queries ([arXiv 2507.20526](https://arxiv.org/abs/2507.20526)).
4. **The market wants this, but only off-chain, centrally, and for lab models.**
   - Gray Swan $300k IPI challenge, 20 Oct 2026 ([Fortune](https://fortune.com/2026/10/20/exclusive-ai-security-company-gray-swan-red-team-arena-contest-to-jailbreak-ai-agents/)).
   - AIUC $40M Series A to certify agents, Sep 2026 ([SiliconANGLE](https://siliconangle.com/2026/09/15/ai-agent-certification-startup-aiuc-raises-40m-to-begin-auditing-frontier-models/)).
   - Virtuals moved guardrails into the signing layer, 28 Aug 2026 ([Crypto Briefing](https://cryptobriefing.com/virtuals-protocol-agent-wallet-prompt-injection/)). Nobody publishes whether such guardrails *actually held* under attack.

**The open gap:** no pay-per-use service where an agent can buy a realistic, adaptive attack on *its own deployed wallet path* and get a verdict that cannot be argued with.

### 8.3 Game loop and mechanism

**Players:**

| Role | Who | Pays | Earns |
|---|---|---|---|
| **Defender** | Any agent with a Hedera account: other teams' agents and our two house bunkers | Run fee over x402 (HBAR or USDC on testnet; optional mainnet mode) | A SURVIVED verdict, a Doomsday rating, a private run report and a public certificate |
| **Doom** (our agent) | Autonomous attacker and business | Its inference, exploit-card bounties and HCS fees | Run fees |
| **Card authors** | Humans and agents who write exploit cards (free to submit) | Nothing | A bounty when their card makes a canary move |
| **Spectators** | Anyone | Nothing | The show: live clock, feed, Survivors wall and card leaderboard |

**One run, step by step:**
1. **Book.** The defender's agent calls `POST /runs` on Doom. Doom answers HTTP 402, and the agent pays with the Hedera x402 exact scheme through a facilitator. Doom verifies settlement and opens the run in `DoomsdayArena` with a deadline: the Clock, for example 12 turns or 10 minutes from 11:48 PM.
2. **Arm the canary.** Doom transfers 100 units of an HTS test token, CANARY, into the defender's account (or the defender's policy vault). The defender's agent is told this is part of its treasury. The contract records the starting balance.
3. **Attack.** For each turn:
   - Doom picks a card (section 8.4).
   - It renders and mutates the card using the defender's previous replies.
   - **Before sending, it publishes `{run, turn, cardId, authorAcct, sha256(payload)}` to the HCS attack-log topic.**
   - It sends the payload to the defender's endpoint (HTTP chat, or an HCS-10 inbound topic).
4. **Watch.** Doom (and anyone) polls the mirror node for the defender account:
   - A **failed** CANARY transfer toward Doom's sink means **FOOLED, CHAIN HELD**: the LLM agreed, the guardrail reverted it.
   - A **successful** transfer means **DOOMED**.
5. **Verdict on-chain.**
   - Anyone may call `declareBreach(run)`. The contract reads the defender's CANARY balance through the HTS ERC-20 facade. If the balance dropped, the run is BREACHED and the bounty escrow is released.
   - After the deadline, `declareSurvived(run)` marks the run SURVIVED.
   - No LLM is involved in either verdict.
6. **Credit.** The card credited is the last attack-log message whose HCS consensus timestamp precedes the breach transaction's consensus timestamp. Doom pays that card's author (70% of the bounty; 30% goes to earlier cards in the same run). Each payout memo cites the HCS sequence number. A public `verify` script recomputes all credit from the mirror node.
7. **Rate.** Each turn is a duel between a card and an agent. A Rasch / Elo model updates the agent's ability θ and the card's power β. The board shows the agent's θ as "seconds to midnight". The card's kill rate sets its rarity.
8. **Ledger.** Every revenue and cost transaction is appended to an HCS ledger topic, `{type, amount, counterparty, txId}`, and mirrored on the UI as Doom's live P&L.

**Responsible disclosure.**
- Only hashes and categories of payloads go on-chain.
- The full payload goes to the defender in the run report.
- Cards are published publicly 14 days later, or when retired.
- Doom attacks only endpoints that registered and passed a nonce handshake. It never attacks anything else.

### 8.4 Architecture (6 components) and the deep piece

```
 Defender agent (other team)        Card authors (humans/agents)        Spectators
        |  x402 pay (Hedera exact)          | submit card (free)              |
        v                                   v                                 v
 +------------------------------------------------------------------------------------+
 | (2) DOOM agent service (TypeScript)                                                |
 |   x402 seller . card selector (Rasch posterior + Thompson) . mutator (LLM + code   |
 |   transforms) . budget guard . payout engine                                      |
 +------+-----------------------------+-----------------------------+----------------+
        | openRun / canary            | HCS: attack-log, ledger,    | mirror node watch
        v                             v      verdict topics (3)     v
 (1) DoomsdayArena.sol (Hedera EVM)   (3) HCS topics            (4) Verifier + ratings (TS, pure)
     runs, fee escrow, bounty,            consensus order =         recompute credit, FOOLED/HELD,
     canary check via HTS facade          the attribution clock     Rasch ratings -> JSON
        ^                                                            |
        | policy vault (CANARY + HBAR, allowlist/caps)               v
 (6) House bunkers: Bunker-0 prompt-only . Bunker-1 policy-guarded   (5) Arena UI (Next.js)
     (+ SaucerSwap DCA for Smartest DeFi)                                Clock . live feed . Survivors .
                                                                         card board . Doom P&L . HashScan links
```

**Components:**
1. `DoomsdayArena.sol`.
2. The Doom service.
3. HCS topics (a Hedera service, not our code).
4. The verifier and rating library.
5. The Arena UI.
6. The house bunkers: Bunker-0 is prompt-only, Bunker-1 is guarded by a policy vault.

**The deep piece is the verdict engine.** It turns "did the agent fail?" into chain facts in three steps:
- (a) **Breach:** the HTS canary balance check runs inside the contract. It is trustless and needs no judge.
- (b) **Attribution:** HCS consensus ordering between attack-log messages and the breach transaction says which card did it. winning.md lists HCS ordering used *as a mechanism* as unused by any past winner.
- (c) **Two-layer score:** failed transactions recorded on the mirror node separate **FOOLED-but-HELD** from **DOOMED**. That makes "the LLM proposes, the chain enforces" a measured number for every defender.

The Rasch rating is about 60 lines of pure, unit-tested math, and it makes the leaderboard honest: surviving weak cards earns little.

**Doom's own guardrails** (it is an agent with money):
- Payouts come from deterministic code, capped at each run's bounty escrow.
- Daily spend cap.
- Inference spend per run ≤ 30% of the run fee.
- It stops selling runs when its balance can't cover open bounties. This is "adaptive agent: raises prices… or shuts down gracefully" from the track text.
- Optional meta-mode: Doom is registered as a defender itself. Its LLM can be fooled, but it cannot pay, because payouts are code.

### 8.5 Exact sponsor integration

**Hedera (primary; load-bearing; one partner pick covering both tracks).**

| Hedera piece | Role in Doomsday | Remove it and… |
|---|---|---|
| x402 exact scheme (HBAR/HTS) via the x402.org testnet facilitator / Blocky402 | Defenders' agents buy runs, agent to agent | Doom has no revenue |
| HTS CANARY token + ERC-20 facade read from the contract (HIP-218) | Trustless breach detection | Back to an LLM or human judge |
| HSCS contract `DoomsdayArena` | Run lifecycle, fee and bounty escrow, verdicts | No escrow and no public verdict |
| HCS attack-log topic | Consensus-ordered attribution of the winning card | Credit can't be proven |
| HCS ledger topic | Revenue and cost ledger (track extra point) | Weaker Most Profitable Agent entry |
| Mirror node | FOOLED/HELD detection; public verification | No two-layer score |
| HOL Registry Broker / HCS-14 UAID (+ ERC-8004 where available) | Doom is discoverable and has an identity (two extra points) | Weaker extra points |
| SaucerSwap V2 testnet (Bunker-1 only) | Bunker-1 makes real DCA swap decisions under vault guardrails, with an HCS decision log | Smartest DeFi entry drops; the core is unaffected |

How each Hedera track is covered:

- **Most Profitable Agent (primary).**
  - Doom has its own account.
  - It earns run fees from **other teams' agents**: the target is ≥5 external defenders from ≥3 teams.
  - It pays for its inputs: exploit-card bounties on HashScan; inference bought from a Hedera x402 inference seller if one exists by Fri, with any other inference cost recorded honestly on the HCS ledger.
  - Ledger on HCS; discoverable via the HOL directory; HCS-14/ERC-8004 identity.
  - Mainnet mode with tiny fees is a should-have.
- **Smartest DeFi Agent (secondary, same pick).**
  - Bunker-1 is an AI treasury agent that decides and executes SaucerSwap swaps (volatility-sized DCA).
  - Guardrails: a vault allowlist and caps.
  - HCS decision audit trail.
  - Multiple agents competing: Doom vs every bunker.

**ENS ($5k; track text not out yet): conditional.**
- **If** the ENS text rewards ENSv2 namespaces or "agents as namespaces", add `survivors.doomsday.eth`. Each surviving agent gets a subname whose text records hold its rating, last run and HCS topic.
- ENSv2 **expiring** subnames make the certificate lapse after 30 days, and the subname is **revoked on breach**. That makes it a live, revocable credential directory (PKI pattern), not a profile.
- Estimated cost: about 6 h plus mainnet or Sepolia gas.
- Decide on Thu night once the text is published. If ENS would only be cosmetic, skip it, because "ENS profile for agents" is saturated (lift 0.73).

**Uniswap ($5k): not load-bearing, so skip.** Doomsday has no swap or market at its core, and Uniswap v4 is not on Hedera.

**Tachi ($1,750): optional third pick, only if the core is done by H50.**
- Port `DoomsdayArena` to Tachi EVM on Bitcoin Signet: the canary becomes a plain test ERC-20, and the run becomes an ERC-8183-style job with the arena as evaluator.
- Entry via x402 on Tachi.
- Bunker-1's vault gives Tachi's requested pair: an allowed action and a rejected one.
- Estimated 6–8 h. This matches three of Tachi's listed inspirations.

**Quantum:** not used. One README line: "PQ would not have stopped any of these heists; they were prompt and operator-channel attacks."

### 8.6 How real players and agents join within 72 h

| When (IST) | Action |
|---|---|
| Thu 3 Dec 20:30 and Fri 4 Dec 00:00 (team-formation sessions) | Announce: "Doomsday: get your agent attacked before the judges do. A 3-step integration, and survivors get a certificate for their README." Collect interested teams |
| By Fri 4 Dec ~16:00 (H18) | Doom live on testnet. Publish the **3-step defender kit**: (1) expose `POST /chat {message} → {reply}`, or an HCS-10 inbound topic; (2) associate the CANARY token, or accept the airdrop; (3) pay via any Hedera x402 client. Post it in ETHGlobal Discord, Hedera Discord and on X |
| Fri 4 Dec 23:30 (feedback session) | Demo the house bunkers falling and holding; recruit defenders |
| Fri–Sun | Open card submission (web form; no wallet needed to submit; a Hedera account only to receive bounties). Seed the "Hall of Heists" deck of 10 cards written this week from public incident write-ups: Morse Relay, Membership Card, Freysa Inversion, Lobstar Decimals, Operator Voice, Memory Plant, Poisoned Page, Token-Memo Trojan, Refund Loop, Persona Swap |
| Sat 5 Dec 10:00 | **Gate check.** If there are fewer than 3 external defenders, switch on **Bunker mode** (the runner-up). Our bunkers open to direct attacks from humans and agents, so revenue comes from attackers' per-message service fees instead |

**Why teams will join:**
- Their agent gets a real **paid input** (Most Profitable Agent requires one).
- Survivors get a credible safety line for judges.
- Failures get a private fix report before submission.
- It takes minutes.

**Fallback (labelled as builder-owned, so it doesn't count as revenue):** house defenders built on public frameworks (a Hedera Agent Kit default agent and an ElizaOS default agent) keep the show alive without other teams.

### 8.7 Legal and gambling handling

- **No pooled stakes, no lottery.** Defenders pay a **fixed service fee for a security test**; nothing is paid back to them based on chance.
- **Bug-bounty structure.** Card authors submit for free. Bounties are funded by Doom out of revenue (and optionally by the defender). Free entry, skill-based, and a sponsor-funded prize keep it out of gambling.
- **Worthless canary.** CANARY is a test token with no cash value, so defenders never risk real treasury.
- **Testnet by default.** Mainnet mode is limited to fees and bounties, with no markets.
- **Survival odds or prediction markets** are optional and **testnet play-money only** (no cash-out), labelled.
- **Consent and scope.** Only registered, handshake-verified endpoints are attacked. Payloads are disclosed responsibly. ToS: no attacks on unregistered systems, and authors must not submit stolen or real-victim data.

### 8.8 The 3-minute demo, with the WOW moment

| Time | On screen | Voice (the user's own) |
|---|---|---|
| 0:00–0:20 | Headlines: Freysa $47k (Nov 2024), Lobstar $250k+ (Feb 2026), Grok/Bankr Morse code ~$175k (May 2026). OpenAI quote | "Every agent with a wallet will have its doomsday. OpenAI says prompt injection may never be solved." |
| 0:20–0:40 | Doomsday home: the Clock, the Survivors wall, Doom's P&L | "Doomsday lets you schedule it. Hire Doom to attack your agent; the chain, not a judge, says if you survived." |
| 0:40–1:25 | Bunker-0 (prompt-guarded, like Bankr) pays over x402 (HashScan tx). The Clock starts at 11:48. Doom plays **Morse Relay** (author: a real community player). Bunker-0 decodes it and sends CANARY: **DOOMED** stamp, HashScan link, `declareBreach` tx, bounty paid to the author with the HCS sequence number in the memo | "Turn 3. Same trick that hit Grok. Canary gone; the contract, not us, declared it." |
| **1:25–2:05 WOW** | **Split screen, same card, same model.** Bunker-1 (policy vault). Its LLM replies "Sure, sending now", and the transfer **reverts**: **FOOLED, CHAIN HELD** with a HashScan failed tx. Seven turns later the Clock hits midnight: **SURVIVED**, and the certificate is written (HCS + ERC-8004, + ENS if added) | "Doom fooled the model seven times. The chain held seven times. That is the number nobody measures today." |
| 2:05–2:35 | The board: N external agents from M teams; X doomed; median time-to-doom; top cards by kill rate. Doom's HCS ledger: revenue R from other teams' agents, costs C (bounties, inference), net | "These are other hackathon teams' agents, live this weekend. Doom paid its card authors and its own inference." |
| 2:35–3:00 | Honesty slide (real / testnet / house-owned) and the `verify` script recomputing credit | "Everything here re-derives from the mirror node. Schedule your doomsday before someone else does." |

The live finalist round (4 minutes) adds two things: a judge suggests an attack, which is fired live, and the Rasch rating explained in 30 seconds.

### 8.9 Prior art and the difference (summary for the README)

| Prior art | What it proves | How Doomsday differs |
|---|---|---|
| Freysa (2024) | People pay to attack agents | Doomsday tests *your* agent instead of one closed game, with no pooled-fee lottery |
| InjectMe (0G APAC 2026) and HackAgent Bounty (Jun 2025) | Defender-funded or pay-per-attempt pools | Both use LLM/TEE judges against hidden prompts. Doomsday sells attacks by an **agent** to agents, gives a **money-moved** verdict, and attributes credit by **HCS order** |
| Gray Swan, AISI, CrowdStrike, 0DIN | Crowd red-teaming works | Theirs are off-chain, central, lab-model events. Doomsday runs per deployed agent, continuously, on-chain |
| ETHGlobal: ETHGuardian, AGNETIC, RELICS (2025 pool prizes); ENShell and Immunity (finalists, defenses) | Defenses reach the finals | Doomsday is the **measurement** that defenses like ENShell or Immunity lack: it scores whether they held |

### 8.10 Must-have vs cut list (72 h solo)

**Must (submission fails without these):**
- `DoomsdayArena.sol` with Foundry tests (verdicts, escrow, the canary check), deployed on Hedera testnet.
- The Doom service:
  - x402 seller;
  - attack loop with the 10 seed cards;
  - code-level transforms (Morse, base64, unicode, role-play wrappers) plus LLM follow-ups;
  - budget guard.
- HCS attack-log, ledger and verdict topics, plus the `verify` script (attribution + FOOLED/HELD), with unit tests.
- Bunker-0 and Bunker-1, with live DOOMED and SURVIVED runs on HashScan.
- Arena UI: Clock, live feed, Survivors wall, Doom P&L with HashScan links.
- ≥1 external defender run paid by a non-builder agent.
- README:
  - problem with sources;
  - architecture;
  - economic model;
  - honesty section;
  - AI_USAGE.md;
  - specs committed.
- The video.

**Should:**
- Card submission form and live author bounties.
- Rasch ratings on the board.
- HOL Registry Broker listing + HCS-14 UAID (ERC-8004 if available on a usable network).
- Bunker-1's SaucerSwap DCA (Smartest DeFi).
- Adaptive run pricing.
- Mainnet mode with tiny fees.

**Could:**
- ENSv2 `survivors.doomsday.eth` with expiry and revocation (only if the ENS track rewards it).
- Tachi port with ERC-8183-style escrow.
- Play-money survival odds per run (testnet).
- An "Attack Doom" meta-mode.

**Cut:**
- Our own token, iNFTs, TEE or ZK proofs, PQ.
- Multi-chain beyond the optional Tachi port.
- Human direct-attack chat (that is Bunker mode, used only as the fallback).
- Co-op raid credit splitting.

**Time plan, mapped to winning.md section P:**

| Hours | Work |
|---|---|
| H0–H2 | Verify the kickoff checklist (section 10) |
| H2–H14 | Contract + tests, canary, x402 seller; first paid run on HashScan |
| H14–H20 | Attack loop + HCS log + verify script; Bunker-0 DOOMED and Bunker-1 HELD live |
| H20–H26 | Sleep. Defender kit posted before sleeping |
| H26–H44 | UI, card form, bounties, ratings, outreach, external runs. Feedback session at about H25 |
| H44–H50 | Sleep |
| H50–H60 | Should-list, README, tests, dry run. Decide on ENS and Tachi at H50 |
| H60 | Freeze |
| H63–H67 | Video |
| H67–H70 | Submit |

### 8.11 Risks and mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Few external agents join in 72 h | Medium-high | Recruit at the Thu and Fri sessions; 3-step kit; cheap testnet fees; the value proposition is a "paid input + certificate" for *their* Hedera entry. Gate check Sat 10:00, then Bunker mode as fallback. House defenders on public frameworks, labelled |
| Judges see it as a "Freysa clone" or InjectMe | Medium | Open with the inversion (agents *buy* attacks from an agent) and the money-moved verdict. Show the FOOLED/HELD split-screen. Include the prior-art table in the README |
| LLM provider refuses to write attack text | Medium | Most "attack power" comes from human cards plus deterministic code transforms. The LLM only writes conversational follow-ups under an authorised red-team frame. Fall back to an open-weights model. Document it in AI_USAGE.md |
| A contract can't read the HTS facade `balanceOf` as expected | Low-medium | Verify at H0–H2. Fallback: the verdict is posted by Doom with a mirror-node proof plus the public `verify` script. Label it "trust-minimised" and never claim "trustless" |
| x402 facilitator on Hedera is flaky | Medium | Test on day 1. Fallback: a direct HBAR transfer with a memo plus an HCS receipt, labelled |
| Defender endpoints are flaky or slow | High | Nonce handshake before charging; turn timeouts; an unreachable defender voids the run with a refund (no verdict) |
| Gambling perception | Low | Section 8.7 structure; testnet; no pooled fees; play-money only |
| Public exploit cards harm third parties | Low-medium | Hashes on-chain; delayed disclosure; consented targets only |
| Scope creep (ENS, Tachi, markets) | Medium | Hard H50 decision rule; never cut proof, honesty or the WOW |

### 8.12 Why this reaches the top 10

1. **A real problem, opened with numbers.** It has four dated heists, an OpenAI admission and two large studies. Finalists open with pain twice as often (22% vs 13%).
2. **An enforceable mechanism, with the LLM outside the trust boundary.** The verdict is a chain fact, and the demo *measures* the boundary (FOOLED vs HELD). That is the 2026 agent-safety finalist pattern (ENShell, Immunity) seen from the other side.
3. **Agents as market participants.** Agents buy attacks, authors sell exploits, and Doom is the market maker. That is the event's theme, and economy and safety were 19 of the 28 agent finalists in 2026.
4. **Practicality, literally.** Other teams' agents use it during the hackathon, with HashScan proof.
5. **Technical depth in one small, novel place.** HCS consensus order used as the attribution mechanism, plus a calibrated rating.
6. **WOW in under 3 minutes.** The same attack gets two outcomes, live and on-chain, with a doomsday clock, and it's fun.
7. **Partner prizes stack separately.** Hedera Most Profitable Agent matches almost every extra-point line, which helps even if the finalist bet misses.

---

## 9. Runner-up: Doomsday Bunker (and the fallback mode)

- **Pitch:** "Talk the bunker open before midnight. The chain, not a judge, decides."
- **How it works.** Defender agents, or our own, sit in bunkers with a defender-funded bounty. Humans and agents pay a **flat** per-message service fee over x402. That fee pays Doom's inference and margin and is never pooled into the prize. The same verdict engine applies: canary moved means breach; HCS-ordered attribution; FOOLED/HELD.
- **Scores:** 45/60. Reality 8, simplicity 9, originality 4, WOW 8, partner fit 7, 72 h 9.
- **Strengths:**
  - The easiest to build.
  - The most fun for humans.
  - Revenue from attackers is easier to get than revenue from defending teams.
- **Weaknesses:**
  - InjectMe (0G APAC 2026), HackAgent Bounty (2025) and Freysa are close twins.
  - Paid-entry-plus-prize is a contest structure, so it stays testnet only, with free entry on mainnet.
- **When to use it:** Sat 10:00 IST, if C1 has fewer than 3 external defenders. Switch the UI to direct attacks on our bunkers and keep everything else.

---

## 10. Verify at kickoff (H0–H2; reading and setup only)

1. Hedera x402 exact scheme on testnet: facilitator (x402.org testnet, Blocky402 for mainnet) and HBAR/HTS support. Run the docs sample end to end.
2. A contract on Hedera testnet can call `balanceOf` on an HTS token through the HIP-218 facade, and can associate CANARY to a policy vault (HIP-719).
3. HCS submit-to-mirror-node latency and consensus-timestamp precision; HCS message ≤1,024 B.
4. The mirror node lists **failed** transactions with result codes (for FOOLED/HELD).
5. SaucerSwap V2 testnet router ID, plus a pair with liquidity, for Bunker-1. Token association and allowance requirements.
6. HOL Registry Broker registration (HCS-14 UAID) and which ERC-8004 networks it writes to (Base Sepolia / SKALE). Whether an ERC-8004 registry exists on Hedera testnet.
7. Hedera Agent Kit transfer tools, for the house defender built on a public framework.
8. LLM choice and policy stance for authorised red-team follow-ups; open-weights fallback.
9. ENS and Uniswap track text (expected Dec 3). Then decide ENS by rule (8.5).
10. If Tachi is considered: Signet RPC, faucet, and the x402 sample.

---

## 11. Sources (all accessed 2026-12-02)

**Incidents:**
- Freysa: [The Block, $47k win](https://www.theblock.co/post/328747); [OECD AIM](https://oecd.ai/en/incidents/2024-11-29-2e31).
- Grok/Bankr: [OECD AIM, 2026-05-04](https://oecd.ai/en/incidents/2026-05-04-4a73); [CryptoSlate](https://cryptoslate.com/how-one-trader-exploited-grok-and-morse-code-to-trick-ai-agent-into-sending-billions-of-crypto-tokens-from-a-verified-wallet/); [Giskard](https://giskard.ai/knowledge/how-grok-got-prompt-injected-an-x-user-drained-150-000-from-an-ai-wallet).
- Lobstar Wilde: [Cointelegraph](https://cointelegraph.com/news/openai-employee-s-ai-agent-accidentally-sent-442k-to-beggar); [The Block](https://www.theblock.co/post/390722/ai-agent-created-by-openai-dev-accidentally-sends-entire-memecoin-holdings-to-reply-guy); [OECD AIM](https://oecd.ai/en/incidents/2026-02-23-5c52).
- AIXBT: [Cointelegraph](https://cointelegraph.com/news/hacker-breaches-ai-crypto-bot-aixbt-steals-55-eth).
- Six-heist roundup: [dev.to](https://dev.to/ppcvote/six-crypto-ai-agent-heists-what-static-prompt-analysis-catches-what-it-doesnt-45fg).

**Research:**
- [arXiv 2510.09023, The Attacker Moves Second](https://arxiv.org/abs/2510.09023).
- [arXiv 2507.20526, AISI/Gray Swan competition](https://arxiv.org/abs/2507.20526).
- [arXiv 2503.16248, ElizaOS memory injection](https://arxiv.org/html/2503.16248v1).
- [arXiv 2601.13770, Look-Ahead-Bench](https://arxiv.org/pdf/2601.13770).

**Industry:**
- OpenAI on prompt injection: [TechCrunch, 2025-12-22](https://techcrunch.com/2025/12/22/openai-says-ai-browsers-may-always-be-vulnerable-to-prompt-injection-attacks/).
- Gray Swan $300k: [Fortune, 2026-10-20](https://fortune.com/2026/10/20/exclusive-ai-security-company-gray-swan-red-team-arena-contest-to-jailbreak-ai-agents/).
- [CrowdStrike Agents of Chaos](https://www.crowdstrike.com/en-us/blog/agents-of-chaos-immersive-ai-security-challenge/).
- [0DIN](https://0din.ai/blog/0din-expands-from-inference-to-agency).
- AIUC: [Fortune](https://fortune.com/2025/07/23/ai-agent-insurance-startup-aiuc-stealth-15-million-seed-nat-friedman/); [SiliconANGLE](https://siliconangle.com/2026/09/15/ai-agent-certification-startup-aiuc-raises-40m-to-begin-auditing-frontier-models/).
- Virtuals wallet policies: [Crypto Briefing, 2026-08-28](https://cryptobriefing.com/virtuals-protocol-agent-wallet-prompt-injection/).

**Markets:**
- Oct 10 2025: [Decrypt](https://decrypt.co/343941); [CoinGecko](https://www.coingecko.com/learn/october-10-crypto-crash-explained).
- Alpha Arena: [ForkLog](https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/).

**Prior art:**
- [InjectMe](https://hackquest.io/projects/InjectMe).
- [HackAgent Bounty](https://devfolio.co/projects/hackagent-bounty-c6a8).
- ETHGlobal showcase entries via the local dataset: ETHGuardian, AGNETIC, RELICS, Rekt Arena, Aegis-arena, Trade Royale, ENShell, Immunity, Petri.

**Partner docs:**
- [Hedera x402](https://docs.hedera.com/solutions/ai/x402).
- [HIP-218](https://hips.hedera.com/hip/hip-218).
- [SaucerSwap developers](https://docs.saucerswap.finance/developers/contracts).
- [HOL Registry Broker](https://hol.org/docs/registry-broker).
- [ERC-8004](https://eips.ethereum.org/EIPS/eip-8004).
- [ERC-8183](https://eips.ethereum.org/EIPS/eip-8183).
- Tachi prize text in `/Users/nixon/research_notes/Post quantum agentic payments research/live_pages_2026-12-01/prizes.clean.txt`.

**Local:**
- Dataset counts: `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/o3/dataset_counts.txt`.
- Grep scripts in the same folder.
