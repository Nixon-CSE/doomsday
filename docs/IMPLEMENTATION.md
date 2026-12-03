# Doomsday: build plan

H0 was Thu 3 Dec, 22:30 IST. The deadline is Sun 6 Dec, 22:30 IST. We aim to submit by about 20:30 on Sunday and keep two hours spare.

Two people: **N** (Nixon) and **T** (teammate). If T can't join, N takes the Hedera column, and only one port (Bloxchain) gets built.

## Order of work

| Hours (from H0) | N: Hedera core | T: agents, Tribunal, ports | Done when |
|---|---|---|---|
| H2–H3 | Repo, docs, `.env`, accounts | Faucet claims; Base Sepolia ETH; Tachi faucet | Docs committed |
| H3–H5 | **Swap spike:** throwaway contract associates USDC + WHBAR, approves, swaps 1 USDC on pool `0.0.9283328`, reads `slot0`, sends one forced revert | Bloxchain spike: mint one Account, show one allowed and one rejected call | Three Hedera tx IDs; one Bloxchain pair |
| H5–H10 | DoomsdayClock + tests (meter, Petrov, votes, limits) | Herald with x402 read; RSS relay | ≥ 20 tests green; one paid read settles |
| H10–H14 | BunkerVault + tests; deploy; bind 5 Bunkers | Variants: one persona end to end, Chronicle logging | First Sealed and first settled tx on HashScan |
| H14–H22 | Sleep, in turns | Sleep, in turns | |
| H22–H30 | Invariant tests; Petrov switch on the live pool | Tribunal: claims template, 3 checks, votes; all 5 Variants | Mirage drill works end to end |
| H25 (Fri 23:30) | Project feedback session: show the Mirage drill | | |
| H30–H40 | Nexus dashboard | Collapse drill; 2024 replay; Bunker Accounts on Base Sepolia | Both drills recorded once |
| H40–H48 | Own labelled pool if HBAR allows; hardening | Timeline B on Tachi (only if on time) | |
| H48–H56 | Record 20+ drill runs; fill the 2x2 | README, AI_USAGE, FEEDBACK form | Real numbers in the README |
| **H56** | **Feature freeze** (Sun 6 Dec, about 10:30 IST) | | |
| H56–H66 | Video in our own voices | Showcase text, partner write-ups | Video 2–4 min, ≥ 720p |
| H66–H70 | Submit | Check every link from a logged-out browser | Submitted |

## Checkpoints

| When | If this isn't true | Then |
|---|---|---|
| H5 | The contract swap works on testnet | Agents swap from their own accounts, with a Bunker pre-check; write it in the honesty section |
| H14 | One Sealed and one settled tx exist on-chain | Stop adding features and fix the contracts |
| H30 | Herd → Midnight → Tribunal vote works end to end | Fall back to price bands plus Tribunal ALERT only (same contracts, minus the meter) |
| H40 | x402 reads settle | Plain HBAR transfers per read; drop the x402 claim |
| H48 | Must-haves are done | Drop Tachi, then Bloxchain, in that order |

## What we cut first

Third drill → HCS-14 profiles → Tachi → Bloxchain → dashboard polish.

Never cut: the contract invariants, the Sealed and settled transaction IDs, the measured 2x2, the honesty section.

## Commit rhythm

Small commits, at least once an hour while building. N makes the commits. Every planning file, prompt and spec stays in the repo, because ETHGlobal asks for them.
