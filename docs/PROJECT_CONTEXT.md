# Terra Beyond — Project Context

This is the living engineering reference for future Terra Beyond updates. Read it and the repository README before changing code, content, balancing, saves, or UI. These notes summarize contracts that are easy to miss when working on a single feature; the current source and tests remain the final authority.

## Required workflow for every update

1. Check the latest `main` commit, open Pull Requests, and recent GitHub Actions runs before editing.
2. Read this file and `README.md`, then inspect the specific implementation and related tests on the current branch. For Skill Tree or Skill Point work, also read `docs/SKILL_UPGRADE_BALANCE.md`; it is the authoritative implemented catalog, prerequisites, SP costs and effect reference.
3. Preserve stable IDs, save compatibility, DOM hooks, and the established UI decisions below unless the task explicitly changes them.
4. Add or update unit and Playwright tests for behavior changes. Run `npm test` and `npm run test:e2e` through the repository workflow.
5. When branch rules permit and the user prefers direct updates, commit the focused change to main without a Pull Request. Otherwise, use a focused branch and Pull Request. Merge only after the required checks complete successfully; never treat a pending, canceled, or skipped run as a pass.
6. Update this guide and the README when a rule, balance value, migration, or user-facing behavior changes.

## Project structure

The game is a browser-based JavaScript application using native ES modules and CSS. `index.html` owns the page structure and DOM hooks; `src/main.js` coordinates UI rendering, event handling, and gameplay state.

| Path | Responsibility |
|---|---|
| `src/main.js` | Application orchestration, rendering, user interactions, mining actions, and panel navigation |
| `src/game.js` | Block definitions, biome block pools, HP, spawning, mining state, and drops |
| `src/inventory.js` | Inventory catalog, item metadata, Natural origins, and per-item tag assignments |
| `src/item-tags.js` | Canonical item Tag names, normalization, and tag-query helpers |
| `src/biomes.js` | Biome and sub-biome metadata, stable IDs, names, and unlock information |
| `src/damage.js` | Base damage, tool bonuses, Pick progression, and special damage cases |
| `src/furnace.js` | Unified Furnace production queue, recipe costs, fuel slots, cycle timing, and legacy migration |
| `src/legacy-alloy-smelter.js` | Legacy Alloy Smelter recipe/state compatibility; retain while old saves need migration |
| `src/save.js` | Game-save serialization, restoration, compatibility migration, and inventory refunds |
| `src/item-hotbar.js` | Six Item Hotbar slot references, assignment validation, save normalization, and rendering |
| `src/cloud-save.js` | Google Account / Cloud Firestore save sessions and synchronization |
| `src/skill-tree.js`, `src/skill-points.js` | Skill Tree layout, upgrades, effects, and Skill Point accounting |
| `src/settings.js`, `src/panel-layout.js` | Local gameplay preferences and panel layout |
| `styles.css` | Shared UI styling and biome palettes |
| `workbench.css` | Workbench and Furnace layout, Production Queue and Fuel slot styling |
| `index.html` | DOM IDs, data attributes, stylesheet links, and app entry point |
| `tests/` | Node unit tests and Playwright browser tests |

The large `src/main.js` file is the UI coordinator, not the source of truth for every system. Prefer the focused module for rules and calculations, then update the main UI only when needed.

## Item Tags and item-system contracts

Every Inventory item definition uses a `tags` array from `src/item-tags.js`; the array is the single source of truth for item identity and system eligibility. Tags are additive and may overlap.

| Tag | Contract |
|---|---|
| `Item` | Ordinary non-liquid inventory items and materials. |
| `Liquid` | Liquid items, including liquids not obtained naturally. |
| `Natural` | Direct block drops and items collected from natural Liquid Sources/world sources. |
| `Crafted` | Outputs of the Crafting Table item recipe catalog only. Never apply to Tool, Sword, Artifact, or Furnace-only outputs. |
| `Tool` | Equipment assigned to Tool slots. |
| `Sword` | Equipment assigned to Sword slots. |
| `Artifact` | Equipment assigned to Artifact slots. |
| `Smelting` | Components and recipe-specific input items consumed by Furnace/Alloy processing, including fuel inputs. |
| `Smelted` | Outputs produced by Furnace/Alloy recipes. Keep distinct from `Smelting`, which means inputs. |
| `Fuel` | Items valid for the Furnace's three actual Fuel slots. |

