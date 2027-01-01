import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS, BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, PLAYER_DAMAGE, createInitialState, getBlockDrops, mineBlock, randomBlock, reactWaterWithSlag } from "../src/game.js";

test("Plains blocks use the requested spawn rates", () => {
  assert.deepEqual(BLOCKS.map(({ name, spawnRate }) => [name, spawnRate]), [
    ["Grass", 40], ["Pumpkin Block", 10], ["Oak Log", 25], ["Cobblestone", 20], ["Emerald Ore", 5],
  ]);
  assert.equal(BLOCKS.reduce((sum, block) => sum + block.spawnRate, 0), 100);
});

test("Tundra blocks use the requested spawn rates", () => {
  assert.deepEqual(BLOCKS_BY_BIOME.tundra.map(({ name, spawnRate }) => [name, spawnRate]), [
    ["Berry Bush", 40], ["Snow", 25], ["Ice Block", 20], ["Spruce Log", 10], ["Sapphire Ore", 5],
  ]);
  assert.equal(BLOCKS_BY_BIOME.tundra.reduce((sum, block) => sum + block.spawnRate, 0), 100);
});

test("player default damage is 1", () => {
  assert.equal(PLAYER_DAMAGE, 1);
});

test("mining reduces the current block by one HP", () => {
  const state = { block: BLOCKS[0], hp: 5 };
  const result = mineBlock(state, PLAYER_DAMAGE, () => 0.99);
  assert.equal(result.broken, false);
  assert.equal(result.state.hp, 4);
  assert.equal(result.state.block.id, "grass");
});

test("breaking a block respawns from the selected biome", () => {
  const state = { block: BLOCKS[0], hp: 1 };
  const result = mineBlock(state, PLAYER_DAMAGE, () => 0.99, "tundra");
  assert.equal(result.broken, true);
  assert.equal(result.state.block.id, "sapphire_ore");
  assert.equal(result.state.hp, result.state.block.maxHp);
});

test("weighted random selection respects Plains probability intervals", () => {
  assert.equal(randomBlock(() => 0).id, "grass");
  assert.equal(randomBlock(() => 0.399999).id, "grass");
  assert.equal(randomBlock(() => 0.4).id, "pumpkin_block");
  assert.equal(randomBlock(() => 0.5).id, "oak_log");
  assert.equal(randomBlock(() => 0.75).id, "cobblestone");
  assert.equal(randomBlock(() => 0.95).id, "emerald_ore");
  assert.equal(randomBlock(() => 0.999).id, "emerald_ore");
});

test("weighted random selection respects Tundra probability intervals", () => {
  assert.equal(randomBlock(() => 0, "tundra").id, "berry_bush");
  assert.equal(randomBlock(() => 0.4, "tundra").id, "snow");
  assert.equal(randomBlock(() => 0.65, "tundra").id, "ice_block");
  assert.equal(randomBlock(() => 0.85, "tundra").id, "spruce_log");
  assert.equal(randomBlock(() => 0.95, "tundra").id, "sapphire_ore");
});

test("initial state uses the requested biome", () => {
  assert.equal(createInitialState(() => 0, "tundra").block.id, "berry_bush");
});

test("unknown biome and invalid random sources are rejected", () => {
  assert.throws(() => randomBlock(() => 0, "unknown"), RangeError);
  assert.throws(() => randomBlock(null), TypeError);
});

test("invalid damage is rejected", () => {
  assert.throws(() => mineBlock({ block: BLOCKS[0], hp: 5 }, 0), RangeError);
});


test("Water and Cold Water turn a Slag-covered Volcano block into Obsidian and consume the source", () => {
  const source = {
    block: BLOCKS_BY_BIOME.lava_fields[0],
    hp: 123,
    waterPuddle: true,
    waterPuddleType: "slag",
    waterSourcePercent: 20,
  };
  for (const itemId of ["water", "cold_water"]) {
    const result = reactWaterWithSlag(source, itemId, "lava_fields");
    assert.equal(result.reacted, true);
    assert.equal(result.consumedItem, true);
    assert.equal(result.state.block.id, "obsidian_block");
    assert.equal(result.state.hp, BLOCKS_BY_BIOME.lava_fields.find(block => block.id === "obsidian_block").maxHp);
    assert.equal(result.state.waterPuddle, false);
    assert.equal(result.state.waterPuddleType, null);
    assert.equal(result.state.waterSourcePercent, 0);
  }
});

