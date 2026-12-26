test("Buff Encyclopedia lists all catalogued effects even when inactive", async ({ page }) => {
  await page.goto("/");
  await page.locator('[data-nav-target="more"]').click();
  await page.locator('[data-more-page="encyclopedia"]').click();
  await page.locator('[data-encyclopedia-view="buffs"]').click();
  const list = page.locator("#buff-encyclopedia-list");
  await expect(list.locator(".buff-encyclopedia-entry")).toHaveCount(7);
  for (const id of ["warm","heat","freezing","hot","suffocation","peaceful","curse-of-regressions"]) {
    const entry = list.locator('[data-buff-encyclopedia="' + id + '"]');
    await expect(entry).toBeVisible();
    await expect(entry.locator(".buff-encyclopedia-detail")).toHaveCount(3);
  }
});

import { test, expect } from "./fixtures.js";

test("Buff panel displays Peaceful and opens the complete Buff detail list", async ({ page }) => {
  await page.goto("/");
  const buffBar = page.locator("#buff-bar");
  await expect(buffBar).toBeVisible();
  await expect(buffBar.locator('[data-buff-id="peaceful"]')).toBeVisible();
  await expect(buffBar).toContainText("🕊️");

  await buffBar.locator('[data-buff-id="peaceful"]').click();
  const overlay = page.locator("#buff-details-overlay");
  await expect(overlay).toBeVisible();
  await expect(overlay.locator("#buff-details-title")).toHaveText("Buffs");
  await expect(overlay.locator('[data-buff-detail="peaceful"]')).toContainText("Peaceful");
  await expect(overlay.locator('[data-buff-detail="peaceful"]')).toContainText("25%");
  await expect(overlay.locator('[data-buff-detail="peaceful"]')).toContainText(/Duration: \d+s/);
  await overlay.locator("#buff-details-close").click();
  await expect(overlay).toBeHidden();

  await page.evaluate(() => {
    window.__TB_E2E_BUFFS__.setFurnace({
      queue: [{ recipe: { id: "copper_bar" }, count: 1 }],
      activeSlotIndex: 0,
      burningFuelItemId: "coal",
      fuelRemainingSeconds: 4,
    });
    window.__TB_E2E_BUFFS__.setState({
      freezingRemainingMs: 20_000,
      hotPenaltyPercent: 15,
      hotRemainingMs: 20_000,
      suffocationAirPercent: 50,
      peacefulRemainingMs: 10_000,
    });
  });
  await expect(buffBar.locator(".buff-icon")).toHaveCount(3);
  await expect(buffBar.locator(".buff-more")).toHaveText("+2");
  await buffBar.locator(".buff-more").click();
  await expect(overlay).toBeVisible();
  await expect(overlay.locator(".buff-detail-item")).toHaveCount(5);
  await expect(overlay.locator('[data-buff-detail="suffocation"]')).toContainText("Air:");
});
