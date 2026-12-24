import test from "node:test";
import assert from "node:assert/strict";
import { withTimeout } from "../src/async-timeout.js";

test("withTimeout returns a value when the operation completes in time", async () => {
  await assert.doesNotReject(async () => {
    const value = await withTimeout(Promise.resolve("saved"), 50);
    assert.equal(value, "saved");
  });
});

test("withTimeout rejects with the supplied message when an operation stalls", async () => {
  await assert.rejects(
    withTimeout(new Promise(() => {}), 5, "Cloud Save timed out."),
    /Cloud Save timed out\./,
  );
});
