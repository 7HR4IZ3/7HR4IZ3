/** node:path, the five functions dlm uses. */
export const join = (...parts: string[]) => parts.filter(Boolean).join("/").replace(/\/{2,}/g, "/");
export const resolve = join;
export const basename = (path: string, end = "") => { const name = path.replace(/\/+$/, "").split("/").pop() ?? ""; return end && name.endsWith(end) && name !== end ? name.slice(0, -end.length) : name; };
export const dirname = (path: string) => path.split("/").slice(0, -1).join("/") || "/";
export const extname = (path: string) => { const name = basename(path); const at = name.lastIndexOf("."); return at > 0 ? name.slice(at) : ""; };
