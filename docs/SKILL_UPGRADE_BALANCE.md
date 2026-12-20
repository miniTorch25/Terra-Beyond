# Skill Upgrade System — SP Costs & Prestige Estimate

**Status:** Balance proposal for future implementation. This document does not change gameplay code.  
**Calculation baseline:** `main` at commit `147e913be9960d3788bcde94b15f47b2e7471b3b` (2026-12-19).

## 1. Cost rules and assumptions

- All prices are **Skill Points (SP)**. A rank's price is paid each time that rank is purchased.
- For banded prices, the band is based on the new rank being purchased, not the number of SP already spent elsewhere.
- The proposed `.1` upgrades unlock after their matching main upgrade is maxed. A #4.1 and #4.2 are independent branches after Critical Hit is unlocked.
- A #2.2 and A #3.2 are one-time Passive unlocks. Their effect is based on the player's **current total Prestige level**: `min(Prestige, 12) × 25%`, capped at +300%. Unlocking them does not start a new Prestige counter.
- B #1 grants +1 Extra Loot when Extra Drop Chance is first unlocked; B #1.1 can add up to nine more, for +10 Extra Loot at its maximum.
- B #5.1 starts at a base multiplier of ×1. Its four purchases raise the multiplier to ×2, ×3, ×4, then ×5.
- B #5.2 grants +15 SP each time the player Prestiges **after** the upgrade has been purchased. It does not pay retroactively.
- The estimates assume upgrades are permanent, with no reset/refund mechanic. A different refund policy would not change the initial purchase totals but would change the long-term economy.
- Costs for entries marked Disabled are provisional planning values only. They remain unavailable until explicitly enabled. D costs are placeholders because those mechanisms do not yet exist.

## 2. A — Combat & Damage

| ID | Upgrade | Max ranks / effect | Proposed price per purchase | Total SP |
|---|---|---:|---|---:|
| A #1 | Base Dmg +0.25 | 100 ranks; +25 | Ranks 1–20: 3; 21–40: 4; 41–60: 5; 61–80: 6; 81–100: 7 | 500 |
| A #1.1 | Base Dmg +1% | 260 ranks; +260% | Ranks 1–20: 5; then +1 SP per 20 ranks; ranks 241–260: 17 | 2,860 |
| A #2 | Block Dmg +0.25 | 100 ranks; +25 | Ranks 1–20: 4; 21–40: 5; 41–60: 6; 61–80: 7; 81–100: 8 | 600 |
| A #2.1 | Block Dmg +0.25% | 1,000 ranks; +250% | Ranks 1–100: 6; then +1 SP per 100 ranks; ranks 901–1,000: 15 | 10,500 |
| A #2.2 | Block Dmg +25% per Prestige | One-time Passive; max +300% at Prestige 12 | 1,000 once | 1,000* |
| A #3 | Mob Dmg +0.25 | 100 ranks; +25 | Same price bands as A #2 | 600 |
| A #3.1 | Mob Dmg +0.25% | 1,000 ranks; +250% | Same price bands as A #2.1 | 10,500 |
| A #3.2 | Mob Dmg +25% per Prestige | One-time Passive; max +300% at Prestige 12 | 1,000 once | 1,000* |
| A #4 | Unlock Critical Hit | One-time unlock; initial +1% Crit Chance and +50% Crit Damage | 150 once | 150 |
| A #4.1 | Critical Chance +1% | 59 ranks; +59% | Ranks 1–10: 5; 11–20: 6; 21–30: 7; 31–40: 8; 41–50: 9; 51–59: 10 | 440 |
| A #4.2 | Critical Damage +7% | 50 ranks; +350% | Ranks 1–10: 7; 11–20: 8; 21–30: 9; 31–40: 10; 41–50: 11 | 450 |

**A subtotal:** 26,600 SP for currently enabled entries; 28,600 SP including the two Disabled Passive unlocks.

## 3. B — Utility & Efficiency

