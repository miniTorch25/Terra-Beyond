import { addInventoryItem, getInventoryCount } from "./inventory-state.js";

export const FURNACE_INPUT_SLOTS = Object.freeze(["A", "B", "C", "D", "E"]);
export const FURNACE_FUEL_SLOTS = Object.freeze(["F", "G", "H"]);
export const FURNACE_UNLOCKED_INPUT_COUNT = 2;
export const FURNACE_CYCLE_SECONDS = 20;
export const FURNACE_FUEL_DURATIONS = Object.freeze({
  item_grass: 1,
  wood_scrap: 2,
  spruce_wood: 4,
  coal: 8,
  peat: 8,
  petrol_can: 20,
});
export const FURNACE_RECIPES = Object.freeze({
  raw_copper: "copper_bar",
  raw_iron: "iron_bar",
  raw_lead: "lead_bar",
  raw_gold: "gold_bar",
  raw_tungsten: "tungsten_bar",
  item_sand: "glass_shard",
  raw_nickel: "nickel_ingot",
  raw_titanium: "titanium_bar",
  raw_cobalt: "cobalt_ingot",
  raw_chromium: "chromium_plate",
});

const emptySlots = (length) => Array.from({ length }, () => null);
const cloneSlots = (slots, length) => Array.from({ length }, (_, index) => {
  const slot = slots?.[index];
  return slot && typeof slot.itemId === "string" && Number.isSafeInteger(slot.count) && slot.count > 0
    ? { itemId: slot.itemId, count: slot.count }
    : null;
});

export function createFurnaceState() {
  return {
    inputs: emptySlots(FURNACE_INPUT_SLOTS.length),
    fuels: emptySlots(FURNACE_FUEL_SLOTS.length),
    progressSeconds: 0,
    fuelRemainingSeconds: 0,
  };
}

export function isFurnaceInputItem(itemId) {
  return Object.hasOwn(FURNACE_RECIPES, itemId);
}

export function isFurnaceFuelItem(itemId) {
  return Object.hasOwn(FURNACE_FUEL_DURATIONS, itemId);
}

export function restoreFurnaceState(saved) {
  if (!saved || typeof saved !== "object") return createFurnaceState();
  const inputs = cloneSlots(saved.inputs, FURNACE_INPUT_SLOTS.length);
  const fuels = cloneSlots(saved.fuels, FURNACE_FUEL_SLOTS.length);
  for (let index = 0; index < inputs.length; index += 1) {
    if (index >= FURNACE_UNLOCKED_INPUT_COUNT || !inputs[index] || !isFurnaceInputItem(inputs[index].itemId)) inputs[index] = null;
  }
  for (let index = 0; index < fuels.length; index += 1) {
    if (!fuels[index] || !isFurnaceFuelItem(fuels[index].itemId)) fuels[index] = null;
  }
  const progressSeconds = Number.isInteger(saved.progressSeconds)
    ? Math.max(0, Math.min(FURNACE_CYCLE_SECONDS - 1, saved.progressSeconds))
    : 0;
  const maxFuelTime = fuels[0] ? FURNACE_FUEL_DURATIONS[fuels[0].itemId] : 0;
  const fuelRemainingSeconds = Number.isInteger(saved.fuelRemainingSeconds)
    && saved.fuelRemainingSeconds > 0
    && saved.fuelRemainingSeconds <= maxFuelTime
    ? saved.fuelRemainingSeconds
    : 0;
  return { inputs, fuels, progressSeconds, fuelRemainingSeconds };
}

export function serializeFurnaceState(state) {
  return {
    inputs: cloneSlots(state?.inputs, FURNACE_INPUT_SLOTS.length),
    fuels: cloneSlots(state?.fuels, FURNACE_FUEL_SLOTS.length),
    progressSeconds: state?.progressSeconds ?? 0,
    fuelRemainingSeconds: state?.fuelRemainingSeconds ?? 0,
  };
}

export function insertFurnaceItem(state, inventoryState, itemId, slotType, slotIndex, amount = Math.min(20, getInventoryCount(inventoryState, itemId))) {
  const isInput = slotType === "input";
  const slots = isInput ? state.inputs : slotType === "fuel" ? state.fuels : null;
  if (!slots || !Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= slots.length) {
    return { success: false, reason: "invalid-slot", furnaceState: state, inventoryState };
  }
  if (isInput && slotIndex >= FURNACE_UNLOCKED_INPUT_COUNT) {
    return { success: false, reason: "locked-slot", furnaceState: state, inventoryState };
  }
  if ((isInput && !isFurnaceInputItem(itemId)) || (!isInput && !isFurnaceFuelItem(itemId))) {
    return { success: false, reason: "invalid-item", furnaceState: state, inventoryState };
  }
  const count = getInventoryCount(inventoryState, itemId);
  if (count < 1) return { success: false, reason: "not-owned", furnaceState: state, inventoryState };
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > count) return { success: false, reason: "invalid-amount", furnaceState: state, inventoryState };
  const current = slots[slotIndex];
  if (current && current.itemId !== itemId) {
    return { success: false, reason: "slot-occupied", furnaceState: state, inventoryState };
  }
  const nextSlots = slots.map((slot, index) => index === slotIndex
    ? { itemId, count: (slot?.count ?? 0) + amount }
    : slot ? { ...slot } : null);
  const furnaceState = isInput
    ? { ...state, inputs: nextSlots }
    : { ...state, fuels: nextSlots };
  return {
    success: true,
    furnaceState,
    inventoryState: { ...inventoryState, counts: { ...inventoryState.counts, [itemId]: count - amount } },
  };
}

