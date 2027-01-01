import test from"node:test";import assert from"node:assert/strict";import{createWorkbenchState,CRAFTING_TABLE_COST,FURNACE_COST,RECIPES,getUncraftedToolRecipes,getVisibleRecipes,getMaxCraftableCount,unlockCraftingTable,unlockFurnace,resetWorkbenchForPrestige,craftRecipe}from"../src/workbench.js";import{createInventoryState,addInventoryItem}from"../src/inventory-state.js";import{INVENTORY_ITEMS,PLAINS_INVENTORY}from"../src/inventory.js";
const unlocked=()=>{const w=createWorkbenchState();w.unlockedStations.add("crafting_table");return w;};const invWith=o=>{let s=createInventoryState(INVENTORY_ITEMS);for(const[k,n]of Object.entries(o))s=addInventoryItem(s,k,n);return s;};
test("Crafting Table costs 10 Wood Scrap and 2 Cobble Rock",()=>{assert.deepEqual(CRAFTING_TABLE_COST,{wood_scrap:10,cobble_rock:2});const r=unlockCraftingTable(createWorkbenchState(),invWith({wood_scrap:10,cobble_rock:2}));assert.equal(r.success,true);assert.equal(r.inventoryState.counts.wood_scrap,0);assert.equal(r.inventoryState.counts.cobble_rock,0);});
test("Furnace remains locked pending Cave Biome",()=>assert.equal(createWorkbenchState().unlockedStations.has("furnace"),false));
test("Plains inventory keeps the requested Natural and Crafted order",()=>{
 assert.deepEqual(PLAINS_INVENTORY.item.Natural.map(item=>item.id),["item_grass","pumpkin","wood_scrap","sugar_cane","clay_ball","cobble_rock","emerald","yarn_ball"]);
 assert.deepEqual(PLAINS_INVENTORY.item.Crafted.map(item=>item.id),["oak_planks","paper","brick"]);
 assert.match(PLAINS_INVENTORY.item.Natural.at(-1).origin,/Cotton Plant.*Sheep.*Coming Soon/);
});
test("Plains Crafting Table recipes make Oak Planks and Paper",()=>{
 const oak=RECIPES.item.find(recipe=>recipe.id==="oak_planks");
 const paper=RECIPES.item.find(recipe=>recipe.id==="paper");
 assert.deepEqual(oak.materials,{wood_scrap:5});
 assert.deepEqual(paper.materials,{wood_scrap:5,sugar_cane:10});
 assert.deepEqual(RECIPES.item.slice(0,2).map(recipe=>recipe.id),["oak_planks","paper"]);
 const planks=craftRecipe(unlocked(),invWith({wood_scrap:5}),"oak_planks");
 assert.equal(planks.success,true);
 assert.equal(planks.inventoryState.counts.oak_planks,1);
 const paperCraft=craftRecipe(unlocked(),invWith({wood_scrap:5,sugar_cane:10}),"paper");
 assert.equal(paperCraft.success,true);
 assert.equal(paperCraft.inventoryState.counts.paper,1);
});
test("Tool recipes and categories are defined",()=>{assert.deepEqual(Object.keys(RECIPES),["item","tool","artifact"]);assert.deepEqual(RECIPES.tool.map(r=>r.name),["Sharp Stone","Wood Pick","Rock Pick","Emerald Pick","Reinforced Emerald Pick","Ice Pick","Sapphire Pick","Shovel","Permafrost Pick","Stone Pick","Copper Pick","Iron Pick","Lead Pick","Steel Pick","Gold Pick","Tungsten Pick","Diamond Pick","Cactus Pick","Sand Pick","Topaz Pick","Nickel Alloy Pick","Jade Pick","Titanium Pick","Prismarine Pick","Sodium Pick","Aquamarine Pick","Chromarine Pick","Tuff Pick","Rose Quartz Pick","Cinnabar Pick","Obsidian Pick"]);});
test("Sharp Stone consumes two Cobble Rock",()=>{const r=craftRecipe(unlocked(),invWith({cobble_rock:2}),"sharp_stone");assert.equal(r.success,true);assert.equal(r.inventoryState.counts.cobble_rock,0);});
test("Wood Pick crafts without Sharp Stone and consumes only its recipe materials",()=>{const r=craftRecipe(unlocked(),invWith({oak_planks:2,item_grass:3}),"wood_pick");assert.equal(r.success,true);assert.equal(r.inventoryState.counts.oak_planks,0);assert.equal(r.inventoryState.counts.item_grass,0);assert.equal(r.inventoryState.counts.sharp_stone??0,0);});
test("Every Pick recipe has an empty prerequisite list",()=>{for(const recipe of RECIPES.tool.filter(entry=>entry.id.endsWith("_pick")))assert.deepEqual(recipe.requirements,{},recipe.id);});
test("Rock Pick and Emerald Pick can be crafted without preceding Picks",()=>{const rock=craftRecipe(unlocked(),invWith({oak_planks:1,cobble_rock:6,item_grass:3}),"rock_pick");assert.equal(rock.success,true);assert.equal(rock.inventoryState.counts.rock_pick,1);const emerald=craftRecipe(unlocked(),invWith({oak_planks:1,emerald:6,item_grass:5}),"emerald_pick");assert.equal(emerald.success,true);assert.equal(emerald.inventoryState.counts.emerald_pick,1);});
test("Emerald Pick consumes exactly its materials without requiring Rock Pick",()=>{const r=craftRecipe(unlocked(),invWith({oak_planks:1,emerald:6,item_grass:5}),"emerald_pick");assert.equal(r.success,true);for(const id of ["oak_planks","emerald","item_grass"])assert.equal(r.inventoryState.counts[id],0);});
test("Recipes require unlocked table and prevent duplicate unique crafts",()=>{assert.equal(craftRecipe(createWorkbenchState(),invWith({cobble_rock:2}),"sharp_stone").reason,"station-locked");assert.equal(craftRecipe(unlocked(),invWith({cobble_rock:2,sharp_stone:1}),"sharp_stone").reason,"already-owned");});

