import { test, expect } from "./fixtures.js";

async function openGoogleAccount(page) {
  await page.locator("#more-open").click();
  await page.locator("#more-option-account").click();
}

function manualSlotKey(uid, slotId) {
  return "__tb_e2e_firestore_user_save:" + uid + ":" + slotId;
}

test("three manual save slots are independent and loading one does not change its saved copy", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/");
  await openGoogleAccount(page);

  const uid = "terra-beyond-e2e-user";
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect.poll(() => page.evaluate(accountId => Boolean(
    localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId)
  ), uid)).toBe(true);
  await expect.poll(() => page.evaluate(accountId => Boolean(
    localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId + ":recovery")
  ), uid)).toBe(true);

  await expect(page.getByRole("button", { name: /Import|Export/i })).toHaveCount(0);
  await expect(page.locator("[data-manual-save]")).toHaveCount(3);
  await expect(page.locator("[data-manual-load]")).toHaveCount(3);
  await expect(page.locator('[data-manual-load="manual-3"]')).toBeDisabled();

  await page.locator('[data-manual-save="manual-1"]').click();
  await expect.poll(() => page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).gameProgress.blockHp : null;
  }, manualSlotKey(uid, "manual-1"))).toBe(5);

  await page.locator("#mine-button").click();
  const secondHp = Number(await page.locator("#hp-current").textContent());
  expect(secondHp).toBe(4);
  await page.locator('[data-manual-save="manual-2"]').click();
  await expect.poll(() => page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).gameProgress.blockHp : null;
  }, manualSlotKey(uid, "manual-2"))).toBe(secondHp);

  await page.locator("#mine-button").click();
  await expect(page.locator("#hp-current")).toHaveText("3");
  await page.locator('[data-manual-load="manual-1"]').click();
  await expect(page.locator("#hp-current")).toHaveText("5");

  const firstAfterLoad = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), manualSlotKey(uid, "manual-1"));
  const secondAfterLoad = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), manualSlotKey(uid, "manual-2"));
  expect(firstAfterLoad.gameProgress.blockHp).toBe(5);
  expect(secondAfterLoad.gameProgress.blockHp).toBe(secondHp);

  await page.locator('[data-manual-load="manual-2"]').click();
  await expect(page.locator("#hp-current")).toHaveText(String(secondHp));
  await expect(page.locator('[data-manual-load="manual-1"]')).toBeEnabled();
  await expect(page.locator('[data-manual-load="manual-2"]')).toBeEnabled();
});

test("guest manual saves remain available on this device after refresh", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_INITIAL_USER__ = null;
    Math.random = () => 0.3;
  });
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/");
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");

  await page.locator('[data-manual-save="manual-1"]').click();
  await expect.poll(() => page.evaluate(() => Boolean(
    localStorage.getItem("terra-beyond-manual-save:guest:manual-1")
  ))).toBe(true);
  await expect(page.locator('[data-manual-slot-status="manual-1"]')).toContainText("This device");

  await page.locator("#mine-button").click();
  await expect(page.locator("#hp-current")).toHaveText("4");
  await page.reload();
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await expect(page.locator('[data-manual-load="manual-1"]')).toBeEnabled();
  await expect(page.locator('[data-manual-slot-status="manual-1"]')).toContainText("This device");

  await page.locator('[data-manual-load="manual-1"]').click();
  await expect(page.locator("#hp-current")).toHaveText("5");
});

test("Auto Save remains usable on older Firestore rules while manual slots stay safely local", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_DENY_SAVE_SLOTS__ = true;
    Math.random = () => 0.3;
  });
  page.on("dialog", dialog => dialog.accept());
  await page.goto("/");
  await openGoogleAccount(page);

  const uid = "terra-beyond-e2e-user";
  await expect.poll(() => page.evaluate(accountId => Boolean(
    localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId)
  ), uid)).toBe(true);

  await page.locator("#mine-button").click();
  const hp = Number(await page.locator("#hp-current").textContent());
  await expect.poll(() => page.evaluate(accountId => {
    const raw = localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId);
    return raw ? JSON.parse(raw).gameProgress.blockHp : null;
  }, uid)).toBe(hp);

  await page.locator('[data-manual-save="manual-1"]').click();
  await expect.poll(() => page.evaluate(() => Boolean(
    localStorage.getItem("terra-beyond-manual-save:terra-beyond-e2e-user:manual-1")
  ))).toBe(true);
  await expect(page.locator('[data-manual-slot-status="manual-1"]')).toContainText("Cloud unavailable");
  await expect(page.locator('[data-manual-load="manual-1"]')).toBeEnabled();
});


test("signed-in account shows the next Auto Save countdown beside the account name", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_CLOUD_SAVE_INTERVAL_SCALE__ = 1;
  });
  await page.goto("/");
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect.poll(() => page.locator("#cloud-auto-save-countdown").textContent()).toMatch(/Auto Save in 0[01]:\d{2}/);
  await expect(page.locator("#cloud-auto-save-countdown")).toBeVisible();
  await expect(page.locator("[data-cloud-auto-save-countdown]")).toHaveCount(1);

  const chooserPlacement = await page.evaluate(() => {
    const chooser = document.querySelector("#cloud-conflict");
    const slots = document.querySelector("#save-slot-manager");
    return Boolean(
      chooser &&
      slots &&
      chooser.parentElement === slots.parentElement &&
      (chooser.compareDocumentPosition(slots) & Node.DOCUMENT_POSITION_FOLLOWING)
    );
  });
  expect(chooserPlacement).toBe(true);
});
