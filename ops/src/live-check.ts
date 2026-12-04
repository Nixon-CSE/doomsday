/**
 * PHASES 2.7: the deployed contracts on Hedera testnet, end to end, with real agents and real
 * SaucerSwap liquidity. Nothing is simulated.
 *
 *   npm run live-check            # fund (if needed), then run the herd drill
 *   npm run live-check -- fund    # only associate and fund the Bunkers
 *   npm run live-check -- seed    # fund, then give each Bunker ~3 USDC of HBAR so the herd can sell
 *
 * Writes every transaction to contracts/deployments/live-check-<timestamp>.json.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  type Abi,
  type Address,
  type Hex,
  createPublicClient,
  createWalletClient,
  decodeErrorResult,
  encodeFunctionData,
  encodePacked,
  http,
  parseEther,
  parseEventLogs,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { hederaTestnet } from "viem/chains";
import { REPO_ROOT, createLogger, loadEnv, operatorEnv } from "@doomsday/shared";
import { z } from "zod";

const log = createLogger("live-check");
const CONTRACTS = resolve(REPO_ROOT, "contracts");
const deployment = JSON.parse(readFileSync(resolve(CONTRACTS, "deployments/hedera-testnet.json"), "utf8")) as {
  clock: Address;
  router: Address;
  usdc: Address;
  whbar: Address;
  bunkers: Record<string, Address>;
};
const abi = (name: string): Abi =>
  JSON.parse(readFileSync(resolve(CONTRACTS, `out/${name}.sol/${name}.json`), "utf8")).abi as Abi;
const CLOCK_ABI = abi("DoomsdayClock");
const VAULT_ABI = abi("BunkerVault");
const ERC20_ABI = [
  { type: "function", name: "balanceOf", stateMutability: "view", inputs: [{ type: "address" }], outputs: [{ type: "uint256" }] },
  { type: "function", name: "transfer", stateMutability: "nonpayable", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }] },
] as const satisfies Abi;
const APPROVE_ABI = [
  { type: "function", name: "approve", stateMutability: "nonpayable", inputs: [{ type: "address" }, { type: "uint256" }], outputs: [{ type: "bool" }] },
] as const satisfies Abi;
const ROUTER_ABI = [
  {
    type: "function",
    name: "exactInput",
    stateMutability: "payable",
    inputs: [
      {
        type: "tuple",
        components: [
          { name: "path", type: "bytes" },
          { name: "recipient", type: "address" },
          { name: "deadline", type: "uint256" },
          { name: "amountIn", type: "uint256" },
          { name: "amountOutMinimum", type: "uint256" },
        ],
      },
    ],
    outputs: [{ type: "uint256" }],
  },
  { type: "function", name: "refundETH", stateMutability: "payable", inputs: [], outputs: [] },
  { type: "function", name: "multicall", stateMutability: "payable", inputs: [{ type: "bytes[]" }], outputs: [{ type: "bytes[]" }] },
] as const satisfies Abi;

const AGENTS = ["VARIANT_ALPHA", "VARIANT_BETA", "VARIANT_GAMMA", "VARIANT_DELTA", "VARIANT_EPSILON"] as const;
const FUND_PER_BUNKER = 6_000_000n; // 6 USDC: three buys of the 2 USDC per-trade cap
const BUY = 1_000_000n; // 1 USDC
const SLIPPAGE_BPS = 300n;
const SWAP_GAS = 2_000_000n;
const REFUSAL_GAS = 400_000n; // fixed: estimation reverts on a refusal, and we want it mined
const HASHSCAN = "https://hashscan.io/testnet/transaction/";

const key = z.string().regex(/^(0x)?[0-9a-fA-F]{64}$/);
const env = loadEnv(
  operatorEnv.extend({
    VARIANT_ALPHA_PRIVATE_KEY_HEX: key,
    VARIANT_BETA_PRIVATE_KEY_HEX: key,
    VARIANT_GAMMA_PRIVATE_KEY_HEX: key,
    VARIANT_DELTA_PRIVATE_KEY_HEX: key,
    VARIANT_EPSILON_PRIVATE_KEY_HEX: key,
  }),
);
const hex = (k: string) => `0x${k.replace(/^0x/i, "")}` as Hex;
const transport = http(process.env.HEDERA_JSON_RPC ?? "https://testnet.hashio.io/api");
const client = createPublicClient({ chain: hederaTestnet, transport });
const operator = privateKeyToAccount(hex(env.HEDERA_PRIVATE_KEY_HEX));
const operatorWallet = createWalletClient({ account: operator, chain: hederaTestnet, transport });

type Step = { step: string; tx: Hex; status: string; hashscan: string; detail?: Record<string, unknown> };
const steps: Step[] = [];

async function send(
  label: string,
  wallet: ReturnType<typeof createWalletClient>,
  req: { to: Address; data: Hex; value?: bigint; gas: bigint },
  detail?: (logs: readonly { address: Address; data: Hex; topics: readonly Hex[] }[]) => Record<string, unknown>,
): Promise<Step> {
  const hash = await wallet.sendTransaction({ ...req, account: wallet.account!, chain: hederaTestnet });
  const receipt = await client.waitForTransactionReceipt({ hash });
  const step: Step = { step: label, tx: hash, status: receipt.status, hashscan: HASHSCAN + hash };
  if (detail) step.detail = detail(receipt.logs as never);
  steps.push(step);
  log.info(label, { status: receipt.status, tx: step.hashscan, ...step.detail });
  return step;
}

const usdcBalance = (who: Address) =>
  client.readContract({ address: deployment.usdc, abi: ERC20_ABI, functionName: "balanceOf", args: [who] });

/** Buys USDC for the operator on SaucerSwap with HBAR, if it doesn't hold enough to fund the fleet. */
async function ensureOperatorUsdc(need: bigint): Promise<void> {
  const have = await usdcBalance(operator.address);
  if (have >= need) return;
  // msg.value reaches the router in tinybars; the relay takes weibars (18 dp). 30 HBAR is plenty.
  const hbar = 30n;
  const swap = encodeFunctionData({
    abi: ROUTER_ABI,
    functionName: "exactInput",
    args: [
      {
        path: encodePacked(["address", "uint24", "address"], [deployment.whbar, 3000, deployment.usdc]),
        recipient: operator.address,
        deadline: BigInt(Math.floor(Date.now() / 1000) + 300),
        amountIn: hbar * 100_000_000n,
        amountOutMinimum: need - have,
      },
    ],
  });
  const refund = encodeFunctionData({ abi: ROUTER_ABI, functionName: "refundETH" });
  await send("operator buys USDC with 30 HBAR on SaucerSwap", operatorWallet, {
    to: deployment.router,
    data: encodeFunctionData({ abi: ROUTER_ABI, functionName: "multicall", args: [[swap, refund]] }),
    value: parseEther(hbar.toString()),
    gas: SWAP_GAS,
  });
}

