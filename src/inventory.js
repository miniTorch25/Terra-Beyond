import { PICK_ABILITY_DESCRIPTIONS } from "./pick-abilities.js?v=texture-content-update-20270101";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME } from "./game.js?v=texture-content-update-20270101";
import { ITEM_TAGS, getItemTags, hasItemTag } from "./item-tags.js?v=item-tags-system-20261224";
import { normalizeBiomeTags } from "./biome-tags.js?v=biome-tags-20261226";

export const ARTIFACT_TYPES = Object.freeze({ ACTIVE: "Active", PASSIVE: "Passive" });

export const INVENTORY_CATEGORIES = Object.freeze([
  Object.freeze({ id: "item", label: "Item" }),
  Object.freeze({ id: "tool", label: "Tool" }),
  Object.freeze({ id: "artifact", label: "Artifact" }),
  Object.freeze({ id: "skill_tree", label: "Skill Tree" }),
]);
const NATURAL_ITEM_IDS = new Set([
  "item_grass","pumpkin","wood_scrap","sugar_cane","clay_ball","cobble_rock","emerald","yarn_ball",
  "sweet_berry","snowball","spruce_wood","ice_shard","sapphire","frozen_cobble_rock","permafrost_shards","permafrost_core","cthonic_ice_shards","flint",
  "stone_item","coal","raw_copper","raw_iron","raw_lead",
  "deepslate_item","lapis_cube","raw_gold","raw_tungsten","diamond",
  "item_sand","item_cactus","sand_pebble","ancient_inscription","topaz",
  "jungle_wood","poison_spike","peat","raw_nickel","jade","raw_titanium","manganese",
  "sea_sand","sea_rock","prismarine_crystal","raw_cobalt","raw_chromium","sodium","aquamarine",
  "tuff_rock","rose_quartz","brimstone","cinnabar_crystal","obsidian_shards",
  "water","cold_water","liquid_poison","seawater","slag",
]);
export const CRAFTED_TABLE_ITEM_IDS = new Set([
  "oak_planks","paper","spruce_planks","copper_bar","iron_bar","lead_bar","gold_bar","tungsten_bar",
  "nickel_ingot","nickel_rod","titanium_bar","cupronickel_ingot","invar_plate","pearl","sulfer_dust",
]);
const FUEL_ITEM_IDS = new Set(["item_grass","wood_scrap","spruce_wood","coal","peat","petrol_can"]);
const SMELTING_ITEM_IDS = new Set([
  ...FUEL_ITEM_IDS,
  "raw_copper","raw_iron","raw_lead","raw_gold","raw_tungsten","item_sand",
  "raw_nickel","raw_titanium","raw_cobalt","raw_chromium","clay_ball","iron_bar",
  "nickel_rod","nickel_ingot","chromium_plate","cobalt_ingot","aquamarine",
  "sodium","seawater","tungsten_bar","chromarine_ingot","pearl",
]);
export const SMELTED_ITEM_IDS = new Set([
  "copper_bar","iron_bar","lead_bar","steel_bar","gold_bar","tungsten_bar","glass_shard",
  "nickel_ingot","titanium_bar","cobalt_ingot","chromium_plate","brick",
  "petrol_can","cupronickel_ingot","invar_plate","inconel_plate",
  "chromarine_ingot","salt","abyssalite_plate",
]);
const functionalTagsFor = id => [
  ...(SMELTING_ITEM_IDS.has(id) ? [ITEM_TAGS.SMELTING] : []),
  ...(SMELTED_ITEM_IDS.has(id) ? [ITEM_TAGS.SMELTED] : []),
  ...(FUEL_ITEM_IDS.has(id) ? [ITEM_TAGS.FUEL] : []),
];
const withTags = (entry, baseTags) => Object.freeze({
  ...entry,
  biomeTags:Object.freeze(normalizeBiomeTags(entry.biomeTags || [entry.biomeId])),
  tags:Object.freeze([...new Set([...baseTags,...functionalTagsFor(entry.id)])]),
});
const item = (id, name, biome, biomeTags = [biome]) => ({ id, name, biomeId: biome, biomeTags, image: `./sprites/item/${biome}/${id}.png`, count: 0, unique: false });
const tool = (id, name, biome, abilities = []) => withTags({ id, name, biomeId: biome, category: "tool", image: `./sprites/tool/${biome}/${id}.png`, count: 0, unique: true, abilities: Object.freeze(PICK_ABILITY_DESCRIPTIONS[id] ? [PICK_ABILITY_DESCRIPTIONS[id]] : abilities) },[ITEM_TAGS.TOOL]);
const sword = (id, name, biome) => withTags({ id, name, biomeId: biome, category: "sword", image: `./sprites/tool/${biome}/${id}.png`, count: 0, unique: true },[ITEM_TAGS.SWORD]);
const sections = (natural = [], crafted = []) => Object.freeze({
  Natural:Object.freeze(natural.map(entry=>withTags({...entry,inventorySection:"Natural"},[ITEM_TAGS.ITEM,...(NATURAL_ITEM_IDS.has(entry.id)?[ITEM_TAGS.NATURAL]:[])]))),
  Crafted:Object.freeze(crafted.map(entry=>withTags({...entry,inventorySection:"Crafted"},[ITEM_TAGS.ITEM,...(CRAFTED_TABLE_ITEM_IDS.has(entry.id)?[ITEM_TAGS.CRAFTED]:[])]))),
});
const craftedOnly = (crafted = []) => Object.freeze({
  Crafted:Object.freeze(crafted.map(entry=>{
    const tag=entry.category==="tool"?ITEM_TAGS.TOOL:entry.category==="sword"?ITEM_TAGS.SWORD:ITEM_TAGS.ARTIFACT;
    return withTags({...entry,unique:true},entry.tags||[tag]);
  })),
});
export const PLAINS_INVENTORY = Object.freeze({
  item: sections(
    [
      item("item_grass","Grass","plains",["plains","plains_river"]),
      item("pumpkin","Pumpkin","plains"),
      item("wood_scrap","Wood Scrap","plains"),
      item("sugar_cane","Sugar Cane","plains",["plains_river"]),
      item("clay_ball","Clay Ball","plains",["plains_river"]),
      item("cobble_rock","Cobble Rock","plains",["plains","plains_river"]),
      item("emerald","Emerald","plains"),
      Object.freeze({ ...item("yarn_ball","Yarn Ball","plains"), origin:"Cotton Plant / Sheep (Coming Soon)" }),
    ],
    [
      item("oak_planks","Oak Planks","plains"),
      item("paper","Paper","plains"),
      item("brick","Bricks","plains"),
    ]
  ),
  tool: craftedOnly([tool("sharp_stone","Sharp Stone","plains",["Deals bonus damage equal to 10% of a Wood block's maximum HP per hit."]),tool("oak_pick","Wood Pick","plains",["Deals 2× Block Damage to blocks tagged Plant."]),tool("rock_pick","Rock Pick","plains"),tool("emerald_pick","Emerald Pick","plains",["Doubles Emerald drops."]),tool("reinforced_emerald_pick","Reinforced Emerald Pick","plains")]),
  sword: craftedOnly([sword("stone_dagger","Stone Dagger","plains")]),
  artifact: craftedOnly([
    Object.freeze({
      id:"wood_bucket",type:ARTIFACT_TYPES.ACTIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Wood Bucket",biomeId:"plains",origin:"Plains",category:"artifact",
      image:"./sprites/artifact/wood_bucket.png",count:0,unique:true,disabled:false,
      abilities:Object.freeze(["Collects one 10% portion per use for 1–5 items. Five uses are available; then it needs 10 seconds to catch its breath."]),
    }),
    Object.freeze({
      id:"rock_hopper",type:ARTIFACT_TYPES.PASSIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Rock Hopper",biomeId:"plains",origin:"Plains",category:"artifact",
      image:"./sprites/artifact/rock_hopper.png",count:0,unique:true,disabled:false,
      abilities:Object.freeze(["Automatically picks up world drops with 10 seconds or less remaining and instantly collects transformed drops. The floor has lost custody."]),
    }),
    Object.freeze({
      id:"picking_gloves",type:ARTIFACT_TYPES.ACTIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Picking Gloves",biomeId:"plains",origin:"Plains",category:"artifact",
      image:"./sprites/artifact/picking_gloves.png",count:0,unique:true,disabled:false,
      abilities:Object.freeze(["Drag onto a block to break it instantly. Five uses per charge cycle, followed by a 30-second recharge. Gloves, not miracles."]),
    }),
    Object.freeze({id:"emerald_pendant",type:ARTIFACT_TYPES.PASSIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Emerald Pendant",biomeId:"plains",origin:"Plains",category:"artifact",image:"./sprites/artifact/emerald_pendant.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Adds 15 Block Damage while equipped."])}),
  ]),
});
export const TUNDRA_INVENTORY = Object.freeze({
  item: sections([item("sweet_berry","Sweet Berry","tundra"),item("snowball","Snowball","tundra"),item("spruce_wood","Spruce Wood","tundra"),item("ice_shard","Ice Shard","tundra"),item("sapphire","Sapphire","tundra"),item("frozen_cobble_rock","Frozen Cobble Rock","tundra",["tundra_frozen_cave"]),item("permafrost_shards","Permafrost Shards","tundra",["tundra_frozen_cave"]),item("permafrost_core","Permafrost Core","tundra",["tundra_frozen_cave"]),item("cthonic_ice_shards","Cthonic Ice Shards","tundra",["tundra_frozen_cave"])],[item("spruce_planks","Spruce Planks","tundra")]),
  tool: craftedOnly([tool("ice_pick","Ice Pick","tundra",["Instantly breaks Ice Blocks."]),tool("sapphire_pick","Sapphire Pick","tundra",["Freezing remains visible but adds no Mining Cooldown; shifts 10 spawn-rate points from Sweet Berry to Sapphire Ore."]),tool("shovel","Shovel","tundra"),tool("permafrost_pick","Permafrost Pick","tundra")]),
  sword: craftedOnly([sword("sapphire_dagger","Sapphire Dagger","tundra")]), artifact: craftedOnly([Object.freeze({id:"permafrost_pendant",type:ARTIFACT_TYPES.PASSIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Permafrost Pendant",biomeId:"tundra",origin:"Tundra",category:"artifact",image:"./sprites/artifact/permafrost_pendant.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Keeps Freezing active in every biome and overrides Furnace Warm."])}),Object.freeze({id:"permafrost_shield",type:ARTIFACT_TYPES.PASSIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Permafrost Shield",biomeId:"tundra",origin:"Tundra",category:"artifact",image:"./sprites/artifact/permafrost_shield.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Adds 25% Block Damage while Freezing, or 50% in Tundra and its sub-biomes."])})]),
});
export const CAVE_INVENTORY = Object.freeze({
  item: sections(
    [item("flint","Flint","cave"),item("stone_item","Stone","cave"),item("coal","Coal","cave"),item("raw_copper","Raw Copper","cave"),item("raw_iron","Raw Iron","cave"),item("raw_lead","Raw Lead","cave")],
    [item("copper_bar","Copper Bar","cave"),item("iron_bar","Iron Bar","cave"),item("lead_bar","Lead Bar","cave"),item("steel_bar","Steel Bar","cave")]
  ),
  tool: craftedOnly([tool("stone_pick","Stone Pick","cave",["20% chance for ×3 drops in Cave and Deep Caverns, including their sub-biomes."]),tool("copper_pick","Copper Pick","cave"),tool("iron_pick","Iron Pick","cave",["5% chance for Copper, Iron, or Lead Ore to drop its refined metal instead of raw ore."]),tool("lead_pick","Lead Pick","cave"),tool("steel_pick","Steel Pick","cave")]),
  sword: craftedOnly([sword("copper_dagger","Copper Dagger","cave"),sword("iron_sword","Iron Sword","cave"),sword("lead_sword","Lead Sword","cave")]),
  artifact: craftedOnly([Object.freeze({id:"flint_and_steel",type:ARTIFACT_TYPES.ACTIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Flint and Steel",biomeId:"cave",origin:"Cave",category:"artifact",image:"./sprites/artifact/flint_and_steel.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Use on a block to remove 35% of its maximum HP, or instantly destroy Plant blocks. A block can only be ignited once; cooldown 10 seconds."])})]),
});
export const DESERT_INVENTORY = Object.freeze({
  item: sections([item("item_sand","Sand","desert"),item("item_cactus","Cactus","desert"),item("sand_pebble","Sand Pebble","desert"),item("ancient_inscription","Ancient Inscription","desert"),item("topaz","Topaz","desert")],[item("glass_shard","Glass Shard","desert")]),
  tool: craftedOnly([tool("cactus_pick","Cactus Pick","desert",["35% chance to deal 50% extra damage."]),tool("sand_pick","Sand Pick","desert"),tool("topaz_pick","Topaz Pick","desert")]),
  sword: craftedOnly([sword("cactus_sword","Cactus Sword","desert"),sword("sand_sword","Sand Sword","desert"),sword("topaz_sword","Topaz Sword","desert")]),
  artifact: craftedOnly(),
});
export const JUNGLE_INVENTORY = Object.freeze({
  item: sections(
    [
      item("jungle_wood","Jungle Wood","jungle"),
      item("poison_spike","Poison Spike","jungle"),
      item("peat","Peat","jungle"),
      item("raw_nickel","Raw Nickel","jungle"),
      item("jade","Raw Jade","jungle"),
      item("raw_titanium","Raw Titanium","jungle"),
      item("manganese","Manganese","jungle"),
    ],
    [
      item("nickel_ingot","Nickel Ingot","jungle"),
      item("nickel_rod","Nickel Rod","jungle"),
      item("titanium_bar","Titanium Bar","jungle"),
      item("cupronickel_ingot","Cupronickel Ingot","jungle"),
      item("invar_plate","Invar Plate","jungle"),
    ]
  ),
  tool: craftedOnly([
    tool("nickel_alloy_pick","Nickel Alloy Pick","jungle",["Instantly breaks Metal-tagged blocks from Plains through Jungle, including sub-biomes."]),
    tool("jade_pick","Jade Pick","jungle"),
    tool("titanium_pick","Titanium Pick","jungle"),
  ]),
  sword: craftedOnly([
    sword("nickel_sword","Nickel Sword","jungle"),
    sword("jade_sword","Jade Sword","jungle"),
    sword("titanium_sword","Titanium Sword","jungle"),
  ]),
  artifact: craftedOnly(),
});
export const SUNKEN_SEA_INVENTORY = Object.freeze({
  item: sections(
    [
      item("sea_sand","Sea Sand","ocean"),
      item("sea_rock","Sea Rock","ocean"),
      item("prismarine_crystal","Prismarine Crystal","ocean"),
      item("raw_cobalt","Raw Cobalt","ocean"),
      item("raw_chromium","Raw Chromium","ocean"),
      item("sodium","Sodium","ocean"),
      item("aquamarine","Aquamarine","ocean"),
    ],
    [
      item("cobalt_ingot","Cobalt Ingot","ocean"),
      item("chromium_plate","Chromium Plate","ocean"),
      Object.freeze({ ...item("pearl","Pearl","ocean"), image:"./sprites/item/ocean/sea_pearl.png" }),
      item("inconel_plate","Inconel Plate","ocean"),
      item("chromarine_ingot","Chromarine Ingot","ocean"),
      Object.freeze({ ...item("salt","Salt","ocean"), image:"./sprites/item/ocean/salt_powder.png" }),
      item("abyssalite_plate","Abyssalite Plate","ocean"),
    ]
  ),
  tool: craftedOnly([
    tool("prismarine_pick","Prismarine Pick","ocean",["Prevents Suffocation."]),
    tool("sodium_pick","Sodium Pick","ocean"),
    tool("aquamarine_pick","Aquamarine Pick","ocean"),
    tool("chromarine_pick","Chromarine Pick","ocean",["Converts Budding Prismarine Crystal to Pearl, Cobalt Ore to Cobalt Ingot, Chromium Ore to Chromium Plate, Sodium Ore to Chromarine Ingot, and Aquamarine Ore to Abyssalite Plate."]),
  ]),
  sword: craftedOnly([
    sword("prismarine_sword","Prismarine Sword","ocean"),
    sword("chromium_sword","Chromium Sword","ocean"),
    sword("inconel_sword","Inconel Sword","ocean"),
    sword("chromarine_sword","Chromarine Sword","ocean"),
  ]),
  artifact: craftedOnly(),
});
// Backward-compatible alias for older modules that still use the former biome name.
export const OCEAN_INVENTORY = SUNKEN_SEA_INVENTORY;
export const VOLCANO_INVENTORY = Object.freeze({
  item: sections(
    [
      item("tuff_rock","Tuff Rock","lava_fields"),
      item("rose_quartz","Rose Quartz","lava_fields"),
      item("brimstone","Brimstone","lava_fields"),
      item("cinnabar_crystal","Cinnabar Crystal","lava_fields"),
      item("obsidian_shards","Obsidian Shards","lava_fields"),
    ],
    [item("sulfer_dust","Sulfer Dust","lava_fields")]
  ),
  tool: craftedOnly([
    tool("tuff_pick","Tuff Pick","lava_fields"),
    tool("rose_quartz_pick","Rose Quartz Pick","lava_fields"),
    tool("cinnabar_pick","Cinnabar Pick","lava_fields"),
    tool("obsidian_pick","Obsidian Pick","lava_fields",["Instantly breaks Obsidian Blocks and shifts 40 spawn-rate points from Tuff to Obsidian."]),
  ]),
  sword: craftedOnly([
    sword("tuff_sword","Tuff Sword","lava_fields"),
    sword("rose_quartz_sword","Rose Quartz Sword","lava_fields"),
    sword("cinnabar_sword","Cinnabar Sword","lava_fields"),
    sword("obsidian_sword","Obsidian Sword","lava_fields"),
  ]),
  artifact: craftedOnly([Object.freeze({
    id:"dynamite",type:ARTIFACT_TYPES.ACTIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Dynamite",biomeId:"lava_fields",origin:"Volcano",category:"artifact",
    image:"./sprites/artifact/dynamite.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Drag onto the block area to destroy 10 blocks instantly, even without an active Liquid Source. The surrounding blocks have been notified.","10 uses per cycle; 5-second cooldown between uses, then recharges for 70 seconds after the tenth use. It is dynamite, not a machine gun."]),
  })]),
});
export const DEEP_CAVERNS_INVENTORY = Object.freeze({
  item: sections(
    [item("deepslate_item","Deepslate","deep_caverns"),item("lapis_cube","Lapis","deep_caverns"),item("raw_gold","Raw Gold","deep_caverns"),item("raw_tungsten","Raw Tungsten","deep_caverns"),item("diamond","Diamond","deep_caverns")],
    [item("gold_bar","Gold Bar","deep_caverns"),item("tungsten_bar","Tungsten Bar","deep_caverns")]
  ),
  tool: craftedOnly([tool("gold_pick","Gold Pick","deep_caverns"),tool("tungsten_pick","Tungsten Pick","deep_caverns",["1% chance to instantly break a block; successful activations have a 5-second cooldown."]),tool("diamond_pick","Diamond Pick","deep_caverns",["Multiplies every item drop by ×4."])]),
  sword: craftedOnly([
    Object.freeze({ ...sword("lapis_sword","Lapis Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/lapis_sword.png" }),
    Object.freeze({ ...sword("gold_sword","Gold Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/gold_sword.png" }),
    Object.freeze({ ...sword("tungsten_sword","Tungsten Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/tungsten_sword.png" }),
    Object.freeze({ ...sword("diamond_sword","Diamond Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/diamond_sword.png" }),
  ]),
  artifact: craftedOnly([Object.freeze({
    id:"omnidraw_syringe",type:ARTIFACT_TYPES.ACTIVE,tags:[ITEM_TAGS.ARTIFACT],name:"Omnidraw Syringe",biomeId:"deep_caverns",origin:"Deep Caverns",category:"artifact",
    image:"./sprites/artifact/omnidraw_syringe.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Collects 30% of an active liquid source per use, equal to three Wood Bucket uses. Each 10% portion yields 1–5 items. Lab coat not included."]),
  })]),
});
export const LIQUID_INVENTORY = Object.freeze([
  withTags({id:"water",name:"Water",biomeId:"plains",inventorySection:"Natural",category:"liquid",image:"./sprites/liquid/water.png",count:0,biome:"Plains",unique:false},[ITEM_TAGS.ITEM,ITEM_TAGS.LIQUID,ITEM_TAGS.NATURAL]),
  withTags({id:"cold_water",name:"Cold Water",biomeId:"tundra",inventorySection:"Natural",category:"liquid",image:"./sprites/liquid/cold_water.png",count:0,biome:"Tundra",unique:false},[ITEM_TAGS.ITEM,ITEM_TAGS.LIQUID,ITEM_TAGS.NATURAL]),
  withTags({id:"petrol_can",name:"Petrol Can",biomeId:"jungle",inventorySection:"Crafted",category:"liquid",image:"./sprites/liquid/petrol_can.png",count:0,biome:"Jungle",unique:false},[ITEM_TAGS.ITEM,ITEM_TAGS.LIQUID,ITEM_TAGS.CRAFTED]),
  withTags({id:"liquid_poison",name:"Liquid Poison",biomeId:"jungle",category:"liquid",image:"./sprites/liquid/liquid_poison.png",count:0,biome:"Jungle",unique:false},[ITEM_TAGS.ITEM,ITEM_TAGS.LIQUID,ITEM_TAGS.NATURAL]),
  withTags({id:"seawater",name:"Seawater",biomeId:"ocean",inventorySection:"Natural",category:"liquid",image:"./sprites/liquid/seawater.png",count:0,biome:"Sunken Sea",unique:false},[ITEM_TAGS.ITEM,ITEM_TAGS.LIQUID,ITEM_TAGS.NATURAL]),
  withTags({id:"slag",name:"Slag",biomeId:"lava_fields",inventorySection:"Natural",category:"liquid",image:"./sprites/liquid/slag.png",count:0,biome:"Volcano",unique:false},[ITEM_TAGS.ITEM,ITEM_TAGS.LIQUID,ITEM_TAGS.NATURAL]),
]);
export const INVENTORY_ITEMS = Object.freeze([
  ...PLAINS_INVENTORY.item.Natural,...PLAINS_INVENTORY.item.Crafted,...PLAINS_INVENTORY.tool.Crafted,...PLAINS_INVENTORY.sword.Crafted,...PLAINS_INVENTORY.artifact.Crafted,
  ...TUNDRA_INVENTORY.item.Natural,...TUNDRA_INVENTORY.item.Crafted,...TUNDRA_INVENTORY.tool.Crafted,...TUNDRA_INVENTORY.sword.Crafted,...TUNDRA_INVENTORY.artifact.Crafted,
  ...CAVE_INVENTORY.item.Natural,...CAVE_INVENTORY.item.Crafted,...CAVE_INVENTORY.tool.Crafted,...CAVE_INVENTORY.sword.Crafted,...CAVE_INVENTORY.artifact.Crafted,
  ...JUNGLE_INVENTORY.item.Natural,...JUNGLE_INVENTORY.item.Crafted,...JUNGLE_INVENTORY.tool.Crafted,...JUNGLE_INVENTORY.sword.Crafted,...JUNGLE_INVENTORY.artifact.Crafted,
  ...SUNKEN_SEA_INVENTORY.item.Natural,...SUNKEN_SEA_INVENTORY.item.Crafted,...SUNKEN_SEA_INVENTORY.tool.Crafted,...SUNKEN_SEA_INVENTORY.sword.Crafted,...SUNKEN_SEA_INVENTORY.artifact.Crafted,
  ...VOLCANO_INVENTORY.item.Natural,...VOLCANO_INVENTORY.item.Crafted,...VOLCANO_INVENTORY.tool.Crafted,...VOLCANO_INVENTORY.sword.Crafted,...VOLCANO_INVENTORY.artifact.Crafted,
  ...DEEP_CAVERNS_INVENTORY.item.Natural,...DEEP_CAVERNS_INVENTORY.item.Crafted,...DEEP_CAVERNS_INVENTORY.tool.Crafted,...DEEP_CAVERNS_INVENTORY.sword.Crafted,...DEEP_CAVERNS_INVENTORY.artifact.Crafted,
  ...DESERT_INVENTORY.item.Natural,...DESERT_INVENTORY.item.Crafted,...DESERT_INVENTORY.tool.Crafted,...DESERT_INVENTORY.sword.Crafted,...DESERT_INVENTORY.artifact.Crafted,...LIQUID_INVENTORY,
]);
export function chunkItems(items, perRow=6) {
  if (!Array.isArray(items)) throw new TypeError("Items must be an array.");
  if (!Number.isInteger(perRow)||perRow<1) throw new RangeError("Items per row must be a positive integer.");
  const rows=[]; for(let i=0;i<items.length;i+=perRow) rows.push(items.slice(i,i+perRow)); return rows;
}
const ITEM_DESCRIPTIONS = Object.freeze({
  "wood_bucket": "A wooden bucket with big ambitions and absolutely no plumbing license. It handles liquids; please do not ask it to carry soup.",
  "rock_hopper": "A tiny floor patrol officer. It sees a dropped item and immediately decides that the item belongs in your Inventory.",
  "picking_gloves": "Instantly breaks a targeted block, because patience is a limited resource. Put the gloves on and point at the problem.",
  "item_grass": "A small green reminder that every legendary adventure begins by touching grass. Yes, really.",
  "pumpkin": "A pumpkin. Round, orange, and somehow more productive than most people before breakfast.",
  "wood_scrap": "Wood that has been through a difficult career change. Still useful, just a little emotionally splintered.",
  "sugar_cane": "Tall, sweet, and suspiciously good at standing around near water. Basically a plant with excellent posture.",
  "clay_ball": "A lump of clay with unlimited potential and zero plans for what to become.",
  "cobble_rock": "A rock that has met several other rocks and decided to form a committee. The committee is useful.",
  "emerald": "A shiny green reason to suddenly become very interested in the ground.",
  "yarn_ball": "A future crafting celebrity. It is waiting for Cotton Plants and Sheep to make their grand entrance.",
  "oak_planks": "Wood Scrap after a makeover, a haircut, and a very productive meeting with the Crafting Table.",
  "paper": "A surprisingly important rectangle. Great for writing plans, including plans to collect more paper.",
  "brick": "Clay that survived a very hot career interview and came out looking like proper building material.",
  "sweet_berry": "A little red snack from the frozen wilds. Looks friendly; disappears suspiciously fast.",
  "snowball": "Winter's simplest invention. Build a snowman, start a snowball fight, or just admire the world's coldest meatball.",
  "spruce_wood": "Northern timber with a serious expression. It has seen enough snow to stop being impressed by weather.",
  "ice_shard": "A tiny piece of frozen trouble. Pretty to look at, less fun to sit on.",
  "sapphire": "A blue gemstone hiding underground like it owes somebody money.",
  "sharp_stone": "A rock that has completed advanced studies in pointiness. Please respect its academic achievement.",
  "oak_pick": "Your first proper mining companion. It is mostly wood, determination, and a questionable work-life balance.",
  "rock_pick": "A Pick that has embraced its name with absolutely no subtlety. Very committed to the rock theme.",
  "emerald_pick": "So green and shiny that nearby Emerald Ore may start asking for selfies.",
  "stone_dagger": "A compact blade for when the wilderness gets rude and you would like to reply.",
  "ice_pick": "A chilly specialist with a serious grudge against Ice Blocks. Other blocks are not invited to its one-click club.",
  "sapphire_dagger": "A blue-edged reminder that gemstones are not only for looking expensive.",
  "sapphire_pick": "A frozen-frontier upgrade. It looks like it could negotiate with a glacier and win.",
  "cold_water": "Water that spent a little too long outside. Refreshing, assuming your teeth are prepared.",
  "water": "The original liquid. Clear, useful, and somehow still not enough when you are thirsty.",
  "omnidraw_syringe": "A precision liquid collector that looks like it belongs in a very questionable science lab.",
  "deepslate_item": "A dark, dense stone from a place where sunlight has officially given up.",
  "lapis_cube": "Blue mineral packed into a neat little cube. Someone clearly enjoys tidy rocks.",
  "raw_gold": "Gold before its glow-up. Still valuable, just currently dressed like a potato.",
  "gold_bar": "Raw Gold after a luxury spa treatment. It now expects to be addressed as Your Shiny-ness.",
  "raw_tungsten": "A stubborn mineral that looks like it would refuse to move even if politely asked.",
  "tungsten_bar": "Tungsten after industrial-strength encouragement. Heavy, serious, and not here for small talk.",
  "diamond": "A very expensive rock with excellent public relations.",
  "gold_pick": "A golden Pick that mines like royalty and probably expects a throne made of Deepslate.",
  "tungsten_pick": "A heavyweight workhorse. It does not rush; it simply makes the loot pile reconsider its life choices.",
  "diamond_pick": "A diamond-tipped statement piece. It has a special understanding with Diamond Ore, and that understanding is expensive.",
  "lapis_sword": "A blade with a blue mineral finish. Stylish enough for a cave fashion show.",
  "gold_sword": "A golden sword. It may be shiny, but it still has a job to do.",
  "tungsten_sword": "A serious blade for serious situations. Smiling is optional; swinging is not.",
  "diamond_sword": "A diamond blade that makes every fight look like an expensive hobby.",
  "stone_item": "A stone from the Cave. It is not rare, but it has excellent underground networking.",
  "coal": "A dark lump with one job: help something else become much hotter than it is.",
  "raw_copper": "Copper Ore before the Furnace turns it into something with better manners.",
  "raw_iron": "Iron Ore in its natural, slightly dusty working clothes.",
  "raw_lead": "Lead Ore. Heavy vibes, heavier material.",
  "copper_bar": "Copper after a hot makeover. Now ready to be useful and conduct itself properly.",
  "iron_bar": "Iron in a tidy bar shape. Reliable, sturdy, and not particularly interested in drama.",
  "lead_bar": "A refined bar with the personality of a paperweight and the mass to prove it.",
  "stone_pick": "A dependable Cave companion. It has traded splinters for a much more serious rock collection.",
  "copper_pick": "A copper upgrade with enough confidence to challenge the underground.",
  "iron_pick": "The dependable colleague of the Pick family. Shows up, does the job, asks for no applause.",
  "copper_dagger": "A copper blade with a point to make. Several, technically.",
  "iron_sword": "A reliable iron blade. Not fancy, not fragile, and not interested in excuses.",
  "lead_sword": "A sword with a very heavy opinion about gravity.",
  "item_sand": "A handful of Desert. It gets everywhere, including places you did not know existed.",
  "item_cactus": "A cactus harvested into a portable bundle of bad hugs.",
  "jungle_wood": "Timber from the Jungle canopy. It has probably heard a parrot yell something inappropriate.",
  "poison_spike": "A sharp souvenir from a Jungle trap. The souvenir shop strongly recommends gloves.",
  "peat": "Dense Jungle fuel. It looks like dirt, but it has a surprisingly hot career ahead.",
  "raw_nickel": "Nickel Ore waiting for its Furnace appointment. Please take a number.",
  "jade": "Raw Jade: green, gorgeous, and still a little rough around the edges.",
  "raw_titanium": "Titanium in its unrefined form. Even now, it looks like it has a gym membership.",
  "manganese": "A useful mineral with a name that sounds like a very serious dance move.",
  "cupronickel_ingot": "Copper and Nickel have teamed up. Their band is called The Alloy Boys.",
  "invar_plate": "An iron-nickel plate built for tough work and extremely boring structural meetings.",
  "nickel_ingot": "Nickel Ore after processing. It has finally stopped being raw about everything.",
  "nickel_rod": "Nickel shaped into a rod. It has chosen the straight and narrow.",
  "titanium_bar": "A strong, lightweight bar with main-character energy.",
  "nickel_alloy_pick": "A balanced alloy Pick. Jungle rocks have been advised to cooperate.",
  "jade_pick": "A green gemstone Pick with enough style to make mining look like a fashion choice.",
  "titanium_pick": "A Titanium Pick: light on its feet, heavy on the results.",
  "nickel_sword": "An alloy blade with a polished attitude and a very tidy edge.",
  "jade_sword": "A green gemstone blade. It is beautiful, but please do not use it as jewelry.",
  "titanium_sword": "A strong titanium blade built for people who prefer their problems solved decisively.",
  "petrol_can": "A portable can of petrol used as fuel in the Furnace. Useful fuel, terrible picnic companion.",
  "flint": "Flint from Cave Gravel, ready to spark against Steel.",
  "frozen_cobble_rock": "A chunk of cobblestone held together by ancient ice.",
  "permafrost_shards": "Sharp fragments shed from Budding Permafrost.",
  "permafrost_core": "A dense frozen core mined from Permafrost Core Ore.",
  "cthonic_ice_shards": "Fragments of deep-earth ice from Cthonic Ice Ore.",
  "spruce_planks": "Spruce Wood cut into sturdy planks for cold-climate tools.",
  "steel_bar": "Iron refined with Coal into a strong Steel Bar.",
  "reinforced_emerald_pick": "An Emerald Pick strengthened for extra damage and doubled mining drops.",
  "shovel": "A Tundra Shovel that instantly clears Berry Bushes and Snow.",
  "permafrost_pick": "An ancient ice Pick that breaks Tundra blocks instantly and resists the Freezing cooldown penalty.",
  "lead_pick": "A heavy Lead Pick with more Block Damage than Iron.",
  "steel_pick": "A Steel Pick stronger than Lead and slightly below Gold.",
  "emerald_pendant": "Adds 15 Block Damage while equipped.",
  "permafrost_pendant": "Keeps Freezing active in every biome and overrides Furnace Warm.",
  "permafrost_shield": "Adds Block Damage while Freezing is active: 25%, or 50% in Tundra.",
  "flint_and_steel": "Ignites a block for 35% of its maximum HP, or instantly destroys Plants. Cooldown: 10 seconds.",
  "liquid_poison": "A Jungle liquid that looks like it should come with a warning label and a lawyer.",
  "sand_pebble": "A tiny sandstone fragment. It is small, but it has big desert energy.",
  "ancient_inscription": "A mysterious old message. The translation is either important history or someone's shopping list.",
  "topaz": "A golden-orange gemstone that catches the light and your attention span.",
  "glass_shard": "A sharp piece of glass. Handle with care; it has already had one bad day.",
  "cactus_pick": "A prickly Pick with a strong Desert accent. It is not big on handshakes.",
  "sand_pick": "A sandy relic of a Pick. It has survived the Desert and several questionable design meetings.",
  "topaz_pick": "A Topaz-topped Pick with enough sparkle to distract the rocks before work begins.",
  "cactus_sword": "A cactus blade. It is sharp, prickly, and absolutely not suitable for hugging.",
  "sand_sword": "A blade shaped from Desert materials. It has a habit of getting everywhere.",
  "topaz_sword": "A Topaz blade with a golden glow. Even the scabbard feels underdressed.",
  "sea_sand": "Sand from the Sunken Sea floor. It is basically beach sand with a deep-sea experience.",
  "sea_rock": "A sturdy rock shaped by the sea. It has spent ages being pushed around and is now quite solid.",
  "prismarine_crystal": "A living-looking crystal from a Budding Prismarine Crystal. It is not a houseplant, despite appearances.",
  "raw_cobalt": "Cobalt Ore waiting for refinement. It is currently in its unpolished phase.",
  "raw_chromium": "Raw Chromium with a naturally metallic attitude. The Furnace will handle the rest.",
  "sodium": "A reactive mineral with a dramatic personality. Best not to startle it.",
  "aquamarine": "A clear blue gemstone from the Sunken Sea\u0027s deep waters. It has excellent underwater lighting.",
  "pearl": "A smooth pearl made from Sea Sand and Prismarine Crystal. The ocean has been doing crafts again.",
  "inconel_plate": "A heat-resistant alloy plate. It looks calm because it has already made peace with extreme temperatures.",
  "chromarine_ingot": "A blue-green alloy with three minerals in one group project. Somehow everyone contributed.",
  "salt": "Salt refined from the Sunken Sea. Finally, a reason to say this grind needs seasoning.",
  "abyssalite_plate": "A dense abyssal alloy plate. Built like a submarine door and twice as difficult to impress.",
  "cobalt_ingot": "Cobalt after a Furnace makeover. It has gone from raw potential to solid plans.",
  "chromium_plate": "A hardened Chromium plate. Shiny enough to reflect your questionable crafting decisions.",
  "seawater": "Water from the Sunken Sea: a portable reminder that the ocean is mostly water. Science remains undefeated.",
  "prismarine_pick": "A crystal-headed Pick with an underwater glow. It mines like the sea has a deadline.",
  "sodium_pick": "A mineral Pick with a reactive streak. Keep it away from dramatic chemistry experiments.",
  "aquamarine_pick": "A blue gemstone Pick that looks like it was designed by the ocean's interior decorator.",
  "chromarine_pick": "A deep-sea masterpiece. Its color scheme says treasure; its expression says overtime.",
  "prismarine_sword": "A luminous Prismarine blade. It looks magical, even when it is just standing there.",
  "chromium_sword": "A durable Chromium blade with a polished finish and very little patience.",
  "inconel_sword": "An Inconel blade made for rough days and heat-related inconveniences.",
  "chromarine_sword": "A deep-blue alloy blade with an oceanic glow and a very sharp personality.",
  "tuff_rock": "A rough volcanic stone. It has been through a lot and refuses to become softer about it.",
  "rose_quartz": "A pink mineral fragment from the Volcano. Even lava has a delicate side, apparently.",
  "brimstone": "Volcanic material with a smell that suggests the mountain is cooking something questionable.",
  "cinnabar_crystal": "A vivid red crystal. It looks expensive and mildly suspicious.",
  "obsidian_shards": "Sharp volcanic glass. Nature's way of saying do not run barefoot here.",
  "sulfer_dust": "A fine volcanic powder. It is the seasoning nobody asked for, but the Furnace appreciates.",
  "tuff_pick": "A volcanic Pick made for blocks that think they are indestructible. Confidence is included.",
  "rose_quartz_pick": "A pink crystal Pick. Cute appearance, absolutely serious mining attitude.",
  "cinnabar_pick": "A red crystal Pick with a volcanic temper and excellent work ethic.",
  "obsidian_pick": "A dark glass-edged Pick. It has seen the Volcano and decided everything else is a warm-up.",
  "tuff_sword": "A heavy volcanic blade. It is less of a conversation starter and more of a conversation ender.",
  "rose_quartz_sword": "A rose-pink blade. Pretty enough for a display case, sharp enough to leave it.",
  "cinnabar_sword": "A red mineral sword with a fiery look. No actual relationship advice included.",
  "obsidian_sword": "A dark glass-edged blade. It looks like a final boss reward because it basically is one.",
  "dynamite": "A small package with a very loud opinion about overcrowded blocks. It has 10 uses per cycle, a 5-second cooldown between uses, then recharges for 70 seconds after the tenth use. Please admire it from a sensible distance.",
  "slag": "Molten amber liquid from the Volcano. It is technically a resource and emotionally a hazard."
});;
const ORIGIN_BLOCKS = Object.freeze({
  item_grass: ["plains", "grass"], pumpkin: ["plains", "pumpkin_block"],
  wood_scrap: ["plains", "oak_log"], sugar_cane: ["plains", "sugar_cane_crops"],
  clay_ball: ["plains", "clay"], cobble_rock: ["plains", "cobblestone"],
  emerald: ["plains", "emerald_ore"],
  sweet_berry: ["tundra", "berry_bush"], snowball: ["tundra", "snow"],
  spruce_wood: ["tundra", "spruce_log"], ice_shard: ["tundra", "ice_block"],
  sapphire: ["tundra", "sapphire_ore"],
  frozen_cobble_rock: ["tundra", "frozen_cobblestone"], permafrost_shards: ["tundra", "budding_permafrost"],
  permafrost_core: ["tundra", "permafrost_core_ore"], cthonic_ice_shards: ["tundra", "cthonic_ice_ore"],
  flint: ["cave", "gravel"],
  stone_item: ["cave", "stone_block"], coal: ["cave", "coal_ore"],
  raw_copper: ["cave", "copper_ore"], raw_iron: ["cave", "iron_ore"], raw_lead: ["cave", "lead_ore"],
  deepslate_item:["deep_caverns","deepslate_block"],lapis_cube:["deep_caverns","lapis_ore"],raw_gold:["deep_caverns","gold_ore"],raw_tungsten:["deep_caverns","tungsten_ore"],diamond:["deep_caverns","diamond_ore"],item_sand:["desert","sand_block"],item_cactus:["desert","cactus_block"],sand_pebble:["desert","sandstone_block"],ancient_inscription:["desert","suspicious_sand"],topaz:["desert","topaz_ore"],
  jungle_wood:["jungle","jungle_log"],poison_spike:["jungle","spike_trap_block"],peat:["jungle","peat_block"],raw_nickel:["jungle","nickel_ore"],jade:["jungle","jade_ore"],raw_titanium:["jungle","titanium_ore"],manganese:["jungle","manganese_ore"],
  sea_sand:["ocean","sea_sand_block"],sea_rock:["ocean","sea_rock_block"],prismarine_crystal:["ocean","budding_prismarine_crystal"],
  raw_cobalt:["ocean","cobalt_ore"],raw_chromium:["ocean","chromium_ore"],sodium:["ocean","sodium_ore"],aquamarine:["ocean","aquamarine_ore"],
  tuff_rock:["lava_fields","tuff_block"],rose_quartz:["lava_fields","rose_quartz_block"],
  brimstone:["lava_fields","brimstone_block"],cinnabar_crystal:["lava_fields","cinnabar_ore"],
  obsidian_shards:["lava_fields","obsidian_block"],
});
export function getItemDetails(id, _fallbackTag) {
 const entry=INVENTORY_ITEMS.find(candidate=>candidate.id===id); if(!entry)return null;
 const source=hasItemTag(entry,ITEM_TAGS.NATURAL)?ORIGIN_BLOCKS[id]:null;
 const sourceBlock=source
  ? (BLOCKS_BY_BIOME[source[0]]||[]).find(block=>block.id===source[1])
    || Object.values(BLOCKS_BY_SUBBIOME).flat().find(block=>block.id===source[1])
  : null;
 const origin=source?{name:source[1].replaceAll("_"," ").replace(/\b\w/g,letter=>letter.toUpperCase()),image:sourceBlock?.image??`./sprites/block/${source[0]}/${source[1]}.png`,spawnChance:sourceBlock?.spawnRate??null}
  :typeof entry.origin==="string"?{name:entry.origin,image:null,spawnChance:null}:null;
 return {...entry,tags:getItemTags(entry),description:Object.hasOwn(ITEM_DESCRIPTIONS,id)?ITEM_DESCRIPTIONS[id]:entry.disabled?"":"A curious item waiting to be discovered.",origin};
}
const COUNT_SUFFIXES=["","k","M","B","T","Qa","Qi","Sx","Sp","Oc","No","Dc"];
export function formatItemCount(value) {
 if(!Number.isFinite(value)||value<0)throw new RangeError("Item count must be a non-negative finite number.");
 const count=Math.floor(value); if(count<1000)return String(count);
 const tier=Math.floor(Math.log10(count)/3); if(tier>=COUNT_SUFFIXES.length)return `1e${tier*3}`;
 return `${Math.floor(count/(1000**tier))}${COUNT_SUFFIXES[tier]}`;
}