test("Water cannot react outside a Slag source or outside Volcano", () => {
  const source = {
    block: BLOCKS_BY_BIOME.lava_fields[0],
    hp: 123,
    waterPuddle: true,
    waterPuddleType: "slag",
    waterSourcePercent: 20,
  };
  assert.equal(reactWaterWithSlag(source, "seawater", "lava_fields").reacted, false);
  assert.equal(reactWaterWithSlag(source, "water", "ocean").reacted, false);
  assert.equal(reactWaterWithSlag({ ...source, waterPuddle: false }, "water", "lava_fields").reacted, false);
  assert.equal(reactWaterWithSlag({ ...source, waterPuddleType: "water" }, "cold_water", "lava_fields").reacted, false);
});

test("breaking Grass drops one Grass inventory item", () => {
  const result = mineBlock({ block: BLOCKS[0], hp: 1 }, PLAYER_DAMAGE, () => 0.99, "plains");
  assert.equal(result.broken, true);
  assert.deepEqual(result.drops, [{ itemId: "item_grass", amount: 1 }]);
  assert.equal(getBlockDrops(BLOCKS[0])[0].itemId, "item_grass");
});

test("every non-Grass block has a matching resource drop", () => {
  const expected = { pumpkin_block: "pumpkin", oak_log: "wood_scrap", cobblestone: "cobble_rock", emerald_ore: "emerald", sugar_cane_crops: "sugar_cane", clay: "clay_ball", berry_bush: "sweet_berry", snow: "snowball", ice_block: "ice_shard", spruce_log: "spruce_wood", sapphire_ore: "sapphire", gravel:"flint", budding_permafrost:"permafrost_shards", frozen_cobblestone:"frozen_cobble_rock", sapphire_ore_frozen:"sapphire", permafrost_core_ore:"permafrost_core", cthonic_ice_ore:"cthonic_ice_shards", stone_block: "stone_item", coal_ore: "coal", copper_ore: "raw_copper", iron_ore: "raw_iron", lead_ore: "raw_lead", deepslate_block: "deepslate_item", lapis_ore: "lapis_cube", gold_ore: "raw_gold", tungsten_ore: "raw_tungsten", diamond_ore: "diamond", sand_block:"item_sand", cactus_block:"item_cactus", sandstone_block:"sand_pebble", suspicious_sand:"ancient_inscription", topaz_ore:"topaz", jungle_log:"jungle_wood", spike_trap_block:"poison_spike", peat_block:"peat", nickel_ore:"raw_nickel", jade_ore:"jade", titanium_ore:"raw_titanium", manganese_ore:"manganese", sea_sand_block:"sea_sand", sea_rock_block:"sea_rock", budding_prismarine_crystal:"prismarine_crystal", cobalt_ore:"raw_cobalt", chromium_ore:"raw_chromium", sodium_ore:"sodium", aquamarine_ore:"aquamarine", tuff_block:"tuff_rock", rose_quartz_block:"rose_quartz", brimstone_block:"brimstone", cinnabar_ore:"cinnabar_crystal", obsidian_block:"obsidian_shards" };
  for (const blocks of [...Object.values(BLOCKS_BY_BIOME), ...Object.values(BLOCKS_BY_SUBBIOME)]) for (const block of blocks) {
    if (block.id === "grass") continue;
    assert.deepEqual(getBlockDrops(block).map(({ itemId }) => itemId), [expected[block.id]]);
  }
});