| ID | Upgrade | Max ranks / effect | Proposed price per purchase | Total SP |
|---|---|---:|---|---:|
| B #1 | Extra Drop Chance +5% | 20 ranks; +100% | Ranks 1–5: 5; 6–10: 6; 11–15: 7; 16–20: 8 | 130 |
| B #1.1 | Extra Loot +1 | 9 ranks; +9, in addition to the initial +1 from B #1 | Ranks 1–3: 20; 4–6: 30; 7–9: 40 | 270 |
| B #2 | Artifact CD Reduce -1% | 50 ranks; -50% | Ranks 1–10: 6; 11–20: 7; 21–30: 8; 31–40: 9; 41–50: 10 | 400 |
| B #2.1 | Artifact Use Limit +1 | 15 ranks; +15 | Ranks 1–5: 20; 6–10: 25; 11–15: 30 | 375 |
| B #3 | Extra Fuel Point +0.25s | 40 ranks; +10s | Ranks 1–10: 4; 11–20: 5; 21–30: 6; 31–40: 7 | 220 |
| B #3.1 | Smelt Time Reduce -0.5s | 38 ranks; -19s | Ranks 1–10: 6; 11–20: 7; 21–30: 8; 31–38: 9 | 282 |
| B #4 | Liquid Yield +10% | 4 ranks; +40% | Rank 1: 20; rank 2: 30; rank 3: 40; rank 4: 50 | 140 |
| B #4.1 | Bucket Extraction +1% | 10 ranks; +10% | Ranks 1–5: 8; 6–10: 10 | 90 |
| B #5 | Biome Cost -0.5% | 150 ranks; -75% | Ranks 1–25: 5; 26–50: 6; 51–75: 7; 76–100: 8; 101–125: 9; 126–150: 10 | 1,125 |
| B #5.1 | Block Discovery Point +×1 | 4 ranks; multiplier ×1 → ×5 | Rank 1: 150; rank 2: 250; rank 3: 400; rank 4: 600 | 1,400 |
| B #5.2 | Extra SP From Prestige +15 | One-time unlock; +15 SP per later Prestige | 1,000 once | 1,000 |

**B subtotal:** 5,432 SP.

## 4. C — Unlock & Retention

| ID | Upgrade | Max ranks / effect | Proposed price per purchase | Total SP |
|---|---|---:|---|---:|
| C #1 | Unlock Tool Slot +1 | 2 ranks; +2 slots | Rank 1: 100; rank 2: 250 | 350 |
| C #2 | Unlock Sword Slot +1 | 2 ranks; +2 slots | Rank 1: 100; rank 2: 250 | 350 |
| C #3 | Unlock Furnace Slot +1 | 7 ranks; +7 slots | 75, 100, 150, 225, 325, 450, 600 | 1,925 |
| C #4 | Keep Artifacts on Prestige | One-time unlock | 750 once | 750 |
| C #5 | Keep equipped Tools/Swords on Prestige | One-time unlock; Disabled | 1,000 once | 1,000* |

**C subtotal:** 3,375 SP for currently enabled entries; 4,375 SP including the Disabled C #5.

## 5. D — Future Mechanisms

These prices are placeholders only and are excluded from the A–C implementation budget until the mechanisms are designed.

| ID | Upgrade | Proposed price | Status |
|---|---|---:|---|
| D #1 | Unlock Mob Spawn Mechanism | 1,500 SP once | Disabled |
| D #2 | Unlock Buff/Debuff Mechanism | 1,800 SP once | Disabled |

**D placeholder subtotal:** 3,300 SP.

## 6. Total upgrade budget

| Scope | Total SP |
|---|---:|
| A–C: currently enabled entries only | **35,407** |
| A–C: including Disabled A #2.2, A #3.2, and C #5 at their provisional prices | **38,407** |
| A–D: including the provisional D mechanism prices | **41,707** |

