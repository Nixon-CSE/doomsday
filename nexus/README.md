# Nexus

The Doomsday dashboard: one static page that reads Hedera testnet's public mirror node in the browser. There is no backend and there are no keys. See DECISIONS 019.

```bash
npm ci
npm run dev      # http://localhost:3000 (any free port: npx next dev -p 3210)
npm run build    # static site in out/
```

**The look** is the Pool (DECISIONS 025).
- One three.js scene sits behind the whole page: a pool of liquidity with a channel for each agent. A stampede drains it, and Midnight drops a hatch and freezes it.
- The page tells the recorded Mirage drill of 4 Dec 2026 in five chapters, then goes live.
- **Scroll sets the scene.** `src/lib/look.ts` maps each chapter, and the live Clock, to a look the scene eases toward. `src/lib/story.ts` takes every number in the story from the run file. Both are tested by `npm test` at the repo root (`nexus/test/`).

**Seeing every state while testnet sits at Dawn:** the live section replays three recorded drills (a fake headline, a real crash, HBAR 2024) through the same code that draws the live Clock.

`npm run sync` (run automatically before `dev` and `build`) copies the public addresses Nexus needs from `../contracts/deployments/` into `src/deployment.json`, and the three recorded drill runs from `../drills/runs/` into `src/replays.json`, as recorded.

**Hosted on Vercel at https://doomsday-nexus.vercel.app.** The project is linked to the GitHub repo, so every push to `main` redeploys it.

| Setting | Value | Why |
|---|---|---|
| Root Directory | `nexus` | |
| Include files outside the root directory | on | The build reads `../contracts/deployments/` and `../drills/runs/` |
| Framework | Next.js | |
| Node | 22.x | Matches `.nvmrc` and `engines` |
| Deployment protection | Standard | The production domain is public; previews need a Vercel login |
| Environment variables | none | |
