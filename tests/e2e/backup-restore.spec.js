import { test, expect } from "./fixtures.js";

async function selectBackupAndConfirm(page, file) {
  const fileChooserPromise = page.waitForEvent("filechooser");
  await page.locator("#restore-game-backup").click();
  const fileChooser = await fileChooserPromise;
  const dialogPromise = page.waitForEvent("dialog");
  const selectingFile = fileChooser.setFiles(file);
  const dialog = await dialogPromise;
  const message = dialog.message();
  await dialog.accept();
  await selectingFile;
  return message;
}

function createPanelLayouts() {
  const layout = (position) => ({
    half: true,
    position,
    halfCustomized: false,
    positionCustomized: false,
  });
  return {
    inventory: layout("bottom"),
    craft: layout("top"),
    furnace: layout("bottom"),
    alloy_smelter: layout("bottom"),
    gear: layout("top"),
    more: layout("bottom"),
  };
}

test("Backup page restores a selected JSON backup and reloads saved progress", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#mine-button").click();
  const backupHp = Number(await page.locator("#hp-current").textContent());

  const backup = await page.evaluate((savedHp) => {
    const gameProgress = JSON.parse(localStorage.getItem("terra-beyond-game-save"));
    return {
      format: "terra-beyond-backup",
      version: 1,
      createdAt: new Date().toISOString(),
      gameProgress: { ...gameProgress, blockHp: savedHp },
      settings: { protectLiquidSources: false },
      panelLayouts: {
        inventory: { half: true, position: "bottom", halfCustomized: false, positionCustomized: false },
        craft: { half: true, position: "top", halfCustomized: false, positionCustomized: false },
        furnace: { half: true, position: "bottom", halfCustomized: false, positionCustomized: false },
        alloy_smelter: { half: true, position: "bottom", halfCustomized: false, positionCustomized: false },
        gear: { half: true, position: "top", halfCustomized: false, positionCustomized: false },
        more: { half: true, position: "bottom", halfCustomized: false, positionCustomized: false },
      },
    };
  }, backupHp);

  await page.locator("#mine-button").click();
  await expect(page.locator("#hp-current")).not.toHaveText(String(backupHp));
  await page.locator("#more-open").click();
  await page.locator("#more-option-backup").click();

  const dialogMessage = await selectBackupAndConfirm(page, {
    name: "terra-beyond-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  expect(dialogMessage).toContain("Restore this backup");

  await expect.poll(() => page.evaluate(() => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save") || "null");
    return cloud?.gameProgress?.blockHp ?? null;
  })).toBe(backupHp);
  await page.reload();
  await expect(page.locator("#hp-current")).toHaveText(String(backupHp));
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-liquid-protection")).not.toBeChecked();
});

test("Backup restore rejects invalid JSON without changing current progress", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#mine-button").click();
  const currentHp = await page.locator("#hp-current").textContent();
  await page.locator("#more-open").click();
  await page.locator("#more-option-backup").click();

  const dialogMessage = await selectBackupAndConfirm(page, {
    name: "broken-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from("{broken"),
  });
  expect(dialogMessage).toContain("Restore this backup");

  await expect(page.locator("#backup-save-status")).toContainText("not valid JSON");
  await expect(page.locator("#hp-current")).toHaveText(currentHp);
});
