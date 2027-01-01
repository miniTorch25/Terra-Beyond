# Terra Beyond

The Upgrade Center is the active Skill Tree interface, with four upgrade categories (A–D) and 31 upgrade options. Its current Skill Tree v3 costs, Act gates, prerequisites, effects, disabled nodes, and Prestige estimates are documented in [`docs/SKILL_UPGRADE_BALANCE.md`](docs/SKILL_UPGRADE_BALANCE.md).

## Prestige 15, Act-based upgrades, and Auto Equip

Prestige now has a maximum level of 15. The Upgrade Center separates selected multi-rank upgrades into four Act segments; only the ranks belonging to the player's highest unlocked Act are available. The Gear panel includes independent **Auto Tool Equip** and **Auto Sword Equip** toggles. Each is unlocked separately in Skill Tree for 5 SP, and both preferences default to OFF.

Skill Tree v3 records the actual SP paid for each purchased rank. Version 2 saves are migrated without losing upgrade ranks, and Skill Tree reset refunds the historical amount actually spent rather than recalculating old ranks using the new prices. The v3 balance targets 59,154 SP for the full catalog, including disabled and future entries; 55,629 SP is outside the SP-income engine. Under the documented full-content income model, this is approximately a 30-Prestige-cycle target. The current Prestige cap remains 15, so completing every upgrade requires a future source of SP or a later progression expansion.

## Project context before future updates

Before every implementation, bug fix, or content update, read [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) together with this README. Then inspect the latest source files, related tests, and GitHub Actions status on `main`. Keep the context guide updated whenever a compatibility rule, design decision, or balance value changes.

## Daily Quests

The More → Quest page offers five randomized Daily Quests from unlocked Biomes and Sub-biomes. Tasks are either a specific Block or a Block Tag; destroying matching blocks advances progress. Players can reroll up to five unfinished quests per day. Completed quests cannot be rerolled. Daily tasks and rerolls reset at 00:00 Asia/Bangkok time, and progress is saved with the game.

Each quest awards IC automatically when completed. The reward scales with its required block count and is capped at 10 IC per quest. The target count uses the block's Spawn Rate and the player's current Block Damage: a higher spawn rate increases the base count, while a block that takes more hits to break reduces it. Main Quest remains Coming Soon.

## Player Buffs

The Buff system is active from the beginning of a new game and is independent of Skill Tree unlocks. The top-left indicator shows up to three Buff icons with a `+N` count for additional effects; pressing anywhere on the frame opens the complete details list. Current effects include Warm, Heat, Freezing, Hot, Suffocation, Peaceful, and Curse of Regressions. Peaceful reduces Artifact cooldown duration by 25% for ten seconds and stacks with Skill Tree cooldown reductions. Curse of Regressions is granted by Multi-Prestige batches of 2 or more, applies Block Damage -25% and Encyclopedia SP × the batch count, and is removed when the latest eligible biome is unlocked. Its levels are I–IV (2→I, 3→II, 4→III, 5→IV).

## Item Tags

Every Inventory item has a `tags` array. Tags are the shared source of truth for item type and gameplay eligibility; a single item may have multiple tags at the same time.

| Tag | Meaning and assignment rule |
|---|---|
| `Item` | Ordinary non-liquid inventory items, including resources, materials, and consumables. |
| `Liquid` | Liquid inventory items. This is the primary type tag for Water, Seawater, Petrol Can, and other liquids. |
| `Natural` | Items obtained directly from natural world sources, including block drops and Liquid Sources. |
| `Crafted` | Items produced by a Crafting Table recipe only. Do not apply this tag to Tool, Sword, or Artifact equipment, or to items that are only produced by the Furnace. |
| `Tool` | Equipment that belongs in Tool slots. |
| `Sword` | Weapons that belong in Sword slots. |
| `Artifact` | Equipment that belongs in Artifact slots. |
| `Smelting` | Input materials/components consumed by Furnace or Alloy processing, including fuel inputs. |
| `Smelted` | Items produced as outputs by Furnace or Alloy processing. This is distinct from `Smelting`. |
| `Fuel` | Items that can be loaded into the Furnace's actual Fuel slots and burned. |

Tags are additive, not mutually exclusive. Examples include `Item + Natural + Smelting + Fuel` for Grass or Coal, `Item + Crafted + Smelting` for an alloy component, `Liquid + Natural` for Water, and `Liquid + Smelting + Fuel + Smelted` for Petrol Can. Petrol Can is not Natural because it is produced by processing rather than collected from a natural source.

