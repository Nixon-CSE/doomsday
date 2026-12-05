# Setting up to work on Doomsday

Everything a new teammate needs. It comes from what this project actually used, not a generic list. Work through it top to bottom, then run `npm run doctor`. Read `CLAUDE.md` (the rules) and `docs/TEAMMATE.md` (the work) next.

## 1. Access (Nixon grants these)

| What | How | Why |
|---|---|---|
| **ETHGlobal team** | Nixon adds you to the Doomsday project on the ETHGlobal dashboard. You need an ETHGlobal account registered for Agentic Markets | Without it you're not credited, and partner prizes count the team |
| **GitHub** | Collaborator on `Nixon-CSE/doomsday` | Work on a branch, open a pull request, Nixon merges (`CLAUDE.md`) |
| **Keys** | Through a password manager's secure share or an expiring encrypted message. **Never** chat, email, Discord, git or a screenshot | See the table in section 3 for which keys each kind of work needs |
| **The server** | Send Nixon your SSH public key; he adds it to `azureuser` on `doomsday-885cba.indiasouthcentral.cloudapp.azure.com` | Logs, redeploys (`deploy/README.md`) |
| **Vercel** (if you host Nexus) | Your account or Nixon's | Root Directory `nexus`, no secrets (`nexus/README.md`) |

## 2. Your machine

| Tool | Version | Install | Used for |
|---|---|---|---|
| Node | **22.23.5** (`.nvmrc`; the Hedera Agent Kit needs ≥ 22.23.4) | `nvm install 22.23.5 && nvm use` | Every service, test and script |
| Foundry | 1.8.x | `curl -L https://foundry.paradigm.xyz \| bash && foundryup` | Contracts, ABIs, fork tests |
| Ollama | 0.40+, with `qwen2.5:7b` (or `qwen2.5:3b` under 16 GB RAM; then set `QWEN_MODEL`) | ollama.com, then `ollama pull qwen2.5:7b` | Judge C and agent Epsilon when run locally. The server has its own |
| git, ssh, Python 3 | any recent | | Repo, server, small scripts |
| hiero-cli | 1.2.0 (optional) | `npm i -g @hiero-ledger/hiero-cli@1.2.0` | Ad-hoc Hedera account and token checks |
| Azure CLI | optional | `brew install azure-cli` | Only if Nixon gives you Azure access; SSH doesn't need it |
| Test wallets | optional | MetaMask **test** account; HashPack | Base Sepolia in the Bloxchain web UI; Hedera wallet sign-in for the hosted Agent Kit MCP. Never a real wallet |

Then build the project once:

```bash
git clone https://github.com/Nixon-CSE/doomsday && cd doomsday && nvm use
npm ci
(cd contracts && forge install foundry-rs/forge-std@v1.17.0 --no-git \
  && forge install OpenZeppelin/openzeppelin-contracts@v5.7.0 --no-git && forge build)
cp .env.example .env && chmod 600 .env       # then fill it in (section 3)
```

## 3. Keys and accounts

**Get your own free model keys.** Free quotas are per key, and testing alone used up judge A's daily Gemini quota (audit M-2):
- Gemini: Google AI Studio, in a project of your own.
- Groq: console.groq.com.

Both go in `.env` as `GEMINI_API_KEY` and `GROQ_API_KEY`. The server can have keys of its own, so tests never spend the live judges' quota: `SERVER_GEMINI_API_KEY` and `SERVER_GROQ_API_KEY` (`deploy/README.md`).

**Hedera and Base Sepolia keys depend on the work.** Nixon shares only what's needed:

| Work | Keys |
|---|---|
| The Bloxchain port (phase 6.1) | `BLOX_*` and `BASE_SEPOLIA_PRIVATE_KEY`, or your own test wallet plus Base Sepolia ETH from a faucet (minting a new account: `npx tsx ports/bloxchain/src/spike.ts mint`) |
| Running agents or judges locally, live tests | `VARIANT_*`, `JUDGE_*`, `HERALD_*` (in `.env.accounts`) |
| Drills, top-ups, deploys (phase 7) | Also the operator (`HEDERA_*`) and drill-publisher (`MIRAGE_*`) keys. **Laptop only, never the server** (`CLAUDE.md`) |

