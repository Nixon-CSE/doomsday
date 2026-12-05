import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { UNREADABLE_AFTER, alreadyDone, clockState, grantAction, nextFailedReads } from "../src/rule.ts";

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

describe("alreadyDone", () => {
  it("treats a restore of a held grant and a suspend of a missing one as done", () => {
    assert.equal(alreadyDone("restore", "ResourceAlreadyExists"), true);
    assert.equal(alreadyDone("suspend", "ResourceNotFound"), true);
  });

  it("keeps every other failure a failure", () => {
    assert.equal(alreadyDone("restore", "ResourceNotFound"), false);
    assert.equal(alreadyDone("suspend", "ResourceAlreadyExists"), false);
    assert.equal(alreadyDone("suspend", undefined), false);
  });
});

describe("nextFailedReads", () => {
  it("goes blind only on Clock read failures", () => {
    let n = 0;
    for (let i = 0; i < UNREADABLE_AFTER; i++) n = nextFailedReads(n, "clock-unreadable");
    assert.equal(n, UNREADABLE_AFTER);
  });

  it("doesn't count a Base Sepolia failure as blindness, either way", () => {
    assert.equal(nextFailedReads(0, "base-failed"), 0);
    assert.equal(nextFailedReads(UNREADABLE_AFTER - 1, "base-failed"), UNREADABLE_AFTER - 1);
  });

  it("clears on a step that read the Clock", () => {
    assert.equal(nextFailedReads(UNREADABLE_AFTER + 2, "ok"), 0);
  });
});
