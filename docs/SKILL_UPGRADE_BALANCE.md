# Skill Upgrade System — SP Costs & Prestige Estimate

**Status:** This document preserves the v2 balance baseline in §§2–9 for historical comparison. The current v4 rules and prices in §10 supersede those earlier tables and estimates.  
**Calculation baseline:** Skill Tree v4 balance updated 2026-12-27; see §10.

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



## 10. Current Skill Tree v4 balance and progression (2026-12-27)

This section is the current source of truth. Sections 2–9 record the previous v2 design and are retained only as an audit trail.

### Current rules

- Skill Tree save version is **4**. The four categories A–D now contain **32 upgrade choices**: A 11, B 11, C 8, D 2.
- Maximum Prestige is **15**. Prestige-based passives, if later enabled, now scale to a maximum of +375% (15 × 25%). The two existing Prestige damage passives remain Disabled.
- A v4 Skill Tree save stores `paidCosts` by upgrade ID and rank. Version 2/3 saves migrate with historic costs. Existing Keep Artifacts on Prestige purchases receive a one-time 128 SP refund (256 → 128); their recorded net investment is updated to 128 SP so later resets do not refund the old price again.
- Unless stated otherwise, every old per-rank price is multiplied by **1.42** and rounded up separately for each rank. The Biome Cost, Block Discovery Points, and Extra SP From Prestige income-engine upgrades retain their existing prices.
- **Auto Tool Equip** and **Auto Sword Equip** each cost **5 SP once**. The options unlock separately. The matching Gear toggles default to OFF, are stored as local gameplay preferences, and are disabled until the corresponding Skill Tree upgrade is purchased.
- Auto Tool Equip chooses the owned Pick with the highest current Block Damage and places it in the primary Tool slot. Auto Sword Equip uses the current weapon damage score; when the current Sword catalogue gives weapons equal damage, catalogue progression order is used as a stable tie-breaker. Neither system consumes inventory items.
- Selected multi-rank upgrades are split across four Act rank segments. The next segment becomes purchasable only when its Act is reached and all earlier ranks in that upgrade are purchased. Existing v2 ranks are preserved during migration.

### Act rank distribution

| Upgrade | Total ranks | Act 1 | Act 2 | Act 3 | Act 4 |
|---|---:|---:|---:|---:|---:|
| Base Damage % | 260 | 65 | 65 | 65 | 65 |
| Block Damage % | 1,000 | 250 | 250 | 250 | 250 |
| Mob Damage % | 1,000 | 250 | 250 | 250 | 250 |
| Critical Chance | 59 | 15 | 15 | 15 | 14 |
| Critical Damage | 50 | 13 | 13 | 12 | 12 |
| Extra Drop Chance | 20 | 5 | 5 | 5 | 5 |
| Extra Loot | 9 | 3 | 2 | 2 | 2 |
| Artifact Cooldown | 50 | 13 | 13 | 12 | 12 |
| Artifact Use Limit | 15 | 4 | 4 | 4 | 3 |
| Extra Fuel Point | 40 | 10 | 10 | 10 | 10 |
| Smelt Time Reduction | 38 | 10 | 10 | 9 | 9 |
| Liquid Yield | 4 | 1 | 1 | 1 | 1 |
| Bucket Extraction | 10 | 3 | 3 | 2 | 2 |

Act access is derived from the highest Act among currently unlocked main biomes. Planned biomes do not grant Act access until their gameplay unlocks become available. Act 4 therefore remains gated until an Act 4 biome is implemented and can be unlocked.

### Updated per-rank SP prices

