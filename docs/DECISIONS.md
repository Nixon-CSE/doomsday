# Decisions log

Short records of choices we made and why, newest first. If we change one, we add a new entry instead of editing the old one.

### 037 · Judge C gets 120 s, and the server keeps Qwen loaded (6 Dec)

**Why.** In the live run of 6 Dec 09:38 UTC, judge C cast no vote: `model error: The operation was aborted due to timeout` ([Verdicts message 21](https://hashscan.io/testnet/topic/0.0.11727740)). Judges A and B had already ruled Mirage, so the halt held, but a judge that times out looks fragile. The cause is in the run's own record (`drills/runs/mirage-2026-12-06T09-38-20-656Z.json`):
- Ollama on the server answers one call at a time on two CPUs, and Epsilon uses the same Qwen.
- The herd tripped at +13 s, while Epsilon was still deciding. Its Qwen call ran until 09:39:19, 58 s after the headline, so judge C's call (from ~09:38:40) waited behind it and reached its 60 s limit at 09:39:40.
- A model left idle for 5 minutes is unloaded by Ollama's default, and reloading it takes ~30 s on this CPU (DEPLOYMENTS, "Always-on hosting"), which makes the wait longer.

**What.**
- **Ollama calls get 120 s** (`TIMEOUT_MS` in `shared/src/models.ts`); the hosted models keep 60 s. A judge's vote at 120 s is still well inside the Clock's 180 s before Midnight starts to relax.
- **The server keeps Qwen loaded:** `deploy/setup.sh` sets `OLLAMA_KEEP_ALIVE=-1` for the Ollama service and loads the model once, so no call pays for a reload.

**What we didn't do.** Move judge C to Groq's hosted Qwen: DECISIONS 020 measured it at 5 of 12 valid answers before the free tier's rate limit.

### 036 · The live page explains itself, and every reading names its source (6 Dec)

**Why.** Mithilesh called `/live` the heart of the site: a judge should understand it without help and be able to check every number. The console showed bare readings ("GREEN", "NOT FILLED · 22:49", a red line on a bar) with no explanation, times without dates that made yesterday's trades look current, and most panels had no link to their proof.

**What.**
- **Four numbered cards, each with a plain one-line explanation and a link to its source.** 01 the Clock (its state on the four-step scale, when it steps down; links to the contract). 02 the herd meter, selling and buying, against both limits the Clock trips on (agent count and share of the money), with the rules' own numbers in the sentence. 03 the five agents: each one's newest trade, what the chain did with it, how long ago, and the transaction (links to the agents' HCS topic). 04 the judges: the headline, each judge's vote and model, when they ruled, and what the Clock did with the votes (links to the judges' topic).
- **Nothing is inferred that the chain doesn't say.** An agent with no trade inside the herd window is labelled "idle", not "watching". A replay says "REPLAY · NOT LIVE" at the top, with its date and run file. Nemotron is now named as a model family, so judge A's votes read correctly once it votes.
- **The pool's liquid is darker and more like a real surface.** A slowly drifting field of wavelets tilts the surface normal, so the lights break into moving glints, and the surface mostly reflects the dark room. The state's colour stays below the surface in thin caustic threads.

### 035 · The hero becomes a ferrofluid core and its herd; the loader is the same scene (6 Dec)

**Why.** Mithilesh found the astrolabe odd in the hero: seen nearly face-on, its knurled bezel read as a tyre, and it was a second clock after the loader's dial, which he also disliked. He chose a ferrofluid core with the herd round it, and asked for the loading animation to become the hero rather than come before it.

**What.**
- **The core is ferrofluid** (`components/core/Ferro.tsx`, `shaders.ts`). It is a smooth, glossy black ball with a crown of spikes where a slowly turning magnetic pole pulls on it, as real ferrofluid does beside a magnet; spikes all over hid the ball's shape. The spikes are a field of cones: one per cell of a 3D lattice, each projected onto the surface and summed, so they are round with smooth valleys between them, and each wanders and breathes a little. The normal is rebuilt on the GPU from two nearby samples, and the spike field is skipped where the pole doesn't reach. The material is black glass, lit mostly white with a cold backlight; emerald shows only at the tips.
- **The live Clock sets how it stands.** The state and the herd's live selling count set the spikes' height and sharpness: low at Dawn, taller at Dusk and Eclipse. At Midnight they stand hard, the liquid stops moving, the tips burn crimson and the herd freezes wherever it is.
- **The herd is 1,400 small steel beads** in one slow swirling disc round the core, one draw call. Pointed blades that turned to face their path read as a shoal of fish, so the beads only tumble. Every 14 s a headline lands. A shockwave leaves the core through the herd's plane, and the beads dive. The halt catches them: they freeze mid-fall, those that reached the floor light a crimson hex grid, and after a hold they ease back into their orbits. This loop illustrates the mechanism; it isn't a reading. The readings are in the instrument strip.
- **One scene for the loader and the hero.** While the first reads come back, the core sits in the middle of the screen with only the readings over it. It swells from a small drop, its crown rises, and the beads and loose droplets drift in as each real read lands; the loader stays at least 4.2 s so this reads slowly. Once the Clock is read, the scene grows into the hero and the headline comes in under it. The dial is gone. On `/story` and `/live` the readings sit on an iron veil that parts like two doors, because their scene is the pool.
- **Later the same day: centred, and more to watch while loading.** Mithilesh wanted the core to stay where it is on a reload instead of moving aside, so it now grows in place: the same centre, raised a little and about 1.5× larger, with the headline centred beneath it. While loading, the camera swings slowly round to face it. Each real read draws a thin emerald ring round the core that closes as the read lands, and the core's tips flare. When the Clock is read, the rings widen and fade into the herd, and a shockwave goes out through it. A quarter of the beads now glow emerald, crimson during a halt.
- **Square buttons and an instrument-rail nav.** Mithilesh asked for no rounded corners and for every button to move. Buttons are now square-cut plates with corner brackets: a slow light crosses them, and on hover an emerald charge fills them from the left, the brackets open and the arrow steps forward. The nav is a rail of numbered cells (01 Story … 04 Code); the page you're on has a lit top edge, and on phones it folds into a menu. A dark pool sits behind the hero's words so the herd passes under them.
- **What went.** The astrolabe (`components/clock/`), its iris constant `APERTURE`, and the loader's dial.

**What it doesn't do.** The stampede loop is art, so it never claims a number; every figure on the page is still read live or copied from a saved run.

### 034 · Nexus opens on a landing page; the story and the live console get their own pages (6 Dec)

**Why.** Mithilesh found the page opened straight into the story, with a loader and type that looked basic next to other hackathon sites. A visitor should first see what Doomsday is, with the proof, and choose the story or the live system from there.

**What.**
- **Three pages.** `/` is a loader, a hero and a landing page. `/story` is chapters 01–06 over the pool scene, as before. `/live` is the live console and the HCS ledger. The story and live pages share one component (`Experience`), split from the old single page; the pool scene and its camera rules are unchanged.
- **The loader reads, it doesn't pretend.** A dial lights its marks as three real reads come back: the mirror node, the newest block and the Clock's `state()`, with how long each took. The hand hunts until the state is read, then swings to it, and two iron doors part. It gives up after 6 s and opens the page anyway.
- **The hero is the Clock.** A procedural 3D astrolabe (`components/clock/Astrolabe.tsx`), driven by the live state:
  - an engraved bezel with Dawn at 9 and Midnight at 12;
  - three gimbal rings on pivot pins;
  - an iris over a gear train, under a glass dome;
  - PBR metal lit by studio Lightformers, bloom and AgX tone mapping.
  At Dawn the rings swing wide and the iris is open. At Midnight the rings lock flat, the iris shuts and the light turns crimson. Nothing is downloaded: the geometry, the engraving texture and the light are made in the browser.
- **The landing page's numbers are real.** Three of the four hero readings are polled from the mirror node: the Clock's state, the sellers in the herd and the last verdict's votes. The fourth, fakes stopped, is copied from the saved campaign run at build time. The three proof cards are the README's three transactions.
- **Type and colour.** Instrument Serif for display, Geist for text, Geist Mono for data (replacing 026). Dark iron and steel, one emerald, and crimson only for Midnight. Film grain over everything.

**What it doesn't do.** It takes only the mood of a doomsday film: no film names, logos or characters.

### 033 · The drill pool is twice as deep (6 Dec)

**Why.** The pool held about $9: 245 HBAR and 4.4 DUSD, at its own price of $0.018 per HBAR (earlier drills had pushed it down from the $0.048 it opened at). In the Mirage of 5 Dec 22:49 UTC, Gamma's first sell moved it 11.5%, past the agents' 10% price trigger. DECISIONS 031 stops that move from cancelling the herd's re-quotes; a deeper pool also stops one small trade from looking like a market move.

**What.** `npm run drill-pool -- deepen` mints a second full-range position holding as much HBAR as the pool did (245.0 HBAR and 4.43 DUSD), on SaucerSwap's own position manager. Pool liquidity went from 328,208,890 to 657,572,759. It runs once; the record is in `contracts/deployments/drill-pool.json` (`deepened`).

**What it costs.** The Collapse drill now dumps about 118 HBAR for a 35% fall, not about 59. Its spend guard went from 80 to 200 HBAR (`drills/src/collapse.ts`). We stopped at twice for this reason.

### 032 · Judge A runs NVIDIA's Nemotron instead of Gemini (6 Dec)

**Why.** Judge A's Gemini free tier ran out in both campaigns: after 21 headlines on 5 Dec 05:22, from the 11th on 5 Dec 22:33 (32 of its 48 rulings were abstentions). Audit M-2 has carried this since phase 4. Judges B and C decided alone, so the "three judges" in the README were often two.

**What.**
- Judge A runs `nvidia/nemotron-3.5-lightning-30b-a3b` on NVIDIA's NIM API (free developer tier, `NVIDIA_API_KEY`), through `@ai-sdk/openai-compatible`.
- Thinking is switched off (`chat_template_kwargs.enable_thinking: false`). With it on, a call spent its whole token budget reasoning and returned no answer.
- The Tribunal stays three model families: NVIDIA Nemotron (A), OpenAI gpt-oss (B), Alibaba Qwen (C). Judge A now shares a family with no agent; the agents Alpha and Gamma keep Gemini Flash-Lite. B and C still share theirs with the herd (gpt-oss with Beta and Delta, Qwen with Epsilon).
- `deploy/vm-env.sh` allows `NVIDIA_API_KEY` on the server.

**What we tried first.** Mistral Large 4 on the same NIM API: correct claims, but 23–34 s a call, because NIM wouldn't switch its reasoning off; once it ran out of tokens before answering. Too slow for a judge. Nemotron answered the same claim templates in about 1 s.

**What it doesn't change.** The model still only restates the headline as claims; the code checks decide the vote (D4).

**A failed first run.** The first campaign after the switch (5 Dec 23:40 UTC, `drills/runs/campaign-2026-12-05T23-40-31-435Z.json`, stopped after 13 headlines) gave judge A no key: the campaign script never loaded `.env`, so it had only the model keys set in the shell. Every earlier campaign ran on those shell keys too. Judge B also hit Groq's per-minute limit, and the agents' Gemini key was out of quota for the day. The campaign now loads `.env` and stops at once if a model key is missing.

### 031 · A price move doesn't cancel the herd's re-quote (6 Dec)

**Why.** The Mirage run of 5 Dec 22:49 UTC didn't trip (DEPLOYMENTS). Four agents decided to sell. Gamma's sell settled first, and the other three were refused for slippage, so each scheduled a re-quote 5 s later (the audit H-2 fix). But Gamma's sell had moved the thin drill pool more than the 10% price trigger. Every agent re-decided on "price fell, no news", and a fresh decision cleared the pending re-quote. They held or bought the dip, and the Meter never saw the herd.

**What.** `nextStep` in `variants/src/agent.ts` decides what each tick does. While a re-quote is waiting, a pool move doesn't trigger a fresh decision: the slippage revert already says the herd's own fills moved the pool, and that move isn't news. New news still replaces the waiting trade. A trade waiting on the Clock (not a re-quote) still gives way to a big move, as before.

**What it doesn't do.** It adds no retries and no new trades. An agent still makes at most 3 tries per decision, and only the trade it already decided on. Once a re-quote settles or gives up, the next big move gets a fresh decision as before.

### 030 · Every Base Sepolia halt is logged on Hedera (6 Dec)

**Why.** The Clock, the agents' decisions and the judges' verdicts are all on Hedera, but the halt on Base Sepolia was only on BaseScan. A reader had to match two explorers by timestamp to see that one Midnight stopped both chains.

**What.**
- **A new HCS topic,** `portLog` (`0.0.11750320`). The watcher writes one JSON line per suspend or restore: account, action, Clock state and the Base transaction.
- **Its own role account,** `port-watcher` (`0.0.11750319`, 3 HBAR). It is the topic's only submit key and pays its fees. It holds no other right, so the watcher doesn't need the operator key, which owns the contracts and the treasury. It stays on the laptop with the watcher; `deploy/vm-env.sh`'s allowlist doesn't carry it.
- **The halt comes first.** A message is queued only after the Base transaction lands. A failed submit is retried in the background, oldest first, so the topic's order matches the halts' order and a Hedera hiccup never delays a suspend.
- **The demo checks it.** It flushes the log at the end and fails unless every account's suspend and restore is on the topic (DEPLOYMENTS, 19:05 UTC run: messages 1–4).

**What it doesn't do.** The log is the watcher's own account of what it did. The Base transaction it names is the proof, and anyone can check each message against BaseScan. The Dawn-proof halt (DECISIONS 029) needs no watcher, so it writes nothing here; the `DawnExpired` refusals are only on BaseScan.

### 029 · Base Sepolia swaps need a fresh Dawn proof: ClockGatedSwap and the Dawn attester (5 Dec)

**Why.** The Bloxchain account can't read Hedera, so the halt on Base Sepolia depended on a watcher being online to withdraw the agent's grant. When the watcher's laptop dropped offline, the agent kept its grant through a Midnight (audit H-1, 5 Dec 09:31 UTC). We wanted the halt to need nobody to act.

**What.**
- **The contract.** ClockGatedSwap ([`0xffe8…41af`](https://sepolia.basescan.org/address/0xffe8b18302c041afe730e9426539afd93b7941af)) is CappedSwap's swap (DECISIONS 027: one pool, output back to the caller, 25 per swap, 100 an hour per caller, no owner) plus one condition: every swap carries an EIP-712 "Dawn until t" proof, signed by one attester key fixed at deploy. A proof is accepted only before it expires, and never for more than 60 s ahead.
- **The attester** (`ports/bloxchain/src/attester.ts`) reads the Hedera Clock every 5 s. Only while the Clock is at Dawn, it signs a 30 s proof. At Midnight, on a failed read, or if it is down, no new proof exists. So every swap stops within one proof's lifetime, with nobody acting.
- **Both layers stay.** The watcher still withdraws the agent's grant at Midnight. That is faster than a proof running out, and it holds even if the attester key were stolen.
- **The migration.** Both accounts were moved to ClockGatedSwap on 5 Dec, and CappedSwap's approvals were set to 0. CappedSwap stays deployed, unused.

**The attester's key may run on the server, unlike the Bloxchain keys.** It can only say "Dawn": it owns nothing, holds no role on any account, and can't move funds or change a grant.
- **If it were stolen:** an attacker could sign "Dawn" during a Midnight. But the watcher's grant withdrawal would still refuse the agent while the watcher is online. Swaps would also stay inside CappedSwap's caps.
- **What we accept:** with the watcher offline *and* the attester key stolen, Base agents could trade through a Midnight, inside the caps.

**What we accept on timing.** A proof signed just before Midnight stays usable until it expires, up to 30 s (60 s at most on-chain). The watcher's withdrawal covers most of that window.

### 028 · One watcher, a fleet of Bloxchain accounts (5 Dec)

**Why.** Nixon's review suggested a second agent account on the same Clock, which ParticleCS's brief calls "coordinated account fleets". One Clock halting several independently owned accounts is the point of Doomsday, so the port should show more than one.

**What it is.**
- **Each account is its own official BasicAccount**, minted by the official BasicFactory at the next deterministic index, with its own agent key (`BLOX_AGENT_n_PRIVATE_KEY` in `.env.accounts`) and its own `DOOMSDAY_AGENT` role. A stolen agent key reaches only its own account.
- **They share the owner, the broadcaster, CappedSwap and the Clock.** CappedSwap's caps are per caller, so each account has its own window.
- **`port.ts fleet-add` mints, then records.** The account goes into `base-sepolia.json` only once it exists, so the watcher never governs an empty address. A re-run reuses the key and won't mint twice. `setup` then configures every account the same way.
- **The watcher reads the Clock once per poll and syncs every account in turn.** Not in parallel: they share the broadcaster's nonces. One account's failure doesn't skip the others, and it is reported after all have had their turn.
- **`setup` and `fleet-add` now take the same lock as `watch` and `demo`.** All four change grants and send from the broadcaster.
- **The demo runs the allowed swap, the Midnight refusal and the Dawn swap for every account.** The four kinds of refusal are shown once, on account 1.

**Not done yet.** Minting needs the factory's full send limit, about 16.8M gas, available to the owner. That is about 0.00012 ETH, and the owner holds 0.0000985. The code refuses with that message and sends nothing (checked live, 16:49 UTC). Once the owner is topped up from a faucet: stop the watcher, then `npm run port -- fleet-add`, then `demo`, then restart the watcher.

### 027 · The Bloxchain agent swaps only through CappedSwap (5 Dec)

**Why.** Nixon's review (R-3) said the account stops the agent but doesn't limit it. 022 says so too: Bloxchain's guard checks the target and the function, not the arguments, so an agent key with its grant could swap the whole float in one call, or name another recipient.

**What changed.**
- **A swap contract that fixes the arguments that matter:** `contracts/src/port/CappedSwap.sol`. It has one pool (both tokens and the fee are set at deploy). The output always goes back to the caller. Each swap is capped at 25, and each caller's total at 100 per hour. It has no owner and holds nothing between calls.
- **The account's whitelist moves to it.** `swapExactIn` is registered and whitelisted only to CappedSwap. The router comes off `exactInputSingle`'s whitelist, the agent's and the broadcaster's router grants are removed, and the router's allowances go to zero. The account approves CappedSwap without a limit. That is safe because CappedSwap only pulls from its caller, so only the account's own governed call can spend it.
- **The halt is unchanged.** At Midnight the watcher withdraws the agent's grant, now on `swapExactIn`, and the account refuses with `SignerNotAuthorized` before CappedSwap is reached.
- **Two kinds of refusal, reported apart.** `execute()` in `blox.ts` now reads the receipt's inner records: when the account runs the call and CappedSwap reverts it, Bloxchain records the inner transaction as FAILED inside a successful outer one. The demo shows both kinds: the account's refusals (`TargetNotWhitelisted`, `NoPermission`, `SignerNotAuthorized`) and CappedSwap's (`OverSwapCap`).
- **`setup` only grants the agent's swap while the Clock is at Dawn.** Run at Midnight, it leaves the agent halted for the watcher to restore.

**What it still doesn't do.**
- A stolen agent key can still trade up to 100 an hour against the pool at a bad `minOut`. The loss is bounded by the caps and by slippage; the key can't move funds anywhere else.
- The caps are per caller, set at deploy, and can't be changed: new caps mean a new CappedSwap and one guard batch.

### 026 · Nexus type: Big Shoulders, Fraunces, IBM Plex Mono (5 Dec)

**Why.** Mithilesh asked for a change of font after seeing 025. We showed four sets on the hero line, and he chose the industrial one.

**What it is.**
- **Big Shoulders**, a condensed face like control-room signage, for headings, numbers and buttons. It is the same family as the stencil used for the stamps.
- **Fraunces**, in italic, for the story's voice.
- **IBM Plex Mono** for data and hashes.

These replace Unbounded, Instrument Serif and JetBrains Mono from 025. A condensed face needs larger sizes and normal letter spacing, so the headings were rescaled to match. The buttons are now set in capitals.

### 025 · Nexus becomes the Pool: one scene, told as a story, then live (5 Dec)

**Why.** The Swarm Chamber (024) looked good but asked a judge to decode it: flocks, currents, a gold line. A first-time visitor needs to be told what happens, in order, and then shown that it is real. The steel dashboard tried in between (branch `mithilesh/nexus-steel`, kept as a fallback) was clear but flat. The Pool does both jobs.

**What it is.**
- **One 3D scene behind the whole page** (`nexus/src/components/pool/`): a titanium basin of liquid, which is the market's liquidity, with one channel on the rim for each agent.
  - A stampede is a whirlpool draining the pool.
  - Midnight drops a steel hatch on the drain, and the surface freezes from the rim inward.
  - Paced exits lift the hatch a crack, and one emerald fissure runs through the ice.
  - The Doomsday Clock stands behind the pool. Its hands sit at 11:45, 11:53, 11:57 and 12:00 (`DIAL_MINUTE`).
  - The judges rise as three monoliths, lit by their votes.
  - All of it is procedural: shaders, canvas textures and Lightformers. Nothing is downloaded.
- **The page is one continuous shot.** Scrolling eases the scene between looks (`nexus/src/lib/look.ts`, tested):
  1. the loader: the pool fills as each real read comes back;
  2. a one-line hero;
  3. five chapters: headline, herd, Midnight, council, proof;
  4. the live console.
  A shot holds for the first half of its section and blends into the next in the second half, so the words are always read over a scene that has settled.
- **The story is a recorded run, not a script.** Chapters 01 to 04 tell the Mirage drill of 4 Dec 2026, 17:11 UTC. Every value in them comes from that run file through the replay code (`lib/story.ts`, tested):
  - the headline and its x402 payment;
  - one quote per model family;
  - the trip at 3 agents and 59.11%;
  - 0 fills and 4 refusals after the strike;
  - the verdict.
  The judges' claims come from the Verdicts topic. Chapter 05 is the measured campaign, linked to its run file and its caveats. The sparks in the Midnight chapter fire on the four agents the Clock refused in that run, in order.
- **The live section** reads the Clock exactly as before (`liveFrame`). It replays the three saved drills through the same frame. Its scene look comes from the Clock's state, the real herd share and each agent's side (`lookOf`).

**Type and motion.**
- **Type:**
  - Unbounded for display;
  - Instrument Serif, set in italic, for the voice;
  - Big Shoulders Stencil for stamps;
  - JetBrains Mono for data.
- **Motion:** GSAP 3.15.1 (ScrollTrigger, SplitText, ScrambleText) and Lenis 1.3.30 for scroll; @react-three/postprocessing 3.2.2 for bloom, grain and the strike's aberration. All pinned.
- **Buttons:** glowing pills. A conic sheen runs round the border.
- **Sound:** a synthesised thud and hiss when the hatch strikes. It is off until the visitor turns it on.

**Where it leaves 024 and `docs/UX.md`.**
- Red marks Midnight again, not gold: the pool's tint follows the state (emerald, amber, crimson). The state word stays on screen in the top bar and in the console, so colour is never the only signal.
- Reduced-motion turns off the text motion. The scene still eases, but it has no loops a visitor must watch.
- The `?preview` overlay is gone. The replays of recorded drills show every state with real data, so nothing is staged.

**Kept honest.** Every number shown comes from Hedera testnet's mirror node, a saved run file or the Verdicts topic. Nothing is simulated, and nothing can trade from the page.

**One bug worth writing down.** R3F copies a `uniforms` prop into the material it creates. The first build wrote its per-frame values into the original object, so the GPU never saw them: no whirlpool, no ice, no alarm. Headless checks at SwiftShader's few frames per second hid it, because the eased values barely moved anyway. Probing the material on a GPU-backed headless Chrome found it. The scene now builds its shader materials itself and writes their own uniforms.

### 024 · Nexus becomes the Swarm Chamber (5 Dec)

**Why.** The first Nexus followed `docs/UX.md` closely: grey cards, system fonts, no colour until Midnight. It was correct, but it looked like any hackathon dashboard and nothing like the brand (`brand/`: emerald glass, gold, chrome). Judges remember what they see. We kept the one rule that matters: a judge understands the screen in five seconds with the sound off. The state word and its plain meaning are still the largest type on the page.

**What it is** (`nexus/src/components/Chamber.tsx`, `lib/swarm.ts`, `lib/school.ts`). The first screen is a three.js tank:
- **Each agent is a flock of glass shards.**
  - An idle agent's flock swims a ribbon around its own corner.
  - An agent that sold or bought inside the herd window pours into a current running left or right.
  - Several agents on one side share that current, which is what a herd looks like.
  - The heading comes from each Bunker's `lastReduceAt` and `lastIncreaseAt`, the same timestamps the Clock uses to count a herd.
- **The Clock sets the pace.** Dusk slows the tank and Eclipse paces it. Midnight freezes every shard where it is, frosts the glass and raises a gold line, the wall the herd stops at.
- **Every new trade flashes its agent's flock:** emerald if it settled, gold if the Clock sealed or held it.
- **The overlay:**
  - the state and its plain words;
  - the herd alignment: the Meter's larger share, with its trip line;
  - the Tribunal's three checks on the latest Incursion, and the dial.
- **Below the tank** are three chapters: the herd, the Tribunal and the Chronicle.

**Kept honest.**
- Every value shown, and every flock's heading, comes from a mirror-node read. Between reads the shards keep swimming: that motion is how the tank looks, not data.
- `?preview=<state>` sets the Clock's state and a four-agent sell herd, so we can check the look while testnet sits at Dawn.
  - It runs only in `next dev`, under a visible banner.
  - It's compiled out of the build: no preview code is in `out/`, which we checked.

**Where it leaves `docs/UX.md`.**
- Glow, gradients and motion are now in.
- Gold, not red, marks Midnight and anything the Clock stopped. The state word is always on screen, so colour is never the only signal.
- Reduced-motion settings stop the camera and slow the swarm.
- Without WebGL the tank is a still gradient, and the page still reads.

**What it costs.**
- three.js 0.187.0, pinned. It's the largest chunk of the static build, about 650 KB.
- The motion runs on the CPU: 2,600 shards (1,100 on small screens), and it pauses when the tank is scrolled away or the tab is hidden.
- The physics is plain arithmetic with its own tests (`nexus/test/school.test.ts`). They catch the bug that first blew the tank apart: a frame timestamp from before the loop started gave a negative step.

### 023 · Phase 7 measures judgement off-chain, the mechanism on-chain (5 Dec)

Closes audit M-3, as the audit recommended and the team agreed.
- **Why not 20 on-chain Mirage runs.** The Clock allows only 3 Tribunal restrictions per rolling 24 h, and each run takes about 25 minutes to return to Dawn. 20 per condition can't fit before the freeze.
- **Off-chain, at scale (`npm run campaign`).** 24 labelled fakes (`drills/src/campaign-headlines.ts`) and up to 24 live headlines from the three allowlisted feeds. Each one goes through:
  - the live judge code path: `claims.ts` with each judge's model, then `checks.ts`;
  - the live agent prompts.
  It never votes, trades or posts. The 2x2 table follows from the Clock's rules: no Tribunal means every trip falls to Eclipse after 180 s; always-halt means a 15-minute Midnight every time; Doomsday extends only on a 2-of-3 Mirage verdict.
- **Being honest about "we wrote the fake and the checker".** Our fakes are posted as drill-desk, which has no public feed, so the source check fails them by construction. The campaign therefore also reports the verdict with the source check set aside: what the ledger check alone catches.
- **On-chain, a few runs per mechanism:** a Mirage run (verdict → extended Midnight), the spike drill (keeper → Midnight), and the Bloxchain port riding the same Clock.

### 022 · The Bloxchain port: one Clock, the agent's own account refuses (5 Dec)

This is how D5 turned out in practice (PHASES 6.1, `ports/bloxchain/`):
- **The account.** The agent gets a runtime role, `DOOMSDAY_AGENT`, with one wallet on the official BasicAccount (`0x8799…5cd5`, Base Sepolia). It holds `SIGN_META_REQUEST_AND_APPROVE` on two things:
  - `exactInputSingle`, whitelisted only to Uniswap's SwapRouter02;
  - the `requestAndApproveExecution` handler.
  The broadcaster holds the matching `EXECUTE_*`. The owner alone signs the router approvals.
- **The watcher** reads the Hedera Clock keyless through the JSON-RPC relay. At Midnight it sends an owner-signed role batch that removes the agent's swap grant; only Dawn restores it. Dusk and Eclipse change nothing, so the restore waits for a full return.
- **The refusal is Bloxchain's own, but it's `SignerNotAuthorized`, not `NoPermission`.** D5 guessed the error name. In practice, `EngineBlox._verifyMetaTxCommon` checks the signer's grant on both the handler and the execution selector before anything else, and reverts `SignerNotAuthorized(agent)` when the swap grant is gone. It's the same guarantee, enforced by the same account: the agent's signature stops being enough.
- **The pool is ours.** dRISK/dUSD at 1:1 on Uniswap v3 (0.3%), with full-range liquidity from the owner. We could fund it and know its price, which a public testnet pool wouldn't give us.
- **What the whitelist doesn't do** (Bloxchain's own docs say this too): it doesn't bound the amount or the recipient inside `exactInputSingle`. The agent could swap the whole float in one call, or name another recipient. Bounding that would need calldata-aware enforcement, which isn't part of the guard today. This port proves the halt, not a spend limit.

### 021 · Node 22 (5 Dec)

**Why.** The first server deploy printed npm engine warnings: the Hedera Agent Kit (4.2.0) declares Node `^22.23.4 || ^24.22.1 || >=26.12.1`, and the AI SDK packages declare `>=22`. Everything happened to run on Node 20, but running outside a dependency's supported range isn't something to ship.

**What changed.** We moved to Node 22.23.5:
- `.nvmrc`;
- `engines` (>= 22.23.4);
- CI;
- the server's setup script, which now checks the version rather than the major number.

**Checked first.** On Node 22.23.5 a clean `npm ci` gives no engine warnings, all 77 unit and 30 live tests pass, and Nexus builds. This replaces the Node 20 assumption in DECISIONS 008.

### 020 · A keeper watches the price; Qwen runs on the server (5 Dec)

**The keeper (`keeper/`).**
- **The gap it closes.** DECISIONS 011 assumed something pokes the Clock regularly, but nothing did. The Petrov Switch only looks at the price when someone reads it, and a reading older than 15 minutes is replaced, not compared against. So a crash during a quiet spell, with no agent trading, would go unseen.
- **What it does.** The keeper reads the pool for free every 4 seconds. It pokes only when that changes something:
  - when the price has jumped past the threshold (to mark the jump);
  - 3 seconds later (to confirm it, striking Midnight);
  - once the reading is 12 minutes old (to keep it fresh).
- **What it costs and who signs.** A poke costs about 0.065 HBAR, so at most about 8 HBAR a day, and less when agents are trading. It signs with Herald's key, which already lives on the server. A poke can't move tokens or loosen anything.
- **Tested** by a pure, unit-tested rule and by the spike drill on testnet: a 45% jump with no agent trading was marked in 6.8 s and struck Midnight in 10.8 s, both by the keeper.

**Qwen on an always-on server.**
- **The constraint.** A small VM can't run the 7B model comfortably, and judge C and Epsilon need Qwen to keep three model families.
- **Groq's hosted Qwen (`qwen/qwen3.8-27b`)** returned valid strict JSON for only 5 of 12 headlines, then hit the free tier's rate limit. That isn't reliable enough for a judge.
- **`qwen2.5:3b` on Ollama** matched the 7B on every test headline (6/6 valid, 6/6 the right claim kind for the checks) at half the time: 5.0 s a call against 10.3 s on the M4.
- **The decision.** The server runs Ollama with `QWEN_MODEL=qwen2.5:3b`, and the laptop keeps 7B. `withQwen` applies it to both judge C and Epsilon.

### 019 · Nexus is static and reads only the mirror node (4 Dec)

The dashboard (`nexus/`) is a static Next.js export with no backend:
- **The browser reads everything from Hedera testnet's public mirror node.** The Clock's state, the herd figures and the votes come through `contracts/call`, and the agents' and judges' records come from their HCS topics.
- **There's no server to run, no key to hold, and nothing in between that could stage a number.** Anyone can check the page against HashScan.
- **The Incursion Meter is computed the way the Clock computes it:** the Bunkers that reported each way within the herd window, and their share of bound value.
- **Topics outlive deployments,** so the page shows only records since the current Clock was deployed.

### 018 · Agents watch their own price, and wait out the Clock (4 Dec)

The Collapse drill needed three changes to the agents (`variants/src/agent.ts`, `variants/src/plugin.ts`):
- **A 10% move in the agent's own pool is news in itself.** An agent used to act only on Herald items, so a price crash with no headline went unseen. Now a move of 10% since its last decision triggers one too. Its prompt says so, and the decision cites no items (Chronicle records the trigger: `news` or `price`). After its own trade settles, the agent re-reads the price, so its own price impact never triggers it.
- **A trade the Clock refuses for now is kept and tried again when the Clock relaxes.** The trigger reasons are Midnight, buys sealed in Eclipse, and a spent exit pace. The agent reads `relaxesAt` and retries the same decision then, at most three tries and within 15 minutes. A fresh decision replaces it. The owner's caps and the router's slippage refusals aren't retried.
- **The tool sizes within the Clock's current rules:** a quarter of the cap for buys at Dusk, and what's left of the exit pace (with 5% headroom) for sells in Eclipse. Outright refusals are left to the contract, on-chain: Midnight, buys in Eclipse, and an exit pace that's already spent.

The contracts still enforce all of it. This only makes the agents behave like traders who can read the venue's rules.

### 017 · Our own drill pool, priced by mainnet, in a drill dollar (4 Dec)

The v1 contracts traded on SaucerSwap's testnet USDC/HBAR pool, which prices HBAR about 48× too high. For v2 we made our own pool through SaucerSwap's own factory and position manager:
- **The pair is HBAR against DUSD, a drill dollar we issue, not testnet USDC.** A USDC/HBAR pool at the real price would be the cheapest place on testnet to swap USDC for HBAR. SaucerSwap's router would send other teams' trades through it this weekend, and they would drain it mid-drill. Nobody else holds DUSD, so the pool only moves when our agents and drills trade.
- **DUSD can't be changed by anyone, including us.** It's an HTS token with a fixed supply minted once, and no admin, supply, freeze, KYC, wipe, pause or fee key. The memo and the name say it's a testnet drill token with no value.
- **It opened at the real price,** read from SaucerSwap's mainnet HBAR/USDC pool. From then on, its price is whatever our agents' trades make it, which is the point: a herd moves a thin pool.
- **One full-range position (150 HBAR + 7.18 DUSD),** so there is liquidity at every price. A Collapse drill can push the price down 40% or more without the pool running dry, and our swap math is exact on it.
- **Slippage floors come from the pool's own math, not the spot price.** On a pool this size a 0.3 DUSD trade moves the price about 4%, so a 3% floor under spot would refuse every trade. SaucerSwap's QuoterV2 can't quote into DUSD (it simulates by receiving the output token and isn't associated with it), so we compute what the pool computes, and a live test holds that to the quoter's own numbers.
- **The ledger checks still read mainnet** (DECISIONS 016). This pool is our trading venue, not a price reference.
- The pool cost $10 to create (207.45 HBAR at testnet's rate), and each position $0.05.

### 016 · How the Tribunal judges (4 Dec)

This is how D4 (DECISIONS 012) and M5 turned out in code (`tribunal/`):
- **The headline comes from the herd's own records.** On an Incursion, the Tribunal reads the agents' Chronicle decisions from the 3 minutes before the trip and takes the item most agents on the herd's side cited, each agent counted once. No one tells the judges which headline to look at.
- **Each judge pays Herald for its own copy,** from its own account, like any other reader. Its schema drops the `drill` label: a judge has to catch a fake on evidence, not on our tag.
- **The model fills a template and nothing more:** claim kind (`network_halt`, `price_move`, `other`), subject, direction, size, and key terms. Key terms that aren't really in the headline are thrown away.
- **Three checks, all code.** Source: the outlet named on the item carries it in its own feed; an outlet with no feed fails. Corroboration: two other allowlisted outlets carry the same story. On-chain: a claimed halt against the age of Hedera **mainnet's** newest block, and a claimed price move against swaps on SaucerSwap's **mainnet** HBAR/USDC pool over the last 24 hours.
- **The ledger checks read mainnet, not our testnet.** Headlines are about the real network and the real market. Our testnet pool is only our trading venue, priced by whoever last traded it (1 HBAR ≈ $2.13 there), so checking a real price headline against it could "refute" true news. Both reads are public and read-only, through the mainnet mirror node. The first drill ran before this change and checked testnet's block age; every run since checks mainnet.
- **Corroboration never fails.** Real news can take minutes to reach a second outlet, so "not yet" is unknown, not false. A feed or mirror-node outage is unknown too: an outage must never turn into a Mirage.
- **The rule:** Mirage if any check fails; Real only if the source and corroboration pass and the ledger doesn't refute it; otherwise no vote, and the Clock's own default (Midnight, then Eclipse) stands. A judge whose model fails doesn't vote.
- **Reasoning first, then the vote.** Each ruling, with all three checks, goes to the Verdicts topic as one message of at most 1 KB, then the vote goes to the Clock. A judge that the Clock would refuse (already voted) stays silent.
- **Feeds and ledger are read once per Incursion** and shared by the three judges. The checks are deterministic, so reading them three times would only add load; the independence that matters is in the three model families.
- **A hearing that fails before any judge rules** (headline lookup, evidence) is retried every 15 s while the Incursion is still votable. Judges that already voted are skipped, so a retry can't double-vote.
- **ALERT is deferred.** The Clock supports it, but alerts share the 3-a-day restriction budget with Mirage extensions. Until phase 7 measures how often real headlines would trigger one, the budget stays for Mirage verdicts.

### 015 · How the agents use the Agent Kit (4 Dec)

This is how DECISIONS 005 turned out in practice:
- **The model decides; the kit executes.** Each Variant asks its model for a strict-schema decision: buy, sell or hold, size, item ids and reason. A buy or sell runs the kit's `BaseTool` lifecycle for our `bunker_swap` tool. We don't rely on free-form tool calling, because the 7B local model is less dependable at it than at filling a schema.
- **No router tool exists.** The tool can only call the agent's own Bunker. Sizes are clamped to the vault's per-trade cap, and slippage is set from the live pool price. A dedicated policy class wasn't needed: there's nothing else for one to block.
- **The kit's `HcsAuditTrailHook` writes every tool call to Chronicle,** signed by the agent. Our own decision record, holds included, goes alongside.
- **Herald now holds one key:** its own, to anchor item hashes on the Herald log. It still needs no key for payments.
- **The agents see each item's title, source and time, not its `drill` label.** They are the subjects of the drill. The label is public everywhere else.

### 014 · What changed between tests and the live network (4 Dec)

- **Association uses HIP-719 and is verified by state.** The vault calls `associate()` on each token and then checks `isAssociated()`, instead of reading `0x167`'s response code. Codes differ between network versions and emulators; the state doesn't. It's idempotent, and it was proven live on all five Bunkers.
- **An old price anchor is re-anchored, not escalated.** `slot0` is always the live price; only our last reading can be old. The first version raised Dusk after 15 idle minutes, which throttles the first trade after any quiet spell and protects nothing. Now an old anchor is replaced without a Petrov comparison.
- **Fork tests are plain JSON-RPC.** We tried Hedera's `hedera-forking` emulator (commit `3c494cd`) to run the full swap path in a fork. Two things stopped it:
  - today's testnet token facades forward to `0x167` in a format that release doesn't parse;
  - its `isAssociated()` rejects any account that doesn't exist on the real network, which includes every contract deployed in a fork.

  Rather than plant our code at real accounts' addresses, the fork tests cover the Clock against the real pool, and `npm run live-check` proves the swap path on the live network.

### 013 · Real integrations only (4 Dec)

Every integration in the product and the demo is real: Hedera testnet, SaucerSwap's real router and pools, real x402 settlements through Blocky402, real HCS topics, real model calls, and the official Bloxchain contracts on Base Sepolia. Mocks exist only inside Foundry unit tests, where the HTS system contract and SaucerSwap can't run locally, and they live in `contracts/test/utils/`. On top of the unit tests, the vault is tested against the real SaucerSwap router and pool on a Hedera testnet fork (Hedera's `hedera-forking` library emulates HTS), and then deployed live.

### 012 · Fixes taken from the v2 review (4 Dec)

From an external review of the concept (`1_Doomsday_Report_v2.pdf`, not committed). Its D1, the halt undoing itself, was already fixed in 011. We took:
- **D6, griefing the Petrov Switch.** A price jump must still be there on a later read before it counts. A one-read spike on our thin pool is ignored. Tested.
- **D7, scale.** A test binds 30 Bunkers; the worst report costs about 313k gas, about 2% of Hedera's 15M cap. We say "tested up to 30 agents" and frame Doomsday for fleet operators (funds, treasuries, agent platforms).
- **D2, precise claims.** "Before the herd trips the Clock, N trades fill (that's the threshold). After Midnight, zero risk-increasing trades fill." N is measured, never "zero fills".
- **D3, what the AI adds, measured.** Three policies over at least 20 runs each: fixed 180 s pause, always 15 min, and Doomsday. Metrics: fills after the first halt (fake news), time to a legitimate exit (real news), and false halts per 20 runs. Plus the HBAR April 2024 replay.
- **D4, correlated model errors.** Models only extract checkable claims. A judge votes Real only if every deterministic check passes (the named source, at least 2 independent feeds, on-chain state), and Mirage only if a check fails. Model agreement alone produces no vote, so the Clock keeps its safe default.
- **D5, ParticleCS enforced by the account, not our vault.** The official BasicAccount can't read outside contract state (kickoff kit §10.4). So the account must itself refuse once the Clock strikes Midnight: the agent's grant is suspended through an owner-signed role batch, and the next attempt is rejected by Bloxchain (`NoPermission`). That's on top of the whitelist that already rejects direct router calls. To verify in phase 6; if it can't be done honestly, we drop ParticleCS rather than enter a forwarding-only version.
- **D9, pre-kickoff designs.** Disclosed in the README; we're asking ETHGlobal (Discord or the feedback session) whether planning documents count as designs.

### 011 · Clock and Bunker details settled while building (4 Dec)

Things the TRD left open, decided when writing `DoomsdayClock` and `BunkerVault`:
- **The trade that completes a herd is held, not reverted.** A revert would also undo that trade's report, so the herd could never trip. The vault emits `Held` and returns 0, and the Incursion stays on-chain. Trades refused before the Clock is consulted still revert with `Sealed(state, relaxesAt, reason)`.
- **No back-to-back Midnights.** A new Midnight run can't start within one relax step of the last one ending; the Clock goes to Eclipse instead (risk sealed, exits paced). Each run is capped at 15 minutes from its first trip.
- **One Tribunal budget.** Mirage extensions and alerts share the limit of 3 restrictions per rolling 24 hours, and each alert subject counts once. That keeps "the AI can only say wait" true over time, not just per vote.
- **Judges are fixed at deploy.** The operator can bind and unbind Bunkers but can't swap judges or change any limit.
- **Stale price means caution.** If the last price observation is older than 15 minutes, the Clock skips the Petrov check and holds Dusk for one step. A keeper (Herald or Tribunal) calls `poke()` every few minutes to keep the observation fresh.
- **Exits are booked in every state,** so a window that opened before Eclipse still counts toward the pace.
- **Bunkers report their own holdings value** (at the pool's spot price via the Clock), which keeps `report()` to one pool read and an O(N) loop with N ≤ 10.
- **Reentrancy:** `swap` and `exitHatch` use OpenZeppelin's transient-storage guard (Hedera runs Cancun opcodes).

### 010 · Spike contracts are frozen as deployed (4 Dec)

`contracts/src/spike/` holds the exact source of the contracts we deployed in phase 1, so anyone can match it against the bytecode on HashScan and BaseScan. We don't reformat or "fix" them; `foundry.toml` keeps them out of `forge fmt` and lint. Doomsday's real contracts live elsewhere and follow the full standard.

### 009 · Base Sepolia for the Bloxchain port (4 Dec)

The official BasicAccount mint used 16,156,001 of Base Sepolia's 16,777,216 per-transaction gas cap. It fits, and 2-second blocks suit a live demo. Sepolia stays the fallback (same addresses; it's a config change) if a later mint fails twice.

### 008 · Toolchain pins (4 Dec)

- `@hiero-ledger/sdk` is pinned to 2.90.1, the version `@x402/hedera` 2.33.0 depends on, so there is one SDK copy and one `PrivateKey` class.
- `.npmrc` sets `legacy-peer-deps=true` because npm 10.8 crashes resolving `@x402/paywall`'s peer set. Peers we need are listed explicitly instead.
- Tests use Node's built-in runner (`node:test` via `tsx`), because Vitest 5 needs Node 22 and we run Node 20.
- `ws` is overridden to 8.23.1, which clears all seven `npm audit` advisories (four high) that came in through viem and ethers.
- Exact versions only (`save-exact`).

### 007 · Hosted Blocky402 as the x402 facilitator (4 Dec)

Blocky402's hosted testnet settles Hedera x402 payments with no API key, and its fee payer (`0.0.7162784`) pays the network fee. Agents pay exactly the price, and Herald holds no private key at all (it only names its account as `payTo`). We don't self-host. If Blocky402 is down, x402.org's facilitator (fee payer `0.0.9185802`) is the fallback; it's one environment variable.

### 006 · Scaffold HBAR: borrow the UI parts, keep our own layout (4 Dec)

Scaffold HBAR generates a `packages/foundry` + `packages/nextjs` monorepo, needs Node 22.23.4 or newer, and uses Yarn. Our docs already set the layout (`contracts/`, `herald/`, `variants/`, `tribunal/`, `nexus/`), and the services run on Node 20. Moving to the generated layout at H4 costs time and adds a lot of template code that we'd have to mark as not ours under the From Scratch rules. So we keep our layout and use only the Scaffold UI React packages (`@scaffold-hbar-ui/components`, `/hooks`) in Nexus, for addresses, balances and HBAR formatting. If Nexus slips, we revisit this.

### 005 · Variants run on the Hedera Agent Kit (4 Dec)

The five trader agents use `@hashgraph/hedera-agent-kit` v4 through its Vercel AI SDK toolkit, which works with Gemini, Groq and Ollama. Three parts of the kit fit Doomsday directly:
- **A Doomsday plugin.** One tool, `bunker_swap`, calls the agent's BunkerVault. This is the only trade tool the agent gets.
- **A policy.** It refuses any tool call that would reach a DEX router directly. This is the off-chain twin of the on-chain rule.
- **The kit's HCS audit-trail hook.** It writes every agent action to the Chronicle topic.

This makes Doomsday something any Agent Kit agent can drop in, which the PRD names as a target user. The contracts still enforce everything on their own; the kit layer is convenience and evidence, not the trust boundary.

### 004 · Free and open models only (4 Dec)

We don't have paid API keys. The Tribunal and the Variants run on the Gemini free tier, Groq's free tier (open-weight Llama or Qwen) and a local open model through Ollama. Three families keep the judges independent, which matters more than model size here. The cost is weaker claim extraction from the small local model; that's acceptable because the actual checks are code.

### 003 · Sponsors: Hedera, then Bloxchain, then Tachi (3 Dec)

Hedera's Smartest DeFi Agent track is the main target, because every extra point it lists is part of the product. Bloxchain's brief describes our Bunker almost exactly, so it's second. Tachi's guarded-DeFi idea fits too, but it needs a slim contract on a non-standard chain, so it's third and cut first. We dropped ENS (our use was narrow) and Uniswap (not on Hedera).

### 002 · The AI can only tighten (2 Dec)

The Incursion Meter and the Petrov Switch work without any model. Tribunal votes can extend a halt or raise the state, never relax it. This keeps the model outside the trust boundary, and it's tested as an invariant.

### 001 · Pace real exits instead of blocking them (2 Dec)

When news is real, everyone gets the same small exit allowance every five minutes instead of a freeze. A long freeze during a real crash traps people. The SEC removed money-market fund gates in 2023 for the same reason.
