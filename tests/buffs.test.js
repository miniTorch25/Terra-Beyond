import test from "node:test";
import assert from "node:assert/strict";
import {
  BUFF_DURATION_MS,
  advanceBuffState,
  coolHotPenaltyWithColdWater,
  createBuffState,
  getActiveBuffs,
  getArtifactBuffCooldownMultiplier,
  getHotPenaltyPercent,
  getMiningCooldownMs,
  isFurnaceWorking,
  getCurseOfRegressionsBuff,
  getBuffDisplayMetric,
  getBuffDisplayCountdownMs,
  BUFF_DISPLAY_EXPANDED_DURATION_MS,
  BUFF_ENCYCLOPEDIA,
  BUFF_SAMPLE_ITEMS,
  getBuffDisplayItems,
} from "../src/buffs.js";

const workingFurnace = {
  queue: [{ recipe: { id: "copper_bar" }, count: 1 }],
  activeSlotIndex: 0,
  burningFuelItemId: "coal",
  fuelRemainingSeconds: 4,
};

test("Buff Encyclopedia lists every implemented Buff with complete information, regardless of active state", () => {
  assert.deepEqual(BUFF_ENCYCLOPEDIA.map(buff => buff.id), [
    "warm","heat","freezing","hot","suffocation","peaceful","curse-of-regressions",
  ]);
  for (const buff of BUFF_ENCYCLOPEDIA) {
    assert.ok(buff.name && buff.icon && buff.summary && buff.effect && buff.mechanics && buff.condition, buff.id);
    assert.ok(Array.isArray(buff.biomes) && buff.biomes.length > 0, buff.id);
    assert.ok(["available","conditional","coming-soon"].includes(buff.status), buff.id);
  }
  assert.equal(BUFF_ENCYCLOPEDIA.find(buff => buff.id === "curse-of-regressions").status,"conditional");
});

test("Warm only exists while the Furnace is actively processing with burning fuel", () => {
  assert.equal(isFurnaceWorking(workingFurnace), true);
  assert.equal(isFurnaceWorking({ ...workingFurnace, fuelRemainingSeconds: 0 }), false);
  assert.equal(isFurnaceWorking({ ...workingFurnace, burningFuelItemId: null }), false);
  assert.equal(isFurnaceWorking({ ...workingFurnace, activeSlotIndex: null }), false);
  const { state } = advanceBuffState(createBuffState(), {
    biomeId: "tundra", furnaceState: workingFurnace, elapsedMs: 1000,
  });
  assert.equal(state.freezingRemainingMs, 0);
  assert.ok(getActiveBuffs(state, workingFurnace, "tundra").some(buff => buff.id === "warm"));
  assert.equal(getActiveBuffs(state, workingFurnace, "tundra").some(buff => buff.id === "freezing"), false);
});

test("Freezing refreshes in Tundra, expires after leaving, and adds 0.25 seconds of Mining Cooldown", () => {
  let state = advanceBuffState(createBuffState(), { biomeId: "tundra", elapsedMs: 1000 }).state;
  assert.equal(state.freezingRemainingMs, BUFF_DURATION_MS.freezing);
  assert.equal(getMiningCooldownMs(state, null), 250);
  state = advanceBuffState(state, { biomeId: "tundra", elapsedMs: 19_000 }).state;
  assert.equal(state.freezingRemainingMs, BUFF_DURATION_MS.freezing);
  state = advanceBuffState(state, { biomeId: "plains", elapsedMs: 19_999 }).state;
  assert.equal(state.freezingRemainingMs, 1);
  state = advanceBuffState(state, { biomeId: "plains", elapsedMs: 1 }).state;
  assert.equal(state.freezingRemainingMs, 0);
});

test("Hot builds at one percentage point per second, caps at 45%, and recovers outside hot biomes", () => {
  let state = createBuffState();
  state = advanceBuffState(state, { biomeId: "desert", elapsedMs: 30_000 }).state;
  assert.equal(state.hotPenaltyPercent, 30);
  state = advanceBuffState(state, { biomeId: "desert", elapsedMs: 30_000 }).state;
  assert.equal(state.hotPenaltyPercent, 45);
  assert.equal(getHotPenaltyPercent(state, null), 45);
  state = advanceBuffState(state, { biomeId: "plains", elapsedMs: 12_000 }).state;
  assert.equal(state.hotPenaltyPercent, 33);
  assert.equal(state.hotRemainingMs, 8_000);
});

