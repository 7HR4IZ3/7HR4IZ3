import { expect, test, type Page } from "@playwright/test";

type One = { here: boolean; rope: unknown; x: number; y: number; puppet: { el: HTMLElement } };
type Peek = { now: number; agents: One[]; words: { x: number; y: number; w: number; h: number }[]; me: { x: number } | null };
const peek = <T,>(page: Page, read: (stage: Peek) => T) => page.evaluate(`(${read.toString()})(window.stage)`) as Promise<T>;
/** The finished page, with the crew running. */
const visit = async (page: Page, path = "/") => {
  await page.addInitScript(() => sessionStorage.setItem("thraize-built", "1"));
  await page.goto(`${path}?stage`);
  await expect(page.locator("html")).toHaveAttribute("data-scene", "on", { timeout: 45_000 });
};
const chapter = async (page: Page, at: number) => {
  await page.evaluate((to) => { const box = document.querySelector(`[data-chapter="${to}"]`)!.getBoundingClientRect(); window.scrollTo({ top: window.scrollY + box.top + box.height / 2 - window.innerHeight * 0.48, behavior: "instant" }); }, at);
};
const live = (page: Page) => page.locator(".bcast__live");

test("home keeps its sections, in the order they have always had", async ({ page }) => {
  await visit(page);
  await expect(page.getByRole("heading", { level: 1, name: /software for ideas that do not fit a template/i })).toBeVisible();
  await expect(page.getByRole("link", { name: "See what I build" })).toBeVisible();
  const order = await page.locator("main > section").evaluateAll((sections) => sections.map((section) => section.id || section.getAttribute("data-block")));
  expect(order).toEqual(["home", "record", "project-kaizen-code", "project-snapshot", "project-vrmac", "project-motion-cues", "project-opencode-annotate", "project-acode-beyond-android", "experience", "lab", "about", "contact"]);
  await expect(page.locator("a[href^='mailto:']").first()).toBeAttached();
});

test("the television changes channel with the page, and each channel works", async ({ page }) => {
  await visit(page);
  const channel = page.locator(".bcast__channel");
  for (const [at, name] of [[2, "KAIZEN CODE"], [3, "SNAPSHOT"], [4, "VRMAC"], [5, "MOTION CUES"], [6, "ANNOTATE"], [7, "ACODE"]] as const) {
    await chapter(page, at);
    await expect(channel).toContainText(`CH 0${at}`);
    await expect(channel).toContainText(name);
    await expect(live(page)).toHaveAttribute("aria-label", /^A small working model of/, { timeout: 10_000 });
  }
});

test("Kaizen Code changes the page only after a yes", async ({ page }) => {
  await visit(page);
  await chapter(page, 2);
  const orange = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--orange").trim());
  const before = await orange();
  await live(page).getByRole("button", { name: "Refuse" }).click();
  await expect(live(page)).toContainText('ink = "green"');
  expect(await orange()).toBe(before);
  await live(page).getByRole("button", { name: "Allow" }).click();
  await expect.poll(orange).not.toBe(before);
  await live(page).getByRole("button", { name: "Refuse" }).click();
  await live(page).getByRole("button", { name: "Refuse" }).click();
  await live(page).getByRole("button", { name: "Put the page back" }).click();
  await expect.poll(orange).toBe(before);
});

test("Snapshot copies a workspace and merges one back", async ({ page }) => {
  await visit(page);
  await chapter(page, 3);
  const copy = live(page).getByRole("button", { name: "Copy the workspace for another agent" });
  await copy.click(); await copy.click();
  await expect(live(page).getByRole("button", { name: /^Merge copy/ })).toHaveCount(2);
  await live(page).getByRole("button", { name: "Merge copy 1" }).click();
  await expect(live(page).getByRole("button", { name: /^Merge copy/ })).toHaveCount(1);
});

test("OpenCode Annotate picks a real piece of the page", async ({ page }) => {
  await visit(page);
  await chapter(page, 6);
  await live(page).getByRole("button", { name: "Point at something on the page" }).click();
  await page.getByRole("heading", { name: "OpenCode Annotate" }).click();
  await expect(live(page).getByRole("button", { name: /Send someone to OpenCode Annotate/ })).toBeVisible();
  await expect(page).toHaveURL(/\/\?stage$/);
});

test("Acode runs one command on both phones", async ({ page }) => {
  await visit(page);
  await chapter(page, 7);
  await live(page).getByRole("textbox").fill("echo hello");
  await live(page).getByRole("button", { name: "Run it on both phones" }).click();
  await expect(live(page).locator("pre")).toHaveText([/hello/, /hello/]);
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
  await code.fill((await code.inputValue()).replace(/>I build[^<]*</, ">Visitor<").replace('"VRMac"', '"Hoot"'));
  await expect(page.getByRole("heading", { level: 1, name: "Visitor" })).toBeVisible();
  await expect(page.locator("#project-hoot")).toBeAttached();
  await expect(page.locator("#project-vrmac")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo my changes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /software for ideas/ })).toBeVisible();
  await expect(page.locator("#project-vrmac")).toBeAttached();
});

