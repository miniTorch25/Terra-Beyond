import { test, expect, navigateToCategory } from "./fixtures.js";

const DISCOVERY_BLOCKS = {
  plains: ["grass", "pumpkin_block", "oak_log", "cobblestone", "emerald_ore", "sugar_cane_crops", "clay"],
  tundra: ["berry_bush", "snow", "ice_block", "spruce_log", "sapphire_ore", "budding_permafrost", "frozen_cobblestone", "sapphire_ore_frozen", "permafrost_core_ore", "cthonic_ice_ore"],
  cave: ["gravel", "stone_block", "coal_ore", "copper_ore", "iron_ore", "lead_ore"],
  deep_caverns: ["deepslate_block", "lapis_ore", "gold_ore", "tungsten_ore", "diamond_ore"],
  desert: ["sand_block", "cactus_block", "sandstone_block", "suspicious_sand", "topaz_ore"],
  jungle: ["jungle_log", "spike_trap_block", "peat_block", "nickel_ore", "jade_ore", "titanium_ore", "manganese_ore"],
  ocean: ["sea_sand_block", "sea_rock_block", "budding_prismarine_crystal", "cobalt_ore", "chromium_ore", "sodium_ore", "aquamarine_ore"],
  lava_fields: ["tuff_block", "rose_quartz_block", "brimstone_block", "cinnabar_ore", "obsidian_block"],
};
const BIOME_PRESTIGE = { deep_caverns: 1, desert: 2, jungle: 3, ocean: 5, lava_fields: 7 };
const seedProgress = (unlockedBiomeIds, prestigeLevel = 0) => ({
  version: 1,
  workbenchUnlockPolicyVersion: 2,
  savedAt: Date.now(),
  currentBiomeId: "deep_caverns",
  unlockedBiomeIds,
  prestigeLevel,
  discoveredBlockIds: Object.entries(DISCOVERY_BLOCKS)
    .filter(([biomeId]) => unlockedBiomeIds.includes(biomeId) || (BIOME_PRESTIGE[biomeId] ?? 0) <= prestigeLevel)
    .flatMap(([, blockIds]) => blockIds),
  destroyedBlockCounts: {},
  blockId: "deepslate_block",
  blockHp: 135,
  inventoryCounts: {},
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 1234,
  unlockedStations: [],
  craftedRecipes: [],
  furnaceState: null,
  equipment: {},
});