- Use `hasItemTag(item, tag)` or `hasAnyItemTag(item, tags)` from `src/item-tags.js`; do not write new gameplay checks against `item.category`, `item.tag`, or a parallel allow-list.
- Assign the primary type tag plus any applicable functional tags. Example: Coal is `Item + Natural + Smelting + Fuel`; Water is `Liquid + Natural`; Petrol Can is `Liquid + Smelting + Fuel + Smelted` because it is an Alloy output and can itself be burned.
- Item metadata and tag assignments live in `src/inventory.js`. Keep `NATURAL_ITEM_IDS`, `CRAFTED_TABLE_ITEM_IDS`, `SMELTING_ITEM_IDS`, `SMELTED_ITEM_IDS`, and `FUEL_ITEM_IDS` aligned with block drops, `RECIPES.item`, and `FURNACE_ALL_RECIPES`.
- Crafting Table item outputs must carry `Crafted`; Tool and Artifact recipes must carry their matching equipment tag. `src/workbench.js` validates the output tag before showing or executing a recipe.
- Equipment slot selection uses Tool/Sword/Artifact tags. Item Hotbar and Item/Liquid inventory actions use Item/Liquid tags. Furnace inputs must carry `Smelting`, recipe outputs must carry `Smelted`, and real Fuel eligibility uses `Fuel`; duration tables supply timing values only.
- The old `category` property is retained as compatibility/display metadata. New gameplay behavior must use tags. Tags are static catalog metadata and do not alter the save schema or stable item IDs.

## Block Tags

- Block definitions use a `tags` array from `src/block-tags.js`. Current values are `None`, `Plant`, `Ground`, `Wood`, `Rock`, `Metal`, and `Gem`.
- Assignments live beside the block definitions in `src/game.js`; River's shared Grass and Cobblestone blocks inherit their Plains tags, while River-exclusive Sugar Cane Crops and Clay have their own assignments.
- `src/main.js` displays the block category in the Block Encyclopedia's **Block Tag** detail row. Keep the item-detail version of the tag row hidden for Inventory items.
- `getBlockTags` normalizes valid values and falls back to `None` when older or incomplete block metadata has no valid tag.
- Block Tags are descriptive metadata only. They must not affect block identity, save compatibility, mining, HP, spawn weights, or drops. Update `tests/block-tags.test.js` and `tests/e2e/block-encyclopedia.spec.js` when changing the tag catalog or display.

## Stable biome IDs and theme coverage

These IDs are compatibility keys used by gameplay, saves, selectors, and themes. Display names may change without renaming their IDs.

| Stable ID | Display name |
|---|---|
| `plains` | Plains |
| `tundra` | Tundra |
| `cave` | Cave |
| `deep_caverns` | Deep Caverns |
| `desert` | Desert |
| `jungle` | Jungle |
| `ocean` | Sunken Sea |
| `lava_fields` | Volcano |

- The former Ocean biome is displayed as **Sunken Sea**, but its internal ID must remain `ocean` so existing saves and theme settings continue to work.
- The Volcano biome uses the stable internal ID `lava_fields`.
- River (`plains_river`) is a playable Plains sub-biome with its own block pool. Its order is Grass 45%, Sugar Cane Crops 25%, Clay 20%, and Cobble Rock 10%; it does not spawn Oak Logs or Emerald Ore. River-only sprite files stay in the shared Plains directories, not in a River subfolder.
- Most other registered sub-biomes are currently marked Coming Soon. Do not make them visitable or unlockable unless the gameplay data and task explicitly require it.
- Biome-aware UI styling is driven by `body[data-biome]`. Whenever adding a playable biome or theme-sensitive component, check all eight playable IDs, not just the biome being worked on. The IC balance is one such component and must have an explicit theme rule for each ID.

- The planned biome displayed as **Death Planet** retains the internal ID `death_star` for existing save compatibility. Keep this ID unchanged unless a save migration is implemented and tested.

## Block HP and spawn baseline

These values are the current gameplay baseline from `src/game.js`. Use them when evaluating mining time, tool progression, and future block additions. Keep names, IDs, HP, spawn weights, and drop mappings aligned.

