import test from "node:test";
import assert from "node:assert/strict";
import { createAlloySmelterState, enqueueAlloyRecipe, cancelAlloyQueueItem, cancelAllAlloyQueue, advanceAlloySmelter, getAlloySmelterEffectiveDuration, serializeAlloySmelterState, restoreAlloySmelterState, ALLOY_QUEUE_SLOTS, ALLOY_SMELTER_RECIPES } from "../src/alloy-smelter.js";
import { createInventoryState, addInventoryItem } from "../src/inventory-state.js";
import { INVENTORY_ITEMS } from "../src/inventory.js";
const inventory=items=>Object.entries(items).reduce((state,[id,count])=>addInventoryItem(state,id,count),createInventoryState(INVENTORY_ITEMS));
const recipe=(id="copper_bar")=>({id,name:"Copper Bar",itemId:"copper_bar",image:"./sprites/item/copper_bar.png",materials:{raw_copper:1},fuel:{coal:4},durationSeconds:3});
test("Alloy Smelter has ten queue slots A-J",()=>{
 assert.deepEqual(ALLOY_QUEUE_SLOTS,["A","B","C","D","E","F","G","H","I","J"]);assert.equal(createAlloySmelterState().queue.length,10);
});
test("enqueue reserves materials and fuel; identical recipes stack",()=>{
 let r=enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:2,coal:8}),"copper_bar",[recipe()]);
 assert.equal(r.success,true);assert.equal(r.slotIndex,0);assert.equal(r.inventoryState.counts.raw_copper,1);assert.equal(r.inventoryState.counts.coal,4);
 r=enqueueAlloyRecipe(r.alloySmelterState,r.inventoryState,"copper_bar",[recipe()]);
 assert.equal(r.alloySmelterState.queue[0].count,2);assert.equal(r.inventoryState.counts.raw_copper,0);assert.equal(r.inventoryState.counts.coal,0);
});
test("queue processes one item at a time in slot order",()=>{
 let r=enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:2,coal:8}),"copper_bar",[recipe()]);
 r=enqueueAlloyRecipe(r.alloySmelterState,r.inventoryState,"copper_bar",[recipe()]);
 r=advanceAlloySmelter(r.alloySmelterState,r.inventoryState,3);
 assert.equal(r.inventoryState.counts.copper_bar,1);assert.equal(r.alloySmelterState.queue[0].count,1);
 r=advanceAlloySmelter(r.alloySmelterState,r.inventoryState,3);
 assert.equal(r.inventoryState.counts.copper_bar,2);assert.equal(r.alloySmelterState.queue[0],null);
});
test("cancelling one active item refunds full material and fuel even after progress",()=>{
 let r=enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:1,coal:4}),"copper_bar",[recipe()]);
 r=advanceAlloySmelter(r.alloySmelterState,r.inventoryState,2);r=cancelAlloyQueueItem(r.alloySmelterState,r.inventoryState,0);
 assert.equal(r.inventoryState.counts.raw_copper,1);assert.equal(r.inventoryState.counts.coal,4);assert.equal(r.alloySmelterState.queue[0],null);assert.equal(r.alloySmelterState.progressSeconds,0);
});
test("Cancel All refunds all remaining work without refunding completed products",()=>{
 let r=enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:2,coal:8}),"copper_bar",[recipe()]);
 r=enqueueAlloyRecipe(r.alloySmelterState,r.inventoryState,"copper_bar",[recipe()]);
 r=advanceAlloySmelter(r.alloySmelterState,r.inventoryState,3);const cancelled=cancelAllAlloyQueue(r.alloySmelterState,r.inventoryState);
 assert.equal(cancelled.inventoryState.counts.copper_bar,1);assert.equal(cancelled.inventoryState.counts.raw_copper,1);assert.equal(cancelled.inventoryState.counts.coal,4);
 assert.equal(cancelled.alloySmelterState.queue.every(entry=>entry===null),true);
});
test("ten distinct recipes fill slots A-J and an eleventh is rejected",()=>{
 const recipes=Array.from({length:11},(_,i)=>recipe("recipe_"+i));let state=createAlloySmelterState(),inv=inventory({raw_copper:11,coal:44});
 for(let i=0;i<10;i++){const r=enqueueAlloyRecipe(state,inv,recipes[i].id,recipes);assert.equal(r.slotIndex,i);state=r.alloySmelterState;inv=r.inventoryState;}
 assert.equal(enqueueAlloyRecipe(state,inv,recipes[10].id,recipes).reason,"queue-full");
});
test("locked station and missing materials or fuel do not consume inventory",()=>{
 assert.equal(enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:1,coal:4}),"copper_bar",[recipe()],false).reason,"station-locked");
 assert.equal(enqueueAlloyRecipe(createAlloySmelterState(),inventory({coal:4}),"copper_bar",[recipe()]).reason,"missing-materials");
 assert.equal(enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:1}),"copper_bar",[recipe()]).reason,"missing-fuel");
});
test("save serialization and restoration preserve recipe queue and progress",()=>{
 let r=enqueueAlloyRecipe(createAlloySmelterState(),inventory({raw_copper:1,coal:4}),"copper_bar",[recipe()]);
 r=advanceAlloySmelter(r.alloySmelterState,r.inventoryState,2);
 const restored=restoreAlloySmelterState(serializeAlloySmelterState(r.alloySmelterState),[recipe()]);
 assert.equal(restored.queue[0].count,1);assert.equal(restored.progressSeconds,2);
 assert.equal(restoreAlloySmelterState({queue:[{recipe:{id:"unknown"},count:2}]},[recipe()]).queue[0],null);
});

 
test("Jungle Alloy Smelter recipes use the agreed materials, fuel and processing times", () => {
 const recipes = Object.fromEntries(ALLOY_SMELTER_RECIPES.map(recipe => [recipe.id, recipe]));
 assert.deepEqual(Object.keys(recipes), ["petrol_can","cupronickel_ingot","invar_plate","inconel_plate","chromarine_ingot","salt","abyssalite_plate"]);
 assert.deepEqual(recipes.petrol_can.materials, { coal: 1, peat: 3 });
 assert.deepEqual(recipes.petrol_can.fuel, {});
 assert.equal(recipes.petrol_can.durationSeconds, 12);
 assert.equal(recipes.petrol_can.name, "Petrol Can");
 assert.equal(recipes.petrol_can.itemId, "petrol_can");
 assert.deepEqual(recipes.cupronickel_ingot.materials, { raw_copper: 1, nickel_rod: 1 });
 assert.deepEqual(recipes.cupronickel_ingot.fuel, { petrol_can: 1 });
 assert.equal(recipes.cupronickel_ingot.durationSeconds, 18);
 assert.deepEqual(recipes.invar_plate.materials, { raw_iron: 1, nickel_ingot: 1 });
 assert.deepEqual(recipes.invar_plate.fuel, { petrol_can: 1 });
 assert.equal(recipes.invar_plate.durationSeconds, 22);
 let queued = enqueueAlloyRecipe(createAlloySmelterState(), inventory({ coal: 1, peat: 3 }), "petrol_can", ALLOY_SMELTER_RECIPES);
 assert.equal(queued.success, true);
 let processed = advanceAlloySmelter(queued.alloySmelterState, queued.inventoryState, 12);
 assert.equal(processed.inventoryState.counts.petrol_can, 1);
 queued = enqueueAlloyRecipe(createAlloySmelterState(), inventory({ raw_copper: 1, nickel_rod: 1, petrol_can: 1 }), "cupronickel_ingot", ALLOY_SMELTER_RECIPES);
 assert.equal(queued.success, true);
 processed = advanceAlloySmelter(queued.alloySmelterState, queued.inventoryState, 18);
 assert.equal(processed.inventoryState.counts.cupronickel_ingot, 1);
 assert.deepEqual(recipes.inconel_plate.materials, {nickel_ingot:1,chromium_plate:1});
 assert.deepEqual(recipes.inconel_plate.fuel, {petrol_can:3});
 assert.equal(recipes.inconel_plate.durationSeconds, 15);
 assert.equal(recipes.inconel_plate.biomeId, "ocean");
 assert.deepEqual(recipes.chromarine_ingot.materials, {cobalt_ingot:1,chromium_plate:1,aquamarine:1});
 assert.deepEqual(recipes.chromarine_ingot.fuel, {petrol_can:3});
 assert.equal(recipes.chromarine_ingot.durationSeconds, 20);
 assert.deepEqual(recipes.salt.materials, {sodium:1,seawater:1,coal:1});
 assert.deepEqual(recipes.salt.fuel, {});
 assert.deepEqual(recipes.abyssalite_plate.materials, {tungsten_bar:1,chromarine_ingot:1,pearl:1});
 assert.deepEqual(recipes.abyssalite_plate.fuel, {petrol_can:5});
 assert.equal(recipes.abyssalite_plate.durationSeconds, 30);
 const oceanQueue = enqueueAlloyRecipe(createAlloySmelterState(), inventory({nickel_ingot:1,chromium_plate:1,petrol_can:3}), "inconel_plate", ALLOY_SMELTER_RECIPES);
 assert.equal(oceanQueue.success, true);
 const oceanProduct = advanceAlloySmelter(oceanQueue.alloySmelterState, oceanQueue.inventoryState, 15);
 assert.equal(oceanProduct.inventoryState.counts.inconel_plate, 1);
});


