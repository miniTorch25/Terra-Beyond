import { test, expect } from "./fixtures.js";

test("Map biome buttons retain their individual colors across biome themes", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  const snapshots = [];
  for (const theme of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, biome) => { body.dataset.biome = biome; }, theme);
    snapshots.push(await page.locator(".map-biome-row:not(.is-planned) .biome-visit-button").evaluateAll((buttons) =>
      buttons.map((button) => ({
        biome: button.dataset.biomeColor,
        background: getComputedStyle(button).backgroundColor,
        border: getComputedStyle(button).borderTopColor,
        color: getComputedStyle(button).color,
      }))
    ));
  }

  expect(snapshots[1]).toEqual(snapshots[0]);
  expect(snapshots[2]).toEqual(snapshots[0]);
  expect(snapshots[3]).toEqual(snapshots[0]);
  expect(snapshots[4]).toEqual(snapshots[0]);
  expect(snapshots[5]).toEqual(snapshots[0]);
  expect(new Set(snapshots[0].map((button) => button.background)).size).toBe(8);
});

test("Bottom navigation keeps its dark surface while Map follows the active biome", async ({ page }) => {
  await page.goto("/");
  const mapButton = page.locator("#map-open");
  const expectedMapColors = {
    plains: "rgb(37, 61, 43)",
    tundra: "rgb(41, 73, 92)",
    cave: "rgb(68, 68, 68)",
    deep_caverns: "rgb(67, 81, 93)",
    jungle: "rgb(46, 112, 88)",
    ocean: "rgb(20, 93, 105)",
    lava_fields: "rgb(68, 68, 68)",
  };
  const menuBackgrounds = [];
  for (const biome of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, id) => { body.dataset.biome = id; }, biome);
    await mapButton.click();
    const menu = await page.locator(".bottom-menu").evaluate((node) => ({
      background: getComputedStyle(node).backgroundColor,
      border: getComputedStyle(node).borderTopColor,
    }));
    menuBackgrounds.push(menu);
    expect(await mapButton.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe(expectedMapColors[biome]);
    await mapButton.click();
  }
  expect(menuBackgrounds[1]).toEqual(menuBackgrounds[0]);
  expect(menuBackgrounds[2]).toEqual(menuBackgrounds[0]);
  expect(menuBackgrounds[3]).toEqual(menuBackgrounds[0]);
  expect(menuBackgrounds[4]).toEqual(menuBackgrounds[0]);
  expect(menuBackgrounds[5]).toEqual(menuBackgrounds[0]);
  expect(menuBackgrounds[0].background).toBe("rgba(37, 37, 37, 0.95)");
});

test("Inventory, Workbench, Gear and More keep their own palettes across biome themes", async ({ page }) => {
  await page.goto("/");
  const menus = [
    { id: "inventory", button: "#inventory-open", expected: "rgb(72, 72, 72)" },
    { id: "craft", button: "#craft-open", expected: "rgb(121, 82, 56)" },
    { id: "gear", button: "#gear-open", expected: "rgb(49, 91, 85)" },
    { id: "more", button: "#more-open", expected: "rgb(98, 71, 119)" },
  ];
  for (const menu of menus) {
    await page.locator(menu.button).click();
    const panel = page.locator('[data-nav-panel="' + menu.id + '"]');
    const snapshots = [];
    for (const theme of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
      await page.locator("body").evaluate((body, biome) => { body.dataset.biome = biome; }, theme);
      snapshots.push(await panel.evaluate((node) => ({
        background: getComputedStyle(node).backgroundImage,
        border: getComputedStyle(node).borderBottomColor,
      })));
    }
    expect(snapshots[1]).toEqual(snapshots[0]);
    expect(snapshots[2]).toEqual(snapshots[0]);
    expect(snapshots[3]).toEqual(snapshots[0]);
    expect(snapshots[4]).toEqual(snapshots[0]);
    expect(snapshots[5]).toEqual(snapshots[0]);
    expect(await panel.evaluate((node) => getComputedStyle(node).backgroundImage)).toContain(menu.expected);
    await page.locator(menu.button).click();
  }
});

