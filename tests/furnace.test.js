import test from "node:test";
import assert from "node:assert/strict";
import {
  FURNACE_CYCLE_SECONDS, FURNACE_FUEL_DURATIONS, FURNACE_QUEUE_SLOTS,
  FURNACE_UNLOCKED_QUEUE_COUNT, FURNACE_ALL_RECIPES, getVisibleFurnaceRecipes,
  createFurnaceState, enqueueFurnaceRecipe, cancelFurnaceQueueItem, cancelAllFurnaceQueue,
  insertFurnaceFuel, cancelFurnaceFuelItem, cancelAllFurnaceFuel, advanceFurnace, getFurnaceRecipeStatus,
  serializeFurnaceState, restoreFurnaceState, migrateLegacyFurnaceState, getFurnaceEffectiveDuration, getFurnaceFuelDuration,
  isFurnaceFuelItem, isFurnaceInputItem, isFurnaceOutputItem,
} from "../src/furnace.js";
import { ALLOY_SMELTER_RECIPES } from "../src/legacy-alloy-smelter.js";
import { createInventoryState, addInventoryItem } from "../src/inventory-state.js";
import { INVENTORY_ITEMS } from "../src/inventory.js";
import { hasItemTag } from "../src/item-tags.js";
import { isFurnaceWorking } from "../src/buffs.js";

const inventory = items => Object.entries(items).reduce(
  (state,[id,count])=>addInventoryItem(state,id,count),
  createInventoryState(INVENTORY_ITEMS),
);

test("Unified Furnace has ten queue slots with three unlocked and seven locked",()=>{
  assert.deepEqual(FURNACE_QUEUE_SLOTS,["A","B","C","D","E","F","G","H","I","J"]);
  assert.equal(FURNACE_UNLOCKED_QUEUE_COUNT,3);
  assert.equal(createFurnaceState().queue.length,10);
  assert.equal(FURNACE_CYCLE_SECONDS,20);
});

test("Common and Alloy recipes are combined in one recipe catalogue",()=>{
  const common=FURNACE_ALL_RECIPES.filter(recipe=>recipe.category==="common");
  const alloy=FURNACE_ALL_RECIPES.filter(recipe=>recipe.category==="alloy");
  assert.equal(common.length,13);
  assert.equal(common[0].id,"brick");
  assert.equal(alloy.length,ALLOY_SMELTER_RECIPES.length-1);
  assert.ok(common.some(recipe=>recipe.id==="petrol_can"));
  assert.equal(alloy.some(recipe=>recipe.id==="petrol_can"),false);
  assert.deepEqual(FURNACE_ALL_RECIPES.find(recipe=>recipe.id==="pearl").materials,{sea_sand:1,prismarine_crystal:1});
  const steel=alloy.find(recipe=>recipe.id==="steel_bar");
  assert.deepEqual(steel.materials,{iron_bar:2,coal:4});
  assert.deepEqual(steel.fuel,{});
  assert.equal(steel.durationSeconds,20);
  assert.ok(alloy.some(recipe=>recipe.id==="cupronickel_ingot"));
  assert.ok(alloy.some(recipe=>recipe.id==="abyssalite_plate"));
});

test("Hide Locked Biome Recipe filters Common and Alloy Furnace previews independently",()=>{
  const unlocked=new Set(["plains","cave"]);
  const visibleCommon=getVisibleFurnaceRecipes("common",unlocked,true);
  const previewCommon=getVisibleFurnaceRecipes("common",unlocked,false);
  assert.ok(visibleCommon.some(recipe=>recipe.id==="copper_bar"));
  assert.equal(visibleCommon.some(recipe=>recipe.id==="gold_bar"),false);
  assert.ok(previewCommon.some(recipe=>recipe.id==="gold_bar"));
  assert.ok(previewCommon.every(recipe=>recipe.category==="common"));

  const lockedAlloy=FURNACE_ALL_RECIPES.find(recipe=>recipe.category==="alloy"&&recipe.biomeId&&!unlocked.has(recipe.biomeId));
  assert.ok(lockedAlloy);
  assert.equal(getVisibleFurnaceRecipes("alloy",unlocked,true).some(recipe=>recipe.id===lockedAlloy.id),false);
  assert.ok(getVisibleFurnaceRecipes("alloy",unlocked,false).some(recipe=>recipe.id===lockedAlloy.id));
});

