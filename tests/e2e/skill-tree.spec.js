import { test, expect } from "./fixtures.js";

test("Skill Tree opens the Living Root overview and layered paths", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  const tabs=page.locator(".inventory-tabs");
  await tabs.locator('[data-category="skill_tree"]').click();

  const inventory=page.locator("#inventory-panel");
  await expect(inventory.locator(".skill-tree-overview")).toBeVisible();
  await expect(inventory.locator(".skill-tree-origin")).toContainText("ORIGIN CORE");
  await expect(inventory.locator(".skill-branch-card")).toHaveCount(5);

  const branches=["gathering","crafting","exploration","survival","mastery"];
  for(const branch of branches){
    await inventory.locator('[data-skill-branch="'+branch+'"]').click();
    await expect(inventory.locator(".skill-tree-detail")).toBeVisible();
    await expect(inventory.locator(".skill-node-tile")).toHaveCount(3);
    await expect(inventory.locator(".skill-node-row")).toHaveCount(1);
    await expect(inventory.locator(".skill-node-row").first()).toHaveAttribute("data-skill-row-capacity", "3");
    await inventory.locator("[data-skill-back]").click();
    await expect(inventory.locator(".skill-tree-overview")).toBeVisible();
  }

  await inventory.locator('[data-skill-branch="gathering"]').click();
  await expect(inventory.locator(".skill-node-tile")).toHaveCount(3);
  await expect(inventory.locator(".skill-node-tile h4")).toHaveCount(0);
  const strongHands = inventory.locator('[data-skill-node-open="strong_hands"]');
  await expect(strongHands).toContainText("0/3");
  await strongHands.click();
  const skillInfo = page.locator("#skill-info-overlay");
  await expect(skillInfo).toBeVisible();
  await expect(skillInfo.locator("#skill-info-name")).toHaveText("Strong Hands");
  await expect(skillInfo.locator("#skill-info-description")).toContainText("greater force");
  await expect(skillInfo.locator("#skill-info-progress-label")).toHaveText("0 / 3");
  await expect(skillInfo.locator("#skill-info-upgrade")).toBeDisabled();
  await expect(skillInfo.locator("#skill-info-upgrade")).toHaveText("Upgrades Disabled");
  await expect(skillInfo.locator("#skill-info-next-cost")).toHaveText("Skill Tree upgrades are temporarily disabled.");
  await expect(skillInfo.locator("#skill-info-reset")).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(skillInfo).toBeHidden();
  await expect(inventory).toBeVisible();
  await expect(inventory.locator(".skill-tree-detail")).toBeVisible();
  await expect(inventory.locator('[data-skill-node-open="lucky_break"]')).toHaveAttribute("aria-label", /locked/);
});


test("Skill Point breakdown opens from Skill Tree and Prestige and does not show Legacy SP", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator(".inventory-tabs [data-category=\"skill_tree\"]").click();

  const dialog = page.locator("#skill-points-overlay");
  await page.locator(".skill-point-wallet").first().click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("#skill-points-title")).toHaveText("Skill Tree Points");
  await expect(dialog.locator("#skill-points-source-list")).toContainText("Prestige");
  await expect(dialog.locator("#skill-points-source-list")).toContainText("Encyclopedia");
  await expect(dialog.locator("#skill-points-source-list")).toContainText("Biome Unlock");
  await expect(dialog.locator("#skill-points-source-list")).toContainText("Recovered SP");
  await expect(dialog.locator("#skill-points-source-list")).not.toContainText("Legacy");
  await expect(dialog.locator("#skill-points-formula")).toHaveText("0 (0 - 0)");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  const prestigePoints = page.locator("#biome-list [data-skill-points-open]");
  await expect(prestigePoints).toBeVisible();
  await prestigePoints.click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("#skill-points-current")).toHaveText("0 SP");
  await dialog.locator("#skill-points-close").click();
  await expect(dialog).toBeHidden();
});
