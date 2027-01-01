/** The project's spider, moved from Python line by line. Only the shop's address is another. The numbers are the lines of the original, for its error messages. */
import { each, Float, float, get, int, loads, PyError, strip, within, type Dict } from "./py";
import type { Picked } from "./select";

export const SHOP_URL = "https://www.quietotter.example";
export const START_URL = `${SHOP_URL}/elysium.search?search=`;
const CATEGORY_SELECTOR = "aside.responsiveProductListPage_facets div.responsiveFacets_content div.responsiveFacets_sectionContainer";
const CATEGORY_NAME_SELECTOR = "div.responsiveFacets_sectionHeadWrapper h3.responsiveFacets_sectionTitle::text";
const SUBCATEGORY_SELECTOR = "div.responsiveFacets_sectionContentWrapper span.responsiveFacets_sectionItem";
// As in the project, with no space before "li", so it never finds a last page.
const PRODUCTS_LAST_PAGE_SELECTOR = "#mainContent div.responsiveProductListPage_topPaginationli a.responsivePaginationButton--last::attr(data-page-number)";
const PRODUCT_OPTIONS_SELECTOR = "#mainContent div.athenaProductVariations div[data-product-variation]";
const PRODUCT_SIZE_SELECTOR = "#mainContent div.athenaProductPage_productVariations button.athenaProductVariations_box[data-selected]::text";
const PRODUCT_VARIATION_TYPE_SELECTOR = "*[data-product-variation-type]::attr(data-product-variation-type)";
const PRODUCT_VARIATION_OPTION_SELECTOR = ".athenaProductVariations_dropdown option";
export const PRODUCT_PRICE_SELECTOR = "#mainContent div.athenaProductPage_productPrice p[data-product-price='price']::text";
export const PRODUCT_RRP_SELECTOR = "#mainContent div.athenaProductPage_productDetails p.productPrice_rrp::text";
const PRODUCT_REVIEWS_SELECTOR = "#athenaProductReviewsComponent div.athenaProductReviews_summary_reviewContainer div.athenaProductReviews_topReviewSingle";
const PRODUCT_REVIEW_TEXT_SELECTOR = "p.athenaProductReviews_topReviewsExcerpt::text";

export type Response = { url: string; css: (selector: string) => Picked };
export type Follow = { follow: string; callback: (response: Response) => Generator<Out>; name: string };
export type Out = Follow | { item: Dict };
/** Runs one line of the original, and says which line it was if it fails. */
const at = <T,>(line: number, run: () => T): T => { try { return run(); } catch (error) { if (error instanceof PyError) { error.line ||= line; throw error; } if ((error as { missing?: boolean }).missing) throw new PyError("KeyError", `'${(error as Error).message}'`, line); throw error; } };
const stripQuery = (url: string) => url.split("?")[0];

export class ShopSpider {
  productIds = new Set<unknown>();