test("Crafting Table ingredient detail formats base, optional multiplier total, and owned count",async()=>{
  const {formatRecipeDetailQuantity}=await import("../src/workbench-ui.js");
  assert.equal(formatRecipeDetailQuantity(5,1,5,50,false),"5 / 50");
  assert.equal(formatRecipeDetailQuantity(5,5,25,50,true),"5 (× 5 = 25) / 50");
  assert.equal(formatRecipeDetailQuantity(12,25,300,128,true),"12 (× 25 = 300) / 128");
  assert.equal(formatRecipeDetailQuantity(5,5,25,10,false),"5 / 10");
});

test("Crafting recipe cards show material icons, requirement icons, and adaptive names",async()=>{
  const {renderRecipeCard}=await import("../src/workbench-ui.js");
  const recipe={id:"test_recipe",name:"Nickel Alloy Pick",image:"./sprites/test-result.png",flavorText:"A sample result.",materials:{wood_scrap:2},requirements:{sharp_stone:1}};
  const materials='<span class="recipe-ingredient" title="Wood Scrap ×2"><img src="./sprites/wood_scrap.png" alt="Wood Scrap"><small>×2</small></span>'+
    '<span class="recipe-ingredient" title="Grass ×3"><img src="./sprites/grass.png" alt="Grass"><small>×3</small></span>'+
    '<span class="recipe-ingredient" title="Cobble Rock ×4"><img src="./sprites/cobble_rock.png" alt="Cobble Rock"><small>×4</small></span>';
  const requirements='<span class="recipe-ingredient" title="Sharp Stone ×1"><img src="./sprites/sharp_stone.png" alt="Sharp Stone"><small>×1</small></span>';
  const readyHtml=renderRecipeCard(recipe,{can:true,status:"Ready to craft",materials,requirements,extraMaterialsCount:1,craftAmount:1});
  assert.equal((readyHtml.match(/class="recipe-result-image"/g)||[]).length,1);
  assert.ok(readyHtml.includes('src="./sprites/test-result.png"'));
  assert.ok(readyHtml.includes('class="recipe-card is-ready"'));
  assert.ok(readyHtml.includes('class="recipe-card-action"'));
  assert.ok(readyHtml.includes('data-recipe-craft="test_recipe"'));
  assert.ok(readyHtml.includes('class="recipe-card-content"'));
  assert.ok(readyHtml.includes('class="recipe-costs-row"'));
  assert.ok(!readyHtml.includes('>Materials</span>'));
  assert.equal((readyHtml.match(/class="recipe-ingredient"/g)||[]).length,4);
  assert.ok(readyHtml.includes('class="recipe-cost-label">Req:</span>'));
  assert.ok(readyHtml.indexOf('class="recipe-material-preview"')<readyHtml.indexOf('class="recipe-cost-label">Req:'));
  assert.ok(readyHtml.includes('src="./sprites/sharp_stone.png"'));
  assert.ok(readyHtml.includes('class="recipe-more-materials"'));
  assert.ok(readyHtml.includes('data-recipe-info="test_recipe"'));
  assert.ok(readyHtml.includes('>+1</button>'));
  assert.ok(readyHtml.includes('class="recipe-info-button"'));
  assert.ok(!readyHtml.includes('class="recipe-status"'));
  assert.ok(!readyHtml.includes("A sample result."));

  const longNameSize=Number(readyHtml.match(/class="recipe-card-title" style="font-size:([0-9.]+)px"/)[1]);
  const shortHtml=renderRecipeCard({...recipe,name:"Pick"},{can:true,status:"Ready to craft",materials,requirements});
  const shortNameSize=Number(shortHtml.match(/class="recipe-card-title" style="font-size:([0-9.]+)px"/)[1]);
  assert.ok(longNameSize<shortNameSize);

  const unavailableHtml=renderRecipeCard(recipe,{can:false,status:"Missing materials",materials,requirements,craftAmount:1});
  assert.ok(unavailableHtml.includes('class="recipe-card is-insufficient"'));
  assert.ok(unavailableHtml.includes('disabled aria-disabled="true"'));
  assert.ok(unavailableHtml.includes('class="recipe-info-button"'));

  const noRequirementsHtml=renderRecipeCard(recipe,{can:true,status:"Ready to craft",materials});
  assert.ok(noRequirementsHtml.includes('class="recipe-none">N/A</span>'));

  const lockedHtml=renderRecipeCard(recipe,{can:false,status:"Biome locked",materials,requirements,craftAmount:1});
  assert.ok(lockedHtml.includes('class="recipe-card is-unavailable"'));
  const craftedHtml=renderRecipeCard(recipe,{can:false,status:"Already crafted",materials,requirements,craftAmount:1});
  assert.ok(craftedHtml.includes('class="recipe-card is-unavailable"'));
});

