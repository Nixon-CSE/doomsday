/**
 * The deployed contracts on Hedera testnet, end to end, against the drill pool's real liquidity.
 * Nothing is simulated.
 *
 *   npm run live-check            # fund (if needed), then the herd drill
 *   npm run live-check -- fund    # associate, fund and sync the Bunkers only
 *   npm run live-check -- pace    # the herd trips Midnight; then, in Eclipse, a sell inside the
 *                                 # exit pace settles, the same sell again is refused, and a buy is
 *                                 # refused (scripted trades, so it doesn't depend on what models decide)
 *
 * Writes every transaction to contracts/deployments/live-check-<timestamp>.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { REPO_ROOT, amountOut, createLogger, hashscanTx, loadEnv, operatorEnv, privateKeyHex, spotValue, tradeLimit } from "@doomsday/shared";
import {
  type Abi,
  type Address,
  type Hex,
  createPublicClient,
  createWalletClient,
  decodeErrorResult,
  encodeFunctionData,
  http,
  parseAbi,
  parseEventLogs,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { z } from "zod";

const log = createLogger("live-check");
const CONTRACTS = resolve(REPO_ROOT, "contracts");
const deployment = JSON.parse(readFileSync(resolve(CONTRACTS, "deployments/hedera-testnet.json"), "utf8")) as {
  clock: Address;
  stable: Address;
  risk: Address;
  pool: Address;
  poolFee: number;
  bunkers: Record<string, Address>;
};
const abi = (name: string): Abi =>
  JSON.parse(readFileSync(resolve(CONTRACTS, `out/${name}.sol/${name}.json`), "utf8")).abi as Abi;
const CLOCK_ABI = abi("DoomsdayClock");
const VAULT_ABI = abi("BunkerVault");
const ERC20_ABI = parseAbi(["function balanceOf(address) view returns (uint256)", "function transfer(address,uint256) returns (bool)"]);
// SaucerSwap's WHBAR helper (0.0.5286055) wraps HBAR into WHBAR for the caller, no swap involved.
// (Its two-argument deposit also credits the caller, whatever `dst` says: checked on the ledger.)
const WHBAR_HELPER = "0x000000000000000000000000000000000050a8a7" as const;
const HELPER_ABI = parseAbi(["function deposit() payable"]);
const POOL_ABI = parseAbi([
  "function slot0() view returns (uint160 sqrtPriceX96, int24 tick, uint16, uint16, uint16, uint8, bool)",
  "function liquidity() view returns (uint128)",
]);

const AGENTS = ["VARIANT_ALPHA", "VARIANT_BETA", "VARIANT_GAMMA", "VARIANT_DELTA", "VARIANT_EPSILON"] as const;
// Each Bunker's book: 2 DUSD and 15 HBAR (about 0.7 DUSD at the opening price).
const BOOK_DUSD = 2_000_000n;
const BOOK_WHBAR = 15n * 100_000_000n;
const BUY = 300_000n; // 0.3 DUSD
const SLIPPAGE_BPS = 300n;
const SWAP_GAS = 2_000_000n;
const REFUSAL_GAS = 400_000n; // fixed: estimation reverts on a refusal, and we want it mined
const WEIBARS_PER_TINYBAR = 10_000_000_000n;

const env = loadEnv(
  operatorEnv.extend(Object.fromEntries(AGENTS.map((a) => [`${a}_PRIVATE_KEY_HEX`, privateKeyHex])) as Record<string, typeof privateKeyHex>),
) as z.infer<typeof operatorEnv> & Record<string, string>;
const transport = http(process.env.HEDERA_JSON_RPC ?? "https://testnet.hashio.io/api");
const client = createPublicClient({ chain: hederaTestnet, transport });
const operator = privateKeyToAccount(`0x${env.HEDERA_PRIVATE_KEY_HEX}`);
const operatorWallet = createWalletClient({ account: operator, chain: hederaTestnet, transport });

type Step = { step: string; tx: Hex; status: string; hashscan: string; detail?: Record<string, unknown> };
const steps: Step[] = [];

async function send(
  label: string,
  wallet: ReturnType<typeof createWalletClient>,
  req: { to: Address; data: Hex; value?: bigint; gas: bigint },
): Promise<Step> {
  const hash = await wallet.sendTransaction({ ...req, account: wallet.account!, chain: hederaTestnet });
  const receipt = await client.waitForTransactionReceipt({ hash });
  const events = parseEventLogs({ abi: [...VAULT_ABI, ...CLOCK_ABI], logs: receipt.logs });
  const step: Step = { step: label, tx: hash, status: receipt.status, hashscan: hashscanTx(hash) };
  if (events.length > 0) step.detail = Object.fromEntries(events.map((e) => [e.eventName, e.args]));
  steps.push(step);
  log.info(label, { status: receipt.status, tx: step.hashscan });
  return step;
}

const balanceOf = (token: Address, who: Address) => client.readContract({ address: token, abi: ERC20_ABI, functionName: "balanceOf", args: [who] });

async function associated(bunker: Address): Promise<boolean> {
  const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/accounts/${bunker}/tokens?limit=100`);
  if (!res.ok) return false;
  const { tokens } = (await res.json()) as { tokens: { token_id: string }[] };
  const want = [deployment.stable, deployment.risk].map((a) => `0.0.${BigInt(a)}`);
  return want.every((id) => tokens.some((t) => t.token_id === id));
}

/** Associates both tokens, tops each Bunker up to its book, then syncs it so the herd share counts it. */
async function fund(): Promise<void> {
  for (const agent of AGENTS) {
    const bunker = deployment.bunkers[agent]!;
    if (!(await associated(bunker))) {
      await send(`associate ${agent} bunker`, operatorWallet, {
        to: bunker,
        data: encodeFunctionData({ abi: VAULT_ABI, functionName: "associate" }),
        gas: 2_500_000n,
      });
    }
    const [dusd, whbar] = await Promise.all([balanceOf(deployment.stable, bunker), balanceOf(deployment.risk, bunker)]);
    if (dusd < BOOK_DUSD) {
      await send(`fund ${agent} bunker with DUSD`, operatorWallet, {
        to: deployment.stable,
        data: encodeFunctionData({ abi: ERC20_ABI, functionName: "transfer", args: [bunker, BOOK_DUSD - dusd] }),
        gas: 1_000_000n,
      });
    }
    if (whbar < BOOK_WHBAR) {
      const gap = BOOK_WHBAR - whbar;
      const wrapped = await balanceOf(deployment.risk, operator.address);
      if (wrapped < gap) {
        await send(`wrap ${Number(gap - wrapped) / 1e8} HBAR for the operator`, operatorWallet, {
          to: WHBAR_HELPER,
          data: encodeFunctionData({ abi: HELPER_ABI, functionName: "deposit" }),
          value: (gap - wrapped) * WEIBARS_PER_TINYBAR,
          gas: 1_000_000n,
        });
      }
      await send(`fund ${agent} bunker with ${Number(gap) / 1e8} WHBAR`, operatorWallet, {
        to: deployment.risk,
        data: encodeFunctionData({ abi: ERC20_ABI, functionName: "transfer", args: [bunker, gap] }),
        gas: 1_000_000n,
      });
    }
    await send(`sync ${agent} bunker`, operatorWallet, {
      to: bunker,
      data: encodeFunctionData({ abi: VAULT_ABI, functionName: "sync" }),
      gas: 400_000n,
    });

    // Trust the ledger, not the calls: the book must actually be there.
    const [d, w] = await Promise.all([balanceOf(deployment.stable, bunker), balanceOf(deployment.risk, bunker)]);
    if (d < BOOK_DUSD || w < BOOK_WHBAR) throw new Error(`${agent} bunker holds ${d} DUSD and ${w} WHBAR after funding`);
  }
  const total = (await client.readContract({ address: deployment.clock, abi: CLOCK_ABI, functionName: "totalValue" })) as bigint;
  log.info("bunkers funded and synced", { clockTotalValueDusd: Number(total) / 1e6 });
}

