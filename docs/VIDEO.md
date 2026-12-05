# Video script draft (PHASES 8.3)

**A draft for N to rewrite in their own words.** ETHGlobal's rules for the video:
- 2–4 minutes, at least 720p;
- a real human voice: no text-to-speech, no sped-up footage;
- at most 4 bullets per slide.

Target about 3:30. **The demo moment comes first.**

**Record beforehand:**
- **When:** after **21:16 IST on Sat 5 Dec**, when the Clock's next Mirage extension frees up (`docs/DEPLOYMENTS.md`, "Nexus, hosted"). Before that, the verdict can't hold the halt.
- **The Mirage.** Clock at Dawn, restrictions left ≥ 1, every vault holding HBAR (`npm run live-check -- fund`), judge A with quota, and the Bloxchain watcher running, exactly one. Run `HERALD_URL=https://doomsday-885cba.indiasouthcentral.cloudapp.azure.com npm run drill:mirage -- 1 --to-dawn` while recording Nexus and a terminal.
- **The Base Sepolia steps:** `npm run port -- demo`, on Mithilesh's machine.

| Time | Picture | Voice (draft) |
|---|---|---|
| 0:00–0:20 | Nexus at Dawn (https://doomsday-nexus.vercel.app). The fake headline appears in Herald's feed | "This headline is fake. Watch what five AI trading agents do with it." |
| 0:20–0:55 | Chronicle fills: five sells. Two fill, then the Meter crosses its line and the Clock strikes **Midnight**. A refused trade on HashScan | "They paid for it, read it, and all decided to sell in the same minute. That's a stampede. Three agents with half the money moving one way, and the Clock strikes Midnight on-chain. From here no risky trade settles, and the chain itself refuses it." |
| 0:55–1:25 | Three rulings land on HCS. The votes on the Clock: Mirage, Mirage, Mirage | "Now three AI judges, on three different model families, check the headline. Is the source real? Does anyone else carry it? Does the ledger agree? Hedera is still producing blocks, so 'consensus halted' is false. Two Mirage votes extend the halt. The AI can only ever say wait. It can't move money and can't loosen anything." |
| 1:25–1:50 | Base Sepolia: the agent's swap refused with `SignerNotAuthorized` | "The same Clock governs agents on other chains. This agent's Bloxchain account on Base Sepolia refuses its swap, because Midnight on Hedera withdrew its permission." |
| 1:50–2:25 | Slide: the problem. The 2024 HBAR "BlackRock" spike; the October 2026 research | "Why? AI traders read the same feeds. Researchers showed one fake headline crashes a market of 400 AI traders every time, and price-only circuit breakers never fire. HBAR did a small version of this in 2024." |
| 2:25–2:55 | Slide: the 2x2 | "We measured it. 24 fake headlines: all 24 stopped. 24 real ones from Cointelegraph, Decrypt and The Block: none frozen. And honestly: our fakes fail the source check by design. The ledger alone catches 8 of them." |
| 2:55–3:20 | The architecture diagram: Bunkers, Clock, Tribunal, Herald, keeper | "Everything is real: SaucerSwap V2, HTS, HCS, x402 payments, three live model families, and a Bloxchain account. Mocks exist only in unit tests. It runs around the clock on a server." |
| 3:20–3:35 | Nexus back at Dawn | "When the herd runs, the Clock strikes Midnight. This is Doomsday." |

**Notes:**
- Show transaction hashes on HashScan and BaseScan, not just our own UI. Judges trust the explorer.
- If the live run doesn't trip, show the 09:31 UTC run from its saved record and say so. Never re-cut it to look live.
