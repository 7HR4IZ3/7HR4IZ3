/** A small invented shop. Its pages use the class names that the spider's settings look for. */
import { SHOP_URL, START_URL } from "./spider";
export type Edit = { from: string; to: string };
export type Page = { key: string; url: string; title: string; html: string; edits: Edit[] };
type Product = { id: string; slug: string; name: string; brand: string; price: string; rrp?: string; stock?: boolean; art: string; text: string; mpn: string; review: string[]; size?: string[]; shades?: [string, string, boolean?][]; edits?: Edit[] };

const products: Record<string, Product> = {
  cream: { id: "71040112", slug: "moon-butter-hand-cream-75ml", name: "Moon Butter Hand Cream 75ml", brand: "Lull Works", price: "18.00", rrp: "22.00", art: "tube", mpn: "LW-075", text: "A slow, heavy cream for hands that have been outside all day.", review: ["Soaks in before the kettle boils.", "Smells like a library, in a good way."], size: ["75ml", "30ml"] },
  tint: { id: "71040127", slug: "soft-focus-cheek-tint", name: "Soft Focus Cheek Tint", brand: "Fennimore Clay", price: "24.00", art: "pot", mpn: "FC-310", text: "One dab, blended with a thumb. Sheer first, then as much as you like.", review: ["Amber looks like I slept."], shades: [["90211", "Clay"], ["90212", "Amber"], ["90213", "Rosewood", true]] },
  salts: { id: "71040133", slug: "tide-pool-bath-salts-500g", name: "Tide Pool Bath Salts 500g", brand: "Otter & Reed", price: "32.00", rrp: "40.00", stock: false, art: "jar", mpn: "OR-500", text: "Coarse grey salt with seaweed and a little mint.", review: ["The cat sat and watched. Five stars."] },
  soap: { id: "71040140", slug: "gravel-soap-bar", name: "Gravel Soap Bar", brand: "Otter & Reed", price: "9.00", art: "bar", mpn: "OR-090", text: "Gritty, plain and good.", review: [] },
  candle: { id: "71040158", slug: "night-bus-candle", name: "Night Bus Candle", brand: "Lull Works", price: "28.00", art: "candle", mpn: "LW-220", text: "Rain on warm pavement, orange peel, the last seat upstairs.", review: ["Burns evenly to the very end."] },
};
const safe = (text: string) => text.replaceAll("&", "&amp;");
const frame = (title: string, body: string) => `<!doctype html>
<html lang="en">
<head><title>${safe(title)}</title></head>
<body>
<header><a class="mark" href="/">Quiet Otter</a></header>
${body}
</body>
</html>`;
const path = (one: Product) => `/${one.slug}/${one.id}.html`;
const listUrl = (key: string, value: string) => `${SHOP_URL}/elysium.search?facetFilters=${key}:${value}`;

const facet = (head: string, key: string, values: string[]) => `    <div class="responsiveFacets_sectionContainer">
      <div class="responsiveFacets_sectionHeadWrapper"><h3 class="responsiveFacets_sectionTitle">${head}</h3></div>
      <div class="responsiveFacets_sectionContentWrapper">
${values.map((value) => `        <span class="responsiveFacets_sectionItem" data-facet-key="${key}" data-facet-value="${safe(value)}">${safe(value)}</span>`).join("\n")}
      </div>
    </div>`;
const card = (one: Product) => `    <li class="productListProducts_product">
      <a class="productBlock_link" href="${path(one)}">
        <i data-art="${one.art}"></i>
        <b>${one.name}</b> <span>£${one.price}</span>
      </a>
    </li>`;
const home = frame("Quiet Otter", `<div class="browse">
<aside class="responsiveProductListPage_facets">
  <div class="responsiveFacets_content">
${facet("Brand", "en_brand", ["Lull Works", "Fennimore Clay", "Otter & Reed"])}
${facet("Product Type", "en_type", ["Skin", "Home"])}
  </div>
</aside>
<main id="mainContent">
  <ul>
${[products.candle, products.cream, products.salts, products.soap].map((one) => card(one).replace("productListProducts_product", "featured")).join("\n")}
  </ul>
</main>
</div>`);
const list = (title: string, all: Product[]) => frame(title, `<main id="mainContent">
  <h1>${title}</h1>
  <ul class="productListProducts">
${all.map(card).join("\n")}
  </ul>
</main>`);
const schema = (one: Product) => JSON.stringify({ "@type": "Product", "@id": one.id, sku: one.id, mpn: one.mpn, name: one.name, brand: { "@type": "Brand", name: one.brand }, description: one.text, image: `https://static.quietotter.example/${one.id}.jpg`, offers: [{ "@type": "Offer", price: one.price, priceCurrency: "GBP", availability: `https://schema.org/${one.stock === false ? "OutOfStock" : "InStock"}` }] }, null, 2);
const choices = (one: Product) => (one.size ? `
    <div class="athenaProductPage_productVariations"><div class="athenaProductVariations">
      <div aria-label="Size" data-product-variation data-product-variation-type="radio">
${one.size.map((size, at) => `        <button class="athenaProductVariations_box"${at ? "" : " data-selected"}>${size}</button>`).join("\n")}
      </div>
    </div></div>` : one.shades ? `
    <div class="athenaProductPage_productVariations"><div class="athenaProductVariations">
      <div aria-label="Shade" data-product-variation data-product-variation-type="dropdown">
        <select class="athenaProductVariations_dropdown">
          <option value="">Please choose...</option>
${one.shades.map(([id, name, out]) => `          <option value="${id}">${name}${out ? " - Out of stock" : ""}</option>`).join("\n")}
        </select>
      </div>
    </div></div>` : "");
