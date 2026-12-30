import { test, expect } from "./fixtures.js";

test("Buff Encyclopedia opens shared Buff Details and returns focus to its icon grid", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator('[data-more-page="encyclopedia"]').click();
  await page.locator('[data-encyclopedia-view="buffs"]').click();

  const list = page.locator("#buff-encyclopedia-list");
  await expect(list.locator(".buff-encyclopedia-card")).toHaveCount(7);
  await expect(list.locator(".buff-encyclopedia-entry")).toHaveCount(0);
  for (const id of ["warm", "heat", "freezing", "hot", "suffocation", "peaceful", "curse-of-regressions"]) {
    await expect(list.locator('[data-buff-encyclopedia="' + id + '"]')).toBeVisible();
  }

  const peaceful = list.locator('[data-buff-encyclopedia="peaceful"]');
  await peaceful.click();
  const overlay = page.locator("#buff-details-overlay");
  await expect(overlay).toBeVisible();
  await expect(overlay.locator("#buff-details-title")).toHaveText("Peaceful");
  await expect(overlay.locator(".buff-detail-item")).toHaveCount(1);
  await expect(overlay.locator('[data-buff-detail="peaceful"] .buff-detail-description')).toContainText("25%");
  await expect(overlay.locator('[data-buff-detail="peaceful"] .buff-encyclopedia-detail')).toHaveCount(3);
  await overlay.locator("#buff-details-close").click();
  await expect(overlay).toBeHidden();
  await expect(peaceful).toBeFocused();
});

test("Buff Display contains only icon, special value and time; tapping opens Buff List and then Details", async ({ page }) => {
  await page.goto("/");
  const buffBar = page.locator("#buff-bar");
  await expect(buffBar).toBeVisible();

  const peaceful = buffBar.locator('[data-buff-id="peaceful"]');
  await expect(peaceful).toBeVisible();
  await expect(peaceful.locator(".buff-symbol")).toHaveText("🕊️");
  await expect(peaceful.locator(".buff-stat")).toHaveText("-25%");
  await expect(peaceful.locator(".buff-countdown")).toHaveText(/\d+s/);
  await expect(peaceful.locator(".buff-row-name, .buff-row-effect, [data-buff-info]")).toHaveCount(0);

  await peaceful.click();
  const listOverlay = page.locator("#buff-list-overlay");
  await expect(listOverlay).toBeVisible();
  const peacefulItem = listOverlay.locator('[data-buff-list-item="peaceful"]');
  await expect(peacefulItem).toBeVisible();
  await expect(peacefulItem.locator("h3")).toHaveText("Peaceful");
  await expect(peacefulItem.locator(".buff-list-summary")).toHaveText("-25% Artifact Cooldown");
  await expect(peacefulItem.locator(".buff-list-special")).toContainText("-25%");
  await expect(peacefulItem.locator(".buff-list-duration")).toHaveText(/Duration: Remaining: \d+s/);

  await peacefulItem.locator("[data-buff-info]").click();
  const detailsOverlay = page.locator("#buff-details-overlay");
  await expect(detailsOverlay).toBeVisible();
  await expect(listOverlay).toBeHidden();
  await expect(detailsOverlay.locator("#buff-details-title")).toHaveText("Peaceful");
  await expect(detailsOverlay.locator('[data-buff-detail="peaceful"] .buff-detail-description')).toContainText("Increases Artifact cooldown speed");
  await expect(detailsOverlay.locator(".buff-encyclopedia-detail")).toHaveCount(3);
  await detailsOverlay.locator("#buff-details-close").click();
  await expect(detailsOverlay).toBeHidden();
  await expect(listOverlay).toBeVisible();
  await expect(peacefulItem.locator("[data-buff-info]")).toBeFocused();
  await listOverlay.locator("#buff-list-close").click();
  await expect(listOverlay).toBeHidden();
  await expect(buffBar.locator('[data-buff-id="peaceful"]')).toBeFocused();

  await page.evaluate(() => {
    window.__TB_E2E_BUFFS__.setFurnace({
      queue: [{ recipe: { id: "copper_bar" }, count: 1 }],
      activeSlotIndex: 0,
      burningFuelItemId: "coal",
      fuelRemainingSeconds: 30,
    });
    window.__TB_E2E_BUFFS__.setState({
      hotPenaltyPercent: 15,
      hotRemainingMs: 20_000,
      suffocationAirPercent: 50,
      peacefulRemainingMs: 10_000,
    });
  });

  await expect(buffBar.locator(".buff-icon")).toHaveCount(3);
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
  await expect(buffBar.locator('[data-buff-id="hot"] .buff-stat')).toHaveText("-15%");
  await buffBar.locator(".buff-more").click();
  await expect(buffBar.locator(".buff-icon")).toHaveCount(5);
  await expect(buffBar.locator(".buff-more")).toHaveCount(0);
  await expect(buffBar.locator('[data-buff-id="suffocation"] .buff-stat')).toHaveText("50%");

  await buffBar.locator('[data-buff-id="suffocation"]').click();
  await expect(listOverlay).toBeVisible();
  await expect(listOverlay.locator(".buff-list-item")).toHaveCount(5);
  const suffocationItem = listOverlay.locator('[data-buff-list-item="suffocation"]');
  await expect(suffocationItem.locator(".buff-list-special")).toContainText("50% Air");
  await expect(suffocationItem.locator(".buff-list-special")).toContainText("+0.75s Mining Cooldown");
  await expect(suffocationItem.locator(".buff-list-duration")).toHaveText(/Air recovery: \d+s/);
  await listOverlay.locator("#buff-list-close").click();

  await page.waitForTimeout(5_200);
  await expect(buffBar.locator(".buff-icon")).toHaveCount(3);
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
});