| Biome | Block progression: maximum HP (spawn rate) |
|---|---|
| Plains | Grass 5 (40%), Pumpkin Block 8 (10%), Oak Log 7 (25%), Cobblestone 10 (20%), Emerald Ore 15 (5%) |
| Plains River | Grass 5 (45%), Sugar Cane Crops 6 (25%), Clay 8 (20%), Cobble Rock 10 (10%) |
| Tundra | Berry Bush 15 (40%), Snow 21 (25%), Ice Block 30 (20%), Spruce Log 36 (10%), Sapphire Ore 45 (5%) |
| Cave | Stone 45 (40%), Coal Ore 63 (25%), Copper Ore 90 (18%), Iron Ore 108 (12%), Lead Ore 135 (5%) |
| Deep Caverns | Deepslate 135 (40%), Lapis Ore 189 (25%), Gold Ore 270 (18%), Tungsten Ore 324 (12%), Diamond Ore 405 (5%) |
| Desert | Sand 405 (40%), Cactus 567 (25%), Sandstone 810 (18%), Sus Sand 972 (12%), Topaz Ore 1215 (5%) |
| Jungle | Jungle Log 1215 (28%), Spike Trap Block 1458 (22%), Peat 1701 (14%), Nickel Ore 2187 (11%), Jade Ore 2430 (9%), Titanium Ore 2916 (9%), Manganese Ore 3645 (7%) |
| Sunken Sea | Sea Sand 3645 (28%), Sea Rock 4374 (22%), Budding Prismarine Crystal 5103 (14%), Cobalt Ore 6561 (11%), Chromium Ore 7290 (9%), Sodium Ore 8748 (9%), Aquamarine Ore 10935 (7%) |
| Volcano | Tuff 12000 (55%), Rose Quartz 13500 (15%), Brimstone 15000 (15%), Cinnabar Ore 18000 (14%), Obsidian 22500 (1%) |

## Plains, River, and early crafting

- Plains block order is Grass, Pumpkin Block, Oak Log, Cobblestone, Emerald Ore. Spawn rates are 40/10/25/20/5; maximum HP is 5/8/7/10/15.
- River (plains_river) order is Grass, Sugar Cane Crops, Clay, and Cobble Rock. Spawn rates are 45/25/20/10; maximum HP is 5/6/8/10. River uses the Plains sprite directories.
- Block drops: Pumpkin Block → Pumpkin; Sugar Cane Crops → Sugar Cane; Clay → 4 Clay Balls. Cobblestone/Cobble Rock → Cobble Rock.
- Plains Natural Inventory order is Grass, Pumpkin, Wood Scrap, Sugar Cane, Clay Ball, Cobble Rock, Emerald, Yarn Ball. Yarn Ball is currently unobtainable and is reserved for future Cotton Plant blocks and Sheep mobs.
- Plains Crafted Inventory order is Oak Planks, Paper, Bricks. Crafting Table recipes: 5 Wood Scrap → 1 Oak Plank; Paper uses 5 Wood Scrap + 10 Sugar Cane. Existing Workbench recipes using Wood Scrap now use Oak Planks, except the explicit Paper recipe. Keep the Crafting Table unlock cost unchanged.
- Furnace Bricks recipe is a 10-second Common recipe with 3 Clay Balls + 5 Wood Scrap. Wood Scrap remains a supported Furnace fuel.
- Place Plains block textures in sprites/block/plains/, item textures in sprites/item/plains/, and Pick textures in sprites/tool/plains/. Do not create a separate River sprite folder. Preserve existing item IDs and paths for Oak Pick, Rock Pick, and Emerald Pick so existing saves and equipment remain compatible.

## Mining damage and Pick balance

- Base hit damage is `1`. Pick Block Damage bonuses are defined in `src/damage.js`; the mining action also adds the Skill Tree mining-damage bonus separately. Do not accidentally apply that skill bonus twice.
- The player-facing item detail's **Block Dmg** value is the total base-plus-Pick hit damage. The Gear/player summary displays the Pick's bonus value. Unit tests must distinguish these two presentations.
- Current total Block Damage by Pick against an ordinary block:

| Pick | Total Block Damage |
|---|---:|
| Oak Pick | 2 |
| Rock Pick | 3 |
| Emerald Pick | 3 |
| Ice Pick | 5 |
| Sapphire Pick | 9 |
| Stone Pick | 9 |
| Copper Pick | 10 |
| Iron Pick | 12 |
| Gold Pick | 13 |
| Tungsten Pick | 15 |
| Diamond Pick | 18 |
| Cactus Pick | 20 |
| Sand Pick | 23 |
| Topaz Pick | 25 |
| Nickel Alloy Pick | 38 |
| Jade Pick | 50 |
| Titanium Pick | 63 |
| Prismarine Pick | 75 |
| Sodium Pick | 88 |
| Aquamarine Pick | 100 |
| Chromarine Pick | 125 |
| Tuff Pick | 138 |
| Rose Quartz Pick | 150 |
| Cinnabar Pick | 163 |
| Obsidian Pick | 175 |

The tuning above is intended to cut repeated mining clicks by about one fifth compared with the previous late-game values, without making the starter tools much stronger. Preserve these special cases unless a balance task explicitly changes them:

- Sharp Stone has 2 base damage and deals 2 extra damage against Oak Logs.
- Oak Pick deals 1 less damage against Emerald Ore.
- Diamond Pick doubles its total damage only against Diamond Ore (36 damage with the current tuning).