test("Furnace costs 45 Cobble Rock and 1 Coal, without consuming Stone",()=>{
 assert.deepEqual(FURNACE_COST,{cobble_rock:45,coal:1});
 const r=unlockFurnace(createWorkbenchState(),invWith({stone_item:10,coal:1,cobble_rock:45}));
 assert.equal(r.success,true);assert.equal(r.workbenchState.unlockedStations.has("furnace"),true);
 assert.equal(r.inventoryState.counts.stone_item,10);assert.equal(r.inventoryState.counts.coal,0);assert.equal(r.inventoryState.counts.cobble_rock,0);
});
test("Furnace cannot unlock without all required Cave resources",()=>{
 const r=unlockFurnace(createWorkbenchState(),invWith({stone_item:10,coal:1,cobble_rock:44}));
 assert.equal(r.success,false);assert.equal(r.reason,"missing-materials");
 assert.equal(r.inventoryState.counts.stone_item,10);assert.equal(r.inventoryState.counts.coal,1);assert.equal(r.inventoryState.counts.cobble_rock,44);
});

test("Ice Pick recipe consumes 12 Ice Shard, 6 Spruce Wood and 5 Grass with no prerequisite",()=>{
 const recipe=RECIPES.tool.find(r=>r.id==="ice_pick");
 assert.deepEqual(recipe.materials,{ice_shard:12,spruce_wood:6,item_grass:5});
 assert.deepEqual(recipe.requirements,{});
 const r=craftRecipe(unlocked(),invWith({ice_shard:12,spruce_wood:6,item_grass:5}),"ice_pick");
 assert.equal(r.success,true);
 for(const id of ["ice_shard","spruce_wood","item_grass"])assert.equal(r.inventoryState.counts[id],0);
 assert.equal(r.inventoryState.counts.ice_pick,1);
 assert.ok(r.workbenchState.craftedRecipes.has("ice_pick"));
});
test("Sapphire Pick can be crafted without Ice Pick and consumes 6 Sapphire and 12 Spruce Wood",()=>{
 const recipe=RECIPES.tool.find(r=>r.id==="sapphire_pick");
 assert.deepEqual(recipe.materials,{sapphire:6,spruce_wood:12});
 assert.deepEqual(recipe.requirements,{});
 const r=craftRecipe(unlocked(),invWith({sapphire:6,spruce_wood:12}),"sapphire_pick");
 assert.equal(r.success,true);
 assert.equal(r.inventoryState.counts.sapphire,0);
 assert.equal(r.inventoryState.counts.spruce_wood,0);
 assert.equal(r.inventoryState.counts.ice_pick,0);
 assert.equal(r.inventoryState.counts.sapphire_pick,1);
});
test("Tool recipe list hides crafted tools immediately and never restores them after dropping",()=>{
 const initial=getUncraftedToolRecipes(unlocked());
 assert.deepEqual(initial.map(r=>r.id),RECIPES.tool.map(r=>r.id));
 const crafted=craftRecipe(unlocked(),invWith({ice_shard:12,spruce_wood:6,item_grass:5}),"ice_pick");
 assert.ok(!getUncraftedToolRecipes(crafted.workbenchState).some(r=>r.id==="ice_pick"));
 assert.ok(getUncraftedToolRecipes(crafted.workbenchState).some(r=>r.id==="sapphire_pick"));
 const dropped={...crafted.inventoryState,counts:{...crafted.inventoryState.counts,ice_pick:0}};
 assert.ok(!getUncraftedToolRecipes(crafted.workbenchState).some(r=>r.id==="ice_pick"));
 assert.equal(craftRecipe(crafted.workbenchState,dropped,"ice_pick").reason,"already-owned");
});

test("Crafting recipes stay hidden until their biome is unlocked",()=>{const wb=unlocked();const plains=getVisibleRecipes("tool",new Set(["plains"]),wb);assert.deepEqual(plains.map(r=>r.id),["sharp_stone","wood_pick","rock_pick","emerald_pick","reinforced_emerald_pick"]);const tundra=getVisibleRecipes("tool",new Set(["plains","tundra"]),wb);assert.deepEqual(tundra.map(r=>r.id),["sharp_stone","wood_pick","rock_pick","emerald_pick","reinforced_emerald_pick","ice_pick","sapphire_pick","shovel","permafrost_pick"]);});
test("Crafted tools remain hidden after their biome becomes available",()=>{const wb=unlocked();wb.craftedRecipes.add("ice_pick");const recipes=getVisibleRecipes("tool",new Set(["plains","tundra"]),wb);assert.ok(!recipes.some(r=>r.id==="ice_pick"));assert.ok(recipes.some(r=>r.id==="sapphire_pick"));});
test("Show Crafted Recipe includes completed tools after all uncrafted tools",()=>{const wb=unlocked();wb.craftedRecipes.add("ice_pick");wb.craftedRecipes.add("sharp_stone");const recipes=getVisibleRecipes("tool",new Set(["plains","tundra"]),wb,true);const crafted=recipes.filter(r=>wb.craftedRecipes.has(r.id));const uncrafted=recipes.filter(r=>!wb.craftedRecipes.has(r.id));assert.deepEqual(crafted.map(r=>r.id),["sharp_stone","ice_pick"]);assert.deepEqual(recipes.slice(-crafted.length).map(r=>r.id),crafted.map(r=>r.id));assert.ok(uncrafted.every(r=>!wb.craftedRecipes.has(r.id)));});

