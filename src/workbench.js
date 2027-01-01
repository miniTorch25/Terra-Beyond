import { INVENTORY_ITEMS } from "./inventory.js?v=texture-content-update-20270101";
import { hasItemTag } from "./item-tags.js?v=item-tags-system-20261224";

const freezeRecipe = (recipe) => Object.freeze({ ...recipe, materials: Object.freeze({ ...recipe.materials }), requirements: Object.freeze({ ...recipe.requirements }) });
const items = [
{id:"oak_planks",biomeId:"plains",itemId:"oak_planks",name:"Oak Planks",category:"item",image:"./sprites/item/plains/oak_planks.png",materials:{wood_scrap:5},requirements:{},unique:false,flavorText:"Five Wood Scrap walk into a Crafting Table. Five Oak Planks walk out. Nobody knows where the sixth one went."},
{id:"paper",biomeId:"plains",itemId:"paper",name:"Paper",category:"item",image:"./sprites/item/plains/paper.png",materials:{wood_scrap:5,sugar_cane:10},requirements:{},unique:false,flavorText:"Wood Scrap and Sugar Cane have collaborated on a rectangle. The printer industry is nervous."},
{id:"spruce_planks",biomeId:"tundra",itemId:"spruce_planks",name:"Spruce Planks",category:"item",image:"./sprites/item/tundra/spruce_planks.png",materials:{spruce_wood:6},requirements:{},unique:false,flavorText:"Six pieces of Spruce Wood become sturdy planks for cold-weather crafting."},
{id:"copper_bar",biomeId:"cave",itemId:"copper_bar",name:"Copper Bar",category:"item",image:"./sprites/item/cave/copper_bar.png",materials:{raw_copper:4,coal:5},requirements:{},unique:false,flavorText:"Copper Ore gets a hot makeover. The Furnace insists it was a professional service."},
{id:"iron_bar",biomeId:"cave",itemId:"iron_bar",name:"Iron Bar",category:"item",image:"./sprites/item/cave/iron_bar.png",materials:{raw_iron:4,coal:6},requirements:{},unique:false,flavorText:"Iron Ore enters as a dusty rock and leaves as a dependable bar. Career progression at its finest."},
{id:"lead_bar",biomeId:"cave",itemId:"lead_bar",name:"Lead Bar",category:"item",image:"./sprites/item/cave/lead_bar.png",materials:{raw_lead:4,coal:7},requirements:{},unique:false,flavorText:"Lead Ore gets refined into a bar with an impressive ability to stay exactly where you put it."},
{id:"gold_bar",biomeId:"deep_caverns",itemId:"gold_bar",name:"Gold Bar",category:"item",image:"./sprites/item/deep_caverns/gold_bar.png",materials:{raw_gold:4,coal:8},requirements:{},unique:false,flavorText:"Gold Ore gets the luxury treatment. The Furnace charges extra for the imaginary velvet rope."},
{id:"tungsten_bar",biomeId:"deep_caverns",itemId:"tungsten_bar",name:"Tungsten Bar",category:"item",image:"./sprites/item/deep_caverns/tungsten_bar.png",materials:{raw_tungsten:4,coal:8},requirements:{},unique:false,flavorText:"Tungsten gets refined into a bar that could probably hold the whole workshop together."},
{id:"nickel_ingot",biomeId:"jungle",itemId:"nickel_ingot",name:"Nickel Ingot",category:"item",image:"./sprites/item/jungle/nickel_ingot.png",materials:{raw_nickel:4,peat:4},requirements:{},unique:false,flavorText:"Raw Nickel is heated until it stops being raw and starts acting like an ingot."},
{id:"nickel_rod",biomeId:"jungle",itemId:"nickel_rod",name:"Nickel Rod",category:"item",image:"./sprites/item/jungle/nickel_rod.png",materials:{nickel_ingot:2},requirements:{},unique:false,flavorText:"Two Nickel Ingots become a rod. Straight lines: now available in Jungle crafting."},
{id:"titanium_bar",biomeId:"jungle",itemId:"titanium_bar",name:"Titanium Bar",category:"item",image:"./sprites/item/jungle/titanium_bar.png",materials:{raw_titanium:4,peat:4},requirements:{},unique:false,flavorText:"Raw Titanium meets Peat and leaves the Furnace with a new level of confidence."},
{id:"cupronickel_ingot",biomeId:"jungle",itemId:"cupronickel_ingot",name:"Cupronickel Ingot",category:"item",image:"./sprites/item/jungle/cupronickel_ingot.png",materials:{raw_copper:2,nickel_rod:2,petrol_can:2},requirements:{},unique:false,flavorText:"Copper and Nickel combine into an alloy. Their group project actually received a passing grade."},
{id:"invar_plate",biomeId:"jungle",itemId:"invar_plate",name:"Invar Plate",category:"item",image:"./sprites/item/jungle/invar_plate.png",materials:{raw_iron:2,nickel_ingot:2,petrol_can:2},requirements:{},unique:false,flavorText:"Iron and Nickel become a plate tough enough to survive the Jungle's workplace culture."},
{id:"pearl",biomeId:"ocean",itemId:"pearl",name:"Pearl",category:"item",image:"./sprites/item/ocean/sea_pearl.png",materials:{sea_sand:1,prismarine_crystal:1},requirements:{},unique:false,flavorText:"Sea Sand and Prismarine Crystal collaborate to produce an ocean-approved shiny thing."},
{id:"sulfer_dust",biomeId:"lava_fields",itemId:"sulfer_dust",name:"Sulfer Dust",category:"item",image:"./sprites/item/lava_fields/sulfer_dust.png",materials:{brimstone:3,tuff_rock:1},requirements:{},unique:false,flavorText:"Brimstone and Tuff Rock are ground together. The result smells like the Volcano's kitchen."}
].map(freezeRecipe);
const tools = [
{id:"sharp_stone",biomeId:"plains",itemId:"sharp_stone",name:"Sharp Stone",category:"tool",image:"./sprites/tool/plains/sharp_stone.png",materials:{cobble_rock:2},requirements:{},unique:true,flavorText:"One rock meets another rock. The second rock leaves with a sharper personality."},
{id:"wood_pick",biomeId:"plains",itemId:"oak_pick",name:"Wood Pick",category:"tool",image:"./sprites/tool/plains/oak_pick.png",materials:{oak_planks:2,item_grass:3},requirements:{},unique:true,flavorText:"A wooden Pick for the beginning of a very long relationship with rocks. Set expectations accordingly."},
{id:"rock_pick",biomeId:"plains",itemId:"rock_pick",name:"Rock Pick",category:"tool",image:"./sprites/tool/plains/rock_pick.png",materials:{oak_planks:1,cobble_rock:6,item_grass:3},requirements:{},unique:true,flavorText:"More rock, less optimism. A dependable upgrade for your growing collection of geological enemies."},
{id:"emerald_pick",biomeId:"plains",itemId:"emerald_pick",name:"Emerald Pick",category:"tool",image:"./sprites/tool/plains/emerald_pick.png",materials:{oak_planks:1,emerald:6,item_grass:5},requirements:{},unique:true,flavorText:"The Emerald Pick is so shiny that the rocks briefly forget they are supposed to be mined."},
{id:"reinforced_emerald_pick",biomeId:"plains",itemId:"reinforced_emerald_pick",name:"Reinforced Emerald Pick",category:"tool",image:"./sprites/tool/plains/reinforced_emerald_pick.png",materials:{oak_planks:2,emerald:8,brick:6},requirements:{},unique:true,flavorText:"An Emerald Pick reinforced for heavier mining and double drops."},
{id:"ice_pick",biomeId:"tundra",itemId:"ice_pick",name:"Ice Pick",category:"tool",image:"./sprites/tool/tundra/ice_pick.png",materials:{ice_shard:12,spruce_wood:6,item_grass:5},requirements:{},unique:true,flavorText:"A frozen tool with one mission: remind Ice Blocks that resistance is optional."},
{id:"sapphire_pick",biomeId:"tundra",itemId:"sapphire_pick",name:"Sapphire Pick",category:"tool",image:"./sprites/tool/tundra/sapphire_pick.png",materials:{sapphire:6,spruce_wood:12},requirements:{},unique:true,flavorText:"Sapphire adds a little elegance to the cold. The Tundra has never looked so overqualified."},
{id:"shovel",biomeId:"tundra",itemId:"shovel",name:"Shovel",category:"tool",image:"./sprites/tool/tundra/shovel.png",materials:{spruce_wood:4,brick:4},requirements:{},unique:true,flavorText:"A practical Shovel that clears Berry Bushes and Snow instantly."},
{id:"permafrost_pick",biomeId:"tundra",itemId:"permafrost_pick",name:"Permafrost Pick",category:"tool",image:"./sprites/tool/tundra/permafrost_pick.png",materials:{frozen_cobble_rock:6,permafrost_shards:12,permafrost_core:4,cthonic_ice_shards:1},requirements:{},unique:true,flavorText:"An ancient ice Pick capable of breaking every Tundra block instantly."},
{id:"stone_pick",biomeId:"cave",itemId:"stone_pick",name:"Stone Pick",category:"tool",image:"./sprites/tool/cave/stone_pick.png",materials:{spruce_wood:4,stone_item:8},requirements:{},unique:true,flavorText:"A stone head on a wooden handle. Cave mining has officially entered its practical era."},
{id:"copper_pick",biomeId:"cave",itemId:"copper_pick",name:"Copper Pick",category:"tool",image:"./sprites/tool/cave/copper_pick.png",materials:{spruce_wood:4,copper_bar:8},requirements:{},unique:true,flavorText:"Copper brings a warmer tone to the Cave and a colder outlook for the ore."},
{id:"iron_pick",biomeId:"cave",itemId:"iron_pick",name:"Iron Pick",category:"tool",image:"./sprites/tool/cave/iron_pick.png",materials:{spruce_wood:6,iron_bar:8},requirements:{},unique:true,flavorText:"Iron is dependable, sturdy, and ready to clock in for another shift underground."},
{id:"lead_pick",biomeId:"cave",itemId:"lead_pick",name:"Lead Pick",category:"tool",image:"./sprites/tool/cave/lead_pick.png",materials:{spruce_planks:2,lead_bar:6},requirements:{},unique:true,flavorText:"A heavy Lead Pick with damage just above Iron."},
{id:"steel_pick",biomeId:"cave",itemId:"steel_pick",name:"Steel Pick",category:"tool",image:"./sprites/tool/cave/steel_pick.png",materials:{spruce_planks:4,steel_bar:6},requirements:{},unique:true,flavorText:"A Steel Pick stronger than Lead but below Gold."},
{id:"gold_pick",biomeId:"deep_caverns",itemId:"gold_pick",name:"Gold Pick",category:"tool",image:"./sprites/tool/deep_caverns/gold_pick.png",materials:{deepslate_item:6,gold_bar:6},requirements:{},unique:true,flavorText:"A golden Pick for the depths. It insists that the other tools use its proper title."},
{id:"tungsten_pick",biomeId:"deep_caverns",itemId:"tungsten_pick",name:"Tungsten Pick",category:"tool",image:"./sprites/tool/deep_caverns/tungsten_pick.png",materials:{deepslate_item:6,tungsten_bar:8},requirements:{},unique:true,flavorText:"A tungsten workhorse built for a mountain of resources and an unreasonable amount of overtime."},
{id:"diamond_pick",biomeId:"deep_caverns",itemId:"diamond_pick",name:"Diamond Pick",category:"tool",image:"./sprites/tool/deep_caverns/diamond_pick.png",materials:{deepslate_item:6,diamond:12},requirements:{},unique:true,flavorText:"A diamond Pick with expensive taste and a very direct relationship with Diamond Ore."},
{id:"cactus_pick",biomeId:"desert",itemId:"cactus_pick",name:"Cactus Pick",category:"tool",image:"./sprites/tool/desert/cactus_pick.png",materials:{deepslate_item:12,item_cactus:8},requirements:{},unique:true,flavorText:"A cactus Pick. Every handshake is now a safety briefing."},
{id:"sand_pick",biomeId:"desert",itemId:"sand_pick",name:"Sand Pick",category:"tool",image:"./sprites/tool/desert/sand_pick.png",materials:{deepslate_item:12,item_sand:8,sand_pebble:4,ancient_inscription:2},requirements:{},unique:true,flavorText:"A Desert relic-shaped Pick. Archaeologists are unsure whether it is a tool or an elaborate prank."},
{id:"topaz_pick",biomeId:"desert",itemId:"topaz_pick",name:"Topaz Pick",category:"tool",image:"./sprites/tool/desert/topaz_pick.png",materials:{deepslate_item:12,ancient_inscription:4,topaz:8},requirements:{},unique:true,flavorText:"A Topaz Pick that sparkles more than the Desert needs, but the rocks are impressed."},
{id:"nickel_alloy_pick",biomeId:"jungle",itemId:"nickel_alloy_pick",name:"Nickel Alloy Pick",category:"tool",image:"./sprites/tool/jungle/nickel_alloy_pick.png",materials:{deepslate_item:12,cupronickel_ingot:3,invar_plate:3},requirements:{},unique:true,flavorText:"Nickel Alloy brings balance to the Jungle. The vines have agreed to stop filing complaints."},
{id:"jade_pick",biomeId:"jungle",itemId:"jade_pick",name:"Jade Pick",category:"tool",image:"./sprites/tool/jungle/jade_pick.png",materials:{deepslate_item:12,jade:12},requirements:{},unique:true,flavorText:"A Jade Pick, polished enough for a museum and sturdy enough to avoid becoming an exhibit."},
{id:"titanium_pick",biomeId:"jungle",itemId:"titanium_pick",name:"Titanium Pick",category:"tool",image:"./sprites/tool/jungle/titanium_pick.png",materials:{deepslate_item:12,titanium_bar:8,manganese:4},requirements:{},unique:true,flavorText:"A Titanium Pick with a lightweight attitude and a heavy workload."},
{id:"prismarine_pick",biomeId:"ocean",itemId:"prismarine_pick",name:"Prismarine Pick",category:"tool",image:"./sprites/tool/ocean/prismarine_pick.png",materials:{sea_rock:6,prismarine_crystal:6,cobalt_ingot:2,pearl:6},requirements:{},unique:true,flavorText:"Prismarine turns this Pick into an underwater showpiece. Fish are not eligible to review it."},
{id:"sodium_pick",biomeId:"ocean",itemId:"sodium_pick",name:"Sodium Pick",category:"tool",image:"./sprites/tool/ocean/sodium_pick.png",materials:{sea_rock:8,chromium_plate:2,sodium:8},requirements:{},unique:true,flavorText:"A Sodium Pick with a reactive edge. Do not ask it to calm down."},
{id:"aquamarine_pick",biomeId:"ocean",itemId:"aquamarine_pick",name:"Aquamarine Pick",category:"tool",image:"./sprites/tool/ocean/aquamarine_pick.png",materials:{sea_rock:8,pearl:4,aquamarine:12},requirements:{},unique:true,flavorText:"An Aquamarine Pick that looks like the ocean designed its own mining equipment."},
{id:"chromarine_pick",biomeId:"ocean",itemId:"chromarine_pick",name:"Chromarine Pick",category:"tool",image:"./sprites/tool/ocean/chromarine_pick.png",materials:{sea_rock:10,aquamarine:4,chromarine_ingot:8,abyssalite_plate:6},requirements:{},unique:true,flavorText:"Chromarine gives this Pick a deep-sea glow and a suspiciously confident expression."},
{id:"tuff_pick",biomeId:"lava_fields",itemId:"tuff_pick",name:"Tuff Pick",category:"tool",image:"./sprites/tool/lava_fields/tuff_pick.png",materials:{titanium_bar:6,tuff_rock:10},requirements:{},unique:true,flavorText:"Tuff makes a volcanic Pick for blocks that have confused toughness with a personality."},
{id:"rose_quartz_pick",biomeId:"lava_fields",itemId:"rose_quartz_pick",name:"Rose Quartz Pick",category:"tool",image:"./sprites/tool/lava_fields/rose_quartz_pick.png",materials:{titanium_bar:8,rose_quartz:6},requirements:{},unique:true,flavorText:"A Rose Quartz Pick: proof that a tool can look lovely and still mean business."},
{id:"cinnabar_pick",biomeId:"lava_fields",itemId:"cinnabar_pick",name:"Cinnabar Pick",category:"tool",image:"./sprites/tool/lava_fields/cinnabar_pick.png",materials:{titanium_bar:10,cinnabar_crystal:8},requirements:{},unique:true,flavorText:"Cinnabar gives this Pick a red-hot look. The Volcano approves; the safety inspector does not."},
{id:"obsidian_pick",biomeId:"lava_fields",itemId:"obsidian_pick",name:"Obsidian Pick",category:"tool",image:"./sprites/tool/lava_fields/obsidian_pick.png",materials:{titanium_bar:10,obsidian_shards:8},requirements:{},unique:true,flavorText:"An Obsidian Pick forged for the Volcano's toughest work. It considers other rocks warm-up exercises."}
].map(freezeRecipe);
const artifacts = [
{id:"wood_bucket",biomeId:"plains",itemId:"wood_bucket",name:"Wood Bucket",category:"artifact",image:"./sprites/artifact/wood_bucket.png",materials:{oak_planks:13,item_grass:16},requirements:{},unique:true,flavorText:"A wooden bucket with a surprisingly serious liquid-collection career. Do not use it as a hat."},
{id:"rock_hopper",biomeId:"plains",itemId:"rock_hopper",name:"Rock Hopper",category:"artifact",image:"./sprites/artifact/rock_hopper.png",materials:{oak_planks:7,cobble_rock:70},requirements:{},unique:true,flavorText:"An automatic floor-cleaning assistant. It collects dropped loot so you can focus on making more of it."},
{id:"picking_gloves",biomeId:"plains",itemId:"picking_gloves",name:"Picking Gloves",category:"artifact",image:"./sprites/artifact/picking_gloves.png",materials:{item_grass:128,oak_planks:4,cobble_rock:4,emerald:8},requirements:{},unique:true,flavorText:"Instantly breaks a targeted block for miners whose patience bar has reached zero. Point, click, geological problem gone."},
{id:"omnidraw_syringe",biomeId:"deep_caverns",itemId:"omnidraw_syringe",name:"Omnidraw Syringe",category:"artifact",image:"./sprites/artifact/omnidraw_syringe.png",materials:{iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8},requirements:{},unique:true,flavorText:"A precision liquid extractor. It looks medical, but the patient is usually a puddle."},
{id:"dynamite",biomeId:"lava_fields",itemId:"dynamite",name:"Dynamite",category:"artifact",image:"./sprites/artifact/dynamite.png",materials:{iron_bar:10,tuff_rock:50,cinnabar_crystal:40,sulfer_dust:16},requirements:{},unique:true,flavorText:"Ten blocks are about to have a very short meeting with the floor. Please stand clear."},
{id:"emerald_pendant",biomeId:"plains",itemId:"emerald_pendant",name:"Emerald Pendant",category:"artifact",image:"./sprites/artifact/emerald_pendant.png",materials:{emerald:10,wood_scrap:20},requirements:{},unique:true,flavorText:"Adds 15 Block Damage while equipped."},
{id:"permafrost_pendant",biomeId:"tundra",itemId:"permafrost_pendant",name:"Permafrost Pendant",category:"artifact",image:"./sprites/artifact/permafrost_pendant.png",materials:{spruce_wood:12,sapphire:6,cold_water:16},requirements:{},unique:true,flavorText:"Keeps Freezing active anywhere and overrides Furnace Warm."},
{id:"permafrost_shield",biomeId:"tundra",itemId:"permafrost_shield",name:"Permafrost Shield",category:"artifact",image:"./sprites/artifact/permafrost_shield.png",materials:{cobble_rock:24,permafrost_core:8,cthonic_ice_shards:1},requirements:{},unique:true,flavorText:"Adds 25% Block Damage while Freezing, or 50% in Tundra."},
{id:"flint_and_steel",biomeId:"cave",itemId:"flint_and_steel",name:"Flint and Steel",category:"artifact",image:"./sprites/artifact/flint_and_steel.png",materials:{flint:1,steel_bar:1},requirements:{},unique:true,flavorText:"Ignites blocks for 35% of their max HP or instantly destroys Plants. Shared 10-second cooldown."}
].map(freezeRecipe);

