/** The part of mustache that Acode's templates use. */
const safe = (text: unknown) => String(text ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
function render(template: string, view: any): string {
  const find = (name: string) => (name === "." ? view["."] ?? view : name in Object(view) ? view[name] : name.split(".").reduce((at: any, key) => at?.[key], view));
  return template.replace(/\{\{([#^])\s*([^}]+?)\s*\}\}([\s\S]*?)\{\{\/\s*\2\s*\}\}/g, (_, kind, name, body) => { const value = find(name), empty = !value || (Array.isArray(value) && !value.length); if (kind === "^") return empty ? render(body, view) : ""; if (empty) return ""; return Array.isArray(value) ? value.map((one) => render(body, { ...view, ...(typeof one === "object" ? one : {}), ".": one })).join("") : render(body, typeof value === "object" ? { ...view, ...value } : { ...view, ".": value }); })
    .replace(/\{\{!.*?\}\}/g, "").replace(/\{\{\{\s*([^}]+?)\s*\}\}\}|\{\{&\s*([^}]+?)\s*\}\}/g, (_, a, b) => String(find(a ?? b) ?? "")).replace(/\{\{\s*([^}]+?)\s*\}\}/g, (_, name) => safe(find(name)));
}
export default { render };
