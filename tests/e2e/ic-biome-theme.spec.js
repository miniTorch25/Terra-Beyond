import { test, expect } from "./fixtures.js";

test("Infinity Catalyst balance and accents follow every playable biome theme", async ({ page }) => {
  const themes = {
    plains: { border: "rgb(139, 155, 101)", text: "rgb(240, 245, 217)", symbol: "rgb(215, 237, 141)", label: "rgb(182, 201, 139)" },
    tundra: { border: "rgb(139, 180, 199)", text: "rgb(240, 248, 251)", symbol: "rgb(196, 230, 243)", label: "rgb(196, 230, 243)" },
    cave: { border: "rgb(173, 173, 173)", text: "rgb(247, 247, 247)", symbol: "rgb(224, 224, 224)", label: "rgb(224, 224, 224)" },
    deep_caverns: { border: "rgb(113, 130, 142)", text: "rgb(237, 242, 245)", symbol: "rgb(203, 213, 221)", label: "rgb(203, 213, 221)" },
    desert: { border: "rgb(217, 164, 119)", text: "rgb(255, 240, 223)", symbol: "rgb(255, 208, 160)", label: "rgb(255, 208, 160)" },
    jungle: { border: "rgb(146, 210, 180)", text: "rgb(233, 255, 245)", symbol: "rgb(184, 236, 210)", label: "rgb(184, 236, 210)" },
    ocean: { border: "rgb(88, 174, 181)", text: "rgb(232, 251, 250)", symbol: "rgb(164, 240, 233)", label: "rgb(164, 240, 233)" },
    lava_fields: { border: "rgb(173, 173, 173)", text: "rgb(247, 247, 247)", symbol: "rgb(224, 224, 224)", label: "rgb(224, 224, 224)" },
  };

  await page.goto("/");
  const balance = page.locator(".ic-balance");
  await expect(balance).toBeAttached();

  for (const [biome, expected] of Object.entries(themes)) {
    await page.locator("body").evaluate((body, id) => {
      body.dataset.biome = id;
    }, biome);

    const actual = await balance.evaluate((node) => ({
      border: getComputedStyle(node).borderTopColor,
      text: getComputedStyle(node).color,
      symbol: getComputedStyle(node.querySelector(".ic-symbol")).color,
      label: getComputedStyle(node.querySelector("small")).color,
    }));
    expect(actual, biome).toEqual(expected);
  }
});
