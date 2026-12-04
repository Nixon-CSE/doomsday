/**
 * Live: the drill pool and the deployment on it, as the ledger has them. Read-only.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT, amountOut } from "@doomsday/shared";
import { type Abi, type Address, createPublicClient, encodePacked, getAddress, http, parseAbi } from "viem";
import { hederaTestnet } from "viem/chains";
import pool from "../../../contracts/deployments/drill-pool.json" with { type: "json" };
import deployment from "../../../contracts/deployments/hedera-testnet.json" with { type: "json" };

const MIRROR = "https://testnet.mirrornode.hedera.com/api/v1";
const FACTORY = "0x00000000000000000000000000000000001243ee"; // SaucerSwap V2 factory, 0.0.1197038
const QUOTER = "0x00000000000000000000000000000000001535b2"; // SaucerSwap V2 QuoterV2, 0.0.1390002
const client = createPublicClient({ chain: hederaTestnet, transport: http("https://testnet.hashio.io/api") });
const clockAbi = (JSON.parse(readFileSync(resolve(REPO_ROOT, "contracts/out/DoomsdayClock.sol/DoomsdayClock.json"), "utf8")) as { abi: Abi }).abi;
const poolAbi = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
  "function token0() view returns (address)",
  "function token1() view returns (address)",
  "function fee() view returns (uint24)",
]);
const clock = <T>(functionName: string, args: unknown[] = []) =>
  client.readContract({ address: deployment.clock as Address, abi: clockAbi, functionName, args }) as Promise<T>;

describe("the drill pool, live", { timeout: 60_000 }, () => {
  it("is SaucerSwap's own pool for WHBAR/DUSD at 0.15%", async () => {
    const found = await client.readContract({
      address: FACTORY,
      abi: parseAbi(["function getPool(address,address,uint24) view returns (address)"]),
      functionName: "getPool",
      args: [pool.dusd.address as Address, pool.pool.token0 as Address, 1500],
    });
    assert.equal(getAddress(found), getAddress(pool.pool.address));
    const p = pool.pool.address as Address;
    const [t0, t1, fee] = await Promise.all([
      client.readContract({ address: p, abi: poolAbi, functionName: "token0" }),
      client.readContract({ address: p, abi: poolAbi, functionName: "token1" }),
      client.readContract({ address: p, abi: poolAbi, functionName: "fee" }),
    ]);
    assert.deepEqual([getAddress(t0), getAddress(t1), fee], [getAddress(pool.pool.token0), getAddress(pool.pool.token1), 1500]);
  });

  it("DUSD is fixed supply with no keys: nobody can mint, freeze, wipe, pause or charge fees", async () => {
    const token = (await (await fetch(`${MIRROR}/tokens/${pool.dusd.tokenId}`)).json()) as Record<string, unknown>;
    assert.equal(token.symbol, "DUSD");
    assert.equal(token.decimals, "6");
    assert.equal(token.supply_type, "FINITE");
    assert.equal(token.total_supply, pool.dusd.supply);
    assert.equal(token.max_supply, pool.dusd.supply);
    for (const key of ["admin_key", "supply_key", "freeze_key", "kyc_key", "wipe_key", "pause_key", "fee_schedule_key"]) {
      assert.equal(token[key], null, key);
    }
    assert.match(String(token.memo), /testnet drills only, no value/);
  });

  it("our swap math equals SaucerSwap's QuoterV2 on the pool as it is now", async () => {
    const p = pool.pool.address as Address;
    const [[sqrtPriceX96], liquidity] = await Promise.all([
      client.readContract({ address: p, abi: poolAbi, functionName: "slot0" }),
      client.readContract({ address: p, abi: poolAbi, functionName: "liquidity" }),
    ]);
    // The quoter can only quote into a token it's associated with (WHBAR), so DUSD -> WHBAR.
    const { result } = await client.simulateContract({
      address: QUOTER,
      abi: parseAbi(["function quoteExactInput(bytes path, uint256 amountIn) returns (uint256, uint160[], uint32[], uint256)"]),
      functionName: "quoteExactInput",
      args: [encodePacked(["address", "uint24", "address"], [pool.dusd.address as Address, 1500, pool.pool.token0 as Address]), 300_000n],
    });
    const dusdIsToken0 = BigInt(pool.dusd.address) < BigInt(pool.pool.token0);
    assert.equal(amountOut({ sqrtPriceX96, liquidity, fee: 1500 }, dusdIsToken0, 300_000n), result[0]);
  });

  it("the Clock prices on this pool, holds DUSD as its stable, and counts all five synced Bunkers", async () => {
    assert.equal(getAddress(await clock<Address>("pool")), getAddress(pool.pool.address));
    assert.equal(getAddress(await clock<Address>("stableToken")), getAddress(pool.dusd.address));
    const bunkers = await clock<Address[]>("bunkerList");
    assert.equal(bunkers.length, 5);
    const values = await Promise.all(bunkers.map((b) => clock<[boolean, number, bigint, bigint, bigint]>("bunkers", [b])));
    assert.ok(values.every(([bound, , , , value]) => bound && value > 0n), "every Bunker bound and synced");
  });
});