test("Map background still follows the active biome theme", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();
  const backgrounds = [];
  for (const theme of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, biome) => { body.dataset.biome = biome; }, theme);
    backgrounds.push(await page.locator("#map-panel").evaluate((node) => getComputedStyle(node).backgroundImage));
  }
  expect(new Set(backgrounds).size).toBe(6);
});


test("Map biome rows and ! buttons keep their biome colors across world themes", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  const snapshots = [];
  for (const theme of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, biome) => { body.dataset.biome = biome; }, theme);
    const biomeStates = [];
    for (const biome of ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"]) {
      const row = page.locator('[data-biome-row="' + biome + '"]');
      const infoToggle = row.locator(".biome-info-toggle");
      biomeStates.push(await row.evaluate((node) => ({
        frameBorder: getComputedStyle(node).borderTopColor,
        infoButtonBackground: getComputedStyle(node.querySelector(".biome-info-toggle")).backgroundColor,
      })));
      await infoToggle.click();
      await expect(page.locator("#biome-detail-overlay")).toBeVisible();
      await page.locator("#biome-detail-close").click();
    }
    snapshots.push(biomeStates);
  }

  expect(snapshots[1]).toEqual(snapshots[0]);
  expect(snapshots[2]).toEqual(snapshots[0]);
  expect(snapshots[3]).toEqual(snapshots[0]);
  expect(snapshots[4]).toEqual(snapshots[0]);
  expect(snapshots[6]).toEqual(snapshots[2]);
  expect(new Set(snapshots[0].map((state) => state.frameBorder)).size).toBe(7);
  expect(new Set(snapshots[0].map((state) => state.infoButtonBackground)).size).toBe(7);
});

test("Inventory, Workbench and More navigation buttons use gray, brown and purple palettes", async ({ page }) => {
  await page.goto("/");
  const targets = [
    { id: "inventory", expected: "rgb(104, 104, 104)" },
    { id: "craft", expected: "rgb(121, 82, 56)" },
    { id: "more", expected: "rgb(98, 71, 119)" },
  ];
  const snapshots = [];
  for (const theme of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, biome) => { body.dataset.biome = biome; }, theme);
    const colors = [];
    for (const target of targets) {
      const button = page.locator('.menu-button[data-nav-target="' + target.id + '"]');
      await button.click();
      colors.push(await button.evaluate((node) => getComputedStyle(node).backgroundColor));
      await button.click();
    }
    snapshots.push(colors);
  }
  expect(snapshots[1]).toEqual(snapshots[0]);
  expect(snapshots[2]).toEqual(snapshots[0]);
  expect(snapshots[3]).toEqual(snapshots[0]);
  expect(snapshots[4]).toEqual(snapshots[0]);
  expect(snapshots[0]).toEqual(targets.map((target) => target.expected));
});


test("Navigation panel surfaces and controls match their button palettes in every biome", async ({ page }) => {
  await page.goto("/");
  const cases = [
    {
      id: "inventory",
      button: "#inventory-open",
      inspect: (panel) => ({
        panel: getComputedStyle(panel).backgroundImage,
        border: getComputedStyle(panel).borderBottomColor,
        tab: getComputedStyle(panel.querySelector(".inventory-tab.is-active")).backgroundColor,
      }),
      expected: { panel: "rgb(72, 72, 72)", border: "rgb(98, 98, 98)", tab: "rgb(104, 104, 104)" },
    },
    {
      id: "craft",
      button: "#craft-open",
      inspect: (panel) => ({
        panel: getComputedStyle(panel).backgroundImage,
        station: getComputedStyle(panel.querySelector(".workbench-station")).backgroundImage,
        tab: getComputedStyle(panel.querySelector(".workbench-tab.is-active")).backgroundColor,
      }),
      expected: { panel: "rgb(121, 82, 56)", station: "rgb(99, 68, 47)", tab: "rgb(121, 82, 56)" },
    },
    {
      id: "gear",
      button: "#gear-open",
      inspect: (panel) => ({
        panel: getComputedStyle(panel).backgroundImage,
        playerInfo: getComputedStyle(panel.querySelector(".player-info-panel")).backgroundImage,
      }),
      expected: { panel: "rgb(49, 91, 85)", playerInfo: "rgb(49, 91, 85)" },
    },
    {
      id: "more",
      button: "#more-open",
      inspect: (panel) => ({
        panel: getComputedStyle(panel).backgroundImage,
        placeholder: getComputedStyle(panel.querySelector(".panel-placeholder")).backgroundColor,
      }),
      expected: { panel: "rgb(98, 71, 119)", placeholder: "rgb(53, 38, 64)" },
    },
  ];

  for (const menu of cases) {
    await page.locator(menu.button).click();
    const panel = page.locator('[data-nav-panel="' + menu.id + '"]');
    const snapshots = [];
    for (const theme of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
      await page.locator("body").evaluate((body, biome) => { body.dataset.biome = biome; }, theme);
      snapshots.push(await panel.evaluate(menu.inspect));
    }
    expect(snapshots[1]).toEqual(snapshots[0]);
    expect(snapshots[2]).toEqual(snapshots[0]);
    for (const [key, value] of Object.entries(menu.expected)) {
      expect(snapshots[0][key]).toContain(value);
    }
    await page.locator(menu.button).click();
  }
});


