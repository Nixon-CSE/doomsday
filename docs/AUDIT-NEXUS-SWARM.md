# Audit: Nexus, the Swarm Chamber redesign

**When:** Sat 5 Dec 2026, afternoon IST.

**Scope:**
- **Branch:** `mithilesh/nexus-swarm`, a pull request to `main`.
- **What changed:** the dashboard's new look (DECISIONS 024). That is the three.js tank, the swarm physics, the mapping from chain data to motion, the new layout and type, and the phone layout.
- **Unchanged:** the data layer that reads the mirror node, apart from now exposing each Bunker's last buy and sell time.

**Auditor:** Claude Code, at Mithilesh's request. Each finding was fixed on the branch where we could.

**Result:**
- No critical or high findings: 2 medium, 7 low.
- Fixed on the branch: L-1 to L-4.
- Open: M-1 and M-2 (accepted, with a check for a human), plus L-5 to L-7.

## How we audited

| Area | Check |
|---|---|
| Build and tests | **Root:** `npm run typecheck` and `npm test` pass all 116 tests, 20 of them new: 10 for the physics (`nexus/test/school.test.ts`) and 10 for the chain-to-motion mapping (`nexus/test/swarm.test.ts`). **Nexus:** `npm run typecheck`, and `npm run build` produces the static export |
| Dependencies | `three` 0.187.0 and `@types/three` 0.187.0, pinned exactly (`.npmrc` save-exact). `npm audit --omit=dev` in `nexus/` finds 0 vulnerabilities |
| Nothing fake ships | The dev-only `?preview` is loaded behind `process.env.NODE_ENV !== "production"`. We grepped `out/` after a build: no preview module and no banner text in any JS chunk. Only an unused CSS rule is left |
| Look, live and preview | Headless Chrome over CDP (SwiftShader), at 1440×900 and 390×844 with phone emulation, on the live Clock and with `?preview=midnight` |
| Motion | The browser checks couldn't prove motion (see L-7), so the physics was moved into plain arithmetic and tested. The tests check that: a selling flock flows along the sell current; idle flocks stay in the tank for two simulated minutes; a herd stays bounded for 60 s; Midnight's pace moves nothing; and ragged frame times stay calm |

## Findings

| ID | Sev | Finding | Status |
|---|---|---|---|
| M-1 | Med | **Real-device frame rate isn't measured.** Our browser checks ran on a software GPU. Each frame steps 2,600 shards on the CPU (1,100 on small screens), recolours them, and runs bloom and a film grade. | **Open (human check).** Open the site on the demo laptop and a phone and watch for stutter. If it stutters, lower `COUNT` in `Chamber.tsx` or the bloom resolution. The tank already pauses when it's scrolled away or the tab is hidden |
| M-2 | Med | **Headings use the browser's clock.** A flock's heading compares the Bunker's on-chain timestamps with the reader's `Date.now()`. A machine clock off by more than the 60 s window would show the wrong heading. The original Meter already worked this way. | **Accepted.** Same behaviour as the numbers beside it. Fix if it matters: take "now" from the latest mirror-node consensus timestamp |
| L-1 | Low | **A negative frame step blew the tank apart.** An animation frame's timestamp can predate `performance.now()` at mount. A negative `dt` made every `exp()` smoothing grow instead of settle, and after a few seconds the shards flew at the camera. | **Fixed:** `frameDt` clamps the step to 0–50 ms. Tested |
| L-2 | Low | three.js (about 650 KB) was in the first JS bundle. | **Fixed:** the tank is loaded with `next/dynamic` after the type. The first scripts are 229 KB or less |
| L-3 | Low | **The phone layout had two layout bugs:** the tank's camera, and a stale grid area. The camera stood so far back that fog hid every shard; the tank now stands upright on portrait screens and the fog scales with distance. Each chapter's header kept a named grid area the phone grid didn't define, which squeezed the Chronicle into one narrow column. | **Fixed** and re-shot at 390×844 |
| L-4 | Low | Gradient-filled numerals went dark under the overlay's text shadow. | **Fixed:** big readouts are excluded from the shadow |
| L-5 | Low | The colour loop recolours every shard every frame, even when nothing changed. | **Accepted.** Small next to the physics. Skip when frost and pulses are settled if M-1 needs room |
| L-6 | Low | A lost WebGL context isn't restored: the tank would go black, while the page stays readable. | **Accepted** for the hackathon |
| L-7 | Low | **Headless Chrome can't show the motion.** It runs animation frames only when a screenshot is taken. An early "the herd doesn't stream" was this artifact, not a bug. So was my earlier report that the *old* Nexus overflowed on phones: desktop Chrome won't shrink below about 500 px. | **Documented.** Motion is covered by unit tests; the feel needs a human look (M-1) |

## What a human should still do

| # | Owner | Action |
|---|---|---|
| 1 | Mithilesh | `cd nexus && npm run dev`, open `/` and `/?preview=midnight` on the laptop and a phone, and watch it for a minute (M-1). Say if the motion, speed or brightness should change |
| 2 | Nixon | Review the PR and merge it. Then host Nexus on Vercel: Root Directory `nexus` (the phase 4–5 audit's M-5, still open) |
| 3 | Team | Record the video's Mirage segment on this page during a real drill: the herd pouring into one current, then the Midnight freeze |
