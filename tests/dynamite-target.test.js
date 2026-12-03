import test from "node:test";
import assert from "node:assert/strict";
import { canDropDynamiteAtTarget } from "../src/game.js";

test("Dynamite can target the block stage when no Liquid Source is active", () => {
  assert.equal(canDropDynamiteAtTarget({ hasLiquidSource: false, overLiquidSourceArea: false, overBlock: true }), true);
  assert.equal(canDropDynamiteAtTarget({ hasLiquidSource: false, overLiquidSourceArea: false, overBlock: false }), false);
});

test("Dynamite keeps the Liquid Sources Area target when a source is active", () => {
  assert.equal(canDropDynamiteAtTarget({ hasLiquidSource: true, overLiquidSourceArea: true, overBlock: true }), true);
  assert.equal(canDropDynamiteAtTarget({ hasLiquidSource: true, overLiquidSourceArea: false, overBlock: true }), false);
});
