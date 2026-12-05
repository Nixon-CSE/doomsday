# Nexus

The Doomsday dashboard: one static page that reads Hedera testnet's public mirror node in the browser. There is no backend and there are no keys. See DECISIONS 019.

```bash
npm ci
npm run dev      # http://localhost:3000
npm run build    # static site in out/
```

`npm run sync` (run automatically before `dev` and `build`) copies the public addresses Nexus needs from `../contracts/deployments/` into `src/deployment.json`.

**Hosted on Vercel at https://doomsday-nexus.vercel.app.** The project is linked to the GitHub repo, so every push to `main` redeploys it.

| Setting | Value | Why |
|---|---|---|
| Root Directory | `nexus` | |
| Include files outside the root directory | on | The build reads `../contracts/deployments/` |
| Framework | Next.js | |
| Node | 22.x | Matches `.nvmrc` and `engines` |
| Deployment protection | Standard | The production domain is public; previews need a Vercel login |
| Environment variables | none | |
