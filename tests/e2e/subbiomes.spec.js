import { test, expect } from "@playwright/test";

test("Hide Upcoming Biomes hides Plains sub-biomes by default", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();

  const plains = page.locator('[data-biome-row="plains"]');
  await expect(plains.locator("[data-biome-drawer-toggle]")).toHaveCount(0);
  await expect(plains.locator(".map-subbiome-row")).toHaveCount(0);
});

test("Plains sub-biomes are disabled Coming Soon previews when upcoming content is shown", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  const plains = page.locator('[data-biome-row="plains"]');
  const drawerToggle = plains.locator('[data-biome-drawer-toggle="plains"]');
  await expect(drawerToggle).toBeVisible();
  await drawerToggle.click();

  const subbiomes = plains.locator(".map-subbiome-row");
  await expect(subbiomes).toHaveCount(3);
  await expect(plains.locator(".map-subbiome-title")).toHaveText("Subbiome");
  await expect(subbiomes.nth(0)).toContainText("River");
  await expect(subbiomes.nth(1)).toContainText("Forest");
  await expect(subbiomes.nth(2)).toContainText("Flower Field");

  const unlockButtons = plains.locator(".subbiome-unlock-button");
  await expect(unlockButtons).toHaveCount(3);
  for (const button of await unlockButtons.all()) await expect(button).toBeDisabled();

  await plains.locator('[data-subbiome-info="plains_river"]').click();
  await expect(page.locator("#biome-detail-overlay")).toBeVisible();
  await expect(page.locator("#biome-detail-name")).toHaveText("River");
  await expect(page.locator("#biome-detail-coming-soon")).toBeVisible();
  await expect(page.locator("#biome-detail-coming-soon")).toContainText("cannot be unlocked or visited");
  await expect(page.locator("#biome-detail-status-row")).toBeHidden();
  await page.locator("#biome-detail-close").click();
  await expect(page.locator("#biome-detail-overlay")).toBeHidden();
});