test("Prestige is available when the next locked biome requires a higher Prestige level", async ({ page }) => {
  await page.addInitScript((save) => { if (sessionStorage.getItem("terra-beyond-test-seeded")) return; localStorage.setItem("terra-beyond-game-save", JSON.stringify(save)); sessionStorage.setItem("terra-beyond-test-seeded", "true"); }, seedProgress(["plains", "tundra", "cave", "deep_caverns"]));
  await page.goto("/");
  await page.locator("#map-open").click();
  const desert = page.locator('[data-biome-row="desert"] .biome-visit-button');
  await expect(desert).toBeDisabled();
  await expect(desert).toContainText("Prestige 2 Required");

  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator(".prestige-stat").first()).toContainText("Prestige Level");
  await expect(page.locator(".prestige-stat").first()).toContainText("0/15");
  await expect(page.locator("[data-prestige-open]")).toBeEnabled();

  await page.locator("[data-prestige-open]").click();
  await expect(page.locator("#prestige-confirm-overlay")).toBeVisible();
  await page.locator("#prestige-confirm-button").click();

  await expect(page.locator("#prestige-confirm-overlay")).toBeHidden();
  await expect(page.locator("#map-panel")).toBeHidden();
  await expect(page.locator("#map-open")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#current-biome-label")).toHaveText("PLAINS BIOME");
  await expect(page.locator(".toast-notice--danger")).toContainText("Prestige complete");
  await page.locator("#map-open").click();
  await expect(page.locator('button[data-map-mode="biome"]')).toHaveClass(/is-active/);
  await expect(page.locator('[data-biome-row="tundra"] .biome-visit-button')).toHaveText("Unlock");
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator(".prestige-stat").first()).toContainText("1/15");
  await expect(page.locator(".prestige-stat").nth(1)).toContainText("5");

  await page.reload();
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator(".prestige-stat").first()).toContainText("1");
  await expect(page.locator(".prestige-stat").nth(1)).toContainText("5");
});


 
test("Prestige returns to Plains, resets every unlocked biome, closes the Map and shows a red Toast Text 1 notice", async ({ page }) => {
  const allBiomesUnlocked = seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"]);
  allBiomesUnlocked.currentBiomeId = "jungle";
  allBiomesUnlocked.blockId = "jungle_log";
  allBiomesUnlocked.blockHp = 1215;
  allBiomesUnlocked.unlockedStations = ["crafting_table", "furnace"];
  await page.addInitScript((save) => {
    Math.random = () => 0;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  }, allBiomesUnlocked);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator("[data-prestige-open]")).toBeEnabled();
  await page.locator("[data-prestige-open]").click();
  await expect(page.locator("#prestige-confirm-overlay")).toBeVisible();
  await expect(page.locator(".prestige-confirm-reward")).toContainText("All biome unlocks will be reset");
  await page.locator("#prestige-confirm-button").click();

  await expect(page.locator("#current-biome-label")).toHaveText("PLAINS BIOME");
  await expect(page.locator("#block-name")).toHaveText("Grass");
  await expect(page.locator("#map-panel")).toBeHidden();
  await expect(page.locator("#map-open")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".toast-notice--danger")).toContainText("Prestige complete");
  await expect(page.locator(".toast-notice--danger")).toContainText("All biome unlocks have been reset");

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.currentBiomeId).toBe("plains");
  expect(saved.unlockedBiomeIds).toEqual(["plains"]);
  expect(saved.prestigeLevel).toBe(1);
  expect(saved.skillTreePoints).toBe(5);
  expect(saved.catalystBalance).toBe(1234);
  expect(saved.unlockedStations).toEqual([]);

  await page.locator("#map-open").click();
  await expect(page.locator('button[data-map-mode="biome"]')).toHaveClass(/is-active/);
  for (const biome of ["tundra", "cave", "deep_caverns"]) {
    const unlock = page.locator('[data-biome-row="' + biome + '"] .biome-visit-button');
    await expect(unlock).toBeEnabled();
    await expect(unlock).toHaveText("Unlock");
  }
  await expect(page.locator('[data-biome-row="desert"] .biome-visit-button')).toBeDisabled();
  await expect(page.locator('[data-biome-row="desert"] .biome-visit-button')).toHaveText("Prestige 2 Required");
  await expect(page.locator('[data-biome-row="jungle"] .biome-visit-button')).toBeDisabled();
  await expect(page.locator('[data-biome-row="jungle"] .biome-visit-button')).toHaveText("Prestige 3 Required");
});

test("a legacy save with Desert already unlocked can still visit it at Prestige 0", async ({ page }) => {
  await page.addInitScript((save) => { if (sessionStorage.getItem("terra-beyond-test-seeded")) return; localStorage.setItem("terra-beyond-game-save", JSON.stringify(save)); sessionStorage.setItem("terra-beyond-test-seeded", "true"); }, seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert"]));
  await page.goto("/");
  await page.locator("#map-open").click();
  const desert = page.locator('[data-biome-row="desert"] .biome-visit-button');
  await expect(desert).toBeEnabled();
  await expect(desert).toHaveText("Visit");
});

test("Prestige stays disabled until every available Encyclopedia block is discovered in the current cycle", async ({ page }) => {
  const save = seedProgress(["plains", "tundra", "cave"]);
  save.discoveredBlockIds = save.discoveredBlockIds.filter(id => id !== "emerald_ore");
  await page.addInitScript(initialSave => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
  }, save);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();

  const prestigeButton = page.locator("[data-prestige-open]");
  await expect(prestigeButton).toBeDisabled();
  await expect(page.locator(".prestige-eligibility")).toContainText("1 blocks remaining");
  const plainsRow = page.locator(".prestige-encyclopedia-row").filter({ hasText: "Plains" });
  await expect(plainsRow).toContainText("6/7");
  await expect(plainsRow).toContainText("Emerald Ore");

  const afterUnlockGate = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(afterUnlockGate.discoveredBlockIds).not.toContain("emerald_ore");
  expect(afterUnlockGate.destroyedBlockCounts.emerald_ore || 0).toBe(0);
});