test("Gear navigation button matches the Tidewater Green UI palette in every biome", async ({ page }) => {
  await page.goto("/");
  const button = page.locator("#gear-open");
  const snapshots = [];
  for (const biome of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, id) => { body.dataset.biome = id; }, biome);
    await button.click();
    snapshots.push(await button.evaluate((node) => ({
      background: getComputedStyle(node).backgroundColor,
      border: getComputedStyle(node).borderTopColor,
      color: getComputedStyle(node).color,
    })));
    await button.click();
  }
  expect(snapshots).toEqual([
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
    { background: "rgb(63, 113, 105)", border: "rgb(169, 210, 198)", color: "rgb(255, 255, 255)" },
  ]);
  await page.locator("#gear-open").click();
  const panelBackground = await page.locator("#gear-panel").evaluate((node) => getComputedStyle(node).backgroundImage);
  expect(panelBackground).toContain("rgb(49, 91, 85)");
});

test("Map navigation button follows the player's current biome palette", async ({ page }) => {
  await page.goto("/");
  const button = page.locator("#map-open");
  const expected = {
    plains: { background: "rgb(37, 61, 43)", border: "rgb(163, 196, 124)" },
    tundra: { background: "rgb(41, 73, 92)", border: "rgb(177, 210, 223)" },
    cave: { background: "rgb(68, 68, 68)", border: "rgb(208, 208, 208)" },
    deep_caverns: { background: "rgb(67, 81, 93)", border: "rgb(147, 165, 178)" },
    jungle: { background: "rgb(46, 112, 88)", border: "rgb(146, 210, 180)" },
    ocean: { background: "rgb(20, 93, 105)", border: "rgb(164, 240, 233)" },
    lava_fields: { background: "rgb(68, 68, 68)", border: "rgb(208, 208, 208)" },
  };
  for (const biome of ["plains", "tundra", "cave", "deep_caverns", "jungle", "ocean", "lava_fields"]) {
    await page.locator("body").evaluate((body, id) => { body.dataset.biome = id; }, biome);
    await button.click();
    const actual = await button.evaluate((node) => ({
      background: getComputedStyle(node).backgroundColor,
      border: getComputedStyle(node).borderTopColor,
    }));
    expect(actual).toEqual(expected[biome]);
    await button.click();
  }
});


test("Navigation panels stay above the bottom shortcut bar on mobile screens", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  const menus = [
    { button: "#inventory-open", panel: "#inventory-panel" },
    { button: "#craft-open", panel: "#craft-panel" },
    { button: "#gear-open", panel: "#gear-panel" },
    { button: "#more-open", panel: "#more-panel" },
    { button: "#map-open", panel: "#map-panel" },
  ];
  const navigation = page.locator(".bottom-menu");

  for (const menu of menus) {
    await page.locator(menu.button).click();
    const geometry = await page.locator(menu.panel).evaluate((panel) => ({
      top: panel.getBoundingClientRect().top,
      bottom: panel.getBoundingClientRect().bottom,
      menuTop: document.querySelector(".bottom-menu").getBoundingClientRect().top,
      viewportHeight: window.innerHeight,
    }));
    expect(geometry.top).toBeGreaterThanOrEqual(0);
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.menuTop + 1);
    expect(geometry.menuTop).toBeLessThan(geometry.viewportHeight);
    await page.locator(menu.button).click();
  }

  const menuGeometry = await navigation.evaluate((menu) => ({
    height: menu.getBoundingClientRect().height,
    buttons: [...menu.querySelectorAll(".menu-button")].map((button) => ({
      top: button.getBoundingClientRect().top,
      bottom: button.getBoundingClientRect().bottom,
      borderWidth: getComputedStyle(button).borderTopWidth,
      borderStyle: getComputedStyle(button).borderTopStyle,
      radius: getComputedStyle(button).borderTopLeftRadius,
    })),
  }));
  expect(menuGeometry.height).toBeGreaterThanOrEqual(88);
  expect(menuGeometry.buttons).toHaveLength(5);
  for (const button of menuGeometry.buttons) {
    expect(button.top).toBeGreaterThanOrEqual(0);
    expect(button.bottom).toBeLessThanOrEqual(844);
    expect(button.borderWidth).toBe("1px");
    expect(button.borderStyle).toBe("solid");
    expect(button.radius).toBe("10px");
  }
});

