import { test, expect } from "./fixtures.js";

async function openGoogleAccount(page) {
  await page.locator("#more-open").click();
  await page.locator("#more-option-account").click();
}

async function emitAuthUser(page, user) {
  await page.evaluate(nextUser => {
    const auth = window.__TB_E2E_FIREBASE_AUTH__;
    auth.currentUser = nextUser;
    localStorage.setItem("__tb_e2e_firebase_auth_user", JSON.stringify(nextUser));
    for (const callback of auth.listeners) callback(nextUser);
  }, user);
}

async function signOutAndAccept(page) {
  await page.locator("#cloud-sign-out").click();
  const confirmation = page.locator("#cloud-sign-out-overlay");
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toContainText("Current game session will be cleared");
  await expect(confirmation).toContainText("Cloud Save will remain");
  await expect(confirmation).toContainText("panel layout preferences will remain on this device");

  const reload = page.waitForEvent("load");
  await confirmation.locator("#cloud-sign-out-confirm").click();
  await reload;
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await expect(page.locator("#cloud-sign-in")).toBeVisible();
}

async function signInAs(page, user) {
  await page.evaluate(nextUser => {
    window.__TB_E2E_NEXT_AUTH_USER__ = nextUser;
  }, user);
  await page.locator("#cloud-sign-in").click();
  await expect(page.locator("#cloud-account-user")).toHaveText(user.displayName);
}

async function readAccountSave(page, uid) {
  return page.evaluate(accountId => {
    const raw = localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId);
    return raw ? JSON.parse(raw) : null;
  }, uid);
}

test("each Google Account keeps its own progress and sign out clears the current session after confirmation", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);

  const firstUid = "terra-beyond-e2e-user";
  const secondUid = "terra-beyond-second-e2e-user";
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect.poll(async () => Boolean(await readAccountSave(page, firstUid))).toBe(true);

  const balances = await page.evaluate(accountId => {
    const key = "__tb_e2e_firestore_user_save:" + accountId;
    const accountSave = JSON.parse(localStorage.getItem(key));
    const startingBalance = accountSave.gameProgress.catalystBalance;
    const legacyBalance = startingBalance + 987654321;
    accountSave.gameProgress.catalystBalance = legacyBalance;
    localStorage.setItem(key, JSON.stringify(accountSave));
    return { startingBalance, accountBalance: 9_999 };
  }, firstUid);

  await emitAuthUser(page, {
    uid: firstUid,
    displayName: "Test Player",
    email: "test@example.com",
  });
  await expect(page.locator("#cloud-account-status")).toContainText("up to date");
  await expect(page.locator("#ic-balance")).toHaveAttribute(
    "title",
    balances.accountBalance.toLocaleString("en-US") + " Infinity Catalyst",
  );

  await signOutAndAccept(page);
  await expect(page.locator("#ic-balance")).toHaveAttribute(
    "title",
    balances.startingBalance.toLocaleString("en-US") + " Infinity Catalyst",
  );
  expect((await readAccountSave(page, firstUid)).gameProgress.catalystBalance).toBe(balances.accountBalance);

  await signInAs(page, {
    uid: secondUid,
    displayName: "Second Player",
    email: "second@example.com",
  });
  await expect(page.locator("#cloud-account-status")).toContainText("saved");
  await expect.poll(async () => (await readAccountSave(page, secondUid))?.gameProgress?.catalystBalance)
    .toBe(balances.startingBalance);

  await signOutAndAccept(page);
  await signInAs(page, {
    uid: firstUid,
    displayName: "Test Player",
    email: "test@example.com",
  });
  await expect(page.locator("#cloud-account-status")).toContainText("loaded");
  await expect(page.locator("#ic-balance")).toHaveAttribute(
    "title",
    balances.accountBalance.toLocaleString("en-US") + " Infinity Catalyst",
  );
});