const stableIsToken0 = BigInt(deployment.stable) < BigInt(deployment.risk);

async function poolState() {
  const [[sqrtPriceX96], liquidity] = await Promise.all([
    client.readContract({ address: deployment.pool, abi: POOL_ABI, functionName: "slot0" }),
    client.readContract({ address: deployment.pool, abi: POOL_ABI, functionName: "liquidity" }),
  ]);
  return { sqrtPriceX96, liquidity, fee: deployment.poolFee };
}

const agentWallet = (agent: (typeof AGENTS)[number]) =>
  createWalletClient({ account: privateKeyToAccount(`0x${env[`${agent}_PRIVATE_KEY_HEX`]}`), chain: hederaTestnet, transport });

/** A swap through the agent's own Bunker. The slippage floor is 3% under what the pool itself pays. */
async function swapAs(agent: (typeof AGENTS)[number], side: "buy" | "sell", usd: bigint, gas: bigint, label: string): Promise<Step> {
  const pool = await poolState();
  // Stable in goes token0 -> token1 when the stable sorts first; HBAR in, the other way round.
  const amountIn = side === "buy" ? usd : spotValue(pool, stableIsToken0, usd);
  const zeroForOne = (side === "buy") === stableIsToken0;
  const minOut = (amountOut(pool, zeroForOne, amountIn) * (10_000n - SLIPPAGE_BPS)) / 10_000n;
  const step = await send(label, agentWallet(agent), {
    to: deployment.bunkers[agent]!,
    data: encodeFunctionData({ abi: VAULT_ABI, functionName: "swap", args: [side === "buy" ? deployment.stable : deployment.risk, amountIn, minOut] }),
    gas,
  });
  if (step.status !== "success") {
    step.detail = { ...step.detail, revert: await explainRevert(step.tx) };
    log.info(`${label}: refused`, { revert: step.detail.revert });
  }
  return step;
}

