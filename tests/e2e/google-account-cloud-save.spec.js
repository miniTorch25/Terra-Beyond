import { test, expect } from "./fixtures.js";

async function openGoogleAccount(page) {
  await page.locator("#more-open").click();
  await page.locator("#more-option-account").click();
}

async function emitAuthUser(page, user) {
  await page.evaluate(nextUser => {
    const auth = window.__TB_E2E_FIREBASE_AUTH__;
    auth.currentUser = nextUser;
    for (const callback of auth.listeners) callback(nextUser);
  }, user);
}

test("Google Account page signs out and signs in with the selected account", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);

  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await page.locator("#cloud-sign-out").click();
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await expect(page.locator("#cloud-sign-in")).toBeVisible();

  await page.evaluate(() => {
    window.__TB_E2E_NEXT_AUTH_USER__ = {
      uid: "terra-beyond-second-e2e-user",
      displayName: "Second Player",
      email: "second@example.com",
    };
  });
  await page.locator("#cloud-sign-in").click();

  await expect(page.locator("#cloud-account-user")).toHaveText("Second Player");
  await expect(page.locator("#cloud-account-status")).toContainText("saved");
});

test("out-of-order Cloud Save reads never replace the active account's conflict", async ({ page }) => {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => Boolean(
    localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user")
  ))).toBe(true);

  const accounts = {
    uidA: "terra-beyond-race-account-a",
    uidB: "terra-beyond-race-account-b",
  };
  const hpValues = await page.evaluate(({ uidA, uidB }) => {
    const base = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user"));
    const fullHp = base.gameProgress.blockHp;
    const saveFor = blockHp => ({
      ...base,
      gameProgress: { ...base.gameProgress, blockHp },
      updatedAt: null,
    });
    localStorage.setItem("__tb_e2e_firestore_user_save:" + uidA, JSON.stringify(saveFor(Math.max(1, fullHp - 1))));
    localStorage.setItem("__tb_e2e_firestore_user_save:" + uidB, JSON.stringify(saveFor(fullHp)));
    window.__TB_E2E_FIRESTORE_GET_DOC_DELAY__ = { [uidA]: 180, [uidB]: 15 };
    return { oldAccountHp: Math.max(1, fullHp - 1), activeAccountHp: fullHp };
  }, accounts);

  await emitAuthUser(page, {
    uid: accounts.uidA,
    displayName: "Previous Player",
    email: "previous@example.com",
  });
  await emitAuthUser(page, {
    uid: accounts.uidB,
    displayName: "Current Player",
    email: "current@example.com",
  });

  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Current Player");
  await expect(page.locator("#cloud-conflict")).toBeVisible();
  // Let the slower response for account A arrive after account B's response.
  await page.waitForTimeout(220);

  await page.locator("#cloud-use-remote").click();
  await expect(page.locator("#hp-current")).toHaveText(String(hpValues.activeAccountHp));
  expect(hpValues.activeAccountHp).not.toBe(hpValues.oldAccountHp);
  await expect(page.locator("#cloud-conflict")).toBeHidden();
});

test("signing out clears a pending Cloud Save conflict from the previous account", async ({ page }) => {
  await page.goto("/");
  await expect.poll(() => page.evaluate(() => Boolean(
    localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user")
  ))).toBe(true);

  await page.evaluate(() => {
    const base = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:terra-beyond-e2e-user"));
    localStorage.setItem("__tb_e2e_firestore_user_save:terra-beyond-logout-account", JSON.stringify({
      ...base,
      updatedAt: null,
    }));
  });
  await emitAuthUser(page, {
    uid: "terra-beyond-logout-account",
    displayName: "Cloud Player",
    email: "cloud@example.com",
  });

  await openGoogleAccount(page);
  await expect(page.locator("#cloud-conflict")).toBeVisible();
  await emitAuthUser(page, null);

  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await expect(page.locator("#cloud-conflict")).toBeHidden();
});
