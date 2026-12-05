import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { type PortRun, type SpikeRun, chainOf } from "../src/lib/chain";

// The real saved runs, read as recorded: the server-attester demo and the spike that struck Midnight in it.
const read = (path: string) => JSON.parse(readFileSync(new URL(`../../${path}`, import.meta.url), "utf8"));
const run: PortRun = { file: "demo-2026-12-05T18-43-20-228Z.json", ...read("ports/bloxchain/runs/demo-2026-12-05T18-43-20-228Z.json") };
const spike: SpikeRun = { file: "spike-2026-12-05T18-43-55-420Z.json", ...read("drills/runs/spike-2026-12-05T18-43-55-420Z.json") };

describe("chainOf, the Base Sepolia chapter from the 18:43 UTC port demo", () => {
  const chain = chainOf(run, spike);

  it("times everything from the Hedera strike", () => {
    assert.equal(chain.strike.tx, "0xebe14f824d1c91ebf4f1984dc4c1bd66f90281574e87a83c4096e2fa79b000d3");
    assert.equal(chain.accounts, 2);
    assert.equal(chain.attesterStoppedAfterS, 10);
    assert.equal(chain.proofRanOutAfterS, 14);
  });

  it("shows both agents refused DawnExpired before any watcher acted, then the grant layer", () => {
    assert.deepEqual(
      chain.expired.map((m) => m.afterS),
      [22, 25],
    );
    assert.ok(Math.max(...chain.expired.map((m) => m.afterS)) < Math.min(...chain.suspended.map((m) => m.afterS)));
    assert.equal(chain.suspended.length, 2);
    assert.match(chain.suspended[0]!.tx, /^0x[0-9a-f]{64}$/);
    assert.equal(chain.refused.length, 2);
  });

  it("ends with both trading again at Dawn", () => {
    assert.equal(chain.settledAgain.length, 2);
    assert.ok(chain.restoredAfterS > 600);
  });

  it("has no Hedera log for a run made before the port log existed", () => {
    assert.equal(chain.log, undefined);
  });

  it("refuses a spike run with no Midnight in it", () => {
    assert.throws(() => chainOf(run, { file: "none", events: [] }), /has no Midnight/);
  });
});