test("Emerald Pick grants one bonus Emerald when Emerald Ore breaks",()=>{const ore=BLOCKS.find(block=>block.id==="emerald_ore");const r=mineBlock({block:ore,hp:1},1,()=>0,"plains","emerald_pick");assert.deepEqual(r.drops,[{itemId:"emerald",amount:2}])});test("fractional mining damage preserves decimal HP",()=>{const r=mineBlock({block:BLOCKS[0],hp:5},1.5,()=>0.99);assert.equal(r.broken,false);assert.equal(r.state.hp,3.5)});
test("Tundra block HP is at least three times the corresponding Plains progression",()=>{
 const plains=BLOCKS,tundra=BLOCKS_BY_BIOME.tundra;
 assert.deepEqual(tundra.map(block=>block.maxHp),[15,21,30,36,45]);
 assert.equal(tundra[0].maxHp,plains.find(block=>block.id==="grass").maxHp*3);
 assert.equal(tundra[4].maxHp,plains.find(block=>block.id==="emerald_ore").maxHp*3);
 assert.ok(tundra[3].maxHp >= plains.find(block=>block.id==="cobblestone").maxHp*3);
});
test("Cave blocks place Gravel before Stone and use the requested spawn rates",()=>{
 const cave=BLOCKS_BY_BIOME.cave;
 assert.deepEqual(cave.map(block=>block.id),["gravel","stone_block","coal_ore","copper_ore","iron_ore","lead_ore"]);
 assert.deepEqual(cave.map(block=>block.spawnRate),[30,30,18,12,7,3]);
 assert.deepEqual(cave.map(block=>block.maxHp),[36,45,63,90,108,135]);
 assert.equal(cave.reduce((sum,block)=>sum+block.spawnRate,0),100);
});
test("every Cave block drops its matching natural resource",()=>{
 const expected={gravel:"flint",stone_block:"stone_item",coal_ore:"coal",copper_ore:"raw_copper",iron_ore:"raw_iron",lead_ore:"raw_lead"};
 for(const block of BLOCKS_BY_BIOME.cave)assert.deepEqual(getBlockDrops(block),[{itemId:expected[block.id],amount:1}]);
});

test("Cave block HP is at least three times the corresponding Tundra progression",()=>{
 const tundra=BLOCKS_BY_BIOME.tundra,cave=BLOCKS_BY_BIOME.cave;
 assert.deepEqual(cave.map(block=>block.maxHp),[36,45,63,90,108,135]);
 assert.ok(cave.every(block=>block.maxHp>0));
});

test("Frozen Cave blocks use the approved spawn rates, HP, and drops",()=>{
 const frozen=BLOCKS_BY_SUBBIOME.tundra_frozen_cave;
 assert.deepEqual(frozen.map(({id})=>id),["budding_permafrost","frozen_cobblestone","sapphire_ore_frozen","permafrost_core_ore","cthonic_ice_ore"]);
 assert.deepEqual(frozen.map(({spawnRate})=>spawnRate),[40,25,18,12,5]);
 assert.deepEqual(frozen.map(({maxHp})=>maxHp),[45,63,45,90,135]);
 assert.equal(frozen.reduce((sum,block)=>sum+block.spawnRate,0),100);
 const drops={budding_permafrost:"permafrost_shards",frozen_cobblestone:"frozen_cobble_rock",sapphire_ore_frozen:"sapphire",permafrost_core_ore:"permafrost_core",cthonic_ice_ore:"cthonic_ice_shards"};
 for(const block of frozen)assert.deepEqual(getBlockDrops(block),[{itemId:drops[block.id],amount:block.id==="sapphire_ore_frozen"?2:1}]);
});

test("Ice Pick instantly breaks Ice Block regardless of remaining HP",()=>{const ice=BLOCKS_BY_BIOME.tundra.find(block=>block.id==="ice_block");const result=mineBlock({block:ice,hp:ice.maxHp},5,()=>0,"tundra","ice_pick");assert.equal(result.broken,true);assert.deepEqual(result.drops,[{itemId:"ice_shard",amount:1}]);assert.equal(result.state.hp,15);});
test("other picks do not instantly break Ice Block",()=>{const ice=BLOCKS_BY_BIOME.tundra.find(block=>block.id==="ice_block");const result=mineBlock({block:ice,hp:ice.maxHp},8,()=>0,"tundra","sapphire_pick");assert.equal(result.broken,false);assert.equal(result.state.hp,ice.maxHp-8);});


test("Grass has a 25 percent chance to spawn a water puddle", () => {
  let calls = 0;
  const wet = createInitialState(() => [0, 0.249][calls++], "plains");
  assert.equal(wet.waterPuddle, true);
  assert.equal(wet.waterSourcePercent, 10);
  calls = 0;
  assert.equal(createInitialState(() => [0, 0.25][calls++], "plains").waterPuddle, false);
});

