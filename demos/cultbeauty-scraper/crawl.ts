/** Scrapy's part: fetch a page, run the callback, queue what it follows, skip what it has seen, and carry on when a callback fails. */
import { PyError, type Dict } from "./py";
import { Picked } from "./select";
import { ShopSpider, START_URL, type Follow, type Response } from "./spider";
export type Made = { item: Dict; page: string };
export type Line = { kind: "debug" | "info" | "error" | "warn"; text: string };
export type Step = { url: string; items: Made[]; lines: Line[]; failed?: PyError };
export type Site = Map<string, Document>;
const source: Record<number, string> = { 28: "if item in category_name:", 36: "key = sub_category.attrib['data-facet-key'].strip()", 37: "value = sub_category.attrib['data-facet-value'].strip()", 56: "settings.SHOP_URL + product_link,", 84: "schema = json.loads(schema)", 88: "identifier = schema.get('@id')", 95: "item for item in schema.get('offers', [])", 96: "if item.get('priceCurrency') == \"GBP\"", 103: "brand_name = schema.get('brand', {}).get('name')", 104: "price = float(offer.get('price', 0))", 106: "if \"InStock\" in offer.get('availability'):", 117: "'identifier': int(identifier),", 178: "'identifier': int(option_id),", 179: "'price': float(response.css(" };
export const plain = (url: string) => decodeURI(url);

export function crawl(site: Site, seen: (page: string, element: Element, selector: string) => void): Step[] {
  const spider = new ShopSpider(); const steps: Step[] = []; const asked = new Set([START_URL]);
  const queue: (Follow & { from: string })[] = [{ follow: START_URL, name: "parse", callback: (response) => spider.parse(response), from: "None" }];
  let quiet = false;
  while (queue.length) {
    const { follow: url, callback, name, from } = queue.shift()!;
    const page = site.get(plain(url)); const step: Step = { url: plain(url), items: [], lines: [] }; steps.push(step);
    if (!page) { step.lines.push({ kind: "debug", text: `[scrapy.core.engine] DEBUG: Crawled (404) <GET ${url}> (referer: ${from})` }, { kind: "info", text: `[scrapy.spidermiddlewares.httperror] INFO: Ignoring response <404 ${url}>: HTTP status code is not handled or not allowed` }); continue; }
    step.lines.push({ kind: "debug", text: `[scrapy.core.engine] DEBUG: Crawled (200) <GET ${url}> (referer: ${from})` });
    const response: Response = { url, css: (selector) => new Picked([page], (element, by) => seen(step.url, element, by)).css(selector) };
    const next: (Follow & { from: string })[] = [];
    try {
      for (const out of callback(response)) {
        if ("item" in out) { step.items.push({ item: out.item, page: step.url }); step.lines.push({ kind: "debug", text: `[scrapy.core.scraper] DEBUG: Scraped from <200 ${url}>` }); continue; }
        const follow = encodeURI(out.follow);
        if (asked.has(follow)) { if (!quiet) step.lines.push({ kind: "debug", text: `[scrapy.dupefilters] DEBUG: Filtered duplicate request: <GET ${follow}> - no more duplicates will be shown (see DUPEFILTER_DEBUG to show all duplicates)` }); quiet = true; continue; }
        asked.add(follow); next.push({ ...out, follow, from: url });
      }
    } catch (error) {
      if (!(error instanceof PyError)) throw error;
      step.failed = error;
      step.lines.push({ kind: "error", text: `[scrapy.core.scraper] ERROR: Spider error processing <GET ${url}> (referer: ${from})\nTraceback (most recent call last):\n  File "spiders/__init__.py", line ${error.line}, in ${name}\n    ${source[error.line] ?? ""}\n${error.kind}: ${error.message}` });
    }
    queue.unshift(...next);
  }
  return steps;
}
