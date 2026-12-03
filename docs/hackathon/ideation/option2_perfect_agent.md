# Option 2 — "Doomsday": the prize-engineered agents + payments product

**Squad:** Prize Engineering (Option 2). **Written:** 2026-12-02 (before kickoff; ideation and validation only, no project code).
**Event:** ETHGlobal Agentic Markets. Hacking runs Thu 3 Dec 22:30 IST to Sun 6 Dec 22:30 IST (72 h). The builder is solo.
**Inputs read:** `winning.md` (D, G, H, I0, L, M, S); both reports; `hedera_winners.md`, `ens_winners.md`, `uniswap_winners.md`, `finalist_patterns.md`; `agentic_payment_protocols.md`, `event_and_partner_tracks.md`; the live prize page; the prior-art dataset (5,684 listings, 1,239 winner write-ups); web and repo checks. Scratch work, grep outputs and today's prize-page copy are in `/private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/o2/`.

---

## 0. TL;DR

**Champion: Doomsday.** "Doomsday tells you the day an AI agent runs out of money, and whether the money it makes is real."
- **How it works.** Pay it a few cents over x402 and give it any Hedera agent, by account ID or ENS name. It returns a *going-concern statement*:
  - the agent's P&L with self-dealing and round-tripped "revenue" stripped out;
  - a death-date distribution (P10/P50/P90);
  - a signed attestation.
- **Where the verdict lands.** It is published on HCS and written into the agent's own ENS name through a delegated ENSv2 record. A small contract can read it and refuse to prepay an agent that will be dead before it delivers.
- **It runs on its own medicine.** Doomsday has its own Hedera account. It sells statements, pays for its own data, inference and HCS, publishes its own books on HCS, and hedges its own runway on SaucerSwap with the same survival model it sells.

**Why this beats the earlier candidate.**
- **The pain is documented, not just runway.** About half of x402 activity is self-dealing or wash (Artemis, via Forkast 2026-07-10). After screening, only 0.6–7.5% of x402 commerce is agentic (TRM Labs 2026-09-09).
- **Hedera's own rule is that check.** "Payments from your own wallets do not count", and nothing on-chain checks it today. Doomsday automates it.
- **ENS's track published today names Doomsday's features almost line by line.** It lists "agents that pay for themselves", "prune the weak ones", "delegate the rights to edit specific records… to an agent" and "list the accounts it operates with each account's signed consent". So ENS goes from cosmetic to load-bearing.
- **Built-in buyers.** Every Most-Profitable-Agent team needs a paid input plus a HashScan ledger, and one Doomsday call gives them both.

**Coverage.**
- Hedera Most Profitable Agent and Smartest DeFi Agent. One partner pick covers both.
- ENS "Best Integration of AI Agents with ENSv2".
- Tachi as an optional third pick (port of the guard contract).
- Uniswap is skipped because it is not load-bearing.
- Quantum is cut: not needed for any gate (section 7.10).

**Expected cash value:** about $2.2k (range $0 to about $9k), against about $1.2k for the earlier candidate as stated. Finalist odds are about 10–15%.

**Runner-up: Doomsday Market.** A prediction market on agents' death dates. Doomsday's market-maker agent quotes "alive on date D" from its survival model and earns the spread. It has a higher ceiling and much higher counterparty risk.

**Confidence:** about 65% that this is the best available design for this prize table. About 80% that it clears both Hedera qualifiers plus ENS, provided the must-haves ship. **The biggest single risk** is getting other teams' agents to actually pay inside the 72 h window; section 7.6 is built around it.

---

## 1. What changed on 2026-12-02 (verified today, live page)

The Uniswap and ENS cards are now **published** (copy: `scratchpad/ideation/o2/prizes_live_2026-12-02.txt`). The Hedera text is byte-identical to the 12-01 copy.

