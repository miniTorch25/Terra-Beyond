import { test, expect } from "@playwright/test";

test("Alloy Smelter opens with ten neutral gray queue slots and a red Cancel All button", async ({ page }) => {
  await page.goto("/");
  await page.locator("#craft-open").click();
  const station = page.locator('#craft-panel [data-station="alloy_smelter"]');
  await expect(station).toBeEnabled();
  await station.click();

  const panel = page.locator("#alloy_smelter-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator(".alloy-queue-slot")).toHaveCount(10);
  await expect(panel.locator(".alloy-queue-slot").first()).toBeDisabled();
  await expect(panel.locator("#alloy-cancel-all")).toBeDisabled();
  await expect(panel.locator(".alloy-locked-note")).toHaveCount(0);
  await expect(panel.locator("[data-workbench-back]")).toBeVisible();

  const styles = await panel.evaluate(node => ({
    background: getComputedStyle(node).backgroundImage,
    queue: getComputedStyle(node.querySelector(".alloy-queue-slot")).backgroundImage,
    cancelBorder: getComputedStyle(node.querySelector("#alloy-cancel-all")).borderTopColor,
    cancelText: getComputedStyle(node.querySelector("#alloy-cancel-all")).color
  }));
  expect(styles.background).toContain("17, 27, 40");
  expect(styles.queue).toContain("85, 93, 102");
  expect(styles.cancelBorder).toBe("rgb(163, 61, 73)");
  expect(styles.cancelText).toBe("rgb(255, 255, 255)");
});

test("Alloy Smelter is available without an unlock cost and Back returns to Workbench", async ({ page }) => {
  await page.goto("/");
  await page.locator("#craft-open").click();
  const station=page.locator('#craft-panel [data-station="alloy_smelter"]');
  await expect(station).toBeEnabled();
  await expect(station).toContainText("Alloy Smelter");
  await expect(station.locator(".station-status")).toBeHidden();
  await expect(station.locator(".station-cost")).toBeHidden();
  await station.click();
  await expect(page.locator("#alloy_smelter-panel")).toBeVisible();
  await page.locator('#alloy_smelter-panel [data-workbench-back]').click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toBeVisible();
});