test("Bricks is a 10-second Common Furnace recipe",()=>{
  const recipe=FURNACE_ALL_RECIPES.find(entry=>entry.id==="brick");
  assert.ok(recipe);
  assert.equal(recipe.name,"Bricks");
  assert.equal(recipe.category,"common");
  assert.equal(recipe.durationSeconds,10);
  assert.deepEqual(recipe.materials,{clay_ball:3,wood_scrap:5});
  assert.deepEqual(recipe.fuel,{});
  assert.equal(getFurnaceRecipeStatus(inventory({clay_ball:3,wood_scrap:5}),recipe),"ready");
  assert.equal(getFurnaceRecipeStatus(inventory({clay_ball:3,wood_scrap:4}),recipe),"insufficient");
  const queued=enqueueFurnaceRecipe(createFurnaceState(),inventory({clay_ball:3,wood_scrap:5}),"brick",new Set(["plains"]));
  assert.equal(queued.success,true);
  assert.equal(queued.furnaceState.queue[0].recipe.durationSeconds,10);
  assert.equal(queued.inventoryState.counts.clay_ball,0);
  assert.equal(queued.inventoryState.counts.wood_scrap,0);
});
test("queueing a recipe reserves only its own materials and Recipe Fuel",()=>{
  const before=inventory({raw_copper:1,nickel_rod:1,petrol_can:2,coal:3});
  const result=enqueueFurnaceRecipe(createFurnaceState(),before,"cupronickel_ingot");
  assert.equal(result.success,true);
  assert.equal(result.furnaceState.queue[0].recipe.id,"cupronickel_ingot");
  assert.equal(result.inventoryState.counts.raw_copper,0);
  assert.equal(result.inventoryState.counts.nickel_rod,0);
  assert.equal(result.inventoryState.counts.petrol_can,1);
  assert.equal(result.inventoryState.counts.coal,3);
  assert.deepEqual(result.furnaceState.fuels,[null,null,null]);
});

test("Recipe status is green, yellow, or red based on all recipe costs",()=>{
  const recipe=FURNACE_ALL_RECIPES.find(entry=>entry.id==="abyssalite_plate");
  assert.equal(getFurnaceRecipeStatus(inventory({tungsten_bar:1,chromarine_ingot:1,pearl:1,petrol_can:5}),recipe),"ready");
  assert.equal(getFurnaceRecipeStatus(inventory({tungsten_bar:1,chromarine_ingot:1,pearl:1,petrol_can:2}),recipe),"insufficient");
  const missing=inventory({tungsten_bar:1,chromarine_ingot:1,pearl:1,petrol_can:5});
  missing.counts.pearl=0;
  assert.equal(getFurnaceRecipeStatus(missing,recipe),"missing");
});

test("recipe Fuel does not count as the actual Furnace fuel",()=>{
  let state=createFurnaceState();
  let inv=inventory({raw_copper:1,nickel_rod:1,petrol_can:2});
  const queued=enqueueFurnaceRecipe(state,inv,"cupronickel_ingot");
  assert.equal(queued.inventoryState.counts.petrol_can,1);
  assert.equal(queued.furnaceState.fuels.every(slot=>slot===null),true);
  const notBurning=advanceFurnace(queued.furnaceState,queued.inventoryState,5);
  assert.equal(notBurning.inventoryState.counts.cupronickel_ingot,0);
  assert.equal(notBurning.furnaceState.progressSeconds,0);
  const loaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"petrol_can");
  assert.equal(loaded.success,true);
  assert.equal(loaded.inventoryState.counts.petrol_can,0);
  assert.equal(loaded.furnaceState.fuels[0].count,1);
});

