import { test, expect } from "./fixtures.js";

test("Buff Encyclopedia lists every Buff in a single icon grid and opens detailed information", async ({ page }) => {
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

test("Buff Display shows concise summaries and opens Encyclopedia-backed details", async ({ page }) => {
  await page.goto("/");
  const buffBar = page.locator("#buff-bar");
  await expect(buffBar).toBeVisible();

  const peaceful = buffBar.locator('[data-buff-id="peaceful"]');
  await expect(peaceful).toBeVisible();
  await expect(peaceful.locator(".buff-row-name")).toHaveText("Peaceful");
  await expect(peaceful.locator(".buff-row-effect")).toHaveText("-25% Artifact Cooldown");
  await expect(peaceful.locator(".buff-row-meta")).toHaveText(/Duration: \d+s/);

  await peaceful.locator("[data-buff-info]").click();
  const overlay = page.locator("#buff-details-overlay");
  await expect(overlay).toBeVisible();
  await expect(overlay.locator("#buff-details-title")).toHaveText("Peaceful");
  await expect(overlay.locator('[data-buff-detail="peaceful"] .buff-detail-description')).toContainText("Increases Artifact cooldown speed");
  await expect(overlay.locator(".buff-encyclopedia-detail")).toHaveCount(3);
  await overlay.locator("#buff-details-close").click();
  await expect(overlay).toBeHidden();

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

  await expect(buffBar.locator(".buff-display-row")).toHaveCount(3);
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
  await expect(buffBar.locator('[data-buff-id="hot"] .buff-row-effect')).toHaveText("-15% Block Damage");
  await buffBar.locator(".buff-more").click();
  await expect(overlay).toBeHidden();
  await expect(buffBar.locator(".buff-display-row")).toHaveCount(5);
  await expect(buffBar.locator(".buff-more")).toHaveCount(0);
  await expect(buffBar.locator('[data-buff-id="suffocation"] .buff-row-meta')).toHaveText("Air: 50%");

  await buffBar.locator('[data-buff-id="suffocation"] [data-buff-info]').click();
  await expect(overlay).toBeVisible();
  await expect(overlay.locator(".buff-detail-item")).toHaveCount(1);
  await expect(overlay.locator('[data-buff-detail="suffocation"]')).toContainText("Air: 50%");
  await overlay.locator("#buff-details-close").click();
  await expect(overlay).toBeHidden();

  await page.waitForTimeout(5_200);
  await expect(buffBar.locator(".buff-display-row")).toHaveCount(3);
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
});

test("Sample Buffs are OFF by default and add four non-functional unlimited entries", async ({ page }) => {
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
  await expect(buffBar.locator('[data-buff-id^="sample-"]')).toHaveCount(4);
  await expect(buffBar.locator('[data-buff-id^="sample-"] .buff-row-name')).toHaveText(["Sample", "Sample", "Sample", "Sample"]);
  await expect(buffBar.locator('[data-buff-id^="sample-"] .buff-row-meta')).toHaveCount(0);

  await buffBar.locator('[data-buff-id="sample-1"] [data-buff-info]').click();
  const overlay = page.locator("#buff-details-overlay");
  await expect(overlay).toBeVisible();
  await expect(overlay.locator("#buff-details-title")).toHaveText("Sample");
  await expect(overlay.locator(".buff-detail-item")).toHaveCount(1);
  await expect(overlay.locator(".buff-detail-description")).toHaveText("Sample");
  await expect(overlay.locator(".buff-encyclopedia-detail")).toHaveCount(0);
  await overlay.locator("#buff-details-close").click();

  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(sampleSetting).toBeChecked();
  await sampleSetting.uncheck();
  await page.locator("#more-open").click();
  await expect(buffBar.locator('[data-buff-id^="sample-"]')).toHaveCount(0);
});
