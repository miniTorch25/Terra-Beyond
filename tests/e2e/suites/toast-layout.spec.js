import { test, expect } from "../fixtures.js";

test("grouped Dynamite Drop Toast hugs its visible item contents", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const geometry = await page.evaluate(() => {
    const container = document.querySelector("#toast-drop-log");
    const toast = document.createElement("div");
    toast.className = "toast-drop-entry toast-smelt-entry";

    const title = document.createElement("span");
    title.className = "toast-smelt-title";
    title.textContent = "Dynamite";
    toast.append(title);

    for (const [name, amount] of [["Cobble Rock", 4], ["Wood Scrap", 2]]) {
      const item = document.createElement("span");
      item.className = "toast-smelt-item";
      const image = document.createElement("img");
      image.alt = name;
      image.src = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
      const count = document.createElement("small");
      count.textContent = "+" + amount;
      item.append(image, count);
      toast.append(item);
    }

    container.append(toast);
    const toastRect = toast.getBoundingClientRect();
    const itemRects = [...toast.querySelectorAll(".toast-smelt-item")]
      .map(item => item.getBoundingClientRect());
    const lastItemRight = Math.max(...itemRects.map(rect => rect.right));
    return {
      width: toastRect.width,
      trailingSpace: toastRect.right - lastItemRight,
    };
  });

  expect(geometry.width).toBeLessThan(150);
  expect(geometry.trailingSpace).toBeLessThan(20);
});
