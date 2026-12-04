# Nexus

The Doomsday dashboard: one static page that reads Hedera testnet's public mirror node in the browser. There is no backend and there are no keys. See DECISIONS 019.

```bash
npm ci
npm run dev      # http://localhost:3000
npm run build    # static site in out/
```

`npm run sync` (run automatically before `dev` and `build`) copies the public addresses Nexus needs from `../contracts/deployments/` into `src/deployment.json`.

**Hosting on Vercel:** import the repo, set the Root Directory to `nexus`, and keep "Include files outside the root directory" on (the build reads `../contracts/deployments/`). No environment variables are needed.