test("non-Grass blocks never spawn water puddles", () => {
  const state = createInitialState(() => 0.4, "plains");
  assert.equal(state.block.id, "pumpkin_block");
  assert.equal(state.waterPuddle, false);
  assert.equal(state.waterSourcePercent, 0);
});

test("breaking a block rolls the puddle chance for the newly spawned Grass block", () => {
  const rolls = [0, 0.1];
  let index = 0;
  const result = mineBlock({ block: BLOCKS[1], hp: 1 }, 1, () => rolls[index++], "plains");
  assert.equal(result.state.block.id, "grass");
  assert.equal(result.state.waterPuddle, true);
});


test("liquid source protection prevents all mining damage and block destruction", () => {
  const sourceState = { block: BLOCKS[0], hp: 3, waterPuddle: true };
  let randomCalls = 0;
  const result = mineBlock(sourceState, 10, () => { randomCalls += 1; return 0.4; }, "plains", null, { protectLiquidSources: true });
  assert.equal(result.blockedByLiquid, true);
  assert.equal(result.broken, false);
  assert.equal(result.state.hp, 3);
  assert.equal(result.state.waterPuddle, true);
  assert.deepEqual(result.drops, []);
  assert.equal(randomCalls, 0);
});

test("a 101-percent source can be mined when Preserve Liquid Sources is enabled", () => {
  const sourceState = { block: BLOCKS[0], hp: 1, waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 101 };
  const result = mineBlock(sourceState, 1, () => 0.4, "plains", null, { protectLiquidSources: true });
  assert.equal(result.broken, true);
  assert.equal(result.blockedByLiquid, undefined);
});

test("unprotected liquid source disappears immediately when its block is destroyed", () => {
  const sourceState = { block: BLOCKS[0], hp: 1, waterPuddle: true };
  const result = mineBlock(sourceState, 1, () => 0.4, "plains", null, { protectLiquidSources: false });
  assert.equal(result.broken, true);
  assert.equal(result.state.block.id, "pumpkin_block");
  assert.equal(result.state.waterPuddle, false);
});

test("Jungle blocks follow the approved seven-block order and balanced spawn rates", () => {
 const jungle = BLOCKS_BY_BIOME.jungle;
 assert.deepEqual(jungle.map(block => block.id), ["jungle_log","spike_trap_block","peat_block","nickel_ore","jade_ore","titanium_ore","manganese_ore"]);
 assert.deepEqual(jungle.map(block => block.spawnRate), [28,22,14,11,9,9,7]);
 assert.equal(jungle.reduce((sum, block) => sum + block.spawnRate, 0), 100);
 assert.deepEqual(jungle.map(block => block.maxHp), [1215,1458,1701,2187,2430,2916,3645]);
});
test("Jungle block selection respects rarity thresholds", () => {
 const rolls = [0,0.29,0.51,0.65,0.76,0.85,0.94];
 assert.deepEqual(rolls.map(roll => randomBlock(() => roll, "jungle").id),
  ["jungle_log","spike_trap_block","peat_block","nickel_ore","jade_ore","titanium_ore","manganese_ore"]);
});
test("Jungle blocks drop their corresponding resources", () => {
 const expected = {
  jungle_log:"jungle_wood",spike_trap_block:"poison_spike",peat_block:"peat",
  nickel_ore:"raw_nickel",jade_ore:"jade",titanium_ore:"raw_titanium",manganese_ore:"manganese",
 };
 for (const block of BLOCKS_BY_BIOME.jungle) assert.deepEqual(getBlockDrops(block), [{itemId:expected[block.id],amount:1}]);
});

test("Desert blocks follow Sand to Topaz rarity order and triple Deep Caverns HP",()=>{
 const desert=BLOCKS_BY_BIOME.desert,deep=BLOCKS_BY_BIOME.deep_caverns;
 assert.deepEqual(desert.map(block=>block.id),["sand_block","cactus_block","sandstone_block","suspicious_sand","topaz_ore"]);
 assert.deepEqual(desert.map(block=>block.maxHp),deep.map(block=>block.maxHp*3));
 assert.deepEqual(desert.map(block=>block.spawnRate),[40,25,18,12,5]);
 assert.equal(desert.reduce((sum,block)=>sum+block.spawnRate,0),100);
});
test("Desert blocks drop the specified items",()=>{
 const expected={sand_block:"item_sand",cactus_block:"item_cactus",sandstone_block:"sand_pebble",suspicious_sand:"ancient_inscription",topaz_ore:"topaz"};
 for(const block of BLOCKS_BY_BIOME.desert)assert.deepEqual(getBlockDrops(block),[{itemId:expected[block.id],amount:1}]);
});