test("out-of-order Cloud Save reads never replace the active account's progress", async ({ page }) => {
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
    return { previousAccountHp: Math.max(1, fullHp - 1), activeAccountHp: fullHp };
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
  await expect(page.locator("#cloud-account-status")).toContainText("loaded");
  await expect(page.locator("#hp-current")).toHaveText(String(hpValues.activeAccountHp));
  // Let the slower response for account A arrive after account B's response.
  await page.waitForTimeout(220);
  await expect(page.locator("#hp-current")).toHaveText(String(hpValues.activeAccountHp));
  expect(hpValues.activeAccountHp).not.toBe(hpValues.previousAccountHp);
});

test("switching to an account without a save never copies the previous account's progress", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const firstUid = "terra-beyond-e2e-user";
  const secondUid = "terra-beyond-empty-account";
  await expect.poll(async () => Boolean(await readAccountSave(page, firstUid))).toBe(true);

  const balances = await page.evaluate(accountId => {
    const key = "__tb_e2e_firestore_user_save:" + accountId;
    const accountSave = JSON.parse(localStorage.getItem(key));
    const startingBalance = accountSave.gameProgress.catalystBalance;
    const legacyBalance = startingBalance + 987654321;
    accountSave.gameProgress.catalystBalance = legacyBalance;
    localStorage.setItem(key, JSON.stringify(accountSave));
    return { startingBalance, accountBalance: 9_999 };
  }, firstUid);

  await emitAuthUser(page, {
    uid: firstUid,
    displayName: "Test Player",
    email: "test@example.com",
  });
  await expect(page.locator("#cloud-account-status")).toContainText("up to date");
  await expect(page.locator("#ic-balance")).toHaveAttribute(
    "title",
    balances.accountBalance.toLocaleString("en-US") + " Infinity Catalyst",
  );

  const reload = page.waitForEvent("load");
  await emitAuthUser(page, {
    uid: secondUid,
    displayName: "Empty Account",
    email: "empty@example.com",
  });
  await reload;
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Empty Account");
  await expect(page.locator("#cloud-account-status")).toContainText("created");
  await expect.poll(async () => (await readAccountSave(page, secondUid))?.gameProgress?.catalystBalance)
    .toBe(balances.startingBalance);
  expect((await readAccountSave(page, firstUid)).gameProgress.catalystBalance).toBe(balances.accountBalance);
});

test("cancelling the sign-out confirmation keeps the current account and progress", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");

  const confirmation = page.locator("#cloud-sign-out-overlay");
  await page.locator("#cloud-sign-out").click();
  await expect(confirmation).toBeVisible();
  await confirmation.locator("#cloud-sign-out-cancel").click();

  await expect(confirmation).toBeHidden();
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect(page.locator("#cloud-sign-out")).toBeVisible();
  await expect(page.locator("#cloud-sign-in")).toBeHidden();
});

test("Google Account page manually saves current progress into an independent slot", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");

  const uid = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, uid))).toBe(true);
  await page.locator("#mine-button").click();
  const currentHp = Number(await page.locator("#hp-current").textContent());
  await expect.poll(async () => (await readAccountSave(page, uid))?.gameProgress?.blockHp)
    .toBe(currentHp);

  await page.locator('[data-manual-save="manual-1"]').click();
  await expect.poll(() => page.evaluate(accountId => Boolean(
    localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId + ":manual-1")
  ), uid)).toBe(true);
  const manualSave = await page.evaluate(accountId => JSON.parse(
    localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId + ":manual-1")
  ), uid);
  expect(manualSave.gameProgress.blockHp).toBe(currentHp);
  await expect(page.locator('[data-manual-slot-status="manual-1"]'))
    .toContainText("Google Cloud");
  await expect(page.locator('[data-manual-load="manual-1"]')).toBeEnabled();
});


