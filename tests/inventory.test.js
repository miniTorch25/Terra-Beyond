import test from "node:test";
import assert from "node:assert/strict";
import {
  INVENTORY_CATEGORIES,
  PLAINS_INVENTORY,
  TUNDRA_INVENTORY,
  CAVE_INVENTORY,
  DEEP_CAVERNS_INVENTORY,
  DESERT_INVENTORY,
  JUNGLE_INVENTORY,
  OCEAN_INVENTORY,
  LIQUID_INVENTORY,
  chunkItems, formatItemCount, getItemDetails, INVENTORY_ITEMS,
  CRAFTED_TABLE_ITEM_IDS,
  SMELTED_ITEM_IDS,
  ARTIFACT_TYPES,

} from "../src/inventory.js";
import { ITEM_TAGS, hasItemTag, hasAnyItemTag } from "../src/item-tags.js";
import { RECIPES } from "../src/workbench.js";
import { FURNACE_ALL_RECIPES } from "../src/furnace.js";

test("Inventory uses four pages after combining Liquid into Item and Sword into Tool", () => {
  assert.deepEqual(INVENTORY_CATEGORIES.map(({ id }) => id), ["item", "tool", "artifact", "skill_tree"]);
});

test("Plains Natural and Crafted items use the requested order and shared folder", () => {
  const items = PLAINS_INVENTORY.item.Natural;
  assert.deepEqual(items.map(({ id }) => id), ["item_grass", "pumpkin", "wood_scrap", "sugar_cane", "clay_ball", "cobble_rock", "emerald", "yarn_ball"]);
  assert.deepEqual(PLAINS_INVENTORY.item.Crafted.map(({ id }) => id), ["oak_planks", "paper", "brick"]);
  assert.ok([...items, ...PLAINS_INVENTORY.item.Crafted].every(entry => entry.count === 0 && entry.image.startsWith("./sprites/item/plains/")));
  assert.match(items.at(-1).origin, /Cotton Plant.*Sheep.*Coming Soon/);
});

test("Topaz Pick displays its Special Ability in the Inventory", () => {
  const pick = getItemDetails("topaz_pick");
  assert.equal(pick.name, "Topaz Pick");
  assert.ok(pick.abilities.some(ability => /Hot.*175%/.test(ability)));
});

test("Tundra contains Sapphire with its other biome items and tools", () => {
  assert.deepEqual(TUNDRA_INVENTORY.item.Natural.map(({ id }) => id), ["sweet_berry", "snowball", "spruce_wood", "ice_shard", "sapphire", "frozen_cobble_rock", "permafrost_shards", "permafrost_core", "cthonic_ice_shards"]);
  assert.deepEqual(TUNDRA_INVENTORY.tool.Crafted.map(({ id }) => id), ["ice_pick", "sapphire_pick", "shovel", "permafrost_pick"]);
  assert.deepEqual(TUNDRA_INVENTORY.sword.Crafted.map(({ id }) => id), ["sapphire_dagger"]);
  assert.ok([...TUNDRA_INVENTORY.item.Natural, ...TUNDRA_INVENTORY.tool.Crafted, ...TUNDRA_INVENTORY.sword.Crafted]
    .every((entry) => entry.count === 0 && entry.image.includes("/tundra/")));
  assert.equal(TUNDRA_INVENTORY.item.Natural.find(({id})=>id==="sapphire").image, "./sprites/item/tundra/sapphire.png");
});

