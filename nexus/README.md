# Nexus

The Doomsday dashboard: one static page that reads Hedera testnet's public mirror node in the browser. There is no backend and there are no keys. See DECISIONS 019.

```bash
npm ci
npm run dev      # http://localhost:3000
npm run build    # static site in out/
```

**The look** is the Swarm Chamber (DECISIONS 024).
- Each agent is a flock of glass shards in a three.js tank, heading the way its Bunker last traded.
- The Clock sets the tank's pace, and Midnight freezes it.
- The motion is plain arithmetic in `src/lib/school.ts`, tested by `npm test` at the repo root (`nexus/test/`).

**Checking the states while testnet sits at Dawn:** in `npm run dev` only, open `/?preview=midnight` (or `dawn`, `dusk`, `eclipse`).
- It overlays a four-agent sell herd on the live reading.
- For a halting state it runs that herd at Dawn for 8 s, then strikes.
- A banner says it isn't live.
- A production build leaves it out entirely.

`npm run sync` (run automatically before `dev` and `build`) copies the public addresses Nexus needs from `../contracts/deployments/` into `src/deployment.json`.

**Hosting on Vercel:** import the repo, set the Root Directory to `nexus`, and keep "Include files outside the root directory" on (the build reads `../contracts/deployments/`). No environment variables are needed.
