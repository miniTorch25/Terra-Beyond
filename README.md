# Terra Beyond

## Saving, backup, and restore

Terra Beyond stores gameplay progress in Cloud Firestore under the signed-in Google Account. Progress is loaded from the cloud at startup and synchronized automatically while online. New progress is not written to browser LocalStorage. While signed out or offline, the active session remains in memory only and will not survive a page reload.

The cloud game save includes the current biome and block health, unlocked biomes, inventory, world drops and their remaining lifetime, Infinity Catalyst balance, Workbench stations and crafted recipes, equipment, Furnace and Alloy Smelter contents and progress, Prestige progress, and Artifact ability charges and cooldowns.

Open **More → Backup and Delete** to:
- Select **Save Game Now** to write the current progress to Cloud Firestore (Google sign-in required).
- Select **Download Backup (.json)** to export game progress, gameplay settings, and panel layout preferences into one portable JSON file.
- Select **Restore Backup (.json)** to import a previously downloaded Terra Beyond backup. Sign in with Google first. Confirming the restore uploads game progress to Cloud Firestore, updates gameplay settings and panel layouts on this device, then reloads the game. Invalid or unsupported files are rejected.
- Select **Reset Game Progress** to start a fresh Plains run. This reset does not delete gameplay settings or panel layout preferences.

**Cloud Save:** Open **More → Google Account** and sign in with Google to sync progress between devices. Older LocalStorage game saves are transferred to Cloud Firestore when you sign in and are removed from LocalStorage after a successful transfer. If both an older device save and a Cloud Save exist, the game asks which one to keep. While signed out or offline, new progress is temporary in the current session and is not stored on the device. Gameplay settings and panel layout preferences remain local. Keep a downloaded JSON backup before replacing a save.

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
| Ocean | Seawater | 101% (reserved for the planned Ocean biome) |

For percentage-based sources, each 10% collected (or the remaining amount when less than 10% remains) is one extraction unit and yields 1–5 liquid items. The Wood Bucket collects 10% per use. The Omnidraw Syringe collects 30% per use. A 101% source is unlimited: collecting from it does not reduce its amount. Ocean's Seawater source is active and is attached to every Ocean block.

Jungle Spike Trap blocks are handled separately from percentage-based sources. Using either the Wood Bucket or Omnidraw Syringe consumes the Spike Trap block and yields 1–5 Liquid Poison plus 1 Raw Iron.

The **Preserve Liquid Sources** option in **More → Setting** is disabled by default. When enabled, it prevents mining blocks that contain a finite percentage-based liquid source, avoiding accidental loss. Turn it off to mine those blocks; the attached source is lost when the block breaks. Unlimited 101% sources can still be mined regardless of this setting. The preference is saved locally, so an explicitly saved player choice is preserved between sessions.

Liquid Source appearance can be adjusted from **More → Setting**. The size control changes the background height from 5% to 100% of the block stage. The vertical position uses percentages: positive values move the source upward and negative values move it downward. Both values are saved with local settings and included in JSON backups.

## Deep Caverns

Deep Caverns follows the Cave biome and contains five blocks in increasing rarity order: Deepslate, Lapis Ore, Gold Ore, Tungsten Ore, and Diamond Ore. Their spawn rates are 40%, 25%, 18%, 12%, and 5%, respectively.

Deep Caverns block HP is at least three times the matching position in the Cave progression: 135, 189, 270, 324, and 405 HP. Breaking each block drops its matching resource: Deepslate, Lapis, Raw Gold, Raw Tungsten, or Diamond.

Pick and Sword sprites are grouped together under `sprites/tool/<biome>/`, with each biome retaining its own folder. Natural resources and refined bars remain under `sprites/item/deep_caverns/`.

Deep Caverns uses a dark charcoal-grey visual theme with a subtle blue-grey undertone, keeping the blue muted and the dark grey dominant.


## Desert

Desert unlock cost: 75 Gold Bar, 40 Tungsten Bar, and 24 Diamond. Blocks: Sand (405 HP), Cactus (567 HP), Sandstone (810 HP), Sus Sand (972 HP), and Topaz Ore (1215 HP), with spawn rates of 40%, 25%, 18%, 12%, and 5%. Their drops are Sand, Cactus, Sand Pebble, Ancient Inscription, and Topaz. Sand can be smelted in the Furnace into Glass Shard. Desert uses a pale-orange UI theme.

## Furnace

The Furnace is unlocked in the Cave biome and smelts raw ores from up to five input slots at the same time. Slots A and B are available by default; slots C, D and E are reserved and remain locked. Each occupied input slot contributes one item to each completed 20-second smelting cycle.

Smelting recipes:
- Raw Copper → Copper Bar
- Raw Iron → Iron Bar
- Raw Lead → Lead Bar
- Raw Gold → Gold Bar
- Raw Tungsten → Tungsten Bar

Fuel is loaded into slots F, G and H and is consumed in order. When a fuel stack in the first slot is exhausted, the remaining fuel stacks shift forward. Fuel durations are Grass 1 second, Wood Scrap 2 seconds, Spruce Wood 4 seconds, and Coal 8 seconds. If fuel runs out during a cycle, smelting progress drains by one second per second until it reaches zero. Completed bars are added to Inventory automatically, with one combined smelting toast for all input slots completed in that cycle.

To load the Furnace, select an item from Inventory while the Furnace view is active, then choose an available input or fuel slot. Only registered smelting materials and fuels can be inserted. Clicking an occupied slot returns its stack to Inventory; the currently burning fuel cannot be removed until its burn time ends. Furnace contents and progress are included in the local game save.


## Duplicate Click Mode

The Item and Liquid Inventory categories support a **Duplicate** Click Mode. When enabled, clicking an item or liquid immediately spends **1 Infinity Catalyst (IC)** and adds **20** copies to Inventory without a confirmation dialog. A red warning toast appears when the player has insufficient IC or does not own at least one copy to use as a prototype. Duplicate Mode is hidden from the Click Mode cycle by default; turn off **Hide Duplicate Mode** in **More → Setting** to make it available. The preference is stored with the other local gameplay settings.