test("Prestige cannot be repeated after reaching level 15", async ({ page }) => {
  await page.addInitScript((save) => { localStorage.setItem("terra-beyond-game-save", JSON.stringify({ ...save, prestigeLevel: 15 })); }, seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert"]));
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator(".prestige-stat").first()).toContainText("15/15");
  await expect(page.locator("[data-prestige-open]")).toBeDisabled();
  await expect(page.locator(".prestige-eligibility")).toContainText("Maximum Prestige reached");
});

test("the separate IC HUD expands to the full integer amount for five seconds", async ({ page }) => {
  await page.goto("/");
  const hud = page.locator(".ic-balance");
  await expect(page.locator("#ic-balance")).toHaveText("150");
  await hud.click();
  await expect(hud).toHaveClass(/is-expanded/);
  await expect(page.locator("#ic-balance")).toHaveText("150");
  await page.waitForTimeout(5100);
  await expect(hud).not.toHaveClass(/is-expanded/);
  await expect(page.locator("#ic-balance")).toHaveText("150");
});

test("all Acts remain selectable while upcoming biomes are hidden, including empty Act 4", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: true }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  for (const act of [2, 3, 4]) {
    const tab = page.locator('[data-map-act="' + act + '"]');
    await expect(tab).toBeVisible();
    await tab.click();
    await expect(tab).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#biome-list .map-coming-soon")).toContainText("Act " + act);
  }

  await page.locator('[data-map-act="1"]').click();
  await expect(page.locator('[data-map-act="1"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-biome-row="tundra"]')).toBeVisible();
});

test("planned biomes appear in Acts 2 and 3 when upcoming biome hiding is disabled", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  await page.locator('[data-map-act="2"]').click();
  await expect(page.locator('[data-biome-row="nether"]')).toBeVisible();
  await page.locator('[data-map-act="3"]').click();
  await expect(page.locator('[data-biome-row="moon"]')).toBeVisible();
});

test("Map hides biomes beyond the next locked biome by default and reveals them when disabled", async ({ page }) => {
  await page.addInitScript(() => {
    const key = "terra-beyond-settings";
    if (localStorage.getItem(key) === null) {
      localStorage.setItem(key, JSON.stringify({ hideUpcomingBiomes: true }));
    }
  });
  await page.goto("/");
  await page.locator("#map-open").click();
  await expect(page.locator('[data-biome-row="tundra"]')).toBeVisible();
  await expect(page.locator('[data-biome-row="cave"]')).toHaveCount(0);
  await expect(page.locator('[data-biome-row="deep_caverns"]')).toHaveCount(0);
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-hide-upcoming-biomes")).toBeChecked();
  await page.locator("#setting-hide-upcoming-biomes").uncheck();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-settings") || "{}").hideUpcomingBiomes)).toBe(false);
  await page.locator("#map-open").click();
  await expect(page.locator('[data-biome-row="cave"]')).toBeVisible();
  await expect(page.locator('[data-biome-row="deep_caverns"]')).toBeVisible();
  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-hide-upcoming-biomes")).not.toBeChecked();
});


