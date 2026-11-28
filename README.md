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
