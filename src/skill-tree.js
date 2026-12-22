export const SKILL_TREE_VERSION = 3;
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
  Object.freeze({ id:"A", name:"Combat & Damage", subtitle:"Increase damage and unlock critical hits", symbol:"⚔", color:"#d49a68", nodes:fixed([
    upgrade("a_base_damage","Base Damage","Increase the player's base damage against blocks and creatures.",100,rank=>price(rank,[[20,3],[40,4],[60,5],[80,6],[100,7]]),"+0.25 Base Damage / Lv.",{icon:"⚔"}),
    upgrade("a_base_damage_percent","Base Damage %","Increase total damage after flat Base and target-specific damage bonuses.",260,rank=>stepPrice(rank,5,20,17),"+1% Base Damage / Lv.",{prerequisite:"a_base_damage",icon:"↗",actRanks:[65,65,65,65]}),
    upgrade("a_block_damage","Block Damage","Increase damage dealt when mining blocks.",100,rank=>price(rank,[[20,4],[40,5],[60,6],[80,7],[100,8]]),"+0.25 Block Damage / Lv.",{icon:"⛏"}),
    upgrade("a_block_damage_percent","Block Damage %","Increase total block damage after flat Base and Block Damage bonuses.",1000,rank=>stepPrice(rank,6,100,15),"+0.25% Block Damage / Lv.",{prerequisite:"a_block_damage",icon:"▧",actRanks:[250,250,250,250]}),
    upgrade("a_block_damage_prestige","Block Damage per Prestige","Passive: gain +25% Block Damage for each current Prestige level, up to +375%.",1,()=>1000,"+25% per Prestige · maximum +375%",{prerequisite:"a_block_damage_percent",enabled:false,oneTime:true,icon:"✦"}),
    upgrade("a_mob_damage","Mob Damage","Increase damage dealt to creatures when the Mob system becomes available.",100,rank=>price(rank,[[20,4],[40,5],[60,6],[80,7],[100,8]]),"+0.25 Mob Damage / Lv.",{icon:"☠"}),
    upgrade("a_mob_damage_percent","Mob Damage %","Increase total damage against creatures after flat Base and Mob Damage bonuses.",1000,rank=>stepPrice(rank,6,100,15),"+0.25% Mob Damage / Lv.",{prerequisite:"a_mob_damage",icon:"↗",actRanks:[250,250,250,250]}),
    upgrade("a_mob_damage_prestige","Mob Damage per Prestige","Passive: gain +25% Mob Damage for each current Prestige level, up to +375%.",1,()=>1000,"+25% per Prestige · maximum +375%",{prerequisite:"a_mob_damage_percent",enabled:false,oneTime:true,icon:"✦"}),
    upgrade("a_critical_hit","Critical Hit","Unlock Critical Hits. Gain 1% Critical Chance and 50% Critical Damage immediately.",1,()=>150,"Unlock · +1% Crit Chance · +50% Crit Damage",{oneTime:true,icon:"✧"}),
    upgrade("a_critical_chance","Critical Chance","Increase the chance for a block hit or creature hit to become critical.",59,rank=>stepPrice(rank,5,10,10),"+1% Critical Chance / Lv.",{prerequisite:"a_critical_hit",icon:"◎",actRanks:[15,15,15,14]}),
    upgrade("a_critical_damage","Critical Damage","Increase Critical Damage on top of normal damage. The unlock bonus is included.",50,rank=>stepPrice(rank,7,10,11),"+7% Critical Damage / Lv.",{prerequisite:"a_critical_hit",icon:"✹",actRanks:[13,13,12,12]}),
  ])}),
  Object.freeze({ id:"B", name:"Utility & Efficiency", subtitle:"Improve loot, crafting, resources and progression", symbol:"⚙", color:"#78b7a2", nodes:fixed([
    upgrade("b_extra_drop_chance","Extra Drop Chance","Chance to increase the first item stack in a successful drop. Unlocking grants +1 Extra Loot.",20,rank=>price(rank,[[5,5],[10,6],[15,7],[20,8]]),"+5% Extra Drop Chance / Lv.",{icon:"🍀",actRanks:[5,5,5,5]}),
    upgrade("b_extra_loot","Extra Loot","Increase the number of additional items granted when Extra Drop Chance triggers. This upgrade has no prerequisite.",9,rank=>price(rank,[[3,20],[6,30],[9,40]]),"+1 Extra Loot / Lv.",{icon:"✚",actRanks:[3,2,2,2]}),
    upgrade("b_artifact_cooldown","Artifact Cooldown","Reduce recharge time for Artifact abilities.",50,rank=>price(rank,[[10,6],[20,7],[30,8],[40,9],[50,10]]),"-1% Artifact Cooldown / Lv.",{icon:"⌛",actRanks:[13,13,12,12]}),
    upgrade("b_artifact_uses","Artifact Use Limit","Increase maximum charges for charge-based Artifacts only: Wood Bucket, Picking Gloves and Dynamite. Current charges are not refilled.",15,rank=>price(rank,[[5,20],[10,25],[15,30]]),"+1 maximum use / Lv.",{prerequisite:"b_artifact_cooldown",icon:"＋",actRanks:[4,4,4,3]}),
    upgrade("b_extra_fuel","Extra Fuel Point","Increase burn duration for every Furnace fuel type.",40,rank=>price(rank,[[10,4],[20,5],[30,6],[40,7]]),"+0.25s Fuel Duration / Lv.",{icon:"♨",actRanks:[10,10,10,10]}),
    upgrade("b_smelt_time","Smelt Time Reduction","Reduce production duration for every Common and Alloy recipe. Production always takes at least 1 second.",38,rank=>price(rank,[[10,6],[20,7],[30,8],[38,9]]),"-0.5s Smelt Time / Lv.",{prerequisite:"b_extra_fuel",icon:"⚒",actRanks:[10,10,9,9]}),
    upgrade("b_liquid_yield","Liquid Yield","Increase the amount collected from every liquid source.",4,rank=>[20,30,40,50][rank-1]||0,"+10% Liquid Yield / Lv.",{icon:"💧",actRanks:[1,1,1,1]}),
    upgrade("b_bucket_extraction","Bucket Extraction","Increase the percentage of a liquid source collected per Wood Bucket use.",10,rank=>price(rank,[[5,8],[10,10]]),"+1% Bucket Extraction / Lv.",{prerequisite:"b_liquid_yield",icon:"🪣",actRanks:[3,3,2,2]}),
    upgrade("b_biome_cost","Biome Cost","Reduce all Biome and Sub-biome unlock costs.",150,rank=>price(rank,[[25,5],[50,6],[75,7],[100,8],[125,9],[150,10]]),"-0.5% Biome Cost / Lv.",{icon:"🗺"}),
    upgrade("b_block_discovery","Block Discovery Points","Multiply the existing Skill Points earned from each newly discovered block. Starts at ×1; four upgrades reach ×5.",4,rank=>[150,250,400,600][rank-1]||0,"+×1 Discovery Point Multiplier / Lv.",{prerequisite:"b_biome_cost",icon:"✧"}),
    upgrade("b_extra_prestige_sp","Extra SP From Prestige","Gain +15 SP for every Prestige already reached when purchased, then +15 SP on each future Prestige.",1,()=>1000,"+15 SP per current and future Prestige",{oneTime:true,icon:"✦"}),
  ])}),
  Object.freeze({ id:"C", name:"Unlock & Retention", subtitle:"Unlock equipment and preserve collected Artifacts", symbol:"▣", color:"#85a9d1", nodes:fixed([
    upgrade("c_tool_slots","Tool Slots","Unlock additional Tool equipment slots.",2,rank=>[100,250][rank-1]||0,"+1 Tool Slot / Lv.",{icon:"⛏"}),
    upgrade("c_sword_slots","Sword Slots","Unlock additional Sword equipment slots.",2,rank=>[100,250][rank-1]||0,"+1 Sword Slot / Lv.",{icon:"⚔"}),
    upgrade("c_furnace_slots","Furnace Queue Slots","Unlock additional Furnace production queue slots.",7,rank=>[75,100,150,225,325,450,600][rank-1]||0,"+1 Furnace Slot / Lv.",{icon:"♨"}),
    upgrade("c_auto_tool_equip","Auto Tool Equip","Automatically equip the owned Pick with the highest Block Damage in the primary Tool slot. Requires the Gear toggle to be enabled.",1,()=>5,"Automatically equip the strongest owned Pick",{oneTime:true,icon:"⛏"}),
    upgrade("c_auto_sword_equip","Auto Sword Equip","Automatically equip the strongest owned Sword in the primary Sword slot. Equal damage is resolved using the equipment catalog progression order.",1,()=>5,"Automatically equip the strongest owned Sword",{oneTime:true,icon:"⚔"}),
    upgrade("c_keep_artifacts","Keep Artifacts on Prestige","Keep every Artifact in Inventory and every equipped Artifact when performing Prestige. Preserve their charge and cooldown state too.",1,()=>750,"Keep all Artifacts on Prestige",{oneTime:true,icon:"◇"}),
    upgrade("c_keep_workbench_stations","Keep Workbench Stations on Prestige","Keep every unlocked Crafting Table and Furnace when performing Prestige.",1,()=>1000,"Keep unlocked Workbench stations on Prestige",{oneTime:true,icon:"⚒"}),
    upgrade("c_keep_equipment","Keep Equipped Tools and Swords","Keep equipped Tools and Swords in their Hotbar slots when performing Prestige.",1,()=>1000,"Keep equipped Tools and Swords",{oneTime:true,enabled:false,icon:"⚒"}),
  ])}),
  Object.freeze({ id:"D", name:"Future Mechanisms", subtitle:"Mechanisms planned for later updates", symbol:"⌁", color:"#aa98c9", nodes:fixed([
    upgrade("d_mob_spawn","Mob Spawn Mechanism","Unlock creatures and their spawning system. This mechanism is not available yet.",1,()=>1500,"Unlock Mob Spawn Mechanism",{oneTime:true,enabled:false,icon:"☠"}),
    upgrade("d_buff_debuff","Buff / Debuff Mechanism","Unlock the Buff and Debuff system. This mechanism is not available yet.",1,()=>1800,"Unlock Buff / Debuff Mechanism",{oneTime:true,enabled:false,icon:"⚗"}),
  ])}),
]);

