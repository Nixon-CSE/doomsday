/** What every drill needs: the live deployment, the Clock's state, its events as they land, and a saved record. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { type Logger, Mirror, REPO_ROOT, createLogger, hashscanTx } from "@doomsday/shared";
import { type Abi, type Address, type PublicClient, createPublicClient, http } from "viem";
import topics from "../../contracts/deployments/hcs-topics.json" with { type: "json" };
import { hederaTestnet } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { publishMessage } from "../../herald/src/publish.ts";
import { type ClockEvent, STATES, decodeClockEvent } from "./clock-events.ts";

export interface Deployment {
  clock: Address;
  pool: Address;
  poolFee: number;
  stable: Address;
  risk: Address;
  router: Address;
  bunkers: Record<string, Address>;
}

export interface Drill {
  deployment: Deployment;
  clockAbi: Abi;
  vaultAbi: Abi;
  agentOf: ReadonlyMap<string, string>;
  publicClient: PublicClient;
  mirror: Mirror;
  log: Logger;
}

const contracts = resolve(REPO_ROOT, "contracts");

export function drill(service: string, rpc: string, mirrorUrl: string): Drill {
  const deployment = JSON.parse(readFileSync(resolve(contracts, "deployments/hedera-testnet.json"), "utf8")) as Deployment;
  const abi = (name: string) => (JSON.parse(readFileSync(resolve(contracts, `out/${name}.sol/${name}.json`), "utf8")) as { abi: Abi }).abi;
  return {
    deployment,
    clockAbi: abi("DoomsdayClock"),
    vaultAbi: abi("BunkerVault"),
    agentOf: new Map(Object.entries(deployment.bunkers).map(([key, addr]) => [addr.toLowerCase(), key.replace("VARIANT_", "").toLowerCase()])),
    publicClient: createPublicClient({ chain: hederaTestnet, transport: http(rpc) }),
    mirror: new Mirror(mirrorUrl),
    log: createLogger(service),
  };
}

export async function clockState(d: Drill): Promise<(typeof STATES)[number]> {
  return STATES[Number(await d.publicClient.readContract({ address: d.deployment.clock, abi: d.clockAbi, functionName: "state" }))]!;
}

/** A drill only measures something from a calm Clock. */
export async function requireDawn(d: Drill): Promise<void> {
  const state = await clockState(d);
  if (state !== "Dawn") throw new Error(`the Clock is at ${state}; wait for Dawn`);
}

/**
 * Logs the Clock's events as the mirror node sees them, from `fromS`, until `stop` says so or
 * `maxS` seconds have passed since `fromS`.
 */
export async function followClock(
  d: Drill,
  fromS: number,
  maxS: number,
  stop: (latest: ClockEvent | undefined) => boolean | Promise<boolean>,
): Promise<ClockEvent[]> {
  const events: ClockEvent[] = [];
  let after = fromS.toFixed(9);
  let latest: ClockEvent | undefined;
  while (Date.now() / 1000 - fromS < maxS) {
    await new Promise((r) => setTimeout(r, 3_000));
    let logs;
    try {
      logs = await d.mirror.logs(d.deployment.clock, after, (Date.now() / 1000).toFixed(9));
    } catch (err) {
      // One slow mirror read isn't the end of a drill: the logs are still there on the next pass.
      d.log.warn("mirror read failed; retrying", { error: err instanceof Error ? err.message : String(err) });
      continue;
    }
    for (const l of logs) {
      after = l.timestamp;
      const e = decodeClockEvent(d.clockAbi, d.agentOf, l);
      if (!e) continue;
      events.push(e);
      latest = e;
      d.log.info(e.name, { t: `+${(e.atS - fromS).toFixed(1)}s`, ...e.args, tx: hashscanTx(e.tx) });
    }
    if (await Promise.resolve(stop(latest)).catch(() => false)) break;
  }
  return events;
}

/** Saves a run to drills/runs/<kind>-<started>.json and returns the path. */
export function saveRun(kind: string, startedS: number, record: object): string {
  const dir = resolve(REPO_ROOT, "drills/runs");
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, `${kind}-${new Date(startedS * 1000).toISOString().replace(/[:.]/g, "-")}.json`);
  writeFileSync(file, `${JSON.stringify({ drill: kind, startedAt: startedS, ...record }, null, 2)}\n`);
  return file;
}

/** Follows the Clock until it's back at Dawn (at least two minutes in), then reads the run off the chain. */
export async function followToDawn(d: Drill, startedS: number, maxS: number): Promise<{ clockEvents: ClockEvent[]; run: Awaited<ReturnType<typeof collectRun>> }> {
  const clockEvents = await followClock(d, startedS, maxS, async () => Date.now() / 1000 - startedS > 120 && (await clockState(d)) === "Dawn");
  return { clockEvents, run: await collectRun(d, startedS, Date.now() / 1000) };
}

/**
 * What the agents did between two moments, from the chain alone: every Bunker's swaps and held
 * trades (with the Clock state each landed in), and the agents' Chronicle records.
 */
export async function collectRun(d: Drill, fromS: number, toS: number) {
  const vaultEvents: (ClockEvent & { agent: string })[] = [];
  for (const [bunker, agent] of d.agentOf) {
    for (const l of await d.mirror.logs(bunker, fromS.toFixed(9), toS.toFixed(9))) {
      const e = decodeClockEvent(d.vaultAbi, d.agentOf, l);
      if (e && (e.name === "Swapped" || e.name === "Held")) vaultEvents.push({ ...e, agent });
    }
  }
  const chronicle = (await d.mirror.messages(topics.chronicle, fromS.toFixed(9), toS.toFixed(9)))
    .map((m) => {
      try {
        return { at: m.timestamp, ...(JSON.parse(m.text) as { type?: string } & Record<string, unknown>) };
      } catch {
        return undefined; // the Agent Kit's own audit lines
      }
    })
    .filter((r): r is { at: string; type: string } & Record<string, unknown> => r !== undefined && (r.type === "decision" || r.type === "trade"));

  const trades = chronicle.filter((r) => r.type === "trade");
  const swapped = (state: string, direction: string) =>
    vaultEvents.filter((e) => e.name === "Swapped" && e.args.state === state && e.args.direction === direction).length;
  const summary = {
    decisions: chronicle.length - trades.length,
    settled: trades.filter((t) => t.outcome === "settled").length,
    refused: trades.filter((t) => t.outcome === "refused").length,
    held: trades.filter((t) => t.outcome === "held").length,
    settledSells: Object.fromEntries(STATES.map((s) => [s, swapped(s, "reduce")])),
    settledBuys: Object.fromEntries(STATES.map((s) => [s, swapped(s, "increase")])),
  };
  return { vaultEvents, chronicle, summary };
}

/**
 * Posts one signed item to Herald as the drill publisher (Mirage). Herald labels everything it
 * signs `drill: true`; the agents read the title, source and time, not the label.
 */
export async function postItem(i: { heraldUrl: string; keyHex: string; title: string; source: string; path: string }): Promise<number> {
  const issuedAt = Math.floor(Date.now() / 1000);
  const body = { title: i.title, url: `https://drill.doomsday.invalid/${i.path}/${issuedAt}`, source: i.source, issuedAt };
  const signature = await privateKeyToAccount(`0x${i.keyHex}`).signMessage({ message: publishMessage(body) });
  const res = await fetch(`${i.heraldUrl}/publish`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, signature }),
  });
  const posted = (await res.json()) as { seq?: number; error?: string };
  if (!res.ok || !posted.seq) throw new Error(`Herald refused the post: ${posted.error ?? res.status}`);
  return posted.seq;
}
