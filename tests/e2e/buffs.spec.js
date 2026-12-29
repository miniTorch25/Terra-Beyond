test("Buff Encyclopedia lists all catalogued effects even when inactive", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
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

  // With two Buff tiles, the center of the bar is the gap between them.
  // Clicking that background area must still open the detail overlay.
  await page.evaluate(() => window.__TB_E2E_BUFFS__.setState({
    hotPenaltyPercent: 10,
    peacefulRemainingMs: 10_000,
  }));
  await expect(buffBar.locator(".buff-icon")).toHaveCount(2);
  const compactBar = await buffBar.boundingBox();
  await page.mouse.click(
    compactBar.x + compactBar.width / 2,
    compactBar.y + compactBar.height / 2,
  );
  await expect(overlay).toBeVisible();
  await expect(overlay.locator(".buff-detail-item")).toHaveCount(2);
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
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
  await expect(buffBar.locator('[data-buff-id="hot"] .buff-stat')).toHaveText("-15%");
  await expect(buffBar.locator('[data-buff-id="suffocation"]')).toHaveCount(0);

  // The + control expands the compact display for five seconds; it does not
  // open the detail overlay. Repeated display tiles remain independently
  // clickable to open the complete information panel.
  await buffBar.locator(".buff-more").click();
  await expect(overlay).toBeHidden();
  await expect(buffBar.locator(".buff-icon")).toHaveCount(5);
  await expect(buffBar.locator(".buff-more")).toHaveCount(0);
  await expect(buffBar.locator('[data-buff-id="suffocation"] .buff-stat')).toHaveText("50%");
  await expect(buffBar.locator('[data-buff-id="hot"] .buff-countdown')).toBeVisible();
  await expect(buffBar.locator('[data-buff-id="suffocation"] .buff-countdown')).toBeVisible();

  await buffBar.locator('[data-buff-id="suffocation"]').click();
  await expect(overlay).toBeVisible();
  await expect(overlay.locator(".buff-detail-item")).toHaveCount(5);
  await expect(overlay.locator('[data-buff-detail="suffocation"]')).toContainText("Air:");

  await overlay.locator("#buff-details-close").click();
  await expect(overlay).toBeHidden();
  await page.waitForTimeout(5_200);
  await expect(buffBar.locator(".buff-icon")).toHaveCount(3);
  await expect(buffBar.locator(".buff-more")).toHaveText("+");
});