The primary full-plan budget is **38,407 SP for A–C**. The **41,707 SP** figure is a future-facing estimate that also includes the two D placeholders; it should not be treated as final until Mob Spawn and Buff/Debuff are designed.

## 7. Prestige income baseline

The current game source awards:
- **+5 SP** when a Prestige is performed.
- **+1 SP** for each newly discovered block after the player's first Prestige. The discovered-block set is cleared on each Prestige, so a block can award discovery SP again in the next Prestige cycle.
- The new plan has no additional SP reward for biome unlocks, so biome unlock rewards are not included in this estimate.

The current game contains **46 unique discoverable block IDs**:
- 44 across the eight main biomes.
- 2 additional unique IDs in the playable Plains River sub-biome; its Grass and Cobblestone entries reuse existing block IDs.

Assuming the player unlocks and discovers all 46 block IDs every Prestige cycle:
- Before B #5.1 and B #5.2: 5 + 46 = **51 SP per Prestige cycle**.
- After B #5.1 reaches ×5 and B #5.2 is active: 5 + 15 + (46 × 5) = **250 SP per Prestige cycle**.

This assumes unlimited Prestige, full access to all current biomes and Plains River on every cycle, and no missed block discoveries. It excludes any existing SP balance or recovered SP from older saves.

## 8. Simulated time to unlock the SP engine and max the upgrades

To avoid dividing the full budget by the maximum income and understating the early game, the estimate prioritizes the B #5 progression first:

| Milestone | Prestige reached |
|---|---:|
| B #5 Biome Cost reaches 150/150 | 23 |
| B #5.1 Discovery multiplier reaches ×2 | 25 |
| B #5.1 reaches ×3 | 28 |
| B #5.1 reaches ×4 | 31 |
| B #5.1 reaches ×5 | 34 |
| B #5.2 +15 SP per Prestige is purchased; B #5 engine is fully maxed | 38 |

At the end of Prestige 38, the simulation leaves **48 SP** unspent. Each subsequent full Prestige cycle then earns 250 SP.

| Completion target | Additional Prestige after #5 engine | Total Prestige |
|---|---:|---:|
| A–C, currently enabled entries only (35,407 SP) | 128 | **166** |
| A–C, including the three Disabled entries (38,407 SP) | 140 | **178** |
| A–D, including the provisional D prices (41,707 SP) | 153 | **191** |

### Main estimate

- **178 Prestiges** is the planning estimate to max every A–C upgrade, including the currently Disabled A #2.2, A #3.2, and C #5 entries, using the provisional costs in this document.
- **191 Prestiges** is the expanded estimate if D #1 and D #2 are later implemented at the placeholder prices shown above.
- **166 Prestiges** covers only entries currently marked available.

These are optimistic, full-discovery estimates. A player who does not revisit all biomes and discover all 46 block IDs each cycle will earn fewer SP and require more Prestiges. Spending SP on upgrades outside the B #5 path before the SP engine is maxed can also delay the point at which the 250-SP cycle begins. The exact gameplay total will change if the number of unique blocks, Prestige reward, or discovery reward changes.

## 9. Implementation notes

Before implementation, confirm these remaining behavior decisions:
1. Whether the proposed `.1` prerequisite rule should apply to all B sub-upgrades, or only where a prerequisite is explicitly specified.
2. Whether Artifact Use Limit applies to every Artifact or only to Artifacts with charge/use counters.
3. Whether Extra Fuel Point affects burn duration, fuel storage, or another Furnace fuel value; the UI wording alone does not define the mechanic.
4. Whether Smelt Time Reduce affects Common recipes only or both Common and Alloy recipes.
5. Whether Biome Cost reduction also applies to Sub-biome unlock costs.
6. Whether Critical Damage is a bonus added to base damage or the final critical-hit multiplier.
7. Whether the D placeholder prices should remain when Mob Spawn and Buff/Debuff are designed.

Do not copy these values into gameplay code until the remaining behavior decisions and this balance proposal have been reviewed.