### Rules for adding or changing an item

1. Set exactly one primary type tag: `Item`, `Liquid`, `Tool`, `Sword`, or `Artifact`.
2. Add `Natural` only when the item is obtained directly from a block drop, natural Liquid Source, or another explicitly natural world source.
3. Add `Crafted` only when the item is an output in the Crafting Table item recipe catalog (`RECIPES.item`). Tool and Artifact recipes use their equipment tags instead.
4. Add `Smelting` when the item is a material or recipe-specific input consumed by a Furnace/Alloy process. Add `Fuel` as well only when it can be burned from the Furnace Fuel slots. Add `Smelted` when the item is an output in `FURNACE_ALL_RECIPES`; a recipe output may also carry another applicable tag.
5. Keep the item's existing stable ID and sprite paths. Tags are static item metadata and do not change the Cloud Save schema.

The canonical definitions and helper functions are in `src/item-tags.js`. Item assignments and the Natural, Crafting Table output, Smelting input, Smelted output, and Fuel registries are in `src/inventory.js`. Use `hasItemTag` / `hasAnyItemTag` rather than checking item category strings or a single tag field. Equipment slots, Item Hotbar eligibility, Inventory actions, Crafting Table output validation, Furnace input eligibility, Furnace output validation, and Furnace Fuel loading/rendering are Tag-driven. The legacy `category` property remains only as compatibility metadata; do not use it as the gameplay source of truth.

## Block Tags

Every block definition has a `tags` array that identifies its material or natural category. Block Tags are separate from Inventory Item Tags and currently use one primary category per block.

| Tag | Meaning |
|---|---|
| `None` | The block has no clearly assigned category yet. |
| `Plant` | Plants, crops, vegetables, leaves, and tree saplings. |
| `Ground` | Loose ground materials such as soil, sand, and gravel. |
| `Wood` | Tree stumps, logs, and blocks made from wood. |
| `Rock` | Hard stone blocks and rock-type deposits. |
| `Metal` | Metal ores and metal-type blocks. |
| `Gem` | Gem ores, crystals, and gemstones. |

The canonical values and `getBlockTags` helper are in `src/block-tags.js`; each block's assignment is stored beside its definition in `src/game.js`. The Block Encyclopedia shows the selected block's category in a separate **Block Tag** row. Blocks without a valid assignment resolve to `None`, and the array format allows additional tags to be introduced later. Block Tags are descriptive metadata only: they do not change mining, drops, HP, spawn rates, or save data.

## Game progress and Google Cloud Save

Terra Beyond stores gameplay progress in Cloud Firestore under the signed-in Google Account. On startup, the game loads the save associated with the connected account and synchronizes progress automatically while online.

Open **More → Google Account** to manage progress:
- **Sign in with Google** loads the selected account's Cloud Save. A newly used account receives its initial game save automatically.
- **Save Game Now** immediately sends the current progress to the connected Google Account. Normal gameplay progress is also synchronized automatically.
- **Sign Out** asks for confirmation, saves the current progress before disconnecting, then clears the active game session.

The cloud game save includes the current biome and block health, unlocked biomes, inventory, world drops and their remaining lifetime, Infinity Catalyst balance, Workbench stations and crafted recipes, equipment, six Item Hotbar assignments, Furnace production queue, loaded and burning fuel, and processing progress, Prestige progress, Skill Tree levels and Skill Points, and Artifact ability charges and cooldowns.

A device-local recovery snapshot is also written after progress changes, scoped separately to the signed-in Google UID or the guest session. This protects recent progress across reloads and sign-in redirects. If the local snapshot is newer than the Cloud Save, the game asks which copy to keep before replacing either one. Cloud writes use Firestore transactions and monotonically increasing revisions so an older tab or device cannot silently overwrite a newer save. Gameplay settings and panel layout preferences remain stored locally on the device. Older LocalStorage game saves are migrated to Cloud Firestore when the player signs in and are removed after a successful transfer.

The former **Backup and Delete** page and its **Download Backup** and **Restore Backup** actions are no longer part of the interface. **Save Game Now** is the only manual game-progress action on the Google Account page.

Firestore access rules are maintained in `firestore.rules` and configured by `firebase.json` for the `terra-beyond` project. They must be deployed to Firebase (for example, with `firebase deploy --only firestore:rules`) before they protect the live database; the GitHub Pages workflow does not deploy Firebase rules.

## Item Hotbar

