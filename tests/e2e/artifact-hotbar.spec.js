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
    const nodes = [hp, hotbarNode, damage];
    return nodes.map(node => {
      const all = Array.from(document.querySelector(".mine-panel").parentElement.children);
      return all.indexOf(node.closest(".mine-panel") || node);
    });
  });
  expect(order[0]).toBeLessThan(order[1]);
  expect(order[1]).toBeLessThan(order[2]);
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
