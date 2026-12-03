export const SKILL_TREE_MAX_LEVEL = 3;
export const SKILL_TREE_UPGRADES_ENABLED = false;
// Each Path lays out its skills in repeating rows of three and four slots.
const SKILL_TREE_ROW_PATTERN = Object.freeze([3, 4]);

export function getSkillTreeRows(nodes) {
  const entries = Array.isArray(nodes) ? nodes : [];
  const rows = [];
  let offset = 0;
  let rowIndex = 0;
  while (offset < entries.length) {
    const capacity = SKILL_TREE_ROW_PATTERN[rowIndex % SKILL_TREE_ROW_PATTERN.length];
    rows.push({ capacity, nodes: entries.slice(offset, offset + capacity) });
    offset += capacity;
    rowIndex += 1;
  }
  return rows;
}

const SKILL_NODE_ICONS = Object.freeze({
  strong_hands:"⛏", lucky_break:"🍀", field_notes:"📜",
  steady_heat:"♨", alloy_mind:"⚒", efficient_recipes:"⚗",
  trailblazer:"🧭", cartographer:"🗺", first_contact:"✧",
  liquid_affinity:"💧", deep_reservoir:"🪣", quick_recovery:"⌛",
  precision_mining:"🎯", treasure_lore:"💎", prestige_wisdom:"✦",
});
const makeNode = (id, name, description, effect, costs, effectLabel) => Object.freeze({
  id, name, description, effect, costs: Object.freeze(costs), effectLabel, icon: SKILL_NODE_ICONS[id] || "✧", maxLevel: SKILL_TREE_MAX_LEVEL,
});

export const SKILL_TREE_BRANCHES = Object.freeze([
  Object.freeze({ id:"gathering", name:"Gathering", subtitle:"Master the art of collecting", symbol:"✦", color:"#b8c985", nodes:Object.freeze([
    makeNode("strong_hands","Strong Hands","Hit blocks with greater force.","Mining damage +0.5 per level.",[1,1,2],"+0.5 mining damage"),
    makeNode("lucky_break","Lucky Break","Occasionally find an extra resource when mining.","Extra drop chance +5% per level.",[1,2,2],"+5% extra drop chance"),
    makeNode("field_notes","Field Notes","Learn more from every new block discovery.","Gain +1 additional Skill Point per level when discovering a new block after Prestige.",[2,2,3],"+1 discovery point"),
  ])}),
  Object.freeze({ id:"crafting", name:"Crafting", subtitle:"Refine materials with greater skill", symbol:"⚒", color:"#d0a875", nodes:Object.freeze([
    makeNode("steady_heat","Steady Heat","Keep the Furnace burning at an efficient pace.","Furnace cycle is 2 seconds shorter per level.",[1,1,2],"−2s Furnace cycle"),
    makeNode("alloy_mind","Alloy Mind","Understand the balance of advanced alloys.","Alloy Smelter recipes finish 1 second sooner per level.",[1,2,2],"−1s Alloy Smelter time"),
    makeNode("efficient_recipes","Efficient Recipes","Waste fewer materials while crafting.","Crafting material costs are reduced by 5% per level.",[2,2,3],"−5% recipe materials"),
  ])}),
  Object.freeze({ id:"exploration", name:"Exploration", subtitle:"Read the land and find new paths", symbol:"⌖", color:"#84b7a6", nodes:Object.freeze([
    makeNode("trailblazer","Trailblazer","Find easier routes to distant biomes.","Biome unlock material costs are reduced by 5% per level.",[1,1,2],"−5% biome costs"),
    makeNode("cartographer","Cartographer","Map hidden places within each biome.","Sub-biome unlock material costs are reduced by 5% per level.",[1,2,2],"−5% sub-biome costs"),
    makeNode("first_contact","First Contact","Turn every new biome into a learning opportunity.","Gain +1 Skill Point per level when unlocking a new biome.",[2,2,3],"+1 biome unlock point"),
  ])}),
  Object.freeze({ id:"survival", name:"Survival", subtitle:"Make every resource last longer", symbol:"❋", color:"#8fb8c9", nodes:Object.freeze([
    makeNode("liquid_affinity","Liquid Affinity","Collect more from every liquid source.","Liquid collection yields are increased by 10% per level.",[1,1,2],"+10% liquid yield"),
    makeNode("deep_reservoir","Deep Reservoir","Draw a little more from each bucket use.","Wood Bucket extracts 2% more liquid per level.",[1,2,2],"+2% Bucket extraction"),
    makeNode("quick_recovery","Quick Recovery","Recover artifact abilities sooner.","Artifact cooldowns are reduced by 5% per level.",[2,2,3],"−5% artifact cooldown"),
  ])}),
  Object.freeze({ id:"mastery", name:"Mastery", subtitle:"Polish every skill into an art", symbol:"✧", color:"#bd9ecf", nodes:Object.freeze([
    makeNode("precision_mining","Precision Mining","Strike with exact timing and technique.","Mining damage +0.25 per level.",[1,1,2],"+0.25 mining damage"),
    makeNode("treasure_lore","Treasure Lore","Recognize the value of unfamiliar materials.","Gain +1 additional Skill Point per level on a new block discovery after Prestige.",[1,2,2],"+1 discovery point"),
    makeNode("prestige_wisdom","Prestige Wisdom","Carry more knowledge into each new era.","Gain +1 additional Skill Point per level when reaching Prestige.",[2,2,3],"+1 Prestige point"),
  ])}),
]);