test("liquids are shared globally instead of being biome-specific", () => {
  assert.deepEqual(LIQUID_INVENTORY.map(({ id }) => id), ["water", "cold_water", "petrol_can", "liquid_poison", "seawater", "slag"]);
  assert.ok(LIQUID_INVENTORY.every(({ category }) => category === "liquid"));
  assert.ok(LIQUID_INVENTORY.every(entry => hasItemTag(entry,ITEM_TAGS.ITEM)));
  assert.ok(LIQUID_INVENTORY.every(entry => hasItemTag(entry,hasItemTag(entry,ITEM_TAGS.CRAFTED) ? ITEM_TAGS.CRAFTED : ITEM_TAGS.NATURAL)));
  assert.equal(INVENTORY_ITEMS.some(({ id }) => id === "fuel"), false);
  assert.equal(getItemDetails("petrol_can").name, "Petrol Can");
  assert.match(getItemDetails("petrol_can").description, /Furnace/);
  assert.ok(LIQUID_INVENTORY.every((entry) => entry.image.startsWith("./sprites/liquid/")));
});

test("inventory item rows contain at most six items", () => {
  const items = Array.from({ length: 13 }, (_, index) => index);
  const rows = chunkItems(items);
  assert.deepEqual(rows.map((row) => row.length), [6, 6, 1]);
  assert.deepEqual(rows.flat(), items);
});

test("tools, swords and artifacts use Crafted only, with daggers under Sword", () => {
  for (const biome of [PLAINS_INVENTORY, TUNDRA_INVENTORY]) for (const category of ["tool", "sword", "artifact"]) assert.deepEqual(Object.keys(biome[category]), ["Crafted"]);
  assert.deepEqual(PLAINS_INVENTORY.sword.Crafted.map(({ id }) => id), ["stone_dagger"]);
  assert.deepEqual(TUNDRA_INVENTORY.sword.Crafted.map(({ id }) => id), ["sapphire_dagger"]);
  assert.ok(INVENTORY_ITEMS.filter(({ unique }) => unique).every(({ count }) => count === 0));
  for (const biome of [PLAINS_INVENTORY, TUNDRA_INVENTORY]) {
    for (const category of ["tool", "sword", "artifact"]) assert.ok(biome[category].Crafted.every(({ unique }) => unique));
  }
});

test("Every Artifact has an explicit Active or Passive Type independent of its Tag", () => {
  const expectedTypes = {
    wood_bucket: ARTIFACT_TYPES.ACTIVE,
    rock_hopper: ARTIFACT_TYPES.PASSIVE,
    picking_gloves: ARTIFACT_TYPES.ACTIVE,
    emerald_pendant: ARTIFACT_TYPES.PASSIVE,
    permafrost_pendant: ARTIFACT_TYPES.PASSIVE,
    permafrost_shield: ARTIFACT_TYPES.PASSIVE,
    flint_and_steel: ARTIFACT_TYPES.ACTIVE,
    dynamite: ARTIFACT_TYPES.ACTIVE,
    omnidraw_syringe: ARTIFACT_TYPES.ACTIVE,
  };
  const artifacts = INVENTORY_ITEMS.filter(item => hasItemTag(item, ITEM_TAGS.ARTIFACT));
  assert.equal(artifacts.length, Object.keys(expectedTypes).length);
  for (const artifact of artifacts) {
    assert.equal(artifact.type, expectedTypes[artifact.id], artifact.id + " has the expected Type");
    assert.ok(Object.values(ARTIFACT_TYPES).includes(artifact.type), artifact.id + " uses a supported Type");
    assert.ok(hasItemTag(artifact, ITEM_TAGS.ARTIFACT), artifact.id + " retains its Artifact Tag");
    assert.equal(getItemDetails(artifact.id).type, artifact.type);
  }
});

test("invalid row sizes are rejected", () => {
  assert.throws(() => chunkItems([1, 2], 0), RangeError);
});

