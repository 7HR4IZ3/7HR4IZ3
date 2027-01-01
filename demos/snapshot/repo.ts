import type { MergeSessionRecord } from "./project/core/domain/merge";
import type { ReviewRecord } from "./project/core/domain/review";
import { SnapshotError } from "./project/core/domain/errors";

/** A made-up repository, kept in memory. It answers the questions Snapshot's commands ask of Git and of its own records. */
type Files = Record<string, string>;
type Work = { file: string; to: string }[];
type Space = { workspaceId: string; workspacePath: string; workspaceBranch: string; backend: string; status: string; createdAt: string; agentId: string | null; label: string; base: Files; files: Files; baseCommit: string; head: string; review: string; work: Work };

const PROJECT = "/home/you/snake";
const sha = (seed: string) => { let a = 0x811c9dc5; let out = ""; for (let round = 0; round < 5; round += 1) { for (const letter of seed + round) a = Math.imul(a ^ letter.charCodeAt(0), 0x01000193) >>> 0; out += a.toString(16).padStart(8, "0"); } return out; };
const first: Files = {
  "src/board.ts": "export const size = 16;\nexport const speed = 140;\nexport const wrap = false;\n\nexport function inside(x: number, y: number) {\n  return x >= 0 && y >= 0 && x < size && y < size;\n}\n",
  "src/score.ts": "let score = 0;\n\nexport function eat() {\n  score += 1;\n  return score;\n}\n",
  "README.md": "# snake\n\nArrow keys to move.\n",
};
/** What each agent does in its own copy. */
const JOBS: Record<string, Work> = {
  "agent-a": [
    { file: "src/board.ts", to: "export const size = 20;\nexport const speed = 140;\nexport const wrap = true;\n\nexport function inside(x: number, y: number) {\n  return wrap || (x >= 0 && y >= 0 && x < size && y < size);\n}\n" },
    { file: "README.md", to: "# snake\n\nArrow keys to move. Walls let you through.\n" },
  ],
  "agent-b": [
    { file: "src/score.ts", to: "let score = 0;\nlet best = 0;\n\nexport function eat(bonus = 1) {\n  score += bonus;\n  best = Math.max(best, score);\n  return { score, best };\n}\n" },
    { file: "src/sound.ts", to: "const audio = new AudioContext();\n\nexport function chirp(pitch = 660) {\n  const note = audio.createOscillator();\n  note.frequency.value = pitch;\n  note.connect(audio.destination);\n  note.start();\n  note.stop(audio.currentTime + 0.06);\n}\n" },
  ],
};

/** The shortest edit between two files, as a unified diff. */
export function patch(path: string, before: string | undefined, after: string) {
  const a = before === undefined ? [] : before.split("\n").slice(0, -1);
  const b = after.split("\n").slice(0, -1);
  const long = a.map(() => b.map(() => 0));
  const at = (i: number, j: number) => long[i]?.[j] ?? 0;
  for (let i = a.length - 1; i >= 0; i -= 1) for (let j = b.length - 1; j >= 0; j -= 1) long[i][j] = a[i] === b[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1));
  const out: string[] = [];
  let i = 0; let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { out.push(` ${a[i]}`); i += 1; j += 1; } else if (i < a.length && (j >= b.length || at(i + 1, j) >= at(i, j + 1))) { out.push(`-${a[i]}`); i += 1; } else { out.push(`+${b[j]}`); j += 1; }
  }
  const hunk = `@@ -${a.length ? 1 : 0},${a.length} +1,${b.length} @@\n${out.join("\n")}`;
  const old = before === undefined ? "new file mode 100644\n" : "";
  return { head: `diff --git a/${path} b/${path}\n${old}--- ${before === undefined ? "/dev/null" : `a/${path}`}\n+++ b/${path}`, hunk, added: out.filter((line) => line[0] === "+").length, removed: out.filter((line) => line[0] === "-").length };
}

export class Repo {
  files: Files = { ...first };
  head = sha("first");
  made = false;
  spaces: Space[] = [];
  sessions: MergeSessionRecord[] = [];
  private count = 0;
  private id(kind: string) { this.count += 1; return `${kind}_${sha(kind + this.count).slice(0, 10)}`; }
  find(ref: string, cwd = PROJECT) {
    const path = new URL(ref, `file://${cwd}/`).pathname;
    const space = this.spaces.find((one) => one.workspaceId === ref || one.workspacePath === path);
    if (!space) throw new SnapshotError("ERR_WORKSPACE_NOT_FOUND", `workspace not found: ${ref}`);
    return space;
  }
  changes(space: Space) { return Object.keys(space.files).filter((path) => space.files[path] !== space.base[path]).sort().map((path) => ({ status: path in space.base ? "M" : "A", path })); }
  /** One stroke of an agent's work in its own copy. Returns false when everyone is done. */
  work() { const space = this.spaces.find((one) => one.status === "active" && one.work.length); const job = space?.work.shift(); if (!space || !job) return false; space.files[job.file] = job.to; space.head = sha(space.head + job.file); return true; }