const product = (one: Product) => frame(one.name, `<main id="mainContent">
  <figure data-art="${one.art}"></figure>
  <div class="athenaProductPage_productDetails">
    <p class="maker">${safe(one.brand)}</p>
    <h1>${one.name}</h1>
    <div class="athenaProductPage_productPrice">
      <p data-product-price="price">£${one.price}</p>
    </div>${one.rrp ? `
    <p class="productPrice_rrp">RRP: £${one.rrp}</p>` : ""}${choices(one)}
    <button class="buy">${one.stock === false ? "Sold out" : "Add to basket"}</button>
  </div>
  <section id="athenaProductReviewsComponent">
    <div class="athenaProductReviews_summary_reviewContainer">
${one.review.map((text) => `      <div class="athenaProductReviews_topReviewSingle"><p class="athenaProductReviews_topReviewsExcerpt">${text}</p></div>`).join("\n")}
    </div>
  </section>
</main>
<script type="application/ld+json" id="productSchema">
${schema(one)}
</script>`);

const productEdits = (one: Product): Edit[] => [
  one.shades ? { from: 'class="athenaProductPage_productPrice"', to: 'class="price"' } : one.rrp ? { from: 'class="productPrice_rrp"', to: 'class="was"' } : { from: 'class="athenaProductReviews_topReviewsExcerpt"', to: 'class="quote"' },
  one.stock === false ? { from: "OutOfStock", to: "InStock" } : { from: "schema.org/InStock", to: "schema.org/OutOfStock" },
  { from: `"price": "${one.price}"`, to: `"price": "${Number(one.price) > 25 ? "12.50" : "26.00"}"` },
  { from: '"GBP"', to: '"EUR"' },
];
const listEdits: Edit[] = [{ from: 'class="productListProducts_product"', to: 'class="card"' }];
const show = (one: Product, key: string): Page => ({ key, url: SHOP_URL + path(one), title: one.name, html: product(one), edits: productEdits(one) });
export const pages = (): Page[] => [
  { key: "home", url: START_URL, title: "Quiet Otter", html: home, edits: [{ from: ">Product Type<", to: ">Shop by room<" }, { from: ' data-facet-key="en_type"', to: "" }] },
  { key: "skin", url: listUrl("en_type", "Skin"), title: "Skin", html: list("Skin", [products.cream, products.tint, products.salts, products.soap]), edits: listEdits },
  { key: "house", url: listUrl("en_type", "Home"), title: "Home", html: list("Home", [products.candle, products.salts]), edits: listEdits },
  ...Object.entries(products).map(([key, one]) => show(one, key)),
];

/** The pictures, drawn for the demo. */
const ink = (fill: string, inside: string, back: string) => `<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="${back}"/>${inside.replaceAll("FILL", fill)}</svg>`;
export const art: Record<string, string> = {
  tube: ink("#5d7f9e", '<path d="M42 20h36l6 66H36z" fill="FILL"/><path d="M42 20h36l-1-7H43z" fill="#3f5c76"/><rect x="40" y="86" width="40" height="17" rx="3" fill="#f6efe2"/><circle cx="60" cy="50" r="12" fill="#f6efe2"/><circle cx="65" cy="47" r="10" fill="FILL"/>', "#dbe5ea"),
  pot: ink("#c9694a", '<ellipse cx="60" cy="98" rx="36" ry="6" fill="#00000018"/><rect x="28" y="56" width="64" height="40" rx="8" fill="#fbf4ea"/><rect x="25" y="38" width="70" height="23" rx="6" fill="FILL"/><path d="M34 76h52" stroke="FILL" stroke-width="4"/>', "#f3dccb"),
  jar: ink("#7fa6a0", '<ellipse cx="60" cy="102" rx="34" ry="6" fill="#00000018"/><rect x="32" y="32" width="56" height="70" rx="9" fill="#ffffffaa"/><path d="M32 60q14-8 28 0t28 0v33a9 9 0 0 1-9 9H41a9 9 0 0 1-9-9z" fill="FILL"/><rect x="36" y="18" width="48" height="16" rx="4" fill="#8b6b4a"/><g fill="#fff"><circle cx="45" cy="76" r="2.5"/><circle cx="58" cy="86" r="2"/><circle cx="73" cy="74" r="3"/><circle cx="66" cy="93" r="2"/></g>', "#d7e6e1"),
  bar: ink("#8d8677", '<ellipse cx="60" cy="88" rx="42" ry="6" fill="#00000018"/><path d="M22 50 74 36l26 16v24L48 90 22 74z" fill="FILL"/><path d="M22 50 74 36l26 16-52 14z" fill="#a9a293"/><g fill="#5f594d"><circle cx="40" cy="74" r="2"/><circle cx="60" cy="78" r="2.4"/><circle cx="82" cy="68" r="2"/><circle cx="62" cy="50" r="2"/></g>', "#e8e3d8"),
  candle: ink("#e9b64c", '<ellipse cx="60" cy="102" rx="32" ry="6" fill="#00000030"/><rect x="34" y="50" width="52" height="52" rx="5" fill="#f4e9d2"/><rect x="34" y="66" width="52" height="20" fill="#33415c"/><path d="M60 50V40" stroke="#33302a" stroke-width="3"/><path d="M60 14q13 15 0 27-13-12 0-27z" fill="FILL"/>', "#4b5a78"),
};
