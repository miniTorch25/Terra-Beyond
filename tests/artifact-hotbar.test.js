import test from "node:test";
import assert from "node:assert/strict";
import { createEquipmentState } from "../src/equipment.js";
import { renderArtifactHotbar } from "../src/artifact-hotbar.js";

test("Artifact hotbar always renders six empty, disabled quick slots", () => {
  const html = renderArtifactHotbar(createEquipmentState(), []);
  assert.equal((html.match(/class="artifact-hotbar-slot/g) || []).length, 6);
  assert.equal((html.match(/class="artifact-hotbar-slot is-empty"/g) || []).length, 6);
  assert.equal((html.match(/ disabled /g) || []).length, 6);
  for (let index = 1; index <= 6; index++) assert.match(html, new RegExp("Artifact slot " + index));
});

test("Artifact hotbar mirrors equipped artifacts into their matching quick slots", () => {
  const item = { id: "test_artifact", name: "Test Relic", image: "./relic.png", category: "artifact" };
  const state = { ...createEquipmentState(), artifact: [null, "test_artifact", null, null, null, null] };
  const html = renderArtifactHotbar(state, [item]);
  assert.equal((html.match(/class="artifact-hotbar-slot is-filled"/g) || []).length, 1);
  assert.equal((html.match(/class="artifact-hotbar-slot is-empty"/g) || []).length, 5);
  assert.match(html, /data-artifact-use="test_artifact" data-slot-index="1"/);
  assert.match(html, /aria-label="Use Artifact slot 2: Test Relic"/);
  assert.match(html, /src="\.\/relic\.png"/);
});

test("Artifact hotbar escapes item text before placing it in accessible markup", () => {
  const item = { id: "safe_id", name: "<Relic>", image: "./relic.png", category: "artifact" };
  const state = { ...createEquipmentState(), artifact: ["safe_id", null, null, null, null, null] };
  const html = renderArtifactHotbar(state, [item]);
  assert.match(html, /&lt;Relic&gt;/);
  assert.doesNotMatch(html, /aria-label="Use Artifact slot 1: <Relic>"/);
});