const buyAs = (agent: (typeof AGENTS)[number], gas: bigint) => swapAs(agent, "buy", BUY, gas, `${agent} buys 0.3 DUSD of HBAR`);

const clockState = async () => Number(await client.readContract({ address: deployment.clock, abi: CLOCK_ABI, functionName: "state" }));

async function waitForState(want: number, name: string): Promise<void> {
  for (let i = 0; i < 120; i++) {
    if ((await clockState()) === want) return;
    await new Promise((r) => setTimeout(r, 5_000));
  }
  throw new Error(`the Clock never reached ${name}`);
}

async function explainRevert(hash: Hex): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/contracts/results/${hash}`);
    if (res.ok) {
      const body = (await res.json()) as { error_message?: Hex };
      if (body.error_message === "0x") return "no revert data (out of gas?)";
      if (body.error_message) {
        const e = decodeErrorResult({ abi: VAULT_ABI, data: body.error_message });
        return `${e.errorName}(${(e.args ?? []).map(String).join(", ")})`;
      }
    }
    await new Promise((r) => setTimeout(r, 2_000));
  }
  return "unknown";
}

/** Three buys in a row: two settle, the third completes a herd and is held; a fourth vault is refused. */
async function herdDrill(): Promise<void> {
  await tripHerd();
  const refused = await buyAs("VARIANT_DELTA", REFUSAL_GAS);
  log.info("VARIANT_DELTA refused", { revert: refused.detail?.revert, tx: refused.hashscan });
}

/**
 * The exit pace, on-chain: once Midnight falls to Eclipse, Delta sells exactly what the pace allows
 * (it settles), then the same again (refused: the window's allowance is spent), and Epsilon tries
 * to buy (refused: risk is sealed in Eclipse).
 */
async function paceDrill(): Promise<void> {
  await tripHerd();
  log.info("waiting for Midnight to fall to Eclipse");
  await waitForState(2, "Eclipse");

  const delta = deployment.bunkers.VARIANT_DELTA!;
  const v = (functionName: string) => client.readContract({ address: delta, abi: VAULT_ABI, functionName }) as Promise<bigint>;
  const c = (functionName: string) => client.readContract({ address: deployment.clock, abi: CLOCK_ABI, functionName }) as Promise<bigint | number>;
  const [perTradeCap, windowStart, base, exited, holdings, window, paceBps] = await Promise.all([
    v("perTradeCap"),
    v("exitWindowStart"),
    v("exitBase"),
    v("exitedInWindow"),
    v("holdingsValue"),
    c("exitWindow"),
    c("exitPaceBps"),
  ]);
  const allowed = tradeLimit({
    side: "sell",
    state: 2,
    perTradeCap,
    exit: { windowStart, base, exited, holdings, window: BigInt(window), paceBps: BigInt(paceBps) },
    nowS: BigInt(Math.floor(Date.now() / 1000)),
  });
  log.info("exit pace for Delta", { holdingsDusd: Number(holdings) / 1e6, allowedDusd: Number(allowed) / 1e6 });

  await swapAs("VARIANT_DELTA", "sell", allowed, SWAP_GAS, "Delta sells inside the exit pace");
  await swapAs("VARIANT_DELTA", "sell", allowed, REFUSAL_GAS, "Delta sells the same again, past the pace");
  await swapAs("VARIANT_EPSILON", "buy", BUY / 3n, REFUSAL_GAS, "Epsilon buys in Eclipse");
}

/** Poke for a fresh anchor, then three buys: two settle, the third completes the herd and is held. */
async function tripHerd(): Promise<void> {
  await send("poke the clock (fresh price anchor)", operatorWallet, {
    to: deployment.clock,
    data: encodeFunctionData({ abi: CLOCK_ABI, functionName: "poke" }),
    gas: 300_000n,
  });
  await buyAs("VARIANT_ALPHA", SWAP_GAS);
  await buyAs("VARIANT_BETA", SWAP_GAS);
  const third = await buyAs("VARIANT_GAMMA", SWAP_GAS);
  const state = await clockState();
  log.info("clock after the third buy", { state: ["Dawn", "Dusk", "Eclipse", "Midnight"][state], held: "Held" in (third.detail ?? {}) });
  if (state !== 3) throw new Error("the herd didn't strike Midnight");
}

async function main(): Promise<void> {
  const mode = process.argv[2] ?? "all";
  await fund();
  if (mode === "all") await herdDrill();
  if (mode === "pace") await paceDrill();
  const out = resolve(CONTRACTS, `deployments/live-check-${Date.now()}.json`);
  writeFileSync(out, `${JSON.stringify(steps, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2)}\n`);
  log.info("saved", { file: out });
}

main().catch((err: unknown) => {
  log.error("live check failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
