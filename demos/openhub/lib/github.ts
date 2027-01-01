// Answers for the project's lib/github.ts, which asks GitHub: the same calls, over the made-up repository in ../sample.ts.
import { BRANCH, kinder, main, TAG, type Commit } from "../sample";
import { diffLines } from "../project/lib/source";
import type { BlameRange, FileCommit } from "../project/lib/history";

export class GitHubError extends Error { constructor(message: string, readonly status: number, readonly kind: "not_found" | "rate_limited" | "upstream") { super(message); } }
const missing = () => new GitHubError("Not found on GitHub.", 404, "not_found");
export const MAX_REFS = 100;
export const HISTORY_PAGE = 30;
const DAY = 86_400_000;
const when = (commit: Commit) => new Date(Date.now() - commit.daysAgo * DAY).toISOString();

const summary = (owner: string, name: string, description: string, stars: number, language: string, topics: string[], days: number) => ({ owner, name, fullName: `${owner}/${name}`, description, stars, forks: Math.round(stars / 14), language, topics, license: "MIT", defaultBranch: "main", pushedAt: new Date(Date.now() - days * DAY).toISOString(), homepage: null, ownerAvatar: "", archived: false, fork: false });
export type RepoSummary = ReturnType<typeof summary>;
const tidepool = summary("ada", "tidepool", "Works out when the tide is low enough to walk to the rock pools.", 1284, "TypeScript", ["tides", "sea"], 2);
/** The others are names in a list; only tidepool has files. */
const others = [summary("kojo", "drumline", "A step sequencer that fits in one file.", 640, "TypeScript", [], 1), summary("mina", "fern", "Draws plants from a handful of rules.", 412, "Python", [], 3), summary("tunde", "postcard", "Sends a picture to a small printer across the room.", 188, "Go", [], 4)];

/** Every commit that leads to one, oldest first. */
function upTo(sha: string): Commit[] { if (sha === kinder.sha) return [...main, kinder]; const at = main.findIndex((commit) => commit.sha === sha); if (at < 0) throw missing(); return main.slice(0, at + 1); }
const filesAt = (sha: string) => upTo(sha).at(-1)!.files;

export async function getRepo(owner: string, repo: string): Promise<RepoSummary> { if (`${owner}/${repo}`.toLowerCase() !== "ada/tidepool") throw missing(); return tidepool; }
export async function resolveCommit(owner: string, repo: string, ref: string): Promise<string> {
  await getRepo(owner, repo);
  if (ref === "main" || ref === "HEAD") return main.at(-1)!.sha;
  if (ref === BRANCH) return kinder.sha;
  if (ref === TAG.name) return TAG.sha;
  const found = ref.length >= 7 && [...main, kinder].find((commit) => commit.sha.startsWith(ref.toLowerCase()));
  if (!found) throw missing();
  return found.sha;
}
export type TreeEntry = { name: string; path: string; type: "dir" | "file" | "symlink" | "submodule"; size: number };
export type FileContent = { path: string; size: number; text: string | null; reason: "binary" | "too_large" | null };
export async function getContents(owner: string, repo: string, sha: string, path: string): Promise<{ kind: "dir"; entries: TreeEntry[] } | { kind: "file"; file: FileContent }> {
  await getRepo(owner, repo);
  const files = filesAt(sha);
  if (path in files) return { kind: "file", file: { path, size: new Blob([files[path]!]).size, text: files[path]!, reason: null } };
  const start = path ? `${path}/` : "";
  const entries = new Map<string, TreeEntry>();
  for (const [file, text] of Object.entries(files)) {
    if (!file.startsWith(start)) continue;
    const [name, ...rest] = file.slice(start.length).split("/");
    entries.set(name!, { name: name!, path: start + name, type: rest.length ? "dir" : "file", size: rest.length ? 0 : text.length });
  }
  if (!entries.size) throw missing();
  return { kind: "dir", entries: [...entries.values()].sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1)) };
}
export async function getReadme(_owner: string, _repo: string, sha: string, dir: string) { const path = dir ? `${dir}/README.md` : "README.md"; const text = filesAt(sha)[path]; return text ? { path, text } : null; }
export async function getRefs(owner: string, repo: string) { await getRepo(owner, repo); return { branches: ["main", BRANCH], tags: [TAG.name] }; }
export async function suggestRepos(input: string) { const typed = input.toLowerCase().trim(); return [tidepool].filter((repo) => repo.fullName.includes(typed)); }
export async function trendingRepos(limit = 10) { return [tidepool, ...others].slice(0, limit); }
export async function getFileList(_owner: string, _repo: string, sha: string) { return { paths: Object.keys(filesAt(sha)).sort(), truncated: false }; }

