# Terra Beyond

## Project context before future updates

Before every implementation, bug fix, or content update, read [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md) together with this README. Then inspect the latest source files, related tests, and GitHub Actions status on `main`. Keep the context guide updated whenever a compatibility rule, design decision, or balance value changes.

## Game progress and Google Cloud Save

Terra Beyond stores gameplay progress in Cloud Firestore under the signed-in Google Account. On startup, the game loads the save associated with the connected account and synchronizes progress automatically while online.

Open **More → Google Account** to manage progress:
- **Sign in with Google** loads the selected account's Cloud Save. A newly used account receives its initial game save automatically.
- **Save Game Now** immediately sends the current progress to the connected Google Account. Normal gameplay progress is also synchronized automatically.
- **Sign Out** asks for confirmation, saves the current progress before disconnecting, then clears the active game session.

The cloud game save includes the current biome and block health, unlocked biomes, inventory, world drops and their remaining lifetime, Infinity Catalyst balance, Workbench stations and crafted recipes, equipment, Furnace production queue, loaded and burning fuel, and processing progress, Prestige progress, Skill Tree levels and Skill Points, and Artifact ability charges and cooldowns.

While signed out or offline, the active game session is kept in memory only. It is not saved to the device and will be lost when the page reloads. Gameplay settings and panel layout preferences remain stored locally on the device. Older LocalStorage game saves are migrated to Cloud Firestore when the player signs in and are removed after a successful transfer. If both a legacy device save and an account Cloud Save need to be reconciled, the game presents a choice before replacing progress.

The former **Backup and Delete** page and its **Download Backup** and **Restore Backup** actions are no longer part of the interface. **Save Game Now** is the only manual game-progress action on the Google Account page.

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

Common recipes use a 20-second base cycle before applicable Skill Tree time reductions:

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

The Alloy category is part of the same Furnace queue; the former Alloy Smelter is no longer a separate station. Recipes can require their listed materials and recipe-specific fuel when added to the queue. Canceling one queued count or using **Cancel All** refunds the corresponding queued costs to Inventory.

Fuel is loaded separately into three Fuel slots and is consumed in order. Supported fuels and burn times are Grass 1 second, Wood Scrap 2 seconds, Spruce Wood 4 seconds, Coal 8 seconds, Peat 8 seconds, and Petrol Can 20 seconds. When a fuel stack is exhausted, the remaining queued fuel shifts forward. If no queued fuel is available while a recipe is processing, progress drains by one second per second until it reaches zero. **Cancel Fuel** returns queued fuel to Inventory; fuel that is currently burning is not part of the queued fuel slots.

The Furnace queue, processing progress, queued fuel, burning fuel, and remaining burn time are included in Cloud Save. Older saves are migrated: legacy Furnace input slots and the former Alloy Smelter queue are combined into the unified Production Queue. If a legacy save contains more distinct queued jobs than the ten available positions, overflow costs are returned to Inventory. Keep this migration path intact when changing save or production data structures.

## Duplicate Click Mode

The Item and Liquid Inventory categories support a **Duplicate** Click Mode. When enabled, clicking an item or liquid immediately spends **1 Infinity Catalyst (IC)** and adds **20** copies to Inventory without a confirmation dialog. A red warning toast appears when the player has insufficient IC or does not own at least one copy to use as a prototype. Duplicate Mode is hidden from the Click Mode cycle by default; turn off **Hide Duplicate Mode** in **More → Setting** to make it available. The preference is stored with the other local gameplay settings.

## Existing Biome Block Catalog

This catalog records existing block and liquid names supplied for these areas. Use it as the reference list when proposing future biome content. Do not suggest a new block or liquid that duplicates an existing entry by name or substantially repeats its established concept. Keep Block and Liquid entries separate. This is a planning reference; it does not by itself confirm that every listed entry is currently implemented or obtainable in-game.


### Biome names (from `src/biomes.js`, in source order)

- Plains
- Tundra
- Cave
- Deep Caverns
- Desert
- Jungle
- Sunken Sea
- Volcano
- Nether
- Twilight Forest
- Wasteland
- Aether
- Dwarven Mines
- The End
- Dragon Rift
- Moon
- Mars
- Neptune
- Death Star
- Primal Earth
- Sun
- Cosmos

### Sub-biome names (from `src/biomes.js`, in source order)

- Plains: River
- Plains: Forest
- Plains: Flower Field
- Tundra: Frozen Cave
- Tundra: Spruce Forest
- Cave: Stronghold
- Deep Caverns: Trial Chamber
- Deep Caverns: Ancient City
- Desert: Desert Pyramid
- Desert: Mesa
- Desert: Archaeological Site
- Jungle: Jungle Temple
- Sunken Sea: Ocean
- Sunken Sea: Coral Reef Field
- Sunken Sea: Ocean Monument
- Volcano: Lava Fields

### Plains

**Block**
- Pumpkin

### River (Plains)

**Block**
- Clay
- Sugar Cane

### Cave

**Block**
- Gravel

### Deep Caverns

**Block**
- Ruby

### Desert

**Block**
- Death Bush

### Jungle

**Block**
- Watermelon
- Cocoa Bean

### Ocean

**Block**
- Prismarine Shard
- Dark Prismarine
- Coral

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
