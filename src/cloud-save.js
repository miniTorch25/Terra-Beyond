import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, getRedirectResult, signOut as firebaseSignOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: "select_account" });
const maxBytes = 900 * 1024;
let currentUser = null;
let syncReady = false;
let timer = null;
let statusHandler = () => {};
let conflictHandler = () => {};

function status(message, state = "info") { statusHandler(message, state); }
function saveRef(uid) { return doc(db, "users", uid); }
function validate(save) {
  if (!save || typeof save !== "object" || Array.isArray(save) || save.version !== 1) {
    throw new Error("The game save is invalid or uses an unsupported version.");
  }
  if (new TextEncoder().encode(JSON.stringify(save)).length > maxBytes) {
    throw new Error("This save is too large to upload safely to Cloud Save.");
  }
}

export async function uploadCloudSave(save) {
  if (!currentUser) throw new Error("Sign in with Google before saving to the cloud.");
  validate(save);
  await setDoc(saveRef(currentUser.uid), { schemaVersion: 1, gameProgress: save, updatedAt: serverTimestamp() });
  syncReady = true;
  status("Cloud Save is up to date.", "saved");
}

export function queueCloudSave(save) {
  if (!currentUser || !syncReady || !save) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(async () => {
    timer = null;
    try { await uploadCloudSave(save); }
    catch (error) { status(error instanceof Error ? error.message : "Cloud Save failed. Your local save is safe.", "error"); }
  }, 1200);
}

export async function keepLocalSave(save) { await uploadCloudSave(save); }
export function useCloudSave(save) {
  validate(save);
  syncReady = true;
  if (timer) clearTimeout(timer);
  timer = null;
}
export async function signInWithGoogle() {
  try { await signInWithPopup(auth, provider); }
  catch (error) {
    if (error?.code === "auth/popup-blocked") { await signInWithRedirect(auth, provider); return; }
    throw error;
  }
}
export async function signOutFromGoogle() {
  syncReady = false;
  if (timer) clearTimeout(timer);
  timer = null;
  await firebaseSignOut(auth);
}
export function initializeCloudSave({ onAuth, onStatus, onConflict, getLocalSave }) {
  statusHandler = onStatus || (() => {});
  conflictHandler = onConflict || (() => {});
  getRedirectResult(auth).catch(error => status(error?.message || "Google sign-in could not be completed.", "error"));
  return onAuthStateChanged(auth, async user => {
    currentUser = user;
    syncReady = false;
    if (timer) clearTimeout(timer);
    timer = null;
    if (onAuth) onAuth(user);
    if (!user) { status("Not connected. Your game is saving on this device.", "info"); return; }
    status("Checking your Cloud Save…", "loading");
    try {
      const snapshot = await getDoc(saveRef(user.uid));
      if (!snapshot.exists()) {
        const localSave = getLocalSave();
        if (localSave) await uploadCloudSave(localSave);
        else { syncReady = true; status("Account connected. Your first game save will sync automatically.", "saved"); }
        return;
      }
      const data = snapshot.data();
      if (data.schemaVersion !== 1 || !data.gameProgress) throw new Error("The Cloud Save format is not supported by this version of Terra Beyond.");
      validate(data.gameProgress);
      conflictHandler(data.gameProgress, data.updatedAt?.toDate?.() || null);
      status("A Cloud Save was found. Choose which save to use.", "conflict");
    } catch (error) {
      status(error instanceof Error ? error.message : "Could not read Cloud Save. Your local save is unchanged.", "error");
    }
  });
}