test("Prestige resets Encyclopedia discovery while preserving block counts and rewards new discoveries", async ({ page }) => {
  const save = {
    ...seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"]),
    currentBiomeId: "jungle",
    blockId: "jungle_log",
    blockHp: 1215,
    prestigeLevel: 0,
    skillTreePoints: 0,
    destroyedBlockCounts: { grass: 7, jungle_log: 4 },
    discoveredBlockIds: Object.values(DISCOVERY_BLOCKS).flat(),
  };
  await page.addInitScript((initialSave) => {
    Math.random = () => 0;
    if (sessionStorage.getItem("terra-beyond-encyclopedia-seeded")) return;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
    sessionStorage.setItem("terra-beyond-encyclopedia-seeded", "true");
  }, save);
  await page.goto("/");

  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await page.locator("[data-prestige-open]").click();
  await page.locator("#prestige-confirm-button").click();

  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.prestigeLevel).toBe(1);
  expect(saved.skillTreePoints).toBe(5);
  expect(saved.discoveredBlockIds).toEqual([]);
  expect(saved.destroyedBlockCounts.grass).toBe(7);
  expect(saved.destroyedBlockCounts.jungle_log).toBe(4);

  await page.locator("#more-open").click();
  await page.locator("#more-option-encyclopedia").click();
  await page.locator('[data-encyclopedia-view="blocks"]').click();
  const grassSlot = page.locator('[data-block-id="grass"]');
  await expect(grassSlot.locator(".inventory-item-button")).toBeDisabled();
  await expect(grassSlot.locator(".encyclopedia-block-unknown")).toHaveText("?");
  await expect(grassSlot.locator(".item-count")).toHaveText("7");

  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();

  await expect(grassSlot.locator(".inventory-item-button")).toBeEnabled();
  await expect(grassSlot.locator(".item-count")).toHaveText("8");
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTreePoints).toBe(6);
  expect(saved.destroyedBlockCounts.grass).toBe(8);
  expect(saved.discoveredBlockIds).toContain("grass");

  await page.reload();
  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTreePoints).toBe(6);
  expect(saved.destroyedBlockCounts.grass).toBe(8);
  expect(saved.discoveredBlockIds).toContain("grass");
});

test("Keep Workbench Stations on Prestige preserves unlocked Crafting Table and Furnace",async({page})=>{
 const save=seedProgress(["plains","tundra","cave","deep_caverns"]);
 save.unlockedStations=["crafting_table","furnace"];
 save.skillTree={
  version:3,
  levels:{c_keep_workbench_stations:1},
  paidCosts:{c_keep_workbench_stations:[1000]}
 };
 await page.addInitScript(initial=>localStorage.setItem("terra-beyond-game-save",JSON.stringify(initial)),save);
 await page.goto("/");
 await page.locator("#map-open").click();
 await page.locator('[data-map-mode="prestige"]').click();
 await page.locator("[data-prestige-open]").click();
 await page.locator("#prestige-confirm-button").click();
 const result=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(new Set(result.unlockedStations)).toEqual(new Set(["crafting_table","furnace"]));
 expect(result.skillTree.levels.c_keep_workbench_stations).toBe(1);
});


test("Multi-Prestige at Prestige 5 is limited by Volcano and pays one combined reward", async ({ page }) => {
  const save = seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean"], 5);
  await page.addInitScript(initial => localStorage.setItem("terra-beyond-game-save", JSON.stringify(initial)), save);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await page.locator("[data-prestige-open]").click();
  const count = page.locator("#prestige-count-select");
  await expect(count).toBeVisible();
  await expect(count.locator("option")).toHaveCount(2);
  await expect(count.locator('option[value="2"]')).toHaveText("2× Prestige");
  await count.selectOption("2");
  await expect(page.locator("#prestige-confirm-reward")).toContainText("+2 Prestige");
  await expect(page.locator("#prestige-confirm-reward")).toContainText("+10 Skill Tree Points");
  await expect(page.locator("#prestige-penalty-preview")).toContainText("25%");
  await expect(page.locator("#prestige-penalty-preview")).toContainText("Volcano");
  await page.locator("#prestige-confirm-button").click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.prestigeLevel).toBe(7);
  expect(saved.skillTreePoints).toBe(10);
  expect(saved.skillPointSources.prestige).toBe(10);
  expect(saved.multiPrestigePenaltyBiomeId).toBe("lava_fields");
  expect(saved.multiPrestigeDiscoveryMultiplier).toBe(2);
  const curseTile = page.locator('#buff-bar [data-buff-id="curse-of-regressions"]');
  await expect(curseTile).toBeVisible();
  await curseTile.click();
  const buffList = page.locator("#buff-list-overlay");
  await expect(buffList).toBeVisible();
  await buffList.locator('[data-buff-list-item="curse-of-regressions"] [data-buff-info]').click();
  const curseDetails = page.locator('[data-buff-detail="curse-of-regressions"]');
  await expect(curseDetails).toContainText("Curse of Regressions I");
  await expect(curseDetails).toContainText("Encyclopedia SP ×2");
  await expect(curseDetails).toContainText("Unlock Volcano to remove this Buff");
  await page.locator("#buff-details-close").click();
  await expect(buffList).toBeVisible();
  await page.locator("#buff-list-close").click();
  expect(saved.discoveredBlockIds).toEqual([]);
  expect(saved.unlockedBiomeIds).toEqual(["plains"]);
  await page.reload();
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator(".prestige-penalty-notice")).toContainText("25%");
  await expect(page.locator(".prestige-penalty-notice")).toContainText("Volcano");
});

