# 📚 Doomsday docs

Every document in the project, by what you'd want from it. Start with the [main README](../README.md); this page is the map of everything behind it.

## 🧭 Start here

| Doc | What it's for |
|---|---|
| [README](../README.md) | What Doomsday is, how it works, every proof, and how to run it |
| [DEPLOYMENTS](DEPLOYMENTS.md) | Everything that ran on-chain, newest first, each step with its transaction |
| [DECISIONS](DECISIONS.md) | Why we chose what we chose, numbered (the README cites them as "DECISIONS 029") |
| [FEEDBACK](../FEEDBACK.md) | Feedback for the Uniswap and Bloxchain teams |
| [AI_USAGE](../AI_USAGE.md) | Every piece an AI wrote, what we asked for and what we checked |

## 🏗️ Product and design

| Doc | What it's for |
|---|---|
| [PRD](PRD.md) | Product requirements: the problem, who it's for, what "done" means |
| [TRD](TRD.md) | Technical design: the contracts, services and data flow |
| [UX](UX.md) | The dashboard's screens and words |
| [IMPLEMENTATION](IMPLEMENTATION.md) | The build plan by hour, with fallbacks |
| [PHASES](PHASES.md) | The working checklist: numbered work items and what's done |

## 🔎 Evidence

| Doc | What it's for |
|---|---|
| [DEPLOYMENTS](DEPLOYMENTS.md) | Every contract, topic, drill and live run, with links |
| [SPIKES](SPIKES.md) | The throwaway tests that checked risky assumptions first |
| [HEADLINE-REVIEW](HEADLINE-REVIEW.md) | The human review of the 24 AI-drafted fake headlines |
| [`../drills/runs/`](../drills/runs/) | The raw record of every drill and campaign, never edited by hand |
| [`../ports/bloxchain/runs/`](../ports/bloxchain/runs/) | The raw record of every Base Sepolia demo |
| [`../contracts/deployments/`](../contracts/deployments/) | Deployed addresses and the live checks |

<a id="audits"></a>
## 🛡️ Audits

We audited at every phase and re-checked each cited transaction against the chain. Failures are kept, with their fixes.

| Doc | When | Scope |
|---|---|---|
| [AUDIT-PHASE1](AUDIT-PHASE1.md) | Fri 4 Dec, H5 | Phases 0 and 1: the repo and the testnet state it claims |
| [AUDIT-PHASE2-3](AUDIT-PHASE2-3.md) | Fri 4 Dec, H19 | The Clock and Bunkers, the live deployment, HCS, Herald, the agents and the Agent Kit plugin |
| [AUDIT-PHASE4-5](AUDIT-PHASE4-5.md) | Sat 5 Dec, H27 | The Tribunal, the v2 redeploy, the drills, the keeper, Nexus, the Azure deployment |
| [AUDIT-PHASE6-7](AUDIT-PHASE6-7.md) | Sat 5 Dec, H37 | The Bloxchain port, the server redeploy, and the campaign and its 2x2 |
| [AUDIT-PHASE6-7-REVIEW](AUDIT-PHASE6-7-REVIEW.md) | Sat 5 Dec, H41 | An independent review of the phase 6–7 audit |
| [AUDIT-INTEGRATIONS](AUDIT-INTEGRATIONS.md) | Sat 5 Dec | Every outside system, checked live |
| [AUDIT-PORT-SWAP](AUDIT-PORT-SWAP.md) | Sun 6 Dec | Security note: ClockGatedSwap and the Dawn attester |
| [AUDIT-FINAL](AUDIT-FINAL.md) | Sun 6 Dec, after submission | All 225 cited transactions re-checked on-chain, the tests, the live system, and the fit for each judging stream |
| [AUDIT-NEXUS-SWARM](AUDIT-NEXUS-SWARM.md), [AUDIT-NEXUS-POOL](AUDIT-NEXUS-POOL.md), [AUDIT-NEXUS-POOL-REVIEW](AUDIT-NEXUS-POOL-REVIEW.md) | Sat 5 Dec | The dashboard redesigns |
| [`slither/`](slither/) | Sun 6 Dec | Slither's static-analysis output for the contracts |

## 🎬 Submission

| Doc | What it's for |
|---|---|
| [SUBMISSION](SUBMISSION.md) | The ETHGlobal submission text and the pre-submit checklist |
| [VIDEO](VIDEO.md) | The video plan and ETHGlobal's rules for it |
| [DEMO](DEMO.md) | The live finalist demo runbook |
| [BLOXCHAIN-FEEDBACK](BLOXCHAIN-FEEDBACK.md) | The draft the Bloxchain form was filled in from (the current copy is in [FEEDBACK](../FEEDBACK.md#bloxchain)) |

## 🛠️ Working on it

| Doc | What it's for |
|---|---|
| [SETUP](SETUP.md) | Tools, keys, MCP servers and plugins for a new machine; `npm run doctor` checks it |
| [TEAMMATE](TEAMMATE.md) | The brief for the work handed to a teammate |
| [`../CLAUDE.md`](../CLAUDE.md) | The ground rules for anyone (or any AI) working in the repo |
| [`../deploy/`](../deploy/) | Hosting: VM setup, systemd services, HTTPS |

## 🗃️ Research

| Doc | What it's for |
|---|---|
| [`hackathon/`](hackathon/) | Research and idea selection from before kickoff, kept as a dated record. No code |