test("inventory count formatter uses integer compact suffixes", () => {
  assert.deepEqual([999, 1000, 1999, 12000, 999999, 1e6, 1e9, 1e12, 1e15].map(formatItemCount),
    ["999", "1k", "1k", "12k", "999k", "1M", "1B", "1T", "1Qa"]);
  assert.equal(formatItemCount(1e36), "1e36");
  assert.throws(() => formatItemCount(-1), RangeError);
});
test("Origin is shown for natural resources but omitted from crafted equipment", () => {
  assert.ok(hasItemTag(getItemDetails("item_grass"),ITEM_TAGS.NATURAL));
  assert.equal(getItemDetails("item_grass").origin.image, "./sprites/block/plains/grass.png");
  assert.equal(getItemDetails("item_grass").origin.spawnChance, 40);
  assert.equal(getItemDetails("pumpkin").origin.image, "./sprites/block/plains/pumpkin_block.png");
  assert.equal(getItemDetails("pumpkin").origin.spawnChance, 10);
  assert.equal(getItemDetails("sugar_cane").origin.image, "./sprites/block/plains/sugar_cane_crops.png");
  assert.equal(getItemDetails("sugar_cane").origin.spawnChance, 25);
  assert.equal(getItemDetails("clay_ball").origin.image, "./sprites/block/plains/clay.png");
  assert.equal(getItemDetails("clay_ball").origin.spawnChance, 20);
  assert.equal(getItemDetails("yarn_ball").origin.name, "Cotton Plant / Sheep (Coming Soon)");
  assert.equal(getItemDetails("yarn_ball").origin.spawnChance, null);
  assert.ok(hasItemTag(getItemDetails("stone_dagger"),ITEM_TAGS.SWORD));
  assert.equal(hasItemTag(getItemDetails("stone_dagger"),ITEM_TAGS.CRAFTED),false);
  assert.equal(getItemDetails("stone_dagger", "Crafted").origin, null);
});
test("liquid detail metadata uses Liquid tag and omits block origin", () => {
  const water = getItemDetails("water");
  assert.ok(hasItemTag(water,ITEM_TAGS.LIQUID));
  assert.ok(hasItemTag(water,ITEM_TAGS.NATURAL));
  assert.equal(water.biome, "Plains");
  assert.equal(water.origin, null);
});


test("Sharp Stone appears as a unique crafted Plains tool",()=>{const x=PLAINS_INVENTORY.tool.Crafted.find(i=>i.id==="sharp_stone");assert.ok(x);assert.equal(x.name,"Sharp Stone");assert.equal(x.image,"./sprites/tool/plains/sharp_stone.png");assert.equal(x.unique,true);assert.ok(hasItemTag(getItemDetails("sharp_stone"),ITEM_TAGS.TOOL))});

test("crafted mining tools store their special abilities in Inventory metadata", () => {
  const expected = {
    sharp_stone: ["Deals bonus damage equal to 10% of a Wood block's maximum HP per hit."],
    oak_pick: ["Deals 2× Block Damage to blocks tagged Plant."],
    emerald_pick: ["Doubles Emerald drops."],
    reinforced_emerald_pick: ["Doubles all block drops and adds 15 Block Damage except against Gem-tagged blocks."],
  };
  for (const [id, abilities] of Object.entries(expected)) assert.deepEqual(getItemDetails(id, "Crafted").abilities, abilities);
});

