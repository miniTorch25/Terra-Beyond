export const SKILL_TREE_VERSION = 5;
export const SKILL_TREE_COST_MULTIPLIER = 1.42;
export const SKILL_TREE_UPGRADES_ENABLED = true;

const price = (rank, bands) => {
  for (const [end, cost] of bands) if (rank <= end) return cost;
  return bands.at(-1)?.[1] ?? 0;
};
const stepPrice = (rank, base, groupSize, maximum) => Math.min(maximum, base + Math.floor((rank - 1) / groupSize));
const fixed = values => Object.freeze(values);

function upgrade(id, name, description, maxLevel, cost, effectLabel, options = {}) {
  return Object.freeze({
    id, name, description, maxLevel, cost, effectLabel,
    prerequisite: options.prerequisite ?? null,
    enabled: options.enabled !== false,
    oneTime: options.oneTime === true,
    icon: options.icon ?? "✧",
    order: options.order ?? 0,
    actRanks: options.actRanks ? Object.freeze([...options.actRanks]) : null,
  });
}

export const SKILL_TREE_BRANCHES = fixed([
  Object.freeze({ id:"A", name:"Combat & Damage", subtitle:"Make hits count, unlock critical moments, and generally negotiate with rocks using force.", symbol:"⚔", color:"#d49a68", nodes:fixed([
    upgrade("a_base_damage","Base Damage","Give every hit a little more confidence. This applies to blocks and creatures, so nobody gets left out.",100,rank=>price(rank,[[20,3],[40,4],[60,5],[80,6],[100,7]]),"+0.25 Base Damage / Lv.",{icon:"⚔"}),
    upgrade("a_base_damage_percent","Base Damage %","A percentage boost on top of flat damage bonuses. The calculator has been invited to the party.",260,rank=>stepPrice(rank,5,20,17),"+1% Base Damage / Lv.",{prerequisite:"a_base_damage",icon:"↗",actRanks:[65,65,65,65]}),
    upgrade("a_block_damage","Block Damage","Make mining hits more convincing. Rocks will still complain, but at least they will notice.",100,rank=>price(rank,[[20,4],[40,5],[60,6],[80,7],[100,8]]),"+0.25 Block Damage / Lv.",{icon:"⛏"}),
    upgrade("a_block_damage_percent","Block Damage %","Boost total damage against blocks after flat bonuses. Yes, the maths stacks; no, the rocks are not happy.",1000,rank=>stepPrice(rank,6,100,15),"+0.25% Block Damage / Lv.",{prerequisite:"a_block_damage",icon:"▧",actRanks:[250,250,250,250]}),
    upgrade("a_block_damage_prestige","Block Damage per Prestige","A Prestige-based passive bonus to Block Damage. Disabled for now, so it is currently a very confident placeholder.",1,()=>1000,"+25% per Prestige · maximum +375%",{prerequisite:"a_block_damage_percent",enabled:false,oneTime:true,icon:"✦"}),
    upgrade("a_mob_damage","Mob Damage","Prepare stronger hits for creatures when the Mob system arrives. The future monsters are already nervous.",100,rank=>price(rank,[[20,4],[40,5],[60,6],[80,7],[100,8]]),"+0.25 Mob Damage / Lv.",{icon:"☠"}),
    upgrade("a_mob_damage_percent","Mob Damage %","Increase total damage against creatures after flat bonuses. This upgrade is waiting for something to punch back.",1000,rank=>stepPrice(rank,6,100,15),"+0.25% Mob Damage / Lv.",{prerequisite:"a_mob_damage",icon:"↗",actRanks:[250,250,250,250]}),
    upgrade("a_mob_damage_prestige","Mob Damage per Prestige","A Prestige-based passive bonus to Mob Damage. Not active yet; the future creatures may be relieved.",1,()=>1000,"+25% per Prestige · maximum +375%",{prerequisite:"a_mob_damage_percent",enabled:false,oneTime:true,icon:"✦"}),
    upgrade("a_critical_hit","Critical Hit","Unlock Critical Hits and receive the listed starting chance and damage bonus. Sometimes a hit deserves a dramatic soundtrack.",1,()=>150,"Unlock · +1% Crit Chance · +50% Crit Damage",{oneTime:true,icon:"✧"}),
    upgrade("a_critical_chance","Critical Chance","Make Critical Hits happen more often. Luck is still involved, but it has fewer excuses.",59,rank=>stepPrice(rank,5,10,10),"+1% Critical Chance / Lv.",{prerequisite:"a_critical_hit",icon:"◎",actRanks:[15,15,15,14]}),
    upgrade("a_critical_damage","Critical Damage","Make successful Critical Hits hit harder on top of normal damage. Please imagine a very satisfying impact sound.",50,rank=>stepPrice(rank,7,10,11),"+7% Critical Damage / Lv.",{prerequisite:"a_critical_hit",icon:"✹",actRanks:[13,13,12,12]}),
  ])}),
  Object.freeze({ id:"B", name:"Utility & Efficiency", subtitle:"Improve loot, crafting, fuel, liquids, and the business of collecting absolutely everything.", symbol:"⚙", color:"#78b7a2", nodes:fixed([
    upgrade("b_extra_drop_chance","Extra Drop Chance","Give the first item stack a chance to bring friends. Loot piles enjoy unexpected guests.",20,rank=>price(rank,[[5,5],[10,6],[15,7],[20,8]]),"+5% Extra Drop Chance / Lv.",{icon:"🍀",actRanks:[5,5,5,5]}),
    upgrade("b_extra_loot","Extra Loot","When Extra Drop Chance triggers, add more items to the bonus pile. Bigger pile, bigger grin.",9,rank=>price(rank,[[3,20],[6,30],[9,40]]),"+1 Extra Loot / Lv.",{icon:"✚",actRanks:[3,2,2,2]}),
    upgrade("b_artifact_cooldown","Artifact Cooldown","Reduce recharge time for Artifact abilities. Waiting is still required, just slightly less character-building.",50,rank=>price(rank,[[10,6],[20,7],[30,8],[40,9],[50,10]]),"-1% Artifact Cooldown / Lv.",{icon:"⌛",actRanks:[13,13,12,12]}),
    upgrade("b_artifact_uses","Artifact Use Limit","Increase the maximum charges of charge-based Artifacts: Wood Bucket, Picking Gloves, and Dynamite. Existing charges are not refilled.",15,rank=>price(rank,[[5,20],[10,25],[15,30]]),"+1 maximum use / Lv.",{prerequisite:"b_artifact_cooldown",icon:"＋",actRanks:[4,4,4,3]}),
    upgrade("b_auto_activate_artifact","Auto-Activate","Unlock the 🔁 toggle on each active Artifact Hotbar slot. Enabled Artifacts activate automatically when a valid target and ready ability are available.",1,()=>20,"Unlock per-slot automatic Artifact activation",{oneTime:true,icon:"🔁"}),
    upgrade("b_extra_fuel","Extra Fuel Point","Make every Furnace fuel type burn longer. Your fuel gets more screen time.",40,rank=>price(rank,[[10,4],[20,5],[30,6],[40,7]]),"+0.25s Fuel Duration / Lv.",{icon:"♨",actRanks:[10,10,10,10]}),
    upgrade("b_smelt_time","Smelt Time Reduction","Reduce production time for Common and Alloy recipes, with a one-second minimum. Even the Furnace needs a moment.",38,rank=>price(rank,[[10,6],[20,7],[30,8],[38,9]]),"-0.5s Smelt Time / Lv.",{prerequisite:"b_extra_fuel",icon:"⚒",actRanks:[10,10,9,9]}),
    upgrade("b_liquid_yield","Liquid Yield","Collect more from every liquid source. Puddles are now under increased pressure.",4,rank=>[20,30,40,50][rank-1]||0,"+10% Liquid Yield / Lv.",{icon:"💧",actRanks:[1,1,1,1]}),
    upgrade("b_bucket_extraction","Bucket Extraction","Increase the source percentage collected by each Wood Bucket use. The bucket has been promoted to senior liquid specialist.",10,rank=>price(rank,[[5,8],[10,10]]),"+1% Bucket Extraction / Lv.",{prerequisite:"b_liquid_yield",icon:"🪣",actRanks:[3,3,2,2]}),
    upgrade("b_biome_cost","Biome Cost","Reduce the cost of unlocking Biomes and Sub-biomes. Exploration is expensive; this upgrade negotiates.",150,rank=>price(rank,[[25,5],[50,6],[75,7],[100,8],[125,9],[150,10]]),"-0.5% Biome Cost / Lv.",{icon:"🗺"}),
    upgrade("b_block_discovery","Block Discovery Points","Multiply the Skill Points earned from each newly discovered block. Your curiosity is finally getting paid.",4,rank=>[150,250,400,600][rank-1]||0,"+×1 Discovery Point Multiplier / Lv.",{prerequisite:"b_biome_cost",icon:"✧"}),
    upgrade("b_extra_prestige_sp","Extra SP From Prestige","Gain the listed bonus SP for each current Prestige and each future Prestige. Past achievements have never looked so profitable.",1,()=>1000,"+15 SP per current and future Prestige",{oneTime:true,icon:"✦"}),
  ])}),
  Object.freeze({ id:"C", name:"Unlock & Retention", subtitle:"Unlock extra equipment space and keep useful gear around when Prestige gets dramatic.", symbol:"▣", color:"#85a9d1", nodes:fixed([
    upgrade("c_tool_slots","Tool Slots","Unlock more Tool slots so your favourite Picks can stop fighting over the same chair.",2,rank=>[100,250][rank-1]||0,"+1 Tool Slot / Lv.",{icon:"⛏"}),
    upgrade("c_sword_slots","Sword Slots","Unlock more Sword slots. Carrying options is important, especially when rocks become rude.",2,rank=>[100,250][rank-1]||0,"+1 Sword Slot / Lv.",{icon:"⚔"}),
    upgrade("c_furnace_slots","Furnace Queue Slots","Add more production queue slots to the Furnace. More jobs, more tiny metal workers in your imagination.",7,rank=>[75,100,150,225,325,450,600][rank-1]||0,"+1 Furnace Slot / Lv.",{icon:"♨"}),
    upgrade("c_auto_tool_equip","Auto Tool Equip","When enabled in Gear, fill every unlocked Tool slot with your strongest owned Picks in descending damage order.",1,()=>5,"Automatically equip the strongest owned Picks",{oneTime:true,icon:"⛏"}),
    upgrade("c_auto_sword_equip","Auto Sword Equip","When enabled in Gear, fill every unlocked Sword slot with your strongest owned Swords in ranked order. Ties follow the equipment catalog order.",1,()=>5,"Automatically equip the strongest owned Swords",{oneTime:true,icon:"⚔"}),
    upgrade("c_auto_craft_artifact","Auto Crafting Artifact","Automatically craft unlocked Artifact recipes whenever you have enough materials. Turns on when purchased; can be switched off at the Crafting Table.",1,()=>5,"Automatically craft available Artifacts",{oneTime:true,icon:"✦"}),
    upgrade("c_keep_artifacts","Keep Artifacts on Prestige","Ranks 1–6 keep the Artifact in the matching Hotbar slot through Prestige. Rank 7 keeps every Artifact in Inventory too.",7,()=>19,"Keep matching Hotbar slot · Rank 7 keeps all Inventory Artifacts",{icon:"◇"}),
    upgrade("c_keep_workbench_stations","Keep Workbench Stations on Prestige","Keep every unlocked Crafting Table and Furnace through Prestige. The workshop survives the dramatic reset.",1,()=>1000,"Keep unlocked Workbench stations on Prestige",{oneTime:true,icon:"⚒"}),
    upgrade("c_keep_equipment","Keep Equipped Tools and Swords","Keep equipped Tools and Swords in their Hotbar slots through Prestige. Currently disabled, but the gear has hope.",1,()=>1000,"Keep equipped Tools and Swords",{oneTime:true,enabled:false,icon:"⚒"}),
  ])}),
  Object.freeze({ id:"D", name:"Future Mechanisms", subtitle:"Future systems currently being assembled by very small, very busy imaginary engineers.", symbol:"⌁", color:"#aa98c9", nodes:fixed([
    upgrade("d_mob_spawn","Mob Spawn Mechanism","Planned mechanism for unlocking creatures and their spawning system. The wildlife department is still setting up.",1,()=>1500,"Unlock Mob Spawn Mechanism",{oneTime:true,enabled:false,icon:"☠"}),
    upgrade("d_buff_debuff","Buff / Debuff Mechanism","Planned mechanism for the Buff and Debuff system. Good effects and bad effects are currently negotiating.",1,()=>1800,"Unlock Buff / Debuff Mechanism",{oneTime:true,enabled:false,icon:"⚗"}),
  ])}),
]);