test("same recipes stack and distinct recipes use only the three unlocked queue slots",()=>{
  let state=createFurnaceState(),inv=inventory({raw_copper:2,raw_iron:1,raw_lead:1,raw_gold:1});
  let result=enqueueFurnaceRecipe(state,inv,"copper_bar");
  result=enqueueFurnaceRecipe(result.furnaceState,result.inventoryState,"copper_bar");
  assert.equal(result.furnaceState.queue[0].count,2);
  result=enqueueFurnaceRecipe(result.furnaceState,result.inventoryState,"iron_bar");
  result=enqueueFurnaceRecipe(result.furnaceState,result.inventoryState,"lead_bar");
  assert.equal(result.furnaceState.queue[2].recipe.id,"lead_bar");
  const full=enqueueFurnaceRecipe(result.furnaceState,result.inventoryState,"gold_bar");
  assert.equal(full.success,false);
  assert.equal(full.reason,"queue-full");
  assert.equal(full.inventoryState.counts.raw_gold,1);
});

test("cancelling one queued job refunds its full materials and Recipe Fuel",()=>{
  const queued=enqueueFurnaceRecipe(createFurnaceState(),inventory({raw_copper:1,nickel_rod:1,petrol_can:1}),"cupronickel_ingot");
  const cancelled=cancelFurnaceQueueItem(queued.furnaceState,queued.inventoryState,0);
  assert.equal(cancelled.success,true);
  assert.equal(cancelled.inventoryState.counts.raw_copper,1);
  assert.equal(cancelled.inventoryState.counts.nickel_rod,1);
  assert.equal(cancelled.inventoryState.counts.petrol_can,1);
  assert.equal(cancelled.furnaceState.queue[0],null);
});

test("Cancel All refunds every remaining queued recipe without touching Furnace Fuel",()=>{
  let state=createFurnaceState(),inv=inventory({raw_copper:2,raw_iron:1,coal:2});
  let result=enqueueFurnaceRecipe(state,inv,"copper_bar");
  result=enqueueFurnaceRecipe(result.furnaceState,result.inventoryState,"copper_bar");
  result=enqueueFurnaceRecipe(result.furnaceState,result.inventoryState,"iron_bar");
  const loaded=insertFurnaceFuel(result.furnaceState,result.inventoryState,"coal",2);
  const cancelled=cancelAllFurnaceQueue(loaded.furnaceState,loaded.inventoryState);
  assert.equal(cancelled.inventoryState.counts.raw_copper,2);
  assert.equal(cancelled.inventoryState.counts.raw_iron,1);
  assert.equal(cancelled.inventoryState.counts.coal,0);
  assert.equal(cancelled.furnaceState.fuels[0].count,2);
  assert.equal(cancelled.furnaceState.queue.every(entry=>entry===null),true);
});

test("Cancel All Fuel returns unburned fuel but does not cancel queued recipes",()=>{
  let inv=inventory({raw_copper:1,coal:4});
  let queued=enqueueFurnaceRecipe(createFurnaceState(),inv,"copper_bar");
  const loaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"coal",4);
  const cancelled=cancelAllFurnaceFuel(loaded.furnaceState,loaded.inventoryState);
  assert.equal(cancelled.inventoryState.counts.coal,4);
  assert.equal(cancelled.inventoryState.counts.raw_copper,0);
  assert.ok(cancelled.furnaceState.queue[0]);
  assert.deepEqual(cancelled.furnaceState.fuels,[null,null,null]);
});

test("removing one queued Fuel returns exactly one item from the selected slot",()=>{
  let inv=inventory({raw_copper:1,coal:3,peat:2});
  const queued=enqueueFurnaceRecipe(createFurnaceState(),inv,"copper_bar");
  const coalLoaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"coal",3);
  const peatLoaded=insertFurnaceFuel(coalLoaded.furnaceState,coalLoaded.inventoryState,"peat",2);
  const removed=cancelFurnaceFuelItem(peatLoaded.furnaceState,peatLoaded.inventoryState,1);
  assert.equal(removed.success,true);
  assert.deepEqual(removed.furnaceState.fuels,[{itemId:"coal",count:3},{itemId:"peat",count:1},null]);
  assert.equal(removed.inventoryState.counts.peat,1);
  assert.equal(removed.inventoryState.counts.coal,0);
  assert.equal(removed.furnaceState.queue[0].recipe.id,"copper_bar");
});

