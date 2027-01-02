import { test, expect, navigateToCategory } from "./fixtures.js";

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

test("Artifact details display their Active or Passive Type separately from Tags", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "artifact");
  const mode = page.locator("#inventory-click-mode");
  if (await mode.textContent() !== "Click Mode: Info") await mode.click();
  await expect(mode).toHaveText("Click Mode: Info");

  for (const [itemId, type] of [["wood_bucket", "Active"], ["rock_hopper", "Passive"]]) {
    await page.locator('.inventory-slot[data-item-id="' + itemId + '"] .inventory-item-button').click();
    await expect(page.locator("#item-detail-overlay")).toBeVisible();
    await expect(page.locator("#detail-item-type-row")).toBeVisible();
    await expect(page.locator("#detail-item-type")).toHaveText(type);
    await expect(page.locator("#detail-item-tag")).toContainText("Artifact");
    await page.keyboard.press("Escape");
    await expect(page.locator("#item-detail-overlay")).toBeHidden();
  }

  await navigateToCategory(page, "item");
  await page.locator('.inventory-slot[data-item-id="wood_scrap"] .inventory-item-button').click();
  await expect(page.locator("#detail-item-type-row")).toBeHidden();
});