test("Omnidraw Syringe recipe orders Lapis Cube between Iron Bar and Tungsten Bar and consumes all materials",()=>{
 const recipe=RECIPES.artifact.find(r=>r.id==="omnidraw_syringe");
 assert.ok(recipe);
 assert.equal(recipe.biomeId,"deep_caverns");
 assert.equal(recipe.itemId,"omnidraw_syringe");
 assert.deepEqual(Object.entries(recipe.materials),[["iron_bar",25],["lead_bar",25],["deepslate_item",25],["lapis_cube",50],["tungsten_bar",50],["diamond",8]]);
 assert.deepEqual(recipe.requirements,{});
 assert.equal(recipe.unique,true);
 const missing=craftRecipe(unlocked(),invWith({iron_bar:25,lead_bar:25,deepslate_item:24,lapis_cube:50,tungsten_bar:50,diamond:8}),"omnidraw_syringe");
 assert.equal(missing.success,false);
 assert.equal(missing.reason,"missing-materials");
 const crafted=craftRecipe(unlocked(),invWith({iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8}),"omnidraw_syringe");
 assert.equal(crafted.success,true);
 for(const id of ["iron_bar","lead_bar","deepslate_item","lapis_cube","tungsten_bar","diamond"])assert.equal(crafted.inventoryState.counts[id],0);
 assert.equal(crafted.inventoryState.counts.omnidraw_syringe,1);
 assert.ok(crafted.workbenchState.craftedRecipes.has("omnidraw_syringe"));
 assert.ok(!getVisibleRecipes("artifact",new Set(["deep_caverns"]),crafted.workbenchState).some(r=>r.id==="omnidraw_syringe"));
});


test("Cave and Deep Caverns Pick recipes use the revised material costs without prerequisites",()=>{
 const recipes=Object.fromEntries(RECIPES.tool.map(recipe=>[recipe.id,recipe]));
 assert.deepEqual(recipes.stone_pick.materials,{spruce_wood:4,stone_item:8});
 assert.deepEqual(recipes.copper_pick.materials,{spruce_wood:4,copper_bar:8});
 assert.deepEqual(recipes.iron_pick.materials,{spruce_wood:6,iron_bar:8});
 assert.deepEqual(recipes.gold_pick.materials,{deepslate_item:6,gold_bar:6});
 assert.deepEqual(recipes.tungsten_pick.materials,{deepslate_item:6,tungsten_bar:8});
 assert.deepEqual(recipes.diamond_pick.materials,{deepslate_item:6,diamond:12});
 for(const id of ["stone_pick","copper_pick","iron_pick","gold_pick","tungsten_pick","diamond_pick"])assert.deepEqual(recipes[id].requirements,{},id);
});
test("Stone, Copper, and Iron Picks can be crafted independently through the Cave",()=>{
 const cases=[
  ["stone_pick",{spruce_wood:4,stone_item:8}],
  ["copper_pick",{spruce_wood:4,copper_bar:8}],
  ["iron_pick",{spruce_wood:6,iron_bar:8}],
 ];
 for(const [id,materials] of cases){
  const result=craftRecipe(unlocked(),invWith(materials),id);
  assert.equal(result.success,true,id);
  assert.equal(result.inventoryState.counts[id],1,id);
 }
});
test("Copper and Iron Picks do not require preceding Cave Picks",()=>{
 const copper=craftRecipe(unlocked(),invWith({spruce_wood:4,copper_bar:8}),"copper_pick");
 assert.equal(copper.success,true);
 const iron=craftRecipe(unlocked(),invWith({spruce_wood:6,iron_bar:8}),"iron_pick");
 assert.equal(iron.success,true);
});
test("Deep Caverns Picks can be crafted independently with their revised material costs",()=>{
 const materials={
  gold_pick:{deepslate_item:6,gold_bar:6},
  tungsten_pick:{deepslate_item:6,tungsten_bar:8},
  diamond_pick:{deepslate_item:6,diamond:12},
 };
 for(const [id,items] of Object.entries(materials)){
  const result=craftRecipe(unlocked(),invWith(items),id);
  assert.equal(result.success,true,id);
  assert.equal(result.inventoryState.counts[id],1,id);
 }
});
test("All 21 requested Pick recipes match their exact materials and have no prerequisites",()=>{
 const expected={
  ice_pick:{ice_shard:12,spruce_wood:6,item_grass:5},
  stone_pick:{spruce_wood:4,stone_item:8},
  copper_pick:{spruce_wood:4,copper_bar:8},
  iron_pick:{spruce_wood:6,iron_bar:8},
  gold_pick:{deepslate_item:6,gold_bar:6},
  tungsten_pick:{deepslate_item:6,tungsten_bar:8},
  diamond_pick:{deepslate_item:6,diamond:12},
  cactus_pick:{deepslate_item:12,item_cactus:8},
  sand_pick:{deepslate_item:12,item_sand:8,sand_pebble:4,ancient_inscription:2},
  topaz_pick:{deepslate_item:12,ancient_inscription:4,topaz:8},
  nickel_alloy_pick:{deepslate_item:12,cupronickel_ingot:3,invar_plate:3},
  jade_pick:{deepslate_item:12,jade:12},
  titanium_pick:{deepslate_item:12,titanium_bar:8,manganese:4},
  prismarine_pick:{sea_rock:6,prismarine_crystal:6,cobalt_ingot:2,pearl:6},
  sodium_pick:{sea_rock:8,chromium_plate:2,sodium:8},
  aquamarine_pick:{sea_rock:8,pearl:4,aquamarine:12},
  chromarine_pick:{sea_rock:10,aquamarine:4,chromarine_ingot:8,abyssalite_plate:6},
  tuff_pick:{titanium_bar:6,tuff_rock:10},
  rose_quartz_pick:{titanium_bar:8,rose_quartz:6},
  cinnabar_pick:{titanium_bar:10,cinnabar_crystal:8},
  obsidian_pick:{titanium_bar:10,obsidian_shards:8},
 };
 const recipes=Object.fromEntries(RECIPES.tool.map(recipe=>[recipe.id,recipe]));
 assert.equal(Object.keys(expected).length,21);
 for(const [id,materials] of Object.entries(expected)){
  assert.deepEqual(recipes[id].materials,materials,id);
  assert.deepEqual(recipes[id].requirements,{},id);
 }
});
test("Default uncrafted tool recipes include every available biome through Jungle",()=>{
 const recipes=getUncraftedToolRecipes(unlocked());
 assert.deepEqual(recipes.map(recipe=>recipe.id),RECIPES.tool.map(recipe=>recipe.id));
 assert.ok(recipes.some(recipe=>recipe.id==="gold_pick"));
 assert.ok(recipes.some(recipe=>recipe.id==="tungsten_pick"));
 assert.ok(recipes.some(recipe=>recipe.id==="diamond_pick"));
});

 
test("Nickel Rod is a repeatable Crafting Table item recipe", () => {
 const recipe = RECIPES.item.find(entry => entry.id === "nickel_rod");
 assert.ok(recipe);
 assert.equal(recipe.unique, false);
 assert.deepEqual(recipe.materials, { nickel_ingot: 2 });
 const result = craftRecipe(unlocked(), invWith({ nickel_ingot: 2 }), "nickel_rod");
 assert.equal(result.success, true);
 assert.equal(result.inventoryState.counts.nickel_ingot, 0);
 assert.equal(result.inventoryState.counts.nickel_rod, 1);
});
test("Jungle Pick recipes use the revised materials without prerequisites",()=>{
 const recipes=Object.fromEntries(RECIPES.tool.map(recipe=>[recipe.id,recipe]));
 assert.deepEqual(recipes.nickel_alloy_pick.materials,{deepslate_item:12,cupronickel_ingot:3,invar_plate:3});
 assert.deepEqual(recipes.jade_pick.materials,{deepslate_item:12,jade:12});
 assert.deepEqual(recipes.titanium_pick.materials,{deepslate_item:12,titanium_bar:8,manganese:4});
 for(const id of ["nickel_alloy_pick","jade_pick","titanium_pick"])assert.deepEqual(recipes[id].requirements,{},id);
 const unlockedJungle=getVisibleRecipes("tool",new Set(["plains","tundra","cave","deep_caverns","desert","jungle"]),unlocked());
 assert.deepEqual(unlockedJungle.slice(-3).map(recipe=>recipe.id),["nickel_alloy_pick","jade_pick","titanium_pick"]);
});
test("locked-biome recipes remain hidden by default and can be previewed when the filter is disabled", () => {
  const wb = unlocked();
  const plains = new Set(["plains"]);
  const hidden = getVisibleRecipes("tool", plains, wb);
  assert.ok(!hidden.some(recipe => recipe.id === "ice_pick"));
  const preview = getVisibleRecipes("tool", plains, wb, false, false);
  assert.ok(preview.some(recipe => recipe.id === "ice_pick"));
  assert.ok(preview.some(recipe => recipe.id === "titanium_pick"));
  assert.deepEqual(preview.slice(0, 4).map(recipe => recipe.id), ["sharp_stone", "wood_pick", "rock_pick", "emerald_pick"]);
});