test("Cave natural ores and crafted bars are correctly categorized",()=>{
 assert.deepEqual(CAVE_INVENTORY.item.Natural.map(({id,name})=>[id,name]),[["flint","Flint"],["stone_item","Stone"],["coal","Coal"],["raw_copper","Raw Copper"],["raw_iron","Raw Iron"],["raw_lead","Raw Lead"]]);
 assert.deepEqual(CAVE_INVENTORY.item.Crafted.map(({id})=>id),["copper_bar","iron_bar","lead_bar","steel_bar"]);
 assert.ok(CAVE_INVENTORY.item.Natural.every(item=>item.image.startsWith("./sprites/item/cave/")));
 assert.ok(CAVE_INVENTORY.item.Crafted.every(item=>item.image.startsWith("./sprites/item/cave/")));
});
test("Cave weapons and picks use biome-specific folders",()=>{
 assert.deepEqual(CAVE_INVENTORY.tool.Crafted.map(({id})=>id),["stone_pick","copper_pick","iron_pick","lead_pick","steel_pick"]);
 assert.deepEqual(CAVE_INVENTORY.sword.Crafted.map(({id})=>id),["copper_dagger","iron_sword","lead_sword"]);
 assert.ok(CAVE_INVENTORY.tool.Crafted.every(item=>item.image.startsWith("./sprites/tool/cave/")));
 assert.ok(CAVE_INVENTORY.sword.Crafted.every(item=>item.image.startsWith("./sprites/tool/cave/")));
});
test("Cave raw resources show Natural origin and bars show Crafted tag",()=>{
 for(const id of ["stone_item","coal","raw_copper","raw_iron","raw_lead"]){const detail=getItemDetails(id);assert.ok(hasItemTag(detail,ITEM_TAGS.NATURAL));assert.ok(detail.origin?.image.includes("/block/cave/"));}
 for(const id of ["copper_bar","iron_bar","lead_bar"])assert.ok(hasItemTag(getItemDetails(id),ITEM_TAGS.CRAFTED));
 assert.ok(hasItemTag(getItemDetails("steel_bar"),ITEM_TAGS.SMELTED));
});


test("Pick damage values are not listed as special abilities", () => {
  for (const id of ["ice_pick", "sapphire_pick", "stone_pick", "copper_pick", "iron_pick", "gold_pick", "tungsten_pick", "diamond_pick"]) {
    const abilities = getItemDetails(id, "Crafted").abilities;
    assert.ok(!abilities.some((ability) => /^\d+(?:\.\d+)?\s+(?:Block|Base|Mob)\s+Dmg$/i.test(ability)), `${id} must not list passive damage as a special ability`);
  }
});

test("Only the redesigned Pick abilities are listed", () => {
  const expected = {
    ice_pick: ["Instantly breaks Ice Blocks."],
    sapphire_pick: ["Freezing remains visible but adds no Mining Cooldown; shifts 10 spawn-rate points from Sweet Berry to Sapphire Ore."],
    shovel: ["Instantly breaks Berry Bushes and Snow."],
    permafrost_pick: ["Instantly breaks all Tundra and sub-biome blocks; Freezing remains visible but adds no Mining Cooldown."],
    stone_pick: ["20% chance for ×3 drops in Cave and Deep Caverns, including their sub-biomes."],
    iron_pick: ["5% chance for Copper, Iron, or Lead Ore to drop its refined metal instead of raw ore."],
    tungsten_pick: ["1% chance to instantly break a block; successful activations have a 5-second cooldown."],
    diamond_pick: ["Multiplies every item drop by ×4."],
    cactus_pick: ["35% chance to deal 50% extra damage."],
    nickel_alloy_pick: ["Instantly breaks Metal-tagged blocks from Plains through Jungle, including sub-biomes."],
    prismarine_pick: ["Prevents Suffocation."],
    chromarine_pick: ["Converts Budding Prismarine Crystal to Pearl, Cobalt Ore to Cobalt Ingot, Chromium Ore to Chromium Plate, Sodium Ore to Chromarine Ingot, and Aquamarine Ore to Abyssalite Plate."],
    obsidian_pick: ["Instantly breaks Obsidian Blocks and shifts 40 spawn-rate points from Tuff to Obsidian."],
  };
  for (const [id, abilities] of Object.entries(expected)) assert.deepEqual(getItemDetails(id, "Crafted").abilities, abilities);
  for (const id of ["copper_pick", "gold_pick"]) assert.deepEqual(getItemDetails(id, "Crafted").abilities, []);
});

test("Inventory resource origins include the matching block spawn chance",()=>{assert.equal(getItemDetails("emerald").origin.spawnChance,5);assert.equal(getItemDetails("sweet_berry").origin.spawnChance,40);assert.equal(getItemDetails("sapphire").origin.spawnChance,5);assert.equal(getItemDetails("raw_iron").origin.spawnChance,7);});
test("liquid items are assigned to their source biome for visibility filtering",()=>{assert.equal(LIQUID_INVENTORY.find(x=>x.id==="water").biomeId,"plains");assert.equal(LIQUID_INVENTORY.find(x=>x.id==="cold_water").biomeId,"tundra");});