/** A file's change as GitHub writes it: hunks with three lines around each change. */
function patchOf(before: string, after: string) {
  const lines = (text: string) => text.replace(/\n$/, "");
  const all = before ? diffLines(lines(before), lines(after)) : lines(after).split("\n").map((text) => ({ kind: "add" as const, text }));
  const near = all.map((_, at) => all.slice(Math.max(0, at - 3), at + 4).some((line) => line.kind === "add" || line.kind === "del"));
  const out: string[] = []; let [a, b] = [1, 1];
  for (let at = 0; at < all.length; ) {
    if (!near[at]) { a += 1; b += 1; at += 1; continue; }
    const [a0, b0] = [a, b]; const body: string[] = [];
    for (; at < all.length && near[at]; at += 1) { const line = all[at]!; if (line.kind !== "add") a += 1; if (line.kind !== "del") b += 1; body.push((line.kind === "add" ? "+" : line.kind === "del" ? "-" : " ") + line.text); }
    out.push(`@@ -${a - a0 ? a0 : 0},${a - a0} +${b0},${b - b0} @@`, ...body);
  }
  const count = (kind: string) => all.filter((line) => line.kind === kind).length;
  return { patch: out.join("\n"), additions: count("add"), deletions: count("del") };
}
export async function getChange(owner: string, repo: string, base: string | null, head: string, fork: { owner: string; repo: string } | null = null) {
  if (fork) throw missing();
  const headSha = await resolveCommit(owner, repo, head);
  const baseSha = base ? await resolveCommit(owner, repo, base) : null;
  const before = baseSha ? filesAt(baseSha) : (upTo(headSha).at(-2)?.files ?? {});
  const after = filesAt(headSha);
  const names = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((name) => before[name] !== after[name]).sort();
  return { repo: tidepool, baseSha, headSha, fork: null, files: names.map((filename) => ({ filename, ...patchOf(before[filename] ?? "", after[filename] ?? "") })) };
}
const asCommit = (commit: Commit): FileCommit => ({ sha: commit.sha, headline: commit.message, date: when(commit), author: { login: commit.by, name: null, avatarUrl: null } });
export async function getFileHistory(_owner: string, _repo: string, sha: string, path: string) { const all = upTo(sha); return { commits: all.filter((commit, at) => commit.files[path] !== undefined && commit.files[path] !== all[at - 1]?.files[path]).map(asCommit).reverse(), more: false }; }
export async function getBlame(_owner: string, _repo: string, sha: string, path: string): Promise<BlameRange[]> {
  let lines: { text: string; commit: Commit }[] = [];
  for (const commit of upTo(sha)) {
    const text = commit.files[path]?.replace(/\n$/, ""); if (text === undefined) continue;
    let at = 0; const next: typeof lines = [];
    for (const line of lines.length ? diffLines(lines.map((one) => one.text).join("\n"), text) : text.split("\n").map((one) => ({ kind: "add", text: one }))) { if (line.kind === "add") next.push({ text: line.text, commit }); else { if (line.kind !== "del") next.push(lines[at]!); at += 1; } }
    lines = next;
  }
  const ranges: BlameRange[] = [];
  lines.forEach(({ commit }, at) => { const last = ranges.at(-1); if (last?.commit.sha === commit.sha) last.end = at + 1; else ranges.push({ start: at + 1, end: at + 1, commit: asCommit(commit) }); });
  return ranges;
}
export function githubErrorResponse(error: unknown): Response { return Response.json({ error: error instanceof GitHubError ? error.message : "Something went wrong." }, { status: error instanceof GitHubError && error.kind === "not_found" ? 404 : 502 }); }
