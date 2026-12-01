export const MAX_TOASTS = 3;
export const TOAST_DURATION = 5000;
export const DISCOVERY_TOAST_DURATION = 7000;

export function pushToast(queue, toast) {
  return [...queue, toast].slice(-MAX_TOASTS);
}

export function removeToast(queue, id) {
  return queue.filter((toast) => toast.id !== id);
}

export function createGroupedDropToast(items, title = "Collected") {
  const grouped = new Map();
  for (const entry of Array.isArray(items) ? items : []) {
    if (!entry || typeof entry.itemId !== "string" || !Number.isInteger(entry.amount) || entry.amount <= 0) continue;
    grouped.set(entry.itemId, (grouped.get(entry.itemId) || 0) + entry.amount);
  }
  return { title: String(title), items: [...grouped].map(([itemId, amount]) => ({ itemId, amount })) };
}

export function getCraftFailureAdvice(reason) {
  return reason === "already-owned"
    ? "You already own this unique item."
    : reason === "biome-locked"
      ? "Unlock this biome before crafting its recipes."
      : "Gather the required resources before crafting this item.";
}

export function enqueueDiscoveryToast(queue, toast) {
  return [...(Array.isArray(queue) ? queue : []), toast];
}

export function takeNextDiscoveryToast(queue) {
  const pending = Array.isArray(queue) ? queue : [];
  return {
    toast: pending[0] ?? null,
    queue: pending.slice(1),
  };
}