test("crafting a previewed recipe is still blocked until its biome is unlocked", () => {
  const wb = unlocked();
  const inv = invWith({ ice_shard: 12, spruce_wood: 6, item_grass: 5 });
  const blocked = craftRecipe(wb, inv, "ice_pick", new Set(["plains"]));
  assert.equal(blocked.success, false);
  assert.equal(blocked.reason, "biome-locked");
  assert.equal(blocked.inventoryState.counts.ice_shard, 12);
  const allowed = craftRecipe(wb, inv, "ice_pick", new Set(["plains", "tundra"]));
  assert.equal(allowed.success, true);
});


test("Crafting Table item recipes match the requested order and material costs",()=>{
 const expected=[
  ["oak_planks",{wood_scrap:5}],
  ["paper",{wood_scrap:5,sugar_cane:10}],
  ["spruce_planks",{spruce_wood:6}],
  ["copper_bar",{raw_copper:4,coal:5}],
  ["iron_bar",{raw_iron:4,coal:6}],
  ["lead_bar",{raw_lead:4,coal:7}],
  ["gold_bar",{raw_gold:4,coal:8}],
  ["tungsten_bar",{raw_tungsten:4,coal:8}],
  ["nickel_ingot",{raw_nickel:4,peat:4}],
  ["nickel_rod",{nickel_ingot:2}],
  ["titanium_bar",{raw_titanium:4,peat:4}],
  ["cupronickel_ingot",{raw_copper:2,nickel_rod:2,petrol_can:2}],
  ["invar_plate",{raw_iron:2,nickel_ingot:2,petrol_can:2}],
  ["pearl",{sea_sand:4,prismarine_crystal:4}],
  ["sulfer_dust",{brimstone:3,tuff_rock:1}],
 ];
 assert.deepEqual(RECIPES.item.map(recipe=>recipe.id),expected.map(([id])=>id));
 for(const [id,materials] of expected){
  const recipe=RECIPES.item.find(entry=>entry.id===id);
  assert.deepEqual(recipe.materials,materials,id);
  assert.equal(recipe.unique,false,id);
 }
});