test("the sun sets the time of day from the keyboard", async ({ page }) => {
  await visit(page);
  await page.getByRole("button", { name: /^Time of day/ }).click();
  const sun = page.getByRole("slider", { name: "Time of day" });
  await expect(sun).toBeFocused();
  const before = Number(await sun.getAttribute("aria-valuenow"));
  await sun.press("PageUp");
  await expect.poll(async () => Number(await sun.getAttribute("aria-valuenow"))).toBeCloseTo((before + 3) % 24, 0);
  await page.getByRole("button", { name: /^Back to the time in Nigeria/ }).click();
  await expect.poll(async () => Number(await sun.getAttribute("aria-valuenow")), { timeout: 15_000 }).toBeCloseTo(before, 0);
});

test("one of the crew can be driven from the keyboard", async ({ page }) => {
  await visit(page);
  await page.getByRole("button", { name: "Drive the crew" }).click();
  await expect(page.getByRole("group", { name: /^You are driving/ })).toBeVisible();
  const before = await peek(page, (stage) => stage.me!.x);
  await page.keyboard.down("ArrowLeft");
  await expect.poll(() => peek(page, (stage) => stage.me!.x), { timeout: 15_000 }).not.toBeCloseTo(before, -1);
  await page.keyboard.up("ArrowLeft");
  await page.keyboard.press("Escape");
  await expect.poll(() => peek(page, (stage) => stage.me === null)).toBe(true);
});

test("the crew is five, whatever the hour and the pace, and stays out of the words", async ({ page }) => {
  await visit(page);
  await page.evaluate("window.stage.setPace('busy')");
  let hidden = 0;
  for (const hour of [3, 9, 15, 21]) {
    await page.evaluate(`window.stage.setHour(${hour})`);
    for (let index = 0; index < 8; index += 1) {
      await page.waitForTimeout(250);
      const seen = await peek(page, (stage) => {
        const standing = stage.agents.filter((one) => one.here && !one.rope && !one.puppet.el.hidden && one.puppet.el.dataset.away === undefined);
        return { all: document.querySelectorAll(".puppet").length, over: standing.filter((one) => stage.words.some((word) => word.x < one.x + 12 && word.x + word.w > one.x - 12 && word.y < one.y - 6 && word.y + word.h > one.y - 50)).length };
      });
      expect(seen.all).toBeLessThanOrEqual(5);
      hidden += seen.over;
    }
  }
  await expect(page.locator(".puppet")).toHaveCount(5);
  expect(hidden).toBeLessThanOrEqual(1);
});

test("the page is whole without the crew", async ({ page }) => {
  await page.route("**/crew/*.webp", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-scene", "off");
  await expect(page.locator("html")).not.toHaveClass(/building/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("the page needs no 3D graphics", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith("webgl") ? null : (original as (...args: unknown[]) => unknown).call(this, kind, ...rest); } as typeof original;
  });
  await visit(page);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator(".puppet:visible").first()).toBeVisible();
  await chapter(page, 3);
  await expect(live(page).getByRole("button", { name: /Copy the workspace/ })).toBeVisible();
});

test.describe("without scripts", () => {
  test.use({ javaScriptEnabled: false });
  test("the headline, the work and the address are still there", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Kaizen Code" })).toBeVisible();
    await expect(page.locator("a[href^='mailto:']").first()).toBeAttached();
    await page.goto("/work");
    await expect(page.getByRole("link", { name: /VRMac/ })).toBeVisible();
  });
});

test("mobile navigation opens with keyboard focus", async ({ page }, testInfo) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary navigation" });
  if (testInfo.project.name !== "mobile") { await expect(navigation).toBeVisible(); return; }
  const menu = page.getByRole("button", { name: "Menu" });
  await menu.click();
  await expect(navigation).toBeVisible();
  await expect(menu).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(navigation).toBeHidden();
});

test("a project page keeps its whole story", async ({ page }) => {
  await visit(page, "/work");
  await expect(page.locator(".project-row")).toHaveCount(42);
  await page.getByRole("link", { name: /VRMac/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "VRMac" })).toBeVisible();
  await expect(page.locator(".case-gallery__item")).toHaveCount(5);
  await expect(page.getByText(/SPATIAL ↔ NATIVE ↔ MOBILE/)).toBeVisible();
  for (const name of ["What exists.", "Where it resisted.", "What I changed.", "The hard decision.", "Current proof", "What it changed.", "Built with."]) await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Next/ })).toBeVisible();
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
  for (const path of ["/", "/work", "/about", "/lab", "/work/kaizen-code", "/work/hoot"]) {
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
  await expect(page.getByRole("heading", { level: 1, name: /Turn the work into a field/i })).toBeVisible();
  await expect(page.locator(".blueprint-field")).toBeVisible();
  await expect(page.locator(".blueprint-plate")).toHaveCount(6);
  await expect(page.locator(".blueprint-showcase__register li")).toHaveCount(6);
});
