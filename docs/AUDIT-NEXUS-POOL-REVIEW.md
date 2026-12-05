# Nexus Pool redesign: independent review and merge

**When:** Sat 5 Dec 2026, about 20:30–21:15 IST.

**Scope:** `mithilesh/nexus-pool`, 12 commits; DECISIONS 024–025, `docs/AUDIT-NEXUS-POOL.md`. It is merged here with `main`, which by then held the hosted Nexus's phone fix, link previews and Node 22 pin.

**Auditor:** Claude Code, at Nixon's request, independent of the session that built the redesign.

**Result:**
- **Merge with care.** It's a large step up for judges, and it is honest about what is recorded and what is live.
- We found 2 medium and 2 low issues, and fixed all four on the merge branch.
- Two of his open items need a human on a real device (his M-1 and M-2).

## How we checked

| Area | Check |
|---|---|
| As pushed | Root typecheck. 132 of 132 tests, also with `nexus/node_modules` removed, as CI runs them. Nexus typecheck and static build. `npm audit --omit=dev`: 0 |
| Merge | `main` merged in. Three conflicts (`globals.css`, `layout.tsx`, `nexus/README.md`), resolved below. The lockfile was regenerated with no drift. Every check above re-run on the result |
| Story facts | `drills/runs/mirage-2026-12-04T17-11-52-312Z.json` against the page: the headline, the trip at 3 agents and 5,911 bps, the strike 32 s after the headline, and the per-family quotes |
| Browser | Desktop 1440×900 on a real GPU (Apple M4, Metal): the loader, the hero, each chapter, the live console. Phone 390×844: no horizontal scroll in any section. Reduced motion. WebGL disabled outright. Console errors |
| Speed | First text in about 80 ms; the loader clears in about 3.2 s, once its real reads return. Polling every 4 s, the same as the hosted page |

## Findings

| ID | Sev | Finding | Status |
|---|---|---|---|
| P-1 | Med | **The live console said "2 of 3 judges" whatever the votes were.** The detail line was hard-coded, and Incursion 5 had **3** Mirage votes. A judge checking HashScan would see the page understate it | **Fixed:** the line counts the votes cast (`lib/council.ts`), and two assertions in `frame.test.ts` cover it. The event label "2 of 3: MIRAGE" stays, because the verdict is reached at the second matching vote |
| P-2 | Med | **"trades filled after the strike: 0" wasn't true for its run.** The tally counts trades inside Midnight, which is right. But Beta's buy settled after the strike, in Dusk, which the Clock's rules allow (Dusk caps buys) | **Fixed:** the labels read "trades filled at Midnight" and "trades refused at Midnight". DECISIONS 025 and `AUDIT-NEXUS-POOL.md` repeat the old phrase; as records, they're left as written |
| P-3 | Low | **The proof chapter read the two baselines as measured.** "A fixed pause stopped none of the fakes" follows from the Clock's rules; it wasn't run (phase 6–7 review R-1) | **Fixed:** "By the Clock's own rules, a fixed pause can't stop a fake, and halting every time freezes every real story. Measured on 48 headlines, Doomsday did both." |
| P-4 | Low | **On phones, the scene's agent labels showed through the live console's card**, across the word DAWN. The card is 86–92% opaque, and on a phone the scene sits right behind it | **Fixed:** the card is near-opaque below `md` (`globals.css`) |

**Merge resolutions:**
- **`globals.css`:** his version. `main`'s only change there was the phone fix for the old feed rows, which the redesign removes.
- **`layout.tsx`:** his fonts, title and description, plus `main`'s `metadataBase`, so link previews point at the real domain.
- **`nexus/README.md`:** his replay and sync notes, plus `main`'s Vercel settings table. The build now also reads `../drills/runs/`.
- **The sync script's header** now says it copies the replays too.
- **The root README's Nexus section** describes the new page.

## Verified correct

- **Honest labelling.**
  - Chapter 01 says "4 DEC 2026 · 17:11 UTC · A REAL DRILL ON TESTNET", names the source as `drill-desk`, and says "It's fake".
  - Replays show "REPLAY · …" with an amber dot; live shows "06 · LIVE FROM HEDERA TESTNET".
  - The footer says nothing is simulated and nothing can trade from the page.
- **Story numbers match the run file:**
  - the trip: 3 agents, 59.11%;
  - the strike: 32 s after the headline;
  - the verdict: Mirage, applied.
- **It degrades well.** With WebGL off, there's no canvas, every section's text stays, and there are no uncaught errors. The scene's failure is caught by `SceneBoundary`.
- **Reduced motion** is respected, and **sound is off** until the visitor turns it on.
- **Dependencies** are pinned exactly, with 0 known vulnerabilities. `framer-motion` is used (the loader and the hero), so it isn't dead weight.

## Open (need a person or a decision)

- **His M-1: a real phone.** Open https://doomsday-nexus.vercel.app on a mid-range phone after the merge deploys. If it stutters, drop `Noise` and `ChromaticAberration` below `md`.
- **His M-2: weight.** The largest scripts are about 318, 148 and 72 KB gzipped, loaded behind the loader.
- **`mithilesh/nexus-swarm`** is an older subset of this branch; it can be deleted after the merge.
- **`mithilesh/watcher-flap`** (the Bloxchain watcher fix) merges into `main` cleanly, as its own pull request.