test("Half-screen navigation panels leave the bottom shortcut bar unobstructed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("terra-beyond-inventory-half-screen", "false");
    localStorage.setItem("terra-beyond-panel-layouts", JSON.stringify({
      inventory: { half: false, position: "bottom" },
    }));
  });
  await page.goto("/");
  await page.locator("body").evaluate((body) => { body.dataset.biome = "plains"; });
  await page.locator("#inventory-open").click();
  await page.locator('[data-ui-half="inventory"]').click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-bottom/);

  const panel = page.locator("#inventory-panel");
  await expect.poll(() => panel.evaluate((node) => node.getBoundingClientRect().top)).toBeGreaterThan(377);
  const geometry = await panel.evaluate((node) => ({
    top: node.getBoundingClientRect().top,
    bottom: node.getBoundingClientRect().bottom,
    menuTop: document.querySelector(".bottom-menu").getBoundingClientRect().top,
  }));
  expect(geometry.top).toBeCloseTo(geometry.menuTop / 2, 0);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.menuTop + 1);
});


test("Navigation panels use the requested default sizes and positions", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  const defaults = [
    { button: "#inventory-open", panel: '[data-nav-panel="inventory"]', position: "bottom" },
    { button: "#craft-open", panel: '[data-nav-panel="craft"]', position: "top" },
    { button: "#gear-open", panel: '[data-nav-panel="gear"]', position: "top" },
    { button: "#more-open", panel: '[data-nav-panel="more"]', position: "bottom" },
  ];

  for (const item of defaults) {
    await page.locator(item.button).click();
    const panel = page.locator(item.panel);
    await expect(panel).toHaveClass(/is-half/);
    await expect(panel).toHaveClass(item.position === "top" ? /is-top/ : /is-bottom/);
    await page.locator(item.button).click();
  }

  await page.locator("#map-open").click();
  const map = page.locator('[data-nav-panel="map"]');
  await expect(map).not.toHaveClass(/is-half/);
  const mapBounds = await map.evaluate((panel) => ({
    top: panel.getBoundingClientRect().top,
    bottom: panel.getBoundingClientRect().bottom,
    shortcutTop: document.querySelector(".bottom-menu").getBoundingClientRect().top,
  }));
  expect(mapBounds.top).toBe(0);
  expect(mapBounds.bottom).toBeLessThanOrEqual(mapBounds.shortcutTop + 1);
});

test("Inventory and Gear keep their configured top and bottom halves when opened together", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.clear());
  await page.goto("/");

  await page.locator("#inventory-open").click();
  await page.locator("#gear-open").click();

  const inventory = page.locator('[data-nav-panel="inventory"]');
  const gear = page.locator('[data-nav-panel="gear"]');
  await expect(inventory).toHaveClass(/is-half/);
  await expect(inventory).toHaveClass(/is-top/);
  await expect(gear).toHaveClass(/is-half/);
  await expect(gear).toHaveClass(/is-bottom/);
});