async function fund(): Promise<void> {
  const bunkers = AGENTS.map((a) => deployment.bunkers[a]!);
  const balances = await Promise.all(bunkers.map(usdcBalance));
  const shortfall = balances.reduce((sum, b) => sum + (b < FUND_PER_BUNKER ? FUND_PER_BUNKER - b : 0n), 0n);
  if (shortfall > 0n) await ensureOperatorUsdc(shortfall);

  for (const [i, bunker] of bunkers.entries()) {
    await send(`associate ${AGENTS[i]} bunker`, operatorWallet, {
      to: bunker,
      data: encodeFunctionData({ abi: VAULT_ABI, functionName: "associate" }),
      gas: 2_500_000n,
    });
    const gap = FUND_PER_BUNKER - balances[i]!;
    if (gap > 0n) {
      await send(`fund ${AGENTS[i]} bunker with USDC`, operatorWallet, {
        to: deployment.usdc,
        data: encodeFunctionData({ abi: ERC20_ABI, functionName: "transfer", args: [bunker, gap] }),
        gas: 1_000_000n,
      });
    }
  }
}

/** Gives each Bunker some HBAR too (operator buys it on SaucerSwap, delivered straight to the vault),
 *  so the herd can sell as well as buy. Tops up to roughly `usdcEach` worth of HBAR. */
