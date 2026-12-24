const SDK_VERSION = "13.4.0";
let sdkPromise = null;
import { firebaseConfig } from "./firebase-config.js";
let sdk = null;
let app = null;
let auth = null;
let db = null;
let initialAuthPromise = null;
let currentUser = null;
let sessionOwnerUid = null;
let authChangeVersion = 0;
let syncReady = false;
let saveTimer = null;
let pendingCloudSave = null;
let lastSuccessfulSaveAt = null;
let saveIntervalMinutes = 1;
let autoSaveInProgress = false;
let saveRetryDelayMs = 0;
let cloudRevision = 0;
let guestSessionHasProgress = false;
let guestBaselineSave = null;
let writeQueue = Promise.resolve();
const LOCAL_BACKUP_PREFIX = "terra-beyond-cloud-backup:";
const LOCAL_BACKUP_LAST_OWNER_KEY = LOCAL_BACKUP_PREFIX + "last-owner";
let cloudResetInProgress = false;
let cloudResetUserId = null;
let statusHandler = () => {};
let conflictHandler = () => {};
let restoreHandler = () => {};
let legacyMigratedHandler = () => {};
let getCurrentSaveHandler = () => null;

async function ensureFirebase() {
  if (!sdkPromise) {
    const base = "https://www.gstatic.com/firebasejs/" + SDK_VERSION + "/";
    sdkPromise = Promise.all([
      import(base + "firebase-app.js"),
      import(base + "firebase-auth.js"),
      import(base + "firebase-firestore.js"),
    ]).then(([appSdk, authSdk, firestoreSdk]) => {
      sdk = { ...appSdk, ...authSdk, ...firestoreSdk };
      app = sdk.initializeApp(firebaseConfig);
      auth = sdk.getAuth(app);
      db = sdk.getFirestore(app);
      return sdk;
    }).catch(error => {
      sdkPromise = null;
      throw error;
    });
  }
  return sdkPromise;
}

