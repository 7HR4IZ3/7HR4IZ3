/** The three helpers Acode's file tree asks for (src/utils/helpers.js). */
const modes: Record<string, string> = { html: "html", htm: "html", css: "css", js: "javascript", mjs: "javascript", json: "json", sh: "sh", txt: "text", svg: "svg" };
export const modeFor = (name: string) => modes[name.split(".").pop()!.toLowerCase()] ?? "text";
const compare = (a: any, b: any) => (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1);
export default { getIconForFile: (name: string) => `file file_type_default file_type_${modeFor(name)}`, sortDir: (list: any[]) => [...list.filter((one) => one.isDirectory).sort(compare), ...list.filter((one) => !one.isDirectory).sort(compare)], getVirtualPath: (path: string) => path, parseJSON: (text: string) => { try { return JSON.parse(text); } catch { return null; } } };