export function removeFurnaceSlotItem(state, inventoryState, slotType, slotIndex) {
  const isInput = slotType === "input";
  const slots = isInput ? state.inputs : slotType === "fuel" ? state.fuels : null;
  if (!slots || !Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= slots.length) {
    return { success: false, reason: "invalid-slot", furnaceState: state, inventoryState };
  }
  if (isInput && slotIndex >= FURNACE_UNLOCKED_INPUT_COUNT) {
    return { success: false, reason: "locked-slot", furnaceState: state, inventoryState };
  }
  if (!slots[slotIndex]) return { success: false, reason: "empty-slot", furnaceState: state, inventoryState };
  if (!isInput && slotIndex === 0 && state.fuelRemainingSeconds > 0) {
    return { success: false, reason: "fuel-burning", furnaceState: state, inventoryState };
  }
  const current = slots[slotIndex];
  const nextInventory = addInventoryItem(inventoryState, current.itemId, current.count);
  const nextSlots = slots.map((slot, index) => index === slotIndex ? null : slot ? { ...slot } : null);
  return {
    success: true,
    furnaceState: isInput ? { ...state, inputs: nextSlots } : { ...state, fuels: nextSlots },
    inventoryState: nextInventory,
  };
}

function compactFuelSlots(fuels) {
  const remaining = fuels.filter(Boolean).map(slot => ({ ...slot }));
  return [...remaining, ...emptySlots(FURNACE_FUEL_SLOTS.length - remaining.length)];
}

export function advanceFurnace(state, inventoryState, elapsedSeconds = 1, cycleSeconds = FURNACE_CYCLE_SECONDS) {
  if (!Number.isInteger(elapsedSeconds) || elapsedSeconds < 1) {
    throw new RangeError("Elapsed furnace time must be a positive integer.");
  }
  if (!Number.isInteger(cycleSeconds) || cycleSeconds < 1 || cycleSeconds > FURNACE_CYCLE_SECONDS) {
    throw new RangeError("Furnace cycle must be between 1 and the base cycle duration.");
  }
  let next = {
    ...state,
    inputs: cloneSlots(state.inputs, FURNACE_INPUT_SLOTS.length),
    fuels: cloneSlots(state.fuels, FURNACE_FUEL_SLOTS.length),
  };
  let nextInventory = inventoryState;
  const completed = [];
  let changed = false;

  for (let second = 0; second < elapsedSeconds; second += 1) {
    if (!next.inputs.some(slot => slot && slot.count > 0)) break;

    if (next.fuelRemainingSeconds <= 0) {
      next.fuels = compactFuelSlots(next.fuels);
      const activeFuel = next.fuels[0];
      if (!activeFuel) {
        const progress = Math.max(0, next.progressSeconds - 1);
        if (progress !== next.progressSeconds) {
          next.progressSeconds = progress;
          changed = true;
        }
        continue;
      }
      next.fuelRemainingSeconds = FURNACE_FUEL_DURATIONS[activeFuel.itemId];
    }

    next.fuelRemainingSeconds -= 1;
    next.progressSeconds = Math.min(cycleSeconds, next.progressSeconds + 1);
    changed = true;

    if (next.fuelRemainingSeconds === 0) {
      const activeFuel = next.fuels[0];
      if (activeFuel) {
        const remainingCount = activeFuel.count - 1;
        next.fuels = compactFuelSlots([
          remainingCount > 0 ? { ...activeFuel, count: remainingCount } : null,
          ...next.fuels.slice(1),
        ]);
      }
    }

    if (next.progressSeconds >= cycleSeconds) {
      next.inputs = next.inputs.map((slot, index) => {
        if (!slot || slot.count < 1) return null;
        const resultId = FURNACE_RECIPES[slot.itemId];
        if (!resultId) return slot;
        nextInventory = addInventoryItem(nextInventory, resultId, 1);
        completed.push({ slot: FURNACE_INPUT_SLOTS[index], inputItemId: slot.itemId, itemId: resultId, amount: 1 });
        return slot.count > 1 ? { ...slot, count: slot.count - 1 } : null;
      });
      next.progressSeconds = 0;
    }
  }

  return { furnaceState: next, inventoryState: nextInventory, completed, changed };
}