test("removing the last queued fuel clears only that slot and empty slots cannot be removed",()=>{
  const coalLoaded=insertFurnaceFuel(createFurnaceState(),inventory({coal:1,peat:1}),"coal",1);
  const peatLoaded=insertFurnaceFuel(coalLoaded.furnaceState,coalLoaded.inventoryState,"peat",1);
  const removed=cancelFurnaceFuelItem(peatLoaded.furnaceState,peatLoaded.inventoryState,0);
  assert.deepEqual(removed.furnaceState.fuels,[null,{itemId:"peat",count:1},null]);
  assert.equal(removed.inventoryState.counts.coal,1);
  const invalid=cancelFurnaceFuelItem(removed.furnaceState,removed.inventoryState,0);
  assert.equal(invalid.success,false);
  assert.equal(invalid.reason,"empty-slot");
});

test("Furnace stops without fuel and resumes when actual fuel is loaded",()=>{
  let state=createFurnaceState(),inv=inventory({raw_copper:1,wood_scrap:10});
  let queued=enqueueFurnaceRecipe(state,inv,"copper_bar");
  let idle=advanceFurnace(queued.furnaceState,queued.inventoryState,5);
  assert.equal(idle.furnaceState.progressSeconds,0);
  let loaded=insertFurnaceFuel(idle.furnaceState,inventory({wood_scrap:10}),"wood_scrap",10);
  let smelt=advanceFurnace(loaded.furnaceState,loaded.inventoryState,20);
  assert.equal(smelt.inventoryState.counts.copper_bar,1);
  assert.equal(smelt.furnaceState.queue[0],null);
  assert.equal(smelt.furnaceState.progressSeconds,0);
  assert.equal(smelt.furnaceState.fuels[0],null);
});

test("one-second Grass fuel remains observable during quarter-second Furnace updates",()=>{
  let inv=inventory({raw_copper:1,item_grass:1});
  const queued=enqueueFurnaceRecipe(createFurnaceState(),inv,"copper_bar");
  const loaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"item_grass",1);

  const firstQuarter=advanceFurnace(loaded.furnaceState,loaded.inventoryState,0.25);
  assert.equal(firstQuarter.furnaceState.burningFuelItemId,"item_grass");
  assert.equal(firstQuarter.furnaceState.fuelRemainingSeconds,0.75);
  assert.equal(firstQuarter.furnaceState.progressSeconds,0.25);
  assert.equal(isFurnaceWorking(firstQuarter.furnaceState),true);

  const remainingBurn=advanceFurnace(firstQuarter.furnaceState,firstQuarter.inventoryState,0.75);
  assert.equal(remainingBurn.furnaceState.burningFuelItemId,null);
  assert.equal(remainingBurn.furnaceState.fuelRemainingSeconds,0);
  assert.equal(isFurnaceWorking(remainingBurn.furnaceState),false);
});

test("fuel exhaustion drains idle progress as the previous Furnace did",()=>{
  let inv=inventory({raw_iron:1,wood_scrap:1});
  let queued=enqueueFurnaceRecipe(createFurnaceState(),inv,"iron_bar");
  let loaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"wood_scrap");
  let burning=advanceFurnace(loaded.furnaceState,loaded.inventoryState,1);
  assert.equal(burning.furnaceState.progressSeconds,1);
  let exhausted=advanceFurnace(burning.furnaceState,burning.inventoryState,3);
  assert.equal(exhausted.furnaceState.fuelRemainingSeconds,0);
  assert.equal(exhausted.furnaceState.progressSeconds,0);
});

test("fuel slots accept only the six supported fuel types and stack identical fuels",()=>{
  let result=insertFurnaceFuel(createFurnaceState(),inventory({coal:3,peat:1,raw_iron:1}),"coal",2);
  assert.equal(result.success,true);
  result=insertFurnaceFuel(result.furnaceState,result.inventoryState,"coal",1);
  assert.equal(result.furnaceState.fuels[0].count,3);
  assert.equal(insertFurnaceFuel(result.furnaceState,result.inventoryState,"raw_iron").reason,"invalid-item");
  assert.deepEqual(FURNACE_FUEL_DURATIONS,{item_grass:1,wood_scrap:2,spruce_wood:4,coal:8,peat:8,petrol_can:20});
});