test("Sample Buffs are OFF by default and show all four display-only label combinations", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  const sampleSetting = page.locator("#setting-sample-buffs");
  await expect(sampleSetting).not.toBeChecked();
  await sampleSetting.check();

  await page.locator("#more-open").click();
  const buffBar = page.locator("#buff-bar");
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
  await buffBar.locator(".buff-more").click();
  const samples = buffBar.locator('[data-buff-id^="sample-"]');
  await expect(samples).toHaveCount(4);
  await expect(samples.locator(".buff-symbol")).toHaveText(["✧", "◇", "◆", "✦"]);
  await expect(samples.locator(".buff-stat")).toHaveCount(2);
  await expect(samples.locator(".buff-countdown")).toHaveCount(2);

  await samples.locator('[data-buff-id="sample-1"]').click();
  const listOverlay = page.locator("#buff-list-overlay");
  await expect(listOverlay).toBeVisible();
  const sampleItem = listOverlay.locator('[data-buff-list-item="sample-1"]');
  await expect(sampleItem.locator("h3")).toHaveText("Sample");
  await expect(sampleItem.locator(".buff-list-summary")).toContainText("Display-only preview");
  await expect(sampleItem.locator(".buff-list-special")).toHaveText("Special: 90%");
  await expect(sampleItem.locator(".buff-list-duration")).toHaveText("Duration: 12s (preview)");

  await sampleItem.locator("[data-buff-info]").click();
  const detailsOverlay = page.locator("#buff-details-overlay");
  await expect(detailsOverlay).toBeVisible();
  await expect(detailsOverlay.locator("#buff-details-title")).toHaveText("Sample");
  await expect(detailsOverlay.locator(".buff-detail-item")).toHaveCount(1);
  await expect(detailsOverlay.locator(".buff-detail-description")).toContainText("no gameplay effect");
  await expect(detailsOverlay.locator(".buff-encyclopedia-detail")).toHaveCount(0);
  await detailsOverlay.locator("#buff-details-close").click();
  await expect(listOverlay).toBeVisible();
  await listOverlay.locator("#buff-list-close").click();

  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(sampleSetting).toBeChecked();
  await sampleSetting.uncheck();
  await page.locator("#more-open").click();
  await expect(buffBar.locator('[data-buff-id^="sample-"]')).toHaveCount(0);
});
