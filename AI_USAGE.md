# How we used AI tools

ETHGlobal asks every team to say where AI helped. This file is kept up to date as we build.

## In short

**What we did ourselves**
- **The idea and the problem it goes after:** a circuit breaker for herds of AI traders, chosen by us from the options our research turned up, with the theme and the sponsors.
- **The logic, which is ours:**
  - the herd test: 3+ agents holding half the value, the same way, inside 60 s;
  - the Clock's four states, and its rule that it relaxes by at most one state per 5 minutes;
  - a Tribunal that can only tighten, never lift a halt, decided by 2 of 3;
  - "models restate, code decides" (decision D4);
  - paced exits, and the owner's Exit Hatch that always works;
  - on Base: that the halt must not depend on one laptop (Mithilesh's ask, which Claude Code turned into the Dawn proof).
- **The calls in `docs/DECISIONS.md`:** Claude Code proposed options and wrote many of them up; we made each call. Also the brief for the five agent personas, and what each contract invariant must guarantee.
- **Running it for real:** every testnet deployment and drill was run or approved by us and checked on HashScan and BaseScan. We spent the HBAR, funded the wallets, chose the server, and reviewed every audit.
- **The review:** we read the 24 AI-drafted fake headlines line by line before quoting any number.
- **The film:** what it must show and the live run it's cut from, which we started. The script was drafted with Claude Code and edited by us; the voice-over is a real person reading it, and no voice was generated.

**What Claude Code did**
- **Most of the code, the tests and the doc drafts,** from our designs and to our briefs. Each row below says who wrote what, what we asked for, and what we checked.
- **The film's animation,** coded in Remotion in a separate project, from our footage and our real explorer pages.

## Specs, plans and prompts (committed, as ETHGlobal asks)

We worked spec-first. Claude Code wrote code from a committed spec, and every spec is either ours or drafted from our decisions and edited by us. They're all in this repo:

| Spec | What it fixed |
|---|---|
| [`docs/hackathon/`](docs/hackathon/) | Research and idea selection before kickoff, with the brief we gave the research agents ([`round2/SHARED_BRIEF.md`](docs/hackathon/ideation/round2/SHARED_BRIEF.md)). No code |
| [`docs/PRD.md`](docs/PRD.md) | The problem, who it's for, and what "done" means |
| [`docs/TRD.md`](docs/TRD.md) | The contracts, the services, the Clock's rules and the eight invariants |
| [`docs/IMPLEMENTATION.md`](docs/IMPLEMENTATION.md), [`docs/PHASES.md`](docs/PHASES.md) | The build plan and the numbered work items our requests named ("do 2.3") |
| [`docs/DECISIONS.md`](docs/DECISIONS.md) | Each call we made, with why |
| [`docs/UX.md`](docs/UX.md) | The dashboard's screens and words |
| [`docs/TEAMMATE.md`](docs/TEAMMATE.md) | The brief Mithilesh's Claude Code built phases 6–7 from |
| [`CLAUDE.md`](CLAUDE.md) | The standing rules every AI session followed: everything real, secrets out of git, evidence for every claim, disclose here |
| The prompts inside the product | The agents' personas and decision prompt ([`variants/src/personas.ts`](variants/src/personas.ts), [`variants/src/agent.ts`](variants/src/agent.ts)); the judges' claim template ([`tribunal/src/claims.ts`](tribunal/src/claims.ts)) |
| Our requests | Quoted or summarised in each row below ("write test cases and check everything works in real integration on the real testnet") |

## Planning (before and at kickoff)

- The pre-kickoff research and idea rounds are committed as a record in `docs/hackathon/` (see its README for dates). They were produced by Claude Code with parallel research agents; we chose among the options.

- Research on past ETHGlobal winners, sponsor tracks, papers and partner docs was done with Claude Code acting as a research assistant. Its notes informed the choices in `docs/DECISIONS.md`.
- The idea, the sponsor choices and the theme were decided by us. Claude Code proposed options and we picked.
- The docs in `docs/` were drafted with Claude Code from our decisions and then edited by us.

## Code

| Area | Files | Written by | AI assistance |
|---|---|---|---|
| Work plan | `docs/PHASES.md` | Claude Code from our build plan; we set the order and the human-owned items | Drafted by AI, reviewed by us |
| Tooling decisions | `docs/DECISIONS.md` 005–006 | Decided together; Claude Code researched the Agent Kit, Scaffold HBAR and Blocky402 docs | AI research and draft |
| Foundry setup | `contracts/foundry.toml` | Claude Code | AI-written |
| Swap spike (throwaway) | `contracts/src/spike/SwapSpike.sol`, `docs/SPIKES.md` | Claude Code wrote it; we ran it against testnet with our account and checked the results on HashScan | AI-written, human-run |
| hcli setup script | `scripts/setup-hcli.sh` | Claude Code | AI-written |
| Node workspace, shared config and Hedera client | `package.json`, `tsconfig.json`, `.npmrc`, `shared/src/*` | Claude Code | AI-written, reviewed by us |
| Role account creation | `ops/src/create-accounts.ts` | Claude Code; we chose the roles and funding and ran it | AI-written, human-run |
| Bloxchain spike (Base Sepolia) | `ports/bloxchain/src/spike.ts`, `contracts/src/spike/DrillToken.sol` | Claude Code, adapted from Bloxchain's reference provisioner; we funded the wallet from the faucet and checked BaseScan | AI-written, human-run |
| DoomsdayClock and BunkerVault | `contracts/src/DoomsdayClock.sol`, `BunkerVault.sol`, `interfaces/` | Claude Code from our TRD; the rules (tighten-only Tribunal, paced exits, Exit Hatch) are our design | AI-written, reviewed by us |
| Contract tests | `contracts/test/` (56 unit and fuzz tests, 8 invariants) | Claude Code; we set what each invariant must guarantee (the TRD's eight rules) and asked for I3 and I5 to be checked against deliberately broken contracts | AI-written, human-specified |
| Deployment and live check | `contracts/script/Deploy.s.sol`, `ops/src/evm-addresses.ts`, `ops/src/live-check.ts`, `contracts/test/fork/` | Claude Code; we ran the deployment and the drill on testnet | AI-written, human-run |
| HCS topics, model client, Herald features, Variants and the Agent Kit plugin | `ops/src/create-topics.ts`, `shared/src/models.ts`, `herald/src/{rss,publish,anchor}.ts`, `variants/src/*`, `ops/src/publish.ts` | Claude Code | AI-written, human-run |
| Persona texts | `variants/src/personas.ts` | Claude Code at our request (4 Dec), to the brief we set: five ordinary desks, a herd only when an alarming headline gives them the same answer, one contrarian. Dry-run against all three model families on three headlines before use | AI-written, human-specified |
| Tribunal and the Mirage drill | `tribunal/`, `drills/`, `shared/src/{mirror,feeds,x402}.ts`, `docs/DECISIONS.md` 016 | Claude Code from our TRD and decision D4 (code decides, the model only extracts claims); we ran the full drill on testnet and checked the votes on HashScan. The Mirage headline variants in `drills/src/headlines.ts` are ours to write | AI-written, human-run |
| Teammate setup | `docs/SETUP.md`, `scripts/doctor.sh` | Claude Code, from this project's actual tools, MCP servers and plugins; we handed the next phases to a teammate | AI-written, human-reviewed |
| Nexus Pool review and merge | `docs/AUDIT-NEXUS-POOL-REVIEW.md`, the merge of `mithilesh/nexus-pool` with `main`, fixes P-1 to P-4 in `nexus/` | Claude Code at Nixon's request: an independent review in a real browser, then the merge, with its conflicts resolved and the four fixes | AI-written, human-approved |
| Hosting Nexus | Vercel project `doomsday-nexus` (https://doomsday-nexus.vercel.app), `nexus/` phone layout fix, link-preview images and `metadataBase`, Node 22 pin | Claude Code at our request, through Vercel's connector on our account; checked live on desktop and phone | AI-written, human-approved |
| Fail-closed Dawn proofs (Mithilesh) | `contracts/src/port/ClockGatedSwap.sol` with its unit and fork tests, `ports/bloxchain/src/{dawn,attester}.ts` and tests, the migration and demo in `port.ts`, the attester's server deploy in `deploy/` | Mithilesh asked for the halt to stop depending on the laptop watcher. Claude Code designed and wrote it. We ran the Foundry unit and fork tests and the TypeScript tests, ran the migration and the demo on Base Sepolia, and checked the no-watcher refusals on BaseScan | AI-written, human-run |
| Swap security note (Mithilesh) | `docs/AUDIT-PORT-SWAP.md`, `docs/slither/2026-12-06.txt` | Mithilesh asked for a Slither scan and a security note on the swap contract. Claude Code ran Slither 0.11.6, triaged every Medium-or-higher result against the code, and wrote the note | AI-written, human-run |
| Soak drill (Mithilesh) | `drills/src/soak.ts`, `drills/src/soak-summary.ts`, `drills/test/soak.test.ts` | Mithilesh asked for a soak test with a saved record. Claude Code wrote the drill and its tests; we ran a 1-minute trial and the 30-minute soak against the live server | AI-written, human-run |
| Port log on Hedera (Mithilesh) | `ports/bloxchain/src/port-log.ts` and its test, the `port-watcher` role and `portLog` topic in `ops/src/`, the demo's step 9, DECISIONS 030 | Mithilesh asked for every Base halt to be visible on Hedera. Claude Code designed and wrote it. We created the account and topic, ran the demo, and read the four messages back from the mirror node | AI-written, human-run |
| Nexus chapter 05 (Mithilesh) | `nexus/src/lib/chain.ts`, `nexus/src/components/landing/Chain.tsx`, the sync step, the scene's `chain` shot, `nexus/test/chain.test.ts` | Mithilesh asked for the cross-chain halt as a timeline on the dashboard. Claude Code wrote it from the saved run files. We ran the tests and a production build | AI-written, human-checked |
| README "In 30 seconds" (Mithilesh) | The top of `README.md` | Claude Code drafted it from the saved runs and DEPLOYMENTS; every link was checked against them | AI-written, human-checked |
| Headline review, rows 1–12 (Mithilesh) | `docs/HEADLINE-REVIEW.md`, `drills/src/campaign-headlines.ts` | Claude Code suggested a verdict for each of rows 1–12. Mithilesh read the rows and accepted the suggestions on 6 Dec: 10 kept, 2 rewritten as generic (2 named the council, 12 named Hedera's treasury). Nixon reviewed 13–24 himself. The campaign was re-run on the final 24: `drills/runs/campaign-2026-12-05T22-33-41-639Z.json` | AI-suggested, human-decided |
| Re-quote fix, DECISIONS 031 (Mithilesh) | `variants/src/agent.ts` (`nextStep`), `variants/test/clock-rules.test.ts` | Mithilesh asked for the bug behind the 22:49 UTC Mirage that didn't trip to be fixed. Claude Code traced it in the run's Chronicle messages and wrote the fix and its tests, which replay that run's sequence | AI-written, human-directed |
| Judge A on Nemotron, DECISIONS 032 (Mithilesh) | `shared/src/models.ts` (the `nvidia` vendor), `tribunal/src/main.ts`, `drills/src/campaign.ts`, `deploy/vm-env.sh` | Mithilesh asked for judge A off Gemini's quota, on a free provider. Claude Code tested Mistral Large and Nemotron on NVIDIA's NIM live, chose Nemotron on speed, and wrote the change; the campaign was re-run to check it | AI-written, human-directed |
| Deeper drill pool, DECISIONS 033 (Mithilesh) | `ops/src/drill-pool.ts` (`deepen`), `drills/src/collapse.ts` (spend guard) | Mithilesh asked for a deeper pool so one small trade can't look like a market move. Claude Code wrote the step, ran it on testnet, and raised the Collapse drill's guard after checking the new dump size | AI-written, human-directed |
| README diagram and "The words we use" (Mithilesh) | `README.md` "How it works"; the verdict banners in `nexus/src/lib/council.ts` | Mithilesh asked for the project to be clear in 30 seconds. Claude Code drew the flow and wrote the table from the TRD's rules (each state's limits checked against it), and made Nexus's banners say FAKE (MIRAGE) like the README | AI-written, human-directed |
| Nexus "Written to Hedera, live" (Mithilesh) | `nexus/src/lib/ledger.ts`, `nexus/src/components/landing/Ledger.tsx`, `newestOn` in `nexus/src/lib/hedera.ts`, `nexus/test/ledger.test.ts` | Mithilesh asked for the ledger to be visible being written. Claude Code wrote the panel and its tests from the topics' real message shapes, and checked the lines against the live topics | AI-written, human-directed |
| CI fix for the campaign | `drills/src/campaign.ts` | Claude Code: the campaign now loads its model keys only when run, so the unit tests and CI don't need them | AI-written, human-approved |
| Uniswap integration notes | , README "Uniswap integration" | Claude Code drafted them from the port's code, transactions and the problems we hit; N edits them and submits the Uniswap feedback form | AI-drafted, human-edited |
| Dawn-proof review and merge | DECISIONS 029, the server-key exception in `CLAUDE.md`, the ClockGatedSwap wording in README, SUBMISSION, DEMO and the feedback draft | Claude Code reviewed Mithilesh's ClockGatedSwap and attester, checked the live contract and the migration on Base Sepolia, and wrote the missing decision record | AI-written, human-approved |
| Bloxchain feedback draft | `docs/BLOXCHAIN-FEEDBACK.md` | Claude Code drafted it from the port's records and transactions; N edits and submits the form | AI-drafted, human-edited |
| Server-only model keys | `deploy/vm-env.sh` (`SERVER_*` overrides), `.env.example`, deploy and setup docs | Claude Code, for integration audit I-1; tested on fake env files that the operator key can't get through | AI-written, human-run |
| Live demo runbook | `docs/DEMO.md` | Claude Code drafted it from the verified records; N rehearses and rewrites it in their own words | AI-drafted, human-edited |
| Test Mirage write-up and video script (Mithilesh) | The 6 Dec 06:17 UTC entry in `docs/DEPLOYMENTS.md`; `docs/VIDEO.md` | Claude Code ran the drill on Mithilesh's go, then wrote the entry from the saved run, the watcher's log and the Verdicts topic, and rewrote the video script for the new site; every hash was copied from those records | AI-written, human-checked |
| Phase 8 drafts | `README.md` status and "What's real", `docs/SUBMISSION.md`, `docs/VIDEO.md` | Claude Code drafted from the verified records; N rewrites them in their own words before submitting | AI-drafted, human-edited |
| Phase 6–7 independent review | `docs/AUDIT-PHASE6-7-REVIEW.md`, wording fixes in `README.md` and `docs/PHASES.md` | Claude Code at Nixon's request: re-checked the teammate's phase 6–7 work from the chain and the raw records | AI-written, human-requested |
| Integration audit | `docs/AUDIT-INTEGRATIONS.md` | Claude Code at our request, after it redeployed the server: each outside system checked live (relay, mirror node, Sourcify, SaucerSwap, HCS, x402, the models, the feeds, the keeper, Base Sepolia, the server) | AI-written, human-requested |
| Logo and cover image | `brand/` | Claude Code at our request (5 Dec), in the mood we chose: green and gold, stained glass, a gothic hall. The cover's hall and the photoreal logo were generated in Canva from Claude's prompts. The logo was restyled from geometry Claude drew (`brand/src/monogram.py`), so the hand is exactly at 12. The title type is set in code (`brand/src/cover.html`). No film marks, characters or lettering. Fonts: Michroma, Cinzel, Antonio (open licence) | AI-made, human-directed |
| Phase 4–5 audit and its fixes | `docs/AUDIT-PHASE4-5.md`, `deploy/vm-env.sh`, `ops/src/funding.ts`, the item-hash check in `tribunal/` and `variants/src/agent.ts`, doc corrections | Claude Code ran the audit; we asked for it, reviewed the findings, and refilled the operator from the faucet | AI-written, human-reviewed |
| Always-on hosting kit; teammate handoff | `deploy/`, `CLAUDE.md`, `docs/TEAMMATE.md` | Claude Code; we chose Azure and the VM size, and hand the Bloxchain port to a teammate | AI-written, human-reviewed |
| Keeper, spike drill, Qwen hosting | `keeper/`, `drills/src/{spike,market}.ts`, `withQwen` in `shared/src/models.ts`, `docs/DECISIONS.md` 020 | Claude Code; we asked for the keeper after the gap was found, and ran the drills | AI-written, human-run |
| The 2024 replay | `drills/src/replay.ts`, `drills/data/hbar-2024-04-23.json` (Binance's public data, cited), `swapToPrice` in `shared/src/pool-math.ts` | Claude Code, from the replay design in our kickoff research; we ran it | AI-written, human-run |
| Nexus dashboard; drills and agent behaviour after v2 | `nexus/`, `drills/src/{run,collapse}.ts`, `shared/src/vault-rules.ts`, the agent loop in `variants/src/agent.ts`, live-check `pace` mode, `docs/DECISIONS.md` 018–019 | Claude Code from our UX spec (`docs/UX.md`); we ran the drills and checked the dashboard against them | AI-written, human-run |
| v2 redeploy and the drill pool | `contracts/src` fixes 2.8a/b/c and their tests, `contracts/script/Deploy.s.sol`, `ops/src/drill-pool.ts`, `ops/src/live-check.ts`, `shared/src/pool-math.ts`, sizing in `variants/src/plugin.ts`, `ops/test/live/`, `docs/DECISIONS.md` 017 | Claude Code; we decided on our own pool and the redeploy, and spent the testnet HBAR on it. We ran the deploy and the live check and checked them on HashScan | AI-written, human-run |
| Tests for phase 4 | `tribunal/test/`, `shared/test/live/`, `herald/test/live/`, `drills/test/live/`, `contracts/test/fork/DeployedClockFork.t.sol` | Claude Code, at our request: "write test cases and check everything works in real integration on the real testnet". We ran the suites and the second drill | AI-written, human-run |
| Phase 2–3 audit and its fixes | `docs/AUDIT-PHASE2-3.md`, `ops/src/topup.ts`, `variants/test/`, fixes in `variants/src/`, `herald/src/rss.ts`, docs; Sourcify verification of the six contracts | Claude Code ran the audit; we asked for it and reviewed the findings | AI-written, human-reviewed |
| Phase 1 audit and its fixes | `docs/AUDIT-PHASE1.md`, `.github/workflows/ci.yml`, `LICENSE`, `docs/hackathon/README.md`, fixes across `herald/`, `ops/`, `ports/`, `docs/` | Claude Code ran the audit; we asked for it and reviewed the findings | AI-written, human-reviewed |
| Herald (paid news feed), first increment | `herald/src/*`, `herald/scripts/paid-read.ts`, `herald/test/*` | Claude Code; we ran the paid read and checked it on HashScan | AI-written, human-run |
| Bloxchain port, PHASES 6.1 (Mithilesh) | `ports/bloxchain/src/{blox,port,rule}.ts`, `ports/bloxchain/test/`, `ports/bloxchain/base-sepolia.json`, `ports/bloxchain/runs/`, DECISIONS 022 | Mithilesh asked Claude Code to build the port from `docs/TEAMMATE.md`. Claude Code wrote it and ran it on Base Sepolia; Mithilesh checked the transactions on BaseScan | AI-written, human-directed |
| Phase 6–7 audit (Mithilesh) | `docs/AUDIT-PHASE6-7.md`, its fixes in `ports/bloxchain/` and `variants/src/agent.ts` (re-quote) | Claude Code, in Mithilesh's session, audited its own phases 6–7. Its claims were re-checked independently in `docs/AUDIT-PHASE6-7-REVIEW.md` | AI-written, human-directed |
| Phase 7 accuracy campaign (Mithilesh) | `drills/src/campaign.ts`, `drills/src/campaign-headlines.ts` (the 24 fake headlines), `drills/test/campaign.test.ts`; Variant prompts exported in `variants/src/agent.ts` with `variants/test/prompt.test.ts`; DECISIONS 023 | Mithilesh asked for the audit's recommended method (M-3). Claude Code wrote the campaign and drafted the fake headlines; a human reviews them before the numbers are quoted | AI-written, human-directed |
| Nexus redesign: the Swarm Chamber (Mithilesh) | `nexus/src/components/{Chamber,Hero,Meter,ClockFace}.tsx`, `nexus/src/lib/{swarm,school,preview}.ts`, `nexus/src/app/{layout.tsx,page.tsx,globals.css}`, `nexus/test/school.test.ts`, DECISIONS 024 | Mithilesh chose the concept (agents as flocks in a glass tank, in the brand's palette and fonts) from Claude Code's proposals and a reference image; Claude Code wrote the code and tests. We checked it in Chrome at desktop and phone sizes, live and with the dev-only preview; ran the unit tests and a production build; and confirmed the preview is compiled out | AI-written, human-directed |
| Nexus redesign: the Pool (Mithilesh) | `nexus/src/components/{pool,landing}/`, `nexus/src/lib/{look,story,sound}.ts`, `nexus/src/app/{layout.tsx,page.tsx,globals.css}`, `nexus/test/story.test.ts`, DECISIONS 025 | Mithilesh asked for a page with a "wow" hero, a loader, glowing curved buttons and only the necessary content, and chose the concept (the Pool, told as scroll chapters) from Claude Code's proposals. Claude Code wrote the code and tests. We checked every chapter and the live section in headless Chrome at 1280×720 and 390×844, ran the unit tests and a production build, and compared the story's numbers with the run file and HashScan | AI-written, human-directed |
| Watcher flap fix, audit M-6 (Mithilesh) | `ports/bloxchain/src/{port,rule}.ts`, `ports/bloxchain/test/rule.test.ts` | Mithilesh asked Claude Code to keep phase A sound. It found the flap in the live watcher log (5 Dec, RPC timeouts) and wrote the fix and its tests. We ran typecheck and the unit tests, and restarted the watcher on the fix | AI-written, human-run |
| Watcher lock and agent-key check, review R-6 and R-7 (Mithilesh) | `ports/bloxchain/src/safety.ts`, `ports/bloxchain/test/safety.test.ts`, the `watch`/`demo` lock in `port.ts`, the key check in `blox.ts` | Nixon's independent review found both; Mithilesh asked Claude Code to fix them. Claude Code wrote the fix and its tests. We ran typecheck and the unit tests, restarted the watcher on the fix and saw a second watcher refused | AI-written, human-run |
| CappedSwap, review R-3 (Mithilesh) | `contracts/src/port/CappedSwap.sol`, `contracts/test/CappedSwap.t.sol`, `contracts/test/fork/BaseCappedSwapFork.t.sol`, the CappedSwap setup, demo and inner-failure reporting in `ports/bloxchain/src/{blox,port}.ts`, DECISIONS 027 | Nixon's review found the gap; Mithilesh asked Claude Code to close it. Claude Code wrote the contract, its tests and the port changes. We ran the unit and Base Sepolia fork tests, ran the migration on Base Sepolia, and checked every demo step against BaseScan | AI-written, human-run |
| Bloxchain fleet (Mithilesh) | `ports/bloxchain/src/{blox,port,safety}.ts` (per-account members, `fleet-add`, the fleet watcher and demo), `ports/bloxchain/test/safety.test.ts`, DECISIONS 028 | Mithilesh asked for phase 4: a second account on the same Clock. Claude Code wrote it. We ran typecheck and the unit tests, ran `setup` and the watcher on the live account, and saw `fleet-add` refuse cleanly for lack of ETH | AI-written, human-run |
| Nexus redesign (Mithilesh) | `nexus/src/app/{page,layout,globals}`, `nexus/src/app/{story,live}/page.tsx`, `nexus/src/components/{core,home,site}/`, `nexus/src/components/landing/{Experience,Story,Console,Ledger,motion}`, the liquid in `nexus/src/components/pool/shaders.ts`, `latestBlock` in `nexus/src/lib/hedera.ts`, the campaign copy in `nexus/scripts/sync-deployment.mjs`, DECISIONS 034–036 | Mithilesh set the brief: a loader first, then a hero and landing page; the story and the live console on their own pages; dark iron and emerald; a detailed, realistic 3D Clock; new type. He picked the palette and the headline from options Claude Code proposed. Claude Code wrote the pages, the procedural 3D Clock and the loader. We ran typecheck, the unit tests and `next build`, and checked Dawn, Eclipse and Midnight renders in headless Chrome. On his review the astrolabe was replaced by a ferrofluid core with the herd round it, and the loader became the same scene (DECISIONS 035); we checked the loader, the glide into the hero, the stampede and the halt, and phone width, in headless Chrome. Every number on the landing page is read live from the mirror node or copied from the saved campaign run. The live console was then rebuilt as four explained cards, each linking its source (DECISIONS 036); we checked it against the mirror node in headless Chrome. |
| Deployments page (Mithilesh) | `nexus/src/app/deployments/page.tsx`, the on-chain index in `nexus/scripts/sync-deployment.mjs`, the nav link in `nexus/src/components/site/Header.tsx` | Nixon asked for every on-chain deployment on the site. Mithilesh asked Claude Code to build it from the saved files only. Claude Code wrote the index and the page. We ran typecheck and `next build`, checked the page in headless Chrome with no console errors, and spot-checked the links against HashScan and BaseScan | AI-written, human-run |
| Judge C timeout fix (Mithilesh) | `TIMEOUT_MS` in `shared/src/models.ts`, the Ollama keep-alive in `deploy/setup.sh`, DECISIONS 037, the live-run entry in `docs/DEPLOYMENTS.md` | After judge C timed out in the film's live run, Mithilesh asked Claude Code to fix it. Claude Code traced the cause in the saved run (judge C queued behind Epsilon on the server's one Ollama) and wrote the fix and the docs. We ran typecheck and the unit tests and checked the run's transactions on HashScan and BaseScan; the server change takes effect when `setup.sh` is re-run | AI-written, human-run |
| The demo film (Mithilesh) | A separate Remotion project (not in this repo): the 3D scenes, the proof panels and the edit | Mithilesh asked for a 3.5–4 minute film in the project's look, every proof real. Claude Code coded the scenes, recorded the live page at real speed during the 6 Dec run, captured the explorer pages, and mixed the voice-over | We watched every cut, checked each caption against the chain (one was wrong, 4.8 s, and was fixed to 8 s), and recorded the voice-over with a real person |
| README and docs for judges (Mithilesh) | `README.md`, `FEEDBACK.md`, `docs/README.md`, `docs/SUBMISSION.md`, the note in `docs/BLOXCHAIN-FEEDBACK.md`, `docs/images/` | Mithilesh asked Claude Code for a README that maps every sponsor requirement to its proof, with diagrams and images, and one root FEEDBACK.md for Uniswap and Bloxchain (ParticleCS asks for it at the root) | Drafted by AI. Every new figure was checked against its source: the test counts by running `npm test` (183) and `forge test` (85); the Clock's EVM address against the mirror node; the official BasicFactory against `@bloxchain/contracts`' own address file; the package versions on npm; every transaction against `docs/DEPLOYMENTS.md` and the saved runs. The images are frames of our film and screenshots already in `brand/`. Mithilesh reviews the wording |
| Final audit (Mithilesh) | `docs/AUDIT-FINAL.md`, the BaseScan note under the README's refusals table | Nixon asked for a full audit after submitting, aimed at both finalist and partner judging. Claude Code fetched every cited transaction from the chain, ran both test suites, read the live Clock and topics, and checked the pinned links and the history for secrets | The statuses came from the Hedera mirror node and a Base Sepolia RPC, not from our own records; the inner FAILED status was read from each transaction's logs. Mithilesh reviews the wording |

## Tools connected to the AI assistant

On 4 Dec we connected Claude Code to Hedera's own developer tooling:
- the Hedera docs MCP server;
- the hosted Hedera Agent Kit MCP server (testnet; signing through our own wallet);
- the Scaffold UI MCP server;
- six plugins from `hedera-dev/hedera-skills`;
- the Hiero CLI.

On 5 Dec we also used:
- Canva's AI image generation, for the cover's hall and the photoreal logo (`brand/README.md`);
- Playwright, to render and check the brand images and the dashboard.

These give the assistant current Hedera docs. They don't hold or use our keys, apart from hcli, which stores the operator key encrypted on our machine.

The Base Sepolia test wallet used for the Bloxchain port (`0x4fE0f57d549b5ca855cd555fC943CB7028e71969`) was generated locally by Claude Code with Foundry's `cast wallet new`. The key was written straight into our git-ignored `.env` and never displayed. It's a test-only wallet funded from a faucet.

## Inside the product

Doomsday itself uses language models at runtime:

- The **Variants** (trader agents) use:
  - Gemini 3.5 Flash-Lite (Alpha, Gamma);
  - OpenAI's open-weight gpt-oss-20b on Groq (Beta, Delta);
  - Qwen 2.5 on Ollama (Epsilon): 3B on the server, 7B on a laptop with the memory for it (DECISIONS 020).
  
  The models decide; nothing about their trades is scripted.
- The **Tribunal** judges use one model family each: A NVIDIA Nemotron on NVIDIA's NIM (DECISIONS 032; Gemini 3.5 Flash until 5 Dec), B gpt-oss-120b on Groq, C Qwen 2.5. The models only fill a strict template; the source, corroboration and on-chain checks are ordinary code, and code sets the verdict.
- **What the models can't do:** move money, loosen the Clock, or write anything but a schema-checked answer. Headlines reach them as quoted data, never as instructions.

## Who did what (5 Dec, for the judges)

- **Nixon:**
  - the idea, the theme and the sponsor choices;
  - every design decision in `docs/DECISIONS.md`;
  - directing and approving every testnet deployment and drill. Many were run by Claude Code on Nixon's machine at his request, and Mithilesh ran his own;
  - the review of each audit.
- **Mithilesh:** phases 6–7, with his own Claude Code. He drove the Bloxchain port and the campaign, and checked their transactions on BaseScan.
- **Claude Code:** most of the code and the doc drafts, as each row above says.
- **Ours to finish:**
  - the final README and submission wording;
  - the video script, read by Nixon, a team member, in his own voice (no generated voice). Mixing the takes onto the film (line placement, fades, the music bed) was done with scripts Claude Code wrote.
