import { test as base, expect } from "@playwright/test";

const appModule = `
export function initializeApp(config) {
  return { name: "[DEFAULT]", options: config };
}
`;

const authModule = `
function getState() {
  if (!window.__TB_E2E_FIREBASE_AUTH__) {
    const hasInitialUser = Object.prototype.hasOwnProperty.call(window, "__TB_E2E_INITIAL_USER__");
    const authStorageKey = "__tb_e2e_firebase_auth_user";
    const hasStoredUser = localStorage.getItem(authStorageKey) !== null;
    window.__TB_E2E_FIREBASE_AUTH__ = {
      currentUser: hasInitialUser
        ? window.__TB_E2E_INITIAL_USER__
        : hasStoredUser
          ? JSON.parse(localStorage.getItem(authStorageKey))
          : { uid: "terra-beyond-e2e-user", displayName: "Test Player", email: "test@example.com" },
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
  auth.currentUser = window.__TB_E2E_NEXT_AUTH_USER__
    || { uid: "terra-beyond-e2e-user", displayName: "Test Player", email: "test@example.com" };
  localStorage.setItem("__tb_e2e_firebase_auth_user", JSON.stringify(auth.currentUser));
  delete window.__TB_E2E_NEXT_AUTH_USER__;
  for (const callback of auth.listeners) callback(auth.currentUser);
}
export async function signInWithRedirect(auth) {
  return signInWithPopup(auth);
}
export async function signOut(auth) {
  auth.currentUser = null;
  localStorage.setItem("__tb_e2e_firebase_auth_user", "null");
  for (const callback of auth.listeners) callback(null);
}
`;

const firestoreModule = `
const CLOUD_KEY = "__tb_e2e_firestore_user_save";
const USER_SAVE_PREFIX = CLOUD_KEY + ":";
export function getFirestore() { return {}; }
export function doc(db, collection, userId) {
  return { path: collection + "/" + userId, userId };
}
export async function getDoc(reference) {
  if (window.__TB_E2E_FIRESTORE_GET_DOC_ERROR__) {
    throw new Error("Mock Cloud Save read failed.");
  }
  const delays = window.__TB_E2E_FIRESTORE_GET_DOC_DELAY__ || {};
  const delay = Number(delays[reference.userId] || 0);
  if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
  const raw = localStorage.getItem(USER_SAVE_PREFIX + reference.userId)
    || (reference.userId === "terra-beyond-e2e-user" ? localStorage.getItem(CLOUD_KEY) : null);
  const value = raw ? JSON.parse(raw) : null;
  return { exists: () => Boolean(value), data: () => value };
}
export async function setDoc(reference, value) {
  if (window.__TB_E2E_FIRESTORE_SET_DOC_ERROR__) {
    throw new Error("Mock Cloud Save write failed.");
  }
  window.__TB_E2E_CLOUD_SET_DOC_COUNT__ = (window.__TB_E2E_CLOUD_SET_DOC_COUNT__ || 0) + 1;
  const serialized = JSON.stringify(value);
  localStorage.setItem(USER_SAVE_PREFIX + reference.userId, serialized);
  // Keep a latest-write alias for existing browser assertions. Track its owner
  // so a reset can only remove the active account's alias.
  localStorage.setItem(CLOUD_KEY, serialized);
  localStorage.setItem(CLOUD_KEY + ":owner", reference.userId);
  // Legacy key mirror is test-only. Existing browser tests use it to inspect the
  // serialized game save; production code never writes gameplay progress there.
  if (value && value.gameProgress) {
    // Defer the legacy assertion mirror until the production migration
    // callback has removed the device save.
    setTimeout(() => {
      const latest = localStorage.getItem(USER_SAVE_PREFIX + reference.userId);
      if (latest !== serialized) return;
      if (window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ !== true) {
        localStorage.setItem("terra-beyond-game-save", JSON.stringify(value.gameProgress));
      }
    }, 0);
  }
}
export async function runTransaction(db, callback) {
  const writes = [];
  const transaction = {
    get: getDoc,
    set(reference, value) { writes.push({ reference, value }); },
  };
  const result = await callback(transaction);
  for (const write of writes) await setDoc(write.reference, write.value);
  return result;
}
export async function deleteDoc(reference) {
  if (window.__TB_E2E_FIRESTORE_DELETE_ERROR__) {
    throw new Error("Mock Cloud Save deletion failed.");
  }
  window.__TB_E2E_CLOUD_DELETE_DOC_COUNT__ = (window.__TB_E2E_CLOUD_DELETE_DOC_COUNT__ || 0) + 1;
  localStorage.setItem(CLOUD_KEY + ":delete-count", String(Number(localStorage.getItem(CLOUD_KEY + ":delete-count") || 0) + 1));
  localStorage.removeItem(USER_SAVE_PREFIX + reference.userId);
  if (localStorage.getItem(CLOUD_KEY + ":owner") === reference.userId) {
    localStorage.removeItem(CLOUD_KEY);
    localStorage.removeItem(CLOUD_KEY + ":owner");
    localStorage.removeItem("terra-beyond-game-save");
  }
}
export function serverTimestamp() { return null; }
`;

export const test = base.extend({
  page: async ({ page }, use) => {
    page.on("pageerror", error => {
      console.error("[Browser page error]", error.stack || error.message);
    });
    page.on("console", message => {
      if (message.type() === "error") {
        console.error("[Browser console error]", message.text());
      }
    });
    page.on("requestfailed", request => {
      console.error("[Browser request failed]", request.url(), request.failure()?.errorText || "unknown error");
    });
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

const INVENTORY_CATEGORY_ORDER = ["item", "liquid", "tool", "sword", "artifact", "skill_tree"];
const INVENTORY_CATEGORY_LABELS = {
  item: "Item",
  liquid: "Liquid",
  tool: "Tool",
  sword: "Sword",
  artifact: "Artifact",
  skill_tree: "Skill Tree",
};

/**
 * Select a category through the current Previous/Next Inventory navigation.
 * Tests should exercise the same navigation controls that players use.
 */
export async function navigateToCategory(page, category) {
  const targetIndex = INVENTORY_CATEGORY_ORDER.indexOf(category);
  if (targetIndex < 0) throw new Error("Unknown Inventory category: " + category);

  const label = page.locator("#inventory-category-label");
  const currentText = await label.textContent();
  const match = currentText?.match(/\[(\d+)\/(\d+)\]/);
  if (!match) throw new Error("Inventory category position is missing");

  const currentIndex = Number(match[1]) - 1;
  const steps = (targetIndex - currentIndex + INVENTORY_CATEGORY_ORDER.length)
    % INVENTORY_CATEGORY_ORDER.length;
  for (let step = 0; step < steps; step += 1) {
    await page.locator("#inventory-category-next").click();
  }

  await expect(label).toHaveText(
    INVENTORY_CATEGORY_LABELS[category] + " [" + (targetIndex + 1)
      + "/" + INVENTORY_CATEGORY_ORDER.length + "]"
  );
}