test("Deep Caverns natural resources and refined bars use their biome folder",()=>{
 assert.deepEqual(DEEP_CAVERNS_INVENTORY.item.Natural.map(({id})=>id),["deepslate_item","lapis_cube","raw_gold","raw_tungsten","diamond"]);
 assert.deepEqual(DEEP_CAVERNS_INVENTORY.item.Crafted.map(({id})=>id),["gold_bar","tungsten_bar"]);
 assert.ok([...DEEP_CAVERNS_INVENTORY.item.Natural,...DEEP_CAVERNS_INVENTORY.item.Crafted].every(item=>item.image.startsWith("./sprites/item/deep_caverns/")));
});
test("Deep Caverns Picks and Swords use the Tool asset folder",()=>{
 assert.deepEqual(DEEP_CAVERNS_INVENTORY.tool.Crafted.map(({id})=>id),["gold_pick","tungsten_pick","diamond_pick"]);
 assert.deepEqual(DEEP_CAVERNS_INVENTORY.sword.Crafted.map(({id})=>id),["lapis_sword","gold_sword","tungsten_sword","diamond_sword"]);
 assert.ok([...DEEP_CAVERNS_INVENTORY.tool.Crafted,...DEEP_CAVERNS_INVENTORY.sword.Crafted].every(item=>item.image.startsWith("./sprites/tool/deep_caverns/")));
});
test("Desert inventory resources and equipment use Desert sprite folders",()=>{
 assert.deepEqual(DESERT_INVENTORY.item.Natural.map(x=>x.id),["item_sand","item_cactus","sand_pebble","ancient_inscription","topaz"]);
 assert.deepEqual(DESERT_INVENTORY.item.Crafted.map(x=>x.id),["glass_shard"]);
 assert.deepEqual(DESERT_INVENTORY.tool.Crafted.map(x=>x.id),["cactus_pick","sand_pick","topaz_pick"]);
 assert.deepEqual(DESERT_INVENTORY.sword.Crafted.map(x=>x.id),["cactus_sword","sand_sword","topaz_sword"]);
 assert.ok([...DESERT_INVENTORY.item.Natural,...DESERT_INVENTORY.item.Crafted].every(x=>x.image.startsWith("./sprites/item/desert/")));
 assert.ok([...DESERT_INVENTORY.tool.Crafted,...DESERT_INVENTORY.sword.Crafted].every(x=>x.image.startsWith("./sprites/tool/desert/")));
 for(const id of ["item_sand","item_cactus","sand_pebble","ancient_inscription","topaz"])assert.equal(getItemDetails(id).origin.spawnChance>0,true);
});

test("Desert natural items use their registered source block image paths", () => {
  assert.equal(getItemDetails("item_sand").origin.image, "./sprites/block/desert/sand.png");
  assert.equal(getItemDetails("item_cactus").origin.image, "./sprites/block/desert/cactus.png");
});

test("Omnidraw Syringe is an enabled, described Deep Caverns Artifact",()=>{
 const syringe=DEEP_CAVERNS_INVENTORY.artifact.Crafted[0];
 assert.equal(syringe.id,"omnidraw_syringe");
 assert.equal(syringe.image,"./sprites/artifact/omnidraw_syringe.png");
 assert.equal(syringe.origin,"Deep Caverns");
 assert.equal(getItemDetails("omnidraw_syringe","Crafted").origin.name,"Deep Caverns");
 assert.equal(syringe.disabled,false);
 assert.ok(getItemDetails("omnidraw_syringe","Crafted").description.length > 0);
 assert.equal(getItemDetails("omnidraw_syringe","Crafted").abilities.length,1);
});
test("Deep Caverns natural resources link back to their matching blocks",()=>{
 const expected={deepslate_item:"deepslate_block",lapis_cube:"lapis_ore",raw_gold:"gold_ore",raw_tungsten:"tungsten_ore",diamond:"diamond_ore"};
 for(const [itemId,blockId] of Object.entries(expected)){
  const details=getItemDetails(itemId);
  assert.ok(details.origin.name.length > 0);
  assert.ok(details.origin.image.includes("/block/deep_caverns/"+blockId+".png"));
  assert.ok(details.origin.spawnChance>0);
 }
});