## 4. Claude Code

`CLAUDE.md` loads by itself. Start your first session with *"Read CLAUDE.md, docs/TEAMMATE.md and docs/SETUP.md, then run npm run doctor."*

### MCP servers (what this project connected)

```bash
claude mcp add -s user --transport http hedera-docs https://docs.hedera.com/mcp
claude mcp add -s user --transport http bloxchain-docs https://docs.bloxchain.app/~gitbook/mcp
# optional: the hosted Hedera Agent Kit (testnet; sign in with HashPack via /mcp)
claude mcp add -s user --transport http hedera-network-testnet https://agentic-testnet-mcp.hedera.com/mcp
```

| Server | Use it for |
|---|---|
| `hedera-docs` | Any Hedera question (HTS, HCS, system contracts, the JSON-RPC relay, mirror node) before answering from memory |
| `bloxchain-docs` | **The phase 6.1 port:** roles, guard and role batches, meta-transactions, error codes like `NoPermission` |
| `hedera-network-testnet` | Optional: ad-hoc testnet actions through your own wallet. Doomsday's code doesn't need it |

Considered and left out:
- `scaffold-hbar-ui`: Nexus was built without Scaffold UI.
- Tachi's MCP: token-gated, and the Tachi port is cut.

### Plugins

From Hedera's marketplace:

```text
/plugin marketplace add hedera-dev/hedera-skills
/plugin install system-contracts@hedera-skills
/plugin install native-services-js@hedera-skills
/plugin install agent-kit-plugin@hedera-skills
/plugin install hiero-cli@hedera-skills
/plugin install oracles@hedera-skills
/plugin install hackathon-helper@hedera-skills
```

| Plugin | Use it for |
|---|---|
| system-contracts | HTS (0x167), the exchange rate (0x168), token association: the Bunkers and DUSD |
| native-services-js | HTS, HCS and x402 with the Hiero SDK: Herald, the Chronicle, Verdicts |
| agent-kit-plugin | The agents' `bunker_swap` tool and the HCS audit hook |
| hiero-cli | The `hcli` reference |
| oracles | Price-feed questions (we use the 0x168 exchange rate and SaucerSwap's mainnet pool) |
| **hackathon-helper** | **Its `validate-submission` skill before submitting (phase 8)** |

Skip `dev-intelligence` (it adds a lint hook and overrides `/init`), `cross-chain` and `hedera-harness`.

From Anthropic's directory (`/plugin`, browse):

| Plugin | Use it for |
|---|---|
| **playwright** | Driving a real browser: checking Nexus, recording UI for the video |
| **code-review** | Reviewing your branch before the PR, at the same bar as the audits |
| **superpowers** | Its planning, systematic-debugging and verification-before-completion workflows |
| **context7** | Current library docs (viem, Next.js, the AI SDK) instead of stale memory |
| vercel | Deploying Nexus, if you host it |
| frontend-design, design | Any Nexus polish |
| engineering, code-simplifier | Optional |

## 5. Check

```bash
npm run doctor                                    # every line ok, or a warn you understand
npm run typecheck && npm test                     # unit, no network
npm run test:live                                 # real services; a few cents of testnet HBAR
(cd contracts && forge test && FOUNDRY_PROFILE=fork forge test)
```

## 6. To win

The bar the project has been held to, and where to look:
- **What judges need:** `docs/hackathon/winning.md` (rubric, partner checklists) and `docs/hackathon/kickoff_kit.md` §9 (Hedera) and §10 (Bloxchain).
- **The rules:**
  - Everything real, or written down as not done.
  - Every claim linked to the chain.
  - AI use recorded in `AI_USAGE.md`.
  - Small commits with honest messages.
- **Each finished phase gets an audit** like `docs/AUDIT-PHASE4-5.md` before the next one starts.
- **Before submitting:**
  - the `validate-submission` skill;
  - the Bloxchain Builder Feedback Form;
  - every README link checked while logged out;
  - the video in a human voice: 2–4 minutes, at least 720p, no text-to-speech.