test("Multi-Prestige at Prestige 7 offers five cycles when Nether is next and respects Prestige cap", async ({ page }) => {
  const unlocked = ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"];
  const save = seedProgress(unlocked, 7);
  save.currentBiomeId = "lava_fields";
  save.blockId = "tuff_block";
  await page.addInitScript(initial => localStorage.setItem("terra-beyond-game-save", JSON.stringify(initial)), save);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await page.locator("[data-prestige-open]").click();
  const count = page.locator("#prestige-count-select");
  await expect(count).toBeVisible();
  await expect(count.locator("option")).toHaveCount(5);
  await expect(count.locator('option[value="5"]')).toHaveText("5× Prestige");
  await count.selectOption("5");
  await expect(page.locator("#prestige-confirm-reward")).toContainText("+5 Prestige");
  await expect(page.locator("#prestige-confirm-reward")).toContainText("+25 Skill Tree Points");
  await page.locator("#prestige-confirm-button").click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.prestigeLevel).toBe(12);
  expect(saved.skillTreePoints).toBe(25);
  expect(saved.skillPointSources.prestige).toBe(25);
  expect(saved.multiPrestigePenaltyBiomeId).toBe("lava_fields");
});


test("Multi-Prestige ×5 grants every Prestige reward and ×5 Discovery Points for new blocks", async ({ page }) => {
  const unlocked = ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"];
  const save = seedProgress(unlocked, 7);
  save.currentBiomeId = "lava_fields";
  save.blockId = "tuff_block";
  save.skillTree = {
    version: 3,
    levels: { b_extra_prestige_sp: 1 },
    paidCosts: { b_extra_prestige_sp: [1000] },
  };
  save.skillTreePoints = 0;
  save.skillPointSources = { prestige: 140, encyclopedia: 0, biomeUnlock: 0, recovered: 860 };
  await page.addInitScript(initial => {
    Math.random = () => 0;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initial));
  }, save);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await page.locator("[data-prestige-open]").click();

  const count = page.locator("#prestige-count-select");
  await expect(count.locator("option")).toHaveCount(5);
  await count.selectOption("5");
  await expect(page.locator("#prestige-confirm-reward")).toContainText("+100 Skill Tree Points");
  await page.locator("#prestige-confirm-button").click();

  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.prestigeLevel).toBe(12);
  expect(saved.skillTreePoints).toBe(100);
  expect(saved.skillPointSources.prestige).toBe(240);
  expect(saved.discoveredBlockIds).toEqual([]);
  expect(saved.multiPrestigeDiscoveryMultiplier).toBe(5);
  const curseTile = page.locator('#buff-bar [data-buff-id="curse-of-regressions"]');
  await expect(curseTile).toBeVisible();
  await curseTile.click();
  const buffList = page.locator("#buff-list-overlay");
  await expect(buffList).toBeVisible();
  await buffList.locator('[data-buff-list-item="curse-of-regressions"] [data-buff-info]').click();
  const curseDetails = page.locator('[data-buff-detail="curse-of-regressions"]');
  await expect(curseDetails).toContainText("Curse of Regressions IV");
  await expect(curseDetails).toContainText("Encyclopedia SP ×5");
  await page.locator("#buff-details-close").click();
  await expect(buffList).toBeVisible();
  await page.locator("#buff-list-close").click();
  await expect(page.locator("#block-name")).toHaveText("Grass");

  // Multi-Prestige leaves a 25% mining penalty until Volcano is unlocked:
  // seven 0.75-damage hits are needed to break the 5 HP Grass block.
  for (let hit = 0; hit < 7; hit += 1) await page.locator("#mine-button").click();

  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "skill_tree");
  const inventory = page.locator("#inventory-panel");
  const wallet = inventory.locator("[data-skill-points-open]");
  await expect(wallet).toContainText("105");
  await wallet.click();

  const encyclopediaSource = page.locator("#skill-points-source-list .skill-points-source-row")
    .filter({ hasText: "Encyclopedia" });
  await expect(encyclopediaSource).toContainText("5 SP");
  const prestigeSource = page.locator("#skill-points-source-list .skill-points-source-row")
    .filter({ hasText: /^Prestige/ });
  await expect(prestigeSource).toContainText("240 SP");
  await page.locator("#skill-points-close").click();
});

