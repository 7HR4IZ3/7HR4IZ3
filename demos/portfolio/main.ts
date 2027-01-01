/// <reference lib="dom" />
import "./globals";
import "./vendor/owl.js";
import WOW from "./vendor/wow.js";
import App from "./project/App.js";
import router from "./project/router/index.js";
import { answer } from "./backend";
type Query = { length: number; text(t: string): void; each(fn: (this: HTMLElement) => void): void; owlCarousel(o: object): void; trigger(e: string): void; };
declare const $: (at: string) => Query; declare const Vue: new (o: object) => unknown;
declare const Demo: { place: "tv" | "page"; still: boolean; after(ms: number, fn: () => void): void; on(what: string, fn: () => void): void; ready(): void; did(mood?: string): void };

window.fetch = (async (address: string) => { const data = JSON.parse(JSON.stringify(answer(String(address)))); return { json: async () => data }; }) as unknown as typeof fetch;
// Nothing typed into a form leaves the page or is kept.
addEventListener("submit", (e) => e.preventDefault(), true);
addEventListener("click", (e) => { const a = (e.target as HTMLElement).closest?.('a[data-role="smoothscroll"]'); if (a) { e.preventDefault(); e.stopPropagation(); document.querySelector(a.getAttribute("href")!)?.scrollIntoView({ behavior: Demo.still ? "auto" : "smooth" }); } }, true);

if (Demo.place === "tv") router.replace("/blog");
new Vue({ el: "#app", router, render: (h: (c: unknown) => unknown) => h(App) });

/* the one part of Bootstrap's script these pages use: the menu on small screens */
const menu = (on?: boolean) => { const open = document.getElementById("navbarContent")?.classList.toggle("show", on); document.querySelector(".navbar-toggler")?.setAttribute("aria-expanded", String(!!open)); };
addEventListener("click", (e) => { if ((e.target as HTMLElement).closest?.(".navbar-toggler")) menu(); });

/* what theme.js did once, done for every page that opens */
const numbers = () => document.querySelectorAll<HTMLElement>(".number[data-number]").forEach((n) => { n.textContent = (+n.dataset.number!).toLocaleString("en-US"); });
const carousel = () => { const t = $("#testimonials"); if (t.length) t.owlCarousel({ items: 1, loop: true, autoplay: !Demo.still, autoplayHoverPause: true, animateOut: Demo.still ? false : "fadeOut", animateIn: Demo.still ? false : "fadeIn" }); };
Demo.on("rest", () => $("#testimonials").trigger("stop.owl.autoplay")); Demo.on("wake", () => { if (!Demo.still) $("#testimonials").trigger("play.owl.autoplay"); });
const fresh = () => Demo.after(0, () => { carousel(); numbers(); document.querySelectorAll(".owl-dot, .owl-prev, .owl-next").forEach((b, i) => b.setAttribute("aria-label", `Quote ${i + 1}`)); });
router.afterEach((to: { name: string; query: { keyword?: string } }) => { fresh(); menu(false); if (to.name !== "blog" || !to.query.keyword) Demo.after(0, () => scrollTo({ top: 0, behavior: "instant" })); if (to.query.keyword || to.name === "single") Demo.did("yes"); });
addEventListener("scroll", () => { const b = document.querySelector<HTMLElement>(".back-to-top"); if (b) b.style.visibility = scrollY > 400 ? "visible" : "hidden"; }, { passive: true });
addEventListener("click", (e) => { if ((e.target as HTMLElement).matches?.(".back-to-top")) scrollTo({ top: 0, behavior: Demo.still ? "auto" : "smooth" }); });
fresh();
if (!Demo.still) new (WOW as unknown as new (o: object) => { init(): void })({ live: true }).init();
Demo.after(60, () => Demo.ready());
