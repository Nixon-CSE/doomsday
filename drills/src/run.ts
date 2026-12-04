/** What every drill needs: the live deployment, the Clock's state, its events as they land, and a saved record. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { type Logger, Mirror, REPO_ROOT, createLogger, hashscanTx } from "@doomsday/shared";
import { type Abi, type Address, type PublicClient, createPublicClient, http } from "viem";
import { hederaTestnet } from "viem/chains";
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
  agentOf: ReadonlyMap<string, string>;
  publicClient: PublicClient;
  mirror: Mirror;
  log: Logger;
}

const contracts = resolve(REPO_ROOT, "contracts");

export function drill(service: string, rpc: string, mirrorUrl: string): Drill {
  const deployment = JSON.parse(readFileSync(resolve(contracts, "deployments/hedera-testnet.json"), "utf8")) as Deployment;
  const clockAbi = (JSON.parse(readFileSync(resolve(contracts, "out/DoomsdayClock.sol/DoomsdayClock.json"), "utf8")) as { abi: Abi }).abi;
  return {
    deployment,
    clockAbi,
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