export const SKILL_UPGRADES = fixed(SKILL_TREE_BRANCHES.flatMap(category => category.nodes));
const UPGRADE_BY_ID = new Map(SKILL_UPGRADES.map(entry => [entry.id, entry]));
const UNSCALED_COST_NODE_IDS = new Set(["b_biome_cost","b_block_discovery","b_extra_prestige_sp","c_auto_tool_equip","c_auto_sword_equip","c_keep_workbench_stations"]);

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
  const isUpgradeSave = (savedVersion === 2 || savedVersion === SKILL_TREE_VERSION) && isRecord(saved.levels);
  const source = isUpgradeSave ? saved.levels : {};
  const sourcePaidCosts = isUpgradeSave && isRecord(saved.paidCosts) ? saved.paidCosts : {};
  const levels = {};
  const paidCosts = {};
  for (const node of SKILL_UPGRADES) {
    const level = normalizeLevel(source[node.id], node.maxLevel);
    if (level <= 0) continue;
    levels[node.id] = level;
    const stored = Array.isArray(sourcePaidCosts[node.id]) ? sourcePaidCosts[node.id] : [];
    paidCosts[node.id] = Array.from({ length:level }, (_, index) => {
      const storedCost = stored[index];
      if (Number.isSafeInteger(storedCost) && storedCost >= 0) return storedCost;
      // v2 saves used the original cost schedule. Preserve the actual historic
      // investment so Reset & Recalculate SP never refunds the newer prices.
      return savedVersion === 2 ? node.cost(index + 1) : getSkillUpgradeCost(node.id, index + 1);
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
    keepArtifactsOnPrestige: unlocked("c_keep_artifacts"),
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
  const isCurrentTree = state?.version === 2 || state?.version === SKILL_TREE_VERSION;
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