export const SKILL_UPGRADES = fixed(SKILL_TREE_BRANCHES.flatMap(category => category.nodes));
const UPGRADE_BY_ID = new Map(SKILL_UPGRADES.map(entry => [entry.id, entry]));
const UNSCALED_COST_NODE_IDS = new Set(["b_biome_cost","b_block_discovery","b_extra_prestige_sp","b_auto_activate_artifact","c_auto_tool_equip","c_auto_sword_equip","c_auto_craft_artifact","c_keep_artifacts","c_keep_workbench_stations"]);

const LEGACY_SKILL_COSTS = Object.freeze({
  strong_hands:[1,1,2], lucky_break:[1,2,2], field_notes:[2,2,3],
  steady_heat:[1,1,2], alloy_mind:[1,2,2], efficient_recipes:[2,2,3],
  trailblazer:[1,1,2], cartographer:[1,2,2], first_contact:[2,2,3],
  liquid_affinity:[1,1,2], deep_reservoir:[1,2,2], quick_recovery:[2,2,3],
  precision_mining:[1,1,2], treasure_lore:[1,2,2], prestige_wisdom:[2,2,3],
});
const LEGACY_IDS = new Set(Object.keys(LEGACY_SKILL_COSTS));

function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
function normalizeLevel(value, max) { return Number.isSafeInteger(value) && value >= 0 ? Math.min(max, value) : 0; }

