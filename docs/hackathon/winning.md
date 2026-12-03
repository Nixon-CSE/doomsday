# winning.md: how we win ETHGlobal Agentic Markets (A to Z)

**Status:** created 2026-11-26. This is a living document, so update it whenever facts change. Re-verify the live pages at kickoff (Thu Dec 3, 22:30 IST) and on Fri Dec 4.

**Sources:**
- Live event pages (checked 2026-11-26).
- Research report: `/Users/nixon/reports/ETHGlobal sponsor winner patterns.md`.
- Research notes and data: `/Users/nixon/research_notes/ETHGlobal sponsor winner patterns/`.
- First idea session: `.../IDEATION_2026-11-23.md`.
- New research on agents, payments and post-quantum: `/Users/nixon/research_notes/Post quantum agentic payments research/`. The report lands in `/Users/nixon/reports/`.

**Goal:** win the ETHGlobal finalist prize and partner prizes (Hedera, Uniswap Foundation, ENS) with one product.
**Direction (user, 2026-11-26):** Agents + Payments + Quantum (post-quantum).
**The one law (user):** solve a **real, existing, documented problem** with a **simple solution**. Don't invent problems, and don't over-build.

---

## A. The event at a glance

| Item | Value (IST) | UTC / EST |
|---|---|---|
| Format | Async online. Billed as "December 3 – 10, 2026" | |
| **Apply deadline** | **Wed Dec 2, 22:30** | 17:00 UTC |
| Team formation and brainstorming | Thu Dec 3, 20:30 (1.5 h); Fri Dec 4, 00:00 (1.5 h) | |
| Opening ceremony | Thu Dec 3, 22:30 | 12:00 EST |
| **Hacking begins** | **Thu Dec 3, 22:30** | 17:00 UTC |
| Project feedback session | Fri Dec 4, 23:30 (2 h). Use it. | |
| **Submission deadline** | **Sun Dec 6, 22:30. No late entries.** | 12:00 EST |
| **Hacking window** | **72 hours** | |
| Finalist live judging | Mon Dec 7 (slot appears on the Hacker Dashboard) | |
| Post-event / closing | Thu Dec 10 | |

- Event page: https://ethglobal.com/events/agenticmarkets
  - The overview page renders in JavaScript. Use Playwright or Chrome; WebFetch returns a 500.
- Rules: https://ethglobal.com/events/agenticmarkets/info/details
- Prizes: https://ethglobal.com/events/agenticmarkets/prizes

## B. Prizes (as of 2026-11-26)

**"$50,000 available in prizes".**

**Partner prizes.** All three still say "Prize details coming soon".

| Partner | Pool |
|---|---|
| Hedera | $15,000 |
| Uniswap Foundation | $5,000 |
| ENS | $5,000 |

**Finalist prizes, paid per person.**

| Team size | Prize / person | Travel / person |
|---|---|---|
| Solo | 250 USDC | none |
| 2 people | 250 USDC | 250 USDC |
| 3–5 people | 1,000 USDC | 500 USDC |

- Every finalist also gets $828 off ETHGlobal Plus, a finalist hoodie and $10,000 in AWS credits.
- Travel reimbursement is for one in-person ETHGlobal hackathon within 365 days.
- **Team-size implication:** a solo finalist earns $250. A 3-person finalist team earns $3,000 plus $1,500 travel. Adding teammates at the team-formation sessions is a real option. Weigh that against the AI-contribution rule (section E) and against coordination cost.

**Prize history (the page has changed twice):**
- Nov 23 morning: Hedera $15k, 0G $15k, Uniswap $5k.
- Nov 23 evening: Uniswap $5k and ENS $5k only.
- Nov 26: Hedera $15k, Uniswap $5k, ENS $5k.

0G is gone. **Keep checking.**

## C. Rules we must obey

**Tracks:**
- **From Scratch (classic):** all project work begins after kickoff (Dec 3, 22:30 IST). Prior project-specific code, designs and assets are not allowed; public libraries and starter kits are fine. Projects built before the event lose eligibility for partner prizes and the finalist category.
- **Extend Open Source / Ship a Feature (continuity):** you may build on an existing codebase, but must document what existed before versus what is new. Partner eligibility "may vary".
  - Some partners run continuity-only blocks. At Mumbai: Uniswap $5k, ENS $3k, Hedera $750.
- **Default:** From Scratch. Before kickoff we may do research and choose the idea, but write no project code.

