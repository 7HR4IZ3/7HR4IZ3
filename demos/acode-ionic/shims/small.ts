/** Small answers for small libraries. */
export const escapeStringRegexp = (text: string) => text.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&").replace(/-/g, "\\x2d");
export const filesize = (size: number) => (size < 1000 ? `${size} B` : size < 1e6 ? `${(size / 1000).toFixed(2)} kB` : `${(size / 1e6).toFixed(2)} MB`);
const types: Record<string, string> = { html: "text/html", htm: "text/html", css: "text/css", js: "application/javascript", mjs: "application/javascript", json: "application/json", md: "text/markdown", txt: "text/plain", svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", ico: "image/x-icon" };
export const lookup = (name: string) => types[String(name).split(".").pop()!.toLowerCase()] ?? false;
const turned = new Map<string, RegExp>();
export function minimatch(path: string, pattern: string, options: { matchBase?: boolean } = {}) { let look = turned.get(pattern); if (!look) { look = new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*\*\/|\*\*|\*|\?/g, (one) => ({ "**/": "(?:.*/)?", "**": ".*", "*": "[^/]*", "?": "[^/]" })[one]!)}$`); turned.set(pattern, look); } return look.test(path) || (!!options.matchBase && !pattern.includes("/") && look.test(path.split("/").pop()!)); }
export function autosize(box: HTMLTextAreaElement) { const fit = () => { box.style.height = "auto"; if (box.scrollHeight) box.style.height = `${box.scrollHeight}px`; }; box.addEventListener("input", fit); setTimeout(fit, 0); return box; }
