/** The browser Acode opens previews in: the layout of src/plugins/browser (Browser.java, Menu.java), with a locked frame in place of Android's WebView. */
type Reply = { status: number; body?: string | Uint8Array; headers?: Record<string, string> };
const text = (body: Reply["body"]) => (typeof body === "string" ? body : new TextDecoder().decode(body ?? new Uint8Array())), data = (reply: Reply) => `data:${reply.headers?.["Content-Type"] ?? "text/plain"},${encodeURIComponent(text(reply.body))}`;
/** There is no address a locked frame could load from, so each file the page asks for is asked of Acode's server and put inside the page. */
async function build(path: string, ask: (path: string) => Promise<Reply>) {
  const reply = await ask(path), page = new DOMParser().parseFromString(text(reply.body), "text/html"), own = (url: string | null) => !!url && !/^([a-z]+:|\/\/|#)/i.test(url), at = (url: string) => new URL(url, `http://localhost${path}`).pathname;
  const css = async (body: string, from: string) => { for (const [all, url] of body.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) if (own(url)) { const got = await ask(new URL(url, `http://localhost${from}`).pathname); if (got.status === 200) body = body.replace(all, `url("${data(got)}")`); } return body; };
  for (const el of page.querySelectorAll<HTMLLinkElement>("link[rel~=stylesheet][href]")) { const url = el.getAttribute("href"); if (!own(url)) continue; const got = await ask(at(url!)), style = page.createElement("style"); style.textContent = got.status === 200 ? (await css(text(got.body), at(url!))).replace(/<\/style/gi, "<\\/style") : ""; el.replaceWith(style); }
  for (const el of page.querySelectorAll<HTMLScriptElement>("script[src]")) { const url = el.getAttribute("src"); if (!own(url)) continue; const got = await ask(at(url!)), script = page.createElement("script"); for (const { name, value } of el.attributes) if (!/^(src|defer|async|crossorigin)$/.test(name)) script.setAttribute(name, value); script.textContent = got.status === 200 ? text(got.body).replace(/<\/script/gi, "<\\/script") : ""; if (el.hasAttribute("defer") || el.hasAttribute("async")) { el.remove(); page.body.append(script); } else el.replaceWith(script); }
  for (const el of page.querySelectorAll("img[src]")) { const url = el.getAttribute("src"); if (own(url)) { const got = await ask(at(url!)); if (got.status === 200) el.setAttribute("src", data(got)); } }
  return { title: page.title, html: `<!doctype html>${page.documentElement.outerHTML}` };
}
let shut: (() => void) | null = null;
/** Android's back button asks here first. */
export const back = () => { if (!shut) return false; shut(); return true; };
export const browsing = () => !!shut;
export function browse(address: string, theme: Record<string, string>, _console: boolean, ask: (path: string) => Promise<Reply>) {
  shut?.(); const el = document.createElement("section"), before = document.activeElement as HTMLElement, path = new URL(address).pathname; el.id = "browser"; el.setAttribute("aria-label", "Browser");
  for (const [name, key] of [["bar", "primaryColor"], ["ink", "primaryTextColor"], ["pop", "popupBackgroundColor"], ["pop-ink", "popupTextColor"]]) el.style.setProperty(`--${name}`, theme[key]);
  el.innerHTML = '<header><span class="fav"><img src="logo.png" alt=""><i></i></span><input spellcheck="false" autocomplete="off" aria-label="Address"><button type="button" class="icon refresh" aria-label="Reload"></button><button type="button" class="icon more_vert" aria-label="Menu" aria-haspopup="menu"></button></header><iframe title="Preview" sandbox="allow-scripts allow-forms allow-modals"></iframe><div class="menu" role="menu" hidden><button type="button" role="menuitem"><span class="icon exit_to_app"></span>Exit</button></div>';
  const [reload, more] = el.querySelectorAll<HTMLElement>("header button"), input = el.querySelector("input")!, frame = el.querySelector("iframe")!, menu = el.querySelector<HTMLElement>(".menu")!; let now = path;
  const load = async () => { el.classList.add("loading"); input.value = `localhost:8158${now}`; const made = await build(now, ask); frame.onload = () => { el.classList.remove("loading"); if (made.title) input.value = made.title; }; frame.srcdoc = made.html; };
  const close = () => { shut = null; el.remove(); for (const one of document.body.children) (one as HTMLElement).inert = false; before?.focus?.({ preventScroll: true }); };
  reload.onclick = () => void load(); more.onclick = (event) => { event.stopPropagation(); menu.hidden = !menu.hidden; if (!menu.hidden) menu.querySelector("button")!.focus(); }; el.onclick = () => { menu.hidden = true; }; menu.querySelector("button")!.onclick = close;
  input.onfocus = () => { input.value = `localhost:8158${now}`; input.select(); }; input.onkeydown = (event) => { if (event.key === "Enter") { now = `/${input.value.replace(/^(https?:\/\/)?[^/]*\/?/, "")}`; void load(); } };
  el.onkeydown = (event) => { if (event.key !== "Escape") return; event.preventDefault(); event.stopPropagation(); if (menu.hidden) close(); else { menu.hidden = true; more.focus(); } };
  for (const one of document.body.children) (one as HTMLElement).inert = true; document.documentElement.append(el); shut = close; void load(); reload.focus({ preventScroll: true }); Demo.did("wow");
}
