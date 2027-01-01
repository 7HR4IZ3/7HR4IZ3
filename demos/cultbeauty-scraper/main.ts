import { Demo } from "./demo";
import { crawl, type Line, type Made, type Site, type Step } from "./crawl";
import { dumps, Float, type Dict } from "./py";
import { art, pages, type Page } from "./shop";
import { SHOP_URL, START_URL } from "./spider";

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const make = (tag: string, kind = "", text = "") => { const el = document.createElement(tag); if (kind) el.className = kind; if (text) el.textContent = text; return el; };
const address = $<HTMLElement>("address"); const view = $("view"); const code = $("code"); const edits = $("edits"); const json = $("json"); const log = $("log"); const count = $("count"); const again = $<HTMLButtonElement>("again");
const text = $<HTMLTextAreaElement>("text"); const paint = $("paint");
const shop = view.attachShadow({ mode: "open" });

let all: Page[] = pages();
let site: Site = new Map(); let steps: Step[] = [];
let seen = new Map<Element, Set<string>>();
let first: Map<string, Dict> | null = null;
let here = all.find((one) => one.key === "tint")!;
let inSource = false;
let picked: { page: string; id: string; key: string } | null = null;
const original = pages();

/* ---------- run the spider over the pages as they are now ---------- */
function work() {
  seen = new Map();
  site = new Map(all.map((page) => [page.url, new DOMParser().parseFromString(page.html, "text/html")]));
  steps = crawl(site, (_page, element, selector) => { const set = seen.get(element) ?? new Set(); set.add(selector); seen.set(element, set); });
  const made = steps.flatMap((step) => step.items);
  first ??= new Map(made.map((one) => [idOf(one), one.item]));
  return made;
}
const idOf = (one: Made) => `${one.page}|${one.item.identifier}`;