test("legacy Fuel queue entries restore as Petrol Can", () => {
 const restored = restoreAlloySmelterState({
  queue: [{ recipe: { id: "fuel", name: "Fuel", itemId: "fuel", image: "./sprites/liquid_fuel.png", materials: { coal: 1, peat: 3 }, fuel: {}, durationSeconds: 12 }, count: 2 }],
  activeSlotIndex: 0,
  progressSeconds: 5,
 });
 assert.equal(restored.queue[0].recipe.id, "petrol_can");
 assert.equal(restored.queue[0].recipe.name, "Petrol Can");
 assert.equal(restored.queue[0].recipe.itemId, "petrol_can");
 assert.equal(restored.queue[0].count, 2);
 assert.equal(restored.progressSeconds, 5);
});

test("Alloy Mind effective duration matches the progress display", () => {
  const recipe={durationSeconds:18};
  assert.equal(getAlloySmelterEffectiveDuration(recipe,0),18);
  assert.equal(getAlloySmelterEffectiveDuration(recipe,1),17);
  assert.equal(getAlloySmelterEffectiveDuration(recipe,3),15);
  assert.equal(getAlloySmelterEffectiveDuration(recipe,99),1);
  assert.equal(getAlloySmelterEffectiveDuration(recipe,-5),18);
});