The in-game Hotbar has three rows below the mining area: six Tool/Weapon slots, six Artifact slots, and six Item Hotbar slots. Item Hotbar accepts ordinary Items and Liquids only; Tools, Swords, and Artifacts remain in their dedicated rows. Clicking an Artifact slot runs its ability against the current block or active Liquid Source automatically; passive Artifacts keep their existing passive behavior.

Each Item Hotbar slot stores an item ID reference and does not reserve or consume inventory. Its number always mirrors the current Inventory quantity. When that quantity reaches zero, the slot remains assigned, shows `0`, and fades its icon; collecting or crafting that item makes the slot usable again automatically.

Assign an Item or Liquid by dragging its dropped world item to an Item Hotbar slot in the game or Gear panel. The entire dropped stack is returned to Inventory and the slot is assigned immediately. Clicking an assigned slot in the Gear panel unequips it without changing Inventory. The Item Detail **Equip Item Hotbar** action uses the first empty slot, or replaces slot 1 when all six are occupied; when the item is already assigned, the same button becomes **Unequip Item Hotbar**, including when the Inventory count is zero. The in-game Item Hotbar has no unequip action. A single tap attempts to use the assigned item; items without a registered Use action do nothing. Double-tapping still drops one item of that type into the world. Dragging out of an Item Hotbar slot is disabled and no longer drops or places an item; the old handler is retained behind a disabled feature flag for a possible future re-enable. World Items expire after 30 seconds.

The Item Hotbar always uses the neutral gray palette from the Cave biome, regardless of the current biome. Dragging an existing world drop onto an Item Hotbar slot and assigning items through the Item Detail action remain supported.

Older Cloud Saves without an Item Hotbar field load with six empty slots. Item Hotbar assignments are included in future Cloud Saves, including assignments whose current Inventory count is zero.

## Toast notifications

The game uses three toast text areas with separate purposes:

| Toast Text | Type | UI element | Purpose |
|---|---|---|---|
| Toast Text 1 | Warn | `#toast-notifications` | Displays warnings and caution messages, such as unavailable actions or missing requirements. |
| Toast Text 2 | Drop | `#toast-drop-log` | Displays received items with their icon and amount, including mined or collected items, smelted items, and crafted Items, Tools, and Artifacts. |
| Toast Text 3 | Discovery | `#toast-encyclopedia-discoveries` | Displays a green notification when a new block is unlocked in the Encyclopedia. |

Warn and Drop toasts remain visible for 5 seconds. Discovery toasts remain visible for 4 seconds. Drop notifications can be disabled with **Show Drop Notifications**, while Discovery notifications can be disabled with **Discovery Toast** in **More → Setting**.

## Liquid sources

Liquid sources are attached to eligible blocks. The percentage is shown on the block while a percentage-based source remains active.

| Biome or area | Liquid | Starting amount |
|---|---|---:|
| Plains | Water | 10% |
| Plains River | Water | 25% |
| Tundra | Cold Water | 35% |
| Jungle | Liquid Poison from Spike Trap blocks | Direct extraction |
| Sunken Sea | Seawater | 101% |

For percentage-based sources, each 10% collected (or the remaining amount when less than 10% remains) is one extraction unit and yields 1–5 liquid items. The Wood Bucket collects 10% per use. The Omnidraw Syringe collects 30% per use. A 101% source is unlimited: collecting from it does not reduce its amount. Sunken Sea's Seawater source is active and is attached to every Sunken Sea block.

Jungle Spike Trap blocks are handled separately from percentage-based sources. Using either the Wood Bucket or Omnidraw Syringe consumes the Spike Trap block and yields 1–5 Liquid Poison plus 1 Raw Iron.

The **Preserve Liquid Sources** option in **More → Setting** is disabled by default. When enabled, it prevents mining blocks that contain a finite percentage-based liquid source, avoiding accidental loss. Turn it off to mine those blocks; the attached source is lost when the block breaks. Unlimited 101% sources can still be mined regardless of this setting. The preference is saved locally, so an explicitly saved player choice is preserved between sessions.

Liquid Source appearance can be adjusted from **More → Setting**. The size control changes the background height from 5% to 100% of the block stage. The vertical position uses percentages: positive values move the source upward and negative values move it downward. Both values are saved with local gameplay settings on this device.

## Plains and River

Plains block progression is Grass (5 HP, 40%), Pumpkin Block (8 HP, 10%), Oak Log (7 HP, 25%), Cobblestone (10 HP, 20%), and Emerald Ore (15 HP, 5%). Breaking Pumpkin Block drops Pumpkin.