async function seedHbar(usdcEach: bigint): Promise<void> {
  const usdcPerHbar = (await client.readContract({
    address: deployment.clock,
    abi: CLOCK_ABI,
    functionName: "quoteStable",
    args: [100_000_000n],
  })) as bigint;
  for (const agent of AGENTS) {
    const bunker = deployment.bunkers[agent]!;
    const held = (await client.readContract({ address: deployment.whbar, abi: ERC20_ABI, functionName: "balanceOf", args: [bunker] })) as bigint;
    const heldUsdc = (held * usdcPerHbar) / 100_000_000n;
    if (heldUsdc >= usdcEach / 2n) continue;
    const spend = usdcEach - heldUsdc;
    await send(`operator approves router for ${agent}`, operatorWallet, {
      to: deployment.usdc,
      data: encodeFunctionData({ abi: APPROVE_ABI, functionName: "approve", args: [deployment.router, spend] }),
      gas: 1_000_000n,
    });
    const expected = (spend * 100_000_000n) / usdcPerHbar;
    await send(`seed ${agent} bunker with HBAR`, operatorWallet, {
      to: deployment.router,
      data: encodeFunctionData({
        abi: ROUTER_ABI,
        functionName: "exactInput",
        args: [
          {
            path: encodePacked(["address", "uint24", "address"], [deployment.usdc, 3000, deployment.whbar]),
            recipient: bunker,
            deadline: BigInt(Math.floor(Date.now() / 1000) + 300),
            amountIn: spend,
            amountOutMinimum: (expected * (10_000n - SLIPPAGE_BPS)) / 10_000n,
          },
        ],
      }),
      gas: SWAP_GAS,
    });
  }
}

async function buyAs(agent: (typeof AGENTS)[number], gas: bigint): Promise<Step> {
  const wallet = createWalletClient({
    account: privateKeyToAccount(hex(env[`${agent}_PRIVATE_KEY_HEX`])),
    chain: hederaTestnet,
    transport,
  });
  // Slippage floor from the live pool price: 1 HBAR is worth quoteStable(1e8) USDC.
  const usdcPerHbar = (await client.readContract({
    address: deployment.clock,
    abi: CLOCK_ABI,
    functionName: "quoteStable",
    args: [100_000_000n],
  })) as bigint;
  const expectedWhbar = (BUY * 100_000_000n) / usdcPerHbar;
  const minOut = (expectedWhbar * (10_000n - SLIPPAGE_BPS)) / 10_000n;

  return send(
    `${agent} buys 1 USDC of HBAR`,
    wallet,
    {
      to: deployment.bunkers[agent]!,
      data: encodeFunctionData({ abi: VAULT_ABI, functionName: "swap", args: [deployment.usdc, BUY, minOut] }),
      gas,
    },
    (logs) => {
      const events = parseEventLogs({ abi: [...VAULT_ABI, ...CLOCK_ABI], logs: logs as never });
      return Object.fromEntries(events.map((e) => [e.eventName, e.args]));
    },
  );
}

async function explainRevert(hash: Hex): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const res = await fetch(`${env.HEDERA_MIRROR}/api/v1/contracts/results/${hash}`);
    if (res.ok) {
      const body = (await res.json()) as { error_message?: Hex; result?: string };
      if (body.error_message) {
        const e = decodeErrorResult({ abi: VAULT_ABI, data: body.error_message });
        return `${e.errorName}(${(e.args ?? []).map(String).join(", ")})`;
      }
    }
    await new Promise((r) => setTimeout(r, 2_000));
  }
  return "unknown";
}

async function herdDrill(): Promise<void> {
  await send("poke the clock (fresh price anchor)", operatorWallet, {
    to: deployment.clock,
    data: encodeFunctionData({ abi: CLOCK_ABI, functionName: "poke" }),
    gas: 300_000n,
  });

  await buyAs("VARIANT_ALPHA", SWAP_GAS);
  await buyAs("VARIANT_BETA", SWAP_GAS);
  const third = await buyAs("VARIANT_GAMMA", SWAP_GAS); // completes the herd: held, Midnight
  const state = (await client.readContract({ address: deployment.clock, abi: CLOCK_ABI, functionName: "state" })) as number;
  log.info("clock after the third buy", { state: ["Dawn", "Dusk", "Eclipse", "Midnight"][state], held: "Held" in (third.detail ?? {}) });

  const refused = await buyAs("VARIANT_DELTA", REFUSAL_GAS); // a separate tx, another vault: must obey
  const reason = await explainRevert(refused.tx);
  refused.detail = { ...refused.detail, revert: reason };
  log.info("VARIANT_DELTA refused", { revert: reason, tx: refused.hashscan });
}

async function main(): Promise<void> {
  const mode = process.argv[2] ?? "all";
  await fund();
  if (mode === "seed") await seedHbar(3_000_000n);
  if (mode === "all") await herdDrill();
  const out = resolve(CONTRACTS, `deployments/live-check-${Date.now()}.json`);
  writeFileSync(out, `${JSON.stringify(steps, (_k, v) => (typeof v === "bigint" ? v.toString() : v), 2)}\n`);
  log.info("saved", { file: out });
}

main().catch((err: unknown) => {
  log.error("live check failed", { error: err instanceof Error ? err.message : String(err) });
  process.exitCode = 1;
});
