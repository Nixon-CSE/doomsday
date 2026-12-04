import { type MirrorLog, toSeconds } from "@doomsday/shared";
import { type Abi, type Hex, decodeEventLog } from "viem";

export const STATES = ["Dawn", "Dusk", "Eclipse", "Midnight"] as const;

export interface ClockEvent {
  atS: number;
  name: string;
  args: Record<string, string>;
  tx: Hex;
}

/**
 * A Clock log in words: enums by name, Bunkers by agent. Logs that aren't Clock events give
 * undefined. `agentOf` maps lower-case Bunker addresses to agent names.
 */
export function decodeClockEvent(abi: Abi, agentOf: ReadonlyMap<string, string>, log: MirrorLog): ClockEvent | undefined {
  let decoded;
  try {
    decoded = decodeEventLog({ abi, topics: log.topics as [Hex], data: log.data });
  } catch {
    return undefined;
  }
  if (!decoded.eventName) return undefined;

  const args: Record<string, string> = {};
  for (const [k, v] of Object.entries((decoded.args ?? {}) as unknown as Record<string, unknown>)) {
    if (k === "bunker") args.agent = agentOf.get(String(v).toLowerCase()) ?? String(v);
    // Raised calls its state "level"; one name for both keeps the drill's log lines unambiguous.
    else if (k === "state" || k === "level") args.state = STATES[Number(v)] ?? String(v);
    else if (k === "direction") args[k] = Number(v) === 1 ? "reduce" : "increase";
    else if (k === "verdict") args[k] = Number(v) === 1 ? "mirage" : "real";
    else args[k] = String(v);
  }
  return { atS: toSeconds(log.timestamp), name: decoded.eventName, args, tx: log.txHash };
}
