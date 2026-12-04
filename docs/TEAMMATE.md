# Teammate brief

Read `CLAUDE.md` first: the ground rules apply to everything below. Set up your machine and Claude Code with `docs/SETUP.md`, then check it with `npm run doctor`.

## State at handover (Sat 5 Dec, ~02:20 IST, after `docs/AUDIT-PHASE4-5.md`)

**Done and live on Hedera testnet:**
- the v2 Clock and five Bunkers, on our own SaucerSwap pool;
- five AI agents, three AI judges, and the keeper;
- the drills, with on-chain records;
- an Azure VM running Herald (public HTTPS), the Tribunal, the agents and the keeper around the clock.

Everything is in `docs/DEPLOYMENTS.md`. The audit's open actions, in order:
1. **Redeploy the server**, so the audit's evidence fix (M-1) is live. Steps in `deploy/README.md`:
   - build the server env with `deploy/vm-env.sh`, which never includes the operator key;
   - then run `setup.sh`.
2. **Phase 6.1: the ParticleCS port** (below). This is yours.
3. **Phase 7: the measured proof.** The method is still to be agreed with Nixon (audit M-3). The recommendation: judgement accuracy at scale off-chain, plus a few on-chain runs.
   - Plan the judge-A Gemini quota first (M-2).
   - It needs Nixon's headline variants in `drills/src/headlines.ts`.
4. **Daily:** run `npm run topup` from a machine with the operator key. Never put that key on the server.

**Server access.** SSH is by key only. To get in, send Nixon your public key; he appends it to `~azureuser/.ssh/authorized_keys` on `doomsday-885cba.indiasouthcentral.cloudapp.azure.com`. Useful commands: `systemctl status doomsday-*`, `journalctl -u doomsday-tribunal -f`.

# The ParticleCS (Bloxchain) port, PHASES 6.1

## Why this matters

The Hedera side is done and live: herd detection, on-chain halts, the Tribunal, the keeper and the drills (`docs/DEPLOYMENTS.md`). ParticleCS's Bloxchain track is our second prize target. Its brief asks for agents whose own account enforces limits on-chain, and that's exactly our Bunker idea. The port has to show that **an agent's Bloxchain account itself refuses to trade when the Doomsday Clock says Midnight.** Not our vault, the account (decision D5 in `docs/DECISIONS.md`).

## What already exists

- The **spike** (`ports/bloxchain/src/spike.ts`, results in `docs/SPIKES.md` §1.3) proved, on Base Sepolia, that an official Bloxchain BasicAccount allows a whitelisted call and refuses another with `TargetNotWhitelisted`.
  - SDK: `@bloxchain/sdk` 2.0.2, `@bloxchain/contracts` 2.0.0, official BasicFactory.
  - Account `0x8799bF6aB2543C29667Aa0eca24B136a20A35cd5`, owner `0x4fE0…1969`.
  - Two habits from it:
    - Cast viem clients to the SDK's `PublicClient`/`WalletClient` types.
    - Check the inner status after every batch.
- **The Clock on Hedera testnet** is `0x8266a77592F5981b5988757cA42b51eFf0001177` (0.0.11730449). Anyone can read `state()` (0 Dawn … 3 Midnight) through the mirror node's `contracts/call`, with no key; `nexus/src/lib/hedera.ts` shows how.

## What to build

**The suggested design is one Clock, agents on any chain.**
- **Accounts.** Each agent gets an official BasicAccount on Base Sepolia, not extended. The agent's role may call only a whitelisted swap target, a Uniswap router on Base Sepolia. Verify the address yourself, and pick a pool you can fund.
- **A watcher** reads the Hedera Clock. When it strikes Midnight, the watcher signs an owner role batch that suspends the agent's grant, and at Dawn it restores it.
- **So the Base-side refusal comes from Bloxchain itself (`NoPermission`),** driven by the Hedera Clock's state.

If you and Nixon prefer porting the Clock and Bunker to Base Sepolia instead, write that down as a new decision first.

**Done when, all on BaseScan with links in `docs/DEPLOYMENTS.md`:**
1. An agent's swap through its account settles while the Clock is at Dawn.
2. A call to anything not whitelisted is refused with `TargetNotWhitelisted`.
3. With the Clock at Midnight, the same swap is refused with `NoPermission`, because the grant is suspended.
4. Back at Dawn, the grant is restored and a swap settles again.
5. A short screen recording of 1–4 for the video.

**If (3) can't be done honestly, say so and we drop the port** (D5). A version where only our code forwards or blocks the call doesn't count.

## Practicalities

- **Funds.** The owner wallet has about 0.00025 ETH. A mint costs about 0.0001 ETH, and everything else is cheap. Top up from a Base Sepolia faucet first.
- **Keys.** Either get the `BLOX_*` keys from Nixon through a secure channel (never chat or git), or use your own wallet and mint fresh accounts with `npx tsx ports/bloxchain/src/spike.ts mint`.
- **Deadline.** Phase 6's gate is Sat 22:30 IST (H48). Feature freeze is Sun 10:30 IST.
- **Before submission:** fill in the Bloxchain Builder Feedback Form (https://forms.gle/DKkTisEkeEeh7nay7).
- **When it works,** add a `docs/DECISIONS.md` entry for the design, the evidence to `docs/DEPLOYMENTS.md`, an `AI_USAGE.md` row, and a PR.