When balancing mining, compare damage to the block HP progression above, spawn rarity, biome unlock order, and the player's available tools. Do not judge a Pick only by its displayed bonus. Update `tests/damage.test.js` and the relevant Playwright damage-detail tests whenever values change.

## Unified Furnace and old-save migration

The Furnace replaced the former separate Alloy Smelter station.

- The Production Queue has ten positions, A–J. A, B, and C are available initially; D–J remain locked.
- Re-queueing the same recipe stacks its count in the same position. Different recipes use separate positions and process in queue order, one product per completed cycle.
- Common recipes use a 20-second base cycle before applicable Skill Tree reductions, except Bricks which take 10 seconds. Alloy recipes may define a different duration.
- Common outputs include Copper, Iron, Lead, Gold, and Tungsten Bars; Glass Shard; Nickel Ingot; Titanium Bar; Cobalt Ingot; and Chromium Plate.
- Fuel is managed separately in three slots. Burn durations: Grass 1s, Wood Scrap 2s, Spruce Wood 4s, Coal 8s, Peat 8s, Petrol Can 20s.
- Fuel stacks are consumed in order and remaining stacks compact forward. With no fuel available, active recipe progress drains by 1 second per second until zero.
- Canceling queued recipes refunds their recipe costs. Cancel Fuel returns queued fuel, not fuel currently burning.
- `migrateLegacyFurnaceState` combines old Furnace input data and `alloySmelterState` into the unified queue. Duplicate recipes stack. If the queue exceeds ten distinct jobs, the extra queued costs are refunded to Inventory.
- Keep `src/legacy-alloy-smelter.js` and the old-save migration until removing them is demonstrably safe. Do not restore an Alloy Smelter station to the active UI as a side effect of unrelated changes.

## Player Buff system

- The Buff system is available from the start of a new game and is not gated by the Skill Tree or a Buff/Debuff Mechanism upgrade. Active Buffs include Warm, Heat, Freezing, Hot, Suffocation, Peaceful, and Curse of Regressions.
- The top-left Buff indicator is offset below the screen edge, shows icon-only entries, displays at most three icons plus a `+N` count, and opens the full Buff details list when any part of its single clickable frame is pressed. Details show the icon, name, description, duration or condition, and Air percentage for Suffocation.
- Warm is derived from a Furnace actively processing a queued recipe with burning fuel. It immediately removes and prevents Freezing. Heat is active while Warm and Hot coexist, except in Tundra; Hot's penalty cap is 45%, or 90% with Warm/Heat. Removing Warm immediately limits the current penalty to 45%.
- Freezing adds 0.25 seconds to Mining Cooldown, refreshes to 20 seconds in Tundra, and expires after leaving. Hot reduces Block Damage by one percentage point per second in Desert/Volcano, refreshes its 20-second in-biome timer, and recovers by one percentage point per second outside those biomes. Hot is removed at zero penalty. Cold Water used from Item Hotbar consumes one item and removes up to five percentage points from the active Hot penalty whether or not Heat is active; it is not consumed when the Hot penalty is zero.
- Suffocation adds 0.75 seconds to Mining Cooldown. Air drains by 2.5 percentage points per second in Sunken Sea; at zero Air, the player moves to a randomly selected unlocked biome other than Sunken Sea. Air then regenerates by one percentage point every 0.25 seconds and the Buff disappears at 100%. Re-entering Sunken Sea resumes draining from the current Air value.
- Peaceful gives a separate 25% Artifact cooldown duration reduction for ten seconds. It is not refreshed while active; a new ten-second cycle starts immediately after expiration while the player remains in Plains. Its cooldown multiplier stacks multiplicatively with the Skill Tree multiplier.
- Curse of Regressions is granted when a single Multi-Prestige batch is 2 or more: ×2 = I, ×3 = II, ×4 = III, and ×5 = IV. It applies Block Damage -25% and multiplies newly discovered Encyclopedia SP by the batch count. It has no timer and disappears when the latest biome eligible to unlock at the resulting Prestige level is unlocked. Batches of ×1 do not grant the Buff.
- The existing save fields `multiPrestigePenaltyBiomeId` and `multiPrestigeDiscoveryMultiplier` persist Curse state for backward compatibility. Both reset when the target biome is unlocked. Other Buffs remain temporary session state.
- Buff gameplay calculations live in `src/buffs.js`; orchestration and the indicator/details UI live in `src/main.js`. Keep unit tests in `tests/buffs.test.js` and include new Browser Tests in `tests/e2e/suites/ui-interaction.spec.js`.

## Daily Quest system

