// The project colours code with Shiki (github-light and github-dark-dimmed) on its server. This gives the same kind of answer, in the same colours, for the languages in the sample.
const PAINT: Record<string, [string, string]> = { text: ["#24292e", "#adbac7"], keyword: ["#d73a49", "#f47067"], string: ["#032f62", "#96d0ff"], comment: ["#6a737d", "#768390"], constant: ["#005cc5", "#6cb6ff"], call: ["#6f42c1", "#dcbdfb"], name: ["#e36209", "#f69d50"], heading: ["#005cc5", "#316dca"], tag: ["#22863a", "#8ddb8c"] };
type Rule = [RegExp, string | ((found: RegExpExecArray) => [string, string][])];
const ts: Rule[] = [
  [/\/\/.*|\/\*[\s\S]*?\*\//y, "comment"], [/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`/y, "string"],
  [/\b(?:type|interface)\s+([A-Za-z_$][\w$]*)/y, (found) => [[found[0].slice(0, -found[1]!.length), "keyword"], [found[1]!, "call"]]],
  [/\b(?:import|export|from|const|let|var|function|return|if|else|for|while|do|of|in|new|await|async|class|extends|throw|try|catch|typeof|as|default|switch|case|break|continue|yield)\b/y, "keyword"],
  [/\b(?:string|number|boolean|void|unknown|true|false|null|undefined)\b|\b\d[\d_.]*\b|\b[A-Z][A-Z0-9_]{2,}\b/y, "constant"],
  [/[A-Za-z_$][\w$]*(?=\s*\()/y, "call"], [/[A-Z][\w$]*/y, "call"], [/[A-Za-z_$][\w$]*/y, "text"], [/=>|[-+*/%=<>!&|?:^~]+/y, "keyword"],
];
const py: Rule[] = [
  [/#.*/y, "comment"], [/[frbu]{0,2}"""[\s\S]*?"""/y, "string"], [/[frbu]{0,2}"(?:\\.|[^"\\\n])*"/y, "string"], [/@\w+/y, "call"],
  [/\b(def|class)(\s+)(\w+)/y, (found) => [[found[1]! + found[2]!, "keyword"], [found[3]!, "call"]]],
  [/\b(?:import|from|as|def|class|return|yield|for|in|if|not|and|or|else|elif|try|except|raise|with|lambda|continue|pass|while|is)\b/y, "keyword"],
  [/\b(?:str|float|int|sorted|map|enumerate|main|None|True|False|ValueError|SystemExit|__name__)\b|\b\d[\d_.]*\b/y, "constant"], [/[A-Za-z_]\w*/y, "text"], [/[-+*/%=<>!|]+/y, "keyword"],
];
const json: Rule[] = [[/"(?:\\.|[^"\\])*"(?=\s*:)/y, "constant"], [/"(?:\\.|[^"\\])*"/y, "string"], [/\b(?:true|false|null|\d[\d.]*)\b/y, "constant"]];
const markdown: Rule[] = [[/^#{1,4} .*/my, "heading"], [/```[\s\S]*?```/y, "constant"], [/`[^`\n]+`/y, "constant"], [/^(?:\d+\.|-) /my, "name"]];
const RULES: Record<string, Rule[]> = { typescript: ts, tsx: ts, javascript: ts, jsx: ts, python: py, json, markdown };
const safe = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function lines(code: string, language: string): string[] {
  const rules = RULES[language]; const out: string[] = [""];
  const put = (text: string, kind: string) => text.split("\n").forEach((part, at) => { if (at) out.push(""); if (part) out[out.length - 1] += `<span style="--shiki-light:${PAINT[kind]![0]};--shiki-dark:${PAINT[kind]![1]}">${safe(part)}</span>`; });
  let plain = ""; const flush = () => { if (plain) put(plain, "text"); plain = ""; };
  for (let at = 0; at < code.length; ) {
    let hit = false;
    for (const [rule, kind] of rules ?? []) { rule.lastIndex = at; const found = rule.exec(code); if (!found || !found[0]) continue; if (kind === "text") plain += found[0]; else { flush(); if (typeof kind === "string") put(found[0], kind); else kind(found).forEach(([text, one]) => put(text, one)); } at += found[0].length; hit = true; break; }
    if (!hit) { plain += code[at]; at += 1; }
  }
  flush();
  return out;
}
const page = (code: string, language: string, numbered: boolean) => `<pre class="shiki" tabindex="-1"><code>${lines(code.replace(/\r\n?/g, "\n").replace(/\n$/, ""), language).map((line, at) => `<span class="line"${numbered ? ` data-line="${at + 1}"` : ""}>${line}</span>`).join("\n")}</code></pre>`;
export const highlightFile = async (code: string, language: string) => page(code, language, true);
export const highlightSnippet = async (code: string, language: string) => page(code, language, false);
