import { test as base, expect } from "@playwright/test";

const appModule = `
export function initializeApp(config) {
  return { name: "[DEFAULT]", options: config };
}
`;

const authModule = `
function getState() {
  if (!window.__TB_E2E_FIREBASE_AUTH__) {
    window.__TB_E2E_FIREBASE_AUTH__ = {
      currentUser: { uid: "terra-beyond-e2e-user", displayName: "Test Player", email: "test@example.com" },
      listeners: new Set(),
    };
  }
  return window.__TB_E2E_FIREBASE_AUTH__;
}
export function getAuth() { return getState(); }
export class GoogleAuthProvider {
  setCustomParameters() {}
}
export function onAuthStateChanged(auth, callback) {
  auth.listeners.add(callback);
  queueMicrotask(() => callback(auth.currentUser));
  return () => auth.listeners.delete(callback);
}
export async function getRedirectResult() { return null; }
export async function signInWithPopup(auth) {
  auth.currentUser = { uid: "terra-beyond-e2e-user", displayName: "Test Player", email: "test@example.com" };
  for (const callback of auth.listeners) callback(auth.currentUser);
}
export async function signInWithRedirect(auth) {
  return signInWithPopup(auth);
}
export async function signOut(auth) {
  auth.currentUser = null;
  for (const callback of auth.listeners) callback(null);
}
`;

const firestoreModule = `
const CLOUD_KEY = "__tb_e2e_firestore_user_save";
export function getFirestore() { return {}; }
export function doc(db, collection, userId) { return { path: collection + "/" + userId }; }
export async function getDoc(reference) {
  const raw = localStorage.getItem(CLOUD_KEY);
  const value = raw ? JSON.parse(raw) : null;
  return { exists: () => Boolean(value), data: () => value };
}
export async function setDoc(reference, value) {
  localStorage.setItem(CLOUD_KEY, JSON.stringify(value));
  // Legacy key mirror is test-only. Existing browser tests use it to inspect the
  // serialized game save; production code never writes gameplay progress there.
  if (value && value.gameProgress) {
    // Defer the legacy assertion mirror until the production migration
    // callback has removed the device save.
    setTimeout(() => {
      localStorage.setItem("terra-beyond-game-save", JSON.stringify(value.gameProgress));
    }, 0);
  }
}
export function serverTimestamp() { return null; }
`;

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      window.__TB_E2E_CLOUD__ = true;
    });
    await page.route("https://www.gstatic.com/firebasejs/**", async route => {
      const pathname = new URL(route.request().url()).pathname;
      const filename = pathname.slice(pathname.lastIndexOf("/") + 1);
      const bodies = {
        "firebase-app.js": appModule,
        "firebase-auth.js": authModule,
        "firebase-firestore.js": firestoreModule,
      };
      const body = bodies[filename];
      if (!body) {
        await route.continue();
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/javascript; charset=utf-8",
        body,
      });
    });
    await use(page);
  },
});

export { expect };