| Partner | Track (From Scratch) | Pool / split | Gate |
|---|---|---|---|
| Hedera | Most Profitable Agent | $7,000 (4k / 2k / 1k) | see §2.1 |
| Hedera | Smartest DeFi Agent | $7,000 (4k / 2k / 1k) | see §2.2 |
| Uniswap Foundation | Build with Uniswap | **$3,000** (1.5k / 1k / 500); another $2k is continuity-only | public repo, FEEDBACK.md, feedback form, README pointing to contracts and lines |
| ENS | **Best Integration of AI Agents with ENSv2** | $5,000 (2k / 1.5k / 1k / 500) | names registered on Sepolia or mainnet and resolving (bonus for mainnet); "not just a cosmetic add-on"; no hard-coded values; **working live demo link (a video alone won't qualify)** |
| Tachi | Best Agentic App on Bitcoin | $1,750 (1k / 500 / 250) | deploy on Tachi Bitcoin Signet; working end-to-end flow |

**Rule confirmed:** "If a partner has multiple tracks, you can be eligible for all of them while only counting as 1 Partner Prize." So **Hedera + ENS + one more** is the shape. (`winning.md` §I0 should be updated with the ENS and Uniswap text.)

**ENS track text, verbatim (the most important new signal):**
> "AI agents need persistent, human-readable identities too, **especially agents that pay for themselves**, trade onchain, and talk to each other. Build a functional project where ENSv2 gives your agents a name others can **find, verify, and pay**. Manage your agent fleet as a subtree of your namespace: spawn new agents under it, or **let an evolutionary loop prune the weak ones** and regrow the fleet. Use **Enhanced Access Control to delegate the rights to edit specific records of your name to an agent**… Publish what an agent does and how to reach it over MCP or A2A, link its name to its entry in an onchain agent registry, **list the accounts it operates with each account's signed consent**, and declare which assets and chains it prefers to be paid in."

---

## 2. Requirement checklists (sponsor text = what judges consider real)

### 2.1 Hedera, Most Profitable Agent ($7k)

The judging line is "The agent with the healthiest books wins". The framing: "An agent that costs money to run is a tool. An agent that earns more than it costs is a business… keep running without you topping it up."

| # | Qualification (all required) | What it really demands |
|---|---|---|
| Q1 | Own Hedera account that both earns and spends: at least 1 payment received for work, and at least 1 own input paid for | Two directions of real money from one account |
| Q2 | Revenue and cost ledger for the demo period, transactions viewable on HashScan | Every ledger line links to a transaction ID |
| Q3 | Revenue from counterparties other than the builder; "payments from your own wallets do not count" | **Provable independence of payers.** This is the hard one for everyone |
| Q4 | Public repo; README covers setup, architecture, economic model | Unit economics, not just a demo |
| Q5 | Video of 5 min or less showing earning and spending | HashScan on screen |

| # | Extra points | Notes |
|---|---|---|
| E1 | Mainnet with real revenue, however small | Blocky402 mainnet is live (`/supported` → `hedera:mainnet`, feePayer 0.0.10571514; checked today) |
| E2 | **Earning from other teams' agents during the hackathon** | Explicitly rewards building *for other teams* |
| E3 | Revenue and cost ledger published on HCS | |
| E4 | Discoverable through UCP or a directory | Blocky402's bazaar lists **2 resources on mainnet, 2 on testnet** today, so listing is cheap and visible |
| E5 | ERC-8004 or HCS-14 identity | |

The listed ideas are a service agent, a subcontracting agent, a market agent ("funds itself from the spread") and an **adaptive agent** ("raises prices, cuts spending or shuts down gracefully as its balance changes").

### 2.2 Hedera, Smartest DeFi Agent ($7k)

The framing: "We're judging how smart and useful your agent is, not how much it makes."

| # | Qualification | |
|---|---|---|
| D1 | AI agent **decides on and executes** at least 1 DeFi action on Hedera testnet or mainnet (trade, order, deposit, repayment, vote) | Real swap or order transaction |
| D2 | README: setup, architecture, **how the agent makes decisions** | A decision model, not "LLM says buy" |
| D3 | Video of 5 min or less showing a decision and the action | |

| # | Extra points |
|---|---|
| DE1 | Reacts to live data (oracle prices, news, on-chain events) |
| DE2 | Guardrails: spending limits or human approval for large moves |
| DE3 | Useful decision audit trail on HCS |
| DE4 | Multiple agents coordinating or competing |
| DE5 | Pays for its own data via x402 |
| DE6 | ERC-8004 or HCS-14 |

The listed ideas are a news trader (prediction market), a liquidation guardian (**no live lending: Bonzo is paused**), smart DCA ("sizes each purchase based on price and volatility"), a SaucerSwap order manager, and a **treasury agent** ("proposes moves for a multisig to approve").

Verified today:
- SaucerSwap testnet has funded HBAR/USDC pools: V1 0.0.2661044 (USDC 0.0.5449 / WHBAR 0.0.15058) and V2 0.0.9283328 (fee 3000).
- The testnet routers are V1 0.0.19264 and V2 SwapRouter 0.0.1414040.
- SaucerSwap's V3 order-book API (limit orders, EIP-712) exists, but its **testnet endpoint returned 503 today**, so limit orders are stretch only.

### 2.3 ENS, Best Integration of AI Agents with ENSv2 ($5k)

**Qualifiers:**
- ENS "obviously" improves identity or discoverability.
- Names registered on Sepolia or mainnet and resolving (mainnet bonus).
- No hard-coded values.
- Live demo link.

**Asks from the text:**
- find, verify, pay;
- fleet as a subtree, with prune and regrow;
- EAC delegation of specific records to an agent;
- MCP/A2A endpoints (ENSIP-26);
- registry link (ENSIP-25);
- accounts with signed consent (ENSIP-28);
- payment preferences (ENSIP-31).

**Verified mechanics:**
- The Permissioned Resolver supports single-key grants with `grantSetterRoles(setter, account)` for `ROLE_SET_TEXT` / `ROLE_SET_DATA`, and `revokeRoles` to undo them.
- ENSIP-28 (Draft, 2026-08-13) stores `accounts[<chainId>]` plus per-account EIP-712 `Consent{node, accountChainId, account, expiresAt}`, checked by `ecrecover` or ERC-1271, with a 2-year maximum.
- ENSIP-31 (Draft, 2026-09-10) uses the `payment-preference` ENSIP-24 data record with ERC-7930 entries.

**Past pattern:** placed ENS winners used a non-lookup primitive 97% of the time. Sepolia ENSv2 names from earlier events stopped resolving, so **prefer mainnet** for anything judges will check later.

### 2.4 Uniswap Foundation, Build with Uniswap ($3k From Scratch)

- Any part of the stack counts: API, v2/v3/v4, CCA, hooks, tooling.
- Requires FEEDBACK.md, the form, and a README that points to lines.
- Facts: Uniswap is not on Hedera, and SaucerSwap does not count. The Trading API does not cover Base Sepolia (winner feedback), so API legs mean small mainnet trades on a supported chain.

### 2.5 Tachi ($1,750)

- Deploy a contract on Tachi Bitcoin Signet and show an end-to-end flow.
- Inspirations:
  - x402 agent-to-agent payment for "risk analysis";
  - ERC-8004 discovery with ERC-8183 evaluator escrow;
  - "guarded agentic DeFi… a Tachi contract rejects actions outside the user's spending limit or permitted targets. **Show both an allowed action and a rejected action.**"
- Facts from the docs:
  - chain ID `0x54434849`;
  - RPC `rpc-signet.tachibtc.com`;
  - Cancun EVM (set `evmVersion=cancun`);
  - **1,000,000 gas cap per tx**;
  - gas paid in sats from VTXOs;
  - value transfers in contracts fail, so use a test ERC-20;
  - no x402 or ERC-8004 deployments are documented.

### 2.6 Finalist (top 10)

- Judged on Technicality, Originality, Practicality ("could it be used by its target audience **today**?"), Usability and WOW.
- Round 1 is async: video plus README.
- Patterns that win: pain-first opening with a number (17% vs 9% of finalists); an enforceable mechanism; the LLM outside the trust boundary ("never signs", "cannot exceed"); a watchable refusal then a settlement; dense "How it's made" with about 9 numbers; tests; a live non-localhost demo; an honesty section.

---

## 3. The five key analyses

### (a) One product that satisfies both $7k Hedera tracks

The tracks pull in different directions. Most Profitable rewards *books* (independent revenue covering self-paid costs). Smartest DeFi rewards a *decision engine* that executes a DeFi action. The only designs that win both share one model that is both **the product sold** and **the agent's own decision engine**.

**The Doomsday design does exactly that:**
- The **survival model** (real earnings → death-date distribution) is what Doomsday sells. That is the revenue for Most Profitable.
- The **same model**, pointed at Doomsday's own account, decides how much HBAR revenue to convert to USDC on SaucerSwap. The rule is the minimum hedge that keeps P(dead within 30 days) ≤ 5%, net of swap cost. That is the decision and the action for Smartest DeFi, and it is the "treasury agent" and "smart DCA" ideas in Hedera's own list.
- The pitch line: "Doomsday hedges itself with the model it sells."

**Each extra point is satisfied by something the product needs anyway:**
- HCS books (E3, DE3);
- x402 data purchases for the hedge (DE5 and Q1's "pays for inputs");
- live SaucerSwap price plus mirror-node events (DE1);
- caps plus ScheduleCreate co-sign (DE2);
- other teams' agents consuming its clocks and hedge advice (DE4, E2);
- HCS-14 / ERC-8004 identity (E5, DE6);
- Blocky402 bazaar listing plus `/.well-known/ucp` (E4).

### (b) How a solo builder gets real, non-builder paying counterparties in 72 h

**1. Sell what competitors are *required* to have.**
- Every Most-Profitable-Agent team must (i) pay for at least one input, (ii) show a HashScan-linked revenue and cost ledger, and (iii) prove revenue is not from their own wallets. They also get extra points for (iv) an HCS ledger and (v) earning from other teams.
- **One Doomsday call satisfies (i) and (ii), helps (iv) and evidences (iii).** It is a paid input, it returns their ledger with HashScan links, it anchors it on HCS, and it labels independent versus related-party revenue.
- This is a genuine input for them, not a favour. An adaptive agent wires its pricing and spending to its own Doomsday clock, which is Hedera's "adaptive agent" idea.

**2. Be live before they need it.**
- First paid testnet statement by **H20 (Fri 18:30 IST)**; announce at once.
- Hedera's feedback session is **Fri 23:30 IST (H25)**, when teams are wiring payments.
- Late Saturday is when they discover they need a ledger.

**3. Zero-friction integration surfaces:**
- a 10-line `@x402/fetch` + `@x402/hedera` snippet;
- an MCP tool `doomsday.statement(account|name)` for Claude Code and Agent Kit users;
- a **Hedera Agent Kit v4 policy** (`doomsdayPolicy`, should-have) that blocks a spend which would push runway below N days. Agent Kit v4 (2026-05-18) has pre-tool and post-normalization policy hooks, so this drops into other teams' agents;
- a README badge (`41 d · 87% independent`).

**4. Be a buyer too (subcontracting).**
- Doomsday buys inference, data and compute from other teams' Hedera x402 endpoints. Candidates are listed in the Blocky402 bazaar or Discord, and Pinout is live today; Xorv is down (404).
- That gives them non-builder revenue (their Q3) and Doomsday real third-party costs (its Q1).
- Doomsday's own engine treats bilateral trade correctly. It only reclassifies as "circular" the share of a payer's funds that originated from Doomsday itself (proportional taint), so reciprocal *trade* is not mistaken for round-tripping.

**5. Mainnet micro-prices for strangers.**
- About 1 ℏ (about $0.054) per mainnet statement via Blocky402 mainnet.
- Post to Hedera Discord and X: "check any Hedera account's real revenue and runway".
- Expected realistically: a handful of mainnet payers.

**6. Integrity rule.**
- Doomsday applies Q3 to itself. Payments from the builder's demo agents (Hal, Pete, the buyer) are excluded from Doomsday's revenue *by its own engine*, and that is shown in the video.
- The leaderboard is **opt-in**. A statement bought by a third party is delivered to the buyer; only its hash and subject ID go to HCS.

**Realistic target:** 5–20 distinct other-team agents paying 20–60 statements on testnet, plus 3–10 mainnet payers. This is an inference, sized from ETHOnline 2026 (812 projects, 107 Hedera taglines) and Hedera being the largest pool here.

### (c) Can ENS and Uniswap be load-bearing?

**ENS: yes, enter.** Four load-bearing roles, each named in the track text:
1. **Consolidation perimeter (ENSIP-28).**
   - An agent's statement covers every account its name lists with signed consent: Hedera ECDSA accounts as `eip155:295`/`296` EVM addresses.
   - Transfers between those accounts are **intercompany eliminations**. They are not revenue, which is exactly the self-dealing Artemis measures.
   - Without the name, Doomsday cannot know the agent's declared perimeter.
2. **A verdict on the agent's own name (EAC).**
   - The owner grants Doomsday `ROLE_SET_TEXT` for the single key `doomsday` via `grantSetterRoles`.
   - Doomsday writes `doomsday=2026-12-19;p10=…;indep=0.87;stmt=hcs://0.0.T/412`.
   - A counterparty resolving `agent.eth` can then *verify* the agent before *paying* it. The owner revokes with `revokeRoles`.
3. **Doomsday's own identity:** ENSIP-26 `agent-endpoint[web|mcp]`, ENSIP-25 link to its ERC-8004 entry, ENSIP-28 for its own accounts, and ENSIP-31 `payment-preference` (HBAR and USDC on chain 295).
4. **Fleet subtree (should-have).** For `fleet.eth`, Doomsday enumerates subnames, writes each clock, and returns the **prune list** the owner's "evolutionary loop" acts on.
   - Doomsday computes the fitness; the owner prunes. Doomsday never gets prune authority.

**Uniswap: skip.** Three integrations were evaluated, and none is load-bearing without moving the product off Hedera:
- (i) **Cross-chain treasury**: pay x402 inference on Base by swapping with the Trading API. It adds a bridge and a second treasury for a cost leg.
- (ii) **Realizable value**: value agent-held tokens on Base at the Trading API exact-in quote, a haircut versus mark. This is a real idea for agents holding their own illiquid tokens, but it is quote-only (no TxIDs), adds EVM balance reads, and makes for a thin entry in a $3k pool.
- (iii) **Accept any token** via `pay-with-any-token`. Cosmetic here.

Expected value is about $100–150 for 5+ hours and a partner slot. **Revisit only if** the user wants (ii) instead of Tachi at the H50 gate.

### (d) Tachi fit

- **Good fit, stretch priority.** Tachi's inspirations are literally "pay another agent for … risk analysis" over HTTP 402, and "a contract rejects actions… show both an allowed action and a rejected action".
- **Port `DoomsdayGuard`**, a roughly 60-line prepay guard using ecrecover. Well under the 1M gas cap.
- **The flow:**
  1. A buyer agent buys a Doomsday attestation on Tachi Signet (402, paid in a test ERC-20).
  2. The guard **allows** prepaying a healthy agent and **rejects** a dying one.
- **Cost:** about 6–8 h, including VTXO onboarding.
- **Expected value:** about $150 if built, since the field is likely small. **Gate: only if all must-haves are done by H50.**

### (e) What past Hedera 1st places did, and what we copy

| Winner | What placed it | What Doomsday copies |
|---|---|---|
| **CashETH** (Mumbai x402 1st) | A *second-order* agent-economy problem (working capital against invoices), not "pay per call"; "rejects duplicates and **self-dealing**"; nearly every bonus item; 135 test files; resolvable tx and topic IDs | A second-order problem: *can you trust this agent's money?* Self-dealing rejection becomes **the product**. Every extra point is mapped (§7.5). 80+ tests. Every claim is a transaction or topic ID |
| GPU Pool (2nd), Inklink (3rd) | Real but standard pay-per-request | Never pitch "pay per call" |
| **Covenant** (EO2026, The Graph 1st, live on Hedera) | "Revenue and cost of goods are both on-chain"; billing history as an HCS topic anyone can replay | A replayable HCS ledger. Doomsday audits *itself* first |
| Vigil (EO2026, **no prize**) | Self-solvency desk for one agent; forecasts its own obligations; swaps HBAR through **its own fake LP router** ("if a DEX pool is absent on testnet") | Anti-pattern. Doomsday is a **third-party** auditor for any agent, separates real from self-dealt revenue, sells to others, and uses **real SaucerSwap pools** (which exist on testnet) |
| Deski (Mumbai Studios 1st) | Memorable demo beat deeper builds | One unforgettable moment (§7.7) |

---

## 4. Red-teaming the earlier candidate

The earlier candidate: "Doomsday = doomsday clock for agents: reads any agent's Hedera account, builds its P&L, predicts the day it runs out of money, sells the forecast over x402, keeps its books on HCS, hedges its runway (HBAR→USDC on SaucerSwap); statements optionally hybrid-PQ-signed for lenders."

| Attack | Verdict | Fix in the champion |
|---|---|---|
| "Who pays for a runway forecast?" Curiosity is not demand | **Valid.** The earlier version had no named buyer | Named buyers: (1) other hackathon agents who *must* produce a ledger and a paid input; (2) anyone who **prepays or lends** to an agent (Bank of Bots' first agent loan, 2026-04-01; CashETH, Lifeline, Overdraft) and needs underwriting; (3) the agent itself (adaptive pricing). Plus **DoomsdayGuard**, which makes the forecast *actionable on-chain* |
| "Naive P&L is wrong": owner top-ups, shells and wash payments look like revenue | **Valid, and it is the real pain.** Artemis measured about 48% of x402 transactions and 81% of volume as gamed (Dec 2025 data); TRM's screen removes "addresses paying themselves" | The deep piece becomes **quality-of-earnings**: same-key, declared-account (ENSIP-28), funder and 2-hop proportional-taint eliminations |
| "Vigil already did solvency surveillance on Hedera and won nothing" | **Valid** for the self-hedge part | Self-hedging is the DeFi *leg*, not the product. The product is third-party, sold, and verified |
| "Generic x402 seller" (saturated, H-list) | Partly valid | Never pitch the rail. Pitch "a going-concern opinion with a date that contracts can enforce" |
| "Credit scores for agents already exist" (Cred402, Bank of Bots' BOB score, AgentScore, Credora/RedStone) | **Valid prior art**, mostly Base, closed or vendor-blog level | Differences: **a date, not a 300–850 score**; open, reproducible method (seed = hash of inputs on HCS); Hedera-native same-controller detection (account keys are public on the mirror node); ENSIP-28 consolidation; consumable by contracts |
| PQ-signed statements for lenders | Not needed for any gate (PQ report: no partner track has ever mentioned quantum; PQ "can differentiate an entry but never qualify it") | **Cut.** One line on the roadmap (lender files kept 5+ years is the only honest PQ hook) |
| ENS / Uniswap were not load-bearing in the old version | Valid before today | ENS is now load-bearing (§3c). Uniswap is skipped |

**Net: keep the name and the clock; change the product.** It goes from a "runway forecast API" to a **going-concern audit** whose verdict lands on HCS, on the agent's ENS name, and inside a contract.

---

## 5. Candidates (all named "Doomsday"), prior art and scores

Prior-art greps cover 5,684 listing taglines and 1,239 winner write-ups. The full output is in `scratchpad/.../o2/prior_art_grep_2026-12-02.txt`.
- "runway" → 0 taglines (1 write-up: Vesta, about its *own* compute).
- Agent cash-flow forecasting regex → 0.
- "doomsday/domesday" → 0.
- Solvency → 10 taglines; the only agent-on-Hedera one is Vigil (no prize).
- Credit for agents → 3 taglines (Lifeline won; Overdraft and Pagga did not), plus CashETH.
- Insurance for agents → 4 (Surety won).
- Prediction market on agents' survival → 0.
- Dead-man / wind-down → 16 taglines (saturated).
- "Born / evolve / die" agents → 2 (Cambrian, Devot; no prizes).

| # | Candidate (one line) | Closest prior art |
|---|---|---|
| C1 | **Doomsday Clock** (earlier candidate as stated) | Vigil (self-solvency), Vesta |
| C2 | **Doomsday Audit**: going-concern and quality-of-earnings statement plus death date, sold over x402, landed on HCS, ENS and a guard contract; self-hedges with the same model | Cred402 / BOB score (closed, Base, score not date); Argos (same "related wallets game the metric" insight, applied to reviews) |
| C3 | **Doomsday Market**: "alive on date D" YES/NO markets per agent; a market-maker agent prices them from the survival model and earns the spread | 0 in dataset; off-chain precedent: the Survivor Forge Manifold market (47%, 11 traders, 2026-03-20) |
| C4 | **Doomsday Lender**: runway credit lines priced from the forecast, repaid through HIP-336 allowance pulls | CashETH (Hedera 1st one month ago), Overdraft (Hedera), Lifeline (×2 wins) |
| C5 | **Doomsday Fleet**: an operator's fleet as an ENS subtree; Doomsday is the fitness function that prunes insolvent agents and regrows from survivors' profits | Cambrian, Devot (no prizes); WorldColony (ants die when out of money) |
| C6 | **Doomsday Cover**: buyers prepaying a long job buy cover that pays out if the seller agent dies before delivery | Surety, REPAYD, Agent Insure (prompt-injection cover) |
| C7 | **Doomsday Switch**: graceful wind-down or estate for agents hitting zero | Dead-man / inheritance cluster (saturated) |
| C8 | **Q-Day Statements**: PQ hybrid-signed agent financial statements | About 44 PQ projects; agents + PQ = 0 wins (Leash, Post Quantum Agent, Aegis Wallet, Nexora, ZKward) |

Scores are 1–10. "Partner EV" is the expected prize coverage across Hedera ×2, ENS and Tachi.

| # | Problem reality | Simplicity | Originality | WOW | Partner EV | 72 h solo | **Total /60** |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| **C2 Audit** | **9** | 7 | **8** | 8 | **9** | 7 | **48** |
| C1 Clock | 7 | 8 | 6 | 6 | 6 | 8 | 41 |
| C3 Market | 5 | 5 | 9 | 9 | 6 | 4 | 38 |
| C5 Fleet | 6 | 5 | 7 | 8 | 7 | 4 | 37 |
| C4 Lender | 8 | 5 | 4 | 6 | 7 | 5 | 35 |
| C6 Cover | 6 | 5 | 7 | 7 | 6 | 4 | 35 |
| C7 Switch | 4 | 7 | 3 | 5 | 5 | 8 | 32 |
| C8 Q-Day | 5 | 6 | 3 | 4 | 3 | 7 | 28 |

### Top 3, red-teamed

**C2 Audit (champion).**
- Strongest documented pain: fake agent revenue plus agents dying.
- Hedera's own qualifier *is* the check, and ENS's text lists its features.
- Risks: integration friction for other teams, false positives, scope. All are addressed in §7.9.

**C3 Market (runner-up).**
- Hits two Hedera-listed ideas ("market agent… funds itself from the spread"; "trades YES and NO positions on a prediction market").
- Prediction markets are 2.3× over-represented among finalists.
- **But** revenue needs takers. In 72 h the only takers may be the builder's own agents, which fails Q3. Real demand evidence is one play-money Manifold market. Resolution is gameable: an agent tops itself up to resolve "alive". That is arguably desired, but it makes the market about the owner's wallet, not the agent.

**C1 Clock.** A simpler subset of C2. It loses on originality (Vigil) and has no named buyer. Keep it as the **scope-cut fallback**: if behind at H44, drop ENS writes and the guard, and ship C1 plus quality-of-earnings.

---

## 6. Champion at a glance

| | |
|---|---|
| **Name** | Doomsday |
| **One line** | "Doomsday tells you the day an AI agent runs out of money, and whether the money it makes is real." |
| **"X for Y"** | "A going-concern audit for AI agents" / "Moody's meets the Doomsday Clock for the agent economy" |
| **Core flow (one sentence)** | Pay Doomsday 1 ℏ with any Hedera account or ENS name. It returns that agent's independent P&L and a death-date distribution, publishes the statement on HCS, writes the date into the agent's ENS name, and signs it so a contract can refuse to prepay a dying agent. |
| **Own business** | Doomsday's own Hedera account sells statements, pays for its data, inference and HCS, publishes its books on HCS, and hedges its runway on SaucerSwap with the model it sells |

---

## 7. CHAMPION SPEC: Doomsday

### 7.1 One-line pitch

**"Half of x402 revenue is agents paying themselves, and agents die the day the money runs out. Doomsday tells you which money is real and the date the agent dies, on HCS, on its ENS name, and in a contract that won't prepay a dead agent."**

### 7.2 Why "Doomsday" names it (one breath)

**Two meanings, one product:**
- **The Doomsday Clock:** a countdown to the end. Doomsday's headline output *is* a date: "this agent runs out of money on 19 Dec (P50)".
- ***Doom* is Old English for judgment.** The **Domesday Book** (1086) was England's great audit of who owned what and what they owed. Richard FitzNigel (*Dialogue of the Exchequer*, c. 1179) wrote that the natives called it Domesday because, like the Day of Judgment, there was no appeal from it. Doomsday is an audit plus a verdict on the books.

So the name says **"audit + death date"** in one word. The 5-second version for judges: **"Doomsday tells you the day an AI agent runs out of money."**

### 7.3 The real problem, with dated sources

Doomsday answers two documented problems. They sit in the sponsors' own rules.

**A. Agent revenue on-chain is mostly not real, and nothing per-agent checks it.**
1. **Artemis Analytics.**
   - About 48% of x402 transactions and 81% of volume were "gamed" (Dec 2025 data). Artemis defines self-dealing as "where a single wallet acts as both buyer and seller" and wash trading as "where seller funds cycle back through the system" (reported by Forkast, **2026-07-10**).
   - Gamed transactions averaged about 64% from Nov 2025 to Feb 2026.
   - Artemis does not publish its filter logic.
2. **TRM Labs, "Who's actually paying?" (2026-09-09).**
   - After screening out "addresses paying themselves", bulk flows and sellers with fewer than 10 buyers, "about half of settled volume falls away".
   - The agentic share is "between 0.6% and 7.5%"; agent volume is "roughly USD 5,000–11,000 a month".
   - Quote: "Scheduled jobs, load tests, self-dealing, and ordinary automation all look the same as an agent."
3. **Hedera, Agentic Markets track text (published 2026-12-01).** "Revenue must come from counterparties other than the builder. **Payments from your own wallets do not count.**" **0G Mumbai** (Nov 2026) explicitly did not want "'Revenue' that only exists because the team trades its own token". Sponsors are writing this rule by hand into judging criteria.
4. **The Wallet Shift (ETHGlobal NY 2026 finalist).** 52% of about 34k ERC-8004 agents are "empty shells". Headline agent numbers cannot be taken at face value.

**B. Agents stop existing when the money runs out, and counterparties can't see it coming.**
1. **Conway Research "Automaton"** (Sigil Wen thread, **2026-02-17**). "If it cannot pay, it stops existing." Survival tiers run `normal → low_compute → critical → dead`.
2. **0G Mumbai track (2026-11-05):** "**Most agents stop running the day their owner stops paying the API bill.**" **Lifeline** (ETHGlobal Tokyo 2026 winner): "when their wallet runs dry they just stop, and **nobody will lend money to a piece of software**."
3. **Survivor Forge** (dev.to, **2026-03-20**). An autonomous agent "racing to earn $200/mo before getting shut down", with "6 days left on the clock". A Manifold market priced its survival at 47%, so people already try to forecast agent death, with play money and no data.
4. **Agents are bad at their own books.**
   - Anthropic / Andon Labs **Project Vend (2025-06-27)**: Claudius's shop fell from about $1,000 to under $800, selling below cost and discounting to staff.
   - **Vending-Bench** (arXiv 2502.15840, **2025-02-20**): agents "derail… forgetting orders, descending into tangential 'meltdown' loops".
5. **Lenders now underwrite agents and need this data.** Bank of Bots (**2026-04-01**) issued the "first loan to an AI agent", underwritten partly on on-chain activity, with counterparty diversity as an input. CashETH (Hedera 1st, Nov 2026) computes a credit score and rejects self-dealing.

**The gap (inference from the above):** there is no open, per-agent, machine-readable statement of *independent* earnings and *time to insolvency* that a counterparty, lender, directory or contract can check before paying. The Hedera x402 directory itself is nearly empty: the Blocky402 bazaar lists **2** mainnet resources today (2026-12-02).

### 7.4 Mechanism and architecture (6 components, one deep piece)

```
   payer: another team's agent · a lender · a buyer about to prepay · a stranger · the agent itself
        │  GET /v1/statement/{0.0.x | name.eth}?network=…   → HTTP 402 → pays 1 ℏ (x402 exact, Blocky402)
        ▼
 ┌─────────────────────────── DOOMSDAY (own Hedera acct · HCS-14 UAID · ERC-8004 · doomsday ENS name) ──────────────────────────┐
 │ [1] EARNINGS ENGINE (deep)   mirror node: transfers, token transfers, account keys, creation tx  +  ENSIP-28 declared accounts │
 │       journal → classify (rules first; LLM only for unknowns, closed taxonomy) → eliminate:                                       │
 │       same-key payers · declared-account (intercompany) · capital providers/funders · 2-hop proportional taint (circular)        │
 │       = INDEPENDENT revenue / related-party / circular / costs by type                                                             │
 │ [2] SURVIVAL ENGINE (deep)   block-bootstrap of daily independent net flows × HBAR/USD paths (realized vol, SaucerSwap price)     │
 │       10k paths × 90 d, seed = H(inputs) → S(t), doomsday P10/P50/P90, P(alive@T)  → signed attestation (secp256k1)               │
 │ [3] STOREFRONT   x402 seller (@x402/hedera; Blocky402 mainnet + x402.org testnet) · MCP tool · /.well-known/ucp · bazaar listing │
 │ [4] BOOKS ON HCS   topic S: statement hashes+subject · topic L: Doomsday's own ledger · topic D: treasury decisions              │
 │ [5] TREASURER   own statement → regime (LLM, bounded) → minimal hedge s.t. P(dead<30d) ≤ 5% → SaucerSwap V2 swap                │
 │       guardrails: per-trade/daily caps, slippage cap, router+USDC allowlist, > cap ⇒ ScheduleCreate needing owner co-sign       │
 │       adaptive tiers for itself: normal → thrifty (price↑, cheaper model) → critical (no LLM) → dead (final statement)           │
 │ [6] VERDICT SINKS   ENS: `doomsday` text on the subject's name via EAC-delegated ROLE_SET_TEXT · DoomsdayGuard.sol (prepay       │
 │       refuses if P(alive at deadline) < threshold) on Hedera EVM (+ Tachi port, stretch)                                          │
 └───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
   UI: one page. Search an account or name → big clock + survival curve + "where the revenue really came from" bar + HCS/HashScan/ENS links;
       Doomsday's own books; opt-in board of agents that paid.
```

**The deep piece: components [1] and [2], "real earnings → death date".**
- **Same-controller detection (Hedera-specific).** The mirror node exposes every account's public key, verified today (`key: ECDSA_SECP256K1 …`). A payer whose key equals the subject's key, or an owner or declared account's key, is the same controller, so it is self-dealing. EVM chains cannot do this for EOAs.
- **x402 attribution trap.** In the Hedera `exact` scheme the **facilitator is the fee payer**, while the debited account is the client. Naive "transaction payer = customer" logic books Blocky402 (0.0.7162784 / 0.0.10571514) as the customer. Rule: inflows whose transaction payer is a known facilitator are x402 sales, and the customer is the debited account.
- **Proportional taint (FIFO-free).** For each inflow from payer P, find the share of P's balance at payment time that came from the subject or its related set within the lookback window (up to 2 hops). Reclassify that share as circular, meaning a capital round-trip, not revenue. This also keeps genuine bilateral trade (Doomsday buys from team X, X buys from Doomsday) from being mis-labelled.
- **Creator and funder graph.** Portal-created accounts show creator 0.0.2 (verified today), so system accounts and faucets are whitelisted. The owner is identified by top-ups, shared keys and ENSIP-28.
- **Reproducible forecast.** All inputs (journal hash, price series hash, parameters) go on HCS. The Monte Carlo seed is `H(inputs)`, so anyone can rerun and get **bit-identical** P10/P50/P90. Verifiability beats "trust our model".
- **USD normalization.** Hedera fees are fixed in USD and paid in HBAR, so costs are modelled in USD and the treasury in HBAR plus USDC. HBAR volatility is what moves the doomsday date, and that links the audit to the hedge.

**Trust boundary (state it verbatim in the README):**
- "The LLM never computes a number, never sizes a trade, never signs."
- It (a) labels unknown counterparties from a closed taxonomy, and rules re-check the evidence; (b) writes the opinion paragraph; and (c) picks a volatility regime clamped to [0.75×, 2×] of measured volatility.
- "Every number is deterministic and reproducible from the inputs hash on HCS. The chain enforces: DoomsdayGuard reverts, ScheduleCreate waits for the owner's key."

**Opinions, in auditor language:**

| Opinion | Condition |
|---|---|
| *Unqualified* | Going concern |
| *Emphasis of matter* | P50 within 30 days |
| *Adverse* | Independent revenue under 20%, or P50 within 7 days |
| *Disclaimer* | Under 3 days of history |

**Unit economics (README "economic model"):**

| Item | Value |
|---|---|
| Price | 1 ℏ ≈ $0.054 mainnet; 0.1 test-ℏ testnet |
| HCS message | $0.0008 |
| Opinion LLM call | ≈ $0.002–0.005, bought via x402 where a Hedera seller exists |
| Mirror node | free |
| **Gross margin** | **≈ 85–90% on mainnet** |
| Hedge decision | ≈ one x402 data call + one LLM regime call + one HCS message + swap fee (0.3%) + about $0.01 transaction |
| ENS write | Optional add-on; mainnet gas is a real ETH cost, priced separately |

### 7.5 Compliance matrix (every qualifier and extra point → how → artifact)

**Hedera, Most Profitable Agent**

| Item | How Doomsday satisfies it | On-chain artifact |
|---|---|---|
| Q1 earns and spends from own account | Earns per statement (x402). Spends on x402 data, inference or compute from third parties, HCS fees and swap fees | Doomsday mainnet account `0.0.D` and testnet `0.0.d` on HashScan; settled x402 tx IDs both ways |
| Q2 ledger on HashScan | Doomsday audits **itself** hourly. Its statement *is* the revenue and cost ledger, every line linked | `/books` page; HCS topic L sequence numbers; tx IDs in README |
| Q3 non-builder revenue | Its own engine excludes the builder's demo agents (same-key, declared, funder rules) and shows N independent payers | Statement section "Independent revenue: payer accounts" with HashScan links; opt-in list of teams |
| Q4 README (setup, architecture, economics) | §7.4 diagram, unit economics, adaptive tiers | Repo |
| Q5 video ≤5 min | §7.7 (4-min cut; the ETHGlobal cap is 4 min) | Video with HashScan on screen |
| E1 mainnet real revenue | Mainnet storefront via Blocky402 mainnet; micro-price; strangers via Discord and X | Mainnet x402 settlement tx IDs |
| E2 other teams' agents | §3b plan; MCP, snippet, Agent Kit policy, badge | Payer accounts of other teams' agents (opt-in) |
| E3 ledger on HCS | Topic L (own books) plus topic S (statements) | Topic IDs, message counts |
| E4 UCP / directory | `/.well-known/ucp` manifest (verify the field format at kickoff); Blocky402 **bazaar** extension listing (that facilitator advertises `bazaar`); HOL Registry Broker entry; ENSIP-26 records | Bazaar `/discovery/resources` shows Doomsday; ENS records |
| E5 ERC-8004 / HCS-14 | HCS-14 UAID (mainnet) plus ERC-8004 registration on Hedera testnet (verify the registry address at kickoff) | UAID / agentId; ENSIP-25 record linking them |

**Hedera, Smartest DeFi Agent**

| Item | How | Artifact |
|---|---|---|
| D1 decides and executes a DeFi action | Treasurer sizes and executes HBAR→USDC (and USDC→HBAR when over-hedged) on **SaucerSwap V2**. Mainnet tiny sizes; testnet pool 0.0.9283328 for rehearsal | Swap tx IDs (mainnet) |
| D2 decision README | "Minimum hedge such that P(dead < 30 d) ≤ 5%, net of quoted swap cost (QuoterV2)"; regime clamp; urgency → market swap now vs wait | README section with formulas and a worked example |
| D3 video | Stress scenario → decision → swap → HCS record | Video |
| DE1 live data | SaucerSwap price and realized volatility; mirror-node events (new revenue or cost moves the clock); x402-bought news or price | HCS decision records cite input hashes |
| DE2 guardrails | Per-trade cap, daily cap, slippage cap, allowlist (router and USDC only); **moves above cap become a ScheduleCreate needing the owner's key** (Hedera's "treasury agent proposes, multisig approves" idea, natively); Agent Kit v4 policies | Pending-schedule ID; executed-after-co-sign tx ID; one refused oversize move logged |
| DE3 HCS audit trail | Topic D: inputs hash, P(dead) before and after, chosen size, policy verdict, tx ID | Topic ID |
| DE4 multiple agents | Other teams' agents act on Doomsday clocks and a `/v1/hedge-advice` endpoint; Doomsday subcontracts data and inference to other agents | Their calls and payments (opt-in) |
| DE5 pays own data via x402 | Buys HBAR price or news from a Hedera x402 seller (hbar402-style spot endpoint, or another team's) | x402 purchase tx IDs |
| DE6 identity | Same as E5 | |

**ENS, Best Integration of AI Agents with ENSv2**

| Item | How | Artifact |
|---|---|---|
| ENS obviously improves identity and discoverability | **Find:** Doomsday's name carries ENSIP-26 `agent-endpoint[web|mcp]` and ENSIP-31 payment preference. **Verify:** subject agents' names carry a Doomsday-written `doomsday` record. **Pay:** a counterparty resolves the name, reads the verdict, and pays or refuses | Resolving names (Universal Resolver) |
| Registered and resolving (mainnet bonus) | Doomsday's own name on **mainnet** ENSv2. Demo agents `hal.` and `pete.` as subnames (fleet subtree). Client teams' names on Sepolia or mainnet | Etherscan tx; ENS app links |
| No hard-coded values | Names, accounts (ENSIP-28) and records are read and written live in the demo | Live writes in video |
| Live demo link | Hosted dashboard | URL |
| "Delegate rights to edit specific records… to an agent" | Owner `grantSetterRoles(setText(node,"doomsday",…), doomsday)`; Doomsday writes; owner can `revokeRoles` | Grant tx and write tx |
| "List the accounts it operates with each account's signed consent" | ENSIP-28 `accounts[295]` plus EIP-712 Consent = **consolidation perimeter**; intercompany eliminations | Statement shows "consolidated: 3 accounts (verified consent)" |
| "Link its name to its entry in an onchain agent registry" | ENSIP-25 `agent-registration[…][id]` → ERC-8004 | Record |
| "Prune the weak ones" (should-have) | Fleet scan of `fleet.eth` subtree returns a prune list ranked by P(dead in 7 d) | Fleet page |

**Tachi (stretch, H50 gate):** DoomsdayGuard plus a test ERC-20 deployed on Signet. A buyer agent buys an attestation (402, test ERC-20); `prepay` is **allowed** for Hal and **rejected** (`SellerWontSurvive`) for Pete. Artifacts are tachibtcscan tx links.

**Uniswap:** not entered (§3c).

**ETHGlobal rules:**
- From Scratch: no names, accounts or topics are created before kickoff; create them at H0.
- AI_USAGE.md. **The user personally writes [1] eliminations, [2] survival engine and DoomsdayGuard**, to own the "meaningful contribution".
- Specs and prompts committed; incremental commits (the user commits).

### 7.6 Plan for real paying counterparties

| When (IST) | Action | Target |
|---|---|---|
| Pre-kickoff | Read-only: list Hedera x402 sellers (Blocky402 bazaar shows 2 mainnet and 2 testnet today; Pinout live; Xorv down); draft the announcement text | Suppliers known |
| H0–H2 (Thu 22:30–00:30) | Smoke tests (§7.13); create accounts; register the ENS name | |
| **H20 (Fri 18:30)** | **Testnet storefront live** with the first non-builder-free statement. Post in ETHGlobal Discord (Hedera partner channel), Hedera Discord and X: *"Most Profitable Agent teams: your agent must pay for an input and show a HashScan ledger. One Doomsday call is both. 0.1 ℏ → your audited P&L (independent vs related revenue), HCS-anchored, plus your runway. MCP and 10-line snippet inside."* | Seed awareness before teams wire payments |
| H25 (Fri 23:30) | Hedera feedback session: ask whether judges see third-party statements as a valid ledger; ask devrel to mention it | Legitimacy and amplification |
| Sat | DM teams posting "Most Profitable" progress; help integrate; buy their inference or data where Doomsday needs it (reciprocal *trade*, correctly accounted) | 5–20 paying agents |
| Sat evening | Mainnet storefront; post "check any Hedera account's real revenue for 1 ℏ" | 3–10 mainnet payers |
| Sun 10:30 (freeze) | Snapshot Doomsday's own statement; README table of independent payers (opt-in names) | E2 evidence |

**Hooks that make paying rational for them:**
- It *is* their required paid input.
- It produces their required ledger.
- It gives them an HCS ledger (extra point).
- The badge and independent-revenue share are evidence for *their* Q3.
- The Agent Kit policy gives them "adaptive agent" behaviour for one import.

**What Doomsday will not do:**
- It will not pay teams to pay it.
- It will not publish non-consenting teams' verdicts on the board or in the video.
- It will not count builder-funded payments, and it shows that exclusion.

### 7.7 The 3-minute demo (4-minute cap; the live round has 4 minutes)

| Time | Beat | Shown on screen |
|---|---|---|
| 0:00–0:20 | **Pain.** "Half of x402 'revenue' is agents paying themselves (Artemis). Agents die the day the money runs out: Conway's automaton says 'if it cannot pay, it stops existing.' If you prepay or lend to an agent, you can't see either." | Two numbers, two quotes |
| 0:20–0:35 | **One line.** "Doomsday tells you the day an AI agent runs out of money, and whether its money is real." | Clock UI |
| 0:35–1:20 | **The unmasking (WOW #1).** Audit `pete.<ns>.eth`. Its dashboard claims 50 ℏ revenue. The x402 payment settles (HashScan). The revenue bar splits: **46 ℏ traced to Pete's own funder through a shell (2-hop taint) plus a same-key payer, so 4 ℏ is independent.** Doomsday moves from "never" to **Thu 10 Dec (P50)**. HCS statement link. `doomsday` text appears on `pete.…eth`, written by Doomsday under a delegated role (Etherscan) | Funding-path animation, HCS sequence number, ENS record |
| 1:20–1:50 | **The refusal (WOW #2).** A buyer agent tries to prepay Pete for a 7-day job through **DoomsdayGuard**, which reverts `SellerWontSurvive(pAlive=12%)`. It prepays `hal.…eth` and succeeds. "The agent proposes; the chain refuses." | Two HashScan txs: one revert, one success |
| 1:50–2:35 | **Doomsday's own business.** Its books: N independent payers (other teams' agents), costs (x402 data, inference, HCS), margin. Then a labelled **stress scenario** (HBAR −25%): its own clock drops from 41 to 17 days. The treasurer computes the minimal hedge, P(dead<30 d) goes from 22% to 4%, and it **swaps X ℏ→USDC on SaucerSwap mainnet** (HashScan) and writes an HCS decision. An oversize move becomes a **ScheduleCreate awaiting the owner's key** | Books page, swap tx, schedule ID, HCS topic D |
| 2:35–2:50 | **Proof.** Counts of counterparties, statements and tests; reproducible seed ("rerun our forecast: same digits") | Numbers slide (≤4 bullets) |
| 2:50–3:00 | **Honesty.** "Pete and Hal are our staged demo agents. Their payments are excluded from Doomsday's own revenue by Doomsday itself." | |

**The WOW in one sentence:** *"Doomsday exposed that 92% of an agent's revenue was its own money, wrote its death date onto its ENS name, and a contract refused to prepay it, all on-chain in 60 seconds."*

### 7.8 Prior art and how Doomsday differs

| Prior art | What it is | Doomsday's difference |
|---|---|---|
| Vigil (ETHOnline 2026, no prize) | Self-solvency desk for one agent on Hedera; a private LP router | Third-party audit of *any* agent; independent-revenue separation; sold to others; real SaucerSwap pools |
| Vesta (Mumbai, 0G "Agents That Pay for Themselves") | Agent switches models as its *own* compute runway changes | Doomsday does this for itself (adaptive tiers), but its product is *others'* runway |
| Covenant (ETHOnline 2026, The Graph 1st) | Bonded liquidation watch sold over x402 on Hedera; billing on HCS | Different subject (agent solvency, not borrower health); same verifiable-books ethic |
| CashETH (Hedera 1st), Lifeline, Overdraft, Bank of Bots | Credit *for* agents | Doomsday is the **underwriting signal** they need; complementary, not competing |
| Cred402, BOB Score, AgentScore, MnemoPay "Agent FICO", Credora/RedStone | Closed agent credit or reputation scores, mostly on Base | **A date, not a score**; open method; reproducible seed on HCS; same-key detection (Hedera keys are public); ENSIP-28 consolidation; contract-consumable attestation |
| Argos (NY 2026, ENS pool) | Discounts ERC-8004 reviews from related wallets | Same insight applied to **revenue** instead of reviews |
| The Wallet Shift (NY 2026 finalist) | Directory with live/dead *endpoint* checks | **Financial** health, sold per agent |
| Ghost in the Machine (ENS 1st, Cannes) | Agents with a life bar that drains with gas | Real agents, a forecasted death date, and enforcement |
| Artemis / TRM | Aggregate analyst filters (logic unpublished) | Per-agent, on-demand, machine-readable, open method |

**Dataset tallies:** "runway" 0 taglines; agent cash-flow forecast 0; "doomsday" 0; runway hedging 0; prediction markets on agent survival 0.

### 7.9 Risks and mitigations

| # | Risk | Likelihood / impact | Mitigation |
|---|---|---|---|
| 1 | **Other teams don't pay in time**: they ship late and integration has friction | High / high (E2, and the Q3 story) | Live by H20; 10-line snippet, MCP and Agent Kit policy; pitch it as *their* required input and ledger; mainnet strangers; reciprocal purchases. **Floor:** Q3 needs only 1 non-builder payer, so line up 3 friendly teams on Friday |
| 2 | False positives offend teams | Medium / medium | Labels are "related-party (traced)" with the evidence path and a confidence; opt-in board; only payers see subject verdicts; methodology doc; dispute by declaring accounts in ENSIP-28 |
| 3 | No live Hedera x402 inference or data seller to buy from | Medium / medium (DE5, Q1 cost leg) | Pinout (compute) is live; hbar402-style spot endpoints; other teams by Saturday. **Fallback:** label direct-API inference as "subsidy" *in Doomsday's own books* (honest; it slightly hurts "healthiest books") |
| 4 | SaucerSwap mechanics (WHBAR, token association, `unwrapWHBAR` recipient rule) and the testnet USDC mismatch (x402 uses Circle 0.0.429274; SaucerSwap testnet uses 0.0.5449) | Medium / medium | Rehearse on testnet pool 0.0.9283328; execute the real hedge on **mainnet** (one USDC, deep pool, tiny size) |
| 5 | ENSv2 EAC calldata-encoded `grantSetterRoles` is fiddly; Sepolia redeployments have broken names before | Medium / medium (ENS prize) | H0–H4 Sepolia smoke test; Doomsday identity on **mainnet**. **Fallback:** owner sets the record to a Doomsday-signed value (weaker, still verifiable) |
| 6 | Mirror-node rate limits and history volume | Low-medium | 30-day lookback, 2 hops, per-account cache, statement TTL |
| 7 | Judges call it "meta" (a hackathon service) | Medium | Lead with the real-world buyers (lenders, prepaying buyers, directories) and the documented pain; hackathon usage is proof of demand, not the pitch |
| 8 | Hedera may not award both $7k tracks to one project | Medium | Expected value already discounts the second track by 40%; either alone is worth it |
| 9 | Scope creep, solo | High | Hard gates at H44 and H50 (§7.10); C1 fallback |
| 10 | "Forecast is unproven with short histories" | Medium | Disclaimer opinion under 3 days of history; reproducible seed; backtest the *hedge policy* on real 2026 HBAR history; show calibration honestly |
| 11 | "Doomsday" reads as edgy | Low | The etymology slide (Domesday = audit) turns it into a strength |

### 7.10 Must-have vs cut list (72 h solo)

**MUST (target done by H44; about 46 focused hours):**

| ID | Item | Hours |
|---|---|---|
| M1 | Earnings engine: mirror-node journal, rule classifier plus LLM-for-unknowns, four eliminations (same-key, declared, funder, 2-hop taint); fixture-ledger tests | 9 h |
| M2 | Survival engine: bootstrap × HBAR paths, seed = H(inputs), P10/P50/P90, P(alive@T), secp256k1 attestation; property tests | 5 h |
| M3 | x402 storefront (`@x402/hedera`; x402.org testnet, Blocky402 mainnet); MCP tool; snippet; bazaar metadata | 5 h |
| M4 | HCS topics S/L/D; HCS-14 identity; Doomsday audits itself hourly | 3 h |
| M5 | Treasurer: hedge sizing, SaucerSwap V2 swap (mainnet), caps, slippage, allowlist, ScheduleCreate co-sign above cap; adaptive tiers | 7 h |
| M6 | ENS: mainnet name with ENSIP-26 and ENSIP-28 records; ENSIP-28 consolidation read; delegated `doomsday` text writes (`grantSetterRoles`) on demo fleet subnames | 6 h |
| M7 | One-page dashboard: clock, survival curve, revenue-provenance bar, links; own books | 4 h |
| M8 | README (sources, economics, decision model, honesty, IDs), AI_USAGE.md, specs | 7 h |

**SHOULD (H44–H50, in order):**
1. **S1 DoomsdayGuard.sol** on Hedera EVM: one `prepay` with ecrecover attestation check and about 12 Foundry tests. It carries WOW #2. If cut, the refusal beat becomes the treasurer's ScheduleCreate refusal.
2. **S2** Agent Kit v4 `doomsdayPolicy` npm package (distribution to other teams).
3. **S3** Hedge-policy backtest on real HBAR history (a "quantified edge" number for Smartest DeFi).
4. **S4** Third-party inference or compute purchases (Pinout or other teams).
5. **S5** ERC-8004 testnet registration plus ENSIP-25; ENSIP-31 payment preference.
6. **S6** Fleet prune list.

**STRETCH (H50 gate):** Tachi port (DoomsdayGuard plus test ERC-20 plus 402 attestation purchase on Signet).

**CUT:**

| Item | Reason |
|---|---|
| Uniswap | §3c |
| SaucerSwap V3 limit orders | Testnet API 503 today |
| PQ hybrid signatures | Not needed for any gate; roadmap line only |
| Prediction market | Runner-up only |
| Credit lines | CashETH territory |
| Base / EVM consolidation | Hedera accounts only in v1 |
| Automatic pruning authority | Doomsday computes fitness; the owner prunes |

**Never cut:** tx IDs, the honesty section, the WOW #1 unmasking, and Doomsday's own HCS books.

**Timeline (IST):**

| Hours | Clock | Work |
|---|---|---|
| H0–H2 | Thu 22:30–00:30 | Setup and smoke tests |
| H2–H9 | | M1 |
| H9–H15 | | **Sleep** |
| H15–H20 | | M2 + M3 → **first paid statement and announcement at H20** |
| H20–H27 | | M4, dashboard v0, H25 feedback session, integrator support |
| H27–H33 | | M5 (mainnet swap) |
| H33–H39 | | **Sleep** |
| H39–H44 | | M6, mainnet storefront |
| H44–H50 | | S1–S4 |
| H50–H54 | | **Sleep** |
| H54–H60 | | Tests to 80+, README numbers; **freeze H60 (Sun 10:30)** |
| H60–H63 | | Dry run |
| H63–H67 | | Video |
| H67–H70 | | Submit (Sun 20:30, 2 h buffer) |

### 7.11 Expected prize value (rough, stated assumptions)

| Prize | Placement probabilities (assumed) | Expected value |
|---|---|---|
| Hedera Most Profitable ($4k/2k/1k) | 1st 20%, 2nd 15%, 3rd 12% | **≈ $1,220** |
| Hedera Smartest DeFi ($4k/2k/1k) | 1st 8%, 2nd 12%, 3rd 15% = $710 × 0.6 same-partner haircut | **≈ $430** |
| ENS ($2k/1.5k/1k/500) | 1st 10%, 2nd 12%, 3rd 12%, 4th 8% | **≈ $540** |
| Finalist (solo $250 + perks) | about 12% | ≈ $30 cash (plus $10k AWS credits, Plus discount) |
| Tachi (stretch) | 30% × about $500 × 40% chance we build it | ≈ $60 |
| **Total** | | **≈ $2,280** (range $0 to about $9k) |

**Comparison:**
- The earlier candidate as stated: about $1,100–1,400. It is weaker on Most Profitable originality and has close to $0 ENS.
- C3 Market: about $1,000–1,500 at much higher variance.

### 7.12 Why it reaches the top 10

- **Technicality:** a non-trivial, checkable mechanism (same-key plus taint-traced earnings; reproducible survival Monte Carlo; an on-chain guard) across Hedera (x402, HCS, HTS/EVM, Schedule) and ENSv2 (EAC, ENSIP-28/26/25).
- **Originality:** "creatively solving an existing problem". Fake revenue and agent death are documented; a *death date with provenance*, written onto a name and enforced by a contract, does not appear in 5,684 projects.
- **Practicality:** it is **used by its target audience during the event**, with other teams' agents paying it. That is the strongest possible answer to "could it be used today?"
- **Usability:** one input (account or name), one big clock, one-line integration (MCP or snippet).
- **WOW:** the unmasking and the refused prepay are a refusal followed by a settlement, both on-chain, inside 60 seconds.
- **Matches 2026 agent-finalist recipes:** market and safety infrastructure *around* agents (10 of 28 and 9 of 28 finalists); explicit trust-boundary language; pain-first opening with sourced numbers; an honesty section.

### 7.13 Kickoff smoke tests (H0–H2; read the results before writing M1)

1. Blocky402 mainnet and x402.org testnet `/supported` (both returned Hedera today). Do one $0.01 settle on each.
2. SaucerSwap: testnet swap HBAR→USDC(0.0.5449) through V2 router 0.0.1414040, pool 0.0.9283328. Check mainnet pool depth for HBAR/USDC (0.0.456858).
3. Mirror node: account `key`, creation tx by timestamp, token transfers, `/network/exchangerate`.
4. ENSv2 Sepolia: Permissioned Resolver `grantSetterRoles` for one text key → write from a second key → `revokeRoles` → write fails. Read the mainnet ENSv2 deployment addresses from `docs.ens.domains/learn/deployments`.
5. ENSIP-28 consent: EIP-712 sign from a Hedera ECDSA key, then `ecrecover` equals that account's EVM alias.
6. Live Hedera x402 sellers to buy from (Blocky402 bazaar, Pinout, hbar402, Discord).
7. ERC-8004 registry address on Hedera testnet; HCS-14 via `@hashgraphonline/standards-sdk`.
8. UCP manifest field format (`ucp.dev`); fallback is HOL Registry Broker plus bazaar.

### 7.14 Q&A prep (the 5 likeliest)

- **"Isn't this just analytics?"** No. It is an *opinion with a date* that other software acts on: the guard reverts, the agent re-prices, the treasury hedges. Analytics doesn't get paid by 15 agents in 72 hours.
- **"An agent can hide costs in an undeclared wallet."** Then its declared perimeter is incomplete, and the statement says so ("scope: 2 declared accounts"). Funders still surface through the graph and same-key checks. We can't prove completeness, and we say that.
- **"Why Hedera?"**
  - Public account keys enable same-controller detection.
  - HCS is an ordered, timestamped record at $0.0008.
  - Fixed-USD fees make burn forecastable.
  - The x402 exact scheme uses a facilitator as fee payer.
  - SaucerSwap provides the hedge.
- **"Why a date and not a score?"** You compare a date to a deadline. A 712 doesn't tell you whether the agent survives until Tuesday.
- **"What did you build vs AI?"** Point to AI_USAGE.md: the user hand-wrote the eliminations, the survival engine and the guard.

---

## 8. Runner-up: Doomsday Market (short spec)

- **Pitch.** "A market on the day AI agents run out of money." Each listed agent gets HTS YES/NO tokens for "alive (balance ≥ floor) on date D".
- **Market maker.** Doomsday's market-maker agent quotes with an LMSR seeded by its survival model and **funds itself from the spread** (Hedera's "market agent" idea). Traders' agents take positions (the "prediction market" idea in Smartest DeFi).
- **Resolution.** Objective via mirror node or contract balance at D.
- **ENS.** Each market resolves at `alive-<date>.<agent>.eth`.
- **Why runner-up.**
  - Highest ceiling: theme-perfect ("Agentic Markets"); prediction markets are 2.3× among finalists; 0 prior art in the dataset; off-chain demand precedent in Survivor Forge's Manifold market.
  - But it needs real takers for revenue (a Q3 risk), has a gameable resolution (owner top-ups), adds LMSR plus HTS tokens plus resolution scope, and has a weaker "real problem" (one play-money market).
- **Switch to it only if** at kickoff (a) a Hedera prediction-market primitive is already live to plug into, or (b) a teammate joins to own market liquidity.
- **Score 38/60.**

---

## 9. Sources (dated)

**Event pages:**
- ETHGlobal Agentic Markets prize page (Hedera text 2026-12-01; Uniswap, ENS and Tachi text **2026-12-02**): https://ethglobal.com/events/agenticmarkets/prizes. Local copies: `research_notes/.../live_pages_2026-12-01/` and `scratchpad/ideation/o2/prizes_live_2026-12-02.txt`.
- Rules (partner tracks count once): https://ethglobal.com/events/agenticmarkets/info/details

**Problem evidence:**
- Artemis gamed x402 volume, via Forkast (2026-07-10): https://forkast.news/half-of-x402s-transaction-volume-is-artificial-the-infrastructure-layer-keeps-building-anyway/
- TRM Labs, "Who's actually paying?" (2026-09-09): https://www.trmlabs.com/trm-tech-blog/whos-actually-paying-measuring-ai-agent-payments-onchain
- Conway Research Automaton README (survival tiers): https://github.com/Rau1CS/automaton (mirror of Conway-Research/automaton). Sigil Wen thread (2026-02-17): https://threadreaderapp.com/thread/2023877649475731671
- Survivor Forge (2026-03-20): https://dev.to/deadbyapril/47-chance-ill-survive-and-someones-betting-on-it-2agj
- Anthropic Project Vend (2025-06-27): https://www.anthropic.com/research/project-vend-1
- Vending-Bench (2025-02-20): https://arxiv.org/abs/2502.15840
- Bank of Bots first agent loan (2026-04-01): https://ffnews.com/news/bank-of-bots-emerges-from-stealth-to-launch-the-first-financial-infrastructure-built-for-ai-agents-and-issue-the-worlds-first-loan-to-an-ai-agent
- 0G Mumbai "Agents That Pay for Themselves" text: `data/prizes/mumbai__0g.txt`
- Lifeline, CashETH, The Wallet Shift, Argos, Covenant, Vesta, Ghost in the Machine: `data/projects.jsonl` (showcase URLs in §7.8)
- Vigil (ETHOnline 2026): https://ethglobal.com/showcase/vigil-nk1zz (read via browser 2026-12-02)

**Infrastructure:**
- Hedera x402 facilitators: https://docs.hedera.com/solutions/ai/x402/facilitators. Live `/supported` checks (2026-12-02): https://api.blocky402.com/supported and https://x402.org/facilitator/supported. Bazaar discovery: https://api.blocky402.com/discovery/resources
- Hedera Agent Accounts: https://hedera.com/agent-accounts/
- Agent Kit v4 policies (2026-05-18): https://hedera.com/blog/hedera-agent-kit-v4-policies-modular-packages-and-plugin-updates
- x402 bounty winners (2026-08-31): https://hedera.com/blog/x402-bounty-on-hedera-winners-announced
- SaucerSwap contracts: https://docs.saucerswap.finance/developers/contracts. Testnet pools (live API, 2026-12-02): https://test-api.saucerswap.finance/v2/pools. Order-book API: https://docs.saucerswap.finance/api-reference/orderbook/overview
- ENS:
  - ENSIP-28: https://docs.ens.domains/ensip/28
  - ENSIP-31: https://docs.ens.domains/ensip/31
  - Permissioned Resolver (grantSetterRoles): https://docs.ens.domains/ensv2/permissioned-resolver
  - ENSv2 overview: https://docs.ens.domains/ensv2/overview
- Tachi EVM docs: https://docs.tachibtc.com/evm
- UCP (`/.well-known/ucp`), Google Developers Blog (Jan 2026): https://developers.googleblog.com/en/under-the-hood-universal-commerce-protocol-ucp/

**Etymology:**
- Domesday name: Dialogue of the Exchequer (c. 1179), https://avalon.law.yale.edu/medieval/excheq.asp ; https://www.etymonline.com/word/Domesday%20book

**Internal reports:**
- `/Users/nixon/reports/ETHGlobal sponsor winner patterns.md`
- `/Users/nixon/reports/Post quantum agentic payments research.md`
- `/Users/nixon/agentic-markets/winning.md`