export function createSkillTreeState(saved = null) {
  const source = saved && typeof saved === "object" && !Array.isArray(saved) && saved.levels && typeof saved.levels === "object" ? saved.levels : {};
  const validIds = new Set(SKILL_TREE_BRANCHES.flatMap(branch => branch.nodes.map(node => node.id)));
  const levels = {};
  for (const id of validIds) {
    const value = source[id];
    if (Number.isSafeInteger(value) && value >= 0 && value <= SKILL_TREE_MAX_LEVEL) levels[id] = value;
  }
  return { levels };
}

export function getSkillNodeLevel(state, nodeId) {
  const value = state?.levels?.[nodeId];
  return Number.isSafeInteger(value) && value >= 0 && value <= SKILL_TREE_MAX_LEVEL ? value : 0;
}

export function getSkillTreeBonuses(state) {
  const bonus = {
    miningDamage:0, bonusDropChance:0, discoveryPoints:0, furnaceCycleReduction:0, alloyTimeReduction:0,
    craftingDiscount:0, biomeDiscount:0, subbiomeDiscount:0, biomeUnlockPoints:0, liquidYieldMultiplier:1,
    bucketExtractionBonus:0, artifactCooldownReduction:0, prestigePoints:0,
  };
  const effects = {
    strong_hands:["miningDamage",0.5], lucky_break:["bonusDropChance",0.05], field_notes:["discoveryPoints",1],
    steady_heat:["furnaceCycleReduction",2], alloy_mind:["alloyTimeReduction",1], efficient_recipes:["craftingDiscount",0.05],
    trailblazer:["biomeDiscount",0.05], cartographer:["subbiomeDiscount",0.05], first_contact:["biomeUnlockPoints",1],
    liquid_affinity:["liquidYieldMultiplier",0.1], deep_reservoir:["bucketExtractionBonus",2],
    quick_recovery:["artifactCooldownReduction",0.05], precision_mining:["miningDamage",0.25],
    treasure_lore:["discoveryPoints",1], prestige_wisdom:["prestigePoints",1],
  };
  for (const [nodeId,[key,amount]] of Object.entries(effects)) bonus[key] += getSkillNodeLevel(state,nodeId) * amount;
  for (const key of Object.keys(bonus)) bonus[key] = Number(bonus[key].toFixed(4));
  bonus.craftingDiscount = Math.min(0.3,bonus.craftingDiscount);
  bonus.biomeDiscount = Math.min(0.3,bonus.biomeDiscount);
  bonus.subbiomeDiscount = Math.min(0.3,bonus.subbiomeDiscount);
  bonus.bonusDropChance = Math.min(0.5,bonus.bonusDropChance);
  bonus.artifactCooldownReduction = Math.min(0.3,bonus.artifactCooldownReduction);
  return bonus;
}

export function getSkillTreePointsSpent(state) {
  const normalized = createSkillTreeState(state);
  const spent = SKILL_TREE_BRANCHES.reduce((total, branch) => total + branch.nodes.reduce((nodeTotal, node) => {
    const level = getSkillNodeLevel(normalized, node.id);
    return nodeTotal + node.costs.slice(0, level).reduce((sum, cost) => sum + cost, 0);
  }, 0), 0);
  return Number.isSafeInteger(spent) ? spent : Number.MAX_SAFE_INTEGER;
}

