import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME } from "./game.js?v=plains-river-content-20261219";

export const INVENTORY_CATEGORIES = Object.freeze([
  Object.freeze({ id: "item", label: "Item" }),
  Object.freeze({ id: "liquid", label: "Liquid" }),
  Object.freeze({ id: "tool", label: "Tool" }),
  Object.freeze({ id: "sword", label: "Sword" }),
  Object.freeze({ id: "artifact", label: "Artifact" }),
  Object.freeze({ id: "skill_tree", label: "Skill Tree" }),
]);
const item = (id, name, biome) => Object.freeze({ id, name, biomeId: biome, image: `./sprites/item/${biome}/${id}.png`, count: 0, unique: false });
const tool = (id, name, biome, abilities = []) => Object.freeze({ id, name, biomeId: biome, category: "tool", image: `./sprites/tool/${biome}/${id}.png`, count: 0, unique: true, abilities: Object.freeze(abilities) });
const sword = (id, name, biome) => Object.freeze({ id, name, biomeId: biome, category: "sword", image: `./sprites/tool/${biome}/${id}.png`, count: 0, unique: true });
const sections = (natural = [], crafted = []) => Object.freeze({ Natural: Object.freeze(natural), Crafted: Object.freeze(crafted) });
const craftedOnly = (crafted = []) => Object.freeze({ Crafted: Object.freeze(crafted.map((entry) => Object.freeze({ ...entry, unique: true }))) });
export const PLAINS_INVENTORY = Object.freeze({
  item: sections(
    [
      item("item_grass","Grass","plains"),
      item("pumpkin","Pumpkin","plains"),
      item("wood_scrap","Wood Scrap","plains"),
      item("sugar_cane","Sugar Cane","plains"),
      item("clay_ball","Clay Ball","plains"),
      item("cobble_rock","Cobble Rock","plains"),
      item("emerald","Emerald","plains"),
      Object.freeze({ ...item("yarn_ball","Yarn Ball","plains"), origin:"Cotton Plant / Sheep (Coming Soon)" }),
    ],
    [
      item("oak_planks","Oak Planks","plains"),
      item("paper","Paper","plains"),
      item("brick","Bricks","plains"),
    ]
  ),
  tool: craftedOnly([tool("sharp_stone","Sharp Stone","plains",["Block Dmg +2 when mining Oak Log"]),tool("oak_pick","Wood Pick","plains",["Block Dmg -1 when mining Emerald Ore"]),tool("rock_pick","Rock Pick","plains"),tool("emerald_pick","Emerald Pick","plains",["+1 Emerald when mining Emerald Ore"])]),
  sword: craftedOnly([sword("stone_dagger","Stone Dagger","plains")]),
  artifact: craftedOnly([
    Object.freeze({
      id:"wood_bucket",name:"Wood Bucket",biomeId:"plains",origin:"Plains",category:"artifact",
      image:"./sprites/artifact/wood_bucket.png",count:0,unique:true,disabled:false,
      abilities:Object.freeze(["Collects one 10% portion per use; yields 1–5 items. Five uses, then a 10-second cooldown."]),
    }),
    Object.freeze({
      id:"rock_hopper",name:"Rock Hopper",biomeId:"plains",origin:"Plains",category:"artifact",
      image:"./sprites/artifact/rock_hopper.png",count:0,unique:true,disabled:false,
      abilities:Object.freeze(["Automatically collects world drops with 10 seconds or less remaining; instantly collects transformed drops"]),
    }),
    Object.freeze({
      id:"picking_gloves",name:"Picking Gloves",biomeId:"plains",origin:"Plains",category:"artifact",
      image:"./sprites/artifact/picking_gloves.png",count:0,unique:true,disabled:false,
      abilities:Object.freeze(["Drag onto a block to break it instantly; 5 uses before a 30-second cooldown"]),
    }),
  ]),
});
export const TUNDRA_INVENTORY = Object.freeze({
  item: sections([item("sweet_berry","Sweet Berry","tundra"),item("snowball","Snowball","tundra"),item("spruce_wood","Spruce Wood","tundra"),item("ice_shard","Ice Shard","tundra"),item("sapphire","Sapphire","tundra")]),
  tool: craftedOnly([tool("ice_pick","Ice Pick","tundra",["Instantly breaks Ice Block in one click, regardless of its HP"]),tool("sapphire_pick","Sapphire Pick","tundra")]),
  sword: craftedOnly([sword("sapphire_dagger","Sapphire Dagger","tundra")]), artifact: craftedOnly(),
});
export const CAVE_INVENTORY = Object.freeze({
  item: sections(
    [item("stone_item","Stone","cave"),item("coal","Coal","cave"),item("raw_copper","Raw Copper","cave"),item("raw_iron","Raw Iron","cave"),item("raw_lead","Raw Lead","cave")],
    [item("copper_bar","Copper Bar","cave"),item("iron_bar","Iron Bar","cave"),item("lead_bar","Lead Bar","cave")]
  ),
  tool: craftedOnly([tool("stone_pick","Stone Pick","cave"),tool("copper_pick","Copper Pick","cave"),tool("iron_pick","Iron Pick","cave")]),
  sword: craftedOnly([sword("copper_dagger","Copper Dagger","cave"),sword("iron_sword","Iron Sword","cave"),sword("lead_sword","Lead Sword","cave")]),
  artifact: craftedOnly(),
});
export const DESERT_INVENTORY = Object.freeze({
  item: sections([item("item_sand","Sand","desert"),item("item_cactus","Cactus","desert"),item("sand_pebble","Sand Pebble","desert"),item("ancient_inscription","Ancient Inscription","desert"),item("topaz","Topaz","desert")],[item("glass_shard","Glass Shard","desert")]),
  tool: craftedOnly([tool("cactus_pick","Cactus Pick","desert"),tool("sand_pick","Sand Pick","desert"),tool("topaz_pick","Topaz Pick","desert")]),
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
    tool("nickel_alloy_pick","Nickel Alloy Pick","jungle"),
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
    tool("prismarine_pick","Prismarine Pick","ocean"),
    tool("sodium_pick","Sodium Pick","ocean"),
    tool("aquamarine_pick","Aquamarine Pick","ocean"),
    tool("chromarine_pick","Chromarine Pick","ocean"),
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
    tool("obsidian_pick","Obsidian Pick","lava_fields"),
  ]),
  sword: craftedOnly([
    sword("tuff_sword","Tuff Sword","lava_fields"),
    sword("rose_quartz_sword","Rose Quartz Sword","lava_fields"),
    sword("cinnabar_sword","Cinnabar Sword","lava_fields"),
    sword("obsidian_sword","Obsidian Sword","lava_fields"),
  ]),
  artifact: craftedOnly([Object.freeze({
    id:"dynamite",name:"Dynamite",biomeId:"lava_fields",origin:"Volcano",category:"artifact",
    image:"./sprites/artifact/dynamite.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Drag onto the block area to destroy 10 blocks instantly, even without an active Liquid Source.","10 uses per cycle; 5-second cooldown between uses, then recharges for 70 seconds after the tenth use."]),
  })]),
});
export const DEEP_CAVERNS_INVENTORY = Object.freeze({
  item: sections(
    [item("deepslate_item","Deepslate","deep_caverns"),item("lapis_cube","Lapis","deep_caverns"),item("raw_gold","Raw Gold","deep_caverns"),item("raw_tungsten","Raw Tungsten","deep_caverns"),item("diamond","Diamond","deep_caverns")],
    [item("gold_bar","Gold Bar","deep_caverns"),item("tungsten_bar","Tungsten Bar","deep_caverns")]
  ),
  tool: craftedOnly([tool("gold_pick","Gold Pick","deep_caverns"),tool("tungsten_pick","Tungsten Pick","deep_caverns",["Drops +3 from blocks in Deep Caverns and earlier biomes; +1 from Gold, Tungsten, and Diamond Ore"]),tool("diamond_pick","Diamond Pick","deep_caverns",["2× Block Dmg when mining Diamond Ore","+2 Diamond when mining Diamond Ore"])]),
  sword: craftedOnly([
    Object.freeze({ ...sword("lapis_sword","Lapis Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/lapis_sword.png" }),
    Object.freeze({ ...sword("gold_sword","Gold Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/gold_sword.png" }),
    Object.freeze({ ...sword("tungsten_sword","Tungsten Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/tungsten_sword.png" }),
    Object.freeze({ ...sword("diamond_sword","Diamond Sword","deep_caverns"), image:"./sprites/tool/deep_caverns/diamond_sword.png" }),
  ]),
  artifact: craftedOnly([Object.freeze({
    id:"omnidraw_syringe",name:"Omnidraw Syringe",biomeId:"deep_caverns",origin:"Deep Caverns",category:"artifact",
    image:"./sprites/artifact/omnidraw_syringe.png",count:0,unique:true,disabled:false,abilities:Object.freeze(["Collects 30% per use, equal to three Wood Bucket uses; each 10% portion yields 1–5 items."]),
  })]),
});
export const LIQUID_INVENTORY = Object.freeze([
  Object.freeze({id:"water",name:"Water",biomeId:"plains",category:"liquid",image:"./sprites/liquid/water.png",count:0,biome:"Plains",tag:"Liquid",unique:false}),
  Object.freeze({id:"cold_water",name:"Cold Water",biomeId:"tundra",category:"liquid",image:"./sprites/liquid/cold_water.png",count:0,biome:"Tundra",tag:"Liquid",unique:false}),
  Object.freeze({id:"petrol_can",name:"Petrol Can",biomeId:"jungle",category:"liquid",image:"./sprites/liquid/petrol_can.png",count:0,biome:"Jungle",tag:"Liquid",unique:false}),
  Object.freeze({id:"liquid_poison",name:"Liquid Poison",biomeId:"jungle",category:"liquid",image:"./sprites/liquid/liquid_poison.png",count:0,biome:"Jungle",tag:"Liquid",unique:false}),
  Object.freeze({id:"seawater",name:"Seawater",biomeId:"ocean",category:"liquid",image:"./sprites/liquid/seawater.png",count:0,biome:"Sunken Sea",tag:"Liquid",unique:false}),
  Object.freeze({id:"slag",name:"Slag",biomeId:"lava_fields",category:"liquid",image:"./sprites/liquid/slag.png",count:0,biome:"Volcano",tag:"Liquid",unique:false}),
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
 wood_bucket:"A wooden bucket that collects one 10% portion of an active liquid source per use, yielding 1–5 items. It has five uses before a 10-second cooldown.",
 rock_hopper:"Automatically collects world drops when 10 seconds or less remain, and immediately collects items when they transform.",
 picking_gloves:"A sturdy pair of gloves that instantly breaks a targeted block. Holds 5 uses and recharges after a 30-second cooldown.",
 item_grass:"A little piece of the world. It looks ordinary, but every journey starts somewhere.",
  pumpkin:"A ripe pumpkin harvested from a Pumpkin Block in the Plains.",
  wood_scrap:"A rough piece of timber left behind after gathering wood.",
  sugar_cane:"A tall river plant gathered from Sugar Cane Crops.",
  clay_ball:"A soft lump of clay collected from Clay in the River.",
  cobble_rock:"A sturdy stone fragment. Useful, dependable, and not very comfortable to carry.",
  emerald:"A bright green gem that seems far too valuable to leave lying around.",
  yarn_ball:"A natural material planned for future Cotton Plant blocks and Sheep mobs. It cannot be obtained yet.",
  oak_planks:"Oak Planks crafted from Wood Scrap at the Crafting Table.",
  paper:"Paper crafted from Wood Scrap and Sugar Cane.",
  brick:"Bricks fired from Clay Balls and Wood Scrap in the Furnace.",sweet_berry:"A bright berry that brings a little colour to the frozen landscape.",snowball:"A tightly packed ball of snow. Cold, round, and ready to be thrown.",spruce_wood:"A piece of hardy wood gathered from the northern forest.",ice_shard:"A sharp fragment of clear ice that catches the light.",sapphire:"A precious blue gemstone hidden beneath the frozen ground.",sharp_stone:"A carefully sharpened stone that improves your basic damage.",oak_pick:"A simple wooden pick made for getting started. It improves damage against blocks.",rock_pick:"A rough but reliable pick for harder materials.",emerald_pick:"A brilliant pick with an unmistakable green shine.",stone_dagger:"A small stone blade. Better than facing the wilderness empty-handed.",ice_pick:"A cold-forged pick with 4 Block Dmg that instantly shatters Ice Blocks in one click, regardless of their HP.",sapphire_dagger:"A blue gemstone blade with a crisp edge.",sapphire_pick:"A powerful pick fitted with a sapphire head, delivering 7 total Block Dmg.",cold_water:"Water chilled by the frozen air of the Tundra.",water:"A clear and familiar liquid found in the Plains.",omnidraw_syringe:"An artifact that extracts 30% of an active liquid source per use, equal to three Wood Bucket uses. Each 10% portion yields 1–5 items.",
 deepslate_item:"A dense dark stone mined deep underground.",lapis_cube:"A compact piece of blue Lapis mineral.",raw_gold:"Unrefined gold ore ready for smelting.",gold_bar:"A refined gold ingot.",raw_tungsten:"Unrefined tungsten ore ready for smelting.",tungsten_bar:"A refined tungsten ingot.",diamond:"A brilliant diamond mined from the deepest deposits.",gold_pick:"A golden pick for deep mineral deposits with 10 Block Dmg.",tungsten_pick:"A tough tungsten pick with 12 Block Dmg. Grants +3 drops from blocks in Deep Caverns and earlier biomes, reduced to +1 for Gold, Tungsten, and Diamond Ore.",diamond_pick:"A diamond-tipped pick with 14 Block Dmg. Deals double Block Dmg to Diamond Ore and grants +2 extra Diamonds when mining it.",lapis_sword:"A sword set with blue Lapis.",gold_sword:"A bright golden sword.",tungsten_sword:"A heavy tungsten sword.",diamond_sword:"A sharp diamond sword.",stone_item:"A solid piece of stone mined from the Cave.",coal:"A lump of coal mined from a deep deposit.",raw_copper:"Unrefined copper ore ready for smelting.",raw_iron:"Unrefined iron ore ready for smelting.",raw_lead:"Unrefined lead ore ready for smelting.",copper_bar:"A refined copper ingot.",iron_bar:"A refined iron ingot.",lead_bar:"A refined lead ingot.",stone_pick:"A sturdy pick with 7 Block Dmg, made for mining underground stone.",copper_pick:"A copper pick with 8 Block Dmg for deeper mineral deposits.",iron_pick:"A durable iron pick with 9 Block Dmg.",copper_dagger:"A sharp copper dagger.",iron_sword:"A reliable iron sword.",lead_sword:"A heavy sword forged from lead.",item_sand:"Fine desert sand.",item_cactus:"A hardy cactus harvested from the Desert.",jungle_wood:"Timber gathered from the dense Jungle canopy.",poison_spike:"A sharp spike taken from a dangerous Jungle trap.",peat:"Dense organic fuel collected from Jungle peat beds.",raw_nickel:"Unrefined nickel ore ready for smelting.",jade:"A raw piece of deep green Jade.",raw_titanium:"Unrefined titanium ore ready for smelting.",manganese:"A valuable manganese mineral.",cupronickel_ingot:"A refined copper-nickel alloy ingot.",invar_plate:"A durable plate made from iron and nickel alloy.",nickel_ingot:"A refined nickel ingot.",nickel_rod:"A shaped nickel rod used in alloy crafting.",titanium_bar:"A refined titanium bar.",nickel_alloy_pick:"A balanced Nickel Alloy Pick with 30 Block Dmg.",jade_pick:"A Jade Pick with 40 Block Dmg.",titanium_pick:"A Titanium Pick with 50 Block Dmg.",nickel_sword:"A blade forged from nickel alloy.",jade_sword:"A green gemstone sword.",titanium_sword:"A strong sword forged from titanium.",petrol_can:"A portable can of petrol used by the Furnace and Alloy Smelter.",liquid_poison:"A dangerous liquid extracted from a Jungle Spike Trap.",sand_pebble:"A small fragment of weathered sandstone.",ancient_inscription:"An ancient fragment bearing mysterious markings.",topaz:"A precious golden-orange gemstone.",glass_shard:"A sharp fragment of glass made by smelting sand.",cactus_pick:"A cactus-handled pick with 16 Block Dmg.",sand_pick:"A balanced pick with 18 Block Dmg.",topaz_pick:"A Topaz-headed pick with 20 Block Dmg.",cactus_sword:"A blade made from tough cactus material.",sand_sword:"A sword shaped from compacted desert sand.",topaz_sword:"A gemstone sword set with brilliant Topaz.",
 sea_sand:"Fine sand gathered from the Sunken Sea floor.",
 sea_rock:"A dense rock shaped by the movement of the sea.",
 prismarine_crystal:"A bright crystal grown inside a Budding Prismarine Crystal.",
 raw_cobalt:"Unrefined cobalt ore ready for smelting.",
 raw_chromium:"Unrefined chromium ore ready for smelting.",
 sodium:"A reactive mineral collected from Sodium Ore.",
 aquamarine:"A clear blue gemstone found deep beneath the Sunken Sea.",
 pearl:"A smooth pearl formed from Sea Sand and Prismarine Crystal.",
 inconel_plate:"A heat-resistant alloy plate made with Nickel and Chromium.",
 chromarine_ingot:"A blue-green alloy combining Cobalt, Chromium, and Aquamarine.",
 salt:"Salt refined from Sodium, Seawater, and Coal.",
 abyssalite_plate:"A dense abyssal alloy plate reinforced with Tungsten.",
 cobalt_ingot:"Cobalt refined from Raw Cobalt in the Furnace.",
 chromium_plate:"A hardened plate refined from Raw Chromium in the Furnace.",
 seawater:"An unlimited seawater source collected from the Sunken Sea.",
 prismarine_pick:"A Prismarine Pick with 60 Block Dmg.",
 sodium_pick:"A Sodium Pick with 70 Block Dmg.",
 aquamarine_pick:"An Aquamarine Pick with 80 Block Dmg.",
 chromarine_pick:"A Chromarine Pick with 100 Block Dmg.",
 prismarine_sword:"A sword formed around a luminous Prismarine crystal.",
 chromium_sword:"A durable blade forged from Chromium.",
 inconel_sword:"A resilient alloy sword forged from Inconel.",
 chromarine_sword:"A deep-blue alloy sword forged from Chromarine.",
 tuff_rock:"A rough volcanic stone broken free from a Tuff Block.",
 rose_quartz:"A pink mineral fragment mined from Rose Quartz Block.",
 brimstone:"Sulfurous volcanic material gathered from Brimstone Block.",
 cinnabar_crystal:"A vivid red crystal extracted from Cinnabar Ore.",
 obsidian_shards:"Sharp volcanic glass fragments collected from Obsidian Block.",
 sulfer_dust:"A fine volcanic powder crafted from Brimstone and Tuff Rock.",
 tuff_pick:"A sturdy Tuff Pick with 110 Block Dmg.",
 rose_quartz_pick:"A Rose Quartz Pick with 120 Block Dmg.",
 cinnabar_pick:"A Cinnabar Pick with 130 Block Dmg.",
 obsidian_pick:"The strongest Volcano pick, delivering 140 Block Dmg.",
 tuff_sword:"A heavy volcanic blade formed from Tuff.",
 rose_quartz_sword:"A rose-pink sword set with Rose Quartz.",
 cinnabar_sword:"A red mineral blade forged around Cinnabar.",
 obsidian_sword:"A dark, glass-edged sword made from Obsidian.",
 dynamite:"An explosive Artifact that can be used anywhere on the block area, even when no Liquid Source is active, and instantly destroys 10 blocks per use. It has a 5-second cooldown between uses, then recharges for 70 seconds after the tenth use, without consuming other items.",
 slag:"An amber-colored molten liquid collected from the Volcano."
});
const ORIGIN_BLOCKS = Object.freeze({
  item_grass: ["plains", "grass"], pumpkin: ["plains", "pumpkin_block"],
  wood_scrap: ["plains", "oak_log"], sugar_cane: ["plains", "sugar_cane_crops"],
  clay_ball: ["plains", "clay"], cobble_rock: ["plains", "cobblestone"],
  emerald: ["plains", "emerald_ore"],
  sweet_berry: ["tundra", "berry_bush"], snowball: ["tundra", "snow"],
  spruce_wood: ["tundra", "spruce_log"], ice_shard: ["tundra", "ice_block"],
  sapphire: ["tundra", "sapphire_ore"],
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
export function getItemDetails(id, fallbackTag="Natural") {
 const entry=INVENTORY_ITEMS.find(candidate=>candidate.id===id); if(!entry)return null;
 const source=ORIGIN_BLOCKS[id];
 const sourceBlock=source
  ? (BLOCKS_BY_BIOME[source[0]]||[]).find(block=>block.id===source[1])
    || Object.values(BLOCKS_BY_SUBBIOME).flat().find(block=>block.id===source[1])
  : null;
 const origin=source?{name:source[1].replaceAll("_"," ").replace(/\b\w/g,letter=>letter.toUpperCase()),image:sourceBlock?.image??`./sprites/block/${source[0]}/${source[1]}.png`,spawnChance:sourceBlock?.spawnRate??null}
  :typeof entry.origin==="string"?{name:entry.origin,image:null,spawnChance:null}:null;
 return {...entry,description:Object.hasOwn(ITEM_DESCRIPTIONS,id)?ITEM_DESCRIPTIONS[id]:entry.disabled?"":"A curious item waiting to be discovered.",tag:entry.tag||fallbackTag,origin};
}
const COUNT_SUFFIXES=["","k","M","B","T","Qa","Qi","Sx","Sp","Oc","No","Dc"];
export function formatItemCount(value) {
 if(!Number.isFinite(value)||value<0)throw new RangeError("Item count must be a non-negative finite number.");
 const count=Math.floor(value); if(count<1000)return String(count);
 const tier=Math.floor(Math.log10(count)/3); if(tier>=COUNT_SUFFIXES.length)return `1e${tier*3}`;
 return `${Math.floor(count/(1000**tier))}${COUNT_SUFFIXES[tier]}`;
}