  workspaceService = {
    init: () => { const created = !this.made; this.made = true; return { created, projectPath: PROJECT, configPath: `${PROJECT}/.snapshot/config.json` }; },
    spawn: ({ workspacePath, label, agentId, backend }: { workspacePath: string; label?: string; agentId?: string; backend?: string }) => {
      if (!this.made) throw new SnapshotError("ERR_NOT_INITIALIZED", "snapshot is not initialized for this project");
      const path = new URL(workspacePath, `file://${PROJECT}/`).pathname;
      if (this.spaces.some((one) => one.workspacePath === path)) throw new SnapshotError("ERR_WORKSPACE_EXISTS", `workspace path already exists: ${path}`);
      const workspaceId = this.id("ws");
      const name = label ?? path.split("/").pop()!;
      const space: Space = { workspaceId, workspacePath: path, workspaceBranch: `snapshot/${name}`, backend: backend && backend !== "auto" ? backend : "worktree", status: "active", createdAt: new Date().toISOString(), agentId: agentId ?? null, label: name, base: { ...this.files }, files: { ...this.files }, baseCommit: this.head, head: this.head, review: "unreviewed", work: [...(JOBS[name] ?? JOBS["agent-a"])] };
      this.spaces.push(space);
      return space;
    },
    list: () => this.spaces.map((space) => ({ ...space, changedFiles: this.changes(space).length })),
    status: (ref: string) => { const space = this.find(ref); return { record: space, headSha: space.head, reviewStatus: space.review, changes: this.changes(space) }; },
    diff: (ref: string, _: string, mode: string) => {
      const space = this.find(ref);
      const changes = this.changes(space);
      if (mode === "name-only") return { record: space, output: changes };
      const all = changes.map(({ path }) => ({ path, ...patch(path, space.base[path], space.files[path]) }));
      if (mode === "patch") return { record: space, output: all.map((one) => `${one.head}\n${one.hunk}`).join("\n") };
      const wide = Math.max(0, ...all.map((one) => one.path.length));
      const sum = (key: "added" | "removed") => all.reduce((total, one) => total + one[key], 0);
      return { record: space, output: [...all.map((one) => ` ${one.path.padEnd(wide)} | ${one.added + one.removed} ${"+".repeat(one.added)}${"-".repeat(one.removed)}`), ` ${all.length} files changed, ${sum("added")} insertions(+), ${sum("removed")} deletions(-)`].join("\n") };
    },
  };
  /** Only files that were approved go in, as it is in the project when a review rejects some. */
  reviewed(space: Space, decisions: { path: string; decision: string }[]) {
    const overall = decisions.some((one) => one.decision === "rejected") ? "rejected" : decisions.every((one) => one.decision === "approved") ? "approved" : "in_review";
    space.review = overall;
    return { reviewId: this.id("review"), overallDecision: overall } as unknown as ReviewRecord;
  }
  mergeService = {
    merge: ({ workspaceRef }: { workspaceRef: string }) => {
      const space = this.find(workspaceRef);
      const start = this.head;
      const changes = this.changes(space);
      const clash = changes.some(({ path }) => this.files[path] !== space.base[path]);
      if (space.status !== "active") throw new SnapshotError("ERR_WORKSPACE_NOT_ACTIVE", `workspace is ${space.status}`);
      if (!clash) { for (const { path } of changes) this.files[path] = space.files[path]; this.head = sha(this.head + space.workspaceId); space.status = "merged"; }
      const now = new Date().toISOString();
      const session = { version: 1, mergeSessionId: this.id("merge"), mode: "single", projectPath: PROJECT, targetBranch: "main", targetStartSha: start, targetEndSha: this.head, prefer: "none", startedAt: now, finishedAt: now, entries: [{ workspaceId: space.workspaceId, workspaceBranch: space.workspaceBranch, result: clash ? "conflict" : "merged", mergeCommitSha: clash ? null : this.head, autoResolvedTextConflicts: 0, unresolvedConflicts: [], artifactPath: null }] } as MergeSessionRecord;
      this.sessions.push(session);
      return session;
    },
  };
  backendService = {
    inspect: () => ({
      host: { platform: "linux", worktree: { available: true, reason: "git worktree is available" }, apfsCow: { available: false, reason: "APFS CoW clone is macOS-only" }, overlay: { available: false, reason: "overlay mounts require elevated Linux mount privileges" } },
      project: { path: PROJECT, isGitRepo: true, isSnapshotInitialized: this.made, defaultBackend: "worktree", workspaceCounts: {} },
    }),
  };
}
export const project = PROJECT;