test("bulk crafting consumes all materials and adds the requested output amount atomically",()=>{
 const input=invWith({raw_copper:100,coal:60});
 assert.equal(getMaxCraftableCount(unlocked(),input,"copper_bar"),12);
 const result=craftRecipe(unlocked(),input,"copper_bar",null,5);
 assert.equal(result.success,true);
 assert.equal(result.quantity,5);
 assert.equal(result.inventoryState.counts.raw_copper,80);
 assert.equal(result.inventoryState.counts.coal,35);
 assert.equal(result.inventoryState.counts.copper_bar,5);
});

test("maximum craftable quantity uses the most limiting material",()=>{
 const input=invWith({raw_copper:100,coal:60});
 assert.equal(getMaxCraftableCount(unlocked(),input,"copper_bar"),12);
 assert.equal(getMaxCraftableCount(unlocked(),invWith({raw_copper:100,coal:9}),"copper_bar"),1);
 assert.equal(getMaxCraftableCount(unlocked(),invWith({raw_copper:100}),"copper_bar"),0);
});

test("bulk crafting refuses insufficient materials without changing inventory",()=>{
 const input=invWith({raw_copper:100,coal:60});
 const result=craftRecipe(unlocked(),input,"copper_bar",null,13);
 assert.equal(result.success,false);
 assert.equal(result.reason,"missing-materials");
 assert.equal(result.inventoryState,input);
});

test("Rock Pick can be crafted with materials alone and no previous Pick",()=>{
 const state=invWith({oak_planks:1,cobble_rock:6,item_grass:3});
 const result=craftRecipe(unlocked(),state,"rock_pick");
 assert.equal(result.success,true);
 assert.equal(result.inventoryState.counts.oak_pick,0);
 assert.equal(result.inventoryState.counts.oak_planks,0);
 assert.equal(result.inventoryState.counts.cobble_rock,0);
 assert.equal(result.inventoryState.counts.item_grass,0);
});
test("unique recipes cannot be crafted in batches",()=>{
 const result=craftRecipe(unlocked(),invWith({cobble_rock:10}),"sharp_stone",null,2);
 assert.equal(result.success,false);
 assert.equal(result.reason,"invalid-quantity");
 assert.equal(result.inventoryState.counts.cobble_rock,10);
 assert.equal(getMaxCraftableCount(unlocked(),invWith({cobble_rock:10}),"sharp_stone"),1);
});

test("repeatable Nickel Rod can be crafted multiple times",()=>{
 const result=craftRecipe(unlocked(),invWith({nickel_ingot:10}),"nickel_rod",new Set(["plains","jungle"]),5);
 assert.equal(result.success,true);
 assert.equal(result.inventoryState.counts.nickel_ingot,0);
 assert.equal(result.inventoryState.counts.nickel_rod,5);
 assert.equal(result.workbenchState.craftedRecipes.has("nickel_rod"),false);
});

test("New biome recipes use the approved materials",()=>{
 const recipes=Object.fromEntries(RECIPES.tool.map(recipe=>[recipe.id,recipe]));
 const items=Object.fromEntries(RECIPES.item.map(recipe=>[recipe.id,recipe]));
 assert.deepEqual(recipes.reinforced_emerald_pick.materials,{oak_planks:2,emerald:8,brick:6});
 assert.deepEqual(recipes.shovel.materials,{spruce_wood:4,brick:4});
 assert.deepEqual(recipes.permafrost_pick.materials,{frozen_cobble_rock:6,permafrost_shards:12,permafrost_core:4,cthonic_ice_shards:1});
 assert.deepEqual(recipes.lead_pick.materials,{spruce_planks:2,lead_bar:6});
 assert.deepEqual(recipes.steel_pick.materials,{spruce_planks:4,steel_bar:6});
 assert.deepEqual(items.spruce_planks.materials,{spruce_wood:6});
 const artifacts=Object.fromEntries(RECIPES.artifact.map(recipe=>[recipe.id,recipe]));
 assert.deepEqual(artifacts.emerald_pendant.materials,{emerald:10,wood_scrap:20});
 assert.deepEqual(artifacts.permafrost_pendant.materials,{spruce_wood:12,sapphire:6,cold_water:16});
 assert.deepEqual(artifacts.permafrost_shield.materials,{cobble_rock:24,permafrost_core:8,cthonic_ice_shards:1});
 assert.deepEqual(artifacts.flint_and_steel.materials,{flint:1,steel_bar:1});
});

test("invalid craft quantities are rejected",()=>{
 for(const quantity of [0,-1,1.5,NaN,Infinity]){
  assert.equal(craftRecipe(unlocked(),invWith({cobble_rock:20}),"nickel_rod",null,quantity).reason,"invalid-quantity");
 }
});

