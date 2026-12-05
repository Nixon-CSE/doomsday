# Audit: Nexus, the Pool redesign

**When:** Sat 5 Dec 2026, evening IST.

**Scope:**
- **Branch:** `mithilesh/nexus-pool`, a pull request to `main`.
- **What changed:** the dashboard's look and page (DECISIONS 025):
  - the 3D pool scene and its shaders;
  - the scroll story and the chapter-to-look mapping;
  - the story facts taken from the 17:11 Mirage run;
  - the loader, the hero and the live console.
- **Unchanged:** the data layer that reads the mirror node and replays saved runs (`lib/{hedera,frame,replay,council}.ts`, from the steel branch).

**Auditor:** Claude Code, at Mithilesh's request. Each finding was fixed on the branch where we could.

**Result:**
- No critical or high findings: 2 medium, 8 low.
- Fixed on the branch: L-1 to L-6.
- Open: M-1 and M-2 (each needs a human or a real device), plus L-7 and L-8.

## How we audited

| Area | Check |
|---|---|
| Build and tests | **Root:** `npm run typecheck` passes and `npm test` passes all 132 tests. Of those, 8 are in `nexus/test/story.test.ts`; they check the story's numbers against the run file and the chapter looks. **Nexus:** `tsc --noEmit` passes, and `next build` produces the static export |
| Dependencies | `gsap` 3.15.1, `lenis` 1.3.30, `@react-three/postprocessing` 3.2.2 and `postprocessing` 6.39.6, all pinned exactly. `npm audit --omit=dev` in `nexus/` finds 0 vulnerabilities |
| Nothing fake ships | Every number on the page comes from one of three places: the mirror node, a run file in `drills/runs/` (bundled as recorded by `npm run sync`), or the Verdicts topic. A grep for hard-coded counts found one fallback, which is fixed (L-3) |
| Look | Headless Chrome over CDP at 1280×720 and 390×844: the loader, the hero, each chapter and the live section. We used a GPU-backed run (ANGLE D3D11) for the motion, because SwiftShader draws only a frame every few seconds (see L-1) |
| No WebGL | Chrome with `--disable-webgl --disable-3d-apis`: the scene is dropped, and every word and button still reads (L-6) |

## Findings

| ID | Sev | Finding | Status |
|---|---|---|---|
| M-1 | Medium | **No check on a real phone GPU.** Both sizes were checked in headless Chrome on a laptop GPU. A mid-range phone may drop frames with bloom, grain and 750 particles. The mitigations in place: the renderer caps the pixel ratio at 1.6, and it stops drawing when the tab is hidden. | Open: a human opens the page on a phone before the demo. If it stutters, drop `Noise` and `ChromaticAberration` below `md` |
| M-2 | Medium | **Weight.** The scene's chunk (three, drei, postprocessing) is about 1.1 MB before compression. It loads after the page's words, behind the loader, so text paints first. But on a slow link the pool arrives late. | Open, accepted for the demo. Measure on a throttled link before hosting |
| L-1 | Low | **The scene never received its per-frame values.** R3F copies a `uniforms` prop into the material, so the liquid and the floor never saw a value written after mount: no whirlpool, no ice and no alarm sweep. SwiftShader screenshots hid it. A probe on GPU-backed Chrome found the material's uniforms stuck at 0 while the scene's state read 1. | **Fixed:** the scene builds its own `ShaderMaterial` and writes the uniforms it owns (DECISIONS 025) |
| L-2 | Low | **The phone layout clipped.** The hero line was capped at 64vw, which cut "STAMPEDES" at 390 px. Pinned chapters taller than the screen lost their ends. The top bar's pills wrapped. | **Fixed:** full width below `md`; chapters flow instead of pinning on phones; compact pills |
| L-3 | Low | **A hard-coded fallback.** The council chapter said "3 of 3" if the hearing hadn't loaded. | **Fixed:** the count comes from the judges' votes in the run file (`story.votes`, tested), and the stamp follows the verdict |
| L-4 | Low | **A stale refusal on the rim.** At Dawn, the live rim showed REFUSED for a trade hours old. | **Fixed:** the rim shows a refusal only inside the herd window. The console lists each agent's last result with its time |
| L-5 | Low | **The live verdict read as current.** "DECOY — HALT EXTENDED" sat under a Dawn Clock. | **Fixed:** it is labelled "LAST COUNCIL RULING · INCURSION n" |
| L-6 | Low | **No WebGL meant a blank page.** R3F's Canvas rethrows to its parent. | **Fixed:** `SceneBoundary` drops the scene and keeps the page |
| L-7 | Low | **A font without fallback metrics.** Next has none for Big Shoulders Stencil, so the stamps shift slightly when the font arrives. | Open. They are short words in fixed-size pills |
| L-8 | Low | **The scene draws while nothing changes.** It renders every frame while the page is open, including at the live console, where the Clock may sit at Dawn for hours. | Open. It pauses when the tab is hidden. A demand frameloop would need the easing to request frames |

## What we checked by hand

The story's numbers against the 17:11 run file and HashScan:
- the headline and its x402 payment;
- the trip at 3 agents and 5911 bps, 32 s after the headline;
- 0 fills and 4 refusals after the strike, by Alpha, Epsilon, Beta and Epsilon;
- 3 MIRAGE votes, with the verdict 14 s after the strike;
- each judge's claim, "network halt · Hedera", from the Verdicts topic.