test("all existing biome Swords now share the Tool asset directory",()=>{
 for(const biome of [PLAINS_INVENTORY,TUNDRA_INVENTORY,CAVE_INVENTORY]){
  assert.ok(biome.sword.Crafted.every(item=>item.image.includes("/tool/")&&!item.image.includes("/sword/")));
 }
});

 
test("Jungle inventory registers natural resources, refined materials, picks and swords", () => {
  assert.deepEqual(JUNGLE_INVENTORY.item.Natural.map(item => item.id),
    ["jungle_wood","poison_spike","peat","raw_nickel","jade","raw_titanium","manganese"]);
  assert.deepEqual(JUNGLE_INVENTORY.item.Crafted.map(item => item.id),
    ["nickel_ingot","nickel_rod","titanium_bar","cupronickel_ingot","invar_plate"]);
  assert.deepEqual(JUNGLE_INVENTORY.tool.Crafted.map(item => item.id),
    ["nickel_alloy_pick","jade_pick","titanium_pick"]);
  assert.deepEqual(JUNGLE_INVENTORY.sword.Crafted.map(item => item.id),
    ["nickel_sword","jade_sword","titanium_sword"]);
  assert.ok([...JUNGLE_INVENTORY.item.Natural,...JUNGLE_INVENTORY.item.Crafted]
    .every(item => item.image.startsWith("./sprites/item/jungle/")));
  assert.ok([...JUNGLE_INVENTORY.tool.Crafted,...JUNGLE_INVENTORY.sword.Crafted]
    .every(item => item.image.startsWith("./sprites/tool/jungle/")));
  assert.equal(getItemDetails("peat").origin.image, "./sprites/block/jungle/peat_block.png");
  assert.equal(getItemDetails("jade").origin.image, "./sprites/block/jungle/jade_ore.png");
});


test("Ocean inventory follows the requested natural, crafted, pick, and sword order", () => {
  assert.deepEqual(OCEAN_INVENTORY.item.Natural.map(item => item.id),
    ["sea_sand","sea_rock","prismarine_crystal","raw_cobalt","raw_chromium","sodium","aquamarine"]);
  assert.deepEqual(OCEAN_INVENTORY.item.Crafted.map(item => item.id),
    ["cobalt_ingot","chromium_plate","pearl","inconel_plate","chromarine_ingot","salt","abyssalite_plate"]);
  assert.deepEqual(OCEAN_INVENTORY.tool.Crafted.map(item => item.id),
    ["prismarine_pick","sodium_pick","aquamarine_pick","chromarine_pick"]);
  assert.deepEqual(OCEAN_INVENTORY.sword.Crafted.map(item => item.id),
    ["prismarine_sword","chromium_sword","inconel_sword","chromarine_sword"]);
  assert.ok([...OCEAN_INVENTORY.item.Natural,...OCEAN_INVENTORY.item.Crafted]
    .every(item => item.image.startsWith("./sprites/item/ocean/")));
  assert.ok([...OCEAN_INVENTORY.tool.Crafted,...OCEAN_INVENTORY.sword.Crafted]
    .every(item => item.image.startsWith("./sprites/tool/ocean/")));
  assert.equal(LIQUID_INVENTORY.find(item => item.id === "seawater").image, "./sprites/liquid/seawater.png");
  assert.equal(getItemDetails("raw_cobalt").origin.image, "./sprites/block/ocean/cobalt_ore.png");
});