export function refundAllSkillPoints(state, skillPoints) {
  const current = createSkillTreeState(state);
  const available = Number.isSafeInteger(skillPoints) && skillPoints >= 0 ? skillPoints : 0;
  const invested = getSkillTreePointsSpent(current);
  if (invested > Number.MAX_SAFE_INTEGER - available) {
    return { success: false, reason: "points-overflow", skillTreeState: current, skillTreePoints: available, refundedPoints: 0 };
  }
  return {
    success: invested > 0,
    skillTreeState: createSkillTreeState(),
    skillTreePoints: available + invested,
    refundedPoints: invested,
  };
}

export function getSkillUpgradeAvailability(state, skillPoints, nodeId) {
  const branch = SKILL_TREE_BRANCHES.find(entry => entry.nodes.some(node => node.id === nodeId));
  const index = branch?.nodes.findIndex(node => node.id === nodeId) ?? -1;
  if (!branch || index < 0) return { canUpgrade:false, reason:"unknown-skill", cost:0, level:0, maxLevel:SKILL_TREE_MAX_LEVEL };
  const node = branch.nodes[index], level = getSkillNodeLevel(state,node.id);
  const previous = index > 0 ? branch.nodes[index-1] : null;
  const prerequisiteMet = !previous || getSkillNodeLevel(state,previous.id) >= previous.maxLevel;
  const cost = node.costs[level] ?? 0;
  if (level >= node.maxLevel) return { canUpgrade:false, reason:"max-level", cost:0, level, maxLevel:node.maxLevel, prerequisiteMet };
  if (!prerequisiteMet) return { canUpgrade:false, reason:"prerequisite", cost, level, maxLevel:node.maxLevel, prerequisiteMet };
  if (!SKILL_TREE_UPGRADES_ENABLED) return { canUpgrade:false, reason:"disabled", cost, level, maxLevel:node.maxLevel, prerequisiteMet };
  if (!Number.isSafeInteger(skillPoints) || skillPoints < cost) return { canUpgrade:false, reason:"not-enough-points", cost, level, maxLevel:node.maxLevel, prerequisiteMet };
  return { canUpgrade:true, reason:null, cost, level, maxLevel:node.maxLevel, prerequisiteMet };
}


export function getSkillResetPreview(state, nodeId) {
  const branch = SKILL_TREE_BRANCHES.find(entry => entry.nodes.some(node => node.id === nodeId));
  const index = branch?.nodes.findIndex(node => node.id === nodeId) ?? -1;
  if (!branch || index < 0) return { canReset:false, refundedPoints:0, resetNodeIds:[] };
  const affectedNodes = branch.nodes.slice(index);
  const resetNodeIds = affectedNodes.filter(node => getSkillNodeLevel(state, node.id) > 0).map(node => node.id);
  const refundedPoints = affectedNodes.reduce((total, node) => {
    const level = getSkillNodeLevel(state, node.id);
    return total + node.costs.slice(0, level).reduce((sum, cost) => sum + cost, 0);
  }, 0);
  return { canReset:refundedPoints > 0, refundedPoints, resetNodeIds };
}
export function resetSkill(state, skillPoints, nodeId) {
  const current = createSkillTreeState(state);
  const preview = getSkillResetPreview(current, nodeId);
  if (!preview.canReset) return { success:false, reason:"no-upgrades", skillTreeState:current, skillTreePoints:skillPoints, refundedPoints:0, resetNodeIds:[] };
  const next = createSkillTreeState(current);
  for (const id of preview.resetNodeIds) next.levels[id] = 0;
  return { success:true, skillTreeState:next, skillTreePoints:skillPoints + preview.refundedPoints, refundedPoints:preview.refundedPoints, resetNodeIds:preview.resetNodeIds };
}
export function getSkillNodeTotalEffect(node, level) {
  if (!node || !Number.isSafeInteger(level) || level <= 0) return "No effect yet";
  const match = /^([+−-])(\d+(?:\.\d+)?)(.*)$/.exec(node.effectLabel || "");
  if (!match) return node.effectLabel || "Effect unavailable";
  return match[1] + Number((Number(match[2]) * level).toFixed(4)).toString() + match[3];
}

export function upgradeSkill(state, skillPoints, nodeId) {
  const current = createSkillTreeState(state);
  const availability = getSkillUpgradeAvailability(current,skillPoints,nodeId);
  if (!availability.canUpgrade) return { success:false, reason:availability.reason, skillTreeState:current, skillTreePoints:skillPoints };
  const next = createSkillTreeState(current);
  next.levels[nodeId] = availability.level + 1;
  return { success:true, skillTreeState:next, skillTreePoints:skillPoints-availability.cost, cost:availability.cost, level:availability.level+1 };
}
