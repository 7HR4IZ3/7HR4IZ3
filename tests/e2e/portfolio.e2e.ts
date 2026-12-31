import { expect, test, type Page } from "@playwright/test";

const seen = (page: Page) => page.addInitScript(() => sessionStorage.setItem("thraize-built", "1"));

test("the home page says who, what and how to get in touch", async ({ page }) => {
  await seen(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /software for ideas that do not fit a template/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "See the work" })).toHaveAttribute("href", "#work");
  for (const name of ["MACLand", "Kaizen Code", "Hoot", "OpenHub"]) await expect(page.getByRole("heading", { name, exact: true })).toBeAttached();
  await expect(page.locator("#contact").getByRole("link", { name: /@/ })).toHaveAttribute("href", /^mailto:/);
});

test("a visitor can skip the build and keep the finished page", async ({ page }) => {
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Skip the build" });
  await skip.or(page.getByRole("button", { name: /^Edit (the )?code$/ })).first().waitFor({ timeout: 30_000 });
  if (await skip.isVisible()) await skip.click();
  await expect(page.locator("[data-wait]")).toHaveCount(0, { timeout: 30_000 });
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/building/);
});

test("an edit changes only this visitor's page and can be undone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: /^Edit (the )?code$/ }).click();
  const code = page.getByRole("textbox", { name: "The code of this page" });
  await expect(code).toBeFocused();
  await code.fill((await code.inputValue()).replace("See the work", "Look around"));
  await expect(page.getByRole("link", { name: "Look around" })).toBeVisible();
  await page.getByRole("button", { name: "Undo my changes" }).click();
  await expect(page.getByRole("link", { name: "See the work" })).toBeVisible();
});

test("the bars change the time of day from the keyboard", async ({ page }) => {
  await seen(page);
  await page.goto("/");
  const slider = page.getByRole("slider", { name: "Time of day" });
  await expect(page.locator(".hours__now b")).toHaveText(/\d/);
  const before = Number(await slider.getAttribute("aria-valuenow"));
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveAttribute("aria-valuenow", String((before + 1) % 24));
  await page.getByRole("button", { name: "Back to the real time" }).click();
  await expect(slider).toHaveAttribute("aria-valuenow", String(before));
});

test("the page is whole without 3D graphics", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith("webgl") ? null : (original as (...args: unknown[]) => unknown).call(this, kind, ...rest); } as typeof original;
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scene", "off");
  await expect(page.locator("html")).not.toHaveClass(/building/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("[data-wait]")).toHaveCount(0);
});

test("a project page tells the whole story", async ({ page }) => {
  await page.goto("/work/vrmac");
  await expect(page.getByRole("heading", { level: 1, name: "VRMac" })).toBeVisible();
  for (const name of ["What it does", "What was hard", "What I learned", "Built with"]) await expect(page.getByRole("heading", { name })).toBeVisible();
});

test("keyboard users can skip the menu", async ({ page }) => {
  await page.goto("/work");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page.locator("#main-content")).toBeFocused();
});

test("nothing makes a page scroll sideways", async ({ page }) => {
  await seen(page);
  for (const path of ["/", "/work", "/about", "/lab", "/work/macland"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBeLessThanOrEqual(0);
  }
});

test("notes for the phone remote can be left once and read back", async ({ request }) => {
  const room = Array.from({ length: 10 }, () => "abcdefghjk"[Math.floor(Math.random() * 10)]).join("");
  const place = `/api/remote/${room}/offer-0`;
  expect((await request.get(place)).status()).toBe(204);
  expect((await request.put(place, { data: { sdp: "v=0 one" } })).status()).toBe(204);
  await expect.poll(async () => (await request.get(place)).status()).toBe(200);
  expect((await request.put(place, { data: { sdp: "not a note" } })).status()).toBe(400);
  expect((await request.get("/api/remote/nope/offer-0")).status()).toBe(400);
});

test("the ink study still works", async ({ page }) => {
  await page.goto("/demo/ink-blueprint");
  await expect(page).toHaveURL(/\/showcase\/ink-blueprint$/);
  await expect(page.locator(".blueprint-field")).toBeVisible();
  await expect(page.locator(".blueprint-plate")).toHaveCount(6);
  await expect(page.getByRole("link", { name: "Back to the site" })).toHaveAttribute("href", "/");
});