test("Sunken Sea registers Pearl and all four Pick recipes with the revised materials",()=>{
 const pearl=RECIPES.item.find(entry=>entry.id==="pearl");
 assert.ok(pearl);
 assert.deepEqual(pearl.materials,{sea_sand:4,prismarine_crystal:4});
 const picks=Object.fromEntries(RECIPES.tool.filter(entry=>entry.biomeId==="ocean").map(entry=>[entry.id,entry]));
 assert.deepEqual(picks.prismarine_pick.materials,{sea_rock:6,prismarine_crystal:6,cobalt_ingot:2,pearl:6});
 assert.deepEqual(picks.sodium_pick.materials,{sea_rock:8,chromium_plate:2,sodium:8});
 assert.deepEqual(picks.aquamarine_pick.materials,{sea_rock:8,pearl:4,aquamarine:12});
 assert.deepEqual(picks.chromarine_pick.materials,{sea_rock:10,aquamarine:4,chromarine_ingot:8,abyssalite_plate:6});
 for(const recipe of Object.values(picks))assert.deepEqual(recipe.requirements,{});
 const oceanUnlocked=new Set(["plains","ocean"]);
 const pearlCraft=craftRecipe(unlocked(),invWith({sea_sand:4,prismarine_crystal:4}),"pearl",oceanUnlocked);
 assert.equal(pearlCraft.success,true);
 assert.equal(pearlCraft.inventoryState.counts.pearl,1);
 assert.equal(RECIPES.tool.filter(entry=>entry.biomeId==="ocean").length,4);
});
test("recipe cards expose a disabled batch count for unavailable recipes",async()=>{
 const {renderRecipeCard}=await import("../src/workbench-ui.js");
 const recipe={id:"test",name:"Test",image:"./sprites/test.png",flavorText:"Details",materials:{wood_scrap:1},requirements:{}};
 const html=renderRecipeCard(recipe,{can:false,status:"Missing materials",materials:"",extraMaterialsCount:0,craftAmount:25});
 assert.ok(html.includes('data-craft-amount="25"'));
 assert.ok(html.includes("×25"));
 assert.ok(html.includes('aria-disabled="true"'));
 assert.ok(html.includes("is-insufficient"));
 assert.ok(html.includes("disabled"));
});


test("Picking Gloves is a unique Plains Artifact recipe with the requested materials", () => {
 const recipe = RECIPES.artifact.find(entry => entry.id === "picking_gloves");
 assert.ok(recipe);
 assert.equal(recipe.biomeId, "plains");
 assert.equal(recipe.itemId, "picking_gloves");
 assert.equal(recipe.category, "artifact");
 assert.equal(recipe.image, "./sprites/artifact/picking_gloves.png");
 assert.deepEqual(recipe.materials, {
  item_grass:128,oak_planks:4,cobble_rock:4,emerald:8,
 });
 assert.deepEqual(recipe.requirements, {});
 assert.equal(recipe.unique, true);
});

test("Picking Gloves crafts once in the Artifact category and consumes all four materials", () => {
 const recipeList = getVisibleRecipes("artifact", new Set(["plains"]), unlocked());
 assert.deepEqual(recipeList.map(recipe => recipe.id), ["wood_bucket", "rock_hopper", "picking_gloves", "emerald_pendant"]);

 const materials = { item_grass:128,oak_planks:4,cobble_rock:4,emerald:8 };
 const input = invWith(materials);
 const crafted = craftRecipe(unlocked(), input, "picking_gloves", new Set(["plains"]));
 assert.equal(crafted.success, true);
 for (const id of Object.keys(materials)) assert.equal(crafted.inventoryState.counts[id], 0, id);
 assert.equal(crafted.inventoryState.counts.picking_gloves, 1);
 assert.ok(crafted.workbenchState.craftedRecipes.has("picking_gloves"));
 assert.ok(!getVisibleRecipes("artifact", new Set(["plains"]), crafted.workbenchState).some(recipe => recipe.id === "picking_gloves"));
});

test("Picking Gloves recipe cannot craft with one or more missing materials", () => {
 const input = invWith({ item_grass: 128, oak_planks: 4, cobble_rock: 4, emerald: 7 });
 const result = craftRecipe(unlocked(), input, "picking_gloves", new Set(["plains"]));
 assert.equal(result.success, false);
 assert.equal(result.reason, "missing-materials");
 assert.equal(result.inventoryState, input);
 assert.equal(input.counts.item_grass, 128);
 assert.equal(input.counts.emerald, 7);
});


test("Wood Bucket and Rock Hopper are unique Plains Artifact recipes with the specified costs", () => {
 const recipes = Object.fromEntries(RECIPES.artifact.map(recipe => [recipe.id, recipe]));
 assert.equal(recipes.wood_bucket.biomeId, "plains");
 assert.equal(recipes.wood_bucket.itemId, "wood_bucket");
 assert.equal(recipes.wood_bucket.image, "./sprites/artifact/wood_bucket.png");
 assert.deepEqual(recipes.wood_bucket.materials, { oak_planks:13,item_grass:16 });
 assert.equal(recipes.wood_bucket.unique, true);
 assert.equal(recipes.rock_hopper.biomeId, "plains");
 assert.equal(recipes.rock_hopper.itemId, "rock_hopper");
 assert.equal(recipes.rock_hopper.image, "./sprites/artifact/rock_hopper.png");
 assert.deepEqual(recipes.rock_hopper.materials, { oak_planks:7,cobble_rock:70 });
 assert.equal(recipes.rock_hopper.unique, true);
});

