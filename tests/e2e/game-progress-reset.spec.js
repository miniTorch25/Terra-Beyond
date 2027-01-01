import { test, expect } from "./fixtures.js";

const ACTIVE_UID = "terra-beyond-e2e-user";
const OTHER_UID = "terra-beyond-reset-other-account";

async function openSettings(page) {
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
}

async function proceedToFinalConfirmation(page) {
  await page.locator("#reset-all-game-progress").click();
  const warning = page.locator("#game-reset-warning-overlay");
  await expect(warning).toBeVisible();
  await warning.locator("#game-reset-warning-continue").click();
  const finalWarning = page.locator("#game-reset-final-overlay");
  await expect(finalWarning).toBeVisible();
  await finalWarning.locator("#game-reset-final-continue").click();
  return page.locator("#game-reset-type-overlay");
}

test("full reset requires three confirmations, deletes only the active account, and preserves settings/layout", async ({ page }) => {
  await page.addInitScript(({ activeUid, otherUid }) => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ showMiningFeedback: false }));
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "deep_caverns",
      unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns"],
      blockId: "deepslate_block",
      blockHp: 135,
      inventoryCounts: { coal: 15, oak_planks: 8 },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 456789,
      prestigeLevel: 4,
      skillTree: { version: 2, levels: { a_base_damage: 2 } },
      skillTreePoints: 94,
      skillPointSources: { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 100 },
      destroyedBlockCounts: { grass: 9 },
      discoveredBlockIds: ["grass", "deepslate_block"],
      workbenchUnlockPolicyVersion: 2,
      unlockedStations: ["furnace", "crafting_table"],
      craftedRecipes: ["oak_planks"],
      furnaceState: null,
      equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, null, null, null, null] },
      itemHotbar: ["oak_planks", null, null, null, null, null],
    }));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ showMiningFeedback: false, liquidSourceHeight: 72 }));
    const layout = {
      inventory: { half: false, position: "top", halfCustomized: true, positionCustomized: true },
      craft: { half: true, position: "bottom", halfCustomized: true, positionCustomized: true },
      furnace: { half: true, position: "bottom", halfCustomized: false, positionCustomized: false },
      gear: { half: true, position: "top", halfCustomized: false, positionCustomized: false },
      more: { half: true, position: "bottom", halfCustomized: false, positionCustomized: false },
    };
    localStorage.setItem("terra-beyond-panel-layouts", JSON.stringify(layout));
    localStorage.setItem("__tb_e2e_firestore_user_save:" + otherUid, JSON.stringify({
      schemaVersion: 1,
      gameProgress: { version: 1, currentBiomeId: "tundra", unlockedBiomeIds: ["plains", "tundra"], catalystBalance: 777 },
      updatedAt: null,
    }));
    // page.addInitScript runs again after page.reload(). Seed manual slots only
    // on the first document so a successful reset is not undone by this fixture.
    if (sessionStorage.getItem("terra-beyond-reset-slots-seeded") !== "true") {
      sessionStorage.setItem("terra-beyond-reset-slots-seeded", "true");
      const manualSnapshot = {
        version: 1,
        savedAt: Date.now(),
        currentBiomeId: "cave",
        unlockedBiomeIds: ["plains", "cave"],
        blockId: "stone_block",
        blockHp: 10,
        inventoryCounts: {},
        detachedItems: [],
        nextWorldItemId: 1,
        catalystBalance: 200,
      };
      for (const slotId of ["manual-1", "manual-2", "manual-3"]) {
        const slotDocument = JSON.stringify({
          schemaVersion: 1,
          revision: 1,
          gameProgress: manualSnapshot,
          updatedAt: null,
        });
        localStorage.setItem("__tb_e2e_firestore_user_save:" + activeUid + ":" + slotId, slotDocument);
        localStorage.setItem("terra-beyond-manual-save:" + activeUid + ":" + slotId, JSON.stringify({
          schemaVersion: 1,
          savedAt: manualSnapshot.savedAt,
          gameProgress: manualSnapshot,
        }));
      }
      localStorage.setItem("__tb_e2e_firestore_user_save:" + activeUid + ":recovery", JSON.stringify({
        schemaVersion: 1,
        revision: 1,
        gameProgress: manualSnapshot,
        updatedAt: null,
      }));
    }
    window.__TB_E2E_EXPECTED_ACTIVE_UID__ = activeUid;
  }, { activeUid: ACTIVE_UID, otherUid: OTHER_UID });

  await page.goto("/");
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect.poll(() => page.evaluate(uid => Boolean(localStorage.getItem("__tb_e2e_firestore_user_save:" + uid)), ACTIVE_UID)).toBe(true);
  const originalSave = await page.evaluate(uid => JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + uid)), ACTIVE_UID);
  expect(originalSave.gameProgress.prestigeLevel).toBe(4);

  const manualBackupSeed = await page.evaluate(uid => {
    const manualSnapshot = {
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "cave",
      unlockedBiomeIds: ["plains", "cave"],
      blockId: "stone_block",
      blockHp: 10,
      inventoryCounts: {},
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 200,
    };
    for (const slotId of ["manual-1", "manual-2", "manual-3"]) {
      localStorage.setItem("__tb_e2e_firestore_user_save:" + uid + ":" + slotId, JSON.stringify({
        schemaVersion: 1,
        revision: 1,
        gameProgress: manualSnapshot,
        updatedAt: null,
      }));
      localStorage.setItem("terra-beyond-manual-save:" + uid + ":" + slotId, JSON.stringify({
        schemaVersion: 1,
        savedAt: manualSnapshot.savedAt,
        gameProgress: manualSnapshot,
      }));
    }
    return {
      cloud: ["manual-1", "manual-2", "manual-3"].map(slotId =>
        Boolean(localStorage.getItem("__tb_e2e_firestore_user_save:" + uid + ":" + slotId))
      ),
      local: ["manual-1", "manual-2", "manual-3"].map(slotId =>
        Boolean(localStorage.getItem("terra-beyond-manual-save:" + uid + ":" + slotId))
      ),
    };
  }, ACTIVE_UID);
  expect(manualBackupSeed.cloud).toEqual([true, true, true]);
  expect(manualBackupSeed.local).toEqual([true, true, true]);

  await openSettings(page);
  const warning = page.locator("#game-reset-warning-overlay");
  await page.locator("#reset-all-game-progress").click();
  await expect(warning).toBeVisible();
  await warning.locator("#game-reset-warning-cancel").click();
  await expect(warning).toBeHidden();
  expect((await page.evaluate(uid => JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + uid)), ACTIVE_UID)).gameProgress.prestigeLevel).toBe(4);

  await page.locator("#reset-all-game-progress").click();
  await warning.locator("#game-reset-warning-continue").click();
  const finalWarning = page.locator("#game-reset-final-overlay");
  await expect(finalWarning).toBeVisible();
  await finalWarning.locator("#game-reset-final-back").click();
  await expect(finalWarning).toBeHidden();

  const finalStep = await proceedToFinalConfirmation(page);
  const permanent = finalStep.locator("#game-reset-permanent-button");
  await expect(permanent).toBeDisabled();
  await finalStep.locator("#game-reset-confirmation-word").fill("DELETE ");
  await expect(permanent).toBeDisabled();
  await finalStep.locator("#game-reset-confirmation-word").fill("DELETE");
  await expect(permanent).toBeEnabled();

  const reload = page.waitForEvent("load");
  await permanent.click();
  await reload;
  await expect(page.locator("#current-biome-label")).toHaveText("PLAINS BIOME");
  await expect(page.locator("#cloud-account-status")).toContainText("loaded");

  const clean = await page.evaluate(uid => JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + uid)), ACTIVE_UID);
  expect(clean.gameProgress.currentBiomeId).toBe("plains");
  expect(clean.gameProgress.unlockedBiomeIds).toEqual(["plains"]);
  expect(clean.gameProgress.prestigeLevel).toBe(0);
  expect(clean.gameProgress.skillTreePoints).toBe(0);
  expect(clean.gameProgress.skillTree.levels).toEqual({});
  expect(clean.gameProgress.discoveredBlockIds).toEqual([]);
  expect(Object.values(clean.gameProgress.inventoryCounts).every(count => count === 0)).toBe(true);
  expect(clean.gameProgress.detachedItems).toEqual([]);
  expect(clean.gameProgress.craftedRecipes).toEqual([]);
  expect(clean.gameProgress.furnaceState.queue.every(entry => entry === null)).toBe(true);

  const preferences = await page.evaluate(() => ({
    settings: JSON.parse(localStorage.getItem("terra-beyond-settings")),
    layouts: JSON.parse(localStorage.getItem("terra-beyond-panel-layouts")),
    otherAccount: JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-reset-other-account")),
    deleteCount: Number(localStorage.getItem("__tb_e2e_firestore_user_save:delete-count") || 0),
  }));
  expect(preferences.settings).toEqual({ showMiningFeedback: false, liquidSourceHeight: 72 });
  expect(preferences.layouts.inventory.half).toBe(false);
  expect(preferences.layouts.craft.position).toBe("bottom");
  expect(preferences.otherAccount.gameProgress.catalystBalance).toBe(777);
  expect(preferences.deleteCount).toBe(1);
  const resetSlotState = await page.evaluate(uid => ({
    manualCloud: ["manual-1", "manual-2", "manual-3"].map(slotId => {
      const raw = localStorage.getItem("__tb_e2e_firestore_user_save:" + uid + ":" + slotId);
      return raw ? JSON.parse(raw) : null;
    }),
    recoveryCloud: JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + uid + ":recovery")),
    manualLocal: ["manual-1", "manual-2", "manual-3"].map(slotId => {
      const raw = localStorage.getItem("terra-beyond-manual-save:" + uid + ":" + slotId);
      return raw ? JSON.parse(raw) : null;
    }),
  }), ACTIVE_UID);
  expect(resetSlotState.manualCloud.map(slot => slot && slot.gameProgress?.currentBiomeId)).toEqual(["cave", "cave", "cave"]);
  expect(resetSlotState.manualCloud.map(slot => slot && slot.gameProgress?.catalystBalance)).toEqual([200, 200, 200]);
  expect(resetSlotState.manualLocal.map(slot => slot && slot.gameProgress?.currentBiomeId)).toEqual(["cave", "cave", "cave"]);
  expect(resetSlotState.manualLocal.map(slot => slot && slot.gameProgress?.catalystBalance)).toEqual([200, 200, 200]);
  // Player-managed Manual Saves remain intact while Auto Save and Recovery Save are recreated from clean progress.
  expect(resetSlotState.recoveryCloud.gameProgress.currentBiomeId).toBe("plains");
  expect(resetSlotState.recoveryCloud.gameProgress.prestigeLevel).toBe(0);
});

