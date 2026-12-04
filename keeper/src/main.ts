/**
 * The keeper: watches the drill pool's price for free and calls the Clock's permissionless
 * `poke()` only when that changes something (src/rule.ts). So a crash is caught within seconds
 * even when no agent is trading, and the Clock's last price reading never goes stale.
 *
 * It signs with Herald's key, which already lives wherever the services run. A poke can't move
 * tokens or loosen anything: it only makes the Clock look at the price.
 *
 *   npm run keeper
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_ROOT, createLogger, hashscanTx, loadEnv, privateKeyHex } from "@doomsday/shared";
import { type Abi, type Address, createPublicClient, createWalletClient, encodeFunctionData, http, parseAbi, parseEventLogs } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";
import { type ClockReading, keeperAction } from "./rule.ts";

const POKE_GAS = 150_000n; // a poke uses about 35k; the rest covers a Petrov Switch striking Midnight

const env = loadEnv(
  z.object({
    HERALD_PRIVATE_KEY_HEX: privateKeyHex,
    HEDERA_JSON_RPC: z.url().default("https://testnet.hashio.io/api"),
    KEEPER_POLL_MS: z.coerce.number().int().min(1_000).default(4_000),
    KEEPER_REFRESH_S: z.coerce.number().int().min(60).default(720),
  }),
);
const log = createLogger("keeper");
const contracts = resolve(REPO_ROOT, "contracts");
const deployment = JSON.parse(readFileSync(resolve(contracts, "deployments/hedera-testnet.json"), "utf8")) as { clock: Address; pool: Address };
const clockAbi = (JSON.parse(readFileSync(resolve(contracts, "out/DoomsdayClock.sol/DoomsdayClock.json"), "utf8")) as { abi: Abi }).abi;
const poolAbi = parseAbi(["function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)"]);

const transport = http(env.HEDERA_JSON_RPC);
const client = createPublicClient({ chain: hederaTestnet, transport });
const keeper = privateKeyToAccount(`0x${env.HERALD_PRIVATE_KEY_HEX}`);
const wallet = createWalletClient({ account: keeper, chain: hederaTestnet, transport });
const clock = <T>(functionName: string) => client.readContract({ address: deployment.clock, abi: clockAbi, functionName }) as Promise<T>;

async function read(fixed: { petrovTicks: number; maxPriceAge: number }): Promise<ClockReading> {
  const [[, tick], lastTick, lastTickAt, jumpSeenAt] = await Promise.all([
    client.readContract({ address: deployment.pool, abi: poolAbi, functionName: "slot0" }),
    clock<number>("lastTick"),
    clock<bigint>("lastTickAt"),
    clock<bigint>("jumpSeenAt"),
  ]);
  return { tick, lastTick: Number(lastTick), lastTickAt: Number(lastTickAt), jumpSeenAt: Number(jumpSeenAt), ...fixed };
}

async function poke(reason: string, reading: ClockReading): Promise<void> {
  const hash = await wallet.sendTransaction({
    to: deployment.clock,
    data: encodeFunctionData({ abi: clockAbi, functionName: "poke" }),
    gas: POKE_GAS,
    account: keeper,
    chain: hederaTestnet,
  });
  const receipt = await client.waitForTransactionReceipt({ hash });
  const events = parseEventLogs({ abi: clockAbi, logs: receipt.logs }).map((e) => e.eventName);
  log.info("poked", { reason, tick: reading.tick, lastTick: reading.lastTick, status: receipt.status, events, tx: hashscanTx(hash) });
}

async function main(): Promise<void> {
  const fixed = { petrovTicks: Number(await clock<number>("petrovTicks")), maxPriceAge: Number(await clock<number>("maxPriceAge")) };
  if (env.KEEPER_REFRESH_S >= fixed.maxPriceAge) throw new Error(`KEEPER_REFRESH_S must be under the Clock's maxPriceAge (${fixed.maxPriceAge} s)`);
  log.info("keeper ready", { clock: deployment.clock, pool: deployment.pool, keeper: keeper.address, ...fixed, refreshAfterS: env.KEEPER_REFRESH_S });

  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const reading = await read(fixed);
      const action = keeperAction(reading, { nowS: Date.now() / 1000, refreshAfterS: env.KEEPER_REFRESH_S, confirmAfterS: 3 });
      if (action) await poke(action, reading);
    } catch (err) {
      // One failed read or poke isn't fatal: the next tick looks again.
      log.warn("keeper tick failed", { error: err instanceof Error ? err.message : String(err) });
    } finally {
      busy = false;
    }
  };
  void tick();
  setInterval(() => void tick(), env.KEEPER_POLL_MS);
}

main().catch((err: unknown) => {
  log.error("keeper failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