export function createSkillTreeState(saved = null) {
  const savedVersion = isRecord(saved) ? saved.version : null;
  const isUpgradeSave = [2, 3, 4, SKILL_TREE_VERSION].includes(savedVersion) && isRecord(saved.levels);
  const source = isUpgradeSave ? saved.levels : {};
  const sourcePaidCosts = isUpgradeSave && isRecord(saved.paidCosts) ? saved.paidCosts : {};
  const levels = {};
  const paidCosts = {};
  for (const node of SKILL_UPGRADES) {
    const level = normalizeLevel(source[node.id], node.maxLevel);
    if (level <= 0) continue;
    const stored = Array.isArray(sourcePaidCosts[node.id]) ? sourcePaidCosts[node.id] : [];

    // Existing Keep Artifacts purchases granted full retention. Grandfather them
    // at Rank 7 while preserving the net SP they actually paid after prior refunds.
    if (node.id === "c_keep_artifacts" && savedVersion < SKILL_TREE_VERSION) {
      const storedCost = stored[0];
      const historicCost = Number.isSafeInteger(storedCost) && storedCost >= 0
        ? storedCost
        : savedVersion < 4 ? 256 : 128;
      const retainedCost = savedVersion < 4
        ? Math.max(0, historicCost - 128)
        : historicCost;
      levels[node.id] = node.maxLevel;
      paidCosts[node.id] = [retainedCost, ...Array(node.maxLevel - 1).fill(0)];
      continue;
    }

    levels[node.id] = level;
    paidCosts[node.id] = Array.from({ length:level }, (_, index) => {
      const storedCost = stored[index];
      const historicCost = Number.isSafeInteger(storedCost) && storedCost >= 0
        ? storedCost
        : savedVersion === 2 ? node.cost(index + 1) : getSkillUpgradeCost(node.id, index + 1);
      return historicCost;
    });
  }
  return { version:SKILL_TREE_VERSION, levels, paidCosts };
}