test("automatic Cloud Save respects its interval and manual Save bypasses it without overwriting Auto Save", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  await page.addInitScript(() => {
    window.__TB_E2E_CLOUD_SAVE_INTERVAL_SCALE__ = 0.01;
    Math.random = () => 0.3;
  });

  await page.goto("/");
  await openGoogleAccount(page);
  const uid = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, uid))).toBe(true);

  await page.locator("#more-back").click();
  await page.locator("#more-option-settings").click();
  await page.locator("#setting-cloud-save-interval").selectOption("3");
  await page.locator("#more-back").click();
  await page.locator("#more-option-account").click();

  const initialSave = await readAccountSave(page, uid);
  const initialHp = initialSave.gameProgress.blockHp;
  await page.locator("#mine-button").click();
  const firstHp = Number(await page.locator("#hp-current").textContent());
  expect(firstHp).not.toBe(initialHp);

  await page.clock.fastForward(1_799);
  await expect.poll(async () => (await readAccountSave(page, uid)).gameProgress.blockHp)
    .toBe(initialHp);

  await page.clock.fastForward(1);
  await expect.poll(async () => (await readAccountSave(page, uid)).gameProgress.blockHp)
    .toBe(firstHp);

  await page.locator("#mine-button").click();
  const secondHp = Number(await page.locator("#hp-current").textContent());
  await expect.poll(async () => (await readAccountSave(page, uid)).gameProgress.blockHp)
    .toBe(firstHp);

  await page.locator('[data-manual-save="manual-1"]').click();
  const slotKey = "__tb_e2e_firestore_user_save:" + uid + ":manual-1";
  await expect.poll(() => page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).gameProgress.blockHp : null;
  }, slotKey)).toBe(secondHp);
  await expect.poll(async () => (await readAccountSave(page, uid)).gameProgress.blockHp)
    .toBe(firstHp);
  await expect(page.locator('[data-manual-slot-status="manual-1"]')).toContainText("Google Cloud");
});


test("a stale device cannot overwrite a newer Cloud Save revision", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const uid = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, uid))).toBe(true);
  await page.locator("#mine-button").click();
  const localHp = Number(await page.locator("#hp-current").textContent());
  const remoteHp = Math.max(1, localHp - 2);
  await page.evaluate(({ accountId, blockHp }) => {
    const key = "__tb_e2e_firestore_user_save:" + accountId;
    const remote = JSON.parse(localStorage.getItem(key));
    remote.revision = (remote.revision || 0) + 1;
    remote.gameProgress.blockHp = blockHp;
    localStorage.setItem(key, JSON.stringify(remote));
  }, { accountId: uid, blockHp: remoteHp });

  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(page.locator("#cloud-conflict")).toBeVisible();
  await expect(page.locator("#cloud-account-status")).toContainText(/changed on another device|already exists/i);
  await expect(page.locator("#hp-current")).toHaveText(String(localHp));
  expect((await readAccountSave(page, uid)).gameProgress.blockHp).toBe(remoteHp);

  await page.locator("#cloud-use-remote").click();
  await expect(page.locator("#cloud-conflict")).toBeHidden();
  await expect(page.locator("#hp-current")).toHaveText(String(remoteHp));
  expect((await readAccountSave(page, uid)).gameProgress.blockHp).toBe(remoteHp);
});