/* ---------- the page, with what the spider reads outlined ---------- */
const css = `
:host { display: block; height: 100%; overflow: auto; scrollbar-width: thin; scrollbar-color: #cdbfa8 transparent; background: #fbf6ee; color: #2c2722; font: 400 14px/1.45 Georgia, "Times New Roman", serif; }
* { box-sizing: border-box; margin: 0; } a { color: inherit; text-decoration: none; } ul { list-style: none; padding: 0; } button, select { font: inherit; color: inherit; }
header { display: flex; justify-content: center; padding: 13px 18px; border-bottom: 1px solid #e6dac6; } .mark { font-size: 19px; letter-spacing: .01em; }
main { padding: 20px 22px; } svg { display: block; width: 100%; }
main:has(figure) { display: grid; grid-template-columns: minmax(110px, 36%) 1fr; gap: 0 22px; } figure { border-radius: 4px; overflow: hidden; } section { grid-column: 1 / -1; margin-top: 16px; }
.maker { color: #80725f; } h1 { font-weight: 400; font-size: 23px; line-height: 1.2; margin: 1px 0 9px; } main > h1 { font-size: 24px; margin-bottom: 14px; }
.athenaProductPage_productPrice, .price { font-size: 19px; } .productPrice_rrp, .was { color: #80725f; font-size: 13px; } 
[aria-label] { display: flex; gap: 7px; } .athenaProductPage_productVariations { margin: 12px 0 0; width: fit-content; }
.athenaProductVariations_box { padding: 6px 12px; border: 1px solid #cdbfa8; border-radius: 3px; background: none; } .athenaProductVariations_box[data-selected] { border-color: #2c2722; }
select { height: 34px; padding: 0 8px; border: 1px solid #cdbfa8; border-radius: 3px; background: #fff; min-width: 170px; }
.buy { display: block; margin-top: 12px; padding: 9px 18px; border: 0; border-radius: 3px; background: #3c5a4c; color: #fff; }
blockquote, .athenaProductReviews_topReviewSingle { padding: 3px 0 3px 12px; border-left: 2px solid #e6dac6; font-style: italic; margin-bottom: 6px; width: fit-content; max-width: 100%; }
.browse { display: grid; grid-template-columns: 170px 1fr; } .browse main { padding-left: 8px; } aside { padding: 20px 0 20px 22px; } h3 { font-weight: 400; font-size: 16px; width: fit-content; } .responsiveFacets_sectionContainer { padding: 6px 8px 8px; margin-bottom: 8px; } .responsiveFacets_sectionContentWrapper { display: grid; justify-items: start; margin-top: 4px; font-size: 13px; } .responsiveFacets_sectionItem { padding: 4px 8px; margin-left: -4px; cursor: pointer; }
main ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 14px; } li { padding: 5px; } li a { display: block; font-size: 13px; line-height: 1.3; } li i { display: block; border-radius: 4px; overflow: hidden; margin-bottom: 7px; } li b { font-weight: 400; display: block; } li span { color: #80725f; }
.schema { margin: 2px 22px 20px; padding: 10px 12px; border-radius: 4px; background: #20262b; color: #b9c6cf; font: 11.5px/1.55 ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace; overflow: hidden; } .schema div { white-space: pre-wrap; overflow-wrap: anywhere; padding-left: 2ch; text-indent: -2ch; border-radius: 2px; }
[data-seen] { outline: 1.5px dashed #0a8f7f; outline-offset: 2px; border-radius: 2px; }
a[data-seen] { outline-color: #0a8f7f88; outline-offset: 0; }
.athenaProductReviews_topReviewSingle[data-seen]:has([data-seen]) { outline: 0; }
.schema[data-seen] { outline-offset: 3px; }
.hit { outline: 2.5px solid #e2562b !important; outline-offset: 2px; } .schema .hit { outline: 0 !important; background: #e2562b; color: #fff; }
a:focus-visible, button:focus-visible, select:focus-visible, .responsiveFacets_sectionItem:focus-visible { outline: 3px solid #1f6feb; outline-offset: 2px; }
@container (max-width: 420px) { .browse { grid-template-columns: 126px 1fr; } aside { padding-left: 12px; } main { padding: 14px; } .schema { margin: 2px 14px 16px; } h1 { font-size: 18px; } main ul { grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); } main:has(figure) { gap: 0 14px; } }
:host([data-tv]) { font-size: 12.5px; } :host([data-tv]) header { display: none; } :host([data-tv]) main { padding: 10px; } :host([data-tv]) main:has(figure) { grid-template-columns: 62px 1fr; gap: 0 11px; } :host([data-tv]) h1 { font-size: 15.5px; margin-bottom: 4px; } :host([data-tv]) .athenaProductPage_productPrice, :host([data-tv]) .price { font-size: 15px; } :host([data-tv]) .buy { display: none; } :host([data-tv]) .athenaProductPage_productVariations { margin-top: 8px; } :host([data-tv]) select { min-width: 0; width: 100%; max-width: 150px; height: 30px; } :host([data-tv]) section { margin-top: 9px; } :host([data-tv]) .schema { margin: 0 10px 10px; padding: 7px 9px; font-size: 11px; } :host([data-tv]) .browse { grid-template-columns: 112px 1fr; } :host([data-tv]) aside { padding: 8px 0 8px 8px; } :host([data-tv]) main ul { grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; }
`;
if (Demo.place === "tv") view.dataset.tv = "";
function drawPage() {
  const doc = site.get(here.url)!; const body = document.importNode(doc.body, true);
  const from = doc.body.querySelectorAll("*"); const to = body.querySelectorAll<HTMLElement>("*");
  from.forEach((element, at) => {
    const mine = to[at]; for (const { name } of [...mine.attributes]) if (name.startsWith("on")) mine.removeAttribute(name);
    const by = seen.get(element); if (by) { mine.dataset.seen = [...by].at(-1)!; mine.title = [...by].at(-1)!; }
    if (mine.dataset.art) mine.innerHTML = art[mine.dataset.art] ?? "";
    if (mine.classList.contains("responsiveFacets_sectionItem")) { mine.tabIndex = 0; mine.setAttribute("role", "link"); }
  });
  for (const script of body.querySelectorAll<HTMLElement>("script")) {
    if (!script.dataset.seen) { script.remove(); continue; }
    const pre = make("div", "schema"); pre.dataset.seen = script.dataset.seen; pre.title = script.title;
    for (const line of (script.textContent ?? "").replace(/^\n|\n\s*$/g, "").split("\n")) { const row = make("div", "", line); const key = /^( *)"([^"]+)":/.exec(line); if (key) row.dataset.key = `${key[1].length / 2}${key[2]}`; pre.append(row); }
    script.replaceWith(pre);
  }
  const style = document.createElement("style"); style.textContent = css;
  const top = view.scrollTop; shop.replaceChildren(style, ...body.childNodes); view.scrollTop = top;
  address.textContent = here.url.replace("https://", ""); address.title = here.url;
}
shop.addEventListener("click", (event) => {
  const target = event.target as HTMLElement;
  const link = target.closest("a"); const facet = target.closest<HTMLElement>(".responsiveFacets_sectionItem");
  if (link) { event.preventDefault(); const href = link.getAttribute("href") ?? ""; go(href === "/" ? START_URL : SHOP_URL + href); } else if (facet) go(`${SHOP_URL}/elysium.search?facetFilters=${facet.dataset.facetKey}:${facet.dataset.facetValue}`);
});
shop.addEventListener("keydown", (event) => { if ((event as KeyboardEvent).key === "Enter" && (event.target as HTMLElement).classList.contains("responsiveFacets_sectionItem")) (event.target as HTMLElement).click(); });
function go(url: string, keep = false) { const page = all.find((one) => one.url === url); if (!page || page === here) return; here = page; if (!keep) { picked = null; mark(); } view.scrollTop = 0; code.scrollTop = 0; show(); if (!keep) Demo.after(0, () => toItem(here.url)); }