test("Biome unlock confirmation shows and consumes the new multi-material costs", async ({ page }) => {
  const save = (inventoryCounts) => ({
    version: 1, savedAt: Date.now(), currentBiomeId: "plains", unlockedBiomeIds: ["plains"],
    blockId: "grass", blockHp: 5, waterPuddle: false, inventoryCounts,
    detachedItems: [], nextWorldItemId: 1, catalystBalance: 100000000,
    unlockedStations: [], craftedRecipes: [],
    equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, null, null, null, null] },
  });
  await page.addInitScript((initialSave) => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
  }, save({
    item_grass: 100, wood_scrap: 75, cobble_rock: 50, emerald: 16,
    sweet_berry: 75, snowball: 75, ice_shard: 75, sapphire: 24,
    coal: 50, copper_bar: 50, iron_bar: 50, lead_bar: 50,
  }));
  await page.goto("/");
  await page.locator("#map-open").click();

  const tundra = page.locator('[data-biome-visit="tundra"]');
  await expect(tundra).toHaveText("Unlock");
  await expect(tundra).not.toContainText("16");
  await tundra.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-title")).toHaveText("Unlock Tundra?");
  for (const [name, amount] of [["Grass", "100"], ["Wood Scrap", "75"], ["Cobble Rock", "50"], ["Emerald", "16"]]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await page.locator("#biome-unlock-cancel").click();
  await expect(page.locator("#biome-unlock-overlay")).toBeHidden();
  await tundra.click();
  await page.locator("#biome-unlock-confirm").click();
  await expect(tundra).toHaveText("Visit");

  const cave = page.locator('[data-biome-visit="cave"]');
  await cave.click();
  for (const [name, amount] of [["Sweet Berry", "75"], ["Snowball", "75"], ["Ice Shard", "75"], ["Sapphire", "24"]]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await page.locator("#biome-unlock-confirm").click();
  await expect(cave).toHaveText("Visit");

  const deep = page.locator('[data-biome-visit="deep_caverns"]');
  await deep.click();
  for (const [name, amount] of [["Coal", "50"], ["Copper Bar", "50"], ["Iron Bar", "50"], ["Lead Bar", "50"]]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await page.locator("#biome-unlock-confirm").click();
  await expect(deep).toHaveText("Visit");
});


test("Biome and operational sub-biome spawn lists show block images before names and chances", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.clear();
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  const inspectSpawnRows = async (expectedRows) => {
    await expect.poll(() => page.locator("#biome-detail-spawn > li img").evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);
    const rows = await page.locator("#biome-detail-spawn > li").evaluateAll((items) => items.map((item) => ({
      children: [...item.children].map((child) => child.tagName),
      imageSrc: item.querySelector("img")?.getAttribute("src") || null,
      imageLoaded: (item.querySelector("img")?.naturalWidth || 0) > 0,
      name: item.querySelector("span")?.textContent.trim() || "",
      chance: item.querySelector("strong")?.textContent.trim() || "",
    })));
    expect(rows).toHaveLength(expectedRows.length);
    expect(rows.every((row) => row.children.join("/") === "IMG/SPAN/STRONG")).toBe(true);
    expect(rows.every((row) => row.imageLoaded)).toBe(true);
    expect(rows.map((row) => [row.name, row.chance])).toEqual(expectedRows);
    return rows;
  };

  await page.locator('[data-biome-info="plains"]').click();
  await expect(page.locator("#biome-detail-overlay")).toBeVisible();
  const plainsRows = await inspectSpawnRows([
    ["Grass", "40%"],
    ["Pumpkin Block", "10%"],
    ["Oak Log", "25%"],
    ["Cobblestone", "20%"],
    ["Emerald Ore", "5%"],
  ]);
  expect(plainsRows[0].imageSrc).toBe("./sprites/block/plains/grass.png");
  await page.locator("#biome-detail-close").click();

  const drawerToggle = page.locator('[data-biome-drawer-toggle="plains"]');
  if (await drawerToggle.getAttribute("aria-expanded") !== "true") await drawerToggle.click();
  await page.locator('[data-subbiome-info="plains_river"]').click();
  await expect(page.locator("#biome-detail-overlay")).toBeVisible();
  const riverRows = await inspectSpawnRows([
    ["Grass", "45%"],
    ["Sugar Cane Crops", "25%"],
    ["Clay", "20%"],
    ["Cobble Rock", "10%"],
  ]);
  expect(riverRows[1].imageSrc).toBe("./sprites/block/plains/sugar_cane_crops.png");
});