test("Cloud Save deletion failure leaves the current gameplay progress intact", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_FIRESTORE_DELETE_ERROR__ = true;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      unlockedBiomeIds: ["plains"],
      blockId: "grass",
      blockHp: 5,
      inventoryCounts: {},
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 987654,
      prestigeLevel: 0,
      skillTree: { version: 2, levels: {} },
      skillTreePoints: 0,
      skillPointSources: { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 0 },
      destroyedBlockCounts: {},
      discoveredBlockIds: [],
      workbenchUnlockPolicyVersion: 2,
      unlockedStations: ["furnace"],
      craftedRecipes: [],
      furnaceState: null,
      equipment: {},
    }));
  });
  await page.goto("/");
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user")))).toBe(true);
  const original = await page.evaluate(() => JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user")));
  await openSettings(page);
  const finalStep = await proceedToFinalConfirmation(page);
  await finalStep.locator("#game-reset-confirmation-word").fill("DELETE");
  await finalStep.locator("#game-reset-permanent-button").click();
  await expect(finalStep.locator("#game-reset-processing-status")).toContainText("Mock Cloud Save deletion failed");
  await expect(finalStep.locator("#game-reset-permanent-button")).toBeEnabled();
  const afterFailure = await page.evaluate(() => JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user")));
  expect(afterFailure.gameProgress.catalystBalance).toBe(original.gameProgress.catalystBalance);
  await expect(page.locator("#ic-balance")).toHaveAttribute("title", /987,654/);
  expect(await page.evaluate(() => Number(localStorage.getItem("__tb_e2e_firestore_user_save:delete-count") || 0))).toBe(0);
});

