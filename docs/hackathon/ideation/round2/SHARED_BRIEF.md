# Round 2 shared brief (2026-12-02)

**Read this first.** Today is 2026-12-02. The idea must be LOCKED TODAY, and building starts at kickoff, Thu 3 Dec 22:30 IST. Ideation and validation only: write no project code, because the From Scratch rule forbids it.

## Event
- ETHGlobal "Agentic Markets", async.
- Hacking runs Thu 3 Dec 22:30 IST to Sun 6 Dec 22:30 IST: 72 hours.
- **Solo builder**: strong Solidity and TypeScript, and can build LLM agents.
- **Project name FIXED: "Doomsday".** The name must explain the product in one breath.
- **Finalist judging:**
  - Criteria: Technicality, Originality, Practicality ("could it be used by its target audience today?"), Usability, WOW.
  - Round 1 is async (video + README); about the top 20% go through.
  - Then the top 10 do a live 4-minute demo plus 3 minutes of Q&A.
  - At most 3 partner prizes per project. Several tracks from one partner count as one pick.

## Live prize text (authoritative; read it)
Path: /private/tmp/claude-501/-Users-nixon/f2ba78fd-af8d-4177-a3b1-6ffb8f97ab12/scratchpad/ideation/o2/prizes_live_2026-12-02.txt

**Hedera $15k** (one pick covers all three tracks):
- **Most Profitable Agent ($7k: 4k / 2k / 1k).** An agent with its own Hedera account that earns from real non-builder counterparties and pays its own inputs; revenue and cost ledger on HashScan. Extra points: mainnet; earning from other teams' agents; ledger on HCS; discoverable via UCP or a directory; ERC-8004 or HCS-14.
- **Smartest DeFi Agent ($7k: 4k / 2k / 1k).** An AI agent decides on and executes at least one DeFi action on Hedera, and the README explains how it decides. Extra points: live data; guardrails; HCS decision audit trail; multiple agents coordinating or competing; pays for its own data via x402; ERC-8004 or HCS-14.
- **Continuity ($1k).**

**ENS $5k: "Best Integration of AI Agents with ENSv2" (2k / 1.5k / 1k / 500).**
- The brief: agents "that pay for themselves, trade onchain, and talk to each other". Manage the fleet as a subtree: "spawn new agents… let an evolutionary loop prune the weak ones and regrow the fleet".
- Enhanced Access Control lets an agent edit specific records.
- Publish MCP/A2A endpoints (ENSIP-26), link the agent to a registry (ENSIP-25), list accounts with signed consent (ENSIP-28), and set payment preferences (ENSIP-31).
- Must:
  - ENS obviously improves identity or discoverability;
  - names registered on Sepolia or mainnet and resolving (bonus for mainnet);
  - no hard-coded values;
  - **a working live demo link** (a video alone doesn't qualify).

**Uniswap $5k.**
- "Build with Uniswap" From Scratch: **$3k** (1.5k / 1k / 500). The other $2k is continuity-only.
- Any part of the stack. Needs FEEDBACK.md, the feedback form, and a README pointing to lines of code.

**Tachi $1,750.** An agentic app on Bitcoin Signet through the Tachi EVM: x402 A2A, ERC-8004 + ERC-8183 escrow, guarded DeFi with an allowed and a rejected action.

## Facts verified by the round-1 judge (do not contradict without new evidence)
- **SaucerSwap testnet:** a live HBAR/USDC pool 0.0.9283328 (about 29k USDC); V2 router 0.0.1414040. SaucerSwap does NOT count for the Uniswap prize, and Uniswap v4 is not on Hedera.
- **Hedera x402:**
  - Live on testnet (Blocky402, x402.org) and mainnet (Blocky402).
  - The Hedera x402 directory has NO price or news data sellers; testnet lists only a haiku/fortune shop.
  - So "pays for its own data via x402" means buying from your own or another team's service.
- **ENSv2:**
  - NOT launched on mainnet. Mainnet names register and resolve through ENSv1, and Sepolia is the live ENSv2 path.
  - ENS per-record delegation (EAC) applies to every name on a resolver, not to a single name.
- **Bonzo** (Hedera's lender) lost about $9.05M in about 8 s on 11 Jul 2026. A Supra verifier accepted a zero-signature price. It is paused: there is no live lending on Hedera.
- **Bank of England (Breeden)** floated AI kill switches and market-wide circuit breakers at Sintra on 30 Jun 2026. The OECD calls it a "hazard". The 21 Sep quotes are unverified.
- **Artemis:** about 50% of x402 is self-dealing or wash. **TRM:** 0.6–7.5% of x402 is agentic. Both measure Base, Solana and Polygon, not Hedera.
- **Grok/Bankr prompt injection** (May 2026, about $150–204k) is real. Lobstar Wilde was a decimal mistake, not an attack.
- **Quantum:** PQ only for durable evidence or sealed data, never the headline. Agents + PQ products have never won.

## Round 1 (the benchmark to beat)
Folder: /Users/nixon/agentic-markets/ideation/

| File | Champion |
|---|---|
| option1_crazy_doomsday.md | Doomsday Clock |
| option2_perfect_agent.md | Going-concern audit |
| option3_gamified.md | Hire Doom red-team |
| judge_verdict.md | Recommended the Doomsday Clock trimmed to Hedera Smartest DeFi only |

**The judge's critiques:**
- The audit would take 72 h or more, its death date is meaningless for new agents, and agents won't grant ENS write rights.
- The red-team needs outside defenders.
- The Clock risks a decorative AI council, is weak on "payments", and leaves ENS money on the table.

## Must also read
- /Users/nixon/agentic-markets/winning.md (sections D, G, H, I0, M, P)
- /Users/nixon/reports/ETHGlobal sponsor winner patterns.md
- /Users/nixon/reports/Post quantum agentic payments research.md

## Prior-art data (read-only; use python3 -I one-liners)
- /Users/nixon/research_notes/ETHGlobal sponsor winner patterns/data/listing.jsonl (5,684 projects)
- projects.jsonl in the same folder (winners)

## Hard gates (every finalist idea must pass all nine)
1. **Real problem:** a REAL, existing, documented problem with at least 3 dated PRIMARY sources. Never invent one.
2. **One sentence:** the core flow fits one sentence.
3. **Solo hours:** at most 60 solo hours, with a per-component hour estimate (4–6 components plus one deep piece).
4. **No dependence on others for qualification:** the core loop and prize qualification must NOT depend on other teams participating or paying. That may only be a bonus.
5. **Partner checklists:** every targeted partner's live qualification checklist is met, each item with a named on-chain artifact (tx ID, contract, HCS topic, resolving name, live demo URL).
6. **Not saturated:** clear of winning.md section H, with grep counts from the dataset plus web prior art.
7. **Name:** "Doomsday" explains it instantly.
8. **WOW:** one watchable moment, with an on-chain refusal and an on-chain settlement.
9. **Real AI:** the AI makes real decisions, not decoration. Explain how the agent decides and what breaks if the LLM is removed.

## Rigor
Verify every load-bearing factual claim on the web (VERIFIED / CONTRADICTED / UNVERIFIED, with URL and date). Red-team your own champion before handing it in.