export const RECIPES=Object.freeze({item:Object.freeze(items),tool:Object.freeze(tools),artifact:Object.freeze(artifacts)});
const OUTPUT_TAG_BY_RECIPE_CATEGORY=Object.freeze({item:"Crafted",tool:"Tool",artifact:"Artifact"});
export function isWorkbenchRecipeTagAllowed(recipe){
  const requiredTag=OUTPUT_TAG_BY_RECIPE_CATEGORY[recipe?.category];
  const output=INVENTORY_ITEMS.find(item=>item.id===recipe?.itemId);
  return Boolean(requiredTag&&output&&hasItemTag(output,requiredTag));
}
const RECIPE_BIOME_ORDER=Object.freeze(["plains","tundra","cave","deep_caverns","desert","jungle","ocean","lava_fields"]);
export function getVisibleRecipes(category,unlockedBiomeIds,workbenchState,showCraftedRecipe=false,hideLockedBiomeRecipe=true){const unlocked=unlockedBiomeIds instanceof Set?unlockedBiomeIds:new Set(unlockedBiomeIds||[]);const recipes=(RECIPES[category]||[]).filter(recipe=>isWorkbenchRecipeTagAllowed(recipe)&&(!hideLockedBiomeRecipe||unlocked.has(recipe.biomeId||"plains"))&&(showCraftedRecipe||!((category==="tool"||category==="artifact")&&workbenchState.craftedRecipes?.has(recipe.id))));recipes.sort((a,b)=>RECIPE_BIOME_ORDER.indexOf(a.biomeId||"plains")-RECIPE_BIOME_ORDER.indexOf(b.biomeId||"plains"));return showCraftedRecipe?recipes.sort((a,b)=>Number(workbenchState.craftedRecipes?.has(a.id))-Number(workbenchState.craftedRecipes?.has(b.id))):recipes;}
export function getUncraftedToolRecipes(workbenchState,unlockedBiomeIds=new Set(["plains","tundra","cave","deep_caverns","desert","jungle","ocean","lava_fields"]),showCraftedRecipe=false,hideLockedBiomeRecipe=true){return getVisibleRecipes("tool",unlockedBiomeIds,workbenchState,showCraftedRecipe,hideLockedBiomeRecipe);}
export const CRAFTING_TABLE_COST=Object.freeze({wood_scrap:10,cobble_rock:2});
export const FURNACE_COST=Object.freeze({cobble_rock:45,coal:1});
export function createWorkbenchState(){return{unlockedStations:new Set(),craftedRecipes:new Set()};}
export function resetWorkbenchForPrestige(workbenchState, keepUnlockedStations = false) {
  return {
    ...workbenchState,
    unlockedStations: keepUnlockedStations ? new Set(workbenchState?.unlockedStations || []) : new Set(),
    craftedRecipes: new Set(),
  };
}
export function unlockCraftingTable(wb,inv){if(wb.unlockedStations.has("crafting_table"))return{success:true,workbenchState:wb,inventoryState:inv,alreadyUnlocked:true};for(const[id,n]of Object.entries(CRAFTING_TABLE_COST))if((inv.counts[id]??0)<n)return{success:false,reason:"missing-materials",workbenchState:wb,inventoryState:inv};const counts={...inv.counts};for(const[id,n]of Object.entries(CRAFTING_TABLE_COST))counts[id]-=n;return{success:true,workbenchState:{...wb,unlockedStations:new Set([...wb.unlockedStations,"crafting_table"])},inventoryState:{...inv,counts}};}
export function unlockFurnace(wb,inv){
  if(wb.unlockedStations.has("furnace"))return{success:true,workbenchState:wb,inventoryState:inv,alreadyUnlocked:true};
  for(const[id,n]of Object.entries(FURNACE_COST))if((inv.counts[id]??0)<n)return{success:false,reason:"missing-materials",workbenchState:wb,inventoryState:inv};
  const counts={...inv.counts};for(const[id,n]of Object.entries(FURNACE_COST))counts[id]-=n;
  return{success:true,workbenchState:{...wb,unlockedStations:new Set([...wb.unlockedStations,"furnace"])},inventoryState:{...inv,counts}};
}
export function getMaxCraftableCount(wb, inv, id, unlockedBiomeIds = null, materialDiscount = 0) {
  if (!wb?.unlockedStations?.has("crafting_table")) return 0;
  const recipe = Object.values(RECIPES).flat().find(entry => entry.id === id);
  if (!recipe || !isWorkbenchRecipeTagAllowed(recipe)) return 0;
  const unlocked = unlockedBiomeIds == null
    ? null
    : unlockedBiomeIds instanceof Set
      ? unlockedBiomeIds
      : new Set(unlockedBiomeIds || []);
  if (unlocked && !unlocked.has(recipe.biomeId || "plains")) return 0;
  if (recipe.unique && ((inv.counts[recipe.itemId] ?? 0) > 0 || wb.craftedRecipes?.has(recipe.id))) return 0;
  for (const [itemId, amount] of Object.entries(recipe.requirements)) {
    if ((inv.counts[itemId] ?? 0) < amount) return 0;
  }
  const discount = Math.max(0, Math.min(0.5, Number(materialDiscount) || 0));
  const materialEntries = Object.entries(recipe.materials);
  if (!materialEntries.length) return 0;
  const maxFromMaterials = Math.min(...materialEntries.map(([itemId, amount]) => {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const cost = Math.max(1, Math.ceil(amount * (1 - discount)));
    return Math.floor((inv.counts[itemId] ?? 0) / cost);
  }));
  const materialLimit = Math.max(0, Number.isFinite(maxFromMaterials) ? maxFromMaterials : 0);
  return recipe.unique ? Math.min(1, materialLimit) : materialLimit;
}