function status(message, state = "info") { statusHandler(message, state); }
function saveRef(uid) { return sdk.doc(db, "users", uid); }
function validateSave(save) {
  if (!save || typeof save !== "object" || Array.isArray(save) || save.version !== 1) {
    throw new Error("The game save is invalid or uses an unsupported version.");
  }
  const bytes = new TextEncoder().encode(JSON.stringify(save)).length;
  if (bytes > 900 * 1024) throw new Error("This save is too large to upload safely to Cloud Save.");
}
function sameSaveExceptTimestamp(left, right) {
  if (!left || !right) return false;
  const normalize = save => {
    const copy = { ...save };
    delete copy.savedAt;
    return JSON.stringify(copy);
  };
  try { return normalize(left) === normalize(right); } catch { return false; }
}
function sameDurableGuestProgress(left, right) {
  if (!left || !right) return false;
  const keys = [
    "currentBiomeId", "currentSubbiomeId", "unlockedBiomeIds", "unlockedSubbiomeIds",
    "blockId", "blockHp", "waterPuddle", "waterPuddleType", "waterSourcePercent",
    "inventoryCounts", "detachedItems", "nextWorldItemId", "catalystBalance",
    "prestigeLevel", "multiPrestigePenaltyBiomeId", "multiPrestigeDiscoveryMultiplier",
    "skillTreePoints", "skillTree", "skillPointSources", "destroyedBlockCounts",
    "discoveredBlockIds", "unlockedStations", "craftedRecipes", "furnaceState",
    "equipment", "itemHotbar",
  ];
  const abilities = save => Object.fromEntries(
    Object.entries(save.artifactAbilityState || {}).map(([id, value]) => [id, {
      usesRemaining: value?.usesRemaining ?? null,
      coolingDown: Number.isFinite(value?.cooldownEndsAt),
    }]),
  );
  try {
    const select = save => Object.fromEntries(keys.map(key => [key, save[key] ?? null]));
    return JSON.stringify({ ...select(left), artifactAbilityState: abilities(left) })
      === JSON.stringify({ ...select(right), artifactAbilityState: abilities(right) });
  } catch {
    return false;
  }
}
function waitForInitialUser() {
  if (!initialAuthPromise) {
    initialAuthPromise = new Promise((resolve, reject) => {
      let unsubscribe = () => {};
      unsubscribe = sdk.onAuthStateChanged(auth, user => {
        unsubscribe();
        resolve(user);
      }, reject);
    });
  }
  return initialAuthPromise;
}
async function writeSave(user, save) {
  validateSave(save);
  const expectedRevision = cloudRevision;
  return sdk.runTransaction(db, async transaction => {
    const reference = saveRef(user.uid);
    const snapshot = await transaction.get(reference);
    const remoteData = snapshot.exists() ? snapshot.data() : null;
    const remoteRevision = Number.isSafeInteger(remoteData?.revision) && remoteData.revision >= 0
      ? remoteData.revision : 0;
    if (remoteRevision !== expectedRevision) {
      const error = new Error("This Cloud Save was changed on another device. Choose whether to keep your current session or load the newer Cloud Save.");
      error.code = "cloud-save-revision-conflict";
      error.remoteRevision = remoteRevision;
      error.remoteData = remoteData;
      throw error;
    }
    const nextRevision = remoteRevision + 1;
    transaction.set(reference, {
      schemaVersion: 1,
      revision: nextRevision,
      gameProgress: save,
      updatedAt: sdk.serverTimestamp(),
    });
    return nextRevision;
  });
}
function backupKey(uid = currentUser?.uid || null) {
  return LOCAL_BACKUP_PREFIX + (uid || "guest");
}
function readLocalBackup(uid = currentUser?.uid || null) {
  try {
    const raw = localStorage.getItem(backupKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const save = parsed?.schemaVersion === 1 ? parsed.gameProgress : null;
    if (!save || save.version !== 1) return null;
    validateSave(save);
    return save;
  } catch {
    return null;
  }
}
function readLastLocalBackup() {
  try {
    const owner = localStorage.getItem(LOCAL_BACKUP_LAST_OWNER_KEY);
    return readLocalBackup(owner && owner !== "guest" ? owner : null);
  } catch {
    return null;
  }
}
export function getLocalCloudBackup(fallbackSave = null) {
  const backup = currentUser ? readLocalBackup(currentUser.uid) : readLastLocalBackup();
  return !fallbackSave || (backup?.savedAt || 0) > (fallbackSave?.savedAt || 0)
    ? backup : fallbackSave;
}
export function clearGuestCloudBackup() {
  guestSessionHasProgress = false;
  guestBaselineSave = null;
  try {
    localStorage.removeItem(backupKey(null));
    localStorage.setItem(LOCAL_BACKUP_LAST_OWNER_KEY, currentUser?.uid || "guest");
  } catch {}
}
export function backupCloudSaveLocally(save) {
  if (!save || save.version !== 1) return false;
  try {
    validateSave(save);
    const owner = currentUser?.uid || "guest";
    localStorage.setItem(backupKey(currentUser?.uid || null), JSON.stringify({
      schemaVersion: 1,
      savedAt: Number.isFinite(save.savedAt) ? save.savedAt : Date.now(),
      gameProgress: save,
    }));
    localStorage.setItem(LOCAL_BACKUP_LAST_OWNER_KEY, owner);
    return true;
  } catch {
    return false;
  }
}
function clearQueuedSaveTimer() {
  if (saveTimer !== null) window.clearTimeout(saveTimer);
  saveTimer = null;
}
function stopQueuedSave() {
  clearQueuedSaveTimer();
  pendingCloudSave = null;
}
function getAutoSaveIntervalMs() {
  const intervalMs = saveIntervalMinutes * 60_000;
  if (typeof window !== "undefined" && window.__TB_E2E_CLOUD__ === true) {
    const scale = window.__TB_E2E_CLOUD_SAVE_INTERVAL_SCALE__;
    return Number.isFinite(scale) ? intervalMs * Math.max(0, scale) : 0;
  }
  return intervalMs;
}
function scheduleQueuedSave() {
  if (cloudResetInProgress || !pendingCloudSave || !currentUser || !syncReady || saveTimer !== null || autoSaveInProgress) return;
  const referenceTime = Number.isFinite(lastSuccessfulSaveAt) ? lastSuccessfulSaveAt : Date.now();
  const dueAt = Math.max(referenceTime + getAutoSaveIntervalMs(), Date.now() + saveRetryDelayMs);
  saveTimer = window.setTimeout(runQueuedCloudSave, Math.max(0, dueAt - Date.now()));
}
function queueFailedSaveForRetry(save, increaseDelay = false) {
  if (!pendingCloudSave) pendingCloudSave = save;
  lastSuccessfulSaveAt = Date.now() - getAutoSaveIntervalMs();
  saveRetryDelayMs = Math.min(Math.max(increaseDelay ? saveRetryDelayMs * 2 : saveRetryDelayMs, 5000), 60_000);
}
async function runQueuedCloudSave() {
  saveTimer = null;
  const save = pendingCloudSave;
  const user = currentUser;
  if (cloudResetInProgress || !save || !user || !syncReady) return;
  pendingCloudSave = null;
  autoSaveInProgress = true;
  try {
    await writeCloudSave(save, user);
    saveRetryDelayMs = 0;
  } catch (error) {
    // Keep the failed snapshot unless a newer save has already been queued.
    queueFailedSaveForRetry(save, true);
    status(error instanceof Error ? error.message : "Cloud Save failed. Your progress is only in this session until it can sync; retrying automatically.", "error");
  } finally {
    autoSaveInProgress = false;
    scheduleQueuedSave();
  }
}
function isCurrentAuthChange(user, version) {
  return version === authChangeVersion
    && (currentUser?.uid || null) === (user?.uid || null);
}

export async function prepareCloudSession(legacySave = null) {
  try {
    await ensureFirebase();
    const user = await waitForInitialUser();
    currentUser = user;
    const accountBackup = readLocalBackup(user?.uid || null);
    const guestBackup = user ? readLocalBackup(null) : null;
    const backupSave = (guestBackup?.savedAt || 0) > (accountBackup?.savedAt || 0)
      ? guestBackup : accountBackup;
    const localCandidate = !legacySave || (backupSave?.savedAt || 0) > (legacySave?.savedAt || 0)
      ? backupSave : legacySave;
    if (!user) {
      return {
        user: null,
        gameSave: localCandidate,
        legacySave: localCandidate,
        source: localCandidate ? "legacy" : "new",
        legacyMigrated: false,
        updatedAt: null,
        error: null,
      };
    }
    const snapshot = await sdk.getDoc(saveRef(user.uid));
    if (!snapshot.exists()) {
      return {
        user,
        gameSave: localCandidate,
        legacySave: null,
        source: localCandidate ? "legacy" : "new",
        legacyMigrated: false,
        updatedAt: null,
        error: null,
      };
    }
    const data = snapshot.data();
    cloudRevision = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
    if (data.schemaVersion !== 1 || !data.gameProgress) {
      throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
    }
    validateSave(data.gameProgress);
    const updatedAt = data.updatedAt?.toDate?.() || null;
    const cloudSavedAt = updatedAt?.getTime?.() || data.gameProgress.savedAt || 0;
    const durableProgressMatches = sameDurableGuestProgress(localCandidate, data.gameProgress);
    const hasNewerLocalProgress = Boolean(
      localCandidate
      && (localCandidate.savedAt || 0) > cloudSavedAt
      && !durableProgressMatches
    );
    if (typeof window !== "undefined" && window.__TB_E2E_CLOUD__ === true) {
      console.info("CLOUD_SAVE_LOCAL_COMPARE", JSON.stringify({
        localSavedAt: localCandidate?.savedAt || 0,
        cloudSavedAt,
        durableProgressMatches,
        hasNewerLocalProgress,
      }));
    }
    cloudRevision = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
    return {
      user,
      gameSave: data.gameProgress,
      cloudSave: data.gameProgress,
      legacySave: hasNewerLocalProgress ? localCandidate : null,
      source: "cloud",
      revision: cloudRevision,
      legacyMigrated: false,
      updatedAt,
      error: null,
    };
  } catch (error) {
    const fallbackBackup = currentUser ? readLocalBackup(currentUser.uid) : readLastLocalBackup();
    const fallbackSave = !legacySave || (fallbackBackup?.savedAt || 0) > (legacySave?.savedAt || 0)
      ? fallbackBackup : legacySave;
    return {
      user: currentUser || auth?.currentUser || null,
      gameSave: fallbackSave,
      legacySave: fallbackSave,
      source: fallbackSave ? "legacy" : "new",
      legacyMigrated: false,
      updatedAt: null,
      error: error instanceof Error ? error.message : "Firebase could not be reached.",
    };
  }
}

async function writeCloudSave(save, targetUser) {
  if (cloudResetInProgress) throw new Error("Cloud Save is paused while game progress is being reset.");
  if (!targetUser) throw new Error("Sign in with Google before saving to the cloud.");
  await ensureFirebase();
  if ((currentUser?.uid || null) !== targetUser.uid) {
    throw new Error("The Google Account changed before this save could start. Check the active account and try again.");
  }
  const write = writeQueue.catch(() => {}).then(() => {
    if (cloudResetInProgress) throw new Error("Cloud Save is paused while game progress is being reset.");
    if ((currentUser?.uid || null) !== targetUser.uid) {
      throw new Error("The Google Account changed before this save could finish. Your progress was not sent to another account.");
    }
    return writeSave(targetUser, save);
  });
  writeQueue = write.catch(() => {});
  try {
    const nextRevision = await write;
    if ((currentUser?.uid || null) === targetUser.uid) cloudRevision = nextRevision;
  } catch (error) {
    if (error?.code === "cloud-save-revision-conflict" && (currentUser?.uid || null) === targetUser.uid) {
      cloudRevision = error.remoteRevision;
      syncReady = false;
      const remoteSave = error.remoteData?.gameProgress;
      if (remoteSave) {
        validateSave(remoteSave);
        conflictHandler(remoteSave, error.remoteData?.updatedAt?.toDate?.() || null, null, false);
      }
      status(error.message, "conflict");
    }
    throw error;
  }
  if ((currentUser?.uid || null) === targetUser.uid) {
    backupCloudSaveLocally(save);
    clearGuestCloudBackup();
    guestSessionHasProgress = false;
    syncReady = true;
    sessionOwnerUid = targetUser.uid;
    lastSuccessfulSaveAt = Date.now();
    saveRetryDelayMs = 0;
    status("Cloud Save is up to date.", "saved");
  }
}

export async function uploadCloudSave(save, user = currentUser) {
  if (cloudResetInProgress) throw new Error("Cloud Save is paused while game progress is being reset.");
  stopQueuedSave();
  try {
    await writeCloudSave(save, user);
  } catch (error) {
    if (currentUser && syncReady && error?.code !== "cloud-save-revision-conflict") {
      queueFailedSaveForRetry(save);
      scheduleQueuedSave();
    }
    throw error;
  }
}

export function setCloudSaveIntervalMinutes(minutes) {
  const nextMinutes = [1, 3, 5, 15].includes(minutes) ? minutes : 1;
  if (nextMinutes === saveIntervalMinutes) return saveIntervalMinutes;
  saveIntervalMinutes = nextMinutes;
  clearQueuedSaveTimer();
  scheduleQueuedSave();
  return saveIntervalMinutes;
}

export function queueCloudSave(save, intervalMinutes = saveIntervalMinutes) {
  if (cloudResetInProgress || !save) return;
  if (!currentUser) {
    if (!guestSessionHasProgress && (!guestBaselineSave || !sameDurableGuestProgress(save, guestBaselineSave))) {
      guestSessionHasProgress = true;
    }
    return;
  }
  if (!syncReady) return;
  setCloudSaveIntervalMinutes(intervalMinutes);
  pendingCloudSave = save;
  scheduleQueuedSave();
}

export async function flushCloudSave(save) {
  if (cloudResetInProgress || !currentUser || !syncReady || !save) return false;
  stopQueuedSave();
  try {
    await writeCloudSave(save, currentUser);
    return true;
  } catch (error) {
    if (currentUser && syncReady && error?.code !== "cloud-save-revision-conflict") {
      queueFailedSaveForRetry(save);
      scheduleQueuedSave();
    }
    throw error;
  }
}
export async function retryCloudConnection() {
  if (cloudResetInProgress) return false;
  const user = currentUser;
  const changeVersion = authChangeVersion;
  if (!user) return false;
  try {
    await ensureFirebase();
    if (!isCurrentAuthChange(user, changeVersion)) return false;
    syncReady = false;
    stopQueuedSave();
    status("Reconnecting to Cloud Save…", "loading");
    const snapshot = await sdk.getDoc(saveRef(user.uid));
    if (!isCurrentAuthChange(user, changeVersion)) return false;
    if (!snapshot.exists()) {
      cloudRevision = 0;
      if (sessionOwnerUid && sessionOwnerUid !== user.uid) {
        clearGuestCloudBackup();
        legacyMigratedHandler(true);
        status("This Google Account has no Cloud Save. Starting a separate game session…", "loading");
        window.location.reload();
        return true;
      }
      const save = getCurrentSaveHandler();
      if (!save) throw new Error("The current game progress could not be prepared for Cloud Save.");
      syncReady = true;
      await uploadCloudSave(save, user);
      if (!isCurrentAuthChange(user, changeVersion)) return false;
      legacyMigratedHandler();
      status("Your current session was saved to this Google Account.", "saved");
      return true;
    }
    const data = snapshot.data();
    cloudRevision = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
    if (data.schemaVersion !== 1 || !data.gameProgress) {
      throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
    }
    validateSave(data.gameProgress);
    if (!isCurrentAuthChange(user, changeVersion)) return false;
    if (sessionOwnerUid && sessionOwnerUid !== user.uid) {
      restoreHandler(data.gameProgress, data.updatedAt?.toDate?.() || null);
      if (!isCurrentAuthChange(user, changeVersion)) return false;
      syncReady = true;
      sessionOwnerUid = user.uid;
      lastSuccessfulSaveAt = Date.now();
      legacyMigratedHandler();
      status("Cloud Save loaded for this Google Account.", "saved");
      return true;
    }
    conflictHandler(data.gameProgress, data.updatedAt?.toDate?.() || null, null, false);
    status("A Cloud Save already exists. Choose which progress to keep.", "conflict");
    return true;
  } catch (error) {
    if (isCurrentAuthChange(user, changeVersion)) {
      status(error instanceof Error ? error.message : "Could not reconnect to Cloud Save.", "error");
    }
    return false;
  }
}

export function isCloudSyncReady() { return Boolean(currentUser && syncReady && !cloudResetInProgress); }

export async function beginCloudSaveReset() {
  await ensureFirebase();
  const user = currentUser || auth?.currentUser || null;
  const userId = user?.uid || null;
  if (cloudResetInProgress && cloudResetUserId !== userId) {
    throw new Error("A previous reset is still protecting Cloud Save. Reload the game before changing Google Accounts.");
  }
  if (!cloudResetInProgress) {
    cloudResetInProgress = true;
    cloudResetUserId = userId;
  }
  syncReady = false;
  stopQueuedSave();
  try {
    // Drain any write already accepted before locking the queue, then delete
    // the account document after that write so it cannot recreate old progress.
    await writeQueue.catch(() => {});
    if ((currentUser?.uid || null) !== userId || (auth?.currentUser?.uid || null) !== userId) {
      throw new Error("The active Google Account changed during reset. No other account's Cloud Save was touched.");
    }
    if (userId) {
      const deletion = writeQueue.catch(() => {}).then(async () => {
        if (!cloudResetInProgress || cloudResetUserId !== userId
          || (currentUser?.uid || null) !== userId
          || (auth?.currentUser?.uid || null) !== userId) {
          throw new Error("The active Google Account changed before Cloud Save could be deleted.");
        }
        await sdk.deleteDoc(saveRef(userId));
        cloudRevision = 0;
        const verification = await sdk.getDoc(saveRef(userId));
        if (verification.exists()) throw new Error("Cloud Save still exists after the delete request. Your local game progress was preserved.");
      });
      writeQueue = deletion.catch(() => {});
      await deletion;
    }
    return { userId, signedIn: Boolean(userId) };
  } catch (error) {
    // Keep the reset lock on every uncertain outcome. An old queued write must
    // never resurrect progress after a delete that may already have succeeded.
    syncReady = false;
    stopQueuedSave();
    status(error instanceof Error ? error.message : "Cloud Save could not be deleted safely. Your progress has not been reset.", "error");
    throw error;
  }
}

export async function completeCloudSaveReset(cleanSave, expectedUserId = null) {
  validateSave(cleanSave);
  if (!cloudResetInProgress || cloudResetUserId !== expectedUserId) {
    throw new Error("Cloud Save reset was not started for the active account.");
  }
  try {
    if ((currentUser?.uid || null) !== expectedUserId || (auth?.currentUser?.uid || null) !== expectedUserId) {
      throw new Error("The active Google Account changed. The new game was not written to another account.");
    }
    if (expectedUserId) {
      const user = currentUser;
      const write = writeQueue.catch(() => {}).then(async () => {
        if (!cloudResetInProgress || cloudResetUserId !== expectedUserId
          || (currentUser?.uid || null) !== expectedUserId
          || (auth?.currentUser?.uid || null) !== expectedUserId) {
          throw new Error("The active Google Account changed before the new empty save could be written.");
        }
        return await writeSave(user, cleanSave);
      });
      writeQueue = write.catch(() => {});
      cloudRevision = await write;
      sessionOwnerUid = expectedUserId;
      syncReady = true;
      lastSuccessfulSaveAt = Date.now();
      backupCloudSaveLocally(cleanSave);
      clearGuestCloudBackup();
      status("Cloud Save reset. A new empty game has been saved to this Google Account.", "saved");
    } else {
      sessionOwnerUid = null;
      guestSessionHasProgress = false;
      guestBaselineSave = cleanSave;
      syncReady = false;
      backupCloudSaveLocally(cleanSave);
      status("The local game session was reset. Sign in to save progress to Cloud Save.", "info");
    }
    cloudResetInProgress = false;
    cloudResetUserId = null;
    return true;
  } catch (error) {
    // Keep the lock active so old progress cannot be queued after a failed
    // blank-save write. The user can retry the reset or reload into a new game.
    syncReady = false;
    stopQueuedSave();
    status(error instanceof Error ? error.message : "The new empty Cloud Save could not be created.", "error");
    throw error;
  }
}
export function useCloudSave(save) {
  if (cloudResetInProgress) return false;
  validateSave(save);
  stopQueuedSave();
  guestSessionHasProgress = false;
  guestBaselineSave = null;
  syncReady = true;
  sessionOwnerUid = currentUser?.uid || null;
  lastSuccessfulSaveAt = Date.now();
}
export async function signInWithGoogle() {
  await ensureFirebase();
  const provider = new sdk.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    await sdk.signInWithPopup(auth, provider);
  } catch (error) {
    if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(error?.code)) {
      await sdk.signInWithRedirect(auth, provider);
      return;
    }
    throw error;
  }
}
export async function signOutFromGoogle() {
  await ensureFirebase();
  guestSessionHasProgress = false;
  guestBaselineSave = null;
  syncReady = false;
  stopQueuedSave();
  await sdk.signOut(auth);
  clearGuestCloudBackup();
  try { localStorage.setItem(LOCAL_BACKUP_LAST_OWNER_KEY, "guest"); } catch {}
}
export function initializeCloudSave({
  initialSession,
  onAuth,
  onStatus,
  onConflict,
  onRestore,
  onLegacyMigrated,
  getCurrentSave,
}) {
  statusHandler = onStatus || (() => {});
  conflictHandler = onConflict || (() => {});
  restoreHandler = onRestore || (() => {});
  legacyMigratedHandler = onLegacyMigrated || (() => {});
  getCurrentSaveHandler = getCurrentSave || (() => null);
  guestSessionHasProgress = initialSession?.source === "legacy"
    && Boolean(initialSession?.gameSave);
  guestBaselineSave = !initialSession?.user
    ? (initialSession?.gameSave || getCurrentSaveHandler())
    : null;
  let firstAuthEvent = true;

  ensureFirebase().then(() => {
    sdk.getRedirectResult(auth).catch(error => {
      status(error?.message || "Google sign-in could not be completed.", "error");
    });
    sdk.onAuthStateChanged(auth, async user => {
      currentUser = user;
      const changeVersion = ++authChangeVersion;
      if (onAuth) onAuth(user);
      if (cloudResetInProgress) {
        syncReady = false;
        stopQueuedSave();
        status("Cloud Save is paused while game progress is being reset.", "loading");
        return;
      }
      if (firstAuthEvent) {
        firstAuthEvent = false;
        cloudRevision = Number.isSafeInteger(initialSession?.revision) ? initialSession.revision : 0;
        if ((user?.uid || null) === (initialSession?.user?.uid || null)) {
          if (typeof window !== "undefined" && window.__TB_E2E_CLOUD__ === true) {
            console.info("CLOUD_SAVE_INITIAL_SESSION", JSON.stringify({
              source: initialSession?.source,
              hasLegacySave: Boolean(initialSession?.legacySave),
              hasError: Boolean(initialSession?.error),
              userMatches: (user?.uid || null) === (initialSession?.user?.uid || null),
            }));
          }
          if (!user) {
            status(initialSession?.legacySave
              ? "A previous device save was found. Sign in to transfer it to Cloud Save."
              : "Not connected. Progress is backed up on this device; sign in to sync it.", "info");
            return;
          }
          if (initialSession?.error) {
            syncReady = false;
            status(initialSession.error + " Cloud synchronization is paused; your existing device save was preserved when available.", "error");
            return;
          }
          if (initialSession?.source === "cloud") {
            if (initialSession.legacySave) {
              // Keep the device save until the player explicitly chooses
              // Cloud or legacy progress from the conflict dialog.
              syncReady = false;
              sessionOwnerUid = user.uid;
              conflictHandler(initialSession.cloudSave || initialSession.gameSave, initialSession.updatedAt, initialSession.legacySave, true);
              status("A previous device save and a Cloud Save both exist. Choose which progress to keep.", "conflict");
              return;
            }
            syncReady = true;
            sessionOwnerUid = user.uid;
            lastSuccessfulSaveAt = Date.now();
            restoreHandler(initialSession.gameSave, initialSession.updatedAt);
            status("Cloud Save loaded successfully.", "saved");
            return;
          }
          if (initialSession?.legacyMigrated) {
            syncReady = true;
            sessionOwnerUid = user.uid;
            lastSuccessfulSaveAt = Date.now();
            legacyMigratedHandler();
            status("Your previous device save was transferred to Cloud Save.", "saved");
            return;
          }
          syncReady = true;
          try {
            await uploadCloudSave(getCurrentSaveHandler(), user);
            if (!isCurrentAuthChange(user, changeVersion)) return;
            legacyMigratedHandler();
            status("Cloud Save created for this Google Account.", "saved");
          } catch (error) {
            if (!isCurrentAuthChange(user, changeVersion)) return;
            if (error?.code === "cloud-save-revision-conflict") {
              syncReady = false;
            } else {
              syncReady = true;
              scheduleQueuedSave();
            }
            status(error instanceof Error ? error.message : "Could not create the first Cloud Save.", "error");
          }
          return;
        }
      }
      await handleUserChange(user, changeVersion);
    });
  }).catch(error => {
    status(error instanceof Error ? error.message : "Firebase could not be initialized.", "error");
  });
}

