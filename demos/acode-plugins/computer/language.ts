/** A small JavaScript language server. The plugin expects typescript-language-server on the computer, which can't run in a page, so this one answers the same protocol (LSP over a socket). It reads code with acorn, works out names and scopes itself, and takes Acode's own calls from the typings in the Hot Reload repo. */
import { parse, version } from "acorn";
import typings from "../project/hot-reload/typings/acode.json";
import { TextDocument } from "../shims/textdocument";
import { type Line, serve } from "./index";
type Node = any;
type Name = { name: string; kind: string; node: Node; at: Node; uses: Node[]; note: string; top: boolean };
type Scope = { names: Map<string, Name>; up: Scope | null; from: number; to: number; fn: boolean };
type Read = { scopes: Scope[]; names: Name[]; lost: Node[]; wrong: { at: Node; say: string }[]; tree: Node };
const words = "async await break case catch class const continue default delete do else export extends false finally for function if import in instanceof let new null of return static super switch this throw true try typeof undefined var void while yield".split(" ");
const near = (a: string, b: string) => { let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let last = row[0]++; for (let j = 1; j <= b.length; j++) { const keep = row[j]; row[j] = Math.min(row[j] + 1, row[j - 1] + 1, a[i - 1] === b[j - 1] ? last : last + 1, i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] ? last : 99); last = keep; } } return row[b.length]; };
const guess = (name: string, list: Iterable<string>) => { let best = "", least = Math.max(1, Math.floor(name.length * 0.4)) + 1; for (const one of list) if (Math.abs(one.length - name.length) < 3) { const far = near(name.toLowerCase(), one.toLowerCase()); if (far < least) { least = far; best = one; } } return best; };

function read(text: string, tree: Node, notes: Node[]): Read {
  const scopes: Scope[] = [], names: Name[] = [], uses: [Node, Scope, boolean][] = [], out: Read = { scopes, names, lost: [], wrong: [], tree };
  const open = (node: Node, up: Scope | null, fn: boolean) => { const scope = { names: new Map(), up, from: node.start, to: node.end, fn }; scopes.push(scope); return scope; };
  const note = (node: Node) => { const last = notes.filter((one) => one.end <= node.start).pop(); return last && !text.slice(last.end, node.start).replace(/\n/, "").trim() && !/\n\s*\n/.test(text.slice(last.end, node.start)) ? last.value.replace(/^\s*\*+\s?/gm, "").trim() : ""; };
  const add = (id: Node, kind: string, node: Node, scope: Scope, from = node) => { if (kind === "var" || kind === "function") while (!scope.fn && scope.up) scope = scope.up; const hit = scope.names.get(id.name); if (hit) { if (kind !== "var" && kind !== "parameter") out.wrong.push({ at: id, say: `Cannot redeclare block-scoped variable '${id.name}'.` }); return; } const name = { name: id.name, kind, node, at: id, uses: [id], note: note(from), top: !scope.up }; scope.names.set(id.name, name); names.push(name); };
  const bind = (one: Node, kind: string, node: Node, scope: Scope, from?: Node): void => { if (!one) return; if (one.type === "Identifier") add(one, kind, node, scope, from); else if (one.type === "ObjectPattern") one.properties.forEach((part: Node) => { if (part.computed) walk(part.key, scope); bind(part.value ?? part.argument, kind, node, scope, from); }); else if (one.type === "ArrayPattern") one.elements.forEach((part: Node) => bind(part, kind, node, scope, from)); else if (one.type === "AssignmentPattern") { bind(one.left, kind, node, scope, from); walk(one.right, scope); } else if (one.type === "RestElement") bind(one.argument, kind, node, scope, from); else walk(one, scope); };
  /* Functions and classes can be used above the line they are on, so names are collected before they are looked up. */
  const walk = (node: Node, scope: Scope, parent?: Node): void => {
    if (!node || typeof node.type !== "string") return;
    switch (node.type) {
      case "Identifier": uses.push([node, scope, parent?.type === "AssignmentExpression" && parent.left === node || parent?.type === "UpdateExpression"]); return;
      case "VariableDeclaration": node.declarations.forEach((one: Node) => { bind(one.id, node.kind, one, scope, node); walk(one.init, scope); }); return;
      case "FunctionDeclaration": case "FunctionExpression": case "ArrowFunctionExpression": { if (node.type === "FunctionDeclaration" && node.id) add(node.id, "function", node, scope); const own = open(node, scope, true); if (node.type === "FunctionExpression" && node.id) add(node.id, "function", node, own); node.params.forEach((one: Node) => bind(one, "parameter", node, own)); if (node.body.type === "BlockStatement") node.body.body.forEach((one: Node) => walk(one, own)); else walk(node.body, own); return; }
      case "ClassDeclaration": case "ClassExpression": if (node.id) add(node.id, "class", node, scope); walk(node.superClass, scope); node.body.body.forEach((one: Node) => { if (one.computed) walk(one.key, scope); walk(one.value ?? (one.type === "StaticBlock" ? { ...one, type: "BlockStatement" } : null), scope); }); return;
      case "BlockStatement": case "ForStatement": case "ForOfStatement": case "ForInStatement": case "SwitchStatement": { const own = open(node, scope, false); for (const key in node) for (const one of [node[key]].flat()) walk(one, own, node); return; }
      case "CatchClause": { const own = open(node, scope, false); bind(node.param, "let", node, own); node.body.body.forEach((one: Node) => walk(one, own)); return; }
      case "ImportDeclaration": node.specifiers.forEach((one: Node) => add(one.local, "import", one, scope)); return;
      case "MemberExpression": walk(node.object, scope, node); if (node.computed) walk(node.property, scope); return;
      case "Property": if (node.computed) walk(node.key, scope); walk(node.value, scope); return;
      case "LabeledStatement": walk(node.body, scope); return; case "BreakStatement": case "ContinueStatement": case "MetaProperty": return;
      default: for (const key in node) for (const one of [node[key]].flat()) walk(one, scope, node);
    }
  };
  const root = open({ start: 0, end: text.length + 1e6 }, null, true); tree.body.forEach((one: Node) => walk(one, root));
  for (const [node, from, set] of uses) { let scope: Scope | null = from, hit: Name | undefined; while (scope && !(hit = scope.names.get(node.name))) scope = scope.up; if (hit) { hit.uses.push(node); if (set && (hit.kind === "const" || hit.kind === "import")) out.wrong.push({ at: node, say: `Cannot assign to '${node.name}' because it is a ${hit.kind === "const" ? "constant" : "read-only import"}.` }); } else if (!(node.name in window) && node.name !== "undefined" && node.name !== "arguments") out.lost.push(node); }
  return out;
}