export function getSkillNodeLevel(state, nodeId) {
  const node = UPGRADE_BY_ID.get(nodeId);
  return node ? normalizeLevel(state?.levels?.[nodeId], node.maxLevel) : 0;
}

export function getSkillUpgradeCost(nodeId, rank) {
  const node = UPGRADE_BY_ID.get(nodeId);
  if (!node || !Number.isSafeInteger(rank) || rank < 1 || rank > node.maxLevel) return 0;
  const baseCost = node.cost(rank);
  if (!Number.isSafeInteger(baseCost) || baseCost < 0) return 0;
  return UNSCALED_COST_NODE_IDS.has(nodeId) ? baseCost : Math.ceil(baseCost * SKILL_TREE_COST_MULTIPLIER);
}
export function getSkillNodeAvailableMaxLevel(node, unlockedAct = 4) {
  if (!node) return 0;
  if (!Array.isArray(node.actRanks) || node.actRanks.length !== 4) return node.maxLevel;
  const act = Number.isSafeInteger(unlockedAct) ? Math.min(4, Math.max(1, unlockedAct)) : 1;
  return Math.min(node.maxLevel, node.actRanks.slice(0, act).reduce((sum, value) => sum + value, 0));
}

export function getSkillTreeBonuses(state, prestigeLevel = 0) {
  const level = id => getSkillNodeLevel(state, id);
  const unlocked = id => level(id) > 0;
  const prestige = Number.isSafeInteger(prestigeLevel) && prestigeLevel > 0 ? Math.min(15, prestigeLevel) : 0;
  const bonuses = {
    baseDamage: level("a_base_damage") * 0.25,
    blockDamage: level("a_block_damage") * 0.25,
    mobDamage: level("a_mob_damage") * 0.25,
    baseDamagePercent: level("a_base_damage_percent") * 0.01,
    blockDamagePercent: level("a_block_damage_percent") * 0.0025 + (unlocked("a_block_damage_prestige") ? prestige * 0.25 : 0),
    mobDamagePercent: level("a_mob_damage_percent") * 0.0025 + (unlocked("a_mob_damage_prestige") ? prestige * 0.25 : 0),
    criticalChance: unlocked("a_critical_hit") ? 0.01 + level("a_critical_chance") * 0.01 : 0,
    criticalDamage: unlocked("a_critical_hit") ? 0.5 + level("a_critical_damage") * 0.07 : 0,
    bonusDropChance: Math.min(1, level("b_extra_drop_chance") * 0.05),
    extraLoot: unlocked("b_extra_drop_chance") ? 1 + level("b_extra_loot") : 0,
    artifactCooldownReduction: Math.min(0.5, level("b_artifact_cooldown") * 0.01),
    artifactUseLimit: level("b_artifact_uses"),
    extraFuelSeconds: level("b_extra_fuel") * 0.25,
    smeltTimeReduction: level("b_smelt_time") * 0.5,
    liquidYieldMultiplier: 1 + level("b_liquid_yield") * 0.10,
    bucketExtractionBonus: level("b_bucket_extraction"),
    biomeDiscount: Math.min(0.75, level("b_biome_cost") * 0.005),
    craftingDiscount: 0,
    blockDiscoveryMultiplier: 1 + level("b_block_discovery"),
    extraPrestigeSP: unlocked("b_extra_prestige_sp") ? 15 : 0,
    toolSlots: level("c_tool_slots"),
    swordSlots: level("c_sword_slots"),
    furnaceSlots: level("c_furnace_slots"),
    autoToolEquip: unlocked("c_auto_tool_equip"),
    autoSwordEquip: unlocked("c_auto_sword_equip"),
    autoCraftingArtifact: unlocked("c_auto_craft_artifact"),
    autoActivateArtifact: unlocked("b_auto_activate_artifact"),
    keepArtifactHotbarSlots: Math.min(6, level("c_keep_artifacts")),
    keepArtifactsOnPrestige: level("c_keep_artifacts") >= 7,
    keepWorkbenchStationsOnPrestige: unlocked("c_keep_workbench_stations"),
    keepEquipmentOnPrestige: unlocked("c_keep_equipment"),
    mobSpawnUnlocked: unlocked("d_mob_spawn"),
    buffDebuffUnlocked: unlocked("d_buff_debuff"),
    prestigePoints: unlocked("b_extra_prestige_sp") ? 15 : 0,
    // Compatibility aliases retained for existing callers while they migrate.
    miningDamage: level("a_base_damage") * 0.25 + level("a_block_damage") * 0.25,
    furnaceCycleReduction: level("b_smelt_time") * 0.5,
    alloyTimeReduction: level("b_smelt_time") * 0.5,
    subbiomeDiscount: Math.min(0.75, level("b_biome_cost") * 0.005),
    discoveryPoints: level("b_block_discovery"),
    biomeUnlockPoints: 0,
  };
  const legacyLevels = isRecord(state?.levels) ? state.levels : null;
  if (state?.version !== SKILL_TREE_VERSION && legacyLevels && Object.keys(legacyLevels).some(id => LEGACY_IDS.has(id))) {
    const oldLevel = id => normalizeLevel(legacyLevels[id], 3);
    const legacy = {
      miningDamage:oldLevel("strong_hands") * 0.5 + oldLevel("precision_mining") * 0.25,
      bonusDropChance:Math.min(0.5, oldLevel("lucky_break") * 0.05),
      discoveryPoints:oldLevel("field_notes") + oldLevel("treasure_lore"),
      furnaceCycleReduction:oldLevel("steady_heat") * 2,
      alloyTimeReduction:oldLevel("alloy_mind"),
      craftingDiscount:Math.min(0.3, oldLevel("efficient_recipes") * 0.05),
      biomeDiscount:Math.min(0.3, oldLevel("trailblazer") * 0.05),
      subbiomeDiscount:Math.min(0.3, oldLevel("cartographer") * 0.05),
      biomeUnlockPoints:oldLevel("first_contact"),
      liquidYieldMultiplier:1 + oldLevel("liquid_affinity") * 0.1,
      bucketExtractionBonus:oldLevel("deep_reservoir") * 2,
      artifactCooldownReduction:Math.min(0.3, oldLevel("quick_recovery") * 0.05),
      prestigePoints:oldLevel("prestige_wisdom"),
    };
    return { ...bonuses, ...legacy };
  }
  return bonuses;
}