test("Inventory rows can fit nine items, including a final partial row",()=>{
 const items=Array.from({length:10},(_,index)=>({id:"item_"+index}));
 assert.deepEqual(chunkItems(items,9).map(row=>row.length),[9,1]);
});

test("Dynamite inventory descriptions match the five-second use cooldown and seventy-second recharge", () => {
  const dynamite = INVENTORY_ITEMS.find(item => item.id === "dynamite");
  const details = getItemDetails("dynamite", "Crafted");
  assert.ok(dynamite);
  assert.ok(details);
  assert.match(dynamite.abilities.join(" "), /5-second cooldown between uses/);
  assert.match(dynamite.abilities.join(" "), /recharges for 70 seconds after the tenth use/);
  assert.match(details.description, /5-second cooldown between uses/);
  assert.match(details.description, /recharges for 70 seconds after the tenth use/);
  assert.doesNotMatch(dynamite.abilities.join(" ") + " " + details.description, /10-second cooldown|90 seconds/);
});

test("Artifacts are registered together with explicit biome origins and shared sprite paths", () => {
  const plainsArtifacts = PLAINS_INVENTORY.artifact.Crafted;
  const bucket = plainsArtifacts.find(item => item.id === "wood_bucket");
  const hopper = plainsArtifacts.find(item => item.id === "rock_hopper");
  const gloves = plainsArtifacts.find(item => item.id === "picking_gloves");
  const syringe = DEEP_CAVERNS_INVENTORY.artifact.Crafted.find(item => item.id === "omnidraw_syringe");
  assert.ok(bucket);
  assert.equal(bucket.origin, "Plains");
  assert.equal(bucket.image, "./sprites/artifact/wood_bucket.png");
  assert.equal(getItemDetails("wood_bucket", "Crafted").origin.name, "Plains");
  assert.ok(hopper);
  assert.equal(hopper.origin, "Plains");
  assert.equal(hopper.image, "./sprites/artifact/rock_hopper.png");
  assert.equal(getItemDetails("rock_hopper", "Crafted").origin.name, "Plains");
  assert.ok(gloves);
  assert.equal(gloves.origin, "Plains");
  assert.equal(gloves.image, "./sprites/artifact/picking_gloves.png");
  assert.equal(getItemDetails("picking_gloves", "Crafted").origin.name, "Plains");
  assert.equal(syringe.origin, "Deep Caverns");
  assert.equal(syringe.image, "./sprites/artifact/omnidraw_syringe.png");
  assert.equal(getItemDetails("omnidraw_syringe", "Crafted").origin.name, "Deep Caverns");
  assert.deepEqual(INVENTORY_ITEMS.filter(item => item.category === "artifact").map(item => item.id),
    ["wood_bucket", "rock_hopper", "picking_gloves", "emerald_pendant", "permafrost_pendant", "permafrost_shield", "flint_and_steel", "dynamite", "omnidraw_syringe"]);
});

test("new Cave and Frozen Cave materials are registered with their correct inventory sources",()=>{
 for(const id of ["flint","frozen_cobble_rock","permafrost_shards","permafrost_core","cthonic_ice_shards"]) {
  const item=getItemDetails(id);
  assert.ok(item, id);
  assert.ok(hasItemTag(item,ITEM_TAGS.NATURAL), id);
  assert.ok(item.origin?.image.includes("/block/"), id);
 }
 assert.ok(hasItemTag(getItemDetails("steel_bar"),ITEM_TAGS.SMELTED));
 assert.equal(getItemDetails("steel_bar").image,"./sprites/item/cave/steel_bar.png");
});

