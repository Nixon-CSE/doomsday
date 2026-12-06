# Final audit: Sun 6 Dec 2026, after submission

A last check of everything a judge can click, run or read. It covers the ETHGlobal finalist review and the three partner prizes we applied for (Hedera, ParticleCS, Uniswap). Done on `main` at `9168931`, around 20:30–21:00 IST.

## What was checked, and the result

| Check | How | Result |
|---|---|---|
| Every cited transaction | All 225 HashScan and BaseScan links in README, FEEDBACK, SUBMISSION and DEPLOYMENTS fetched from the Hedera mirror node and a Base Sepolia RPC | ✅ All 225 exist. Every one the docs call a refusal failed; every one they call settled succeeded (see finding 1) |
| Tests | `npm test`, `forge test` | ✅ 183/183 TypeScript, 85/85 Foundry |
| Bloxchain versions | `npm view` against `ports/bloxchain/package.json` | ✅ `@bloxchain/contracts` 2.0.0 and `@bloxchain/sdk` 2.0.2 are the latest published |
| Pinned code links (README, submission form) | Read each file at `0ec8e57` at the linked line | ✅ All five land on the code they describe: `BunkerSwapTool`, `setGrant`, `exactInputSingle`, `createAndInitializePoolIfNecessary`, the fork test |
| The live system | Mirror-node call to the Clock's `state()`; latest messages on Chronicle and the port log | ✅ The Clock reads Dawn; Chronicle's latest message is 15:20 UTC; the last port-log entry is a `restore`, so the grants are back |
| Live demo | `https://doomsday-nexus.vercel.app` | ✅ 200 |
| Secrets | Whole git history searched for `.env` / `.env.accounts`; tracked files searched for key-like strings | ✅ None ever committed. The only key-shaped strings are dummy test keys (`0x3333…`, `0x4444…`) |
| README relative links | Every relative link checked against the tree | ✅ None broken (the 74 outside links were checked logged-out by Nixon earlier) |
| Leftover drafts | `TODO`, `TBD`, `FIXME`, placeholder text in the judge-facing docs | ✅ None |
| Git history | `git log` on `main` | ✅ 221 commits from both team members across the weekend, merged PR by PR |

## Findings

1. **Medium, fixed here: three refusals show "Success" on BaseScan.** `OverSwapCap`, `NotDawnAttester` and `DawnExpired` are refused by ClockGatedSwap *inside* the account's execution. Bloxchain records the inner transaction as FAILED (status 6) and the outer one is mined successfully. Confirmed on all three transactions. A judge who clicks one and sees "Success" could think the refusal is fake. The README now explains it under the refusals table: account refusals show **Fail**, ClockGatedSwap refusals show **Success** with FAILED in the logs, and nothing moves either way.
2. **Low, known: no on-chain agent identity (ERC-8004 / HCS-14).** It's extra points for Hedera, not a requirement. The README already marks it ❌ and puts it first on the roadmap.
3. **Low, known: the halt doesn't use Bloxchain's held (review-before-settle) path.** It's one of ParticleCS's suggested directions, not a requirement. The README explains why a halt has to be instant, and FEEDBACK names held review as the right fit for the way back.
4. **Info: the Base watcher's Clock reads fail now and then** (Hedera JSON-RPC relay errors). It counts the failures and fails closed, as designed (audit H-1, the Dawn proof). Nothing to fix; worth knowing if asked.

## Fit for each judging stream

| Stream | Requirement | Status |
|---|---|---|
| **ETHGlobal round 1** | Video presentation and quality | ✅ 3:55, a team member's own voice, real footage, cuts marked |
| | Live demo quality | ✅ Public dashboard on live testnet data |
| | Proper use of git history | ✅ See above |
| **Hedera: Smartest DeFi Agent** | An AI agent decides on and executes a DeFi action on Hedera | ✅ Five agents on three model families swap on SaucerSwap V2 through their own vaults |
| | README: setup, architecture, how the agent decides | ✅ |
| | Video of 5 min or less | ✅ |
| | Extra points | ✅ live news, guardrails, decision trail on HCS, several agents, x402 for data · ❌ on-chain identity |
| **ParticleCS** | Latest contracts and SDK, official addresses | ✅ |
| | At least one governed Account on a supported network | ✅ Two, Base Sepolia, from the official BasicFactory |
| | Repo with setup, architecture, tx links | ✅ |
| | 2–4 min video with an allowed and a rejected action on-chain | ✅ 3:55 |
| | Root FEEDBACK.md and the Builder Feedback Form, noted in the write-up | ✅ |
| **Uniswap: Build with Uniswap** | Public repo, FEEDBACK.md, the Developer Feedback Form with its link | ✅ |
| | README points to the contracts and lines of code | ✅ Pinned to `0ec8e57` |

## For live judging (Mon 7 Dec, 12:00 EST = 22:30 IST)

- Open the dashboard and one HashScan tab before the call. The mirror node is a few seconds behind, so say so if you run a drill live.
- Have the Bloxchain run ready in this order: allowed swap → `TargetNotWhitelisted` → revoke → `SignerNotAuthorized` → restore → trades again. If someone opens a ClockGatedSwap refusal, point to finding 1.
- Expect "what's AI and what's code?" The answer: the models only restate claims; code decides every move of money, and the AI can only tighten a halt.
- Expect "why not hold the revoke for review?" The answer: a halt must land in the same minute. Held review fits the way back, and it's on the roadmap.