test("Warm and Hot grant Heat and raise the Hot cap to 90%; removing Warm restores 45% immediately", () => {
  let state = advanceBuffState(createBuffState(), {
    biomeId: "desert", furnaceState: workingFurnace, elapsedMs: 60_000,
  }).state;
  assert.equal(state.hotPenaltyPercent, 60);
  assert.ok(getActiveBuffs(state, workingFurnace, "desert").some(buff => buff.id === "heat"));
  assert.equal(getHotPenaltyPercent(state, workingFurnace), 60);
  const capped = advanceBuffState(state, { biomeId: "desert", furnaceState: workingFurnace, elapsedMs: 60_000 }).state;
  assert.equal(capped.hotPenaltyPercent, 90);
  assert.equal(getHotPenaltyPercent(state, workingFurnace, "tundra"), 45);
  assert.equal(getHotPenaltyPercent(state, null), 45);
  assert.equal(getActiveBuffs(state, null, "desert").some(buff => buff.id === "heat"), false);
  const outside = advanceBuffState(state, { biomeId: "tundra", furnaceState: workingFurnace, elapsedMs: 0 });
  assert.equal(outside.state.hotPenaltyPercent, 45);
  assert.equal(getActiveBuffs(outside.state, workingFurnace, "tundra").some(buff => buff.id === "heat"), false);
});

test("Cold Water reduces Heat's Hot penalty by five percentage points and Hot clears at zero", () => {
  const state = advanceBuffState(createBuffState(), {
    biomeId: "desert", furnaceState: workingFurnace, elapsedMs: 8_000,
  }).state;
  const cooled = coolHotPenaltyWithColdWater(state, workingFurnace, "desert");
  assert.equal(cooled.success, true);
  assert.equal(cooled.reducedPercent, 5);
  assert.equal(cooled.state.hotPenaltyPercent, 3);
  const cleared = coolHotPenaltyWithColdWater(
    { ...state, hotPenaltyPercent: 4 }, workingFurnace, "desert",
  );
  assert.equal(cleared.state.hotPenaltyPercent, 0);
  assert.equal(getActiveBuffs(cleared.state, workingFurnace, "desert").some(buff => buff.id === "heat"), false);
});


test("Cold Water reduces Hot without requiring Heat", () => {
  const hotWithoutHeat = advanceBuffState(createBuffState(), {
    biomeId: "desert", elapsedMs: 8_000,
  }).state;
  assert.equal(hotWithoutHeat.hotPenaltyPercent, 8);
  assert.equal(getActiveBuffs(hotWithoutHeat, null, "desert").some(buff => buff.id === "heat"), false);

  const cooled = coolHotPenaltyWithColdWater(hotWithoutHeat, null, "desert");
  assert.equal(cooled.success, true);
  assert.equal(cooled.reducedPercent, 5);
  assert.equal(cooled.state.hotPenaltyPercent, 3);

  const unchanged = coolHotPenaltyWithColdWater(
    { ...hotWithoutHeat, hotPenaltyPercent: 0 }, null, "desert",
  );
  assert.equal(unchanged.success, false);
  assert.equal(unchanged.state.hotPenaltyPercent, 0);
});

test("Suffocation drains Air in Sunken Sea, teleports at zero, then recovers at four points per second", () => {
  let result = advanceBuffState(createBuffState(), { biomeId: "ocean", elapsedMs: 10_000 });
  assert.equal(result.state.suffocationAirPercent, 75);
  assert.equal(result.shouldTeleport, false);
  assert.equal(getMiningCooldownMs(result.state, null), 750);
  result = advanceBuffState(result.state, { biomeId: "ocean", elapsedMs: 30_000 });
  assert.equal(result.state.suffocationAirPercent, 0);
  assert.equal(result.shouldTeleport, true);
  result = advanceBuffState(result.state, { biomeId: "plains", elapsedMs: 10_000 });
  assert.equal(result.state.suffocationAirPercent, 40);
  result = advanceBuffState(result.state, { biomeId: "ocean", elapsedMs: 4_000 });
  assert.equal(result.state.suffocationAirPercent, 30);
  result = advanceBuffState(result.state, { biomeId: "plains", elapsedMs: 17_500 });
  assert.equal(result.state.suffocationAirPercent, null);
});

test("Peaceful grants ten seconds in Plains without refreshing while active and stacks with Skill Tree cooldown reduction", () => {
  let state = advanceBuffState(createBuffState(), { biomeId: "plains", elapsedMs: 250 }).state;
  assert.equal(state.peacefulRemainingMs, BUFF_DURATION_MS.peaceful);
  state = advanceBuffState(state, { biomeId: "plains", elapsedMs: 4_000 }).state;
  assert.equal(state.peacefulRemainingMs, 6_000);
  assert.equal(getArtifactBuffCooldownMultiplier(state, null, "plains"), 0.75);
  state = advanceBuffState(state, { biomeId: "desert", elapsedMs: 6_000 }).state;
  assert.equal(state.peacefulRemainingMs, 0);
  state = advanceBuffState(state, { biomeId: "plains", elapsedMs: 250 }).state;
  assert.equal(state.peacefulRemainingMs, BUFF_DURATION_MS.peaceful);
});

