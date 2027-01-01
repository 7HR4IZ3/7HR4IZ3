import { expect, test, type Page } from "@playwright/test";

type Peek = { stage: { eye: { x: number }; aim: { x: number }; now: number; agents: unknown[]; me: { x: number } | null; order: { id: string; x: number; home: number }[]; level: number } };
const peek = <T,>(page: Page, read: (stage: Peek["stage"]) => T) => page.evaluate(`(${read.toString()})(window.stage)`) as Promise<T>;
/** The finished page, with the scene running. */
const visit = async (page: Page, path = "/") => {
  await page.addInitScript(() => sessionStorage.setItem("thraize-built", "1"));
  await page.goto(`${path}?stage`);
  await expect(page.locator("html")).toHaveAttribute("data-scene", "on", { timeout: 45_000 });
};
const windowOf = (page: Page, id: string) => page.locator(`[data-window="${id}"]`);
const go = async (page: Page, id: string) => {
  await page.evaluate((to) => (window as unknown as { stage: { go: (id: string) => void } }).stage.go(to), id);
  await page.waitForTimeout(900);
};

test("the home page says whose it is, what they do and how to reach them", async ({ page }) => {
  await visit(page);
  await expect(page.getByRole("heading", { level: 1, name: "Thraize" })).toBeVisible();
  await expect(page.getByText("Full-stack engineer", { exact: true }).first()).toBeVisible();
  await expect(page.locator("a[href^='mailto:']").first()).toBeAttached();
  for (const name of ["MACLand", "Kaizen Code", "Hoot", "OpenHub"]) await expect(page.getByRole("region", { name, exact: true })).toBeAttached();
});

test("the page builds itself, and a visitor can finish it at once", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Finish the build now" });
  await skip.or(page.getByRole("button", { name: "Edit this page" })).first().waitFor({ timeout: 45_000 });
  if (await skip.isVisible()) await skip.click();
  await expect(page.getByRole("button", { name: "Edit this page" })).toBeVisible({ timeout: 30_000 });
  await expect(page.locator("[data-wait]")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/building/);
});

test("an edit changes only this visitor's page and can be undone", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("button", { name: "Edit this page" }).click();
  const code = page.getByRole("textbox", { name: "The code of this page" });
  await expect(code).toBeFocused();
  await code.fill((await code.inputValue()).replace(">Thraize<", ">Visitor<").replace('"Hoot"', '"Snapshot"'));
  await expect(page.getByRole("heading", { level: 1, name: "Visitor" })).toBeVisible();
  await expect(windowOf(page, "snapshot")).toBeAttached();
  await expect(windowOf(page, "hoot")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo my changes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Thraize" })).toBeVisible();
  await expect(windowOf(page, "hoot")).toBeAttached();
});

test("arrow keys turn the room a window at a time", async ({ page }) => {
  await visit(page);
  await page.locator("#main-content").focus();
  const before = await peek(page, (stage) => stage.aim.x);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => peek(page, (stage) => stage.aim.x)).toBeGreaterThan(before + 100);
});

test("the sun sets the time of day from the keyboard", async ({ page }) => {
  await visit(page);
  await page.getByRole("navigation").locator("[data-sun]").click();
  const sun = page.locator(".sun").getByRole("slider", { name: "Time of day" });
  await expect(sun).toBeFocused();
  const before = Number(await sun.getAttribute("aria-valuenow"));
  await sun.press("PageUp");
  await expect.poll(async () => Number(await sun.getAttribute("aria-valuenow"))).toBeCloseTo((before + 3) % 24, 0);
  await page.getByRole("button", { name: /^Back to the time in Nigeria/ }).last().click();
  await expect.poll(async () => Number(await sun.getAttribute("aria-valuenow")), { timeout: 15_000 }).toBeCloseTo(before, 0);
});

test("Edgepad's sliders run the sun and the crew", async ({ page }) => {
  await visit(page);
  await go(page, "edgepad");
  const [sun, crew] = [windowOf(page, "edgepad").getByRole("slider").first(), windowOf(page, "edgepad").getByRole("slider").nth(1)];
  const hour = await peek(page, (stage) => stage.now);
  await sun.focus();
  for (let index = 0; index < 4; index += 1) await sun.press("ArrowUp");
  await expect.poll(() => peek(page, (stage) => stage.now)).not.toBeCloseTo(hour, 1);
  await crew.focus();
  await crew.press("Home");
  await expect(crew).toHaveAttribute("aria-valuenow", "0");
});

test("Cashflow takes a new payment and lets it go", async ({ page }) => {
  await visit(page);
  await go(page, "cashflow");
  const app = windowOf(page, "cashflow");
  const rows = app.getByRole("button", { name: /^Remove/ });
  await expect(rows).toHaveCount(3);
  await app.getByRole("button", { name: "Add a payment" }).click();
  for (const key of ["5", "0", "0"]) await app.getByRole("button", { name: key, exact: true }).click();
  await app.getByRole("button", { name: "Save" }).click();
  await expect(rows).toHaveCount(4);
  await app.getByRole("button", { name: "Start over" }).click();
  await expect(rows).toHaveCount(3);
});

test("a hand of Whot can be played against the crew", async ({ page }) => {
  await visit(page);
  await go(page, "whot-arena");
  const app = windowOf(page, "whot-arena");
  const hand = app.locator(".whot__mine button");
  const before = await hand.count();
  const fits = app.locator(".whot__mine button:not([disabled])").first();
  if (await fits.count()) { await fits.click({ position: { x: 8, y: 20 } }); await expect.poll(() => hand.count()).not.toBe(before); }
  else { await app.getByRole("button", { name: /^Pick from the market/ }).click(); await expect.poll(() => hand.count()).toBeGreaterThan(before); }
});

test("one of the crew can be driven from the keyboard", async ({ page }) => {
  await visit(page);
  await page.getByRole("navigation").getByRole("button", { name: /drive/i }).click();
  await expect(page.getByRole("group", { name: /^You are driving/ })).toBeVisible();
  const before = await peek(page, (stage) => stage.me!.x);
  await page.keyboard.down("ArrowRight");
  await expect.poll(() => peek(page, (stage) => stage.me!.x), { timeout: 15_000 }).toBeGreaterThan(before + 60);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.press("Escape");
  await expect.poll(() => peek(page, (stage) => stage.me === null)).toBe(true);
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

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("the name, the work and the address are still there", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: "Thraize" })).toBeVisible();
    await expect(page.locator("a[href^='mailto:']").first()).toBeAttached();
    await page.goto("/work");
    await expect(page.getByRole("link", { name: /MACLand/ })).toBeVisible();
  });
});

test("every project opens from the work page", async ({ page }) => {
  await visit(page, "/work");
  await expect(page.locator(".launcher a")).toHaveCount(42);
  await page.locator(".launcher").getByRole("link", { name: /VRMac/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "VRMac" })).toBeVisible();
  for (const name of ["Facts", "How it was made"]) await expect(page.getByRole("region", { name })).toBeAttached();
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
  await page.addInitScript(() => sessionStorage.setItem("thraize-built", "1"));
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
