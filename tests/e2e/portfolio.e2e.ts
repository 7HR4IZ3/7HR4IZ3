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
/** The channels with a demo. The others keep their picture. */
const tried = { 3: "snapshot", 6: "opencode-annotate", 7: "acode-beyond-android" };
const live = (page: Page) => page.locator(".bcast__live");
/** Ask the television for the demo, and wait until it has drawn something. */
const use = async (page: Page) => {
  await page.getByRole("button", { name: /^Try / }).click();
  await expect(live(page)).toHaveAttribute("data-demo", "on", { timeout: 20_000 });
};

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
    await expect(page.locator(".bcast__preview i")).toHaveCSS("background-image", /previews/);
    if (at in tried) await use(page);
  }
});

/** The demo on the television, inside its locked frame. */
const demo = (page: Page) => live(page).frameLocator("iframe");

test("OpenCode Annotate sends a wish to the agent, and the page comes back changed", async ({ page }) => {
  await visit(page);
  await chapter(page, 6);
  await use(page);
  const inside = demo(page).frameLocator("iframe");
  await expect(inside.getByPlaceholder(/./).first().or(inside.getByRole("textbox").first()).first()).toBeVisible();
  await inside.getByRole("textbox").first().press("Enter");
  await expect(demo(page).getByText(/pink|edited|changed/i).first()).toBeVisible({ timeout: 20_000 });
});

test("a demo opens up, and Escape puts it away", async ({ page }) => {
  await visit(page);
  await chapter(page, 3);
  const open = page.getByRole("button", { name: "Open the Snapshot demo bigger" });
  await open.click();
  const dialog = page.getByRole("dialog", { name: "Snapshot, a working demo" });
  await expect(dialog.locator(".demo[data-ready]")).toBeVisible({ timeout: 20_000 });
  await expect(live(page)).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(open).toBeFocused();
});

test("a demo is locked away from the page, and one that fails leaves its picture", async ({ page }) => {
  await page.route("**/demos/snapshot/index.html*", (route) => route.fulfill({ contentType: "text/html", body: "<script>throw new Error('broken on purpose')</script>" }));
  await visit(page);
  await chapter(page, 6);
  await use(page);
  const frame = await live(page).locator("iframe").getAttribute("sandbox");
  expect(frame).not.toContain("allow-same-origin");
  await chapter(page, 3);
  await expect(page.locator(".bcast__channel")).toContainText("SNAPSHOT");
  await page.getByRole("button", { name: "Try Snapshot" }).click();
  await expect(page.getByRole("button", { name: "Try Snapshot" })).toHaveCount(0);
  await expect(live(page)).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator(".bcast__preview")).toBeVisible();
  await chapter(page, 7);
  await use(page);
});

