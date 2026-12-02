import test from "node:test";
import assert from "node:assert/strict";
import { INVENTORY_ITEMS } from "../src/inventory.js";
import { createInventoryState } from "../src/inventory-state.js";
import { createWorkbenchState, craftRecipe, getMaxCraftableCount } from "../src/workbench.js";
import { createFurnaceState, advanceFurnace } from "../src/furnace.js";
import { createAlloySmelterState, enqueueAlloyRecipe, advanceAlloySmelter } from "../src/alloy-smelter.js";
import { useWoodBucket } from "../src/liquid-system.js";
import { createArtifactAbilityState, consumeWoodBucketUse } from "../src/artifact-abilities.js";

test("Efficient Recipes discount both displayed craft capacity and material spending", () => {
  const inventory=createInventoryState(INVENTORY_ITEMS);
  inventory.counts.cobble_rock=1;
  const workbench=createWorkbenchState();
  workbench.unlockedStations.add("crafting_table");
  assert.equal(getMaxCraftableCount(workbench,inventory,"sharp_stone",new Set(["plains"]),0.5),1);
  const result=craftRecipe(workbench,inventory,"sharp_stone",new Set(["plains"]),1,0.5);
  assert.equal(result.success,true);
  assert.equal(result.inventoryState.counts.cobble_rock,0);
  assert.equal(result.inventoryState.counts.sharp_stone,1);
});

test("Steady Heat shortens a Furnace cycle without changing the default duration", () => {
  const furnace=createFurnaceState();
  furnace.inputs[0]={itemId:"raw_copper",count:1};
  furnace.fuels[0]={itemId:"coal",count:3};
  const inventory=createInventoryState(INVENTORY_ITEMS);
  const result=advanceFurnace(furnace,inventory,18,18);
  assert.equal(result.completed.length,1);
  assert.equal(result.inventoryState.counts.copper_bar,1);
});

test("Alloy Mind shortens the Alloy Smelter recipe duration", () => {
  const inventory=createInventoryState(INVENTORY_ITEMS);
  inventory.counts.coal=1;
  inventory.counts.peat=3;
  const queued=enqueueAlloyRecipe(createAlloySmelterState(),inventory,"petrol_can");
  assert.equal(queued.success,true);
  const result=advanceAlloySmelter(queued.alloySmelterState,queued.inventoryState,11,1);
  assert.equal(result.completed.length,1);
  assert.equal(result.inventoryState.counts.petrol_can,1);
});

test("Deep Reservoir increases the percentage collected by the Wood Bucket", () => {
  const source={block:{id:"grass"},hp:1,waterPuddle:true,waterPuddleType:"water",waterSourcePercent:50};
  const result=useWoodBucket(source,()=>0,14);
  assert.equal(result.success,true);
  assert.equal(result.percentTaken,14);
  assert.equal(result.remainingPercent,36);
});

test("Quick Recovery shortens the Wood Bucket cooldown", () => {
  let state=createArtifactAbilityState();
  for(let i=0;i<5;i++) state=consumeWoodBucketUse(state,1000,0.5).state;
  assert.equal(state.wood_bucket.cooldownEndsAt,6000);
});
