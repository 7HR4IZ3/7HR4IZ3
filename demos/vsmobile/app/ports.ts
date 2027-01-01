/** The ports that programs on the made-up machine listen on. */
export type Reply = { status: number; headers: Record<string, string>; body: string };
type Ask = (url: string) => Promise<Reply>;
const open = new Map<number, Ask>(), ears: ((port: number, on: boolean) => void)[] = [];
export const ports = { list: () => [...open.keys()], ask: (port: number) => open.get(port), open(port: number, ask: Ask) { open.set(port, ask); ears.forEach((fn) => fn(port, true)); }, close(port: number) { if (open.delete(port)) ears.forEach((fn) => fn(port, false)); }, on: (fn: (port: number, on: boolean) => void) => { ears.push(fn); } };
const own = (link: string | null) => !!link && !/^([a-z]+:|\/\/|#)/i.test(link);
/** A page from one of them, with its own styles and scripts put inside it: a locked frame can't ask this machine for them itself. */
export async function page(port: number, path: string): Promise<string> {
  const ask = open.get(port); if (!ask) return `<body style="font:15px system-ui,sans-serif;color:#333;background:#fff;padding:24px;line-height:1.5"><b>localhost refused to connect.</b>`;
  const got = await ask(path); if (!/html/.test(got.headers["content-type"] ?? "text/html")) return `<pre>${got.body.replace(/</g, "&lt;")}</pre>`; const doc = new DOMParser().parseFromString(got.body, "text/html"), near = (link: string) => new URL(link, `http://localhost:${port}${path}`).pathname, text = async (link: string) => { const one = await ask(near(link)); return one.status < 400 ? one.body : ""; };
  for (const link of doc.querySelectorAll<HTMLLinkElement>("link[rel~=stylesheet][href]")) if (own(link.getAttribute("href"))) { const style = doc.createElement("style"); style.textContent = (await text(link.getAttribute("href")!)).replace(/<\/style/gi, "<\\/style"); link.replaceWith(style); }
  for (const old of doc.querySelectorAll<HTMLScriptElement>("script[src]")) if (own(old.getAttribute("src"))) { const next = doc.createElement("script"); if (old.type) next.type = old.type; next.textContent = (await text(old.getAttribute("src")!)).replace(/<\/script/gi, "<\\/script"); if (old.defer) { old.remove(); doc.body.append(next); } else old.replaceWith(next); }
  const size = doc.createElement("meta"); size.name = "viewport"; size.content = "width=device-width, initial-scale=1"; doc.head.prepend(size); return `<!doctype html>${doc.documentElement.outerHTML}`;
}