| Upgrade | Current SP price per rank |
|---|---|
| Base Damage | Ranks 1–20: 5; 21–40: 6; 41–60: 8; 61–80: 9; 81–100: 10 |
| Base Damage % | Ranks 1–20: 8; 21–40: 9; 41–60: 10; 61–80: 12; 81–100: 13; 101–120: 15; 121–140: 16; 141–160: 18; 161–180: 19; 181–200: 20; 201–220: 22; 221–240: 23; 241–260: 25 |
| Block Damage | Ranks 1–20: 6; 21–40: 8; 41–60: 9; 61–80: 10; 81–100: 12 |
| Block Damage % | Ranks 1–100: 9; 101–200: 10; 201–300: 12; 301–400: 13; 401–500: 15; 501–600: 16; 601–700: 18; 701–800: 19; 801–900: 20; 901–1,000: 22 |
| Block Damage per Prestige | 1,420 once; Disabled |
| Mob Damage | Ranks 1–20: 6; 21–40: 8; 41–60: 9; 61–80: 10; 81–100: 12 |
| Mob Damage % | Same price bands as Block Damage % |
| Mob Damage per Prestige | 1,420 once; Disabled |
| Critical Hit unlock | 213 once |
| Critical Chance | Ranks 1–10: 8; 11–20: 9; 21–30: 10; 31–40: 12; 41–50: 13; 51–59: 15 |
| Critical Damage | Ranks 1–10: 10; 11–20: 12; 21–30: 13; 31–40: 15; 41–50: 16 |
| Extra Drop Chance | Ranks 1–5: 8; 6–10: 9; 11–15: 10; 16–20: 12 |
| Extra Loot | Ranks 1–3: 29; 4–6: 43; 7–9: 57 |
| Artifact Cooldown | Ranks 1–10: 9; 11–20: 10; 21–30: 12; 31–40: 13; 41–50: 15 |
| Artifact Use Limit | Ranks 1–5: 29; 6–10: 36; 11–15: 43 |
| Extra Fuel Point | Ranks 1–10: 6; 11–20: 8; 21–30: 9; 31–40: 10 |
| Smelt Time Reduction | Ranks 1–10: 9; 11–20: 10; 21–30: 12; 31–38: 13 |
| Liquid Yield | 29, 43, 57, 71 |
| Bucket Extraction | Ranks 1–5: 12; 6–10: 15 |
| Biome Cost | Original price schedule unchanged; total 1,125 |
| Block Discovery Points | 150, 250, 400, 600; total 1,400 |
| Extra SP From Prestige | 1,000 once |
| Tool Slots | 142, 355 |
| Sword Slots | 142, 355 |
| Furnace Queue Slots | 107, 142, 213, 320, 462, 639, 852 |
| Auto Tool Equip | 5 once |
| Auto Sword Equip | 5 once |
| Keep Artifacts on Prestige | 128 once |
| Keep Workbench Stations on Prestige | 1,000 once |
| Keep Equipped Tools/Swords | 1,420 once; Disabled |
| Mob Spawn Mechanism | 2,130 once; Disabled |
| Buff/Debuff Mechanism | 2,556 once; Disabled |

### New budget and Prestige-cycle target

| Budget scope | Total SP |
|---|---:|
| Full Skill Tree v3 catalogue, including disabled and future entries | **60,154** |
| Existing SP-income engine (Biome Cost, Discovery Points, Extra SP From Prestige) | **3,525** |
| All remaining upgrades, including station retention and the two Auto Equip options | **56,629** |

The previous SP-income model remains unchanged. The added 1,000 SP Workbench retention upgrade raises the remaining upgrade budget to 56,629 SP, while the projected Prestige 30 balance remains 55,675 SP after the income engine, leaving a 954 SP shortfall. At Prestige 29, the model yields 53,505 SP after the engine, a 3,124 SP shortfall. Existing Skill Tree prices and SP rewards are intentionally unchanged; the remaining gap is deferred to a future balance update.

**Important cap interaction:** Maximum Prestige is intentionally 15 for this update. The 30-cycle figure is a balance target, not a claim that a player can currently complete all upgrades within the cap. Reaching the full v3 budget will require a future SP source, a higher Prestige cap, or another progression extension. No cap increase beyond 15 is part of this change.
