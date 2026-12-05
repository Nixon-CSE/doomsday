import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { privateKeyToAccount } from "viem/accounts";
import { agentKeyName, agentKeyPlan, takeLock } from "../src/safety.ts";

// A throwaway key made up for this test; it holds nothing anywhere.
const KEY = `0x${"11".repeat(32)}`;
const OTHER = `0x${"22".repeat(32)}`;
const AGENT = privateKeyToAccount(KEY as `0x${string}`).address;

describe("agentKeyPlan", () => {
  it("makes a key only before setup has recorded an agent", () => {
    assert.deepEqual(agentKeyPlan(undefined, undefined), { kind: "generate" });
    assert.deepEqual(agentKeyPlan(undefined, KEY), { kind: "use" });
  });

  it("uses the key when it is the recorded agent's, whatever the address case", () => {
    assert.deepEqual(agentKeyPlan(AGENT, KEY), { kind: "use" });
    assert.deepEqual(agentKeyPlan(AGENT.toLowerCase(), KEY), { kind: "use" });
  });

  it("refuses to make a new key once an agent is recorded", () => {
    assert.deepEqual(agentKeyPlan(AGENT, undefined), { kind: "missing", recorded: AGENT });
  });

  it("refuses a key that isn't the recorded agent's", () => {
    const plan = agentKeyPlan(AGENT, OTHER);
    assert.equal(plan.kind, "mismatch");
    assert.equal(plan.kind === "mismatch" && plan.derived, privateKeyToAccount(OTHER as `0x${string}`).address);
  });
});

describe("takeLock", () => {
  const fresh = () => join(mkdtempSync(join(tmpdir(), "blox-lock-")), "watcher.lock");

  it("takes a free lock and releases it", () => {
    const file = fresh();
    const release = takeLock(file, 4242, () => false);
    assert.equal(readFileSync(file, "utf8"), "4242");
    release();
    assert.equal(existsSync(file), false);
  });

  it("refuses while another live process holds it", () => {
    const file = fresh();
    writeFileSync(file, "777");
    assert.throws(() => takeLock(file, 4242, (pid) => pid === 777), /pid 777/);
    assert.equal(readFileSync(file, "utf8"), "777", "the holder's lock is left alone");
  });

  it("takes over a lock whose process is gone", () => {
    const file = fresh();
    writeFileSync(file, "777");
    takeLock(file, 4242, () => false);
    assert.equal(readFileSync(file, "utf8"), "4242");
  });

  it("takes over a lock file that names no process", () => {
    const file = fresh();
    writeFileSync(file, "garbage");
    takeLock(file, 4242, () => true);
    assert.equal(readFileSync(file, "utf8"), "4242");
  });

  it("release leaves a lock another process has since taken", () => {
    const file = fresh();
    const release = takeLock(file, 4242, () => false);
    writeFileSync(file, "9999");
    release();
    assert.equal(readFileSync(file, "utf8"), "9999");
  });

  it("a real check: this process is alive, so a second taker is refused", () => {
    const file = fresh();
    takeLock(file);
    assert.throws(() => takeLock(file, process.pid + 1), new RegExp(`pid ${process.pid}`));
  });
});

describe("agentKeyName", () => {
  it("keeps the first account's original name", () => {
    assert.equal(agentKeyName(0), "BLOX_AGENT_PRIVATE_KEY");
  });

  it("numbers later accounts from 2, as the docs and logs do", () => {
    assert.equal(agentKeyName(1), "BLOX_AGENT_2_PRIVATE_KEY");
    assert.equal(agentKeyName(4), "BLOX_AGENT_5_PRIVATE_KEY");
  });

  it("refuses an index that can't be a factory index", () => {
    assert.throws(() => agentKeyName(-1), /bad fleet index/);
    assert.throws(() => agentKeyName(1.5), /bad fleet index/);
  });
});