**Version control:** commit often. Large single commits or a missing history can disqualify. The user makes all commits; Claude provides the commands.

**Include everything:** the GitHub repo must clearly separate new work from reused work.

**Partner prizes:** pick up to 3 at the last submission step. Multiple tracks from one partner count as 1. This selection is the only way partners see the project.

**Two submission modes:**
- (1) Finalist + Partner Prizes, which means presenting live if selected.
- (2) Partner Prizes Only, which needs a per-partner explanation, feedback and comments.

We choose (1).

## D. Judging: what the rubric says vs what it means

| Criterion | Official wording | What actually scores (evidence from 102 finalists and about 230 partner winners) |
|---|---|---|
| Technicality | "How complex is the problem … how sophisticated is your solution?" | A hard real problem solved cleanly; one non-trivial mechanism; tests; a hard bug you explain |
| Originality | "new idea or creatively solving an existing problem" | **Creatively solving an existing problem** scores. The angle is new; the problem is not. |
| Practicality | "How complete and functional … used by its target audience today?" | Working live demo (91% of finalists vs 77% of others); real users named; today, not 2035 |
| Usability | "UI/UX/DX" | A one-screen flow; DX counts for SDKs and tooling |
| WOW | "lasting impression" | One watchable moment: a refusal and then a settlement, live on-chain, with an explorer link |

- **Round 1 is async:** judges read the video, README and showcase text. Typically about the top 20% advance.
- **Live round:** 7 minutes (4-minute demo + 3-minute Q&A).
- Prepare answers to the stated questions: what inspired you, which tools and why, which challenges and how you solved them.
- **Finalists are about 1–2% at async events.** 73% of async finalists won no partner prize. Partner judging and finalist judging are separate games, and we play both.

## E. AI-use rules (an eligibility gate)

- **AI_USAGE.md** in the repo: which files and assets were AI-generated or AI-assisted, and how.
- "AI tools should assist … not create the entire project." A project with no meaningful team contribution can lose partner and finalist eligibility.
  - The user must own the core design decisions and write meaningful code, and we document that honestly.
- Spec-driven work (specs, prompts, plans, including this file) must be committed in the submission repo.

## F. Demo video rules (ETHGlobal)

- 2–4 minutes; shorter or longer is auto-rejected. At least 720p. Don't speed it up. Don't record on a phone.
- Your own voice. No TTS or AI voiceover, and no music-with-captions instead of talking.
- Intro / backstory under about 20 seconds. At most 4 bullet points per slide. No background noise.
- Partner tracks may want extras, such as a HashScan link on screen (Hedera) or saying "Uniswap" and showing the integration.

## G. What wins (patterns from 5,684 projects, 12 events)

1. **A real, recognisable problem**, opened with a pain point or a hard number. Finalists did this about twice as often (17% vs 9%).
2. **A simple, enforceable mechanism** the agent is bound by: escrow, mandate, budget, stake, settlement rule. Not "an assistant that does X".
3. **The LLM sits outside the trust boundary, and we say so:** "the agent proposes, the chain enforces"; "never signs"; "cannot exceed". (32% vs 15% among 2026 agent finalists.)
4. **Proof a stranger can check:** tx IDs, deployed addresses, names that resolve, HashScan or explorer links, tests.
   - Late-2026 Uniswap 1st places had 86–351 tests.
5. **A dense "How it's made":** named standards, callbacks and endpoints, numbers (finalists 9 vs 4), and one hard problem solved.
6. **An honesty section:** what is real, mocked or simulated, plus known limitations. Judges tolerated honest shortcuts and punished faked decisions.
7. **One watchable moment:** an agent's unsafe action refused by the mechanism, then a correct settlement.
8. **Partner tech that is load-bearing**, so removing it breaks the product.
9. **A one-line "X for Y" pitch** that judges get in 5 seconds.

## H. What loses (saturated; never the headline)

- Chat-to-transaction DeFi copilots (0 of 25 won at Open Agents).
- Agent LP rebalancers; dynamic-fee, MEV and depeg hooks; private RFQ and batch hooks.
- Copy-trade and stop-loss bots.
- Agent identity registries and "ENS profile for agents" (lift 0.73; ENS + agent + registry placed 2 of 41).
- Agent-hires-agent marketplaces (lift 0.33).
- Generic x402 pay-per-call data or inference sellers (8+ Hedera winners already).
- iNFT pets and coaches; pure P2P swarms.
- Building in a problem that doesn't exist yet. Over-engineered multi-component systems.
- **Quantum warning:** "PQ hybrid agent wallets" already exist as prior art (ETHGlobal Cannes 2026, from earlier Aevum research). Generic "quantum-safe wallet" is not new.