test("save serialization and restoration preserve the unified queue, active progress and fuel",()=>{
  let inv=inventory({raw_copper:1,coal:2});
  let queued=enqueueFurnaceRecipe(createFurnaceState(),inv,"copper_bar");
  let loaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"coal",2);
  let advanced=advanceFurnace(loaded.furnaceState,loaded.inventoryState,3);
  const restored=restoreFurnaceState(serializeFurnaceState(advanced.furnaceState));
  assert.equal(restored.queue[0].recipe.id,"copper_bar");
  assert.equal(restored.progressSeconds,3);
  assert.equal(restored.fuels[0].count,1);
  assert.equal(restored.burningFuelItemId,"coal");
  assert.equal(restored.fuelRemainingSeconds,5);
});

test("normal Furnace saves preserve the active slot even when an earlier slot is also queued",()=>{
  const copper=FURNACE_ALL_RECIPES.find(recipe=>recipe.id==="copper_bar");
  const iron=FURNACE_ALL_RECIPES.find(recipe=>recipe.id==="iron_bar");
  const saved={
    queue:[{recipe:copper,count:1},{recipe:iron,count:1},null,null,null,null,null,null,null,null],
    activeSlotIndex:1,
    progressSeconds:7,
    fuels:[null,null,null],
    burningFuelItemId:null,
    fuelRemainingSeconds:0
  };
  const restored=migrateLegacyFurnaceState(saved,null).state;
  assert.equal(restored.activeSlotIndex,1);
  assert.equal(restored.progressSeconds,7);
  assert.equal(restored.queue[0].recipe.id,"copper_bar");
  assert.equal(restored.queue[1].recipe.id,"iron_bar");
});

test("legacy Alloy Smelter and Furnace jobs migrate into one queue",()=>{
  const oldFurnace={inputs:[{itemId:"raw_copper",count:2},null,null,null,null],fuels:[{itemId:"coal",count:2}],progressSeconds:4,fuelRemainingSeconds:5};
  const oldAlloy={queue:[{recipe:ALLOY_SMELTER_RECIPES.find(entry=>entry.id==="cupronickel_ingot"),count:2}],activeSlotIndex:0,progressSeconds:7};
  const migrated=migrateLegacyFurnaceState(oldFurnace,oldAlloy);
  assert.equal(migrated.state.queue[0].recipe.id,"copper_bar");
  assert.equal(migrated.state.queue[0].count,2);
  assert.equal(migrated.state.queue[1].recipe.id,"cupronickel_ingot");
  assert.equal(migrated.state.queue[1].count,2);
  assert.equal(migrated.state.activeSlotIndex,0);
  assert.equal(migrated.state.progressSeconds,4);
  assert.equal(migrated.state.burningFuelItemId,"coal");
  assert.equal(migrated.state.fuelRemainingSeconds,5);
  assert.equal(migrated.state.fuels[0].count,1);
  assert.deepEqual(migrated.refunds,{});
});

test("legacy jobs exceeding ten combined queue slots are refunded instead of lost",()=>{
  const legacyQueue=ALLOY_SMELTER_RECIPES.map(recipe=>({recipe,count:1}));
  const oldFurnace={inputs:[
    {itemId:"raw_copper",count:1},
    {itemId:"raw_iron",count:1},
    {itemId:"raw_lead",count:1},
    {itemId:"raw_gold",count:1},
    null
  ],fuels:[]};
  const migrated=migrateLegacyFurnaceState(oldFurnace,{queue:legacyQueue,activeSlotIndex:0,progressSeconds:3});
  const occupied=migrated.state.queue.filter(Boolean).length;
  assert.equal(occupied,10);
  assert.deepEqual(migrated.refunds,{tungsten_bar:1,chromarine_ingot:1,pearl:1,petrol_can:5});
});

