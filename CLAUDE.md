# Working in this repo

Doomsday is a circuit breaker for herds of AI trading agents, built on Hedera for ETHGlobal Agentic Markets (Dec 2026). Agents trade through vaults (Bunkers). A Clock contract halts the market on-chain when too many agents rush the same way, or when the price jumps. Three AI judges (the Tribunal) check the headline behind a stampede and can only make a halt stricter. Start with `README.md`, then `docs/PHASES.md` for what's done and what's next.

## Ground rules

- **Everything is real.** Hedera testnet, SaucerSwap's own contracts, real x402 payments, real HCS topics, real model calls, and real Base Sepolia for the Bloxchain port. Mocks belong only in Foundry unit tests. If something can't be done for real, say so; never fake it.
- **Secrets stay out of git and out of chat.**
  - Keys live only in `.env` and `.env.accounts`, both git-ignored and mode 600. Never print them, log them or paste them anywhere.
  - Only `.env.example` is committed.
  - The server gets only what its services read: build its env with `deploy/vm-env.sh`. The operator key (it owns the contracts and the treasury), the drill publisher's key and the Bloxchain keys never go on the server. The one Base-side exception is the Dawn attester's key, which can only sign "the Clock is at Dawn" and holds no role or funds (DECISIONS 029).
- **Git: work on your own branch, and open a pull request.** Don't push to `main`; its owner merges.
- **Report what happened, not what was hoped.**
  - Every claim in the docs links to a transaction, a topic message or a saved run.
  - Failed attempts are written down with the fix, never removed.
  - Saved evidence (`drills/runs/`, `contracts/deployments/`) is never edited by hand.
- **AI use is disclosed** (ETHGlobal rule). Add a row to `AI_USAGE.md` for any work an AI wrote, saying what you asked for and what you checked yourself.

## Code

- Production quality and lean: no dead code, no speculative options, edge cases where they can happen. Comments say *why*, in plain English.
- TypeScript: strict, Node 22 (22.23.4 or newer, see `.nvmrc`), `node:test`, viem for EVM calls, zod for env. Dependencies are pinned exactly.
- Solidity: Foundry, solc 0.8.28, `forge fmt` clean and zero lint warnings.
- **`contracts/src` is the deployed v2 bytecode,** verified on Sourcify. Changing it means a redeploy, so don't touch it without asking.

## Before you call something done

```bash
npm run typecheck && npm test          # unit, no network
npm run test:live                      # real services; costs a little testnet HBAR
(cd contracts && forge fmt --check && forge test)
(cd contracts && FOUNDRY_PROFILE=fork forge test)   # testnet fork
```

## Where things are written down

- `docs/DECISIONS.md`: why we chose what we chose. Add a new entry; never rewrite an old one.
- `docs/DEPLOYMENTS.md`: what ran on-chain, with links.
- `docs/PHASES.md`: the plan and its progress.
- `docs/TEAMMATE.md`: the brief for the work handed to a teammate.
- `docs/SETUP.md`: tools, keys, MCP servers and plugins for a new machine; `npm run doctor` checks it.