export function getSkillTreePointsSpent(state) {
  const normalized = createSkillTreeState(state);
  let spent = 0;
  for (const node of SKILL_UPGRADES) {
    const rank = getSkillNodeLevel(normalized, node.id);
    const paid = normalized.paidCosts[node.id] || [];
    for (let step = 0; step < rank; step += 1) {
      spent += Number.isSafeInteger(paid[step]) && paid[step] >= 0 ? paid[step] : getSkillUpgradeCost(node.id, step + 1);
      if (!Number.isSafeInteger(spent)) return Number.MAX_SAFE_INTEGER;
    }
  }
  return spent;
}

export function getLegacySkillTreePointsSpent(saved) {
  const levels = isRecord(saved) && isRecord(saved.levels) ? saved.levels : {};
  let total = 0;
  for (const [id, costs] of Object.entries(LEGACY_SKILL_COSTS)) {
    const level = normalizeLevel(levels[id], 3);
    for (let index = 0; index < level; index += 1) total += costs[index];
  }
  return Number.isSafeInteger(total) ? total : Number.MAX_SAFE_INTEGER;
}

export function getSkillResetPreview(state, skillPoints = 0) {
  const current = createSkillTreeState(state);
  const available = Number.isSafeInteger(skillPoints) && skillPoints >= 0 ? skillPoints : 0;
  const isCurrentTree = [2, 3, 4, SKILL_TREE_VERSION].includes(state?.version);
  const investedPoints = isCurrentTree ? getSkillTreePointsSpent(current) : getLegacySkillTreePointsSpent(state);
  const resetNodeIds = isCurrentTree
    ? SKILL_TREE_BRANCHES.flatMap(branch => branch.nodes
      .filter(node => getSkillNodeLevel(current, node.id) > 0)
      .map(node => node.id))
    : Object.keys(isRecord(state?.levels) ? state.levels : {}).filter(id =>
      Number.isSafeInteger(state.levels[id]) && state.levels[id] > 0);
  const totalRanks = isCurrentTree
    ? resetNodeIds.reduce((sum, id) => sum + getSkillNodeLevel(current, id), 0)
    : resetNodeIds.reduce((sum, id) => sum + normalizeLevel(state.levels[id], 3), 0);
  const overflow = investedPoints > Number.MAX_SAFE_INTEGER - available;
  return {
    canReset: !overflow && (investedPoints > 0 || totalRanks > 0),
    reason: overflow ? "points-overflow" : null,
    totalRanks,
    investedPoints,
    refundedPoints: overflow ? 0 : investedPoints,
    availableSkillPoints: available,
    resultingSkillPoints: overflow ? available : available + investedPoints,
    resetNodeIds,
  };
}

