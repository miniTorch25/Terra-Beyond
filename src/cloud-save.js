const SDK_VERSION = "13.4.0";
let sdkPromise = null;
import { firebaseConfig } from "./firebase-config.js";
let sdk = null;
let app = null;
let auth = null;
let db = null;
let initialAuthPromise = null;
let currentUser = null;
let syncReady = false;
let saveTimer = null;
let writeQueue = Promise.resolve();
let statusHandler = () => {};
let conflictHandler = () => {};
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
  await sdk.setDoc(saveRef(user.uid), {
    schemaVersion: 1,
    gameProgress: save,
    updatedAt: sdk.serverTimestamp(),
  });
}
function stopQueuedSave() {
  if (saveTimer) window.clearTimeout(saveTimer);
  saveTimer = null;
}

export async function prepareCloudSession(legacySave = null) {
  try {
    await ensureFirebase();
    const user = await waitForInitialUser();
    currentUser = user;
    if (!user) {
      return {
        user: null,
        gameSave: legacySave,
        legacySave,
        source: legacySave ? "legacy" : "new",
        legacyMigrated: false,
        updatedAt: null,
        error: null,
      };
    }
    const snapshot = await sdk.getDoc(saveRef(user.uid));
    if (!snapshot.exists()) {
      return {
        user,
        gameSave: legacySave,
        legacySave: null,
        source: "new",
        legacyMigrated: false,
        updatedAt: null,
        error: null,
      };
    }
    const data = snapshot.data();
    if (data.schemaVersion !== 1 || !data.gameProgress) {
      throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
    }
    validateSave(data.gameProgress);
    return {
      user,
      gameSave: data.gameProgress,
      legacySave,
      source: "cloud",
      legacyMigrated: false,
      updatedAt: data.updatedAt?.toDate?.() || null,
      error: null,
    };
  } catch (error) {
    return {
      user: currentUser || auth?.currentUser || null,
      gameSave: legacySave,
      legacySave,
      source: legacySave ? "legacy" : "new",
      legacyMigrated: false,
      updatedAt: null,
      error: error instanceof Error ? error.message : "Firebase could not be reached.",
    };
  }
}

export async function uploadCloudSave(save) {
  await ensureFirebase();
  const targetUser = currentUser;
  if (!targetUser) throw new Error("Sign in with Google before saving to the cloud.");
  stopQueuedSave();
  const write = writeQueue.catch(() => {}).then(() => writeSave(targetUser, save));
  writeQueue = write.catch(() => {});
  await write;
  syncReady = true;
  status("Cloud Save is up to date.", "saved");
}
export function queueCloudSave(save) {
  if (!currentUser || !syncReady || !save) return;
  stopQueuedSave();
  saveTimer = window.setTimeout(async () => {
    saveTimer = null;
    try {
      await uploadCloudSave(save);
    } catch (error) {
      status(error instanceof Error ? error.message : "Cloud Save failed. Your progress is only in this session until it can sync.", "error");
    }
  }, (typeof window !== "undefined" && window.__TB_E2E_CLOUD__ === true) ? 0 : 1100);
}
export async function flushCloudSave(save) {
  if (!currentUser || !syncReady || !save) return false;
  stopQueuedSave();
  await uploadCloudSave(save);
  return true;
}
export async function retryCloudConnection() {
  await ensureFirebase();
  if (!currentUser) return false;
  syncReady = false;
  stopQueuedSave();
  status("Reconnecting to Cloud Save…", "loading");
  try {
    const snapshot = await sdk.getDoc(saveRef(currentUser.uid));
    if (!snapshot.exists()) {
      await uploadCloudSave(getCurrentSaveHandler());
      legacyMigratedHandler();
      status("Your current session was saved to this Google Account.", "saved");
      return true;
    }
    const data = snapshot.data();
    if (data.schemaVersion !== 1 || !data.gameProgress) {
      throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
    }
    validateSave(data.gameProgress);
    conflictHandler(data.gameProgress, data.updatedAt?.toDate?.() || null, null, false);
    status("A Cloud Save already exists. Choose which progress to keep.", "conflict");
    return true;
  } catch (error) {
    status(error instanceof Error ? error.message : "Could not reconnect to Cloud Save.", "error");
    return false;
  }
}