## I0. PUBLISHED TRACKS (read live 2026-12-01 via Playwright; copies in research_notes/Post quantum agentic payments research/live_pages_2026-12-01/)

**Hedera, $15,000** (one partner pick covers all three tracks):

**Most Profitable Agent: $7,000 (4k / 2k / 1k).** "An agent that costs money to run is a tool. An agent that earns more than it costs is a business." The agent must earn from real counterparties, pay for its own inference, data and compute, and keep running without top-ups. The healthiest books win.
- **Ideas:**
  - Service agent: sells via x402, pays its own model costs.
  - Subcontracting agent: takes a job, hires other agents, keeps the margin.
  - Market agent: makes markets in HTS tokens and funds itself from the spread.
  - Adaptive agent: raises prices, cuts spending, or shuts down gracefully as its balance changes.
- **Must:**
  - An agent with its own Hedera account that both earns and spends: at least one payment received for work done, and at least one of its own inputs paid for.
  - A revenue and cost ledger for the demo period, viewable on HashScan.
  - Revenue from counterparties other than the builder; payments from your own wallets don't count.
  - A README covering setup, architecture and the economic model.
  - A video of 5 minutes or less showing the agent earning and spending.
- **Extra points:**
  - mainnet with real revenue, however small;
  - **earning from other teams' agents during the hackathon**;
  - ledger published on HCS;
  - discoverable through UCP or a directory;
  - ERC-8004 or HCS-14 identity.

**Smartest DeFi Agent: $7,000 (4k / 2k / 1k).** "We're judging how smart and useful your agent is, not how much it makes."
- **Ideas:**
  - news trader on a prediction market;
  - liquidation guardian;
  - smart DCA;
  - SaucerSwap limit-order manager;
  - treasury agent that proposes moves for a multisig to approve.
- **Must:**
  - An AI agent that decides on and executes at least one DeFi action on Hedera testnet or mainnet.
  - A README explaining how the agent makes its decisions.
  - A video of 5 minutes or less.
- **Extra points:**
  - live data;
  - guardrails: spending limits, or human approval for large moves;
  - decision audit trail on HCS;
  - multiple agents coordinating or competing;
  - pays for its own data via x402;
  - ERC-8004 or HCS-14 identity.

**Built on Hedera (continuity only): $1,000**, split evenly among qualifiers.

**Tachi, $1,750 (1k / 500 / 250): "Best Agentic App on Bitcoin with Tachi".**
- Deploy a contract with Tachi on Bitcoin Signet and show a working end-to-end flow.
- Inspirations:
  - x402 agent-to-agent payments;
  - an ERC-8004 marketplace with ERC-8183 escrow;
  - guarded DeFi that shows both an allowed and a rejected action.
- Docs: https://docs.tachibtc.com/evm

**Uniswap Foundation $5k and ENS $5k: PUBLISHED 2026-12-02.** Copy: research_notes/Post quantum agentic payments research/live_pages_2026-12-01/prizes_live_2026-12-02.txt.