test("guest progress is backed up locally and restored after a reload", async ({ page }) => {
  await page.addInitScript(() => {
    window.__TB_E2E_INITIAL_USER__ = null;
    if (sessionStorage.getItem("terra-beyond-guest-backup-seeded") === "true") return;
    sessionStorage.setItem("terra-beyond-guest-backup-seeded", "true");
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      unlockedBiomeIds: ["plains"],
      blockId: "grass",
      blockHp: 5,
      inventoryCounts: {},
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 100,
      prestigeLevel: 0,
      skillTreePoints: 0,
      destroyedBlockCounts: {},
      discoveredBlockIds: [],
      unlockedStations: [],
      craftedRecipes: [],
      equipment: {},
    }));
  });
  await page.goto("/");
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await page.locator("#mine-button").click();
  const expectedHp = await page.locator("#hp-current").textContent();
  await expect.poll(() => page.evaluate(() => Boolean(localStorage.getItem("terra-beyond-cloud-backup:guest")))).toBe(true);
  await expect.poll(() => page.evaluate(() => {
    const backup = JSON.parse(localStorage.getItem("terra-beyond-cloud-backup:guest"));
    return String(backup?.gameProgress?.blockHp ?? "");
  })).toBe(expectedHp);
  const guestBackup = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-cloud-backup:guest")));
  await page.addInitScript(backup => {
    localStorage.setItem("terra-beyond-cloud-backup:guest", JSON.stringify(backup));
  }, guestBackup);
  await page.evaluate(() => {
    window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ = true;
    localStorage.removeItem("terra-beyond-game-save");
  });
  await page.reload();
  await expect(page.locator("#cloud-account-user")).toHaveText("Not signed in");
  await expect(page.locator("#hp-current")).toHaveText(expectedHp);
});

test("a failed autosave is retried automatically without another player action", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const uid = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, uid))).toBe(true);
  await page.evaluate(() => { window.__TB_E2E_FIRESTORE_SET_DOC_ERROR__ = true; });
  await page.locator("#mine-button").click();
  const expectedHp = Number(await page.locator("#hp-current").textContent());
  await expect(page.locator("#cloud-account-status")).toContainText("Mock Cloud Save write failed.");
  await page.evaluate(() => { window.__TB_E2E_FIRESTORE_SET_DOC_ERROR__ = false; });
  await expect.poll(async () => (await readAccountSave(page, uid))?.gameProgress?.blockHp, { timeout: 10_000 })
    .toBe(expectedHp);
});

test("a newer device recovery copy is offered before the Cloud Save is replaced", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const uid = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, uid))).toBe(true);
  const expected = await page.evaluate(accountId => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId));
    return { cloudHp: cloud.gameProgress.blockHp, localHp: Math.max(1, cloud.gameProgress.blockHp - 1) };
  }, uid);
  await page.addInitScript(({ accountId, localHp }) => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId));
    const localSave = { ...cloud.gameProgress, blockHp: localHp, savedAt: Date.now() + 60_000 };
    localStorage.setItem("terra-beyond-cloud-backup:" + accountId, JSON.stringify({
      schemaVersion: 1,
      savedAt: localSave.savedAt,
      gameProgress: localSave,
    }));
  }, { accountId: uid, localHp: expected.localHp });

  await page.reload();
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-conflict")).toBeVisible();
  await expect(page.locator("#cloud-import-legacy")).toBeVisible();
  await expect(page.locator("#cloud-keep-local")).toBeHidden();
  expect((await readAccountSave(page, uid)).gameProgress.blockHp).toBe(expected.cloudHp);

  await page.locator("#cloud-import-legacy").click();
  await expect(page.locator("#cloud-conflict")).toBeHidden();
  await expect.poll(async () => (await readAccountSave(page, uid))?.gameProgress?.blockHp).toBe(expected.localHp);
});

test("the last account backup restores the game when Firestore cannot be reached", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const uid = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, uid))).toBe(true);
  const localHp = await page.evaluate(accountId => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId));
    return Math.max(1, cloud.gameProgress.blockHp - 1);
  }, uid);
  await page.addInitScript(({ accountId, blockHp }) => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + accountId));
    const localSave = { ...cloud.gameProgress, blockHp, savedAt: Date.now() + 60_000 };
    localStorage.setItem("terra-beyond-cloud-backup:" + accountId, JSON.stringify({
      schemaVersion: 1,
      savedAt: localSave.savedAt,
      gameProgress: localSave,
    }));
    window.__TB_E2E_FIRESTORE_GET_DOC_ERROR__ = true;
  }, { accountId: uid, blockHp: localHp });

  await page.reload();
  await expect(page.locator("#cloud-account-user")).toHaveText("Test Player");
  await expect(page.locator("#hp-current")).toHaveText(String(localHp));
  await expect(page.locator("#cloud-account-status")).toContainText("Mock Cloud Save read failed.");
});