test("unlocking the Multi-Prestige penalty target removes it from the save", async ({ page }) => {
  const save = seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean"], 7);
  save.multiPrestigePenaltyBiomeId = "lava_fields";
  save.inventoryCounts = { cobalt_ingot:25, chromium_plate:25, sodium:20, chromarine_ingot:15, abyssalite_plate:5 };
  await page.addInitScript(initial => localStorage.setItem("terra-beyond-game-save", JSON.stringify(initial)), save);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-biome-row="lava_fields"] .biome-visit-button').click();
  await page.locator("#biome-unlock-confirm").click();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.unlockedBiomeIds).toContain("lava_fields");
  expect(saved.multiPrestigePenaltyBiomeId).toBeNull();
  await page.waitForFunction(() => {
    const raw = localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user");
    const cloud = raw ? JSON.parse(raw) : null;
    return cloud?.gameProgress?.multiPrestigePenaltyBiomeId === null
      && cloud?.gameProgress?.unlockedBiomeIds?.includes("lava_fields");
  });
  await page.reload();
  const reloaded = await page.evaluate(() => {
    const raw = localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user");
    const cloud = raw ? JSON.parse(raw) : null;
    return cloud?.gameProgress ?? null;
  });
  expect(reloaded).not.toBeNull();
  expect(reloaded.multiPrestigePenaltyBiomeId).toBeNull();
  expect(reloaded.unlockedBiomeIds).toContain("lava_fields");
});



const KEEP_ARTIFACT_TEST_SLOTS = [
  "wood_bucket",
  "rock_hopper",
  "picking_gloves",
  "permafrost_pendant",
  "emerald_pendant",
  "flint_and_steel",
];
const createKeepArtifactPrestigeSave = (rank, pinnedSlots = []) => {
  const save = seedProgress(["plains", "tundra", "cave", "deep_caverns"]);
  const allArtifacts = [...KEEP_ARTIFACT_TEST_SLOTS, "dynamite"];
  save.inventoryCounts = Object.fromEntries(allArtifacts.map(id => [id, 1]));
  save.equipment = {
    artifact: [...KEEP_ARTIFACT_TEST_SLOTS],
    artifactPinnedSlots: Array.from({ length: 6 }, (_, index) => pinnedSlots.includes(index)),
  };
  save.skillTree = {
    version: 5,
    levels: { c_keep_artifacts: rank },
    paidCosts: { c_keep_artifacts: Array(rank).fill(19) },
  };
  save.skillTreePoints = 0;
  save.skillPointSources = { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 19 * rank };
  return save;
};
async function completeSeededPrestige(page, save) {
  await page.addInitScript(initial => localStorage.setItem("terra-beyond-game-save", JSON.stringify(initial)), save);
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator("[data-prestige-open]")).toBeEnabled();
  await page.locator("[data-prestige-open]").click();
  await expect(page.locator("#prestige-confirm-overlay")).toBeVisible();
  await page.locator("#prestige-confirm-button").click();
  await expect(page.locator(".toast-notice--danger")).toContainText("Prestige complete");
  return page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
}

