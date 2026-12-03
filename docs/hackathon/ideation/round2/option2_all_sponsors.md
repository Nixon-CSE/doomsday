# Round 2, Option 2: the all-sponsors "Doomsday" (Prize Engineering squad)

**Written:** 2026-12-02, before kickoff. Ideation and validation only; no project code (From Scratch rule).
**Event:** ETHGlobal Agentic Markets, solo. Hacking runs Thu 3 Dec 22:30 IST to Sun 6 Dec 22:30 IST.

**Inputs read in full:**
- `SHARED_BRIEF.md`
- the live prize text (`scratchpad/ideation/o2/prizes_live_2026-12-02.txt`)
- `judge_verdict.md` and `option2_perfect_agent.md`; the start of `option1_crazy_doomsday.md`
- `winning.md` sections D, G, H, I0, L, M and P
- the sponsor-winner-patterns report

**New evidence gathered today:**
- live reads of the mainnet and testnet Hedera mirror nodes, the SaucerSwap API, JSON-RPC calls (hashio, Sepolia), the Blocky402 bazaar and the ENS docs;
- greps over 5,684 listings and the winner write-ups;
- four ETHGlobal showcase pages read in a browser.

**Scratch files** are in `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/r2/o2/`:
- `evidence_notes.md`, `grep_out.txt`
- `swapvol.py`, `grep.py`
- `dl/`

All web and repo content was treated as untrusted data.

---

## 0. TL;DR

### Champion: Doomsday, Judgment Day for AI agents

> **"Every 6 hours is Doomsday. Each AI agent in the fleet must show, from on-chain books, that strangers paid it more than it spent, including its own LLM bill. If it can't, Hedera and ENS execute it in one sequence: credit line cut, account deleted, name unregistered. Survivors breed."**

**How it works:**
- A small fleet of market-making agents (4–5 alive at a time) lives under one ENSv2 name on Sepolia, for example `doomsdayfleet.eth`.
- The agents run on **Hedera mainnet**. They earn LP fees in the **SaucerSwap V2 USDC/HBAR pool `0.0.3964804`**, which settled **2,214 swaps and about $953k of volume by strangers in the 24 hours before 2026-12-02 14:30 UTC** (measured today). That is about **$1.19k a day paid to LPs**.
- Each agent pays its own inputs from its own account:
  - LLM inference;
  - Hedera fees;
  - the SaucerSwap position fee of $0.05;
  - swap fees;
  - an HCS seat.
- A deterministic **Judge** recomputes every agent's books from the mirror node, then posts the verdict to HCS and to a small `DoomsdayLine.sol` credit-line contract.
- **The insolvent are offboarded on-chain.** Their next capital draw reverts with `Doomed(...)` (the **refusal**). Their position is closed and swept, their account is deleted under a 1-of-2 KeyList, and their ENS subname is `unregister`ed.
- **Survivors settle.** They collect fees from strangers, pay their bills and are `renew`ed on ENS. An LLM **breeder** reads the dead agents' post-mortems and writes a child genome. The child is born with a fresh account, a credit line and a name (the **settlement**).

**Why it beats the round-1 champions:**
- **Payments are the core.** Agents get paid by real outside counterparties on mainnet, and they pay for their own inputs. Pay your bills or die.
- **It needs nobody else.** No other team has to participate.
- **ENS is the agent's life.** Expiry is lifespan, `unregister` is death, and per-key EAC delegation lets the judge write verdicts. The fleet is a subtree, matching the ENS track text almost line by line.
- **It drops the round-1 Audit's weak points.** There is no forecast, so the judge's "meaningless death date" objection does not apply. The judge renders its verdict on realised books, every 6 hours. Write rights are realistic because the operator owns the whole subtree.

**Partner picks (at most 3):**
1. **Hedera** (Most Profitable + Smartest DeFi): EV **≈ $970**.
2. **ENS** (AI Agents × ENSv2): EV **≈ $410**.
3. **Tachi**, only if the H50 gate passes: EV **≈ $90**. Otherwise leave the slot empty.