export function refundAllSkillPoints(state, skillPoints) {
  const current = createSkillTreeState();
  const preview = getSkillResetPreview(state, skillPoints);
  const available = Number.isSafeInteger(skillPoints) && skillPoints >= 0 ? skillPoints : 0;
  if (preview.reason === "points-overflow") {
    return { success:false, reason:"points-overflow", skillTreeState:current, skillTreePoints:available, refundedPoints:0, resetNodeIds:preview.resetNodeIds };
  }
  return {
    success:preview.canReset,
    reason:null,
    skillTreeState:current,
    skillTreePoints:preview.resultingSkillPoints,
    refundedPoints:preview.refundedPoints,
    resetNodeIds:preview.resetNodeIds,
    totalRanks:preview.totalRanks,
  };
}


/** Preview resetting one purchased upgrade without disturbing other ranks. */
export function getSkillNodeResetPreview(state, skillPoints, nodeId) {
  const node = UPGRADE_BY_ID.get(nodeId);
  const current = createSkillTreeState(state);
  const available = Number.isSafeInteger(skillPoints) && skillPoints >= 0 ? skillPoints : 0;
  if (!node) {
    return { canReset:false, reason:"unknown-skill", nodeId, level:0, investedPoints:0, refundedPoints:0, availableSkillPoints:available, resultingSkillPoints:available, dependentNodeIds:[] };
  }

  const level = getSkillNodeLevel(current, node.id);
  if (level <= 0) {
    return { canReset:false, reason:"not-purchased", nodeId, level:0, investedPoints:0, refundedPoints:0, availableSkillPoints:available, resultingSkillPoints:available, dependentNodeIds:[] };
  }

  // Keep prerequisite chains valid. A purchased descendant must be reset
  // before its prerequisite can be removed.
  const visited = new Set([node.id]);
  const queue = [node.id];
  const dependentNodeIds = [];
  while (queue.length > 0) {
    const prerequisiteId = queue.shift();
    for (const candidate of SKILL_UPGRADES) {
      if (candidate.prerequisite !== prerequisiteId || visited.has(candidate.id)) continue;
      visited.add(candidate.id);
      queue.push(candidate.id);
      if (getSkillNodeLevel(current, candidate.id) > 0) dependentNodeIds.push(candidate.id);
    }
  }

  const paid = current.paidCosts[node.id] || [];
  let investedPoints = 0;
  let overflow = false;
  for (let index = 0; index < level; index += 1) {
    const storedCost = paid[index];
    const cost = Number.isSafeInteger(storedCost) && storedCost >= 0
      ? storedCost
      : getSkillUpgradeCost(node.id, index + 1);
    if (!Number.isSafeInteger(investedPoints + cost)) {
      overflow = true;
      break;
    }
    investedPoints += cost;
  }
  overflow = overflow || investedPoints > Number.MAX_SAFE_INTEGER - available;
  const reason = overflow ? "points-overflow"
    : dependentNodeIds.length > 0 ? "dependent-upgrades" : null;
  return {
    canReset: reason === null,
    reason,
    nodeId,
    level,
    investedPoints,
    refundedPoints: overflow ? 0 : investedPoints,
    availableSkillPoints: available,
    resultingSkillPoints: overflow ? available : available + investedPoints,
    dependentNodeIds,
  };
}