async function handleUserChange(user, changeVersion) {
  syncReady = false;
  cloudRevision = 0;
  stopQueuedSave();
  lastSuccessfulSaveAt = null;
  if (!user) {
    if (isCurrentAuthChange(user, changeVersion)) {
      status("Signed out. A local recovery copy remains on this device; sign in to sync it.", "info");
    }
    return;
  }
  status("Checking your Cloud Save…", "loading");
  try {
    const snapshot = await sdk.getDoc(saveRef(user.uid));
    if (!isCurrentAuthChange(user, changeVersion)) return;
    if (!snapshot.exists()) {
      cloudRevision = 0;
      if (sessionOwnerUid && sessionOwnerUid !== user.uid) {
        legacyMigratedHandler(true);
        status("This Google Account has no Cloud Save. Starting a separate game session…", "loading");
        window.location.reload();
        return;
      }
      const save = getCurrentSaveHandler();
      if (!save) throw new Error("The current game progress could not be prepared for Cloud Save.");
      syncReady = true;
      await uploadCloudSave(save, user);
      if (!isCurrentAuthChange(user, changeVersion)) return;
      legacyMigratedHandler();
      status("Your current session was saved to this Google Account.", "saved");
      return;
    }
    const data = snapshot.data();
    cloudRevision = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
    if (data.schemaVersion !== 1 || !data.gameProgress) {
      throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
    }
    validateSave(data.gameProgress);
    if (!isCurrentAuthChange(user, changeVersion)) return;
    // A guest session has no owning account. Do not silently replace its
    // progress with an existing Cloud Save when the player signs in.
    if (!sessionOwnerUid && guestSessionHasProgress && getCurrentSaveHandler()) {
      conflictHandler(data.gameProgress, data.updatedAt?.toDate?.() || null, null, false);
      status("A Cloud Save and your current guest progress both exist. Choose which progress to keep.", "conflict");
      return;
    }
    restoreHandler(data.gameProgress, data.updatedAt?.toDate?.() || null);
    if (!isCurrentAuthChange(user, changeVersion)) return;
    syncReady = true;
    sessionOwnerUid = user.uid;
    lastSuccessfulSaveAt = Date.now();
    legacyMigratedHandler();
    status("Cloud Save loaded for this Google Account.", "saved");
  } catch (error) {
    if (!isCurrentAuthChange(user, changeVersion)) return;
    status(error instanceof Error ? error.message : "Could not access Cloud Save. Your session has not overwritten it.", "error");
  }
}
