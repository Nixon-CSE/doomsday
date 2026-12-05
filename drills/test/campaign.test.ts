import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { majority } from "../src/campaign.ts";

describe("campaign majority (2-of-3, as the Clock counts)", () => {
  it("needs two judges agreeing", () => {
    assert.equal(majority(["mirage", "mirage", null]), "mirage");
    assert.equal(majority(["real", null, "real"]), "real");
  });

  it("is no decision on a split or with abstentions", () => {
    assert.equal(majority(["mirage", "real", null]), null);
    assert.equal(majority([null, null, "mirage"]), null);
  });
});