async function seedDeviceProgressAndSelection(page, mode, { olderDeviceSave = false } = {}) {
  const accountId = "terra-beyond-e2e-user";
  const cloudHp = await page.evaluate(id => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + id));
    if (!cloud?.gameProgress) throw new Error("Expected an existing Cloud Save before creating the conflict.");
    return cloud.gameProgress.blockHp;
  }, accountId);
  const deviceHp = Math.max(1, cloudHp - 1);
  await page.addInitScript(({ id, selectionMode, savedHp, older }) => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save:" + id));
    if (!cloud?.gameProgress) throw new Error("Expected an existing Cloud Save before creating the conflict.");
    const savedAt = older
      ? Math.min(Date.now() - 60_000, (cloud.gameProgress.savedAt || Date.now()) - 60_000)
      : Date.now() + 60_000;
    const deviceSave = { ...cloud.gameProgress, blockHp: savedHp, savedAt };
    localStorage.setItem("terra-beyond-cloud-backup:" + id, JSON.stringify({
      schemaVersion: 1,
      savedAt: deviceSave.savedAt,
      gameProgress: deviceSave,
    }));
    if (older) localStorage.removeItem("terra-beyond-auto-save:" + id);
    const settings = JSON.parse(localStorage.getItem("terra-beyond-settings") || "{}");
    localStorage.setItem("terra-beyond-settings", JSON.stringify({
      ...settings,
      cloudSaveConflictMode: selectionMode,
    }));
    window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ = true;
    localStorage.removeItem("terra-beyond-game-save");
  }, { id: accountId, selectionMode: mode, savedHp: deviceHp, older: olderDeviceSave });
  return { cloudHp, deviceHp };
}

test("Account automatic game progress selection defaults to Disable and persists", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);

  const selection = page.locator("#setting-cloud-save-conflict-mode");
  await expect(selection).toHaveValue("disable");
  expect(await selection.locator("option").evaluateAll(options => options.map(option => option.value)))
    .toEqual(["disable", "cloud-save", "previous-device-save"]);

  await selection.selectOption("previous-device-save");
  await expect.poll(() => page.evaluate(() => JSON.parse(
    localStorage.getItem("terra-beyond-settings")
  ).cloudSaveConflictMode)).toBe("previous-device-save");

  await page.reload();
  await openGoogleAccount(page);
  await expect(page.locator("#setting-cloud-save-conflict-mode")).toHaveValue("previous-device-save");
});

test("Cloud Save selection automatically loads Cloud Save when device progress also exists", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const accountId = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, accountId))).toBe(true);
  const expected = await seedDeviceProgressAndSelection(page, "cloud-save");

  await page.reload();
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-conflict")).toBeHidden();
  await expect(page.locator("#hp-current")).toHaveText(String(expected.cloudHp));
  await expect.poll(async () => (await readAccountSave(page, accountId))?.gameProgress?.blockHp)
    .toBe(expected.cloudHp);
});

test("Previous Device Save selection restores an older device save to Cloud Save", async ({ page }) => {
  await page.goto("/");
  await openGoogleAccount(page);
  const accountId = "terra-beyond-e2e-user";
  await expect.poll(async () => Boolean(await readAccountSave(page, accountId))).toBe(true);
  const expected = await seedDeviceProgressAndSelection(page, "previous-device-save", { olderDeviceSave: true });

  await page.reload();
  await openGoogleAccount(page);
  await expect(page.locator("#cloud-conflict")).toBeHidden();
  await expect(page.locator("#hp-current")).toHaveText(String(expected.deviceHp));
  await expect.poll(async () => (await readAccountSave(page, accountId))?.gameProgress?.blockHp)
    .toBe(expected.deviceHp);
});