**Uniswap.**
- "Build with Uniswap", From Scratch: **$3k (1.5k / 1k / 500)**.
- A $2k block is for continuity participants only.
- Covers any part of the Uniswap stack: API, v2/v3/v4, CCA, hooks, repo improvements, tooling.
- Must have: public repo, **FEEDBACK.md**, the feedback form (https://developers.uniswap.org/hackathon-feedback) with a link to it, and a README pointing to contracts and lines of code.

**ENS: "Best Integration of AI Agents with ENSv2", $5k (2k / 1.5k / 1k / 500).**
- The brief, quoted:
  - "agents that pay for themselves, trade onchain, and talk to each other"
  - "Manage your agent fleet as a subtree… spawn new agents under it, or let an evolutionary loop prune the weak ones and regrow the fleet"
  - "Use Enhanced Access Control to delegate the rights to edit specific records of your name to an agent"
  - "Publish what an agent does and how to reach it over MCP or A2A, link its name to its entry in an onchain agent registry, list the accounts it operates with each account's signed consent, and declare which assets and chains it prefers to be paid in"
- These map to ENSIP-26, 25, 28 and 31.
- Must have: ENS obviously improves the agent's identity or discoverability; names **registered on Sepolia or Mainnet and resolving** (bonus for Mainnet); no hard-coded values; **a working live demo link** ("a video alone won't qualify").

**Finalist prizes:** "for the top 10 teams", same per-person table as before.

**Rules and staking:**
- The "start" page confirms each member stakes ETH individually; the stake comes back within about 4 weeks after you submit.
- Check-ins happen through the dashboard. The feedback session is Fri Dec 4, 23:30 IST.

**Ecosystem warning:**
- Bonzo Finance, Hedera's Aave-fork lender, lost $9.05M in an oracle exploit on July 11, 2026 and paused. DefiLlama showed $0 in active loans on Nov 13, 2026.
- So a "liquidation guardian on Hedera" has no live lending market to guard. Verify before relying on it.

## I. Hedera playbook (the Mumbai template, kept for reference; superseded by I0 above)

**Mumbai template (most recent).**

*1. "AI Agents That Pay: x402 on Hedera" ($6.5k: 3k / 2k / 1.5k).* Qualification requirements:
- an x402-protected endpoint settling on Hedera testnet or mainnet through a listed facilitator (Official x402, Ax402, Blocky402) or your own;
- an agent or client that finds the endpoint and completes a paid request end to end, **with no human approving**;
- a README with setup, architecture, the payment flow and the **Hedera tx ID of a settled payment**;
- a video under 5 minutes **showing settlement with a HashScan link**.

Extra points:
- spending controls (budgets, per-merchant limits, allowlists, human approval above a threshold);
- HCS-14 or ERC-8004 identity;
- an **HCS topic as a tamper-evident spend log**;
- A2A or ACP negotiation;
- HTS USDC settlement or HTS custom-fee revenue splits;
- Scheduled Transactions for subscriptions;
- Hedera Agent Kit or Hedera Network MCP.

*2. Tokenize with ATS / Stablecoin Studio* ($5k).

*3. "No Solidity Allowed"* ($2k): JS or Python SDK, at least 2 native services, no contracts.

*4. Continuity* ($750).

**Evidence bar:**
- 2026 winners were live on testnet (mirror-node checked).
- Earlier winners that settled x402 on other chains would fail today's rules.
- Use the native SDK; HCS as more than a log is unexplored.
- Under-used by winners:
  - x402 `upto` metered scheme (3 repos);
  - HTS custom fees (7);
  - allowances as spending caps (6);
  - ThresholdKey co-signing (7);
  - HCS consensus ordering used as a mechanism (0).
- **Reference winner:** CashETH (Mumbai x402, 1st). Working capital for agents holding unpaid invoices: 55k LOC, 135 tests, nearly every bonus item.

**Docs:**
- https://docs.hedera.com/solutions/ai/x402 (how-it-works, pay-with-x402, merchant-integration, facilitators, exact-scheme)
- Agent Kit: https://docs.hedera.com/solutions/ai/agent-kit
- Hosted MCP: https://docs.hedera.com/solutions/ai/hosted-mcp-server
- Scaffold HBAR: https://docs.hedera.com/solutions/tools/scaffold-hbar
- x402 repo: https://github.com/x402-foundation/x402
- Hedera Skills plugin for Claude Code (ETHGlobal Mumbai workshop)
- Testnet USDC (HTS) seen in winners: 0.0.429274. Verify before use.

## J. Uniswap Foundation playbook ($5k; expect "Build with Uniswap")

**Mumbai template:**
- "Build on or integrate any part of the Uniswap stack": API, v2/v3/v4, CCA, hooks, improvements to official repos, tooling.
- Qualification:
  - public repo;
  - **FEEDBACK.md**;
  - the **Uniswap Developer Feedback Form** (https://developers.uniswap.org/hackathon-feedback) linking to it;
  - "README clearly points to the relevant contracts and lines of code".
- Mumbai also had a continuity-only block.

**Do:**
- FEEDBACK.md with `#L` line links (only 2 winners ever did this).
- Developer Platform API key; call the Trading API **server-side** (browser calls fail).
- Real TxIDs. The Trading API does not cover Base Sepolia, so API legs mean small mainnet trades on a supported chain. Hooks can live on Sepolia, Unichain Sepolia or Base Sepolia.
- Fork tests against real deployments.

**Under-used:**
- CCA (2 winners);
- permissioned pools (1);
- Trading API `/plan` (needs the `x-chained-actions-enabled` header);
- `integratorFees`;
- the LP API;
- uniswap-ai skills (`npx skills add Uniswap/uniswap-ai`): pay-with-any-token, CCA, permissioned pools.

**Gap:** agents as counterparties, not just operators of a position.

## K. ENS playbook ($5k; expect ENSv2)

**Mumbai template:** "Best Use of ENSv2".
- **ENSv2 is live on Ethereum mainnet.**
- Features to build with:
  - hierarchical registry;
  - wildcard resolution;
  - Enhanced Access Control roles;
  - Permissioned Resolvers;
  - record and namespace aliasing;
  - expiring, revocable or non-transferable subnames.
- "Bonus points … agents as namespaces, each with their own identity and permissions".
- Qualification:
  - ENSv2 on mainnet or Sepolia, **central to the product, not cosmetic**;
  - **no hard-coded values**;
  - live demo link and open-source code.

**Evidence:**
- Placed winners used a non-lookup primitive 97% of the time, vs 65% of pool winners.
- Winning pattern: ENS as a **key directory / PKI**, an authority tree, or a live CCIP-Read surface.
- Sepolia ENSv2 names from Tokyo and ETHOnline **no longer resolve**. Prefer mainnet ENSv2 or a durable CCIP gateway.

**Standards:**
- ENSIP-25 (agent registry verification);
- ENSIP-26 (`agent-context`, `agent-endpoint[mcp|a2a|web]`);
- ENSIP-27/28/31 (node roles, name-owned accounts, payment preferences; no winner has used these yet).

**Tools:**
- ens-cli: https://github.com/ensdomains/ens-cli
- ENSv2 docs: https://docs.ens.domains/ensv2/overview/
- https://docs.ens.domains/building-with-ai/

## L. Stacking strategy

- Async events stack about 3× less than in-person ones: 7.4% of winners took 2+ sponsors.
- **No project has ever won both Hedera and Uniswap.** Only 5 of 237 ENS winners also won Uniswap.
- **Rule:** enter a partner only if its tech is load-bearing.
- Natural fits for agents + payments:
  - **Hedera** for the payment rail (x402, HTS USDC, HCS audit, Scheduled Tx);
  - **ENS** for identity, keys and authority (ENSv2 roles, key records).
- **Uniswap** only if a swap or market is truly core.

## M. The "real integration" standard (non-negotiable)

- Every partner claim maps to a tx ID, address or name that resolves, plus a file and line link in the README.
- No mocks presented as live. Label every simulation.
- Fail closed: if a dependency is down, the agent refuses. It never fakes a decision.
- Keep keys out of the repo. One past winner committed an RPC key.

## N. Repo checklist

- README:
  - problem, with sources;
  - one-line pitch;
  - architecture diagram;
  - setup;
  - flow;
  - deployed addresses and tx IDs;
  - "How it's made";
  - **honesty section** (built this week vs reused, mocked, limitations).
- AI_USAGE.md; specs, prompts and plans (including this file).
- FEEDBACK.md if entering Uniswap.
- Tests on the critical paths; ideally CI.
- Live non-localhost demo link.
- Clean incremental commit history.

## O. 3-minute demo structure

1. 0:00–0:20: the pain, with a real number or incident.
2. 0:20–0:40: the one-line solution and who uses it.
3. 0:40–2:10: the live flow on screen, including the refusal moment and the settlement with an explorer link.
4. 2:10–2:40: proof and numbers (tests, tx IDs, latency, cost).
5. 2:40–3:00: what's real vs simulated; close.

The live round gets 4 minutes, so keep a 1-minute deeper cut ready.

## P. 72-hour solo time plan (template; fill in once the idea is locked)

| Block (from kickoff) | Work |
|---|---|
| H0–H2 | Repo, spec, AI_USAGE.md; verify addresses and endpoints; first commit |
| H2–H20 | Core mechanism and contracts or services, with tests. First end-to-end tx by H20 |
| H20–H26 | Sleep (non-negotiable) |
| H26–H44 | Agent loop; partner integrations; real tx IDs; Fri feedback session at H25 (Dec 4, 23:30 IST) |
| H44–H50 | Sleep |
| H50–H60 | UI, README, FEEDBACK.md, tests; full dry run |
| H60–H63 | **Feature freeze at H60** (Sun Dec 6, 10:30 IST); bug fixes only |
| H63–H67 | Record the video in your own voice; edit |
| H67–H70 | Submit (target **Sun 20:30 IST**, 2 h buffer) |

**Cut rule:** cut features before cutting correctness. Never cut proof (tx IDs), the honesty section, or the watchable moment.

## Q. Before kickoff (allowed: research and setup, not project code)

- [ ] **Apply to attend by Wed Dec 2, 22:30 IST** (the user does this).
- [ ] Decide solo vs team (see section B).
- [ ] Lock the idea: a real problem, evidence collected, prior art checked.
- [ ] Accounts and keys: Hedera testnet account (portal), HashScan; Uniswap Developer Platform API key; ENS mainnet name budget or a Sepolia plan; LLM API key; wallets funded from faucets.
- [ ] Read the docs in sections I, J and K.
- [ ] Check whether quantum tooling actually runs (library choice). Reading only.
- [ ] Re-check the prize pages on Dec 2 and Dec 3.

## R. Q&A prep

- **Why now?** Evidence the problem exists today.
- **Who uses it tomorrow?** Name the user.
- **What's mocked?**
- **What breaks if you remove Hedera, Uniswap or ENS?**
- **What did you build vs what did AI generate?**
- **For quantum:** Why does this need post-quantum today? What is the threat model: harvest-now-decrypt-later or forgery? Isn't this premature?

## S. The quantum direction: gates it must pass (research in progress)

The user wants Agents + Payments + Quantum. A quantum angle **wins only if** all four hold:

1. **The problem is real today.** Something is harmed or exposed now: harvest-now-decrypt-later of payment or agent data on public ledgers, long-lived signed authorizations, or compliance deadlines institutions must meet. Not "someday quantum breaks ECDSA".
2. **It runs on partner infrastructure.** PQ verification or encryption runs on Hedera, the EVM, ENS or off-chain with on-chain anchoring, within gas and latency limits, in 72 hours.
3. **It is simple.** One clear flow, and quantum is a property of it, not the whole pitch.
4. **It is not prior art.** It must differ from PQ hybrid wallets (Cannes 2026) and other PQ hackathon projects.

**Background from earlier work (verify):**
- NIST FIPS 203/204/205 (ML-KEM, ML-DSA, SLH-DSA) were finalised in Aug 2024.
- NIST IR 8547: classical signatures deprecated after 2030 and disallowed after 2035 (earlier note says finalised 2026-10-27; verify).
- tlock/drand is not post-quantum.
- The user has PQ build experience: ZeroHour/Hourglass on QoreChain (ML-KEM-1024, ML-DSA-87) and the Aevum work.

**Research questions now running:**
- threat timeline and regulation;
- PQ on the EVM, Hedera and ENS (gas, libraries, EIPs);
- how agentic payment protocols (x402, AP2, ACP, Visa TAP, UCP, ERC-8004) use cryptography, and where PQ matters;
- HNDL on public ledgers (stealth addresses, encrypted memos, HCS);
- prior PQ hackathon projects and their outcomes;
- how simple past winners' solutions really were.

### VERDICT (2026-11-26; report: `/Users/nixon/reports/Post quantum agentic payments research.md`)

**Quantum is needed, but narrowly.** Make post-quantum the receipt, not the pitch.

**PQ matters today in only two documented places:**
1. **Signed payment evidence that must outlive its key.**
   - AP2 calls its mandates and receipts "non-repudiable" but leaves retention out of scope.
   - Records must be kept for years: card disputes run up to 540 days, EU AMLR Art. 77 and US BSA require 5–10 years.
   - NIST IR 8547 (final 2026-10-27) deprecates ECDSA and Ed25519 after 2030 and disallows them after 2035.
   - draft-uppalapati: once a quantum computer exists, unanchored records "become repudiable simultaneously".
2. **Agent data encrypted with ECDH on permanent public logs.**
   - The Fed (FEDS 2025-093), Zcash ZIP 2005 and the EDPB guidelines (July 2026) all say this is harvestable now.
   - HCS-10 agent messages are plaintext JSON. The only encrypted-mailbox proposal (HIP-1334) uses RSA or secp256k1.

**PQ does not matter for:**
- Per-request x402 signatures, which expire in 60–180 s.
- Documented agent losses (AIXBT ~$106k: dashboard compromise; Grok/Bankr ~$150–204k: prompt injection). PQ would have stopped neither.
- Commit-reveal or sealed-bid designs: hash commitments are already quantum-safe.

**Prior art:**
- About 44 PQ projects on ETHGlobal produced 3 finalists (EthVaultPQ, EVM PORST, Quantum Smart Wallet), all deep crypto engineering.
- Every agents + PQ product won nothing: Leash, Post Quantum Agent, Aegis Wallet, Nexora, ZKward.
- Already standardised:
  - PQ stealth addresses: ERC-8441, with a TypeScript implementation and an EF working group.
  - ML-DSA in JOSE/COSE: RFC 9964.
  - Agent PQ credentials: 4 IETF individual drafts.

**Execution** (all at the application layer; Hedera gets PQ keys in 2027 and no EVM chain has a PQ precompile):
- **Off-chain:** `@noble/post-quantum` 0.7.1 (ML-DSA, ML-KEM, SLH-DSA, Falcon, X-Wing). Self-audited, not constant-time.
- **On-chain verification:**
  - Fireblocks ML-DSA-44 Solidity verifier, 1.23M gas (about $0.10 on Hedera).
  - ZKNOX ETHFALCON, 1.4M gas.
  - Hedera allows 15M gas per transaction.
- **Hedera HCS:** 1,024 B per message at $0.0008, so PQ payloads need 2–4 chunks.
- **x402:** PQ data can't go inside Hedera's exact-scheme transaction. Use an x402 v2 extension, or the opaque authorization bytes of `transferExecutor`.
- **ENSv2:** the Permissioned Resolver can hold a key record, with rotation rights scoped to that one record.
- **Not yet possible:** PQ smart accounts can't sign Permit2 (no ERC-1271).

**Pitch rule:**
- Lead with the documented payment pain. PQ comes in the second sentence, as the reason the design survives past 2030.
- Prove it with rerunnable numbers: gas, bytes, test vectors, and a forgery or decryption "oracle" demo where the classical version breaks and the PQ version holds.
- **No partner track has ever mentioned quantum.** PQ can differentiate an entry but can never qualify it for a prize. The partner gates (Hedera x402 settlement, ENSv2 central, Uniswap FEEDBACK.md) still have to be met.

**Do NOT claim:**
- keys can be broken today;
- harvesting campaigns are confirmed;
- "Hedera is quantum-resistant";
- PQ stops prompt injection;
- "first PQ agent wallet / first PQ x402";
- FIPS 206 compliance or "audited";
- HCS running hashes are SHA-384 (unverified).

**Seven ranked directions** (problem reality / simplicity, out of 5):

| Rank | Direction | Reality | Simplicity |
|---|---|:-:|:-:|
| 1 | Dispute-grade hybrid-signed (Ed25519 + ML-DSA-65) x402 receipts, hash anchored on Hedera HCS, merchant receipt key in an ENSv2 record | 4 | 5 |
| 2 | X-Wing-sealed agent negotiation and invoices on HCS, settled by x402 (about 80% shared build with #1) | 4 | 4 |
| 3 | Quantum-exposure and Permit2-hygiene scanner for agent payers | 4 | 4 |
| 4 | ERC-8441 stealth invoices for agent payees | 4 | 3 |
| 5 | PQ-authorised spend-policy changes via `transferExecutor` | 3 | 3 |
| 6 | ENSv2 PQ key directory (saturated) | 3 | 5 |
| 7 | Hybrid PQ smart account paying via Permit2 (avoid) | 2 | 2 |

**Idea not locked yet.**

## T. Operating principles (from memory)

- **Real problem, simple solution** (user, 2026-11-26).
- Unique angle; system design is a deliverable (diagram, data flows, threat model, failure modes).
- Real integrations only; be honest about what is stubbed.
- Lead-developer bar: typed interfaces, module boundaries, tests on critical paths, idempotency, retries, observability, key and contract security, README and ADR.
- Design for the sponsors so each has a reason to champion it.
- The user commits; Claude never commits or pushes.

## I1. NEW SPONSOR (seen 2026-12-03): ParticleCS / Bloxchain Protocol, $1,750 (1k / 500 / 250)

**Track: "Best Governed Agentic App with Bloxchain Protocol".** Governed accounts with on-chain guardrails: multi-actor permissions, coordinated account fleets, "review-before-settle" (sensitive actions wait on hold to be reviewed, approved or cancelled).

**Must:**
- use the latest @bloxchain/contracts (2.0.0) and @bloxchain/sdk (2.0.2), both released 2026-12-02, with the official addresses;
- deploy at least one governed Account on an official network;
- a repo with explorer and tx links;
- a 2–4 min video showing an **allowed AND a rejected action enforced on-chain**;
- the Bloxchain Builder Feedback Form (https://forms.gle/DKkTisEkeEeh7nay7), noted in the write-up.

**Networks:**
- **No Hedera.** Official testnets: Sepolia, Base Sepolia, OP Sepolia, Arbitrum Sepolia, Arc testnet, Robinhood testnet. Plus several mainnets.
- The BasicFactory clone is gas-heavy: about 16.3M gas observed on Arbitrum Sepolia, about 76.7M on Sepolia.
- Address file: github.com/PracticalParticle/Bloxchain-Protocol/blob/main/official-deployed-addresses.json

**Fit with Doomsday:**
- **Concept: very high.** Our agent vault refusing risky swaps = a governed account. The council halt = review-before-settle.
- **Chain: poor.** It needs a second leg on Sepolia or Base Sepolia, e.g. a mirrored clock plus a governed agent account.
- **Plan:** it competes with ENS for the 3rd partner pick, decided at the H40 checkpoint. Sepolia also hosts ENSv2, so one Sepolia leg could serve both.

## U00. FINAL SPONSOR LOCK (2026-12-03, 11:53 IST)

**Partner picks, in priority order:**
1. **Hedera**: Smartest DeFi Agent is the target. Most Profitable only if real outside payers appear; never faked.
2. **ParticleCS / Bloxchain**: one governed Account per agent on Base Sepolia (or Sepolia), built with the official SDK and contracts. The council becomes "review-before-settle". Show one allowed and one rejected action. Fill in their feedback form.
3. **Tachi**: the same Clock and Vault on Bitcoin Signet with a small labelled pool, one allowed and one refused swap. **Cut first.**

**Not picked:**
- **ENS:** our use was judged narrow; 4-way competition; about 8 h.
- **Uniswap:** not on Hedera, so it would be cosmetic.

**Gates:**
- H1–H3 spike for each port, or that sponsor is dropped.
- Solo: ParticleCS only; Tachi only with at least 8 h slack at H48.
- The Hedera core always ships first.

## U0. LOCKED DECISION (2026-12-02)

**Doomsday, "the Doomsday Clock for AI stampedes"** (the round-2 judge's B-core).
- **The scenario:** a fake headline makes a herd of AI trading agents stampede into the same trade.
- **Doomsday's response:**
  - its clock on Hedera detects the herd and strikes midnight, so risky trades by opted-in agents' vaults are refused on-chain;
  - a 2-of-3 AI council (three LLM vendors) checks the headline's source and can only make the rules stricter;
  - real news gets an orderly, paced exit through SaucerSwap; a fake stays halted;
  - the news wire charges per read over x402.

**Supporting files:**
- Specs: ideation/round2/option1_movie_doomsday.md
- Verdict, sources, hours, checkpoints: ideation/round2/judge_round2.md

**Partners:** Hedera Smartest DeFi Agent is primary. ENS is a stretch (no-go at H48). Tachi only if far ahead. Uniswap skipped. No PQ.

**Pool:** our own labelled testnet pool. The live one, 0.0.9283328, is mispriced about 48× and idle.

**Checkpoints:**
- H3: swap path works.
- H14
- H30: herd → halt → council loop works end to end, else fall back to the round-1 Clock.
- H40
- H48: ENS go/no-go.

**Pitch guardrails:**
- Don't claim the arXiv papers asked for a shared breaker; they recommend per-agent halts.
- The 2×2 table (no council / always halt / Doomsday) is the centrepiece.
- Report the real fooled rate across at least 20 runs.
- Replay the real HBAR misread of 2024-04-23.
- Use no Marvel names or art.

## U. Open decisions (superseded by U0)

1. The idea. Ideation restarts from Agents + Payments + Quantum once the research report lands.
2. Solo vs team (finalist payout is 4× per person at 3–5 people).
3. Which up-to-3 partners: likely Hedera + ENS, with Uniswap only if load-bearing.
4. Chains: Hedera testnet; ENSv2 on mainnet vs Sepolia.