export function craftRecipe(wb, inv, id, unlockedBiomeIds = null, quantity = 1, materialDiscount = 0) {
  const failure = reason => ({ success: false, reason, workbenchState: wb, inventoryState: inv });
  if (!Number.isSafeInteger(quantity) || quantity < 1) return failure("invalid-quantity");
  if (!wb?.unlockedStations?.has("crafting_table")) return failure("station-locked");
  const recipe = Object.values(RECIPES).flat().find(entry => entry.id === id);
  if (!recipe) return failure("unknown-recipe");
  if (!isWorkbenchRecipeTagAllowed(recipe)) return failure("invalid-recipe-output-tag");
  const unlocked = unlockedBiomeIds == null
    ? null
    : unlockedBiomeIds instanceof Set
      ? unlockedBiomeIds
      : new Set(unlockedBiomeIds || []);
  if (unlocked && !unlocked.has(recipe.biomeId || "plains")) return failure("biome-locked");
  if (recipe.unique && (quantity !== 1 || (inv.counts[recipe.itemId] ?? 0) > 0 || wb.craftedRecipes?.has(recipe.id))) {
    return failure(quantity === 1 ? "already-owned" : "invalid-quantity");
  }
  for (const [itemId, amount] of Object.entries(recipe.requirements)) {
    if ((inv.counts[itemId] ?? 0) < amount) return failure("missing-requirements");
  }
  const discount = Math.max(0, Math.min(0.5, Number(materialDiscount) || 0));
  const discountedMaterials = Object.entries(recipe.materials).map(([itemId, amount]) => [itemId, Math.max(1, Math.ceil(amount * (1 - discount)))]);
  for (const [itemId, amount] of discountedMaterials) {
    if ((inv.counts[itemId] ?? 0) < amount * quantity) return failure("missing-materials");
  }
  const counts = { ...inv.counts };
  for (const [itemId, amount] of discountedMaterials) counts[itemId] -= amount * quantity;
  counts[recipe.itemId] = recipe.unique ? 1 : (counts[recipe.itemId] ?? 0) + quantity;
  return {
    success: true,
    recipe,
    item: { name: recipe.name, category: recipe.category },
    itemId: recipe.itemId,
    quantity,
    workbenchState: { ...wb, craftedRecipes: recipe.unique ? new Set([...wb.craftedRecipes, recipe.id]) : wb.craftedRecipes },
    inventoryState: { ...inv, counts },
  };
}
