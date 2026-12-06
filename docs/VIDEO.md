# Video script (PHASES 8.3)

**A draft for N to say in their own words.** ETHGlobal's rules for the video:
- 2–4 minutes, at least 720p;
- a real human voice: no text-to-speech, and no sped-up footage (cutting out waiting is fine; speeding it up isn't);
- at most 4 bullets per slide.

Target about 3:30. **The live run comes first;** the why and the numbers come after.

## Before recording

- **The site is the new one.** The Nexus PR after #22 is merged and Vercel has redeployed (https://doomsday-nexus.vercel.app shows the ferrofluid hero and the four-card live page).
- **The Clock can hold a halt:** `restrictionsLeft()` ≥ 1. On 6 Dec there is 1 left after the 06:17 UTC test run, and it returns to 3 at about 15:03 IST.
- **The Clock is at Dawn,** and every vault holds HBAR: `npm run live-check -- fund` (only with `fund`: without it, live-check runs a herd drill of its own).
- **Exactly one Bloxchain watcher** is running (`npm run port -- watch`), on a machine that won't sleep.
- **The server is up:** `curl https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com/health`.
- **Recording:** screen at 1080p, browser at 100% zoom, notifications off. One take of the screen while the drill runs; the voice can be recorded over it afterwards.

**The command:**
```bash
HERALD_URL=https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com npm run drill:mirage -- 1 --to-dawn
```
It prints every transaction as it lands; keep those HashScan links for the cut. In the 06:17 UTC test the herd tripped at +91 s and the deciding vote landed at +105 s.

## The script

| Time | Picture | Voice (draft) |
|---|---|---|
| 0:00–0:15 | Nexus home: the hero, "One headline. One herd. One Clock." | "AI traders read the same news. So one fake headline can send all of them into the same trade, in the same minute. Doomsday is the circuit breaker for that, built on Hedera." |
| 0:15–0:35 | The terminal: the drill command, and the headline it posts. Then Nexus → Live, the Clock card at **Dawn** | "I'm posting a fake headline to our paid news wire, labelled as a drill on-chain. Five AI agents, on three model families, pay for it with x402 and decide for themselves what to do. This is the live page, read straight from Hedera." |
| 0:35–1:05 | Live: the agents card fills with sells; the herd meter climbs past its red line; the Clock card turns **Midnight**. Cut to HashScan: the trip transaction (`IncursionTripped`) | "They all decide to sell. When three agents holding half the money move the same way inside a minute, the Clock contract strikes Midnight, in the same transaction as the trade that tipped it. From here every risky trade is refused by the contract itself, not by us." |
| 1:05–1:35 | Live: the judges card, three votes **FAKE**. HashScan: `VerdictReached`, mirage, applied | "Now three AI judges check the headline: is the source real, does any other outlet carry it, does the ledger agree. Hedera is still producing blocks, so a 'consensus halted' story is false. The models only restate what the headline claims; plain code runs the checks. Two votes of fake hold the halt for fifteen minutes. And the AI can only ever tighten: it can't lift a halt or move a cent." |
| 1:35–2:00 | BaseScan: the watcher's suspension of the Bloxchain account. Then the Base Sepolia topic on HashScan | "The same Clock governs agents on other chains. These agents trade on Base Sepolia from Bloxchain accounts. At Midnight on Hedera their swap rights are withdrawn, and every swap also needs a 30-second proof that the Clock is at Dawn, so it stops even if our watcher goes offline. Each halt is logged back on Hedera." |
| 2:00–2:25 | Nexus home → "The problem" (the 400) | "Why does this matter? In October researchers showed a single fake headline crashing a market of 400 AI traders, in every run, and the exchange's price-only pause never fired. Hedera has seen a small version: HBAR roughly doubled in a day on a misread BlackRock post in 2024." |
| 2:25–2:55 | Nexus home → "Measured" (the table and its caveats) | "We measured it on 48 headlines. All 24 fake dumps stopped, and none of 24 real stories frozen. And the honest part: our fakes fail the source check by design. With that check set aside, the ledger alone still catches 10 of 24. It's all in the README." |
| 2:55–3:20 | Nexus home → "Built on": Hedera, Bloxchain, Uniswap | "Everything you saw is real: our contracts on Hedera testnet, SaucerSwap, HTS, HCS topics, x402 payments, three live model families, Bloxchain accounts and Uniswap on Base Sepolia. Mocks exist only in unit tests, and it runs on a server around the clock." |
| 3:20–3:35 | Nexus → Live, the Clock back at **Dawn** (filmed when the drill ends) | "Fifteen minutes later the Clock steps back down to Dawn, and trading resumes. When the herd runs, the Clock strikes Midnight. This is Doomsday." |

## Notes

- **Show the explorers,** not only our UI: HashScan for the trip, the votes and a refusal; BaseScan for the suspension. Judges trust the explorer.
- **If the live run doesn't trip,** say so on camera, and show the 06:17 UTC test run (Incursion 6) from its transactions, or the 09:31 UTC run of 5 Dec. Never re-cut a saved run to look live.
- Every number spoken is in the README or `docs/DEPLOYMENTS.md`: the 400 agents (arXiv 2609.19705), 24/24 and 24/24, 10 of 24, the 15 minutes, the 30-second Dawn proof.
