import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { clockState, grantAction } from "../src/rule.ts";

describe("grantAction", () => {
  it("suspends a granted agent at Midnight, once", () => {
    assert.equal(grantAction("Midnight", true), "suspend");
    assert.equal(grantAction("Midnight", false), null);
  });

  it("restores only at Dawn, once", () => {
    assert.equal(grantAction("Dawn", false), "restore");
    assert.equal(grantAction("Dawn", true), null);
  });

  it("fails closed when the Clock can't be read, and doesn't restore on it", () => {
    assert.equal(grantAction("Unreadable", true), "suspend");
    assert.equal(grantAction("Unreadable", false), null);
  });

  it("holds the grant as it is in Dusk and Eclipse, both ways", () => {
    for (const s of ["Dusk", "Eclipse"] as const) {
      assert.equal(grantAction(s, true), null, `${s} must not suspend early`);
      assert.equal(grantAction(s, false), null, `${s} must not restore early`);
    }
  });
});

describe("clockState", () => {
  it("decodes the Clock enum", () => {
    assert.deepEqual([0, 1, 2, 3n].map(clockState), ["Dawn", "Dusk", "Eclipse", "Midnight"]);
  });

  it("refuses values outside the enum", () => {
    assert.throws(() => clockState(4), /unknown Clock state 4/);
  });
});
