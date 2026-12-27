import { test, expect } from "../fixtures.js";

test("the startup screen blocks gameplay until saved progress is ready", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_FIRESTORE_GET_DOC_DELAY__ = {
      "terra-beyond-e2e-user": 450,
    };
  });

  const navigation = page.goto("/?__tb_test_loading_delay=true");
  const loadingScreen = page.locator("#game-loading-screen");
  const gameContent = page.locator("#game-app-content");

  await expect(loadingScreen).toBeVisible();
  await expect(loadingScreen).toContainText("Loading...");
  await expect(page.locator("#game-loading-message"))
    .toHaveText("Checking your saved progress...");
  await expect(gameContent).toHaveJSProperty("inert", true);

  const startingHp = await page.locator("#hp-current").textContent();
  const mineButton = await page.locator("#mine-button").boundingBox();
  expect(mineButton).not.toBeNull();
  await page.mouse.click(
    mineButton.x + mineButton.width / 2,
    mineButton.y + mineButton.height / 2,
  );
  await expect(page.locator("#hp-current")).toHaveText(startingHp);

  await expect(page.locator("#game-loading-message"))
    .toHaveText("Finishing setup...");
  await expect(loadingScreen).toBeVisible();
  await expect(gameContent).toHaveJSProperty("inert", true);

  const finishStageStartedAt = Date.now();
  await expect(loadingScreen).toBeHidden({ timeout: 5000 });
  expect(Date.now() - finishStageStartedAt).toBeGreaterThanOrEqual(1200);

  await navigation;
  await expect(gameContent).not.toHaveAttribute("inert", "");
  await expect(gameContent).not.toHaveAttribute("aria-hidden", "true");
  await expect(page.locator("#mine-button")).toBeEnabled();
});