export function isCloudSyncReady() { return Boolean(currentUser && syncReady); }
export function useCloudSave(save) {
  validateSave(save);
  stopQueuedSave();
  syncReady = true;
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
  syncReady = false;
  stopQueuedSave();
  await sdk.signOut(auth);
}
export function initializeCloudSave({
  initialSession,
  onAuth,
  onStatus,
  onConflict,
  onLegacyMigrated,
  getCurrentSave,
}) {
  statusHandler = onStatus || (() => {});
  conflictHandler = onConflict || (() => {});
  legacyMigratedHandler = onLegacyMigrated || (() => {});
  getCurrentSaveHandler = getCurrentSave || (() => null);
  let firstAuthEvent = true;

  ensureFirebase().then(() => {
    sdk.getRedirectResult(auth).catch(error => {
      status(error?.message || "Google sign-in could not be completed.", "error");
    });
    sdk.onAuthStateChanged(auth, async user => {
      currentUser = user;
      if (onAuth) onAuth(user);
      if (firstAuthEvent) {
        firstAuthEvent = false;
        if ((user?.uid || null) === (initialSession?.user?.uid || null)) {
          if (!user) {
            status(initialSession?.legacySave
              ? "A previous device save was found. Sign in to transfer it to Cloud Save."
              : "Not connected. Progress is temporary until you sign in.", "info");
            return;
          }
          if (initialSession?.error) {
            syncReady = false;
            status(initialSession.error + " Cloud synchronization is paused; your existing device save was preserved when available.", "error");
            return;
          }
          if (initialSession?.source === "cloud") {
            syncReady = true;
            status("Cloud Save loaded successfully.", "saved");
            if (initialSession.legacySave) {
              conflictHandler(initialSession.gameSave, initialSession.updatedAt, initialSession.legacySave, true);
            }
            return;
          }
          if (initialSession?.legacyMigrated) {
            syncReady = true;
            legacyMigratedHandler();
            status("Your previous device save was transferred to Cloud Save.", "saved");
            return;
          }
          syncReady = true;
          try {
            await uploadCloudSave(getCurrentSaveHandler());
            legacyMigratedHandler();
            status("Cloud Save created for this Google Account.", "saved");
          } catch (error) {
            syncReady = false;
            status(error instanceof Error ? error.message : "Could not create the first Cloud Save.", "error");
          }
          return;
        }
      }
      await handleUserChange(user);
    });
  }).catch(error => {
    status(error instanceof Error ? error.message : "Firebase could not be initialized.", "error");
  });
}

async function handleUserChange(user) {
  syncReady = false;
  stopQueuedSave();
  if (!user) {
    status("Signed out. Progress is temporary until you sign in again.", "info");
    return;
  }
  status("Checking your Cloud Save…", "loading");
  try {
    const snapshot = await sdk.getDoc(saveRef(user.uid));
    if (!snapshot.exists()) {
      await uploadCloudSave(getCurrentSaveHandler());
      legacyMigratedHandler();
      status("Your current session was saved to this Google Account.", "saved");
      return;
    }
    const data = snapshot.data();
    if (data.schemaVersion !== 1 || !data.gameProgress) {
      throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
    }
    validateSave(data.gameProgress);
    conflictHandler(data.gameProgress, data.updatedAt?.toDate?.() || null, null, false);
    status("A Cloud Save already exists. Choose which progress to keep.", "conflict");
  } catch (error) {
    status(error instanceof Error ? error.message : "Could not access Cloud Save. Your session has not overwritten it.", "error");
  }
}
