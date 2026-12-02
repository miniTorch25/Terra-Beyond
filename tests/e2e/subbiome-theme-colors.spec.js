import { test, expect } from "./fixtures.js";

test("Subbiome drawer controls and selection surfaces follow their parent biome palette", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  const palettes = {
    plains: {
      toggle: "rgb(73, 107, 73)",
      toggleBorder: "rgb(165, 193, 138)",
      drawer: "rgb(38, 60, 43)",
      disabledButton: "rgb(48, 61, 49)",
    },
    tundra: {
      toggle: "rgb(65, 107, 128)",
      toggleBorder: "rgb(184, 217, 232)",
      drawer: "rgb(32, 61, 77)",
      disabledButton: "rgb(38, 57, 69)",
    },
    cave: {
      toggle: "rgb(100, 100, 100)",
      toggleBorder: "rgb(211, 211, 211)",
      drawer: "rgb(51, 51, 51)",
      disabledButton: "rgb(54, 54, 54)",
    },
    deep_caverns: {
      toggle: "rgb(67, 81, 93)",
      toggleBorder: "rgb(147, 165, 178)",
      drawer: "rgb(40, 50, 58)",
      disabledButton: "rgb(41, 50, 58)",
    },
    desert: {
      toggle: "rgb(166, 107, 67)",
      toggleBorder: "rgb(255, 208, 160)",
      drawer: "rgb(112, 74, 52)",
      disabledButton: "rgb(114, 83, 62)",
    },
    jungle: {
      toggle: "rgb(67, 136, 108)",
      toggleBorder: "rgb(184, 236, 210)",
      drawer: "rgb(36, 86, 66)",
      disabledButton: "rgb(38, 79, 62)",
    },
    ocean: {
      toggle: "rgb(28, 119, 130)",
      toggleBorder: "rgb(164, 240, 233)",
      drawer: "rgb(12, 53, 66)",
      disabledButton: "rgb(13, 53, 64)",
    },
    lava_fields: {
      toggle: "rgb(100, 100, 100)",
      toggleBorder: "rgb(211, 211, 211)",
      drawer: "rgb(48, 48, 48)",
      disabledButton: "rgb(54, 54, 54)",
    },
  };
  const plannedSubbiomes = {
    plains: "plains_forest",
    tundra: "tundra_frozen_cave",
    cave: "cave_stronghold",
    deep_caverns: "deep_caverns_trial_chamber",
    desert: "desert_pyramid",
    jungle: "jungle_temple",
    ocean: "sunken_sea_ocean",
    lava_fields: "volcano_lava_fields",
  };
  const biomeIds = Object.keys(palettes);
  const snapshotsByWorldTheme = [];

  for (const worldTheme of biomeIds) {
    await page.locator("body").evaluate((body, biome) => {
      body.dataset.biome = biome;
    }, worldTheme);
    const snapshots = [];

    for (const biomeId of biomeIds) {
      const row = page.locator('[data-biome-row="' + biomeId + '"]');
      const drawerToggle = row.locator("[data-biome-drawer-toggle]");
      if (await drawerToggle.getAttribute("aria-expanded") !== "true") {
        await drawerToggle.click();
      }
      const drawer = row.locator(".map-subbiome-drawer");
      const plannedButton = row.locator('[data-subbiome-action="' + plannedSubbiomes[biomeId] + '"]');

      await expect(drawer).toBeVisible();
      await expect(plannedButton).toBeDisabled();
      snapshots.push(await row.evaluate((node, actionId) => {
        const toggle = node.querySelector(".biome-drawer-toggle");
        const drawerNode = node.querySelector(".map-subbiome-drawer");
        const action = node.querySelector('[data-subbiome-action="' + actionId + '"]');
        return {
          toggleBackground: getComputedStyle(toggle).backgroundColor,
          toggleBorder: getComputedStyle(toggle).borderTopColor,
          drawerBackground: getComputedStyle(drawerNode).backgroundColor,
          disabledButtonBackground: getComputedStyle(action).backgroundColor,
        };
      }, plannedSubbiomes[biomeId]));
    }

    snapshotsByWorldTheme.push(snapshots);
  }

  for (const snapshots of snapshotsByWorldTheme) {
    for (let index = 0; index < biomeIds.length; index += 1) {
      expect(snapshots[index]).toEqual({
        toggleBackground: palettes[biomeIds[index]].toggle,
        toggleBorder: palettes[biomeIds[index]].toggleBorder,
        drawerBackground: palettes[biomeIds[index]].drawer,
        disabledButtonBackground: palettes[biomeIds[index]].disabledButton,
      });
    }
  }

  for (let worldThemeIndex = 1; worldThemeIndex < snapshotsByWorldTheme.length; worldThemeIndex += 1) {
    expect(snapshotsByWorldTheme[worldThemeIndex]).toEqual(snapshotsByWorldTheme[0]);
  }
});
