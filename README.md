# Terra Beyond

## Game progress saves

Terra Beyond automatically saves gameplay progress in the browser's LocalStorage and restores it when the game opens again.

The save includes:
- Current biome, current block, and remaining block HP
- Unlocked biomes and inventory item counts
- Items dropped into the world, including their remaining lifetime
- Infinity Catalyst balance
- Unlocked Workbench stations and crafted recipes
- Equipped tools, swords, and artifacts

Settings and navigation panel layouts are stored separately and are not overwritten by gameplay saves. The **Reset Game Progress** action starts a fresh Plains run and saves that reset state.

**Storage limitation:** saves are local to the current browser and device. They are not uploaded to a cloud account or synchronized between devices. Clearing this site's browser storage or using a private browsing session can remove or prevent the save from being retained.


## Liquid source protection

Grass blocks have a 25% chance to reveal a small water source when they appear. The source is attached to that block and disappears immediately if the block is mined and replaced.

The **Preserve Liquid Sources** option in More → Settings is enabled by default. While enabled, a block with a water source cannot be mined, preventing accidental loss. Turn the option off to mine through the block; the attached source is then lost when the block breaks. The preference is stored with the other local gameplay settings.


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