test("legacy Alloy Smelter station is not represented in newly restored station state",()=>{
  const saved={queue:[],activeSlotIndex:null,progressSeconds:0,fuels:[]};
  assert.equal(restoreFurnaceState(saved).queue.length,10);
});

test("Smelt Time Reduction supports half-second ranks and a one-second minimum",()=>{
 const recipe=FURNACE_ALL_RECIPES.find(entry=>entry.id==="copper_bar");
 assert.equal(getFurnaceEffectiveDuration(recipe,{common:0.5,alloy:0.5}),recipe.durationSeconds-0.5);
 assert.equal(getFurnaceEffectiveDuration(recipe,{common:99,alloy:99}),1);
});
test("Extra Fuel Point adds quarter-second burn duration for every fuel type",()=>{
 assert.equal(getFurnaceFuelDuration("coal",0.25),8.25);
 assert.equal(getFurnaceFuelDuration("petrol_can",10),30);
});
test("Furnace processes fractional duration in quarter-second ticks",()=>{
 const recipe=FURNACE_ALL_RECIPES.find(entry=>entry.id==="brick");
 let state=createFurnaceState();
 let inventory=createInventoryState(INVENTORY_ITEMS);
 for(const [id,count] of Object.entries({clay_ball:3,wood_scrap:5,petrol_can:1}))inventory=addInventoryItem(inventory,id,count);
 const queued=enqueueFurnaceRecipe(state,inventory,recipe.id);
 const fuel=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"petrol_can",1);
 const advanced=advanceFurnace(fuel.furnaceState,fuel.inventoryState,10,{common:0.5});
 assert.equal(advanced.completed.length,1);
});

test("Furnace fuel duration includes a non-negative skill bonus",()=>{
  assert.equal(getFurnaceFuelDuration("coal"),8);
  assert.equal(getFurnaceFuelDuration("petrol_can",3),23);
  assert.equal(getFurnaceFuelDuration("wood_scrap",-2),2);
  assert.equal(getFurnaceFuelDuration("unknown_fuel",5),0);
  assert.equal(getFurnaceFuelDuration("coal",Number.NaN),8);
});

test("fuel slots accept only the six supported fuel types and stack identical fuels",()=>{
  let result=insertFurnaceFuel(createFurnaceState(),inventory({coal:3,peat:1,raw_iron:1}),"coal",2);
  assert.equal(result.success,true);
  result=insertFurnaceFuel(result.furnaceState,result.inventoryState,"coal",1);
  assert.equal(result.furnaceState.fuels[0].count,3);
  assert.equal(insertFurnaceFuel(result.furnaceState,result.inventoryState,"raw_iron").reason,"invalid-item");
  assert.deepEqual(FURNACE_FUEL_DURATIONS,{item_grass:1,wood_scrap:2,spruce_wood:4,coal:8,peat:8,petrol_can:20});
});

test("save serialization and restoration preserve the unified queue, active progress and fuel",()=>{
  let inv=inventory({raw_copper:1,coal:2});
  let queued=enqueueFurnaceRecipe(createFurnaceState(),inv,"copper_bar");
  let loaded=insertFurnaceFuel(queued.furnaceState,queued.inventoryState,"coal",2);
  let advanced=advanceFurnace(loaded.furnaceState,loaded.inventoryState,3);
  const restored=restoreFurnaceState(serializeFurnaceState(advanced.furnaceState));
  assert.equal(restored.queue[0].recipe.id,"copper_bar");
  assert.equal(restored.progressSeconds,3);
  assert.equal(restored.fuels[0].count,1);
  assert.equal(restored.burningFuelItemId,"coal");
  assert.equal(restored.fuelRemainingSeconds,5);
});