River is a playable Plains sub-biome. Its block order is Grass (5 HP, 45%), Sugar Cane Crops (6 HP, 25%), Clay (8 HP, 20%), and Cobble Rock (10 HP, 10%). Sugar Cane Crops drops Sugar Cane; Clay drops four Clay Balls; Cobble Rock drops Cobble Rock. River-exclusive textures remain in the shared Plains sprite folder.

Plains Natural items are ordered Grass, Pumpkin, Wood Scrap, Sugar Cane, Clay Ball, Cobble Rock, and Emerald, followed by Yarn Ball as a future item. Yarn Ball currently has no obtaining method; Cotton Plant blocks and Sheep mobs are planned for a later update. Crafted items are Oak Planks, Paper, and Bricks.

The Crafting Table turns 5 Wood Scrap into 1 Oak Plank, and Paper costs 5 Wood Scrap plus 10 Sugar Cane. Existing Crafting Table recipes that used Wood Scrap now use Oak Planks instead (Wood Pick 2, Rock Pick 1, Emerald Pick 1, Wood Bucket 13, Rock Hopper 7, and Picking Gloves 4). The Crafting Table station unlock cost remains unchanged. The Furnace retains Wood Scrap as fuel and also uses 3 Clay Balls plus 5 Wood Scrap to produce Bricks in 10 seconds.

Plains textures are grouped by type rather than by sub-biome: blocks in sprites/block/plains/, natural and crafted items in sprites/item/plains/, and Picks in sprites/tool/plains/. The new Emerald, Wood Pick, Rock Pick, and Emerald Pick textures replace their previous images at the existing in-game paths.

## Deep Caverns

Deep Caverns follows the Cave biome and contains five blocks in increasing rarity order: Deepslate, Lapis Ore, Gold Ore, Tungsten Ore, and Diamond Ore. Their spawn rates are 40%, 25%, 18%, 12%, and 5%, respectively.

Deep Caverns block HP is at least three times the matching position in the Cave progression: 135, 189, 270, 324, and 405 HP. Breaking each block drops its matching resource: Deepslate, Lapis, Raw Gold, Raw Tungsten, or Diamond.

Pick and Sword sprites are grouped together under `sprites/tool/<biome>/`, with each biome retaining its own folder. Natural resources and refined bars remain under `sprites/item/deep_caverns/`.

Deep Caverns uses a dark charcoal-grey visual theme with a subtle blue-grey undertone, keeping the blue muted and the dark grey dominant.


## Desert

Desert unlock cost: 75 Gold Bar, 40 Tungsten Bar, and 24 Diamond. Blocks: Sand (405 HP), Cactus (567 HP), Sandstone (810 HP), Sus Sand (972 HP), and Topaz Ore (1215 HP), with spawn rates of 40%, 25%, 18%, 12%, and 5%. Their drops are Sand, Cactus, Sand Pebble, Ancient Inscription, and Topaz. Sand can be smelted in the Furnace into Glass Shard. Desert uses a pale-orange UI theme.


## Sub-biomes

The Map groups sub-biomes under their parent biome. River is currently playable. The following sub-biomes are registered as **Coming Soon** and cannot be unlocked or visited yet; they appear when **Hide Upcoming Biomes** is turned off:

- Tundra: Frozen Cave, Spruce Forest
- Cave: Stronghold
- Deep Caverns: Trial Chamber, Ancient City
- Desert: Desert Pyramid, Mesa, Archaeological Site
- Jungle: Jungle Temple
- Sunken Sea: Ocean (a separate sub-biome, not the parent biome), Coral Reef Field, Ocean Monument
- Volcano: Lava Fields

The former Ocean biome is named **Sunken Sea** in the interface. Its existing internal ID remains `ocean` so saved progress, inventory ownership, and biome theme settings remain compatible.

## Furnace

The Furnace is unlocked in the Cave biome and is the unified production station. Its Production Queue has ten positions (A–J): the first three are available by default and the remaining seven are locked. Re-queueing a recipe adds to that recipe's existing queue count. Different recipes occupy separate positions and are processed in queue order, one product per completed cycle.

Common recipes use a 20-second base cycle before applicable Skill Tree time reductions, except Bricks which take 10 seconds:

- Raw Copper → Copper Bar
- Raw Iron → Iron Bar
- Raw Lead → Lead Bar
- Raw Gold → Gold Bar
- Raw Tungsten → Tungsten Bar
- Sand → Glass Shard
- Raw Nickel → Nickel Ingot
- Raw Titanium → Titanium Bar
- Raw Cobalt → Cobalt Ingot
- Raw Chromium → Chromium Plate
- 3 Clay Balls + 5 Wood Scrap → Bricks (10 seconds)