test("Keep Artifacts Rank 1 preserves only Artifact Hotbar slot 1 through Prestige", async ({ page }) => {
  const result = await completeSeededPrestige(page, createKeepArtifactPrestigeSave(1));
  expect(result.skillTree.levels.c_keep_artifacts).toBe(1);
  expect(result.equipment.artifact).toEqual(["wood_bucket", null, null, null, null, null]);
  expect(result.inventoryCounts.wood_bucket).toBe(1);
  for (const id of ["rock_hopper", "picking_gloves", "emerald_pendant", "permafrost_pendant", "flint_and_steel", "dynamite"]) {
    expect(result.inventoryCounts[id] || 0).toBe(0);
  }
});

test("Keep Artifacts Rank 3 leaves a pinned fourth slot visible but inactive until re-crafted", async ({ page }) => {
  const result = await completeSeededPrestige(page, createKeepArtifactPrestigeSave(3, [3]));

  expect(result.skillTree.levels.c_keep_artifacts).toBe(3);
  expect(result.equipment.artifact).toEqual([
    "wood_bucket", "rock_hopper", "picking_gloves", "permafrost_pendant", null, null,
  ]);
  expect(result.equipment.artifactPinnedSlots).toEqual([false, false, false, true, false, false]);

  for (const id of KEEP_ARTIFACT_TEST_SLOTS.slice(0, 3)) {
    expect(result.inventoryCounts[id]).toBe(1);
  }
  for (const id of [...KEEP_ARTIFACT_TEST_SLOTS.slice(3), "dynamite"]) {
    expect(result.inventoryCounts[id] || 0).toBe(0);
  }

  const pinnedSlot = page.locator('#artifact-hotbar-slots [data-artifact-use="permafrost_pendant"]');
  await expect(pinnedSlot).toBeVisible();
  await expect(pinnedSlot).toBeDisabled();
  await expect(pinnedSlot).toHaveClass(/is-unavailable/);

  // Permafrost Pendant is passive: the pinned placeholder must not apply its
  // Freezing effect while its Inventory count is zero.
  await page.waitForTimeout(350);
  await expect(page.locator('#buff-bar [data-buff-id="freezing"]')).toHaveCount(0);
});

test("Keep Artifacts Rank 6 preserves all six equipped Hotbar Artifacts but not unequipped Inventory Artifacts", async ({ page }) => {
  const result = await completeSeededPrestige(page, createKeepArtifactPrestigeSave(6));
  expect(result.equipment.artifact).toEqual(KEEP_ARTIFACT_TEST_SLOTS);
  for (const id of KEEP_ARTIFACT_TEST_SLOTS) expect(result.inventoryCounts[id]).toBe(1);
  expect(result.inventoryCounts.dynamite || 0).toBe(0);
});

test("Keep Artifacts Rank 7 preserves every Inventory Artifact as well as all Hotbar slots", async ({ page }) => {
  const result = await completeSeededPrestige(page, createKeepArtifactPrestigeSave(7));
  expect(result.equipment.artifact).toEqual(KEEP_ARTIFACT_TEST_SLOTS);
  for (const id of [...KEEP_ARTIFACT_TEST_SLOTS, "dynamite"]) expect(result.inventoryCounts[id]).toBe(1);
  for (const id of KEEP_ARTIFACT_TEST_SLOTS) {
    await expect(page.locator('#artifact-hotbar-slots [data-artifact-use="' + id + '"]')).toBeEnabled();
  }
});