test("Plains Artifact recipes are presented from easier to harder and craft correctly", () => {
 const materialsByRecipe = {
  wood_bucket: { oak_planks:13,item_grass:16 },
  rock_hopper: { oak_planks:7,cobble_rock:70 },
  emerald_pendant: { emerald:10,wood_scrap:20 },
 };
 const available = getVisibleRecipes("artifact", new Set(["plains"]), unlocked());
 assert.deepEqual(available.map(recipe => recipe.id), ["wood_bucket","rock_hopper","picking_gloves","emerald_pendant"]);
 for (const [id, materials] of Object.entries(materialsByRecipe)) {
  const input = invWith(materials);
  const result = craftRecipe(unlocked(), input, id, new Set(["plains"]));
  assert.equal(result.success, true, id);
  for (const materialId of Object.keys(materials)) assert.equal(result.inventoryState.counts[materialId], 0);
  assert.equal(result.inventoryState.counts[id], 1);
  assert.ok(result.workbenchState.craftedRecipes.has(id));
 }
});


test("Artifact recipes preserve the requested order and exact ingredients", () => {
 assert.deepEqual(RECIPES.artifact.map(recipe => recipe.id), [
  "wood_bucket", "rock_hopper", "picking_gloves", "omnidraw_syringe", "dynamite", "emerald_pendant", "permafrost_pendant", "permafrost_shield", "flint_and_steel",
 ]);
 const materials = Object.fromEntries(RECIPES.artifact.map(recipe => [recipe.id, recipe.materials]));
 assert.deepEqual(materials.wood_bucket, { oak_planks:13,item_grass:16 });
 assert.deepEqual(materials.rock_hopper, { oak_planks:7,cobble_rock:70 });
 assert.deepEqual(materials.picking_gloves, { item_grass:128,oak_planks:4,cobble_rock:4,emerald:8 });
 assert.deepEqual(materials.omnidraw_syringe, {
  iron_bar: 25, lead_bar: 25, deepslate_item: 25, lapis_cube: 50, tungsten_bar: 50, diamond: 8,
 });
 assert.deepEqual(materials.dynamite, {
  iron_bar: 10, tuff_rock: 50, cinnabar_crystal: 40, sulfer_dust: 16,
 });
 assert.deepEqual(materials.emerald_pendant,{emerald:10,wood_scrap:20});
 assert.deepEqual(materials.permafrost_pendant,{spruce_wood:12,sapphire:6,cold_water:16});
 assert.deepEqual(materials.permafrost_shield,{cobble_rock:24,permafrost_core:8,cthonic_ice_shards:1});
 assert.deepEqual(materials.flint_and_steel,{flint:1,steel_bar:1});
});

test("Dynamite is a unique Volcano Artifact recipe with the requested ordered materials", () => {
 const recipe = RECIPES.artifact.find(entry => entry.id === "dynamite");
 assert.ok(recipe);
 assert.equal(recipe.biomeId, "lava_fields");
 assert.equal(recipe.itemId, "dynamite");
 assert.equal(recipe.image, "./sprites/artifact/dynamite.png");
 assert.deepEqual(Object.entries(recipe.materials), [
  ["iron_bar", 10], ["tuff_rock", 50], ["cinnabar_crystal", 40], ["sulfer_dust", 16],
 ]);
 assert.equal(recipe.unique, true);
 const missing = craftRecipe(unlocked(), invWith({ tuff_rock: 50, cinnabar_crystal: 40, sulfer_dust: 16 }), "dynamite");
 assert.equal(missing.success, false);
 assert.equal(missing.reason, "missing-materials");
 const ingredients = { iron_bar: 10, tuff_rock: 50, cinnabar_crystal: 40, sulfer_dust: 16 };
 const crafted = craftRecipe(unlocked(), invWith(ingredients), "dynamite");
 assert.equal(crafted.success, true);
 for (const id of Object.keys(ingredients)) assert.equal(crafted.inventoryState.counts[id], 0, id);
 assert.equal(crafted.inventoryState.counts.dynamite, 1);
 assert.ok(crafted.workbenchState.craftedRecipes.has("dynamite"));
});


test("Jungle Crafting Table result icons use the existing Jungle inventory sprites", () => {
 const itemIds = ["nickel_ingot", "nickel_rod", "titanium_bar", "cupronickel_ingot", "invar_plate"];
 const inventoryById = new Map(INVENTORY_ITEMS.map(item => [item.id, item]));
 for (const itemId of itemIds) {
  const recipe = RECIPES.item.find(entry => entry.id === itemId);
  const inventoryItem = inventoryById.get(itemId);
  assert.ok(recipe, itemId + " recipe exists");
  assert.ok(inventoryItem, itemId + " inventory item exists");
  assert.equal(recipe.image, "./sprites/item/jungle/" + itemId + ".png", itemId);
  assert.equal(recipe.image, inventoryItem.image, itemId + " recipe and inventory icons match");
 }
});

test("Prestige clears every unlocked Workbench station unless station retention is enabled",()=>{
 const wb=createWorkbenchState();
 wb.unlockedStations.add("crafting_table");
 wb.unlockedStations.add("furnace");
 wb.craftedRecipes.add("sharp_stone");
 const reset=resetWorkbenchForPrestige(wb,false);
 assert.deepEqual([...reset.unlockedStations],[]);
 assert.deepEqual([...reset.craftedRecipes],[]);
 const retained=resetWorkbenchForPrestige(wb,true);
 assert.deepEqual(new Set(retained.unlockedStations),new Set(["crafting_table","furnace"]));
 assert.deepEqual([...retained.craftedRecipes],[]);
 assert.notEqual(retained.unlockedStations,wb.unlockedStations);
});