/** Refund exactly the selected upgrade's recorded investment and keep all others. */
export function refundSkillNodePoints(state, skillPoints, nodeId) {
  const current = createSkillTreeState(state);
  const available = Number.isSafeInteger(skillPoints) && skillPoints >= 0 ? skillPoints : 0;
  const preview = getSkillNodeResetPreview(current, available, nodeId);
  if (!preview.canReset) {
    return {
      success:false,
      reason:preview.reason,
      skillTreeState:current,
      skillTreePoints:available,
      refundedPoints:0,
      nodeId,
      dependentNodeIds:preview.dependentNodeIds,
    };
  }

  const next = createSkillTreeState(current);
  delete next.levels[nodeId];
  delete next.paidCosts[nodeId];
  return {
    success:true,
    reason:null,
    skillTreeState:next,
    skillTreePoints:preview.resultingSkillPoints,
    refundedPoints:preview.refundedPoints,
    nodeId,
    level:preview.level,
  };
}

function prerequisiteMet(state, node) {
  if (!node.prerequisite) return true;
  const required = UPGRADE_BY_ID.get(node.prerequisite);
  return Boolean(required && getSkillNodeLevel(state, required.id) >= required.maxLevel);
}

export function getSkillUpgradeAvailability(state, skillPoints, nodeId, unlockedAct = 4) {
  const node = UPGRADE_BY_ID.get(nodeId);
  if (!node) return { canUpgrade:false, reason:"unknown-skill", cost:0, level:0, maxLevel:0, prerequisiteMet:false };
  const level = getSkillNodeLevel(state, node.id), cost = getSkillUpgradeCost(node.id, level + 1);
  const unlocked = prerequisiteMet(state, node);
  const act = Number.isSafeInteger(unlockedAct) ? Math.min(4, Math.max(1, unlockedAct)) : 1;
  const availableMaxLevel = getSkillNodeAvailableMaxLevel(node, act);
  if (level >= node.maxLevel) return { canUpgrade:false, reason:"max-level", cost:0, level, maxLevel:node.maxLevel, availableMaxLevel, unlockedAct:act, prerequisiteMet:unlocked };
  if (!node.enabled) return { canUpgrade:false, reason:"disabled", cost, level, maxLevel:node.maxLevel, availableMaxLevel, unlockedAct:act, prerequisiteMet:unlocked };
  if (!unlocked) return { canUpgrade:false, reason:"prerequisite", cost, level, maxLevel:node.maxLevel, availableMaxLevel, unlockedAct:act, prerequisiteMet:false };
  if (level >= availableMaxLevel) {
    return { canUpgrade:false, reason:"act-locked", cost, level, maxLevel:node.maxLevel, availableMaxLevel, requiredAct:Math.min(4,act+1), unlockedAct:act, prerequisiteMet:true };
  }
  if (!Number.isSafeInteger(skillPoints) || skillPoints < cost) return { canUpgrade:false, reason:"not-enough-points", cost, level, maxLevel:node.maxLevel, availableMaxLevel, unlockedAct:act, prerequisiteMet:true };
  return { canUpgrade:true, reason:null, cost, level, maxLevel:node.maxLevel, availableMaxLevel, unlockedAct:act, prerequisiteMet:true };
}

