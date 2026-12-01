import test from "node:test";
import assert from "node:assert/strict";
import { MAX_TOASTS, TOAST_DURATION, DISCOVERY_TOAST_DURATION, createGroupedDropToast, enqueueDiscoveryToast, takeNextDiscoveryToast, pushToast, removeToast } from "../src/toast-state.js";

test("toast queues retain at most three entries and discard the oldest", () => {
  const queue = pushToast(pushToast(pushToast([], { id: 1 }), { id: 2 }), { id: 3 });
  const next = pushToast(queue, { id: 4 });
  assert.deepEqual(next.map((toast) => toast.id), [2, 3, 4]);
  assert.equal(MAX_TOASTS, 3);
});

test("notice and drop-log queues can be managed independently", () => {
  const notices = pushToast([], { id: 1, type: "warning" });
  const drops = pushToast([], { id: 2, amount: 2 });
  assert.equal(notices.length, 1);
  assert.equal(drops.length, 1);
  assert.equal(notices[0].type, "warning");
  assert.equal(drops[0].amount, 2);
});

test("a toast can be removed without mutating the original queue", () => {
  const queue = [{ id: 1 }, { id: 2 }];
  assert.deepEqual(removeToast(queue, 1), [{ id: 2 }]);
  assert.equal(queue.length, 2);
});

test("toast lifetime is five seconds", () => {
  assert.equal(TOAST_DURATION, 5000);
});


test("grouped drop toast combines repeated item drops into one entry", () => {
  assert.deepEqual(createGroupedDropToast([
    { itemId: "tuff_rock", amount: 2 },
    { itemId: "brimstone", amount: 1 },
    { itemId: "tuff_rock", amount: 3 },
    { itemId: "invalid", amount: 0 },
  ], "Dynamite"), {
    title: "Dynamite",
    items: [{ itemId: "tuff_rock", amount: 5 }, { itemId: "brimstone", amount: 1 }],
  });
});

test("Encyclopedia discovery notifications are queued in FIFO order without dropping unlocks", () => {
  let queue = [];
  for (const name of ["Grass", "Cobblestone", "Emerald Ore", "Ice", "Sand"]) {
    queue = enqueueDiscoveryToast(queue, { name });
  }

  assert.equal(queue.length, 5);
  const shown = [];
  while (queue.length) {
    const next = takeNextDiscoveryToast(queue);
    shown.push(next.toast.name);
    queue = next.queue;
  }

  assert.deepEqual(shown, ["Grass", "Cobblestone", "Emerald Ore", "Ice", "Sand"]);
  assert.equal(queue.length, 0);
  assert.equal(DISCOVERY_TOAST_DURATION, 7000);
});

test("taking the next Encyclopedia discovery toast does not mutate the pending queue", () => {
  const original = [{ name: "Grass" }, { name: "Cobblestone" }];
  const next = takeNextDiscoveryToast(original);
  assert.deepEqual(next, { toast: { name: "Grass" }, queue: [{ name: "Cobblestone" }] });
  assert.equal(original.length, 2);
});