  *parse(response: Response): Generator<Out> {
    const allowed = ["Category", "Product Type", "Products"];
    let categoryName: string | null = null; let url = "";
    for (const category of response.css(CATEGORY_SELECTOR)) {
      categoryName = category.css(CATEGORY_NAME_SELECTOR).get();
      let go = false;
      for (const item of allowed) if (at(28, () => within(item, categoryName))) { go = true; break; }
      if (!go) continue;
      for (const sub of category.css(SUBCATEGORY_SELECTOR)) {
        const key = at(36, () => strip(sub.attrib("data-facet-key")));
        const value = at(37, () => strip(sub.attrib("data-facet-value")));
        url = `${stripQuery(response.url)}?facetFilters=${key}:${value}`;
        yield { follow: url, name: "parse_products", callback: (next) => this.parseProducts(next, this.cleanupCategory(categoryName!), url) };
      }
    }
  }
  *parseProducts(response: Response, category: string, url?: string): Generator<Out> {
    for (const product of response.css("li.productListProducts_product").slice(3)) {
      const link = product.css(".productBlock_link::attr(href)").get();
      if (link === null) throw new PyError("TypeError", 'can only concatenate str (not "NoneType") to str', 56);
      yield { follow: SHOP_URL + link, name: "parse_product", callback: (next) => this.parseProduct(next, category) };
    }
    if (url) {
      const last = response.css(PRODUCTS_LAST_PAGE_SELECTOR).get("1");
      for (let index = 2; index < int(last) + 1; index += 1) yield { follow: `${url}&pageNumber=${index}`, name: "parse_products", callback: (next) => this.parseProducts(next, category) };
    }
  }
  *parseProduct(response: Response, category: string): Generator<Out> {
    const text = response.css("#productSchema::text").get("{}");
    const schema: unknown = text ? at(84, () => loads(text)) : {};
    const identifier = at(88, () => get(schema, "@id"));
    if (identifier && this.productIds.has(identifier)) return;
    this.productIds.add(identifier);

    const offers = at(95, () => each(get(schema, "offers", []))).filter((item) => at(96, () => get(item, "priceCurrency")) === "GBP");
    const offer: unknown = offers.length ? offers[0] : {};
    const brand = at(103, () => get(get(schema, "brand", {}), "name"));
    const price = at(104, () => float(get(offer, "price", 0)));
    const stock = at(106, () => within("InStock", get(offer, "availability"))) ? "In Stock" : "Out Of Stock";
    const data: Dict = {
      name: get(schema, "name", ""), price, stock, brand, shipping_cost: price.value > 25 ? 0 : new Float(3.95), identifier: at(117, () => int(identifier)), sku: get(schema, "sku"), image_url: get(schema, "image"), page_url: response.url, category,
      ...this.extractMetadata(response, schema),
    };
    const options = response.css(PRODUCT_OPTIONS_SELECTOR);
    for (const original of options.css('::attr("aria-label")').getall()) {
      const label = strip(original);
      if (label === "Size") { data.product_size = strip(response.css(PRODUCT_SIZE_SELECTOR).get("")!); continue; }
      const variation = options.css(`[aria-label="${original}"]`);
      const kind = variation.css(PRODUCT_VARIATION_TYPE_SELECTOR).get("");
      if (kind !== "dropdown") continue;
      const nodes = variation.css(PRODUCT_VARIATION_OPTION_SELECTOR);
      const copy: Dict = { ...data };
      const ids = nodes.css("*::attr(value)").getall(); const names = nodes.css("*::text").getall();
      for (let n = 0; n < Math.min(ids.length, names.length); n += 1) {
        const id = ids[n];
        if (id && this.productIds.has(id)) continue;
        this.productIds.add(id);
        const option = strip(strip(strip(names[n]), " - Out of stock"));
        if (option.toLowerCase().includes("please choose")) continue;
        Object.assign(copy, { name: `${data.name} - ${option}`, identifier: at(178, () => int(id)), price: at(179, () => float(strip(response.css(PRODUCT_PRICE_SELECTOR).get("£0")!).slice(1))) });
        if (label === "Shade" || label === "Colour") copy.colour = option; else if (label === "Option") copy.product_size = option;
        yield { item: { ...copy } };
      }
    }
    yield { item: data };
  }
  private extractMetadata(response: Response, schema: unknown): Dict {
    const rrp = response.css(PRODUCT_RRP_SELECTOR).get();
    const data: Dict = { description: get(schema, "description"), reviews: [...response.css(PRODUCT_REVIEWS_SELECTOR)].map((review) => strip(review.css(PRODUCT_REVIEW_TEXT_SELECTOR).get("")!)), rrp: rrp ? strip(rrp) : rrp, color: null, product_size: null, promotional_text: null };
    const names: Record<string, string[]> = { mpn: ["supplier_code", "model_number", "part_number", "partno", "code", "manufacturer part number", "manufacturer number"], ean: ["upc", "gtin", "barcode"], asin: [], isbn: [], sku: ["id", "partno", "code", "supplier_code"] };
    for (const [key, others] of Object.entries(names)) { let value = get(schema, key); for (const other of others) { if (value) break; value = get(schema, other); } data[key] = value; }
    return data;
  }
  /** As in the project: whatever comes in, the last of the three comes out. */
  private cleanupCategory(_name: string) { return "Products"; }
}