export function getSkillNodeTotalEffect(node, level, prestigeLevel = 0, state = null) {
  if (!node || !Number.isSafeInteger(level) || level <= 0) return node?.enabled === false ? "Unavailable" : "No effect yet";
  if (node.id === "a_block_damage_prestige" || node.id === "a_mob_damage_prestige") {
    return "+" + (Math.min(Math.max(0, prestigeLevel), 15) * 25) + "% (current Prestige)";
  }
  if (node.id === "a_critical_hit") return "+1% Critical Chance · +50% Critical Damage";
  if (node.id === "c_auto_tool_equip") return "Automatically equip the strongest owned Pick";
  if (node.id === "c_auto_sword_equip") return "Automatically equip the strongest owned Sword";
  if (node.id === "c_auto_craft_artifact") return "Automatically craft available Artifacts";
  if (node.id === "b_auto_activate_artifact") return "Automatic activation toggles available on active Artifact Hotbar slots";
  if (node.id === "c_keep_artifacts") {
    return level >= 7
      ? "Keep all Artifacts in Inventory and all six Hotbar slots"
      : "Keep Artifact Hotbar slot" + (level === 1 ? " " : "s 1–") + (level === 1 ? "1" : level);
  }
  if (node.id === "c_keep_workbench_stations") return "Keep unlocked Crafting Table and Furnace";
  if (node.id === "b_extra_prestige_sp") return "+" + (Math.max(0, prestigeLevel) * 15) + " SP already granted · +15 per future Prestige";
  if (node.id === "b_block_discovery") return "×" + (1 + level) + " Discovery Points";
  if (node.id === "b_extra_loot") return "+" + level + " Extra Loot";
  if (node.id === "b_extra_drop_chance") return "+" + (level * 5) + "% · Extra Loot +" + (getSkillNodeLevel(state, "b_extra_drop_chance") > 0 ? 1 + getSkillNodeLevel(state, "b_extra_loot") : 0);
  if (node.id === "b_liquid_yield") return "+" + (level * 10) + "% · ×" + (1 + level * 0.1).toFixed(1);
  if (node.id === "b_biome_cost") return "-" + (level * 0.5).toFixed(1) + "%";
  if (node.oneTime) return "Unlocked";
  const match = /^([+−-])?(\d+(?:\.\d+)?)(.*)$/.exec(node.effectLabel || "");
  if (!match) return node.effectLabel || "Effect unavailable";
  const sign = match[1] || "+";
  const value = Number(match[2]) * level;
  return sign + Number(value.toFixed(4)).toString() + match[3].replace(/\s*\/\s*Lv\.?$/,"");
}

export function upgradeSkill(state, skillPoints, nodeId, unlockedAct = 4) {
  const current = createSkillTreeState(state);
  const availability = getSkillUpgradeAvailability(current, skillPoints, nodeId, unlockedAct);
  if (!availability.canUpgrade) return { success:false, reason:availability.reason, skillTreeState:current, skillTreePoints:skillPoints };
  const next = createSkillTreeState(current);
  next.levels[nodeId] = availability.level + 1;
  next.paidCosts[nodeId] = [...(next.paidCosts[nodeId] || []), availability.cost];
  return { success:true, reason:null, skillTreeState:next, skillTreePoints:skillPoints - availability.cost, cost:availability.cost, level:availability.level + 1, nodeId };
}

// Compatibility helpers for any legacy UI imports still present during migration.
export function getSkillTreeRows(nodes) {
  const entries = Array.isArray(nodes) ? nodes : [];
  return entries.map(node => ({ capacity:entries.length, nodes:[node] }));
}
export function resetSkill(state, skillPoints) {
  return { success:false, reason:"reset-unavailable", skillTreeState:createSkillTreeState(state), skillTreePoints:skillPoints, refundedPoints:0, resetNodeIds:[] };
}
