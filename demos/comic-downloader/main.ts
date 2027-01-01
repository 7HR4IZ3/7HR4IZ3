/// <reference lib="dom" />
// @ts-nocheck
import { createApp, nextTick } from "vue";
import AppView from "./made/App.vue.js";
import { router } from "./made/router/index";
import storage from "./project/setup/storage";
import { useState } from "./project/stores/state";
import { useAppStore } from "./project/stores/app";
import { install } from "./vuetify";
import { has, onArrive, site } from "./phone";
declare const Demo: { place: string; still: boolean; after(ms: number, fn: () => void): void; ready(): void; did(mood?: string): void };

const app = createApp(AppView).use(router); app.config.warnHandler = () => undefined; install(app);
void (async () => { await storage(); await useState().load(); await router.push({ name: "homepage" }); app.mount("#app"); Demo.after(120, () => Demo.ready()); })();

/* the links copied from the made-up site, offered the way a phone's keyboard offers what was copied */
const clip = document.querySelector("#clip"), list = clip.querySelector("div");
function offer(name) {
  const left = site.filter((c) => !has(c)); clip.hidden = name !== "create" || !left.length; list.replaceChildren(...left.map((c) => { const b = document.createElement("button"); b.innerHTML = `<img alt=""><span><b></b><i></i></span>`; b.querySelector("img").src = c.cover(); b.querySelector("b").textContent = `${c.series}, ${c.chapter}`; b.querySelector("i").textContent = c.url.replace("https://", ""); b.onclick = () => paste(c.url); return b; }));
}
async function paste(url) {
  const field = document.querySelector("form input"); field.value = url; field.dispatchEvent(new Event("input", { bubbles: true })); clip.hidden = true; Demo.did("yes");
  for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 50)); const first = document.querySelector(".v-expansion-panel"); if (!first) return; if (/\d of \d/.test(first.textContent)) { if (!first.classList.contains("v-expansion-panel--active")) first.querySelector("button").click(); return; } }
}
router.listen((name) => { useAppStore().showSidebar = false; void nextTick(() => offer(name)); document.querySelector(".v-main")?.scrollTo(0, 0); if (name === "viewer") Demo.did("yes"); });
addEventListener("input", (e) => { if (e.target.matches("form input") && router.route.name === "create") { const empty = !document.querySelector("form input").value; if (empty) offer("create"); else clip.hidden = true; } });
/* a page that has been saved is ticked, and the list follows along */
onArrive((url) => { const n = +url.match(/(\d+)\.jpg/)[1], all = document.querySelectorAll(".v-virtual-scroll .v-img"), one = all[n - 1]; if (!one) return; one.classList.add("saved"); one.closest(".v-virtual-scroll").scrollTo({ top: one.offsetTop - 10, behavior: Demo.still ? "auto" : "smooth" }); });
addEventListener("keydown", (e) => { if (e.key !== "Escape" || e.defaultPrevented) return; const s = useAppStore(); if (s.actionStack.length) { e.preventDefault(); s.actionStack.pop().execute(); } });
