/**
 * Two local guards for the port, kept apart from the chain code so they can be tested:
 *
 * - The agent key. Once setup has recorded the agent's address, the key on this machine must be that
 *   agent's. A missing or different key would hold no role on the account, and its swaps would be
 *   refused exactly like a Midnight halt: a wrong setup that looks like the Clock working (review R-7).
 * - One grant writer per machine. Two watchers polling the same Clock each suspend and restore the
 *   grant, and their transactions race (05:39 and 11:11 UTC on 5 Dec, review R-6). `watch` and `demo`
 *   both change the grant, so both take the lock.
 */
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import type { Address, Hex } from "viem";
import { privateKeyToAccount } from "viem/accounts";

export type AgentKeyPlan =
  | { kind: "use" }
  | { kind: "generate" }
  | { kind: "missing"; recorded: Address }
  | { kind: "mismatch"; recorded: Address; derived: Address };

/** What to do with the agent key, given the agent setup recorded (if any) and the key found here (if any). */
export function agentKeyPlan(recorded: string | undefined, key: string | undefined): AgentKeyPlan {
  if (!recorded) return key ? { kind: "use" } : { kind: "generate" };
  if (!key) return { kind: "missing", recorded: recorded as Address };
  const derived = privateKeyToAccount(key as Hex).address;
  return derived.toLowerCase() === recorded.toLowerCase() ? { kind: "use" } : { kind: "mismatch", recorded: recorded as Address, derived };
}

/** True if a process with this id is running. EPERM means it exists but belongs to someone else. */
export function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === "EPERM";
  }
}

/**
 * Takes the lock file for this process, or throws if a live process holds it. A lock left by a process
 * that died without cleaning up (killed, crashed, laptop slept and rebooted) is taken over. Returns the
 * release function; release removes the file only while it still names this process.
 */
export function takeLock(file: string, pid = process.pid, alive: (pid: number) => boolean = isAlive): () => void {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      writeFileSync(file, String(pid), { flag: "wx" });
      return () => {
        try {
          if (readFileSync(file, "utf8").trim() === String(pid)) unlinkSync(file);
        } catch {
          // Already gone: nothing to release.
        }
      };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "EEXIST") throw err;
      const holder = Number(readFileSync(file, "utf8").trim());
      if (Number.isInteger(holder) && holder > 0 && holder !== pid && alive(holder)) {
        throw new Error(
          `another port watch, demo or setup (pid ${holder}) is changing the agents' grants; stop it first. If no such process is running, delete ${file}.`,
        );
      }
      unlinkSync(file); // stale: its process is gone
    }
  }
  throw new Error(`could not take ${file}`);
}

/**
 * The env name of a fleet account's agent key. Account 1 (index 0) keeps the name it had before
 * there was a fleet; account n is BLOX_AGENT_n_PRIVATE_KEY.
 */
export function agentKeyName(index: number): string {
  if (!Number.isSafeInteger(index) || index < 0) throw new Error(`bad fleet index ${index}`);
  return index === 0 ? "BLOX_AGENT_PRIVATE_KEY" : `BLOX_AGENT_${index + 1}_PRIVATE_KEY`;
}