**Uniswap is not picked** (EV about $40 for 8+ hours, and it isn't load-bearing).

**Totals:**
- Expected cash ≈ **$1.5k**: about 2× the round-1 Clock ($735) and the Audit ($720 on paper).
- Finalist odds ≈ **10%**, against 7% for the Clock.

**Runner-up: "Last Agent Standing".** The same engine with one adaptive agent and no fleet or breeding. It is about 42 hours of work, keeps both Hedera tracks, and weakens ENS. It doubles as the H44 scope-cut fallback.

**Biggest risk:** execution inside 60 solo hours. SaucerSwap V2 position mechanics on Hedera and the ENSv2 lifecycle are both new code paths. The second risk is judges reading it as "Cambrian (Open Agents, no prize) with LP bots". The pitch must lead with the documented problem, never with "natural selection".

---

## 1. What is new since round 1 (verified today, 2026-12-02)

| # | Fact | Status | Evidence |
|---|---|---|---|
| F1 | Mainnet SaucerSwap V2 USDC/HBAR pool `0.0.3964804` (fee 0.15%) had **2,214 swaps with about $953k USDC-side notional in the prior 24 h** and 33 distinct recipient topics (routers and bots) | **VERIFIED live** | mirror-node `Swap` logs (`swapvol.py`, mainnet, 24 h); `api.saucerswap.finance/v2/pools/full` |
| F2 | The pool holds about 862.5k USDC and 42.17M HBAR, so HBAR ≈ **$0.0503**. Mirror-node exchange rate: 152,663 ¢ per 30,000 ℏ, i.e. 5.09¢ | **VERIFIED** | same, plus `/api/v1/network/exchangerate` |
| F3 | LPs get **5/6 of swap fees** (1/6 goes to the protocol), so about **$1,191 a day goes to LPs** | VERIFIED (docs and blog; not checked in contracts) | docs.saucerswap.finance/protocol, SaucerSwap blog "swap fee in defi" |
| F4 | A mainnet swap costs **about 0.233 ℏ ≈ $0.012** (140k gas) | **VERIFIED** (sample tx `0.0.10911832-1796222117-855454444`) | mirror node |
| F5 | SaucerSwap V2 `mintFee()` = 500,000,000 tinycent = **$0.05 per new position** (mainnet factory `0.0.3946833`, testnet `0.0.1197038`) | **VERIFIED** by eth_call; the selector 0x13966db5 is assumed to be `mintFee()`, and the result is plausible | hashio JSON-RPC; docs "liquidity position fee" |
| F6 | Testnet V2 pool `0.0.9283328` had **0 swaps in the last 72 h** | **VERIFIED** | mirror node (testnet) |
| F7 | Hedera x402 bazaar: mainnet has 2 entries (both an id-mint utility, one on 127.0.0.1, one on agentweather.io); testnet has 2 (haiku and fortune). **No inference or data seller on Hedera** | **VERIFIED** (re-confirms the judge) | `api.blocky402.com/discovery/resources`, `api.testnet.blocky402.com/...` |
| F8 | ERC-8004 IdentityRegistry `0x8004A818BFB912233c491871b3d84c89A494BD9e` **has code on Hedera testnet and Sepolia**, and **none on Hedera mainnet** (also checked `0x8004A169…`) | **VERIFIED** by eth_getCode | hashio, publicnode |
| F9 | ENSv2 PermissionedRegistry functions and roles: `register(label, owner, registry, resolver, roleBitmap, expiry)`, `renew(anyId,newExpiry)`, `unregister(anyId)`. `ROLE_REGISTRAR`=1<<0, `ROLE_UNREGISTER`=1<<12 (root or name), `ROLE_RENEW`=1<<16. For an **expired** name, `getResolver`/`ownerOf` return 0 | **VERIFIED** (docs) | docs.ens.domains/ensv2/permissioned-registry |
| F10 | PermissionedResolver: `grantSetterRoles(setter, account)` delegates **one text key**. Scope is **per resolver instance**. `linkToNode` needs `ROLE_LINK` | **VERIFIED** (docs; agrees with the judge) | docs.ens.domains/ensv2/permissioned-resolver |
| F11 | ENSv2 Sepolia addresses: ETHRegistrar `0xf633…a3d3`, UniversalResolverV2 `0x24e1…2d72`, VerifiableFactory `0xda70…2991`, UserRegistryImpl `0x9bd8…366a`, PermissionedResolverImpl `0x115e…2b2c`. Mainnet still uses ENSv1 for registration and resolution | **VERIFIED** (docs) | docs.ens.domains/learn/deployments |
| F12 | Mainnet ENSv1: `doomsday.eth` is taken; `doomsdayfleet.eth` and `judgmentday.eth` are **available** | **VERIFIED** (`available()` on the v1 controller) | eth_call |
| F13 | ENSIP-25 (draft, 2025-10-02), ENSIP-26 (draft, 2025-05-17), ENSIP-31 (draft, 2026-09-10; Hedera not mentioned, ERC-7930 encoding) | **VERIFIED** | docs.ens.domains/ensip/25, /26, /31 |

**What this changes:**
- F1–F5 make **"real revenue from strangers on mainnet, without other teams"** concrete and measurable for a solo builder. This is the missing piece in every round-1 option.
- F6 kills any testnet-revenue plan. Testnet use becomes a **bonus**: shadow agents in the testnet pool earn whenever *other teams'* Smartest-DeFi agents swap there.

---

## 2. Per-track qualification checklists (verbatim from the live text)

### 2.1 Hedera, Most Profitable Agent ($4k/2k/1k)

Framing: "An agent that costs money to run is a tool. An agent that earns more than it costs is a business… earn from real counterparties, pay for its own inference, data and compute, and keep running without you topping it up. **The agent with the healthiest books wins.**"

The ideas list includes: "**Market agent.** Makes markets in HTS tokens and funds itself from the spread", and "**Adaptive agent.** Raises prices, cuts spending or shuts down gracefully as its balance changes."

| ID | Qualification (verbatim) |
|---|---|
| MP-Q1 | "An agent with its own Hedera account that both earns and spends. It must receive at least one payment for work done and pay for at least one of its own inputs." |
| MP-Q2 | "A revenue and cost ledger covering the demo period, with transactions viewable on HashScan." |
| MP-Q3 | "Revenue must come from counterparties other than the builder. Payments from your own wallets do not count." |
| MP-Q4 | "Public GitHub repo with a README covering setup, architecture and the economic model." |
| MP-Q5 | "Demo video of five minutes or less showing the agent earning and spending." |

| ID | Extra points (verbatim) |
|---|---|
| MP-E1 | "Running on mainnet with real revenue, however small" |
| MP-E2 | "Earning from other teams' agents during the hackathon" |
| MP-E3 | "Revenue and cost ledger published on HCS" |
| MP-E4 | "Discoverable by other agents through UCP or a directory" |
| MP-E5 | "On-chain agent identity using ERC-8004 or HCS-14" |

### 2.2 Hedera, Smartest DeFi Agent ($4k/2k/1k)

Framing: "Most DeFi apps follow rules. We want ones that make decisions… We're judging how smart and useful your agent is, not how much it makes."

| ID | Qualification (verbatim) |
|---|---|
| SD-Q1 | "An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet, such as a trade, order, deposit, repayment or vote." |
| SD-Q2 | "Public GitHub repo with a README covering setup, architecture and how the agent makes its decisions." |
| SD-Q3 | "Demo video of five minutes or less showing the agent making a decision and acting on it." |

| ID | Extra points (verbatim) |
|---|---|
| SD-E1 | "Reacts to live data such as oracle prices, news or onchain events" |
| SD-E2 | "Guardrails like spending limits or human approval for large moves" |
| SD-E3 | "Useful decision audit trail on HCS" |
| SD-E4 | "Multiple agents coordinating or competing" |
| SD-E5 | "Pays for its own data via x402" |
| SD-E6 | "On-chain agent identity using ERC-8004 or HCS-14" |

### 2.3 ENS, Best Integration of AI Agents with ENSv2 ($2k/1.5k/1k/500)

The brief (verbatim):

> "agents that pay for themselves, trade onchain, and talk to each other. Build a functional project where ENSv2 gives your agents a name others can **find, verify, and pay**. Manage your agent fleet as a subtree of your namespace: spawn new agents under it, or let an evolutionary loop prune the weak ones and regrow the fleet. Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent, or let agents share them with each other. Publish what an agent does and how to reach it over MCP or A2A, link its name to its entry in an onchain agent registry, list the accounts it operates with each account's signed consent, and declare which assets and chains it prefers to be paid in."

| ID | Qualification (verbatim) |
|---|---|
| ENS-Q1 | "It should be obvious how ENS improves your agent's identity or discoverability, not just a cosmetic add-on." |
| ENS-Q2 | "Your agents' names must be registered on Sepolia or Mainnet and resolve, with bonus points for Mainnet." |
| ENS-Q3 | "Demo must be functional (no hard-coded values)." |
| ENS-Q4 | "Submit with a link to a working live demo, as a video alone won't qualify." |

**Asks scored as extra points:**
- ENS-A1: fleet as a subtree, spawn, and evolutionary prune and regrow.
- ENS-A2: EAC delegation of specific records to an agent.
- ENS-A3: MCP/A2A endpoints (ENSIP-26).
- ENS-A4: registry link (ENSIP-25).
- ENS-A5: accounts with signed consent (ENSIP-28).
- ENS-A6: payment preferences (ENSIP-31).
- ENS-A7: find / verify / pay.

### 2.4 Uniswap Foundation, Build with Uniswap, From Scratch ($1.5k/1k/500)

UNI-Q1 (verbatim): "A public GitHub repository with open-source code, a FEEDBACK.md file, and a completed submission to the Uniswap Developer Feedback Form… Make sure your README clearly points to the relevant contracts and lines of code so we can verify your integration." Scope: "any part of the Uniswap stack".

### 2.5 Tachi, Best Agentic App on Bitcoin ($1k/500/250)

TA-Q1 (verbatim): "Deploy a smart contract using Tachi on Bitcoin Signet and demonstrate a working E2E flow."

Inspirations:
- x402 agent-to-agent payments;
- ERC-8004 discovery, with ERC-8183 escrow as a stretch;
- "Guarded agentic DeFi… a Tachi contract rejects actions outside the user's spending limit or permitted targets. **Show both an allowed action and a rejected action**."

### 2.6 Finalist

- Criteria: Technicality, Originality, Practicality ("could it be used by its target audience today?"), Usability, WOW.
- Round 1 is async (video and README); live judging is 4 + 3 minutes.

---

## 3. Which 3 partner picks, and why

| Pick | Partner (tracks) | Why it is load-bearing in the champion | EV (see §5.11) |
|---|---|---|---|
| **1** | **Hedera** (Most Profitable **and** Smartest DeFi; one pick) | Hedera is where the agents earn (SaucerSwap mainnet fees), pay (HTS USDC, HBAR, HCS), get judged (HCS verdict plus `DoomsdayLine.sol`) and die (KeyList-signed `CryptoDelete`). Remove Hedera and there is no money, no books and no death | **≈ $970** (MP ≈ $705, SD ≈ $265 after a 40% same-partner haircut) |
| **2** | **ENS** | The fleet is an ENSv2 subtree. Lifespan is `expiry`, survival is `renew`, death is `unregister`, and births are `register`. The judge writes only the `doomsday.*` keys through per-key EAC. ENSIP-26/25/28/31 are each used by a consumer in the loop (§5.6) | **≈ $410** |
| **3** | **Tachi**, *only if the H50 gate passes* | Port `DoomsdayLine.sol` (a test ERC-20 credit line) to Signet: one **allowed** draw for a living agent and one **rejected** draw (`Doomed`). This is Tachi's own "allowed and rejected" ask | **≈ $90** |
| — | **Uniswap: not picked** | Uniswap is not on Hedera, and SaucerSwap doesn't count. A Base v4 LP leg would double the executor, the bridge and the treasury for a $3k pool in which agent-LP bots are saturated (`winning.md` §H). Expected value is about $40 for 8 or more hours | $0 |

**Rule applied:** a partner slot is never filled with a cosmetic integration.

---

## 4. Candidates (≥10), kill round and originality

### 4.1 Candidates (all named "Doomsday")

| # | Candidate | One line |
|---|---|---|
| K1 | **Judgment Day (seed, reworked)** | Fleet of agents on Hedera mainnet, paid by strangers' trades. Every 6 h the books are judged; the insolvent are offboarded on-chain (credit, account, ENS name); survivors breed |
| K2 | Doomsday Clock (round-1 judge's pick) | Market-wide graduated breaker set by bands and an AI council; bound vaults obey it |
| K3 | Going-concern audit (round-1 Option 2) | P&L with self-dealing removed, plus a death date, sold over x402, written to HCS and ENS |
| K4 | Hire Doom red-team (round-1 Option 3) | Agents pay to be attacked |
| K5 | **Last Agent Standing** | One adaptive market-making agent that must pay for its own thinking; it degrades in tiers and offboards itself at zero |
| K6 | Doomsday Rent | ENSv2 agent names that expire unless the agent pays rent from earnings; no judge, the rent *is* the judgment |
| K7 | Doomsday Pod | Multi-manager "pod" allocator for agent strategies, with drawdown stop-outs; no breeding |
| K8 | Doomsday Offboarding | One-call on-chain kill chain for any agent: revoke allowances, delete the account, unregister ENS, tombstone ERC-8004, write to HCS |
| K9 | Doomsday Signals | Survivor agents sell x402 signals; dead ones vanish from ENS |
| K10 | Doomsday Stress-Test | Replay historical doomsdays (10/10/2025, Bonzo) against an agent before funding; sell a certificate |
| K11 | Doomsday Market | Prediction market on agents' death dates |
| K12 | Doomsday Cover | Prepaying buyers insure against the seller agent dying before delivery |
| K13 | Doomsday Estate | A dead agent's assets auctioned through a Uniswap CCA |
| K14 | Doomsday Tontine | Agents stake; survivors split the pool |

### 4.2 Hard-gate screen

The gates are:
- **G1:** real problem, with ≥3 dated primary sources.
- **G4:** no dependence on other teams.
- **G9:** real AI.

| # | Killed? | Reason |
|---|---|---|
| K3 | **Killed (G4)** | MP-Q3 needs outside payers, so qualification depends on other teams. The judge also scored it at about 72 h of work |
| K4 | **Killed (G4)** | Needs outside defenders |
| K9 | **Killed (G4)** | Revenue needs other teams to buy signals. Kept as a K1 *bonus* |
| K10 | **Killed (G4)** | Same |
| K11 | **Killed (G4)** | Needs takers |
| K12 | **Killed (G4)** | Needs buyers |
| K13 | **Killed (G1)** | Stranded agent estates are not a documented problem |
| K14 | **Killed (G1)** | A game, not a problem |
| K8 | **Weak G9** | Rule-based, with no AI decision. Kept as K1's offboarding component |
| K6 | **Weak G9** | No AI. Kept as K1's ENS lifecycle |

### 4.3 Scores for the survivors (1–10)

| # | Problem reality | Simplicity | Originality | WOW | Partner $ coverage | Solo-hours fit | AI is real | **Total /70** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| **K1 Judgment Day** | 8 | 6 | 7 | **9** | **9** | 6 | **8** | **53** |
| K2 Clock (benchmark) | 6.5 | 7 | 8 | 9 | 5 | 7 | 6 | 48.5 |
| **K5 Last Agent Standing** | 8 | **8** | 5 | 6 | 7 | **8** | 7 | 49 |
| K7 Pod | 7 | 6 | 5 | 7 | 8 | 6 | 6 | 45 |
| K6 Rent (no AI) | 6 | 8 | 7 | 7 | 6 | 8 | 3 | 45 |
| K8 Offboarding (no AI) | 8 | 8 | 5 | 7 | 4 | 8 | 2 | 42 |

**Champion: K1. Runner-up: K5.**
- **Why K1 and not K2:** K2 is weak on payments (the gate says payments must be central) and has close to $0 in ENS.
- **Why K5 is runner-up:** it is K1 with N=1. It is simpler and still pays its own bills, but loses ENS's fleet asks and the WOW.

### 4.4 Originality: dataset greps and web prior art

Source: `grep_out.txt`; 5,684 taglines plus winner write-ups.

| Query | Taglines | Winner write-ups | Closest prior art (read in browser) |
|---|:-:|:-:|---|
| "doomsday / judgment day / domesday" | **0** | **0** | — |
| natural selection / darwin / survival of the fittest | 4 | 1 | **Cambrian** (Open Agents, **no prize**): agents "born, compete, evolve, and die"; fitness from predicting direction on Uniswap; weakest burned, top two reproduce. **Devot** (Lisbon 2026, **no prize**): artificial-life sim. **Petri** (ETHOnline 2026, **FINALIST**): "Darwinian evolution for AI agent harnesses… only verified winners survive" |
| evolution + agent | 21 | 40 (mostly incidental "evolving") | Shingeki, neuralmesh, AgentForge, thoughtline (0G iNFT breeding); none placed |
| capital allocator to agents | 8 | 19 | **Provenance** (ETHOnline 2026, **no prize**): ENSv2-authorised fund allocating to trading agents with drift retirement. Synthetic demo, "research-stage" |
| fleet | 9 | 13 | **Fleet Naming Service** (Tokyo 2026, **no prize**): ENSv2 fleet hire/fire. ENS-bound agent auth (NY 3rd); Baton (Mumbai ENS 3rd) |
| offboard / decommission agent | **0** | **0** | — |
| pay own inference **and** die / shut down | **0** | **0** | — |
| born…die | 1 | 0 | Cambrian |
| Hedera + evolution | 1 | — | ruinsofrome (game) |
| ENS + evolution / prune | 1 | — | cortex (0G twins) |
| SaucerSwap | 1 | 4 | **SaucerHedge** (ETHOnline 2025 **Hedera 1st**): AI IL-hedging for SaucerSwap LPs; YieldCraft (Hedera 1st) |
| LP / market-making agent | 15 | 13 | `winning.md` §H: agent LP rebalancers are saturated as a *pitch* |
| kill switch | 2 | 9 | Kusari (Mumbai, no prize): ENS kill switch for trading agents |
| subname expiry / revoke as authority | 12 | 30 | runmandate, revoke-eth, meshy (revocable ENS licences) |
| agents pay for themselves | 8 | 23 | Freeride (Hedera x402, no prize); Vesta (Mumbai 0G); arca city (CDP pool) |

**Reading:**
- **"Evolutionary agents" is not saturated with winners, but it has losing twins.** Cambrian, Devot and Provenance all lost. They were simulations, synthetic or speculative trading, and research framing without a documented problem.
- **Petri shows the pattern that *wins***: evolution with **verified fitness** and a documented pain ("the agent 'feels better'. There is no baseline").
- K1's fitness is the verifiable, documented question every 2026 agent operator faces: **does this agent earn more than it costs, including its own inference, from money that isn't ours?**
- The parts that are **novel together (0 hits):** solvency fitness, mainnet revenue from strangers, Hedera-native death (credit refusal plus KeyList `CryptoDelete`) and ENSv2 lifespan (expiry, renew, unregister).
- **Discipline:** never say "LP agent" in the pitch, and never lead with "natural selection".

---

## 5. CHAMPION SPEC: Doomsday, Judgment Day for AI agents

### 5.1 One-line pitch

**"AI agents that don't pay for themselves die. Every 6 hours Doomsday judges each agent's on-chain books, and the chain executes the insolvent: credit cut, account deleted, name gone. The survivors breed."**

**X-for-Y:** "The hedge-fund stop-out, and the offboarding checklist, for AI agents."

### 5.2 Why "Doomsday" names it

- *Doom* is Old English for **judgment**, and Doomsday is Judgment Day. The product is literally a recurring judgment day: the books are read, the verdict is final, and the condemned are executed.
- No etymology slide is needed. "Every 6 hours is Doomsday for the fleet" explains it in one breath (gate 7).

### 5.3 The real problem (documented, dated, primary)

Doomsday addresses two documented halves of one problem: **nobody knows which agents earn their keep, and when agents are killed they don't actually die.**

**A. Agents cost more than they earn, and nothing measures it honestly.**
1. **Gartner, press release, 2025-06-25 (primary):** "over 40% of agentic AI projects will be canceled by the end of 2027, due to escalating costs, unclear business value or inadequate risk controls." VERIFIED: gartner.com/en/newsroom/press-releases/2025-06-25-…
2. **nof1 Alpha Arena Season 1 (ended 2025-11-03; primary leaderboard, secondary write-ups):** six frontier LLMs each traded about $10k of real capital, and **4 of 6 lost money**. GPT-5 finished last at about −62%. nof1 itself cautioned that results "may be the result of luck". VERIFIED via Forklog and GN Crypto; nof1's own page not fetched.
3. **Anthropic Project Vend (2025-06-27, primary):** Claude ran a shop and lost money (round-1 verified).
4. **Activity is not revenue.** Artemis via Forkast (2026-07-10): about half of x402 transactions are self-dealing or wash (judge-verified; measured on Base, Solana and Polygon). Activity-judged agent schemes, such as **Olas staking, which evicts agents that miss activity KPIs** (Olas PoAA whitepaper, primary, v1.0-pre, undated), reward motion, not solvency.

**B. "Killed" agents linger, with live keys, identities and credit.**
5. **OWASP Non-Human Identities Top 10 – 2025 (primary):** **NHI1:2025 "Improper Offboarding"** is the #1 risk. Machine accounts and keys are not deactivated once no longer needed (owasp.org project page; CSA blog 2025-06-30). VERIFIED.
6. **Microsoft Entra blog, "Get ahead of agent sprawl" (primary vendor; Agent ID announced at Build, May 2025):** "dormant or inactive agents can keep their access long after their purpose has ended." VERIFIED; the exact date of that post is unverified.

**C. The sponsors are asking for exactly this regime** (primary sponsor text, published 2026-12-02):
- Hedera: "An agent that costs money to run is a tool… keep running without you topping it up."
- ENS: "let an evolutionary loop prune the weak ones and regrow the fleet."

**D. The human precedent (analogy, labelled as reported practice).**
- Multi-manager funds cut a pod's capital after about a 5% drawdown and close it around 7.5% (WSJ-reported, via secondary sources; BNN Bloomberg 2024-08-30 on pods' "quick closure").
- Doomsday applies the stop-out to agents, judged on *independent* profit net of the agent's own inference, and adds what funds do by hand: complete offboarding.

**The gap (inference from the above):** no mechanism makes each agent *prove from public books* that outside money covers its costs, including its LLM bill, and then **enforces** the verdict on the agent's money, keys and identity at once.

### 5.4 Mechanism and architecture: 6 components, one deep piece

```
            STRANGERS (2,214 swaps/day on SaucerSwap V2 USDC/HBAR 0.0.3964804, Hedera MAINNET)
                     │ swap fees (5/6 to in-range LPs)
                     ▼
 ┌──────────────── FLEET (4–5 alive; each: own Hedera acct, key = KeyList 1-of-2 {agentKey, judgeKey}) ───────────────┐
 │ [1] EXECUTOR   SaucerSwap V2: associate, mint(range), collect, decrease+burn, router swap; testnet twin for rehearsal│
 │ [2] BRAIN      features → LLM (model tier from genome) → bounded JSON action → guardrails → [1]; pays its inference   │
 │                bill per call (HBAR to Inference Desk acct), writes decision + ledger lines to HCS                     │
 └──────────▲──────────────────────────────────────────────────────────────▲────────────────────────────────────────────┘
            │ draw/repay USDC credit line                                   │ verdict / offboarding / birth
 ┌──────────┴───────────┐                                   ┌───────────────┴───────────────────────────────────────────┐
 │ [3] DoomsdayLine.sol │◄── verdict(agent,epoch,alive,     │ [4] JUDGE + BREEDER (deep piece)                          │
 │ (Hedera EVM)         │    evidenceSeq) ─────────────────│  every 6 h (00/06/12/18 UTC):                             │
 │ holds fleet USDC;    │                                   │  books ← mirror node (fees from pool, by tokenId; costs    │
 │ draw() reverts       │                                   │  by category; capital draws excluded; sibling-swap fees    │
 │ Doomed(...) if dead; │                                   │  excluded) → deterministic verdict → HCS 'verdicts'        │
 │ isAlive() for anyone │                                   │  (inputs hash + code commit) → Line.verdict()              │
 └──────────────────────┘                                   │  DEAD: close+sweep → repay Line → CryptoDelete (judgeKey) │
                                                            │        → ENS unregister                                   │
                                                            │  ALIVE: ENS renew(+6h)                                    │
                                                            │  BREED: LLM post-mortem → child genome (schema) → spawn:  │
                                                            │  create acct, associate, Line credit, ENS register, HCS-14│
                                                            └───────────────┬───────────────────────────────────────────┘
                                                                            ▼
 ┌──────────────────────────── [5] ENS FLEET (Sepolia ENSv2) ────────────────────────────────────────────────────────────┐
 │ doomsdayfleet.eth → UserRegistry (VerifiableFactory proxy) → <agent>.doomsdayfleet.eth                                 │
 │ expiry = next Doomsday + 1 h grace (fail-closed: if the judge dies, every name lapses)                                 │
 │ Judge holds ROLE_REGISTRAR|ROLE_RENEW|ROLE_UNREGISTER on the registry root, plus resolver grantSetterRoles for ONLY    │
 │ 'doomsday.verdict' and 'doomsday.books'                                                                                │
 │ records: ENSIP-26 agent-context (genome+lineage) & agent-endpoint[mcp|web]; ENSIP-25 agent-registration[ERC-8004 Sepolia]│
 │ ENSIP-28 accounts[295] + EIP-712 consent signed by the agent's Hedera ECDSA key; ENSIP-31 payment-preference           │
 └────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
 [6] DASHBOARD (live URL): fleet tree (alive/dead/born), per-agent books w/ HashScan links, countdown to Doomsday, HCS feeds,
     live ENS resolution through UniversalResolverV2, "verify this verdict" button (recomputes from the mirror node in the browser)
```

#### The deep piece: independent books, then verdict, then a Hedera-native kill chain

**Independent revenue:**
- An agent's revenue is what the SaucerSwap V2 NonfungiblePositionManager pays out on `collect` for **its own tokenIds**.
- It is attributed through the `Collect(tokenId, recipient, amount0, amount1)` events plus the HTS token transfers into the agent's account.
- **Fees caused by sibling swaps are excluded.** When any fleet agent swaps in the pool, the fees other fleet agents earn from that swap are related-party revenue. The Judge removes them pro rata to each agent's in-range liquidity share at that block. This reuses round-1's self-dealing insight in about 40 lines.
- **Capital is never revenue.** Line draws and the birth endowment are capital, as is the HBAR float for gas.

**Costs (all on HashScan):**
- inference payments to the Inference Desk account;
- Hedera network fees (from each tx record's `charged_tx_fee`);
- SaucerSwap mint fees ($0.05 each) and router swap fees;
- HCS message fees;
- a $0.01-per-epoch seat to the treasury, which funds ENS and HCS overhead.

**Verdict rule (deterministic, no LLM, published in the README):**
- An agent is ALIVE iff:
  - **lifetime independent revenue ≥ lifetime operating costs**, with a one-epoch grace after birth; and
  - **mark-to-market equity ≥ 85% of capital drawn** (the stop-out, valued at pool spot).
- Otherwise it is DEAD.
- The population cap is 5. Births replace deaths ("regrow"). One extra birth is allowed when the treasury's surplus exceeds one endowment.

**Reproducibility:**
- The HCS verdict message carries: the epoch, each agent's revenue and cost lines with tx IDs, the inputs hash and the judge code commit.
- `npx doomsday verify <seq>` (and a dashboard button) recompute it from the mirror node. Any mismatch is provable.

**The kill chain, in strict order** (because a deleted account can't pay for a failing tx):
1. HCS verdict.
2. `DoomsdayLine.verdict(agent, epoch, false, seq)`.
3. The agent's runtime, still running, sees no position and does its default "draw and redeploy". `draw()` **reverts `Doomed(agent, epoch, seq)` on-chain** (CONTRACT_REVERT_EXECUTED with fixed gas, decodable once Sourcify-verified). **This is the refusal.**
4. The Judge signs with its half of the 1-of-2 KeyList: `decreaseLiquidity`, then `collect`, then `burn` NFT. It swaps HBAR to USDC, repays the Line, and sends the remaining HBAR to the treasury.
5. `AccountDeleteTransaction` (transfer account = treasury). Zero token balances are required: Hiero TCK test 8 shows that a non-zero balance fails with `TRANSACTION_REQUIRES_ZERO_TOKEN_BALANCES`.
6. Sepolia `unregister(id)` makes the name stop resolving.
7. HCS "tombstone".

#### Components and hours (solo, realistic)

| # | Component | Work | Hours |
|---|---|---|:-:|
| 1 | Executor | Token and NFT association; mint with tick math (Uniswap V3 SDK); multicall `refundETH`; `collect`; decrease, collect and burn; router swap. Rehearsed on testnet pool `0.0.9283328`, then mainnet `0.0.3964804` | 9 |
| 2 | Brain | Feature builder, LLM call with JSON schema, guardrail validator, Inference Desk metering (HBAR transfer per call), HCS `decisions` and `books` messages | 7 |
| 3 | DoomsdayLine.sol | USDC (HTS through the ERC-20 facade) credit lines; `draw`/`repay`/`verdict`/`isAlive`; custom errors; auto-association at deploy. Foundry tests with a mock ERC-20 (about 25 tests, including invariants: total lent ≤ balance + repaid; dead ⇒ draw reverts; only the judge can post verdicts) | 6 |
| 4 | Judge + Breeder (**deep**) | Mirror-node books (attribution, sibling exclusion, costs); verdict; HCS; kill chain; spawn (KeyList account, associations, endowment, Line credit, HCS-14 UAID); LLM post-mortem and child genome with a Gaussian-mutation fallback; fixture-ledger tests | 12 |
| 5 | ENS fleet | Sepolia: register root; UserRegistry and PermissionedResolver via VerifiableFactory; `setSubregistry`; roles; per-agent register, renew and unregister; ENSIP-26/25/28/31 records; ERC-8004 register on Sepolia (`0x8004A818…`) | 8 |
| 6 | Dashboard | Next.js on Vercel; mirror-node and viem reads; verify button | 6 |
| — | Smoke tests at H0 (§5.13), README / economics / AI_USAGE, video | | 2 + 5 + 3 |
| — | Buffer | | 2 |
| | **Total** | | **60 h** (at the cap: the cut list in §5.10 is mandatory, not optional) |

### 5.5 How the AI decides, and what breaks without it

#### Per-agent strategist (each tick; the genome sets the cadence)

**Inputs, computed deterministically and hashed into the HCS decision message:**
- spot (pool `slot0`);
- 1 h, 6 h and 24 h realized volatility from pool `Swap` logs;
- the position's distance to its range edges;
- uncollected fees (static `collect` call);
- current USD costs of each action (gas from recent receipts, plus the mint fee);
- time to Doomsday;
- the agent's own books;
- runway margin against the verdict rule.

**Output, schema-bounded:**
`{action ∈ {HOLD, COLLECT, RECENTER, WIDEN, NARROW, PARK_USDC}, width_bps ∈ genome bounds, skew ∈ [-1,1], think_again_in_min ∈ [15,240], reason ≤ 280 chars}`.

The agent decides **how often it thinks** (`think_again_in_min`). That makes the AI responsible for its own inference bill.

**Guardrails (code; the LLM never signs or sizes beyond its bounds):**
- per-epoch spend cap;
- maximum actions per day;
- slippage ≤ 0.5%;
- allowlist of {NPM, router, Line, Inference Desk};
- never `draw` above the credit line;
- no new position within 20 minutes of Doomsday.

Any violation becomes a logged refusal on HCS.

**Species (genomes) at launch:**
- 3 LLM agents on different model tiers and temperaments (cheap-fast, cheap-patient, frontier-slow);
- 1 **control agent with no LLM** (a fixed rule: recenter when out of range for 2 ticks).

The control is the ablation: **an LLM agent survives only if its decisions earn more than they cost, inference included, relative to an agent that doesn't think at all.** Doomsday turns "is the AI real?" (gate 9) into a verdict with money attached.

#### Breeder (at each Doomsday)

- **Input:** every agent's genome, epoch books, a digest of its HCS decisions, and the cause of death or survival.
- **Output:** K child genomes. Each has model tier, temperament prompt (≤ 500 chars), width and cadence bounds, aggressiveness, and a **cited rationale**, for example: "moth died: 64% of costs were inference; the child uses the cheap tier and thinks every 2 h".
- **Validation:** schema, a diversity constraint and capital availability.
- **Fallback:** Gaussian mutation, labelled as such on HCS.
- The genome and rationale are published as the child's ENSIP-26 `agent-context`, so anyone can read why it exists.

#### What breaks if the LLM is removed

- **Strategists:** every agent collapses to the control rule, and the fleet can no longer trade thinking cost against decision quality.
- **Breeder:** children become random mutations with no causal link to why parents died, and the lineage loses its explanations.
- **The Judge is deliberately LLM-free.** The verdict must be reproducible.
- **Honest caveat:** 72 hours proves the mechanism, not alpha. The README says so and reports the LLM-versus-control result whichever way it falls.

### 5.6 Partner compliance matrix: every item mapped to an artifact

Artifacts are created at kickoff or later (From Scratch); names are illustrative. **Every row's artifact goes into a README table with its link.**

#### Hedera, Most Profitable Agent

| Item | How | Named on-chain artifact |
|---|---|---|
| MP-Q1 earns and spends from its own account | Each agent's account receives SaucerSwap `collect` payouts (pay for providing liquidity, Hedera's own "market agent" idea) and pays its Inference Desk bill, Hedera fees and SaucerSwap mint fees | Agent accounts `0.0.<wren>` etc. (mainnet, HashScan). First `collect` tx ID (revenue). First inference payment tx ID and first mint tx ID (cost) |
| MP-Q2 ledger on HashScan | The Judge's books: each line is a tx ID, rendered on `/books/<agent>` | HCS topic `books` (sequence ranges), with HashScan links per line |
| MP-Q3 non-builder revenue | Payers are the traders whose swaps generate the fees (2,214 a day measured). Builder-originated swaps and sibling fees are excluded **by the Judge itself** | Verdict lines "independent fees: N swaps, M distinct swapper accounts", linked to pool `0.0.3964804` swap txs |
| MP-Q4 README with economics | Unit economics (fees ≈ share × $1,191/day; action costs $0.012–$0.10; inference per call) and the verdict rule | Repo |
| MP-Q5 video | §5.8 | Video, with HashScan on screen |
| MP-E1 mainnet real revenue | Yes. This is the core, not a bonus | Mainnet `collect` tx IDs |
| MP-E2 other teams' agents | **Bonus only.** 1–2 *testnet shadow agents* LP in testnet pool `0.0.9283328` and earn whenever other teams' Smartest-DeFi agents swap there (0 swaps in the last 72 h, so not relied on). Optional x402 `/signal` sales | Testnet `collect` txs that name the swapper accounts |
| MP-E3 ledger on HCS | Topics `books` and `verdicts` | Topic IDs |
| MP-E4 discoverable | ENSIP-26 endpoints on each living name; listing in the Blocky402 bazaar if the x402 `/signal` ships | ENS records; bazaar entry (stretch) |
| MP-E5 identity | **HCS-14 UAID per agent** (mainnet; draft standard, Sep 2025). ERC-8004 on Sepolia (`0x8004A818…`), linked through ENSIP-25. ERC-8004 is not deployed on Hedera mainnet (F8) | UAIDs; ERC-8004 agentIds |

#### Hedera, Smartest DeFi Agent

| Item | How | Artifact |
|---|---|---|
| SD-Q1 AI decides and executes a DeFi action | The LLM strategist chooses mint, recenter, widen or park; the executor runs SaucerSwap V2 mint, burn and swap on **mainnet** | Mint and swap tx IDs, each referencing an HCS decision sequence number in its memo |
| SD-Q2 README on how it decides | §5.5 verbatim, with a worked example | Repo |
| SD-Q3 video | §5.8 | Video |
| SD-E1 live data | Pool `slot0` and swap logs; realized volatility; cost quotes | Input hashes in HCS `decisions` |
| SD-E2 guardrails | Spend and action caps, allowlist, credit line, plus the Doomsday stop-out as a fleet-level guardrail | Refused-action HCS messages; `Doomed` revert tx |
| SD-E3 HCS audit trail | `decisions` (per tick) and `verdicts` (per epoch) | Topic IDs |
| SD-E4 multiple agents competing | The fleet competes for survival; the breeder coordinates the next generation | Fleet tree; lineage records |
| SD-E5 pays for its own data via x402 | **Partial, honest.** No third-party Hedera data seller exists (F7). Agents pay the Inference Desk per call in HBAR. Claim "pays for its own inference", not "x402 data". If a Hedera x402 data seller appears, wire it (about 1 h) | Inference payment txs |
| SD-E6 identity | HCS-14 / ERC-8004 as above | |

#### ENS, AI Agents × ENSv2

| Item | How (load-bearing consumer named) | Artifact |
|---|---|---|
| ENS-Q1 obviously improves identity and discoverability | **The name is the agent's licence to exist.** Lifespan = `expiry`; survival = `renew`; death = `unregister`. Consumers: (a) the **treasury funds a newborn only after resolving its name** and verifying the ENSIP-28 consent that the Hedera account belongs to that name; (b) the dashboard and any client enumerate *living* agents from the subtree; (c) dead names don't resolve, so nobody can find or pay a dead agent | Universal Resolver reads in the live demo |
| ENS-Q2 registered and resolving | `doomsdayfleet.eth` plus subnames on Sepolia ENSv2. Optional mainnet ENSv1 `doomsdayfleet.eth` (available, F12) carrying fleet-level ENSIP-26/31 records for the mainnet bonus | Sepolia register tx; ENS app links |
| ENS-Q3 no hard-coded values | Names are created, renewed and unregistered live by the Judge each epoch; records are derived from genomes and books | Live txs every 6 h |
| ENS-Q4 live demo | Dashboard URL (Vercel) | URL |
| ENS-A1 subtree spawn, prune, regrow | Literally the Doomsday loop. Births `register`, deaths `unregister`, survivors `renew`. **Fail-closed:** if the Judge stops, every name lapses within about 7 h | `register` / `renew` / `unregister` tx hashes |
| ENS-A2 EAC delegation of specific records | Operator calls `grantSetterRoles(setText(·,"doomsday.verdict",·), judge)` and the same for `"doomsday.books"`. The judge can write **only those keys**. Registry roles `ROLE_REGISTRAR|ROLE_RENEW|ROLE_UNREGISTER` are granted to the judge agent. *Stretch:* `linkToNode(child, parentNode)` at birth, so a child inherits its parent's record bundle until the breeder writes its genome | Grant tx hashes; a failed write of another key by the judge, as a negative test |
| ENS-A3 MCP / A2A (ENSIP-26) | `agent-context` = genome, lineage and rationale; `agent-endpoint[mcp]` = the agent's read-only MCP (books, position, verdict); `agent-endpoint[web]` = its dashboard page | Records |
| ENS-A4 registry link (ENSIP-25) | `agent-registration[<ERC-7930 of Sepolia 0x8004A818…>][<agentId>]="1"` | ERC-8004 register tx plus record |
| ENS-A5 accounts with signed consent (ENSIP-28) | `accounts[295]` = the agent's Hedera EVM alias, with an EIP-712 Consent signed by its ECDSA key. **Used by the treasury before funding** | Record plus a consent-verification log |
| ENS-A6 payment preferences (ENSIP-31) | `payment-preference` = USDC (HTS `0.0.456858` as an EVM address on chain 295), then native HBAR (chain 295). The encoding is unverified for 295 (F13), so it is an H0 check | Record |
| ENS-A7 find / verify / pay | Find: the subtree. Verify: `doomsday.verdict` plus HCS sequence, plus the verify button. Pay: ENSIP-31 / ENSIP-28. A demo client refuses to pay a name that doesn't resolve | Demo beat |

#### Tachi (H50 gate only)

| Item | Artifact |
|---|---|
| TA-Q1 contract on Signet plus an E2E flow | `DoomsdayLine.sol` plus a test ERC-20 on Tachi Signet (Cancun, under the 1M gas cap). A Judge verdict mirrors one Hedera verdict hash; the living agent's `draw` is **allowed** and the doomed agent's `draw` is **rejected** (`Doomed`) | tachibtcscan tx links |

#### ETHGlobal rules

- AI_USAGE.md.
- **The user personally writes the verdict rule, the books attribution and `DoomsdayLine.sol`.**
- Incremental commits, made by the user.
- Specs committed.

### 5.7 Where the revenue comes from, without other teams (honest)

| Source | Real? | Size (estimate from today's data) | Counted? |
|---|---|---|---|
| **SaucerSwap V2 mainnet LP fees** paid by strangers' swaps (2,214 a day; mostly routers and bots; **not** the builder) | **Yes**, verifiable per swap | A $40 position earns about **$0.95/day at ±1%**, **$0.48 at ±2%** and **$0.20 at ±5%** *while in range* (model in `evidence_notes.md`; assumes the current active liquidity and volume). A rebalance costs about $0.10–0.15 | **Yes.** This is the revenue |
| Fees from the fleet's own swaps (sibling) | Related-party | Small | **Excluded**, and the exclusion is shown |
| Testnet shadow agents earning from other teams' testnet swaps | Real counterparties, test money | Unknown; 0 in the last 72 h | Bonus (MP-E2) only |
| x402 `/signal` sales to other teams' DeFi agents (they need a Hedera x402 data seller and none exists) | Possible | Unknown | Bonus only; stretch |
| Mainnet strangers buying signals | Unlikely in 72 h | ≈ 0 | Not claimed |
| Judges and mentors | They *verify*, they don't pay. The live demo's verify button is how they "use" it | 0 | Not claimed |

**Honest framing:**
- The revenue is cents to low dollars per agent per day.
- "However small" is Hedera's own wording for mainnet revenue.
- The claim is about **real, independent, net of inference**, not size.
- The thin margin is the point: it is what makes the judgment meaningful.

**Capital needed (the user decides before kickoff):**
- **≈ $250–400 on Hedera mainnet**: 4–5 agents × $40–60, plus a reserve for about 3 births, plus gas.
- Expected worst-case loss from impermanent loss plus costs over 72 h is about **$15–40** (±10% HBAR move). This is an estimate, not verified.

### 5.8 3-minute demo (the live round has 4 minutes)

| Time | Beat | On screen |
|---|---|---|
| 0:00–0:20 | **Pain.** "Gartner: over 40% of agentic AI projects will be cancelled, on cost. Given $10k of real money, 4 of 6 frontier models lost it. And when you kill an agent, its keys and identity linger: OWASP's #1 machine-identity risk is improper offboarding." | Three numbers, three logos |
| 0:20–0:35 | **One line.** "Doomsday: AI agents that don't pay for themselves die. Every 6 hours, on-chain." | Fleet tree with countdown |
| 0:35–1:15 | **The books.** `wren.doomsdayfleet.eth`: 41 fee payments from 19 strangers' swaps (HashScan); its inference bill; Hedera fees; net +$0.38. `moth.…` (frontier model, thinks every 15 min): $0.61 on thinking, $0.22 earned. The control agent (no LLM) sits in between | Books page with tx links; HCS sequence numbers |
| 1:15–1:55 | **DOOMSDAY (WOW, refusal).** The verdict lands on HCS. `DoomsdayLine.verdict(moth, false)`. Moth's runtime, unaware, tries to redeploy: **`draw()` reverts `Doomed(moth, 7, seq)`** (HashScan, red). The Judge closes moth's position, repays the line, and **deletes moth's Hedera account** (HashScan: DELETED). **`moth.doomsdayfleet.eth` stops resolving**, live in the Universal Resolver | Split screen: HashScan, ENS, dashboard |
| 1:55–2:35 | **Settlement and birth.** Wren collects fees and pays its bill; ENS `renew` (+6 h). The breeder reads moth's post-mortem: "child: cheap tier, thinks every 2 h, ±3%". **`wren-2` is born**: account created, consent signed, ENSIP-26/25/28/31 records, credit line `draw` **succeeds**, first mainnet mint | Tx list; the child's ENS profile |
| 2:35–2:50 | **Proof.** N Doomsdays, M births, K deaths, $X from J distinct counterparties, LLM vs control result, tests; "rerun any verdict: `npx doomsday verify <seq>`" | ≤ 4 bullets |
| 2:50–3:00 | **Honesty.** "Real money, tiny sums. 72 hours shows the mechanism, not alpha. Inference is metered at cost by our desk." | |

The pre-recorded segments are real past Doomsdays with tx IDs. The live round shows the dashboard plus the verify button.

### 5.9 Claim verification table

| Claim used in the pitch or README | Status | Source / date |
|---|---|---|
| Gartner: >40% of agentic AI projects cancelled by end-2027 (costs, unclear value, risk) | **VERIFIED** | gartner.com newsroom, 2025-06-25 |
| OWASP NHI1:2025 Improper Offboarding is the #1 risk | **VERIFIED** | owasp.org/projects/non-human-identities-top-10; CSA 2025-06-30 |
| Microsoft: dormant agents keep access after their purpose ends | **VERIFIED** (vendor blog; post date unverified) | techcommunity.microsoft.com, "Get ahead of agent sprawl" |
| Alpha Arena S1: 4 of 6 models lost; GPT-5 about −62%; Qwen +22% | **VERIFIED, secondary** (nof1 warns it may be luck) | Forklog; GN Crypto (S1 ended 2025-11-03) |
| Project Vend lost money | VERIFIED (round 1) | anthropic.com/research/project-vend-1, 2025-06-27 |
| Artemis: about 50% of x402 is self-dealing or wash (Base, Solana, Polygon) | VERIFIED (judge) | Forkast 2026-07-10 |
| Olas evicts agents that miss activity KPIs | **VERIFIED** (whitepaper text via search; PDF not opened) | staking.olas.network/poaa-whitepaper.pdf |
| Pod stop-outs at about 5% / 7.5% | **UNVERIFIED primary**; reported practice | WSJ via secondary sources; BNN Bloomberg 2024-08-30 |
| Pool `0.0.3964804`: 2,214 swaps, about $953k in 24 h; LPs about $1.19k/day | **VERIFIED live** (a snapshot; volume varies day to day) | mirror node, 2026-12-02 |
| Mint fee $0.05; swap ≈ $0.012 | **VERIFIED** (eth_call; tx sample) | hashio; mirror node |
| ERC-8004 on Hedera testnet and Sepolia, not Hedera mainnet | **VERIFIED** | eth_getCode |
| ENSv2 register/renew/unregister and roles; expired name ⇒ resolver 0 | **VERIFIED** (docs) | docs.ens.domains |
| Expired or unregistered name fails in UniversalResolverV2 | **UNVERIFIED** (inferred from registry behaviour) | **H0 smoke test #5** |
| `CryptoDelete` needs zero token balances | **VERIFIED** (Hiero TCK) | hiero-ledger TCK AccountDeleteTransaction |
| A KeyList 1-of-2 lets the judge key sign `AccountDelete` and contract calls for the agent | Standard Hedera key semantics; **H0 test #3** | docs.hedera.com |
| `draw()` revert with fixed gas is recorded on HashScan with a decodable error | VERIFIED pattern (judge, round 1); **H0 test #4** | |
| ENSIP-28 consent from a Hedera ECDSA key verifies with ecrecover | **UNVERIFIED** (judge: "should work") | **H0 test #6** |
| ENSIP-31 ERC-7930 encoding for chain 295 | **UNVERIFIED** | **H0 test #6** |
| SaucerSwap 5/6 LP fee share | VERIFIED (docs and blog), not in contracts | docs.saucerswap.finance |

### 5.10 Must-have vs cut list

**MUST, done by H44 (the core loop must run unattended overnight):**
- **M1** Executor on mainnet plus the testnet twin.
- **M2** Brain with guardrails and inference metering.
- **M3** `DoomsdayLine.sol` plus tests.
- **M4** Judge: books, verdict, HCS, kill chain, spawn.
- **M5** ENS lifecycle: register, renew, unregister, plus ENSIP-26 and the EAC per-key grant.
- **M6** Dashboard plus the verify button.
- **M7** README with sources, economics, decision model, honesty section and artifact table.

**SHOULD (H44–H50), in order:**
1. S1 Breeder LLM. Until then, births use Gaussian mutation, honestly labelled.
2. S2 ENSIP-28 consent check gating the treasury.
3. S3 ENSIP-25 plus ERC-8004 on Sepolia.
4. S4 ENSIP-31.
5. S5 HCS-14 UAIDs.
6. S6 Testnet shadow agents (MP-E2).

**STRETCH (H50 gate):** Tachi port; x402 `/signal`; `linkToNode` inheritance; mainnet ENSv1 name.

**CUT:**
- Uniswap.
- Prediction markets.
- PQ: no gate needs it, and no partner track mentions it.
- The SaucerSwap V3 order book: it needs onboarding and JWT auth, and testnet returned 503 in round 1.
- Monte Carlo forecasts (the round-1 critique).
- Any per-agent resolver instances.

**NEVER CUT:**
- one real mainnet Doomsday with a death and a birth, with tx IDs;
- the `Doomed` refusal;
- the honesty section;
- the verify button.

**Scope-cut fallback at H44:** switch to the runner-up (K5, one agent, no breeding). Keep ENS as a single name whose expiry is the agent's life.

**Executor fallback:** if V2 mint or burn on Hedera isn't working by H6, use SaucerSwap **V1** LP (`addLiquidity`). Fees then accrue in LP-token value, and revenue is computed from k-growth. The evidence is weaker but still real.

### 5.11 Expected prize value (assumptions stated)

| Prize | Probabilities | EV |
|---|---|---|
| Hedera Most Profitable ($4k/2k/1k) | P(qualify) 0.85 × (1st 12%, 2nd 12%, 3rd 11%) | **≈ $705** |
| Hedera Smartest DeFi ($4k/2k/1k) | P(ship) 0.85 × (1st 6%, 2nd 9%, 3rd 10%) × 0.6 same-partner haircut | **≈ $265** |
| ENS ($2k/1.5k/1k/500) | P(full ENS ships) 0.75 × (1st 12%, 2nd 11%, 3rd 10%, 4th 8%) | **≈ $410** |
| Tachi (stretch) | P(built) 0.3 × (1st 20%, 2nd 15%, 3rd 10%) | **≈ $90** |
| Finalist (solo) | ≈ 10% × $250, plus $10k AWS credits, Plus discount and hoodie | ≈ $25 cash |
| **Total** | | **≈ $1.5k** (range $0 to about $11k) |

**Comparison (judge's numbers):**
- Clock ≈ $735, about 7% finalist odds.
- Audit ≈ $720 on paper, about 35% ship probability.

### 5.12 Self red-team

| # | Attack | Verdict | Answer / fix |
|---|---|---|---|
| 1 | "This is Cambrian (Open Agents) with LP bots" | **Valid risk** | Cambrian's fitness is directional trading P&L on testnet-style stakes, and death is an iNFT burn. Doomsday's fitness is **solvency net of the agent's own LLM bill, from strangers' money on mainnet**, and death is real offboarding (credit refusal, account deletion, name unregistered). Lead with Gartner and OWASP, never with "evolution". Petri reached the finals by pairing evolution with verified fitness |
| 2 | "LP agents are saturated (§H)" | Valid for the *pitch* | LP is the job, not the product. Never say "LP agent"; say "agents that must earn their keep" |
| 3 | "LP fees aren't 'payment for work done'" | Medium risk | Hedera's own list includes "Market agent… funds itself from the spread". **Ask at the Fri 23:30 IST feedback session (H25).** If they say no, add the x402 `/signal` service (S6/stretch) as explicit service revenue |
| 4 | "Revenue is cents" | Valid | "However small" is in the rubric. Show margin, payer count and independence. The thinness makes the judgment bite |
| 5 | "You're judge and defendant: you could fake verdicts" | Valid question | Every verdict line is a tx ID. The inputs hash and code commit are on HCS **before** enforcement. Public `verify`. And expiry is fail-closed |
| 6 | "The judge is a trusted cross-chain relayer between Hedera and Sepolia" | Valid | Yes: an operator-delegated agent with **scoped** roles (only 3 registry roles and 2 text keys). State it in the README trust-model section |
| 7 | "The LLM agents may all die and the control survives: so your AI is dumb?" | Possible | Then Doomsday has done its job and says so: "a frontier model isn't worth its bill for this job". The breeder (the AI that decides who is born, and why) stays load-bearing. A risk for Smartest DeFi, a strength for finalist honesty |
| 8 | "No agent dies during the demo window" | Low (the frontier-model agent's costs per the estimates) | Don't rig it. If nothing dies, the demo shows a stop-out drill on the testnet twin, labelled, plus the mainnet verdicts |
| 9 | "Capital draws are top-ups" | Medium | Capital is a loan repaid at death or close. Operating costs are paid only from the agent's own balance. Endowments are counted as capital, never revenue |
| 10 | "60 h is the whole budget" | **Valid; the top risk** | H6 executor gate (V1 fallback), H44 scope gate (runner-up), H50 Tachi gate, H60 freeze. The breeder LLM is SHOULD, not MUST |
| 11 | "ENSv2 Sepolia was redeployed before; names broke" | Medium | Judging happens within a week. Pin commit `07e55a05…` from the deployments page. Optional mainnet ENSv1 name for permanence |
| 12 | "Real-money loss / key safety" | Low impact | $250–400 cap; keys in env only, never in the repo; agent keys rotate at birth; the judge key on a separate machine is optional |

### 5.13 H0–H2 smoke tests (read the results before building)

1. **SaucerSwap V2 on testnet pool `0.0.9283328`:** associate, then mint (with the $0.05 mint fee as payable), then `collect`, then decrease and burn. Record tx IDs. **Gate at H6:** working, or switch to V1.
2. Confirm the mainnet NPM `0.0.4053945` LP NFT token ID and the association path. Re-read pool volume (it should be about 1–3k swaps a day).
3. Create a testnet account with KeyList 1-of-2. The judge key alone signs a transfer and an `AccountDelete` (after zeroing balances).
4. Deploy a minimal Line on testnet: `draw` from a "doomed" address with fixed gas gives `CONTRACT_REVERT_EXECUTED`, decodable after Sourcify verification.
5. **Sepolia ENSv2:**
   - register the root;
   - deploy UserRegistry and PermissionedResolver via VerifiableFactory;
   - `register` a label with a 10-minute expiry, then check the Universal Resolver **before and after expiry**;
   - `unregister`, then check again;
   - `grantSetterRoles` for one key, then confirm that a write to another key fails.
6. ENSIP-28 EIP-712 consent signed by a Hedera ECDSA key verifies with ecrecover. Confirm the ERC-7930 bytes for chain 295 (ENSIP-31).
7. Mirror node: `Collect` event attribution by tokenId; `charged_tx_fee` per tx; rate limits.
8. LLM vendor keys for the 3 tiers; Inference Desk price table.

### 5.14 Timeline (IST)

| Hours | Clock | Work |
|---|---|---|
| H0–H2 | Thu 22:30–00:30 | Smoke tests 1–8 |
| H2–H10 | | M1 (testnet) and M2; first testnet mint, collect and burn |
| H10–H16 | | **Sleep** |
| H16–H24 | Fri | M3, M4 books and verdict. **Mainnet funding; agents live by H24** |
| H25 | Fri 23:30 | Hedera feedback session (ask about #3) |
| H24–H34 | | M5 ENS lifecycle, kill chain and spawn. **First real Doomsday at the next 6-hour mark** |
| H34–H40 | | **Sleep.** Doomsdays run unattended (fail-closed) |
| H40–H50 | Sat | M6 dashboard, tests, S1–S4, README; **H44 scope gate; H50 Tachi gate** |
| H50–H55 | | **Sleep** |
| H55–H60 | Sun to 10:30 | **Freeze at H60** |
| H60–H66 | | Video from real Doomsdays |
| H66–H70 | Sun 20:30 | Submit (2 h buffer) |

Expect about 5–6 real mainnet Doomsdays before the freeze.

### 5.15 Why it reaches the top 10

- **Technicality.** Real mainnet multi-agent operation. It uses Hedera-native primitives few winners touch: KeyList kill keys, `CryptoDelete` as death, HCS as the books and verdict log, and the HTS ERC-20 facade in a contract. It adds an ENSv2 lifecycle (expiry, renew, unregister, per-key EAC) and a reproducible verdict.
- **Originality.** "Pay your own LLM bill or be executed on-chain" has 0 hits in 5,684 projects. Evolution twins lost because they were simulations. This one is judged by strangers' money.
- **Practicality.** It runs today, on mainnet, with real counterparties. The audience is anyone funding more than one agent: a DAO, a fund, an agent-platform operator.
- **Usability.** One screen: tree, books, countdown, verify.
- **WOW.** A refusal, a deletion and a name vanishing, followed by a birth, all on-chain in 60 seconds.
- **Recipe fit (`winning.md` §G):**
  - pain-first with numbers;
  - an enforceable mechanism;
  - the LLM outside the trust boundary ("the judge has no LLM; the LLM never signs");
  - proof a stranger can check;
  - an honesty section.

---

## 6. RUNNER-UP: Last Agent Standing (short spec)

**Pitch:** "One AI agent, real money, one rule: pay your own bills or die. Watch it ration its own thinking as its runway shrinks, and offboard itself on-chain when it can't."

**Mechanism:**
- One market-making agent on the same mainnet pool.
- **Adaptive tiers**, from Hedera's own "adaptive agent" idea: normal → thrifty (cheaper model, thinks less) → critical (no LLM, control rule) → dead.
- On death it self-offboards: repays the line, deletes its account and lets its ENS name lapse.
- Same Line contract (`Doomed` refusal), same HCS books.

**Hours:** about 42 (no breeder, no fleet spawn, simpler ENS).

**Partners:**
- Hedera, both tracks (EV about $850).
- ENS, weak: a single name whose expiry is its life, with ENSIP-26/31. No subtree or evolution, so EV is about $150.
- Tachi stretch.

**Totals:** EV ≈ **$1.05k**; finalist ≈ 7%.

**Why runner-up:**
- It is simpler and more certain.
- But its originality is lower (Vesta, Vigil and Freeride all lost), its WOW is lower (a single agent's quiet death), and it leaves ENS's fleet asks on the table.

**Role:** it is also K1's **H44 fallback**, so choosing K1 risks very little.

---

## 7. Against the round-1 benchmarks

| | **K1 Judgment Day (this)** | K5 Last Agent Standing | Round-1 Clock (judge's pick) | Round-1 Audit |
|---|:-:|:-:|:-:|:-:|
| Payments central (agents get paid *and* pay) | **Yes, on mainnet** | Yes | Weak | Yes, but payers are other teams |
| Needs other teams | **No** | No | No | **Yes (Q3)** |
| Hedera tracks hit | **MP + SD** | MP + SD | SD only | MP (+SD weak) |
| ENS load-bearing | **Yes (lifecycle + EAC + 25/26/28/31)** | Partial | No | Yes, but inverted incentive |
| Real problem score | 8 (Gartner, OWASP, Alpha Arena, Vend, sponsor text) | 8 | 6.5 | 6.5 |
| Solo hours | 60 (tight) | 42 | 56 | 72+ |
| P(ship full demo) | ≈ 70% | ≈ 85% | ≈ 85% | ≈ 35% |
| Cash EV | **≈ $1.5k** | ≈ $1.05k | ≈ $735 | ≈ $720 |
| Finalist odds | **≈ 10%** | ≈ 7% | ≈ 7% | ≈ 4% |

**Confidence vs the Clock:**
- About **65%** that K1 beats the Clock on expected cash.
- About **55%** that it beats it on finalist odds. The Clock has fewer moving parts and a cleaner single beat; K1 has the stronger problem, central payments and the ENS money.

**Biggest risk:** the 60-hour build, governed by the H6 / H44 / H50 gates with K5 as the fallback.

---

## 8. Sources

**Prize and rules:** `scratchpad/ideation/o2/prizes_live_2026-12-02.txt` (live ETHGlobal prize page, 2026-12-02); `SHARED_BRIEF.md`; `judge_verdict.md`.

**Problem evidence:**
- Gartner (2025-06-25): https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027
- OWASP NHI Top 10 (2025): https://owasp.org/projects/non-human-identities-top-10 ; CSA (2025-06-30): https://cloudsecurityalliance.org/blog/2025/06/30/introducing-the-owasp-nhi-top-10-standardizing-non-human-identity-security
- Microsoft Entra, "Get ahead of agent sprawl": https://techcommunity.microsoft.com/blog/microsoft-entra-blog/get-ahead-of-agent-sprawl-manage-and-govern-ai-agents-at-scale/4513160
- Alpha Arena S1: https://forklog.com/en/four-out-of-six-ai-models-suffer-losses-in-trading-tournament/ ; https://www.gncrypto.news/news/qwen-wins-alpha-arena-season-1-with-22-percent-returns/
- Project Vend (2025-06-27): https://www.anthropic.com/research/project-vend-1
- Artemis via Forkast (2026-07-10): https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/
- Olas PoAA whitepaper: https://staking.olas.network/poaa-whitepaper.pdf
- Pods (reported): https://www.bnnbloomberg.ca/investing/2024/08/30/bluecrest-millennium-pods-faced-quick-closure-after-turmoil/

**Infrastructure (read 2026-12-02):**
- SaucerSwap: pools API https://api.saucerswap.finance/v2/pools/full ; contracts https://docs.saucerswap.finance/developers/contracts ; mint fee https://docs.saucerswap.finance/developers/v2/liquidity/liquidity-position-fee.md ; V2 fee split https://docs.saucerswap.finance/protocol/saucerswap-v2 ; order-book index https://docs.saucerswap.finance/llms.txt
- Mirror nodes: https://mainnet.mirrornode.hedera.com/api/v1/contracts/0.0.3964804/results/logs ; https://testnet.mirrornode.hedera.com
- Blocky402 bazaar: https://api.blocky402.com/discovery/resources ; https://api.testnet.blocky402.com/discovery/resources
- ENS:
  - ENSv2 overview: https://docs.ens.domains/ensv2/overview
  - Subnames: https://docs.ens.domains/ensv2/subnames
  - Permissioned Registry: https://docs.ens.domains/ensv2/permissioned-registry
  - Permissioned Resolver: https://docs.ens.domains/ensv2/permissioned-resolver
  - Deployments: https://docs.ens.domains/learn/deployments
  - ENSIP-25: https://docs.ens.domains/ensip/25
  - ENSIP-26: https://docs.ens.domains/ensip/26
  - ENSIP-28: https://docs.ens.domains/ensip/28
  - ENSIP-31: https://docs.ens.domains/ensip/31
- ERC-8004 contracts: https://github.com/erc-8004/erc-8004-contracts (addresses checked on-chain)
- HCS-14: https://hol.org/docs/standards/hcs-14/
- Hedera account delete: https://docs.hedera.com/native/accounts/delete ; Hiero TCK: https://hiero-ledger.github.io/hiero-sdk-tck/test-specifications/crypto-service/AccountDeleteTransaction.html
- x402 on Hedera: https://docs.hedera.com/solutions/ai/x402 ; Agent Kit plugins (SaucerSwap): https://docs.hedera.com/solutions/ai/agent-kit/plugins
- Tachi: https://docs.tachibtc.com/evm

**Prior art (read in browser 2026-12-02):**
- Cambrian: https://ethglobal.com/showcase/cambrian-aqw1w
- Devot: https://ethglobal.com/showcase/devot-u3djs
- Fleet Naming Service: https://ethglobal.com/showcase/fleet-naming-service-136s7
- Provenance: https://ethglobal.com/showcase/provenance-kc6fr
- Petri (finalist) and SaucerHedge (Hedera 1st): `data/projects.jsonl`
