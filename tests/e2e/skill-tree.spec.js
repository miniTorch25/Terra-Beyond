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
    await expect(inventory.locator(".skill-node-card")).toHaveCount(3);
    await inventory.locator("[data-skill-back]").click();
    await expect(inventory.locator(".skill-tree-overview")).toBeVisible();
  }

  await inventory.locator('[data-skill-branch="gathering"]').click();
  await expect(inventory.locator('[data-skill-node="strong_hands"] h4')).toHaveText("Strong Hands");
  await expect(inventory.locator('[data-skill-node="lucky_break"] h4')).toHaveText("Lucky Break");
  await expect(inventory.locator('[data-skill-node="field_notes"] h4')).toHaveText("Field Notes");
  await expect(inventory.locator('[data-skill-upgrade="lucky_break"]')).toBeDisabled();
});