test("Deep Caverns blocks follow Deepslate to Diamond rarity order",()=>{
 const deep=BLOCKS_BY_BIOME.deep_caverns;
 assert.deepEqual(deep.map(block=>block.id),["deepslate_block","lapis_ore","gold_ore","tungsten_ore","diamond_ore"]);
 assert.deepEqual(deep.map(block=>block.spawnRate),[40,25,18,12,5]);
 assert.equal(deep.reduce((sum,block)=>sum+block.spawnRate,0),100);
});
test("Deep Caverns block HP is at least three times the corresponding Cave progression",()=>{
 const cave=BLOCKS_BY_BIOME.cave,deep=BLOCKS_BY_BIOME.deep_caverns;
 assert.deepEqual(deep.map(block=>block.maxHp),[135,189,270,324,405]);
 assert.ok(deep.every((block,index)=>block.maxHp>=cave[index].maxHp*3));
});
test("Deep Caverns blocks drop their corresponding inventory resources",()=>{
 const expected={deepslate_block:"deepslate_item",lapis_ore:"lapis_cube",gold_ore:"raw_gold",tungsten_ore:"raw_tungsten",diamond_ore:"diamond"};
 for(const block of BLOCKS_BY_BIOME.deep_caverns)assert.deepEqual(getBlockDrops(block),[{itemId:expected[block.id],amount:1}]);
});
test("Deep Caverns block selection uses its biome table",()=>{
 assert.equal(randomBlock(()=>0,"deep_caverns").id,"deepslate_block");
 assert.equal(randomBlock(()=>0.4,"deep_caverns").id,"lapis_ore");
 assert.equal(randomBlock(()=>0.65,"deep_caverns").id,"gold_ore");
 assert.equal(randomBlock(()=>0.83,"deep_caverns").id,"tungsten_ore");
 assert.equal(randomBlock(()=>0.95,"deep_caverns").id,"diamond_ore");
});


test("Tundra Ice Blocks have a 40 percent chance to spawn Cold Water pools", () => {
  const rolls = [0.65, 0.399];
  let index = 0;
  const cold = createInitialState(() => rolls[index++], "tundra");
  assert.equal(cold.block.id, "ice_block");
  assert.equal(cold.waterPuddle, true);
  assert.equal(cold.waterPuddleType, "cold_water");
  assert.equal(cold.waterSourcePercent, 35);

  const boundaryRolls = [0.65, 0.4];
  index = 0;
  const dry = createInitialState(() => boundaryRolls[index++], "tundra");
  assert.equal(dry.block.id, "ice_block");
  assert.equal(dry.waterPuddle, false);
  assert.equal(dry.waterPuddleType, null);
});

test("Plains Grass pools are explicitly ordinary Water", () => {
  const rolls = [0, 0.1];
  let index = 0;
  const state = createInitialState(() => rolls[index++], "plains");
  assert.equal(state.waterPuddle, true);
  assert.equal(state.waterPuddleType, "water");
});


test("Tungsten Pick has a 1% instant-break proc and starts a 5-second cooldown only on success", () => {
  const block = BLOCKS_BY_BIOME.plains.find(entry => entry.id === "grass");
  const success = mineBlock({ block, hp: block.maxHp }, 1, () => 0, "plains", "tungsten_pick", { now: 1000 });
  assert.equal(success.broken, true);
  assert.equal(success.tungstenTriggered, true);
  assert.equal(success.tungstenReadyAt, 6000);
  const cooldown = mineBlock({ block, hp: block.maxHp }, 1, () => 0, "plains", "tungsten_pick", { now: 2000, tungstenReadyAt: 6000 });
  assert.equal(cooldown.broken, false);
  assert.equal(cooldown.tungstenTriggered, false);
});

