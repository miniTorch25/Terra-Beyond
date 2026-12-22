const freezeRecipe = (recipe) => Object.freeze({ ...recipe, materials: Object.freeze({ ...recipe.materials }), requirements: Object.freeze({ ...recipe.requirements }) });
const items = [
{id:"oak_planks",biomeId:"plains",itemId:"oak_planks",name:"Oak Planks",category:"item",image:"./sprites/item/plains/oak_planks.png",materials:{wood_scrap:5},requirements:{},unique:false,flavorText:"Five pieces of Wood Scrap shaped into a usable Oak Plank."},
{id:"paper",biomeId:"plains",itemId:"paper",name:"Paper",category:"item",image:"./sprites/item/plains/paper.png",materials:{wood_scrap:5,sugar_cane:10},requirements:{},unique:false,flavorText:"Paper made from Wood Scrap and Sugar Cane."},
{id:"copper_bar",biomeId:"cave",itemId:"copper_bar",name:"Copper Bar",category:"item",image:"./sprites/item/cave/copper_bar.png",materials:{raw_copper:4,coal:5},requirements:{},unique:false,flavorText:"Copper refined through a resource-intensive Crafting Table process."},
{id:"iron_bar",biomeId:"cave",itemId:"iron_bar",name:"Iron Bar",category:"item",image:"./sprites/item/cave/iron_bar.png",materials:{raw_iron:4,coal:6},requirements:{},unique:false,flavorText:"Iron refined through a resource-intensive Crafting Table process."},
{id:"lead_bar",biomeId:"cave",itemId:"lead_bar",name:"Lead Bar",category:"item",image:"./sprites/item/cave/lead_bar.png",materials:{raw_lead:4,coal:7},requirements:{},unique:false,flavorText:"Lead refined through a resource-intensive Crafting Table process."},
{id:"gold_bar",biomeId:"deep_caverns",itemId:"gold_bar",name:"Gold Bar",category:"item",image:"./sprites/item/deep_caverns/gold_bar.png",materials:{raw_gold:4,coal:8},requirements:{},unique:false,flavorText:"Gold refined through a resource-intensive Crafting Table process."},
{id:"tungsten_bar",biomeId:"deep_caverns",itemId:"tungsten_bar",name:"Tungsten Bar",category:"item",image:"./sprites/item/deep_caverns/tungsten_bar.png",materials:{raw_tungsten:4,coal:8},requirements:{},unique:false,flavorText:"Tungsten refined through a resource-intensive Crafting Table process."},
{id:"nickel_ingot",biomeId:"jungle",itemId:"nickel_ingot",name:"Nickel Ingot",category:"item",image:"./sprites/item/jungle/nickel_ingot.png",materials:{raw_nickel:4,peat:4},requirements:{},unique:false,flavorText:"Nickel refined with dense peat fuel."},
{id:"nickel_rod",biomeId:"jungle",itemId:"nickel_rod",name:"Nickel Rod",category:"item",image:"./sprites/item/jungle/nickel_rod.png",materials:{nickel_ingot:2},requirements:{},unique:false,flavorText:"A shaped nickel rod prepared for stronger alloy equipment."},
{id:"titanium_bar",biomeId:"jungle",itemId:"titanium_bar",name:"Titanium Bar",category:"item",image:"./sprites/item/jungle/titanium_bar.png",materials:{raw_titanium:4,peat:4},requirements:{},unique:false,flavorText:"Titanium refined with dense peat fuel."},
{id:"cupronickel_ingot",biomeId:"jungle",itemId:"cupronickel_ingot",name:"Cupronickel Ingot",category:"item",image:"./sprites/item/jungle/cupronickel_ingot.png",materials:{raw_copper:2,nickel_rod:2,petrol_can:2},requirements:{},unique:false,flavorText:"A copper-nickel alloy made using a Petrol Can."},
{id:"invar_plate",biomeId:"jungle",itemId:"invar_plate",name:"Invar Plate",category:"item",image:"./sprites/item/jungle/invar_plate.png",materials:{raw_iron:2,nickel_ingot:2,petrol_can:2},requirements:{},unique:false,flavorText:"A durable iron-nickel plate produced using a Petrol Can."},
{id:"pearl",biomeId:"ocean",itemId:"pearl",name:"Pearl",category:"item",image:"./sprites/item/ocean/sea_pearl.png",materials:{sea_sand:1,prismarine_crystal:1},requirements:{},unique:false,flavorText:"A polished pearl formed from Sea Sand and Prismarine Crystal."},
{id:"sulfer_dust",biomeId:"lava_fields",itemId:"sulfer_dust",name:"Sulfer Dust",category:"item",image:"./sprites/item/lava_fields/sulfer_dust.png",materials:{brimstone:3,tuff_rock:1},requirements:{},unique:false,flavorText:"A fine volcanic powder made by combining Brimstone and Tuff Rock."}
].map(freezeRecipe);
const tools = [
{id:"sharp_stone",biomeId:"plains",itemId:"sharp_stone",name:"Sharp Stone",category:"tool",image:"./sprites/tool/plains/sharp_stone.png",materials:{cobble_rock:2},requirements:{},unique:true,flavorText:"Use a stone to chip away at another stone to obtain: a sharper stone."},
{id:"wood_pick",biomeId:"plains",itemId:"oak_pick",name:"Wood Pick",category:"tool",image:"./sprites/tool/plains/oak_pick.png",materials:{oak_planks:2,item_grass:3},requirements:{sharp_stone:1},unique:true,flavorText:"A wooden pick. It is mostly wood, with a little bit of ambition."},
{id:"rock_pick",biomeId:"plains",itemId:"rock_pick",name:"Rock Pick",category:"tool",image:"./sprites/tool/plains/rock_pick.png",materials:{oak_planks:1,cobble_rock:6,item_grass:3},requirements:{oak_pick:1},unique:true,flavorText:"More rock means more pick. That is how geology works, probably."},
{id:"emerald_pick",biomeId:"plains",itemId:"emerald_pick",name:"Emerald Pick",category:"tool",image:"./sprites/tool/plains/emerald_pick.png",materials:{oak_planks:1,emerald:6,item_grass:5},requirements:{rock_pick:1},unique:true,flavorText:"So shiny that the ore might ask you for an autograph."},
{id:"ice_pick",biomeId:"tundra",itemId:"ice_pick",name:"Ice Pick",category:"tool",image:"./sprites/tool/tundra/ice_pick.png",materials:{ice_shard:12,spruce_wood:6,item_grass:12},requirements:{},unique:true,flavorText:"A cold-forged pick made to shatter solid ice."},
{id:"sapphire_pick",biomeId:"tundra",itemId:"sapphire_pick",name:"Sapphire Pick",category:"tool",image:"./sprites/tool/tundra/sapphire_pick.png",materials:{sapphire:24,spruce_wood:12},requirements:{ice_pick:1},unique:true,flavorText:"A powerful sapphire pick forged for the frozen depths."},
{id:"stone_pick",biomeId:"cave",itemId:"stone_pick",name:"Stone Pick",category:"tool",image:"./sprites/tool/cave/stone_pick.png",materials:{spruce_wood:2,stone_item:8},requirements:{sapphire_pick:1},unique:true,flavorText:"A sturdy stone head mounted on a spruce handle. The first step into the Cave."},
{id:"copper_pick",biomeId:"cave",itemId:"copper_pick",name:"Copper Pick",category:"tool",image:"./sprites/tool/cave/copper_pick.png",materials:{spruce_wood:2,copper_bar:10},requirements:{stone_pick:1},unique:true,flavorText:"A copper-headed pick for tougher underground deposits."},
{id:"iron_pick",biomeId:"cave",itemId:"iron_pick",name:"Iron Pick",category:"tool",image:"./sprites/tool/cave/iron_pick.png",materials:{spruce_wood:2,iron_bar:12},requirements:{copper_pick:1},unique:true,flavorText:"A dependable iron pick forged for the deeper parts of the Cave."},
{id:"gold_pick",biomeId:"deep_caverns",itemId:"gold_pick",name:"Gold Pick",category:"tool",image:"./sprites/tool/deep_caverns/gold_pick.png",materials:{deepslate_item:4,gold_bar:16},requirements:{},unique:true,flavorText:"A golden head mounted on dense Deepslate, made for the Deep Caverns."},
{id:"tungsten_pick",biomeId:"deep_caverns",itemId:"tungsten_pick",name:"Tungsten Pick",category:"tool",image:"./sprites/tool/deep_caverns/tungsten_pick.png",materials:{deepslate_item:4,tungsten_bar:20},requirements:{},unique:true,flavorText:"A costly tungsten pick whose improved yields reward long-term mining."},
{id:"diamond_pick",biomeId:"deep_caverns",itemId:"diamond_pick",name:"Diamond Pick",category:"tool",image:"./sprites/tool/deep_caverns/diamond_pick.png",materials:{deepslate_item:4,diamond:8},requirements:{},unique:true,flavorText:"A diamond-headed pick built for the rarest deposits in the Deep Caverns."},
{id:"cactus_pick",biomeId:"desert",itemId:"cactus_pick",name:"Cactus Pick",category:"tool",image:"./sprites/tool/desert/cactus_pick.png",materials:{deepslate_item:6,item_cactus:26},requirements:{},unique:true,flavorText:"A prickly pick crafted from resilient desert cactus."},
{id:"sand_pick",biomeId:"desert",itemId:"sand_pick",name:"Sand Pick",category:"tool",image:"./sprites/tool/desert/sand_pick.png",materials:{deepslate_item:6,item_sand:6,sand_pebble:6,ancient_inscription:1},requirements:{},unique:true,flavorText:"A relic-inspired pick shaped from the materials of the Desert."},
{id:"topaz_pick",biomeId:"desert",itemId:"topaz_pick",name:"Topaz Pick",category:"tool",image:"./sprites/tool/desert/topaz_pick.png",materials:{deepslate_item:6,topaz:12},requirements:{},unique:true,flavorText:"A powerful pick crowned with a brilliant Topaz."},
{id:"nickel_alloy_pick",biomeId:"jungle",itemId:"nickel_alloy_pick",name:"Nickel Alloy Pick",category:"tool",image:"./sprites/nickel_alloy_pick.png",materials:{deepslate_item:12,cupronickel_ingot:8,invar_plate:8},requirements:{},unique:true,flavorText:"A balanced alloy pick made for the dense blocks of the Jungle."},
{id:"jade_pick",biomeId:"jungle",itemId:"jade_pick",name:"Jade Pick",category:"tool",image:"./sprites/jade_pick.png",materials:{deepslate_item:12,jade:24},requirements:{},unique:true,flavorText:"A strong green-gem pick built for deep Jungle deposits."},
{id:"titanium_pick",biomeId:"jungle",itemId:"titanium_pick",name:"Titanium Pick",category:"tool",image:"./sprites/titanium_pick.png",materials:{deepslate_item:14,titanium_bar:16,manganese:8},requirements:{},unique:true,flavorText:"A high-strength titanium pick forged for the hardest Jungle blocks."},
{id:"prismarine_pick",biomeId:"ocean",itemId:"prismarine_pick",name:"Prismarine Pick",category:"tool",image:"./sprites/tool/ocean/prismarine_pick.png",materials:{sea_rock:12,prismarine_crystal:24,pearl:12},requirements:{},unique:true,flavorText:"A Prismarine-headed pick with 60 Block Dmg."},
{id:"sodium_pick",biomeId:"ocean",itemId:"sodium_pick",name:"Sodium Pick",category:"tool",image:"./sprites/tool/ocean/sodium_pick.png",materials:{sea_rock:14,sodium:38},requirements:{},unique:true,flavorText:"A mineral pick with 70 Block Dmg."},
{id:"aquamarine_pick",biomeId:"ocean",itemId:"aquamarine_pick",name:"Aquamarine Pick",category:"tool",image:"./sprites/tool/ocean/aquamarine_pick.png",materials:{sea_rock:16,aquamarine:40},requirements:{},unique:true,flavorText:"A gemstone pick with 80 Block Dmg."},
{id:"chromarine_pick",biomeId:"ocean",itemId:"chromarine_pick",name:"Chromarine Pick",category:"tool",image:"./sprites/tool/ocean/chromarine_pick.png",materials:{sea_rock:18,chromarine_ingot:40,abyssalite_plate:8},requirements:{},unique:true,flavorText:"The strongest Sunken Sea pick, delivering 100 Block Dmg."},
{id:"tuff_pick",biomeId:"lava_fields",itemId:"tuff_pick",name:"Tuff Pick",category:"tool",image:"./sprites/tool/lava_fields/tuff_pick.png",materials:{deepslate_item:6,titanium_bar:6,sea_rock:6,tuff_rock:50},requirements:{},unique:true,flavorText:"A volcanic pick with 110 Block Dmg."},
{id:"rose_quartz_pick",biomeId:"lava_fields",itemId:"rose_quartz_pick",name:"Rose Quartz Pick",category:"tool",image:"./sprites/tool/lava_fields/rose_quartz_pick.png",materials:{deepslate_item:7,titanium_bar:6,sea_rock:6,rose_quartz:16},requirements:{},unique:true,flavorText:"A crystalline pick with 120 Block Dmg."},
{id:"cinnabar_pick",biomeId:"lava_fields",itemId:"cinnabar_pick",name:"Cinnabar Pick",category:"tool",image:"./sprites/tool/lava_fields/cinnabar_pick.png",materials:{deepslate_item:8,titanium_bar:7,sea_rock:6,cinnabar_crystal:24},requirements:{},unique:true,flavorText:"A Cinnabar-headed pick with 130 Block Dmg."},
{id:"obsidian_pick",biomeId:"lava_fields",itemId:"obsidian_pick",name:"Obsidian Pick",category:"tool",image:"./sprites/tool/lava_fields/obsidian_pick.png",materials:{deepslate_item:8,titanium_bar:8,sea_rock:7,obsidian_shards:14},requirements:{},unique:true,flavorText:"The strongest Volcano pick, delivering 140 Block Dmg."}
].map(freezeRecipe);
const artifacts = [
{id:"wood_bucket",biomeId:"plains",itemId:"wood_bucket",name:"Wood Bucket",category:"artifact",image:"./sprites/artifact/wood_bucket.png",materials:{oak_planks:13,item_grass:16},requirements:{},unique:true,flavorText:"A simple wooden bucket that collects 1–4 units of liquid and recharges after 10 seconds."},
{id:"rock_hopper",biomeId:"plains",itemId:"rock_hopper",name:"Rock Hopper",category:"artifact",image:"./sprites/artifact/rock_hopper.png",materials:{oak_planks:7,cobble_rock:70},requirements:{},unique:true,flavorText:"An automatic collector that retrieves world drops before they disappear and immediately gathers transformed drops."},
{id:"picking_gloves",biomeId:"plains",itemId:"picking_gloves",name:"Picking Gloves",category:"artifact",image:"./sprites/artifact/picking_gloves.png",materials:{item_grass:128,oak_planks:4,cobble_rock:4,emerald:8},requirements:{},unique:true,flavorText:"A sturdy pair of gloves that can instantly break a block. Holds five uses before recharging."},
{id:"omnidraw_syringe",biomeId:"deep_caverns",itemId:"omnidraw_syringe",name:"Omnidraw Syringe",category:"artifact",image:"./sprites/artifact/omnidraw_syringe.png",materials:{iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8},requirements:{},unique:true,flavorText:"A precision extraction artifact built to draw liquid from natural sources."},
{id:"dynamite",biomeId:"lava_fields",itemId:"dynamite",name:"Dynamite",category:"artifact",image:"./sprites/artifact/dynamite.png",materials:{iron_bar:10,tuff_rock:50,cinnabar_crystal:40,sulfer_dust:16},requirements:{},unique:true,flavorText:"An explosive Artifact that destroys 10 blocks per use. Holds 10 uses before a 90-second recharge."}
].map(freezeRecipe);
export const RECIPES=Object.freeze({item:Object.freeze(items),tool:Object.freeze(tools),artifact:Object.freeze(artifacts)});
export function getVisibleRecipes(category,unlockedBiomeIds,workbenchState,showCraftedRecipe=false,hideLockedBiomeRecipe=true){const unlocked=unlockedBiomeIds instanceof Set?unlockedBiomeIds:new Set(unlockedBiomeIds||[]);const recipes=(RECIPES[category]||[]).filter(recipe=>(!hideLockedBiomeRecipe||unlocked.has(recipe.biomeId||"plains"))&&(showCraftedRecipe||!((category==="tool"||category==="artifact")&&workbenchState.craftedRecipes?.has(recipe.id))));return showCraftedRecipe?recipes.sort((a,b)=>Number(workbenchState.craftedRecipes?.has(a.id))-Number(workbenchState.craftedRecipes?.has(b.id))):recipes;}
export function getUncraftedToolRecipes(workbenchState,unlockedBiomeIds=new Set(["plains","tundra","cave","deep_caverns","desert","jungle","ocean","lava_fields"]),showCraftedRecipe=false,hideLockedBiomeRecipe=true){return getVisibleRecipes("tool",unlockedBiomeIds,workbenchState,showCraftedRecipe,hideLockedBiomeRecipe);}
export const CRAFTING_TABLE_COST=Object.freeze({wood_scrap:10,cobble_rock:2});
export const FURNACE_COST=Object.freeze({stone_item:10,coal:1,cobble_rock:45});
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
  if (!recipe) return 0;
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