/* ---------- its source ---------- */
const escape = (line: string) => line.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const colour = (line: string) => escape(line)
  .replace(/(&lt;\/?)([\w!-]+)/g, '$1<b>$2</b>')
  .replace(/([\w-]+)=("[^"]*")/g, '<i>$1</i>=<u>$2</u>')
  .replace(/^(\s*)("[^"]+")(:)/, "$1<i>$2</i>$3");
function drawSource() {
  if (text.value !== here.html) text.value = here.html;
  paint.innerHTML = here.html.split("\n").map((line) => `<div>${colour(line) || " "}</div>`).join("");
  text.style.height = `${paint.offsetHeight}px`; text.style.width = `${Math.max(paint.scrollWidth, code.clientWidth)}px`;
}
let later = () => {};
text.addEventListener("input", () => { here.html = text.value; drawSource(); later(); later = Demo.after(350, () => changed()); });
text.addEventListener("keydown", (event) => { if (event.key === "Escape") { event.preventDefault(); text.blur(); } });

/* ---------- small changes to try ---------- */
const tidy = (one: string) => one.replace(/^ ?class=|^>|<$/g, "").replaceAll('"', "").replace("schema.org/", "").replace(/^athenaProductPage_|^athenaProductReviews_|^productListProducts_/, "").trim();
function drawEdits() {
  edits.replaceChildren(...here.edits.map((edit) => {
    const on = !here.html.includes(edit.from) && (edit.to === "" || here.html.includes(edit.to));
    const button = make("button") as HTMLButtonElement; button.type = "button"; button.setAttribute("aria-pressed", String(on)); button.setAttribute("aria-label", `Change ${edit.from} to ${edit.to || "nothing"}`);
    button.append(make("s", "", tidy(edit.from))); if (edit.to) button.append(make("em", "", tidy(edit.to)));
    button.onclick = () => {
      const base = original.find((one) => one.key === here.key)!.html;
      if (on) { if (edit.to) here.html = here.html.replaceAll(edit.to, edit.from); else here.html = base; } else here.html = here.html.replaceAll(edit.from, edit.to);
      changed(true);
    };
    return button;
  }));
  again.disabled = all.every((page, at) => page.html === original[at].html);
}

/* ---------- products.json ---------- */
const value = (one: unknown, pad = "") => {
  const box = document.createDocumentFragment(); const kind = one === null || one === undefined ? "null" : typeof one === "number" || one instanceof Float ? "number" : typeof one === "string" ? "string" : "";
  if (kind) box.append(make("span", kind, dumps(one)));
  else dumps(one, pad).split("\n").forEach((line, at, lines) => {
    const words = line.trim(); const into = at === 0 ? box : box.appendChild(make("div", at === lines.length - 1 ? "end" : "sub"));
    for (const part of words.split(/("(?:[^"\\]|\\.)*")/)) if (part) into.append(part.startsWith('"') ? make("span", "string", part) : part);
  });
  return box;
};
function drawJson(made: Made[]) {
  const top = json.scrollTop; const was = count.textContent;
  json.replaceChildren(...made.map((one, at) => {
    const id = idOf(one); const old = first!.get(id); const box = make("div", `item${old ? "" : " new"}`); box.dataset.page = one.page; box.dataset.id = id;
    const keys = Object.keys(one.item);
    box.append(make("div", "brace", at ? "{" : "[{"));
    keys.forEach((key, n) => {
      const row = make("div", "row"); row.dataset.key = key; row.setAttribute("role", "option"); row.id = `r${at}-${n}`;
      row.append(make("span", "key", JSON.stringify(key)), ": ", value(one.item[key], "    ")); (row.querySelector(".end") ?? row).append(n < keys.length - 1 ? "," : "");
      if (old && dumps(old[key]) !== dumps(one.item[key])) { row.classList.add("changed"); row.title = dumps(old[key]); }
      box.append(row);
    });
    box.append(make("div", "brace", at < made.length - 1 ? "}," : "}]"));
    return box;
  }));
  if (!made.length) json.append(make("div", "brace", "[]"));
  const failed = steps.find((step) => step.failed && step.url === here.url) ?? steps.find((step) => step.failed);
  $("wrong").textContent = failed ? `${failed.failed!.kind.split(".").pop()}: ${failed.failed!.message}` : ""; $("wrong").hidden = !failed;
  count.textContent = String(made.length); count.className = made.length < first!.size ? "less" : ""; if (was !== count.textContent) count.dataset.was = was ?? "";
  json.scrollTop = top; mark();
}
const toItem = (page: string, change = false) => {
  const box = [...json.querySelectorAll<HTMLElement>(".item")].find((one) => one.dataset.page === page && (!change || one.querySelector(".changed"))) ?? [...json.querySelectorAll<HTMLElement>(".item")].find((one) => one.dataset.page === page);
  if (!box) return;
  const row = change ? box.querySelector<HTMLElement>(".changed") : null; const at = row ?? box;
  const room = at.offsetTop - (row ? json.clientHeight * 0.4 : 6);
  if (Demo.still) json.scrollTop = room; else json.scrollTo({ top: room, behavior: "smooth" });
};

/* ---------- a line of the file, and where it came from ---------- */
const inSchema: Record<string, string> = { name: "1name", price: "3price", stock: "3availability", brand: "2name", shipping_cost: "3price", identifier: "1@id", sku: "1sku", image_url: "1image", description: "1description", mpn: "1mpn" };
function origin(root: ParentNode, item: Dict, key: string): Element[] {
  const find = (selector: string) => [...root.querySelectorAll(selector)];
  const option = find(`option[value="${item.identifier}"]`)[0] as HTMLOptionElement | undefined;
  if (option && ["name", "identifier", "colour"].includes(key)) { const select = option.parentElement as HTMLSelectElement; select.value = option.value; return [select]; }
  if (option && key === "price") return find("[data-seen*='data-product-price']");
  if (key === "product_size" && item.product_size) return find("button[data-selected]");
  if (key === "rrp" && item.rrp) return find("[data-seen*='productPrice_rrp']");
  if (key === "reviews") return find(".athenaProductReviews_topReviewsExcerpt[data-seen]");
  return inSchema[key] ? find(`.schema [data-key="${inSchema[key]}"]`) : [];
}
function mark(scroll = false) {
  json.querySelector(".picked")?.classList.remove("picked"); shop.querySelectorAll(".hit").forEach((one) => one.classList.remove("hit")); paint.querySelector(".hit")?.classList.remove("hit"); address.classList.remove("hit"); json.removeAttribute("aria-activedescendant");
  if (!picked) return;
  const box = [...json.querySelectorAll<HTMLElement>(".item")].find((one) => one.dataset.id === picked!.id); const row = box?.querySelector<HTMLElement>(`[data-key="${picked.key}"]`);
  if (!row) return;
  row.classList.add("picked"); json.setAttribute("aria-activedescendant", row.id);
  const item = steps.flatMap((step) => step.items).find((one) => idOf(one) === picked!.id)!.item;
  if (picked.key === "page_url") address.classList.add("hit");
  const hits = origin(shop, item, picked.key); hits.forEach((one) => one.classList.add("hit"));
  if (scroll && hits[0]) hits[0].scrollIntoView({ block: "center", behavior: Demo.still ? "auto" : "smooth" });
  const needle: Record<string, string> = { product_size: "data-selected>", rrp: "productPrice_rrp", reviews: "topReviewsExcerpt", name: '"name":', price: '"price":', stock: '"availability":', shipping_cost: '"price":', identifier: '"@id":', sku: '"sku":', image_url: '"image":', description: '"description":', mpn: '"mpn":' };
  const option = item.colour && here.html.includes(`value="${item.identifier}"`);
  const want = option && ["name", "identifier", "colour"].includes(picked.key) ? `value="${item.identifier}"` : option && picked.key === "price" ? 'data-product-price="price"' : needle[picked.key];
  const lines = here.html.split("\n"); const at = picked.key === "brand" ? lines.findIndex((line) => line.includes('"brand":')) + 2 : want ? lines.findIndex((line) => line.includes(want)) : -1;
  if (at > 0) { const line = paint.children[at] as HTMLElement; line?.classList.add("hit"); if (scroll && inSource && line) code.scrollTop = line.offsetTop - code.clientHeight * 0.4; }
}
function pick(row: HTMLElement) {
  const box = row.closest<HTMLElement>(".item")!; picked = { page: box.dataset.page!, id: box.dataset.id!, key: row.dataset.key! };
  if (here.url !== picked.page) go(picked.page, true);
  mark(true); Demo.did("yes");
}
json.addEventListener("click", (event) => { const row = (event.target as HTMLElement).closest<HTMLElement>(".row"); if (row) pick(row); });
json.addEventListener("keydown", (event) => {
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  event.preventDefault(); const rows = [...json.querySelectorAll<HTMLElement>(".row")]; if (!rows.length) return;
  const at = rows.findIndex((row) => row.classList.contains("picked")); const next = rows[Math.max(0, Math.min(rows.length - 1, at + (event.key === "ArrowDown" ? 1 : -1)))];
  pick(next); next.scrollIntoView({ block: "nearest" });
});

/* ---------- the terminal ---------- */
let round = 0;
const two = (n: number) => String(n).padStart(2, "0");
const stamp = () => { const now = new Date(); return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())} ${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())} `; };
function write(line: Line, time = true) { const row = make("div", line.kind); if (time) row.append(make("time", "", stamp())); row.append(line.text); log.append(row); while (log.childElementCount > 120) log.firstElementChild!.remove(); log.scrollTop = log.scrollHeight; }
function narrate(made: Made[], grow: boolean) {
  const mine = (round += 1); write({ kind: "info", text: "$ scrapy crawl shop -o products.json" }, false); log.lastElementChild!.className = "typed";
  const lines = steps.flatMap((step) => step.lines.map((line) => ({ line, step })));
  const errors = lines.filter((one) => one.line.kind === "error").length;
  const end: Line[] = [{ kind: "info", text: "[scrapy.core.engine] INFO: Closing spider (finished)" }, { kind: made.length ? "info" : "warn", text: `[scrapy.extensions.feedexport] INFO: Stored json feed (${made.length} items) in: products.json` }];
  let shown = 0; let at = 0;
  const next = () => {
    if (mine !== round) return;
    if (at < lines.length) {
      const { line } = lines[at]; write(line); at += 1;
      if (grow && line.text.includes("Scraped from")) { shown += 1; drawJson(made.slice(0, shown)); json.scrollTop = json.scrollHeight; }
      if (Demo.still) next(); else Demo.after(line.kind === "error" ? 160 : grow ? 75 : 34, next);
      return;
    }
    end.forEach((line) => write(line));
    // A failure stays in sight, not the lines after it.
    const wrong = errors ? [...log.querySelectorAll<HTMLElement>(".error")].at(-1) : null; if (wrong) log.scrollTop = wrong.offsetTop - log.offsetTop - 4;
    if (grow) { drawJson(made); toItem(here.url); Demo.ready(); }
    Demo.did(errors ? "no" : "yes");
  };
  next();
}

/* ---------- all together ---------- */
function show() { drawPage(); drawEdits(); if (inSource) drawSource(); mark(); }
function changed(jump = false) { const made = work(); show(); drawJson(made); narrate(made, false); if (jump || inSource) Demo.after(20, () => toItem(here.url, true)); }
function flip(source: boolean) { inSource = source; view.hidden = source; code.hidden = !source; $("asPage").setAttribute("aria-pressed", String(!source)); $("asSource").setAttribute("aria-pressed", String(source)); if (source) drawSource(); mark(true); }
$("asPage").onclick = () => flip(false); $("asSource").onclick = () => flip(true);
$("home").onclick = () => go(START_URL);
$("run").onclick = () => { log.replaceChildren(); changed(); };
again.onclick = () => { all = pages(); here = all.find((one) => one.key === here.key)!; picked = null; changed(); };
addEventListener("resize", () => { if (inSource) drawSource(); });

const made = work(); show(); narrate(made, true);
