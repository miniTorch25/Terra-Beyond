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
// True while the player still has to choose between a device save and the Cloud
// Save. The recovery backup must not be overwritten during that time.
let backupOnHold = false;
let writeQueue = Promise.resolve();
const LOCAL_BACKUP_PREFIX = "terra-beyond-cloud-backup:";
const LOCAL_AUTO_SAVE_PREFIX = "terra-beyond-auto-save:";
const LOCAL_MANUAL_SAVE_PREFIX = "terra-beyond-manual-save:";
const LOCAL_BACKUP_LAST_OWNER_KEY = LOCAL_BACKUP_PREFIX + "last-owner";
const MANUAL_SAVE_SLOT_IDS = Object.freeze(["manual-1", "manual-2", "manual-3"]);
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
function slotSaveRef(uid, slotId) { return sdk.doc(db, "users", uid, "saveSlots", slotId); }
function isManualSaveSlotId(slotId) { return MANUAL_SAVE_SLOT_IDS.includes(slotId); }
function localAutoSaveKey(uid = currentUser?.uid || null) {
  return LOCAL_AUTO_SAVE_PREFIX + (uid || "guest");
}
function localManualSaveKey(slotId, uid = currentUser?.uid || null) {
  return LOCAL_MANUAL_SAVE_PREFIX + (uid || "guest") + ":" + slotId;
}
function validateSave(save) {
  if (!save || typeof save !== "object" || Array.isArray(save) || save.version !== 1) {
    throw new Error("The game save is invalid or uses an unsupported version.");
  }
  const bytes = new TextEncoder().encode(JSON.stringify(save)).length;
  if (bytes > 900 * 1024) throw new Error("This save is too large to upload safely to Cloud Save.");
}
function sameDurableGuestProgress(left, right) {
  if (!left || !right) return false;
  const keys = [
    "currentBiomeId", "currentSubbiomeId", "unlockedBiomeIds", "unlockedSubbiomeIds",
    "blockId", "blockHp", "waterPuddle", "waterPuddleType", "waterSourcePercent",
    "inventoryCounts", "detachedItems", "nextWorldItemId", "catalystBalance",
    "prestigeLevel", "multiPrestigePenaltyBiomeId", "multiPrestigeDiscoveryMultiplier",
    "multiPrestigeAllBiomesUnlockedAtPrestige",
    "skillTreePoints", "skillTree", "skillPointSources", "destroyedBlockCounts", "dailyQuestState",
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
  const writeTransaction = includeRecovery => sdk.runTransaction(db, async transaction => {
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
    let recoveryReference = null;
    let recoveryRevision = 0;
    if (includeRecovery) {
      recoveryReference = slotSaveRef(user.uid, "recovery");
      const recoverySnapshot = await transaction.get(recoveryReference);
      const recoveryData = recoverySnapshot.exists() ? recoverySnapshot.data() : null;
      if (recoveryData) validateSlotDocument(recoveryData);
      recoveryRevision = Number.isSafeInteger(recoveryData?.revision) && recoveryData.revision >= 0
        ? recoveryData.revision : 0;
    }
    const nextRevision = remoteRevision + 1;
    transaction.set(reference, {
      schemaVersion: 1,
      revision: nextRevision,
      gameProgress: save,
      updatedAt: sdk.serverTimestamp(),
    });
    if (includeRecovery) {
      transaction.set(recoveryReference, {
        schemaVersion: 1,
        revision: recoveryRevision + 1,
        gameProgress: save,
        updatedAt: sdk.serverTimestamp(),
      });
    }
    return nextRevision;
  });
  try {
    return await writeTransaction(true);
  } catch (error) {
    // Older deployments may still have rules for the original users/{uid}
    // document only. Keep Auto Save working there; device Recovery remains
    // synchronous while the new save-slot rules are being deployed.
    if (String(error?.code || "").endsWith("permission-denied")) {
      return writeTransaction(false);
    }
    throw error;
  }
}
function backupKey(uid = currentUser?.uid || null) {
  return LOCAL_BACKUP_PREFIX + (uid || "guest");
}
function readLocalSaveFromKey(key) {
  try {
    const raw = localStorage.getItem(key);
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
function readLocalBackup(uid = currentUser?.uid || null) {
  return readLocalSaveFromKey(backupKey(uid));
}
function readLocalAutoSave(uid = currentUser?.uid || null) {
  return readLocalSaveFromKey(localAutoSaveKey(uid));
}
function newerSave(left, right) {
  if (!left) return right || null;
  if (!right) return left;
  return (right.savedAt || 0) > (left.savedAt || 0) ? right : left;
}
function readLocalSaveCandidate(uid = currentUser?.uid || null) {
  return newerSave(readLocalBackup(uid), readLocalAutoSave(uid));
}
function readLastLocalBackup() {
  try {
    const owner = localStorage.getItem(LOCAL_BACKUP_LAST_OWNER_KEY);
    return readLocalSaveCandidate(owner && owner !== "guest" ? owner : null);
  } catch {
    return null;
  }
}
export function getLocalCloudBackup(fallbackSave = null) {
  const backup = currentUser ? readLocalSaveCandidate(currentUser.uid) : readLastLocalBackup();
  return newerSave(fallbackSave, backup);
}
export function clearGuestCloudBackup() {
  guestSessionHasProgress = false;
  guestBaselineSave = null;
  try {
    localStorage.removeItem(backupKey(null));
    localStorage.removeItem(localAutoSaveKey(null));
    localStorage.setItem(LOCAL_BACKUP_LAST_OWNER_KEY, currentUser?.uid || "guest");
  } catch {}
}
export function backupCloudSaveLocally(save) {
  if (backupOnHold || !save || save.version !== 1) return false;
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
export function backupAutoSaveLocally(save) {
  if (backupOnHold || !save || save.version !== 1) return false;
  try {
    validateSave(save);
    const owner = currentUser?.uid || "guest";
    localStorage.setItem(localAutoSaveKey(currentUser?.uid || null), JSON.stringify({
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
function readLocalManualSave(slotId, uid = currentUser?.uid || null) {
  if (!isManualSaveSlotId(slotId)) return null;
  return readLocalSaveFromKey(localManualSaveKey(slotId, uid));
}
function writeLocalManualSave(slotId, save, uid = currentUser?.uid || null) {
  if (!isManualSaveSlotId(slotId)) throw new Error("Unknown manual save slot.");
  validateSave(save);
  localStorage.setItem(localManualSaveKey(slotId, uid), JSON.stringify({
    schemaVersion: 1,
    savedAt: Number.isFinite(save.savedAt) ? save.savedAt : Date.now(),
    gameProgress: save,
  }));
}
function validateSlotDocument(data) {
  if (!data || data.schemaVersion !== 1 || !data.gameProgress) {
    throw new Error("This save slot has an unsupported format.");
  }
  validateSave(data.gameProgress);
  return data.gameProgress;
}
async function readCloudRecoveryCandidate(user) {
  if (!user) return null;
  if ((currentUser?.uid || null) !== user.uid) throw new Error("The Google Account changed before Recovery Save could be checked.");
  let snapshot;
  try {
    snapshot = await sdk.getDoc(slotSaveRef(user.uid, "recovery"));
  } catch (error) {
    // Keep Auto Save functional when older Firestore rules do not expose
    // saveSlots yet. Callers still fail safely if Auto Save itself is invalid.
    if (String(error?.code || "").endsWith("permission-denied")) return null;
    throw error;
  }
  if ((currentUser?.uid || null) !== user.uid) throw new Error("The Google Account changed while Recovery Save was being checked.");
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  return { save: validateSlotDocument(data), updatedAt: data.updatedAt?.toDate?.() || null };
}
async function readCloudManualSave(slotId, user = currentUser) {
  if (!user || !isManualSaveSlotId(slotId)) return null;
  await ensureFirebase();
  if ((currentUser?.uid || null) !== user.uid) {
    throw new Error("The Google Account changed while loading this save slot.");
  }
  const snapshot = await sdk.getDoc(slotSaveRef(user.uid, slotId));
  if ((currentUser?.uid || null) !== user.uid) {
    throw new Error("The Google Account changed while loading this save slot.");
  }
  if (!snapshot.exists()) return null;
  return validateSlotDocument(snapshot.data());
}
async function writeCloudManualSave(slotId, save, user = currentUser) {
  if (!user || !isManualSaveSlotId(slotId)) throw new Error("A valid Google Account and manual save slot are required.");
  await ensureFirebase();
  if ((currentUser?.uid || null) !== user.uid) {
    throw new Error("The Google Account changed before this save slot could be written.");
  }
  const reference = slotSaveRef(user.uid, slotId);
  await sdk.runTransaction(db, async transaction => {
    if ((currentUser?.uid || null) !== user.uid) {
      throw new Error("The Google Account changed before this save slot could be written.");
    }
    const snapshot = await transaction.get(reference);
    if ((currentUser?.uid || null) !== user.uid) {
      throw new Error("The Google Account changed while saving this slot.");
    }
    const data = snapshot.exists() ? snapshot.data() : null;
    if (data) validateSlotDocument(data);
    const revision = Number.isSafeInteger(data?.revision) && data.revision >= 0 ? data.revision : 0;
    transaction.set(reference, {
      schemaVersion: 1,
      revision: revision + 1,
      gameProgress: save,
      updatedAt: sdk.serverTimestamp(),
    });
  });
}
export async function ensureCloudRecoverySave(save, user = currentUser) {
  if (!save || !user || (currentUser?.uid || null) !== user.uid) return false;
  validateSave(save);
  await ensureFirebase();
  let didWrite = false;
  await sdk.runTransaction(db, async transaction => {
    if ((currentUser?.uid || null) !== user.uid) {
      throw new Error("The Google Account changed before Recovery Save could be synchronized.");
    }
    const reference = slotSaveRef(user.uid, "recovery");
    const snapshot = await transaction.get(reference);
    const data = snapshot.exists() ? snapshot.data() : null;
    const existingSave = data ? validateSlotDocument(data) : null;
    if (existingSave && (existingSave.savedAt || 0) >= (save.savedAt || 0)) return;
    const revision = Number.isSafeInteger(data?.revision) && data.revision >= 0 ? data.revision : 0;
    transaction.set(reference, {
      schemaVersion: 1,
      revision: revision + 1,
      gameProgress: save,
      updatedAt: sdk.serverTimestamp(),
    });
    didWrite = true;
  });
  return didWrite;
}
export async function listManualSaveSlots() {
  const user = currentUser;
  return Promise.all(MANUAL_SAVE_SLOT_IDS.map(async slotId => {
    const localSave = readLocalManualSave(slotId, user?.uid || null);
    let cloudSave = null;
    let cloudReadFailed = false;
    if (user) {
      try { cloudSave = await readCloudManualSave(slotId, user); }
      catch { cloudReadFailed = true; }
      // A save made while offline or before Cloud sync became ready is uploaded
      // when this account can safely reach its own slot document again.
      if (!cloudReadFailed && syncReady && localSave
        && (!cloudSave || (localSave.savedAt || 0) > (cloudSave.savedAt || 0))) {
        try {
          await writeCloudManualSave(slotId, localSave, user);
          cloudSave = localSave;
        } catch {
          cloudReadFailed = true;
        }
      }
    }
    const useCloud = Boolean(cloudSave && (!localSave || (cloudSave.savedAt || 0) >= (localSave.savedAt || 0)));
    const save = useCloud ? cloudSave : localSave;
    if (useCloud) {
      try { writeLocalManualSave(slotId, cloudSave, user?.uid || null); } catch {}
    }
    return {
      slotId,
      exists: Boolean(save),
      savedAt: save?.savedAt || null,
      source: useCloud ? "cloud" : localSave ? "device" : null,
      cloudReadFailed,
    };
  }));
}
export async function saveManualSaveSlot(slotId, save) {
  if (!isManualSaveSlotId(slotId)) throw new Error("Unknown manual save slot.");
  validateSave(save);
  const user = currentUser;
  writeLocalManualSave(slotId, save, user?.uid || null);
  if (!user) return { localSaved: true, cloudSaved: false, source: "device" };
  if (!syncReady) return { localSaved: true, cloudSaved: false, source: "device", cloudUnavailable: true };
  try {
    await writeCloudManualSave(slotId, save, user);
    return { localSaved: true, cloudSaved: true, source: "cloud" };
  } catch (error) {
    return { localSaved: true, cloudSaved: false, source: "device", error };
  }
}
export async function loadManualSaveSlot(slotId) {
  if (!isManualSaveSlotId(slotId)) throw new Error("Unknown manual save slot.");
  const user = currentUser;
  const localSave = readLocalManualSave(slotId, user?.uid || null);
  let cloudSave = null;
  let cloudError = null;
  if (user) {
    try { cloudSave = await readCloudManualSave(slotId, user); }
    catch (error) { cloudError = error; }
  }
  const useCloud = Boolean(cloudSave && (!localSave || (cloudSave.savedAt || 0) >= (localSave.savedAt || 0)));
  const save = useCloud ? cloudSave : localSave;
  if (!save) {
    if (cloudError) throw cloudError;
    return null;
  }
  if (user && (currentUser?.uid || null) !== user.uid) {
    throw new Error("The Google Account changed while loading this save slot.");
  }
  if (useCloud && user) {
    try { writeLocalManualSave(slotId, save, user.uid); } catch {}
  }
  return { save, source: useCloud ? "cloud" : "device" };
}
export function clearLocalSaveSlots(uid = currentUser?.uid || null) {
  const owner = uid || "guest";
  try {
    // A full progress reset clears managed Auto/Recovery snapshots only.
    // Manual Save slots are player-owned backups and must survive unchanged.
    localStorage.removeItem(LOCAL_BACKUP_PREFIX + owner);
    localStorage.removeItem(LOCAL_AUTO_SAVE_PREFIX + owner);
    localStorage.setItem(LOCAL_BACKUP_LAST_OWNER_KEY, currentUser?.uid || "guest");
  } catch {}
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

export async function prepareCloudSession(legacySave = null, options = {}) {
  try {
    await ensureFirebase();
    const user = await waitForInitialUser();
    currentUser = user;
    const accountBackup = readLocalSaveCandidate(user?.uid || null);
    const guestBackup = user ? readLocalSaveCandidate(null) : null;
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
    let data = snapshot.exists() ? snapshot.data() : null;
    let autoSaveError = null;
    if (data) {
      cloudRevision = Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0;
      try {
        if (data.schemaVersion !== 1 || !data.gameProgress) throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
        validateSave(data.gameProgress);
      } catch (error) { autoSaveError = error; data = null; }
    } else cloudRevision = 0;
    if (!data && !localCandidate) {
      let recoveryCandidate = null;
      let recoveryReadError = null;
      try {
        recoveryCandidate = await readCloudRecoveryCandidate(user);
      } catch (error) {
        // Older Firestore rules may allow users/{uid} but deny saveSlots.
        // A missing Recovery document must not prevent the legacy Auto Save
        // flow from starting on those installations.
        if (String(error?.code || "").endsWith("permission-denied")) recoveryReadError = error;
        else throw error;
      }
      if (recoveryCandidate) {
        const localProgressDiffers = Boolean(
          localCandidate && !sameDurableGuestProgress(localCandidate, recoveryCandidate.save)
        );
        const offerLocalSave = localProgressDiffers && options.conflictMode !== "cloud-save";
        backupOnHold = offerLocalSave;
        return {
          user, gameSave: recoveryCandidate.save, cloudSave: recoveryCandidate.save,
          legacySave: offerLocalSave ? localCandidate : null, source: "recovery", revision: cloudRevision,
          legacyMigrated: false, updatedAt: recoveryCandidate.updatedAt,
          error: null, recoveryRestored: true,
        };
      }
      if (autoSaveError) {
        const recoveryMessage = recoveryReadError ? " Recovery Save could not be accessed with the current Firestore rules." : " Recovery Save is also unavailable.";
        throw new Error(autoSaveError.message + recoveryMessage);
      }
    }
    if (!data) {
      return {
        user, gameSave: localCandidate, legacySave: null,
        source: localCandidate ? "legacy" : "new",
        legacyMigrated: false, updatedAt: null, error: null,
      };
    }
    const updatedAt = data.updatedAt?.toDate?.() || null;
    // Compare device clock with device clock; server time is only a fallback.
    const cloudSavedAt = data.gameProgress.savedAt || updatedAt?.getTime?.() || 0;
    const durableProgressMatches = sameDurableGuestProgress(localCandidate, data.gameProgress);
    const hasNewerLocalProgress = Boolean(
      localCandidate
      && (localCandidate.savedAt || 0) > cloudSavedAt
      && !durableProgressMatches
    );
    // Disable asks the player whenever the device and Cloud copies differ.
    // Previous Device Save also offers older device progress, while Cloud Save
    // explicitly prefers the account copy without prompting.
    const hasDifferentLocalProgress = Boolean(localCandidate && !durableProgressMatches);
    const offerLocalSave = hasDifferentLocalProgress
      && (options.conflictMode !== "cloud-save")
      && (options.conflictMode === "previous-device-save" || hasNewerLocalProgress || options.conflictMode === "disable");
    backupOnHold = offerLocalSave;
    return {
      user,
      gameSave: data.gameProgress,
      cloudSave: data.gameProgress,
      legacySave: offerLocalSave ? localCandidate : null,
      source: "cloud",
      revision: cloudRevision,
      legacyMigrated: false,
      updatedAt,
      error: null,
    };
  } catch (error) {
    const fallbackBackup = currentUser ? readLocalSaveCandidate(currentUser.uid) : readLastLocalBackup();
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
    backupOnHold = false;
    backupAutoSaveLocally(save);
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
export function getAutoSaveCountdownMs() {
  if (!currentUser || !syncReady || !Number.isFinite(lastSuccessfulSaveAt)) return null;
  return Math.max(0, lastSuccessfulSaveAt + getAutoSaveIntervalMs() - Date.now());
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
  // A device-save choice is already on screen; do not replace it on reconnect.
  if (backupOnHold) return false;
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
      const recoveryCandidate = await readCloudRecoveryCandidate(user);
      if (!isCurrentAuthChange(user, changeVersion)) return false;
      if (recoveryCandidate) {
        restoreHandler(recoveryCandidate.save, recoveryCandidate.updatedAt);
        if (!isCurrentAuthChange(user, changeVersion)) return false;
        syncReady = true; sessionOwnerUid = user.uid; lastSuccessfulSaveAt = Date.now();
        legacyMigratedHandler();
        status("Auto Save was not found. Your world was restored from Recovery Save.", "saved");
        return true;
      }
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
    let autoSave = null;
    try {
      if (data.schemaVersion !== 1 || !data.gameProgress) throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
      validateSave(data.gameProgress); autoSave = data.gameProgress;
    } catch (autoSaveError) {
      const recoveryCandidate = await readCloudRecoveryCandidate(user);
      if (!isCurrentAuthChange(user, changeVersion)) return false;
      if (!recoveryCandidate) throw new Error(autoSaveError.message + " Recovery Save was not found.");
      restoreHandler(recoveryCandidate.save, recoveryCandidate.updatedAt);
      if (!isCurrentAuthChange(user, changeVersion)) return false;
      syncReady = true; sessionOwnerUid = user.uid; lastSuccessfulSaveAt = Date.now();
      legacyMigratedHandler();
      status("Auto Save is damaged. Your world was restored from Recovery Save.", "saved");
      return true;
    }
    if (!isCurrentAuthChange(user, changeVersion)) return false;
    if (sessionOwnerUid && sessionOwnerUid !== user.uid) {
      restoreHandler(autoSave, data.updatedAt?.toDate?.() || null);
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
  backupOnHold = false;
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
        // Delete the live Auto Save document and Recovery Save only.
        // Manual Save documents are player-owned backups and remain untouched.
        const references = [saveRef(userId), slotSaveRef(userId, "recovery")];
        await sdk.runTransaction(db, async transaction => {
          const snapshots = await Promise.all(references.map(reference => transaction.get(reference)));
          for (let index = 0; index < references.length; index += 1) {
            if (snapshots[index].exists()) transaction.delete(references[index]);
          }
        });
        cloudRevision = 0;
        const verification = await Promise.all(references.map(reference => sdk.getDoc(reference)));
        if (verification.some(snapshot => snapshot.exists())) {
          throw new Error("One or more Cloud Save slots still exist after the delete request. Your local game progress was preserved.");
        }
      });
      writeQueue = deletion.catch(() => {});
      await deletion;
    }
    clearLocalSaveSlots(userId);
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
      backupAutoSaveLocally(cleanSave);
      backupCloudSaveLocally(cleanSave);
      clearGuestCloudBackup();
      status("Cloud Save reset. A new empty game has been saved to this Google Account.", "saved");
    } else {
      sessionOwnerUid = null;
      guestSessionHasProgress = false;
      guestBaselineSave = cleanSave;
      syncReady = false;
      backupAutoSaveLocally(cleanSave);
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
  backupOnHold = false;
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
          if (initialSession?.source === "cloud" || initialSession?.source === "recovery") {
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
            status(initialSession.recoveryRestored ? "Auto Save was unavailable. Your world was restored from Recovery Save." : "Cloud Save loaded successfully.", "saved");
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
  backupOnHold = false;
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
      const recoveryCandidate = await readCloudRecoveryCandidate(user);
      if (!isCurrentAuthChange(user, changeVersion)) return;
      if (recoveryCandidate) {
        restoreHandler(recoveryCandidate.save, recoveryCandidate.updatedAt);
        if (!isCurrentAuthChange(user, changeVersion)) return;
        syncReady = true; sessionOwnerUid = user.uid; lastSuccessfulSaveAt = Date.now();
        legacyMigratedHandler();
        status("Auto Save was not found. Your world was restored from Recovery Save.", "saved");
        return;
      }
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
    let autoSave = null;
    try {
      if (data.schemaVersion !== 1 || !data.gameProgress) throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
      validateSave(data.gameProgress); autoSave = data.gameProgress;
    } catch (autoSaveError) {
      const recoveryCandidate = await readCloudRecoveryCandidate(user);
      if (!isCurrentAuthChange(user, changeVersion)) return;
      if (!recoveryCandidate) throw new Error(autoSaveError.message + " Recovery Save was not found.");
      restoreHandler(recoveryCandidate.save, recoveryCandidate.updatedAt);
      if (!isCurrentAuthChange(user, changeVersion)) return;
      syncReady = true; sessionOwnerUid = user.uid; lastSuccessfulSaveAt = Date.now();
      legacyMigratedHandler();
      status("Auto Save is damaged. Your world was restored from Recovery Save.", "saved");
      return;
    }
    if (!isCurrentAuthChange(user, changeVersion)) return;
    // A guest session has no owning account. Do not silently replace its
    // progress with an existing Cloud Save when the player signs in.
    if (!sessionOwnerUid && guestSessionHasProgress && getCurrentSaveHandler()) {
      conflictHandler(data.gameProgress, data.updatedAt?.toDate?.() || null, null, false);
      status("A Cloud Save and your current guest progress both exist. Choose which progress to keep.", "conflict");
      return;
    }
    restoreHandler(autoSave, data.updatedAt?.toDate?.() || null);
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