- The More → Quest page contains five randomized Daily Quests per Asia/Bangkok calendar day. Main Quest remains Coming Soon.
- Candidate tasks are generated only from unlocked main Biomes and unlocked playable Sub-biomes. A task targets either one specific block or a Block Tag in its source biome/sub-biome. A destroyed block advances a task only when the block belongs to that source (including shared blocks whose `biomeTags` include the source ID).
- Each day has five shared rerolls. Rerolls replace one unfinished quest, preserve the other four, and cannot replace a completed quest. The limit resets at 00:00 Asia/Bangkok time.
- Per-block target calculation: `B = ceil(20 + 0.8 × S)` where `S` is the effective Spawn Rate percentage; `H = ceil(HP / D)` where `HP` is block maximum HP and `D` is the player's calculated Block Damage; `N = max(1, ceil(B / sqrt(H)))`. The 20–100 range applies to the base count; HP relative to Block Damage can reduce the final target below 20. For Block Tag tasks, Spawn Rate is summed and estimated hits use the spawn-rate-weighted average of the matching blocks' required hits.
- Quest generation uses Spawn Rates after equipped Sapphire/Obsidian Pick modifiers. Block Damage includes equipped Tool/Sword and persistent Skill Tree bonuses plus deterministic Pick damage effects. Critical hits, random Pick procs, and temporary Buff penalties are excluded. The generated target is saved and does not change when equipment changes; rerolling recalculates the replacement using current values.
- Reward formula: `min(10, max(1, ceil(N / 10)))` IC. The reward is granted automatically exactly once when the quest becomes complete. There is no additional five-quest completion bonus.
- `dailyQuestState` is part of the normal game save and therefore persists through local, Recovery, manual, and Cloud saves. A new set is generated when the saved Bangkok day key differs from the current day key.
- Daily Quest logic and calculation live in `src/daily-quests.js`; UI/orchestration and IC rewards live in `src/main.js`. Keep unit tests in `tests/suites/daily-quests.test.js` and Browser Tests in `tests/e2e/daily-quests.spec.js`, imported by `ui-interaction.spec.js`.

## Infinity Catalyst economy

- New games start with 150 Infinity Catalyst (IC).
- A loaded balance greater than 80,000,000 is normalized to 9,999 IC and the corrected value is written back to the save; a balance of exactly 80,000,000 is preserved. Apply the same rule to local, Recovery, Manual, and Cloud save restoration.
- Each Duplicate action adds 10 items. Price uses the copied item's source main biome: Plains 1 IC, Tundra 2, Cave 3, Deep Caverns 4, Desert 5, Jungle 6, Sunken Sea 7, and Volcano 8. Sub-biome items use the parent biome's price. Unknown/future biome IDs use the highest current price (8 IC).
- Confirmation Duplicate and Duplicate Click Mode must call the shared `duplicateItem` economy function so they cannot diverge in cost or quantity.

## Cloud Save and local preferences

- Gameplay progress is stored in Cloud Firestore for the signed-in Google Account. The cloud save includes biome/block state, unlocks, inventory, world drops (30-second lifetime) and remaining lifetime, IC, Daily Quest tasks/progress/reward and reroll count, Workbench station/recipe state, equipment, six Item Hotbar item-ID assignments (including slots whose inventory count is zero), Furnace state, Prestige, Skill Tree levels/points, and Artifact charges/cooldowns.
- A recovery snapshot is written synchronously to LocalStorage after progress changes, scoped to the signed-in UID or the `guest` session. Startup compares its `savedAt` with the account Cloud Save and presents a reconciliation choice when the local snapshot is newer. This protects progress across reloads and sign-in redirects; the recovery copy remains device-local and is not a substitute for Cloud Save.
- Cloud writes use a monotonically increasing `revision` and Firestore transactions. If another tab/device has written a newer revision, the stale writer is blocked and the player is asked to keep the current session or load the newer Cloud Save.
- `firestore.rules` restricts document reads/writes to `users/{uid}` where `request.auth.uid == uid`; `firebase.json` and `.firebaserc` configure the `terra-beyond` project. These rules must still be deployed to Firebase before they protect the live database; committing the rules file alone does not activate it.
- Legacy LocalStorage game saves migrate to the signed-in account's Cloud Save. If a local save and account save conflict, preserve the explicit reconciliation choice.
- `Save Game Now` is the only manual game-progress save action. The former Backup and Delete / Download Backup / Restore Backup interface is intentionally removed.
- Save schema or migration changes must include tests for restoring old saves, preserving inventory, Furnace queue/fuel state, Daily Quest progress/reward state, and account-session boundaries.

## Reviewed follow-up items and platform constraints