test("every inventory item uses a multi-value tags array with exactly one primary type tag",()=>{
 assert.ok(INVENTORY_ITEMS.every(item=>Array.isArray(item.tags)&&item.tags.length>0));
 assert.ok(INVENTORY_ITEMS.every(item=>!Object.hasOwn(item,"tag")));
 for(const item of INVENTORY_ITEMS){
  const primary=hasAnyItemTag(item,["Item","Liquid","Tool","Sword","Artifact"]);
  assert.equal(primary,true,item.id+" must have a primary type tag");
 }
});
test("Natural and Liquid tags match natural block and liquid-source items",()=>{
 for(const id of ["item_grass","pumpkin","wood_scrap","raw_copper","diamond","sea_sand","liquid_poison"])
  assert.ok(hasItemTag(getItemDetails(id),ITEM_TAGS.NATURAL),id);
 for(const id of ["water","cold_water","liquid_poison","seawater","slag"]){
  const item=getItemDetails(id);
  assert.ok(hasItemTag(item,ITEM_TAGS.LIQUID),id);
  assert.ok(hasItemTag(item,ITEM_TAGS.NATURAL),id);
 }
 assert.equal(hasItemTag(getItemDetails("petrol_can"),ITEM_TAGS.NATURAL),false);
});
test("Crafted tag is limited to Crafting Table item recipe outputs",()=>{
 const recipeOutputs=RECIPES.item.map(recipe=>INVENTORY_ITEMS.find(item=>item.id===recipe.itemId));
 assert.ok(recipeOutputs.every(item=>item&&hasItemTag(item,ITEM_TAGS.CRAFTED)));
 assert.deepEqual([...CRAFTED_TABLE_ITEM_IDS].sort(),RECIPES.item.map(recipe=>recipe.itemId).sort());
 for(const item of INVENTORY_ITEMS.filter(item=>hasAnyItemTag(item,["Tool","Sword","Artifact"])))
  assert.equal(hasItemTag(item,ITEM_TAGS.CRAFTED),false,item.id);
 for(const id of ["brick","glass_shard"])assert.equal(hasItemTag(getItemDetails(id),ITEM_TAGS.CRAFTED),false,id);
});
test("Smelted tag is assigned to every Furnace and Alloy output",()=>{
 const outputs=FURNACE_ALL_RECIPES.map(recipe=>recipe.itemId);
 assert.deepEqual([...new Set(outputs)].sort(),[...SMELTED_ITEM_IDS].sort());
 for(const id of outputs){
  const item=getItemDetails(id);
  assert.ok(item&&hasItemTag(item,ITEM_TAGS.SMELTED),id+" must carry Smelted");
  assert.ok(hasItemTag(item,ITEM_TAGS.ITEM)||hasItemTag(item,ITEM_TAGS.LIQUID),id+" retains its primary type");
 }
 for(const id of ["raw_copper","raw_iron","raw_gold","nickel_rod"])
  assert.equal(hasItemTag(getItemDetails(id),ITEM_TAGS.SMELTED),false,id);
 assert.equal(hasItemTag(getItemDetails("petrol_can"),ITEM_TAGS.SMELTED),true);
});
test("Smelting and Fuel tags can coexist with Item or Liquid and are assigned to processing inputs",()=>{
 for(const id of ["item_grass","wood_scrap","spruce_wood","coal","peat"])
  assert.ok(hasItemTag(getItemDetails(id),ITEM_TAGS.FUEL),id);
 for(const id of ["raw_copper","raw_iron","raw_lead","raw_gold","raw_tungsten","raw_nickel","raw_titanium","raw_cobalt","raw_chromium","clay_ball","iron_bar","nickel_rod","seawater","petrol_can"])
  assert.ok(hasItemTag(getItemDetails(id),ITEM_TAGS.SMELTING),id);
 assert.ok(hasItemTag(getItemDetails("petrol_can"),ITEM_TAGS.LIQUID));
 assert.ok(hasItemTag(getItemDetails("petrol_can"),ITEM_TAGS.FUEL));
 assert.ok(hasItemTag(getItemDetails("petrol_can"),ITEM_TAGS.SMELTING));
 assert.deepEqual(getItemDetails("oak_planks").tags,["Item","Crafted"]);
});