test("a demo asks for nothing but its own page, so a sign-in in front of the site can't leave it blank", async ({ page }) => {
  const asked: string[] = [];
  page.on("request", (request) => { if (/\/demos\//.test(request.url())) asked.push(new URL(request.url()).pathname); });
  for (const slug of ["hoot", "whot-arena"]) {
    await page.goto(`/work/${slug}`);
    await page.locator(".demo-stage").scrollIntoViewIfNeeded();
    await expect(page.locator(".demo-stage .demo[data-ready]")).toBeVisible({ timeout: 20_000 });
    await page.waitForTimeout(1000);
  }
  expect([...new Set(asked)]).toEqual(["/demos/hoot/index.html", "/demos/whot-arena/index.html"]);
});

test("a project's page runs its demo and says what is real in it", async ({ page }) => {
  await page.goto("/work/satchel");
  await page.locator(".demo-stage").scrollIntoViewIfNeeded();
  await expect(page.locator(".demo-stage .demo[data-ready]")).toBeVisible({ timeout: 20_000 });
  await page.locator(".demo-notes summary").click();
  await expect(page.locator(".demo-notes dl")).toContainText("Stand-in");
});

test("the page builds itself, and a visitor can finish it at once", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  const skip = page.getByRole("button", { name: "Finish the build now" });
  await skip.waitFor({ timeout: 45_000 });
  await skip.click();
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

/** Where someone is drawn, on the screen. */
const spot = (page: Page, who: string) => page.evaluate((name) => {
  const { stage } = window as unknown as { stage: { top: number; agents: { who: string; x: number; y: number; here: boolean; rope: unknown; busy: boolean; ledge: unknown; shy: number }[] } };
  const one = stage.agents.find((agent) => agent.who === name);
  return one && one.here && !one.rope && !one.busy && one.ledge && one.shy === 0 ? { x: one.x, y: one.y - stage.top - 22 } : null;
}, who);
const anim = (page: Page, who: string) => page.evaluate((name) => (window as unknown as { stage: { agents: { who: string; anim: string }[] } }).stage.agents.find((agent) => agent.who === name)?.anim, who);
const onEdge = async (page: Page, who: string) => { await expect.poll(async () => !!(await spot(page, who)), { timeout: 30_000 }).toBe(true); return (await spot(page, who))!; };

test("Thraize is always at his laptop, and minds being clicked more each time", async ({ page }) => {
  await visit(page);
  await expect.poll(() => anim(page, "thraize"), { timeout: 20_000 }).toBe("type");
  const seen = new Set<string>();
  for (let index = 0; index < 5; index += 1) {
    const at = await onEdge(page, "thraize");
    await page.mouse.move(at.x, at.y);
    await expect(page.locator("html")).toHaveAttribute("data-poke", "");
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(250);
    seen.add((await anim(page, "thraize"))!);
    await expect(page.locator(".emote[data-held]").first()).toBeVisible();
  }
  expect([...seen].some((one) => ["shoo", "shut", "duck", "spot"].includes(one))).toBe(true);
  // And then he gets back to work.
  await expect.poll(() => anim(page, "thraize"), { timeout: 30_000 }).toBe("type");
});

test("a crooked word is noticed, typed straight and put back", async ({ page }) => {
  await visit(page);
  await expect.poll(() => anim(page, "thraize"), { timeout: 20_000 }).toBe("type");
  await page.evaluate(() => { const made = window as unknown as { lines: (string | null)[]; stage: { mischief: { onFix: (line: string | null) => void } } }; made.lines = []; const tell = made.stage.mischief.onFix; made.stage.mischief.onFix = (line) => { made.lines.push(line); tell(line); }; });
  const word = page.locator("h1 .word").filter({ hasText: "template." });
  const before = (await word.boundingBox())!;
  // One of them may be passing in front, and then they get the click.
  await expect(async () => { await word.click(); await expect(word).toHaveAttribute("data-crooked", "", { timeout: 700 }); }).toPass({ timeout: 15_000 });
  await expect(page.locator(".pick")).toBeVisible({ timeout: 25_000 });
  await expect(word).not.toHaveAttribute("data-crooked", "", { timeout: 25_000 });
  await expect(page.locator(".pick")).toHaveCount(0);
  const after = (await word.boundingBox())!;
  expect(Math.abs(after.x - before.x) + Math.abs(after.y - before.y)).toBeLessThan(1);
  const lines = await page.evaluate(() => (window as unknown as { lines: (string | null)[] }).lines);
  expect(lines).toContain('<Word rotate="0.0">template.</Word>');
  await expect.poll(() => page.evaluate(() => (window as unknown as { lines: (string | null)[] }).lines.at(-1)), { timeout: 10_000 }).toBe(null);
});

test("words can still be selected, and links work with one of the crew in front", async ({ page, isMobile }) => {
  await visit(page);
  if (!isMobile) {
    const word = (await page.locator("h1 .word").first().boundingBox())!;
    const last = (await page.locator("h1 .word").nth(2).boundingBox())!;
    await page.mouse.move(word.x + 2, word.y + word.height / 2);
    await page.mouse.down();
    await page.mouse.move(last.x + last.width - 4, last.y + last.height / 2, { steps: 5 });
    await page.mouse.up();
    expect(await page.evaluate(() => String(getSelection()).length)).toBeGreaterThan(6);
    await expect(page.locator("[data-crooked]")).toHaveCount(0);
  }
  // Put someone right on top of a link, and press it.
  const link = page.getByRole("link", { name: "See what I build" });
  const box = (await link.boundingBox())!;
  await page.evaluate(({ x, y }) => { const { stage } = window as unknown as { stage: { top: number; agents: { x: number; y: number; here: boolean; steps: unknown[] }[] } }; Object.assign(stage.agents[0], { x, y: y + stage.top + 30, here: true }); }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page).toHaveURL(/#featured-work$/);
});

test("the crew can be poked from the keyboard", async ({ page }) => {
  await visit(page);
  await onEdge(page, "thraize");
  const key = page.locator(".poke-key");
  await key.focus();
  await expect(key).toHaveAccessibleName(/^Poke (Thraize|Kai|Hoot|Mac|Whot)$/);
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-said]")).toHaveText(/^(Thraize|Kai|Hoot|Mac|Whot) \w+/);
  const first = await key.getAttribute("aria-label");
  await expect.poll(async () => { await page.keyboard.press("ArrowRight"); return key.getAttribute("aria-label"); }, { timeout: 20_000 }).not.toBe(first);
  const ring = (await key.boundingBox())!;
  expect(ring.width).toBeGreaterThan(20);
});

test("with less motion the crew are still pictures and nothing goes crooked", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page);
  await expect(page.locator(".puppet:visible").first()).toBeVisible();
  // Someone may still be finding a place, but nobody who has one moves.
  const places = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll<HTMLElement>(".puppet")].filter((one) => !one.hidden).map((one) => [one.dataset.who!, one.style.transform])));
  await page.waitForTimeout(2000);
  const before = await places();
  await page.locator("h1 .word").first().click();
  await page.waitForTimeout(2500);
  expect(await places()).toMatchObject(before);
  await expect(page.locator("[data-crooked]")).toHaveCount(0);
  await expect(page.locator(".rope")).toHaveCount(0);
  const at = await onEdge(page, "thraize");
  await page.mouse.click(at.x, at.y);
  await expect(page.locator(".emote")).toBeVisible();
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
  await use(page);
  await expect(demo(page).getByRole("button").first()).toBeVisible();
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
