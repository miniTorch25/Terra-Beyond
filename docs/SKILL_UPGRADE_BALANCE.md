# Skill Upgrade System — SP Costs & Prestige Estimate

**Status:** Implemented in the Upgrade Center on `main`; this document is the authoritative balance and behavior reference.  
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

## 7. Prestige income baseline — expanded biome scenario

The user-provided scenario assumes every biome and sub-biome has its own unique blocks:
- All 14 Coming Soon main biomes in Acts 2 and 3 receive 7 unique blocks each: 14 × 7 = **98 blocks**.
- The eight existing Act 1 main biomes retain their current **44 unique main-biome block IDs**.
- All 16 Act 1 sub-biomes currently registered in `src/biomes.js` (one playable River plus 15 planned sub-biomes) have 4 unique blocks each: 16 × 4 = **64 blocks**. For this scenario, River is treated as having four unique blocks of its own, replacing the current shared-block assumption.
- The 14 Act 2 and Act 3 main biomes each receive 4 sub-biomes: 14 × 4 = **56 new sub-biomes**. At 4 unique blocks each, this adds 56 × 4 = **224 blocks**.

**Projected unique blocks per full Prestige cycle: 44 + 98 + 64 + 224 = 430 blocks.**

The existing game source awards +5 SP when Prestige is performed, and +1 base SP for each newly discovered block after Prestige. The new plan's B #5.1 multiplies discovery points; when it reaches ×5 and B #5.2 has been purchased, a later Prestige cycle earns:

- Prestige reward: **5 SP**
- B #5.2: **+15 SP**
- Discovery: **430 × 5 = 2,150 SP**
- **Total: 2,170 SP per later Prestige cycle**

Before the Discovery multiplier is upgraded, the baseline is 5 + 430 = **435 SP per Prestige cycle**. The 2,170 figure assumes all 430 unique blocks can be accessed and newly discovered after every Prestige, with all Acts and sub-biomes fully unlocked each time. It excludes old-save SP balances or Recovered SP.

## 8. Simulated time to unlock the SP engine and max the upgrades

The cost schedule is unchanged. The simulation prioritizes B #5, B #5.1, and B #5.2 so the increased discovery income can fund the remaining upgrades. It assumes SP can be spent as it is earned during the block-discovery cycle, and a multiplier upgrade affects subsequent discoveries in that same cycle.

| Milestone | Prestige reached |
|---|---:|
| B #5 Biome Cost reaches 150/150 | 3 |
| B #5.1 Discovery multiplier reaches ×2 | 3 |
| B #5.1 reaches ×3 | 4 |
| B #5.1 reaches ×4 | 4 |
| B #5.1 reaches ×5 | 4 |
| B #5.2 +15 SP per later Prestige is purchased; B #5 engine is fully maxed | 5 |

At the end of Prestige 5, the simulation has **1,425 SP** remaining after paying the full **3,525 SP** cost of the B #5 income engine. From the next Prestige onward, the player earns **2,170 SP per cycle**.

| Completion target | Additional Prestige after #5 engine | Total Prestige |
|---|---:|---:|
| A–C, currently enabled entries only (35,407 SP) | 15 | **20** |
| A–C, including the three Disabled entries (38,407 SP) | 16 | **21** |
| A–D, including the provisional D prices (41,707 SP) | 17 | **22** |

### Updated main estimate

- **21 Prestiges** to max all A–C upgrades, including the currently Disabled A #2.2, A #3.2, and C #5 entries, using their unchanged provisional prices.
- **22 Prestiges** if the two D mechanisms are later included at their unchanged placeholder prices.
- **20 Prestiges** for entries currently marked available only.

Compared with the previous 46-block estimate, the A–C full-plan estimate falls from 178 to **21 Prestiges**. This is an idealized result because the player is assumed to discover every one of the 430 unique blocks after each Prestige. Missing an Act, biome, or sub-biome discovery will reduce SP income and increase the required Prestige count. Spending SP outside the B #5 income path before it is maxed may also delay the engine milestones.

## 9. Implemented behavior

- Upgrade Center replaces the previous Skill Tree with four categories A–D and 29 upgrade choices. Disabled entries cannot be purchased.
- Percentage damage is applied after flat damage: block damage = (Base Damage + Block Damage) × (1 + Base Damage % + Block Damage %); creature damage = (Base Damage + Mob Damage) × (1 + Base Damage % + Mob Damage %).
- Critical Damage is additional damage on top of the normal hit. Critical unlock grants +1% chance and +50% damage; the rank upgrades raise this to 60% chance and +400% additional damage.
- Prestige-scaled damage passives use the player's current Prestige count, capped at 12 (12 × 25% = +300%). The two passives remain Disabled.
- B #1.1 has no prerequisite and only affects drops while Extra Drop Chance is unlocked. Extra Loot starts at +1 when Extra Drop Chance is unlocked.
- B #2.1 applies only to Wood Bucket, Picking Gloves and Dynamite; it raises maximum charges without refilling current charges.
- B #3 adds +0.25 seconds to the burn duration of every Furnace fuel type. B #3.1 reduces all Common and Alloy recipe durations by 0.5 seconds per rank, with a 1-second minimum.
- B #4 affects all liquid sources; B #4.1 adds 1 percentage point to Wood Bucket extraction.
- B #5 discounts both main Biome and Sub-biome unlock costs. B #5.1 starts at ×1 and four ranks reach ×5. B #5.2 grants +15 SP per Prestige already reached when purchased and +15 SP on every future Prestige.
- C #4 preserves all owned Artifacts, equipped and unequipped, including equipped slots and remaining ability charges/cooldowns, through Prestige.
- Existing Skill Point sources remain. Legacy Skill Tree investments are refunded at their historical costs once when a save is migrated to Upgrade System version 2. New saves persist version 2 upgrade ranks.
- A global `Reset & Recalculate SP` action is available from both Skill Tree views. It refunds the exact SP invested in current version 2 ranks, clears all ranks, refreshes effects, and saves immediately. It does not award duplicate SP through the lifetime Source Ledger. If the reset removes Equipment slot capacity, affected items are unequipped but remain in Inventory; Furnace queue jobs beyond the reduced unlocked capacity are cancelled with recipe ingredients refunded.
- Legacy version 1 Skill Tree investments use their historical refund calculation. The preview guards against unsafe integer overflow.
- A #2.2, A #3.2, C #5, D #1 and D #2 remain Disabled.