- `STARTING_IC` is 150. Legacy save balances strictly above 80,000,000 are normalized to 9,999 IC; exactly 80,000,000 remains unchanged. Normalization applies when creating and loading saves and the corrected value must be persisted to local/recovery/cloud progress.
- Duplicate grants exactly 10 additional items per action. The IC cost is determined by the source item's main biome (not the player's active biome): Plains 1, Tundra 2, Cave 3, Deep Caverns 4, Desert 5, Jungle 6, Sunken Sea 7, and Volcano 8. Items sourced from Sub-biomes use their parent main-biome price. Unknown or future biome IDs default to 8 IC so they cannot bypass the progression pricing. Confirmation Duplicate and Duplicate Click Mode must share the same economy function.
- World drops expire after 30 seconds of elapsed time. `loadGameProgress` filters drops whose `expiresAt` has passed, including while the game is closed. This matches the current world-item lifetime rule; changing it would be a gameplay-design change, not a persistence bug fix.
- Cupronickel Ingot and Invar Plate currently have both Crafting Table and Furnace production paths with different input costs. Preserve both paths until their intended balance is explicitly reviewed; do not silently remove or merge either recipe.
- Gameplay state is client-authoritative. A player can modify their own browser save or Firestore document while authenticated. This is acceptable for the current non-competitive progression game, but ranked leaderboards, player trading, or transferable value require server-authoritative validation (for example, trusted Cloud Functions) before launch.
- `src/main.js` remains a large orchestration module. Splitting Cloud UI, Prestige, and Drag/Drop into separate modules is deferred to isolated refactors with focused Browser Tests; avoid combining that structural work with gameplay or save-schema changes.
## UI and interaction decisions to preserve

- Inventory navigation uses Previous and Next triangle controls around a centered category label. Navigation wraps: Previous from Item opens Skill Tree, and Next from Skill Tree opens Item. The Click Mode control and its chevron indicators appear only in categories that support Click Mode; each chevron represents one currently available mode, with the active mode highlighted green. Item/Liquid show two or three indicators depending on Hide Duplicate Mode. Keep the existing per-category Click Mode preferences and localStorage migration compatible.
- Navigation button palettes: Inventory gray, Workbench brown, Gear teal, More purple. The Map button follows the player's current biome palette.
- Default mobile panel layout: Inventory lower half; Workbench upper half; Gear upper half; More lower half; Map full available panel height.
- The Inventory's Skill Tree tab displays the Upgrade Center, organized into four categories (A–D) and 29 upgrade options. The implemented v2 catalog, prerequisites, SP costs, disabled options and Prestige estimate are defined in `docs/SKILL_UPGRADE_BALANCE.md`. Preserve the v2 save format; legacy pre-v2 tree investments are refunded once during migration and must never be refunded twice.
- The IC balance, its border, icon, and label follow the active biome's palette. Keep contrast readable and test all playable biomes.
- The in-game Hotbar has three rows: six Tool/Weapon slots, six Artifact slots, and six Item Hotbar slots. Item Hotbar accepts ordinary Items and Liquids only and references Inventory counts without reserving items.
- An assigned Item Hotbar slot remains present at quantity zero, displays `0`, and fades its icon. Never clear its item ID because Inventory count reaches zero; legacy saves without the field migrate to six empty slots.
- World Items expire after 30 seconds; existing saved drops with more than 30 seconds remaining are capped to the new lifetime when restored.
- World Items can be dragged onto Item Hotbar slots in the game or Gear panel. Return the entire detached stack to Inventory and then assign its item ID. A single Item Hotbar tap attempts Use; when the item has no registered Use action, nothing happens. Double-tapping drops one item. Dragging out of Item Hotbar slots is disabled behind the `HOTBAR_DRAG_ENABLED = false` feature flag; keep the legacy drag handlers in source for a possible future opt-in, and do not disable dragging existing world drops onto Hotbar slots.
- Item Detail `Equip Item Hotbar` chooses the first empty slot or replaces slot 1 when all six slots are occupied. When the item is already assigned, the same button becomes `Unequip Item Hotbar` and remains enabled even at zero Inventory count.
- Clicking an assigned Item Hotbar slot in Gear immediately unequips it without changing Inventory. The in-game Item Hotbar has no unequip action. Tools, Swords, and Artifacts retain their existing equip flow.
- Item Hotbar (game and Gear) always uses the neutral gray Cave palette, regardless of active biome.
- The Furnace Production Queue and Fuel frames are square (1:1), including narrow mobile layouts.
- Dynamite has a 5-second use interval and a 70-second charge cooldown under the currently agreed settings.
- Hide Locked Biome Items and Hide Locked Biome Recipe are enabled by default.
- Preserve stable button IDs, element IDs, and `data-*` attributes. JavaScript listeners and Playwright tests depend on them; rename them only with a coordinated update.

## CSS/module cache-busting

