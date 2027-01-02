import test from "node:test";
import assert from "node:assert/strict";
import { createEquipmentState } from "../src/equipment.js";
import { AUTO_ACTIVATABLE_ARTIFACT_IDS, renderArtifactHotbar } from "../src/artifact-hotbar.js";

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
  const html = renderArtifactHotbar(state, [item], null, Date.now(), {test_artifact:1});
  assert.equal((html.match(/class="artifact-hotbar-slot is-filled"/g) || []).length, 1);
  assert.equal((html.match(/class="artifact-hotbar-slot is-empty"/g) || []).length, 5);
  assert.match(html, /data-artifact-use="test_artifact" data-slot-index="1"/);
  assert.match(html, /aria-label="Use Artifact slot 2: Test Relic"/);
  assert.match(html, /src="\.\/relic\.png"/);
});

test("Artifact hotbar escapes item text before placing it in accessible markup", () => {
  const item = { id: "safe_id", name: "<Relic>", image: "./relic.png", category: "artifact" };
  const state = { ...createEquipmentState(), artifact: ["safe_id", null, null, null, null, null] };
  const html = renderArtifactHotbar(state, [item], null, Date.now(), {safe_id:1});
  assert.match(html, /&lt;Relic&gt;/);
  assert.doesNotMatch(html, /aria-label="Use Artifact slot 1: <Relic>"/);
});

test("Wood Bucket hotbar slot displays its charges and cooldown overlay", () => {
  const item = { id: "wood_bucket", name: "Wood Bucket", image: "./bucket.png", category: "artifact" };
  const state = { ...createEquipmentState(), artifact: ["wood_bucket", null, null, null, null, null] };
  const ready = renderArtifactHotbar(state, [item], { wood_bucket: { usesRemaining: 4, cooldownEndsAt: null } }, 1000, {wood_bucket:1});
  assert.match(ready, /artifact-hotbar-count[^>]*>4\/5</);
  assert.doesNotMatch(ready, /is-cooldown/);
  const cooling = renderArtifactHotbar(state, [item], { wood_bucket: { usesRemaining: 0, cooldownEndsAt: 31_000 } }, 1000);
  assert.match(cooling, /is-cooldown/);
  assert.match(cooling, /artifact-hotbar-count[^>]*>0\/5</);
  assert.match(cooling, /artifact-hotbar-cooldown[^>]*>30</);
  assert.match(cooling, / disabled /);
});

test("Picking Gloves hotbar slot displays remaining uses and cooldown overlay", () => {
  const item = { id: "picking_gloves", name: "Picking Gloves", image: "./gloves.png", category: "artifact" };
  const state = { ...createEquipmentState(), artifact: ["picking_gloves", null, null, null, null, null] };
  const ready = renderArtifactHotbar(state, [item], {
    picking_gloves: { usesRemaining: 3, cooldownEndsAt: null },
  }, 1000, {picking_gloves:1});
  assert.match(ready, /class="artifact-hotbar-count"[^>]*>3\/5</);
  assert.doesNotMatch(ready, /is-cooldown/);

  const cooling = renderArtifactHotbar(state, [item], {
    picking_gloves: { usesRemaining: 0, cooldownEndsAt: 31_000 },
  }, 1000);
  assert.match(cooling, /is-cooldown/);
  assert.match(cooling, /artifact-hotbar-count[^>]*>0\/5</);
  assert.match(cooling, /artifact-hotbar-cooldown[^>]*>30</);
  assert.match(cooling, / disabled /);
});

test("Auto-Activate renders a separate per-slot ↻ button and preserves each enabled state", () => {
  const equipment = {
    artifact: ["wood_bucket", "picking_gloves", null, null, null, null],
    artifactAutoUseSlots: [true, false, false, false, false, false],
  };
  const items = [
    { id: "wood_bucket", name: "Wood Bucket", image: "./bucket.png", category: "artifact" },
    { id: "picking_gloves", name: "Picking Gloves", image: "./gloves.png", category: "artifact" },
  ];
  assert.equal(AUTO_ACTIVATABLE_ARTIFACT_IDS.has("rock_hopper"), false);
  const html = renderArtifactHotbar(equipment, items, null, 1000, { wood_bucket: 1, picking_gloves: 1 }, 0, true);
  assert.match(html, /data-artifact-auto-toggle="0" aria-pressed="true"/);
  assert.match(html, /class="artifact-hotbar-auto-toggle is-enabled"/);
  assert.match(html, /data-artifact-auto-toggle="1" aria-pressed="false"/);
  assert.equal((html.match(/data-artifact-auto-toggle=/g) || []).length, 2);
  const locked = renderArtifactHotbar(equipment, items, null, 1000, { wood_bucket: 1, picking_gloves: 1 }, 0, false);
  assert.doesNotMatch(locked, /data-artifact-auto-toggle=/);
});

import { createArtifactAbilityState, consumeDynamiteUse } from "../src/artifact-abilities.js";

test("Dynamite Hotbar shows its ten-use charge count independently of inventory resources", () => {
  const equipment = { artifact: ["dynamite", null, null, null, null, null] };
  const items = [{ id: "dynamite", name: "Dynamite", image: "./sprites/artifact/dynamite.png" }];
  const html = renderArtifactHotbar(equipment, items, createArtifactAbilityState(), 1000, {dynamite:1});
  assert.match(html, /artifact-hotbar-count[^>]*>10\/10</);
  assert.match(html, /10 of 10 uses remaining/);
});

test("Dynamite Hotbar shows the five-second cooldown overlay after each use", () => {
  const equipment = { artifact: ["dynamite", null, null, null, null, null] };
  const items = [{ id: "dynamite", name: "Dynamite", image: "./sprites/artifact/dynamite.png" }];
  const used = consumeDynamiteUse(createArtifactAbilityState(), 1000);
  const html = renderArtifactHotbar(equipment, items, used.state, 2000, {dynamite:1});
  assert.match(html, /is-cooldown/);
  assert.match(html, /artifact-hotbar-count[^>]*>9\/10</);
  assert.match(html, /artifact-hotbar-cooldown[^>]*>4</);
  assert.match(html, /disabled/);
});

test("pinned Artifact remains visible but is disabled until the item is re-crafted", () => {
 const item={id:"test_artifact",name:"Test Relic",image:"./relic.png",category:"artifact"};
 const state={...createEquipmentState(),artifact:["test_artifact",null,null,null,null,null]};
 const html=renderArtifactHotbar(state,[item],null,1000,{});
 assert.match(html,/is-unavailable/);
 assert.match(html,/disabled/);
 assert.match(html,/unavailable until re-crafted/);
});