The Alloy category is part of the same Furnace queue; the former Alloy Smelter is no longer a separate station. Recipes can require their listed materials and recipe-specific fuel when added to the queue. Canceling one queued count or using **Cancel All** refunds the corresponding queued costs to Inventory.

Fuel is loaded separately into three Fuel slots and is consumed in order. Supported fuels and burn times are Grass 1 second, Wood Scrap 2 seconds, Spruce Wood 4 seconds, Coal 8 seconds, Peat 8 seconds, and Petrol Can 20 seconds. When a fuel stack is exhausted, the remaining queued fuel shifts forward. If no queued fuel is available while a recipe is processing, progress drains by one second per second until it reaches zero. **Cancel Fuel** returns queued fuel to Inventory; fuel that is currently burning is not part of the queued fuel slots.

The Furnace queue, processing progress, queued fuel, burning fuel, and remaining burn time are included in Cloud Save. Older saves are migrated: legacy Furnace input slots and the former Alloy Smelter queue are combined into the unified Production Queue. If a legacy save contains more distinct queued jobs than the ten available positions, overflow costs are returned to Inventory. Keep this migration path intact when changing save or production data structures.

## Inventory navigation

Inventory categories are navigated with Previous and Next controls. Navigation wraps in both directions: Previous on Item opens Skill Tree, and Next on Skill Tree returns to Item. The category label shows its current position out of six. Categories with Click Mode also show a mode selector and one chevron per available mode; the active mode is highlighted green. Item and Liquid show two or three chevrons depending on whether Duplicate Mode is hidden. Each category remembers its own Click Mode selection across panel closes and reloads.

## Duplicate Click Mode

The Item and Liquid Inventory categories support a **Duplicate** Click Mode. When enabled, clicking an item or liquid immediately spends **1 Infinity Catalyst (IC)** and adds **20** copies to Inventory without a confirmation dialog. A red warning toast appears when the player has insufficient IC or does not own at least one copy to use as a prototype. Duplicate Mode is hidden from the Click Mode cycle by default; turn off **Hide Duplicate Mode** in **More → Setting** to make it available. The preference is stored with the other local gameplay settings.

## Existing Biome Block Catalog

This catalog follows the biome and sub-biome order in `src/biomes.js`. Each biome is listed once, with its sub-biomes directly beneath it. Block and Liquid entries are retained where supplied; areas without supplied entries are intentionally left with names only. Use this as the reference list when proposing future biome content, avoiding duplicate names or substantially repeated concepts.

### Plains

**Sub-biomes**
- River
- Forest
- Flower Field

**Block**
- Pumpkin Block

**River — Block**
- Sugar Cane Crops
- Clay
- Cobble Rock

### Tundra

**Sub-biomes**
- Frozen Cave
- Spruce Forest

### Cave

**Sub-biomes**
- Stronghold

**Block**
- Gravel

### Deep Caverns

**Sub-biomes**
- Trial Chamber
- Ancient City

**Block**
- Ruby

### Desert

**Sub-biomes**
- Desert Pyramid
- Mesa
- Archaeological Site

**Block**
- Death Bush

### Jungle

**Sub-biomes**
- Jungle Temple

**Block**
- Watermelon
- Cocoa Bean

### Sunken Sea

**Sub-biomes**
- Ocean
- Coral Reef Field
- Ocean Monument

**Ocean — Block**
- Prismarine Shard
- Dark Prismarine
- Coral

### Volcano

**Sub-biomes**
- Lava Fields

### Nether

**Block**
- Netherrack
- Blackstone
- Magma Block
- Black Quartz
- White Quartz
- Ancient Debris
- Hellstone

**Liquid**
- Lava

### Twilight Forest

**Block**
- Mycelium
- Brown Shroom
- Red Shroom
- Glow Shroom
- Twilight Oak
- Living Roots
- Sunstone
- Moonstone

### Wasteland

**Block**
- Radrock
- Radioactive Crystal
- Irradiated Salt
- Lithium
- Cinnabar
- Uranium
- Thorium

**Liquid**
- Nuclear Waste

### Aether

**Block**
- Aether Grass
- Quick Sand
- Skyroot
- Sky Dust
- Holy Stone
- Ambrosium
- Zanite
- Gravitite
- Osmium

**Liquid**
- Cloud