const shown = Object.getOwnPropertyNames(window).filter((name) => /^[a-zA-Z]/.test(name)).concat("acode", "editorManager", "tag", "toast", "app");
/** What a value is: a live object to read names from, and what to call it. */
type Kind = { of: any; name: string };
const live = (of: any, name: string): Kind => ({ of, name });
const acode: Kind = { of: null, name: "Acode" }, made = (name: string): Kind => { const el = document.createElement(name); return live(el, el.constructor.name); };
function kindOf(node: Node, find: (name: string) => Name | undefined, deep = 0): Kind | null {
  if (!node || deep > 8) return null; const on = (one: Node) => kindOf(one, find, deep + 1), w = window as any;
  switch (node.type) {
    case "Literal": return node.regex ? live(/a/, "RegExp") : node.value === null ? null : live(node.value, typeof node.value); case "TemplateLiteral": return live("", "string"); case "ArrayExpression": { const inside = on(node.elements[0]); return live([], `${inside?.name ?? "any"}[]`); }
    case "ObjectExpression": return live(Object.fromEntries(node.properties.filter((one: Node) => one.key).map((one: Node) => [one.key.name ?? one.key.value, on(one.value)?.of ?? 0])), "object");
    case "UnaryExpression": return node.operator === "!" ? live(true, "boolean") : live(0, "number"); case "UpdateExpression": return live(0, "number"); case "AwaitExpression": return null;
    case "BinaryExpression": return /[<>=]=?|in/.test(node.operator) && !/<<|>>/.test(node.operator) ? live(true, "boolean") : node.operator === "+" && [on(node.left), on(node.right)].some((one) => one?.name === "string") ? live("", "string") : live(0, "number"); case "ConditionalExpression": return on(node.consequent); case "AssignmentExpression": return on(node.right);
    case "Identifier": { const own = find(node.name); if (own) { if (own.kind === "function") return live(() => {}, "function"); return own.node.type === "VariableDeclarator" && own.node.id.type === "Identifier" ? on(own.node.init) : null; } if (node.name === "acode") return acode; if (["document", "window", "navigator", "Math", "JSON", "Object", "Array", "Number", "Date", "console", "location", "Promise"].includes(node.name)) return live(w[node.name], node.name[0].toUpperCase() + node.name.slice(1)); return null; }
    case "NewExpression": return node.callee.name === "Date" ? live(new Date(), "Date") : null;
    case "MemberExpression": { const from = on(node.object); if (!from || !from.of || node.computed) return null; if (from.of === document && node.property.name === "body") return live(document.body, "HTMLElement"); try { const value = from.of[node.property.name]; return value == null ? null : live(value, typeof value === "object" ? value.constructor?.name ?? "object" : typeof value); } catch { return null; } }
    case "CallExpression": { const to = node.callee, first = node.arguments[0]?.value; if (to.name === "tag" || to.property?.name === "createElement") return /^[a-z]+\d?$/.test(first) ? made(first) : null; if (to.property?.name === "getContext" && first === "2d") return live(CanvasRenderingContext2D.prototype, "CanvasRenderingContext2D"); if (/^querySelector$|^getElementById$/.test(to.property?.name)) return made("div"); if (to.type === "MemberExpression") { const from = on(to.object); if (from?.name === "Math") return live(0, "number"); } return null; }
  } return null;
}
const has = (kind: Kind, name: string) => { if (kind === acode) return name in typings; try { return name in Object(kind.of); } catch { return true; } };
function members(kind: Kind): { label: string; kind: number; detail?: string; note?: string }[] {
  if (kind === acode) return Object.entries(typings as Record<string, { say: string; note: string }>).map(([label, { say, note }]) => ({ label, kind: /\(/.test(say) ? 2 : 10, detail: say, note }));
  const found = new Map<string, number>(); for (let at = Object(kind.of); at && (at !== Object.prototype || !found.size); at = Object.getPrototypeOf(at)) for (const name of Object.getOwnPropertyNames(at)) if (/^[a-z$]\w*$/i.test(name) && name !== "constructor" && !found.has(name)) { const it = Object.getOwnPropertyDescriptor(at, name)!; found.set(name, typeof it.value === "function" ? 2 : /^[A-Z_]+$/.test(name) ? 21 : 10); }
  return [...found].map(([label, kind]) => ({ label, kind }));
}

class Doc {
  text = ""; file: TextDocument; good: Read | null = null; now: Read | null = null; bad: { at: number; say: string } | null = null;
  constructor(public uri: string) { this.file = TextDocument.create(uri, "javascript", 1, ""); }
  set(text: string) {
    this.text = text; this.file = TextDocument.create(this.uri, "javascript", 1, text); this.bad = null; const notes: Node[] = [];
    try { this.good = this.now = read(text, parse(text, { ecmaVersion: "latest", sourceType: "module", onComment: notes }), notes); } catch (error: any) { this.now = null; this.bad = { at: error.pos ?? text.length, say: String(error.message).replace(/ \(\d+:\d+\)$/, "") + "." }; }
  }
  range = (from: number, to: number) => ({ start: this.file.positionAt(from), end: this.file.positionAt(to) });
  /* While a line is half typed the code can't be read, so names come from the last time it could. */
  scope(at: number) { const from = this.good; if (!from) return []; const inside = from.scopes.filter((one) => one.from <= at && at <= one.to), seen = new Map<string, Name>(); inside.forEach((one) => one.names.forEach((name) => seen.set(name.name, name))); return [...seen.values()]; }
  find = (at: number) => { const list = this.scope(at); return (name: string) => list.find((one) => one.name === name); };
  kind(expression: string, at: number) { try { return kindOf((parse(expression, { ecmaVersion: "latest" }) as Node).body[0].expression, this.find(at)); } catch { return null; } }
  problems() {
    if (this.bad) { const at = Math.min(this.bad.at, this.text.length); return [{ severity: 1, source: "js", message: this.bad.say, range: this.range(at, Math.max(at + 1, at + (this.text.slice(at).match(/^\w+/)?.[0].length ?? 1))) }]; }
    const { lost, wrong, tree } = this.now!, out = wrong.map(({ at, say }) => ({ severity: 1, source: "js", message: say, range: this.range(at.start, at.end) }));
    for (const one of lost) { const hint = guess(one.name, [...this.scope(one.start).map((name) => name.name), ...shown]); out.push({ severity: 1, source: "js", message: `Cannot find name '${one.name}'.${hint ? ` Did you mean '${hint}'?` : ""}`, range: this.range(one.start, one.end) }); }
    const look = (node: Node) => { if (!node || typeof node.type !== "string") return; if (node.type === "MemberExpression" && !node.computed && node.property.type === "Identifier") { const kind = kindOf(node.object, this.find(node.start)), name = node.property.name; if (kind && kind.name !== "object" && kind.name !== "function" && !has(kind, name)) { const hint = guess(name, members(kind).map((one) => one.label)); out.push({ severity: 1, source: "js", message: `Property '${name}' does not exist on type '${kind.name}'.${hint ? ` Did you mean '${hint}'?` : ""}`, range: this.range(node.property.start, node.property.end) }); } } for (const key in node) if (key !== "type") for (const one of [node[key]].flat()) if (one && typeof one === "object") look(one); }; look(tree);
    return out;
  }
  say(name: Name) { const { kind, node } = name; if (kind === "function") return `function ${name.name}(${node.params.map((one: Node) => this.text.slice(one.start, one.end)).join(", ")})`; if (kind === "class") return `class ${name.name}`; if (kind === "parameter") return `(parameter) ${name.name}`; if (kind === "import") return `import ${name.name}`; const init = node.init; if (init && /Function/.test(init.type)) return `${kind} ${name.name}: (${init.params.map((one: Node) => this.text.slice(one.start, one.end)).join(", ")}) => any`; const type = kind === "const" && init?.type === "Literal" ? init.raw : kindOf(init, this.find(node.start))?.name ?? "any"; return `${kind} ${name.name}: ${type}`; }
  named(at: number) { return this.good?.names.find((one) => one.uses.some((use) => use.start <= at && at <= use.end)); }
  hover(at: number) {
    const word = { from: at, to: at }; while (/[\w$]/.test(this.text[word.from - 1] ?? "")) word.from--; while (/[\w$]/.test(this.text[word.to] ?? "")) word.to++; const name = this.text.slice(word.from, word.to); if (!name || /^\d/.test(name)) return null;
    const before = this.text.slice(0, word.from).match(/([\w$.]+(?:\([^()]*\))?)\.$/)?.[1]; let say = "", note = "";
    if (before) { const kind = this.kind(before, at); if (kind === acode) { const own = (typings as any)[name]; if (own) { say = `(method) Acode.${own.say}`; note = own.note; } } else if (kind && has(kind, name)) { let value; try { value = kind.of[name]; } catch { value = 0; } say = `(${typeof value === "function" ? "method" : "property"}) ${kind.name}.${name}${typeof value === "function" ? "()" : `: ${value === null ? "any" : typeof value}`}`; } }
    else { const own = this.named(at); if (own) { say = this.say(own); note = own.note; } else if (name === "acode") say = "const acode: Acode"; else if (this.now?.lost.some((one) => one.start === word.from)) say = "any"; }
    return say ? { contents: { kind: "markdown", value: `\`${say}\`${note ? `\n\n${note}` : ""}` }, range: this.range(word.from, word.to) } : null;
  }
  complete(at: number) {
    const before = this.text.slice(0, at), dot = before.match(/([\w$.]+(?:\([^()]*\))?|"[^"]*"|\[[^\]]*\])\.([\w$]*)$/); if (dot) { const kind = /^\d+$/.test(dot[1]) ? null : this.kind(dot[1], at); return kind ? members(kind).map((one, i) => ({ ...one, sortText: String(i).padStart(4, "0") })) : []; }
    if (/(\/\/[^\n]*|["'`][^"'`\n]*)$/.test(before)) return []; const own = this.scope(at).map((one) => ({ label: one.name, kind: { function: 3, class: 7, const: 21 }[one.kind] ?? 6, detail: this.say(one), note: one.note, sortText: "0" }));
    return [...own, ...["acode", "document", "window", "Math", "JSON", "console", "setTimeout", "setInterval", "clearInterval", "clearTimeout", "requestAnimationFrame", "tag", "toast", "editorManager", "innerWidth", "innerHeight"].filter((name) => !own.some((one) => one.label === name)).map((label) => ({ label, kind: typeof (window as any)[label] === "function" ? 3 : 6, sortText: "1" })), ...words.map((label) => ({ label, kind: 14, sortText: "2" }))];
  }
  help(at: number) {
    let depth = 0, spot = at - 1, index = 0; for (; spot >= 0 && at - spot < 400; spot--) { const c = this.text[spot]; if (/[)\]}]/.test(c)) depth++; else if (/[([{]/.test(c)) { if (!depth) break; depth--; } else if (c === "," && !depth) index++; else if (c === ";") return null; } if (this.text[spot] !== "(") return null;
    const call = this.text.slice(0, spot).match(/([\w$]+\.)?([\w$]+)$/); if (!call || /^(if|for|while|switch|catch|function)$/.test(call[2]) || /function\s+[\w$]+$/.test(this.text.slice(0, spot))) return null; let label = "", note = "";
    if (call[1] === "acode.") { const own = (typings as any)[call[2]]; if (own) { label = own.say; note = own.note; } } else if (!call[1]) { const own = this.find(at)(call[2]), fn = own && (own.kind === "function" ? own.node : /Function/.test(own.node.init?.type ?? "") ? own.node.init : null); if (own && fn) { label = `${own.name}(${fn.params.map((one: Node) => this.text.slice(one.start, one.end)).join(", ")})`; note = own.note; } }
    if (!label) return null; const parts: string[] = []; let deep = 0, part = ""; for (const c of label.slice(label.indexOf("(") + 1, label.indexOf("):") > 0 ? label.indexOf("):") : -1)) { if (/[({[<]/.test(c)) deep++; if (/[)}\]>]/.test(c)) deep--; if (c === "," && !deep) { parts.push(part.trim()); part = ""; } else part += c; } if (part.trim()) parts.push(part.trim());
    return { signatures: [{ label, documentation: note, parameters: parts.map((label) => ({ label })) }], activeSignature: 0, activeParameter: index };
  }
  symbols() { return (this.now ?? this.good)?.names.filter((one) => one.top).map((one) => ({ name: one.name, kind: one.kind === "function" || /Function/.test(one.node.init?.type ?? "") ? 12 : one.kind === "class" ? 5 : one.kind === "const" && one.node.init?.type === "Literal" ? 14 : 13, location: { uri: this.uri, range: this.range(one.node.start, one.node.end) } })) ?? []; }
  marks(at: number) { return this.now ? this.named(at)?.uses.map((use, i) => ({ kind: i ? 2 : 3, range: this.range(use.start, use.end) })) ?? [] : []; }
}
const abilities = { textDocumentSync: 2, completionProvider: { triggerCharacters: ["."], resolveProvider: true }, hoverProvider: true, signatureHelpProvider: { triggerCharacters: ["(", ","] }, documentHighlightProvider: true, documentSymbolProvider: true };
export function language() {
  const docs = new Map<string, Doc>();
  serve(/^ws:\/\/localhost:3030\/auto\//, { hear(line: Line, data) {
    const { id, method, params } = JSON.parse(data), say = (message: object) => line.say(JSON.stringify({ jsonrpc: "2.0", ...message })), answer = (result: unknown) => say({ id, result: result ?? null }), uri = params?.textDocument?.uri, doc = docs.get(uri), at = doc && params.position ? doc.file.offsetAt(params.position) : 0;
    const check = (to: Doc) => say({ method: "textDocument/publishDiagnostics", params: { uri: to.uri, diagnostics: to.problems() } });
    switch (method) {
      case "initialize": return answer({ capabilities: abilities, serverInfo: { name: "acorn", version } }); case "textDocument/didOpen": { const next = new Doc(uri); docs.set(uri, next); next.set(params.textDocument.text); return check(next); }
      case "textDocument/didChange": if (doc) { for (const { range, text } of params.contentChanges) doc.set(range ? doc.text.slice(0, doc.file.offsetAt(range.start)) + text + doc.text.slice(doc.file.offsetAt(range.end)) : text); check(doc); } return; case "textDocument/didClose": docs.delete(uri); return;
      case "textDocument/completion": return answer(doc?.complete(at)); case "completionItem/resolve": return answer({ ...params, documentation: { kind: "markdown", value: [params.detail && `\`${params.detail}\``, params.note].filter(Boolean).join("\n\n") } });
      case "textDocument/hover": return answer(doc?.hover(at)); case "textDocument/signatureHelp": return answer(doc?.help(at)); case "textDocument/documentHighlight": return answer(doc?.marks(at)); case "textDocument/documentSymbol": return answer(doc?.symbols()); default: if (id !== undefined) answer(null);
    }
  } });
}
