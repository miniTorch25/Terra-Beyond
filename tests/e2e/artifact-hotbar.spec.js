import { test, expect } from "@playwright/test";

test("Artifact quick slots appear between block HP and player damage readouts", async ({ page }) => {
  await page.goto("/");
  const hotbar = page.locator("#artifact-hotbar");
  await expect(hotbar).toBeVisible();
  await expect(hotbar.locator(".artifact-hotbar-slot")).toHaveCount(6);
  const order = await page.evaluate(() => {
    const hp = document.querySelector("#hp-progress");
    const hotbarNode = document.querySelector("#artifact-hotbar");
    const damage = document.querySelector(".rules-panel");
    return {
      hpBeforeHotbar: Boolean(hp.compareDocumentPosition(hotbarNode) & Node.DOCUMENT_POSITION_FOLLOWING),
      hotbarBeforeDamage: Boolean(hotbarNode.compareDocumentPosition(damage) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  expect(order.hpBeforeHotbar).toBe(true);
  expect(order.hotbarBeforeDamage).toBe(true);
  await expect(hotbar.locator(".artifact-hotbar-slot:disabled")).toHaveCount(6);
});

test("Artifact quick slots retain six columns on narrow mobile screens", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/");
  const columns = await page.locator("#artifact-hotbar-slots").evaluate(node =>
    getComputedStyle(node).gridTemplateColumns.split(" ").length
  );
  expect(columns).toBe(6);
});


test("Tool and Weapon quick slots appear above the Artifact quick slots", async ({ page }) => {
  await page.goto("/");
  const quickSlots = page.locator("#equipment-hotbar-slots .equipment-hotbar-slot");
  await expect(quickSlots).toHaveCount(6);
  await expect(page.locator("#equipment-hotbar")).toBeVisible();
  const order = await page.evaluate(() => {
    const equipment = document.querySelector("#equipment-hotbar");
    const artifacts = document.querySelector("#artifact-hotbar");
    return Boolean(equipment.compareDocumentPosition(artifacts) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(order).toBe(true);
  await expect(quickSlots.filter({ hasText: "Locked" })).toHaveCount(4);
});