### Dwarven Mines

**Block**
- Dwarf Stone
- Platinum
- Mana Crystal
- Silver
- Mythril
- Adamantite
- Fairy Soul

**Liquid**
- Magma Liquid

### The End

**Block**
- Endstone
- Ender Obsidian
- Ender Pearl
- Iridescent Diamond
- Ender Amethyst

**Liquid**
- Ender Liquid
- Iridescent Liquid
- Ender Cloud

### Dragon Rift

**Block**
- Tearstone
- Draconium Dust
- Cthonic Copper
- Cthonic Silver
- Cthonic Gold
- Fire Dragon Scale
- Ice Dragon Scale
- Storm Dragon Scale

### Moon

**Block**
- Moon Sand
- Moon Rock
- Diorite
- Meteorite
- Aluminium
- Scrap Metal
- Meteor Runestone
- Cheese

### Mars

**Block**
- Martian Sand
- Martian Stone
- Granite
- Carbon Ice
- Martian Runestone
- Martian Gem
- Silicon
- Malachite

### Neptune

**Block**
- Hydrogen Sand
- Hydrostone
- Towanite
- Arsenic
- Azurite
- Hydro Runestone

**Liquid**
- Hydrogen
- Neptunium
- Cryofluid

### Death Planet

**Internal ID:** `death_star` (retained for existing save compatibility).

**Block**
- Cursed Moss
- Dark Ash
- Gloom Stone
- Thornwood
- Dragon Bone
- Burnt Wood
- Dark Runestone
- Demonium
- Corrupted Heart
- Death Dragon Scale

**Liquid**
- Death Dragon-Blood

### Primal Earth

**Block**
- Primordial grass
- Moss Block
- Limestone
- Rhyolite
- Terra Essence
- Garnet
- Amber
- Flame Quartz
- Rhyolite Runestone
- Chaos Fragment
- Primal Magma

**Liquid**
- Primal Liquid Magma

### Sun

**Block**
- Solar Dust
- Solar Stone
- Sun Crystal
- Solar Core
- Tritium
- Tritium Essence

**Liquid**
- Solar Plasma

### Cosmos

## Current progression rules and data reset

- Main-biome Prestige unlock requirements: Plains, Tundra, and Cave at Prestige 0; Deep Caverns at 1; Desert at 2; Jungle at 3; Sunken Sea at 5; Volcano at 7. Previously unlocked biomes in older Saves remain unlocked.
- Prestige also requires every currently available main-biome Encyclopedia block to be discovered in the current Prestige cycle. The checklist includes blocks from non-planned sub-biomes that appear under that parent's Encyclopedia and uses current discovery IDs rather than lifetime mining counts.
- Sub-biomes have no Prestige threshold. Their parent main biome must be unlocked before the sub-biome can be unlocked.
- Skill Tree reset refunds the exact SP invested in all ranks, restores Available SP to the lifetime earned total, and leaves the SP source ledger unchanged to avoid duplicate awards. Any newly locked Equipment slots are unequipped without consuming items; over-capacity Furnace jobs are cancelled with ingredients returned.
- Settings has a separate three-stage full-progress reset. It requires typing `DELETE`, removes only the Cloud Save for the currently signed-in Google Account, verifies deletion, then creates a fresh empty Save. Gameplay settings, panel layouts, and UI/display preferences are preserved. Cloud deletion failure must not clear current progress or allow an old queued Save to recreate the deleted data.
- Implementation details and test expectations are maintained in [docs/PROJECT_CONTEXT.md](docs/PROJECT_CONTEXT.md) and [docs/SKILL_UPGRADE_BALANCE.md](docs/SKILL_UPGRADE_BALANCE.md).

## Multi-slot saves

Terra Beyond keeps one automatic save and one Recovery Save, plus three independent Manual Save slots. The Google Account page exposes only **Save** and **Load** for manual slots; player-facing file Import/Export is not provided. Auto Save and Recovery Save are managed by the game, and loading a manual slot does not alter the saved copy in that slot.

Manual saves and Recovery Save use separate Cloud Firestore documents under the signed-in player's account. Guest saves remain on the current device. The Firestore rules are stored in `firestore.rules`; the GitHub Pages workflow does not deploy them. After changing those rules, publish them to the Firebase project with:

```sh
firebase deploy --only firestore:rules --project terra-beyond
```

Local saves are still client-side data. Removing file Import/Export is not sufficient to prevent deliberate editing through browser developer tools; a server-authoritative validation layer would be required for stronger anti-cheat protection.