test("Freezing and Suffocation cooldown penalties add together", () => {
  const state = createBuffState({
    freezingRemainingMs: 5000,
    suffocationAirPercent: 50,
  });
  assert.equal(getMiningCooldownMs(state, null), 1000);
});


test("Curse of Regressions maps Multi-Prestige x2 through x5 to levels I through IV", () => {
  const volcano = { id: "lava_fields", name: "Volcano" };
  assert.equal(getCurseOfRegressionsBuff(1, volcano, new Set()), null);
  assert.equal(getCurseOfRegressionsBuff(2, volcano, new Set()).level, "I");
  assert.equal(getCurseOfRegressionsBuff(3, volcano, new Set()).level, "II");
  assert.equal(getCurseOfRegressionsBuff(4, volcano, new Set()).level, "III");
  assert.equal(getCurseOfRegressionsBuff(5, volcano, new Set()).level, "IV");
  assert.equal(getCurseOfRegressionsBuff(5, volcano, new Set(["lava_fields"])), null);
});

test("Curse of Regressions appears in the active Buff list with its batch SP multiplier", () => {
  const curse = getCurseOfRegressionsBuff(2, { id: "lava_fields", name: "Volcano" }, new Set());
  const active = getActiveBuffs(createBuffState(), null, "plains", curse);
  assert.equal(active[0].id, "curse-of-regressions");
  assert.equal(active[0].level, "I");
  assert.equal(active[0].spMultiplier, 2);
  assert.match(active[0].description, /Block Damage -25%/);
});

 
test("Buff Display metrics show Hot penalty, Air, and each Buff's active effect", () => {
  const state = createBuffState({
    hotPenaltyPercent: 27.4,
    suffocationAirPercent: 62.2,
    freezingRemainingMs: 8_500,
    peacefulRemainingMs: 4_000,
  });
  assert.equal(getBuffDisplayMetric("hot", state, null, "desert"), "-27%");
  assert.equal(getBuffDisplayMetric("suffocation", state, null, "ocean"), "62%");
  assert.equal(getBuffDisplayMetric("curse-of-regressions", state, null, "plains", 4), "-25%");
  assert.equal(getBuffDisplayMetric("freezing", state, null, "tundra"), "+0.25s");
  assert.equal(getBuffDisplayMetric("peaceful", state, null, "plains"), "-25%");
  assert.equal(getBuffDisplayMetric("heat", state, workingFurnace, "desert"), "90%");
  assert.equal(getBuffDisplayMetric("warm", state, workingFurnace, "plains"), "SAFE");
});

test("Buff Display countdowns match the remaining effect or the meter's safe return time", () => {
  const state = createBuffState({
    hotPenaltyPercent: 12.5,
    suffocationAirPercent: 50,
    freezingRemainingMs: 7_250,
    peacefulRemainingMs: 3_000,
  });
  assert.equal(BUFF_DISPLAY_EXPANDED_DURATION_MS, 5_000);
  assert.equal(getBuffDisplayCountdownMs("freezing", state, "tundra"), 7_250);
  assert.equal(getBuffDisplayCountdownMs("hot", state, "plains"), 12_500);
  assert.equal(getBuffDisplayCountdownMs("hot", state, "desert"), Infinity);
  assert.equal(getBuffDisplayCountdownMs("suffocation", state, "ocean"), 20_000);
  assert.equal(getBuffDisplayCountdownMs("suffocation", state, "plains"), 12_500);
  assert.equal(getBuffDisplayCountdownMs("peaceful", state, "plains"), 3_000);
  assert.equal(getBuffDisplayCountdownMs("curse-of-regressions", state, "plains"), null);
});


test("Sample Buff fixtures are four display-only entries, not gameplay Buffs", () => {
  assert.equal(BUFF_SAMPLE_ITEMS.length, 4);
  assert.deepEqual(BUFF_SAMPLE_ITEMS.map(buff => buff.id), ["sample-1", "sample-2", "sample-3", "sample-4"]);
  assert.ok(BUFF_SAMPLE_ITEMS.every(buff => buff.name === "Sample" && buff.isSample === true));
  assert.deepEqual(BUFF_SAMPLE_ITEMS.map(buff => [buff.sampleMetric, buff.sampleTimeLabel]), [
    ["90%", "12s"], ["SAFE", ""], ["", "8s"], ["", ""],
  ]);
  assert.deepEqual(getBuffDisplayItems([], false), []);
  assert.equal(getBuffDisplayItems([], true).length, 4);
  assert.equal(getBuffDisplayItems([{ id: "peaceful" }], true).length, 5);
  assert.equal(getActiveBuffs(createBuffState(), null, "plains").some(buff => buff.isSample), false);
});