test("normal Furnace saves preserve the active slot even when an earlier slot is also queued",()=>{
  const copper=FURNACE_ALL_RECIPES.find(recipe=>recipe.id==="copper_bar");
  const iron=FURNACE_ALL_RECIPES.find(recipe=>recipe.id==="iron_bar");
  const saved={
    queue:[{recipe:copper,count:1},{recipe:iron,count:1},null,null,null,null,null,null,null,null],
    activeSlotIndex:1,
    progressSeconds:7,
    fuels:[null,null,null],
    burningFuelItemId:null,
    fuelRemainingSeconds:0
  };
  const restored=migrateLegacyFurnaceState(saved,null).state;
  assert.equal(restored.activeSlotIndex,1);
  assert.equal(restored.progressSeconds,7);
  assert.equal(restored.queue[0].recipe.id,"copper_bar");
  assert.equal(restored.queue[1].recipe.id,"iron_bar");
});

test("legacy Alloy Smelter and Furnace jobs migrate into one queue",()=>{
  const oldFurnace={inputs:[{itemId:"raw_copper",count:2},null,null,null,null],fuels:[{itemId:"coal",count:2}],progressSeconds:4,fuelRemainingSeconds:5};
  const oldAlloy={queue:[{recipe:ALLOY_SMELTER_RECIPES.find(entry=>entry.id==="cupronickel_ingot"),count:2}],activeSlotIndex:0,progressSeconds:7};
  const migrated=migrateLegacyFurnaceState(oldFurnace,oldAlloy);
  assert.equal(migrated.state.queue[0].recipe.id,"copper_bar");
  assert.equal(migrated.state.queue[0].count,2);
  assert.equal(migrated.state.queue[1].recipe.id,"cupronickel_ingot");
  assert.equal(migrated.state.queue[1].count,2);
  assert.equal(migrated.state.activeSlotIndex,0);
  assert.equal(migrated.state.progressSeconds,4);
  assert.equal(migrated.state.burningFuelItemId,"coal");
  assert.equal(migrated.state.fuelRemainingSeconds,5);
  assert.equal(migrated.state.fuels[0].count,1);
  assert.deepEqual(migrated.refunds,{});
});

test("legacy jobs exceeding ten combined queue slots are refunded instead of lost",()=>{
  const legacyQueue=ALLOY_SMELTER_RECIPES.map(recipe=>({recipe,count:1}));
  const oldFurnace={inputs:[
    {itemId:"raw_copper",count:1},
    {itemId:"raw_iron",count:1},
    {itemId:"raw_lead",count:1},
    {itemId:"raw_gold",count:1},
    null
  ],fuels:[]};
  const migrated=migrateLegacyFurnaceState(oldFurnace,{queue:legacyQueue,activeSlotIndex:0,progressSeconds:3});
  const occupied=migrated.state.queue.filter(Boolean).length;
  assert.equal(occupied,10);
  assert.deepEqual(migrated.refunds,{tungsten_bar:1,chromarine_ingot:1,pearl:1,petrol_can:5});
});

test("legacy Alloy Smelter station is not represented in newly restored station state",()=>{
  const saved={queue:[],activeSlotIndex:null,progressSeconds:0,fuels:[]};
  assert.equal(restoreFurnaceState(saved).queue.length,10);
});

test("Furnace fuel and smelting eligibility are driven by Inventory Tags",()=>{
 for(const id of Object.keys(FURNACE_FUEL_DURATIONS)){
  const item=INVENTORY_ITEMS.find(entry=>entry.id===id);
  assert.ok(item&&hasItemTag(item,"Fuel"),id);
  assert.equal(isFurnaceFuelItem(id),true,id);
 }
 assert.equal(isFurnaceFuelItem("diamond"),false);
 for(const id of ["raw_copper","raw_iron","raw_lead","raw_gold","raw_tungsten","item_sand","raw_nickel","raw_titanium","raw_cobalt","raw_chromium"])
  assert.equal(isFurnaceInputItem(id),true,id);
 assert.equal(isFurnaceInputItem("diamond"),false);
 const recipeInputs=new Set(FURNACE_ALL_RECIPES.flatMap(recipe=>[
  ...Object.keys(recipe.materials),...Object.keys(recipe.fuel)
 ]));
 for(const id of recipeInputs){
  const item=INVENTORY_ITEMS.find(entry=>entry.id===id);
  assert.ok(item&&hasItemTag(item,"Smelting"),id+" must be tagged for Furnace processing");
 }
});