test("Diamond Pick multiplies all drops by four", () => {
  const block = BLOCKS_BY_BIOME.deep_caverns.find(entry => entry.id === "diamond_ore");
  const result = mineBlock({ block, hp: 1 }, 1000, () => 0.5, "deep_caverns", "diamond_pick");
  assert.deepEqual(result.drops, [{ itemId: "diamond", amount: 4 }]);
});

test("River follows Grass, Sugar Cane Crops, Clay, and Cobble Rock order", () => {
  const river = BLOCKS_BY_SUBBIOME.plains_river;
  assert.deepEqual(river.map(({ id, name, maxHp, spawnRate }) => [id, name, maxHp, spawnRate]), [
    ["grass", "Grass", 5, 45],
    ["sugar_cane_crops", "Sugar Cane Crops", 6, 25],
    ["clay", "Clay", 8, 20],
    ["cobblestone", "Cobble Rock", 10, 10],
  ]);
  assert.equal(river.reduce((sum, block) => sum + block.spawnRate, 0), 100);
  assert.equal(river.some(block => block.id === "oak_log" || block.id === "emerald_ore"), false);
  assert.equal(river[0].image, BLOCKS_BY_BIOME.plains.find(entry => entry.id === "grass").image);
  assert.equal(river[3].image, BLOCKS_BY_BIOME.plains.find(entry => entry.id === "cobblestone").image);
  assert.equal(river[1].image, "./sprites/block/plains/sugar_cane_crops.png");
  assert.equal(river[2].image, "./sprites/block/plains/clay.png");
});

test("River weighted selection follows its four-block spawn rates", () => {
  const rolls = [0, 0.44999, 0.45, 0.69999, 0.7, 0.89999, 0.9, 0.999];
  assert.deepEqual(rolls.map(roll => randomBlock(() => roll, "plains", "plains_river").id), [
    "grass", "grass", "sugar_cane_crops", "sugar_cane_crops",
    "clay", "clay", "cobblestone", "cobblestone",
  ]);
  assert.throws(() => randomBlock(() => 0, "tundra", "plains_river"), RangeError);
});

test("River blocks drop their matching natural resources when mined", () => {
  const river = BLOCKS_BY_SUBBIOME.plains_river;
  const drops = river.map(block =>
    mineBlock({ block, hp: 1 }, 100, () => 0, "plains", null, { subBiomeId: "plains_river" }).drops
  );
  assert.deepEqual(drops, [
    [{ itemId: "item_grass", amount: 1 }],
    [{ itemId: "sugar_cane", amount: 1 }],
    [{ itemId: "clay_ball", amount: 4 }],
    [{ itemId: "cobble_rock", amount: 1 }],
  ]);
});

test("every River block has a 75 percent chance to spawn ordinary Water", () => {
  const blockRolls = { grass: 0, sugar_cane_crops: 0.55, clay: 0.75, cobblestone: 0.95 };
  for (const block of BLOCKS_BY_SUBBIOME.plains_river) {
    let wetIndex = 0;
    const wetRolls = [blockRolls[block.id], 0.749];
    const wet = createInitialState(() => wetRolls[wetIndex++], "plains", "plains_river");
    assert.equal(wet.block.id, block.id);
    assert.equal(wet.waterPuddle, true);
    assert.equal(wet.waterPuddleType, "water");
    assert.equal(wet.waterSourcePercent, 25);

    let dryIndex = 0;
    const dryRolls = [blockRolls[block.id], 0.75];
    const dry = createInitialState(() => dryRolls[dryIndex++], "plains", "plains_river");
    assert.equal(dry.block.id, block.id);
    assert.equal(dry.waterPuddle, false);
    assert.equal(dry.waterPuddleType, null);
  }
});

test("breaking a River block rerolls the River table and its 75 percent Water source", () => {
  const values = [0.7, 0.749];
  let index = 0;
  const result = mineBlock(
    { block: BLOCKS_BY_SUBBIOME.plains_river[0], hp: 1 },
    1,
    () => values[index++],
    "plains",
    null,
    { subBiomeId: "plains_river" },
  );
  assert.equal(result.state.block.id, "clay");
  assert.equal(result.state.waterPuddle, true);
  assert.equal(result.state.waterPuddleType, "water");
});