`index.html` and source imports use version query strings (for example `styles.css?v=...` and `damage.js?v=...`). When changing a stylesheet or imported module, bump its query token so browsers do not keep using an older cached version. Keep these tokens descriptive and date-stamped.

## Automated tests and release

The repository uses Node.js 22 in GitHub Actions:

- Preferred delivery workflow: commit directly to `main` without opening a Pull Request when the branch is unprotected and direct writes are permitted. Never bypass branch protection or required checks; use a Pull Request when direct commits are blocked. In either case, verify the resulting commit's GitHub Actions checks before reporting completion.

- `npm test` runs the aggregate Node unit-test suites.
- `npm run test:e2e` runs Playwright browser tests; CI installs Chromium first. `playwright.config.js` selects only `tests/e2e/suites/*.spec.js`; the suite files import the individual specs. Whenever adding a browser test, also import it from the correct consolidated suite (`gameplay-progression.spec.js`, `ui-interaction.spec.js`, or another appropriate suite), or it will not run in CI.
- The workflow runs both test groups for Pull Requests targeting `main`. The GitHub Pages deployment runs only after successful tests on `main`.

A passing unit test alone is not enough for a UI change. Check the relevant browser tests and the full CI result before merging. If a check fails, inspect its job log, fix the cause, and wait for a new completed green run before proceeding.

## Progression and reset rules (2026-12-21)

### Main Biomes and Prestige
- Plains, Tundra, and Cave have Prestige requirement 0. New unlock requirements for the main progression are Deep Caverns 1, Desert 2, Jungle 3, Sunken Sea 5, and Volcano 7. Keep existing biome IDs and unlock costs stable for Save compatibility.
- A main biome already unlocked in an older Save remains unlocked even when the new requirement is higher than the player's current Prestige. Only new unlock attempts use the current requirement.
- Sub-biomes do not have a Prestige requirement. A sub-biome can only be unlocked after its parent main biome is unlocked; re-check this both when opening and confirming the unlock dialog. Keep the existing sub-biome material costs.
- Before Prestige, all Encyclopedia blocks in every main biome currently available in that Prestige cycle must be discovered. Include main biomes already unlocked in legacy Saves even if their new Prestige requirement is higher, and include non-planned sub-biome blocks shown inside that parent's Encyclopedia (for example River under Plains). Use `discoveredBlockIds`, not cumulative `destroyedBlockCounts`. Ignore planned/Coming Soon biomes and planned sub-biomes until they have actual gameplay block data. Keep the requirement check in both the Prestige dialog-opening path and the final Prestige action.
- The Prestige page should show a discovered/total count for every qualifying biome and list the missing block names. A completed prerequisite list does not bypass the main-biome unlock gate.

### Skill Tree reset
- The global Skill Tree reset clears all currently purchased ranks and refunds their actual current-version SP cost. Preview and confirmation must show ranks, invested SP, refund amount, and resulting Available SP.
- Compute the lifetime total as `Available SP + Invested SP`. After reset, Available SP equals that total. Do not add refund points to `skillPointSources`: those source values are lifetime-earned totals and must not receive a duplicate award.
- Refresh effects immediately. If reduced skill levels lock Equipment slots, clear only those assignments; the items remain in Inventory. If reduced Furnace capacity makes queued jobs exceed unlocked queue slots, cancel/refund those excess jobs to Inventory. Keep still-valid jobs.
- Persist immediately after reset. Legacy Skill Tree saves must use historical investment costs; version 2 trees use current rank costs. Guard against integer overflow.

### Full game progress reset
- Settings contains a separate destructive action titled `Reset All Game Progress`; it is not the Restore Default Panel Layouts action and is not the Skill Tree reset.
- Require three consecutive confirmations: initial warning, final warning, and typed exact `DELETE` before enabling permanent deletion. Cancel/Go Back at any stage must leave all game progress unchanged.
- Preserve the settings key `terra-beyond-settings`, panel layout key `terra-beyond-panel-layouts`, and other UI/display preference keys. Delete gameplay progress only: inventory, currency, biome/sub-biome unlocks, Skill Tree/SP, Prestige, Encyclopedia discovery, Equipment/Hotbars, crafting/Furnace queues, Artifact charge state, mining statistics, and world progress.
- When signed in, delete only the Cloud Save document for the active Google UID, verify it is absent, then create an empty Save for that same UID. Never delete another Google Account's document. When signed out, reset the current session/device progress without deleting a Google Account's Cloud Save.
- Pause queued/automatic Cloud Save writes, drain any write already in progress, and hold a reset lock from deletion through creation of the replacement empty Save. An old queued write must never recreate the deleted Save. If deletion or verification fails, do not clear the in-memory or device progress. If writing the replacement empty Save fails, keep Cloud Save locked and do not claim that the full reset succeeded.
- After a verified reset, reload into the default Plains game state. Legacy local game-save data must not restore the old session after reset.