test("signed-out reset clears only the current device session and does not delete any Google Account Cloud Save", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_INITIAL_USER__ = null;
    if (sessionStorage.getItem("terra-beyond-signed-out-reset-seeded")) return;
    localStorage.setItem("terra-beyond-settings", JSON.stringify({
      showMiningFeedback: false,
      liquidSourceHeight: 68,
    }));
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "deep_caverns",
      unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns"],
      blockId: "deepslate_block",
      blockHp: 135,
      inventoryCounts: { coal: 15 },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 54321,
      prestigeLevel: 3,
      skillTree: { version: 2, levels: { a_base_damage: 1 } },
      skillTreePoints: 97,
      skillPointSources: { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 100 },
      destroyedBlockCounts: { grass: 20 },
      discoveredBlockIds: ["grass"],
      workbenchUnlockPolicyVersion: 2,
      unlockedStations: ["furnace"],
      craftedRecipes: [],
      furnaceState: null,
      equipment: {},
    }));
    localStorage.setItem("__tb_e2e_firestore_user_save:other-account-preserved", JSON.stringify({
      schemaVersion: 1,
      gameProgress: { currentBiomeId: "jungle", catalystBalance: 12345 },
    }));
    sessionStorage.setItem("terra-beyond-signed-out-reset-seeded", "true");
  });
  await page.goto("/");
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await openSettings(page);
  const finalStep = await proceedToFinalConfirmation(page);
  await finalStep.locator("#game-reset-confirmation-word").fill("DELETE");
  const reload = page.waitForEvent("load");
  await finalStep.locator("#game-reset-permanent-button").click();
  await reload;

  await expect(page.locator("#current-biome-label")).toHaveText("PLAINS BIOME");
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  // The production signed-out flow keeps progress session-only. The E2E
  // Firestore mirror deliberately writes a clean snapshot during boot, so
  // accept either no device save or a strictly fresh Plains save.
  const deviceSave = await page.evaluate(() => {
    const raw = localStorage.getItem("terra-beyond-game-save");
    return raw ? JSON.parse(raw) : null;
  });
  if (deviceSave) {
    expect(deviceSave.currentBiomeId).toBe("plains");
    expect(deviceSave.unlockedBiomeIds).toEqual(["plains"]);
    expect(deviceSave.prestigeLevel).toBe(0);
    expect(deviceSave.skillTree.levels).toEqual({});
    expect(deviceSave.discoveredBlockIds).toEqual([]);
    expect(deviceSave.detachedItems).toEqual([]);
    expect(deviceSave.craftedRecipes).toEqual([]);
    expect(Object.values(deviceSave.inventoryCounts).every(count => count === 0)).toBe(true);
    expect(deviceSave.furnaceState.queue.every(entry => entry === null)).toBe(true);
  }
  expect(await page.evaluate(() => localStorage.getItem("__tb_e2e_firestore_user_save:delete-count"))).toBeNull();
  const otherAccount = await page.evaluate(() => JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:other-account-preserved")));
  expect(otherAccount.gameProgress.catalystBalance).toBe(12345);
  const settings = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-settings")));
  expect(settings).toEqual({ showMiningFeedback: false, liquidSourceHeight: 68 });
});