### Tests and documentation
- Keep unit and Playwright coverage for Skill Tree refunds/overflow, side effects after losing slot capacity, Prestige thresholds, available/legacy-unlocked biome Encyclopedia progress, sub-biome parent checks, staged reset confirmation/cancellation, signed-in/signed-out Cloud Save behavior, account isolation, deletion failures, and settings/layout preservation.
- Record future behavior changes in this file and README so implementation assumptions stay available across updates.



## Prestige 15 and Skill Tree v3 (2026-12-21)

- Maximum Prestige is 15. All Prestige UI, eligibility checks, and Prestige-scaled Skill Tree effects must use `MAX_PRESTIGE_LEVEL`; do not leave stale hard-coded caps of 12.
- Skill Tree v3 keeps the existing A–D branch IDs and existing upgrade IDs, adding only `c_auto_tool_equip` and `c_auto_sword_equip`. Current node counts are 11/11/7/2.
- Selected high-rank options carry a four-element `actRanks` distribution. The main UI derives the highest accessible Act from unlocked main biomes and passes it to both upgrade availability and purchase validation. A purchase beyond the current Act cap must be rejected by the pure Skill Tree API, not merely hidden in the UI.
- Auto Tool Equip and Auto Sword Equip are independent one-time 5 SP upgrades. Their Gear switches persist as local settings and default to OFF. Auto equip selects an owned item without consuming inventory, only while its Skill Tree unlock and Gear preference are both enabled. Tool scoring uses Block Damage; Sword scoring uses Mob Damage, with stable catalogue order as the tie-breaker when the current sword data is equal.
- Skill Tree v3 stores `paidCosts` by node and rank. When normalizing a v2 save, reconstruct the historic paid amount from the v2 price function. Reset previews and refunds must use this ledger so the new 1.42× price multiplier never over-refunds older ranks. Continue to treat source-ledger values as lifetime earned points; a reset does not award duplicate points to any source.
- Current v3 full-catalog budget is 59,154 SP, including disabled/future options. The existing income engine remains 3,525 SP; other upgrades total 55,629 SP, matching the 30-cycle income model. The current Prestige cap of 15 intentionally remains lower than this modeled completion target. Any future way to finish after Prestige 15 must be designed as a separate progression decision.
- Update `docs/SKILL_UPGRADE_BALANCE.md` and README whenever these values or Act distributions change.

## Multi-slot save system

- Keep exactly five logical save slots: one **Auto Save**, three independent **Manual Save** slots, and one system-managed **Recovery Save**.
- Auto Save remains on the existing Firestore document `users/{uid}` to preserve compatibility with existing Cloud Save records. Cloud Recovery Save is a separate document at `users/{uid}/saveSlots/recovery`; Auto Save writes both in one Firestore transaction when the deployed rules permit it.
- Manual slots are independent documents at `users/{uid}/saveSlots/manual-1`, `manual-2`, and `manual-3`. Each uses its own revision counter; saving/loading one must not overwrite either of the other two.
- Guest/device copies use localStorage keys `terra-beyond-auto-save:{uid-or-guest}`, `terra-beyond-cloud-backup:{uid-or-guest}` (Recovery), and `terra-beyond-manual-save:{uid-or-guest}:{slot-id}`. Local Auto Save and Recovery are written synchronously during game progress so browser unload does not depend on an unfinished Firestore request.
- Manual Save writes to the selected slot only. Overwriting requires confirmation; loading requires confirmation and updates the active Auto Save/Recovery without changing the source Manual Save slot. Manual slot sync retries from the device when the account is available again.
- The Account page exposes only **Save** and **Load** for each Manual Save slot. Do not add player-facing file Import or Export controls. Auto Save and Recovery Save are system-managed.
- Full game reset must delete the root Auto Save, all three Manual Save documents, and the Recovery Save document for the active account, plus that account's local copies. Never delete other accounts' slots.
- Firestore Rules must include owner-only access to the four `saveSlots` document IDs. The GitHub Pages workflow deploys the website only; it does **not** publish Firestore Rules. After changing `firestore.rules`, deploy them to project `terra-beyond` with `firebase deploy --only firestore:rules --project terra-beyond`. Until deployed, root Auto Save falls back to its legacy document path and Manual/Cloud Recovery remain device-only.
- The current client-side save format is not a server-authoritative anti-cheat boundary. Hiding Import/Export reduces casual file handling, but meaningful cheat resistance requires server-side validation of gameplay progression and inventory values.
