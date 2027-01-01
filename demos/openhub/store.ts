// The demo's backend: made-up people and posts kept in memory, answering the calls the project sends to Convex. Published code is cut from the
// sample repository at its commit with the project's own functions, never taken from the form, as its server does.
import { languageFromPath, languageTag, normalizeProposal, patchRows, postTagsFrom, slicePatch, sliceLines, type LineRange } from "./project/lib/source";
import { getChange, getContents } from "./lib/github";
import { kinder, main } from "./sample";
import { ConvexError } from "./parts/convex";

const HOUR = 3_600_000; const start = Date.now();
type User = { _id: string; login: string; name: string; avatarUrl: null; joinedAt: number; bio: string };
const person = (login: string, name: string, bio: string, days: number): User => ({ _id: `user-${login}`, login, name, avatarUrl: null, joinedAt: start - days * 24 * HOUR, bio });
const people = [person("you", "You", "", 2), person("ada", "Ada", "Looks after tidepool. Lives a short walk from low water.", 210), person("kojo", "Kojo", "Drum machines and other small clocks.", 190), person("mina", "Mina", "Reads code with a pencil.", 120), person("tunde", "Tunde", "Writes parsers for things nobody else will parse.", 64)];
const me = people[0]!; const by = (login: string) => people.find((one) => one.login === login)!;
const publicUser = ({ bio: _bio, ...user }: User) => user;

type Source = { kind: "lines"; provider: "github"; owner: string; repo: string; commitSha: string; ref: string | null; path: string; startLine: number; endLine: number; language: string; code: string; license: string; proposed?: string; ranges?: LineRange[] };
type Anchor = { sourceIndex: number; startLine: number; endLine: number };
type Kind = "like" | "til" | "bug" | "clean" | "wow";
type Post = { _id: string; createdAt: number; author: User; body: string; sources: Source[]; diff: Record<string, unknown> | null; original: unknown; poll: Poll | null; images: { url: string; durationMs: number | null }[]; replyToId: string | null; quoteOfId: string | null; question: boolean; acceptedReplyId: string | null; anchor: Anchor | null; counts: Record<Kind, number>; reposts: number; mine: Kind | null; saved: boolean; reposted: boolean; editedAt: number | null; edits: { body: string; at: number }[]; thread: number | null; rootId: string | null; pinned: boolean };
type Poll = { options: { text: string; votes: number; source: null }[]; endsAt: number; vote: number | null };
const posts: Post[] = []; const follows = new Set(["user-ada"]); const repoFollows = new Set(["ada/tidepool"]); const tagFollows = new Set<string>(); const skipped = new Set<string>(); let unread = 2; let read = false;
const notes: Record<string, unknown>[] = [];
let counter = 0;

let count = 0; const ears = new Set<() => void>();
export const version = () => count;
export const listen = (ear: () => void) => { ears.add(ear); return () => void ears.delete(ear); };
const changed = () => { count += 1; ears.forEach((ear) => ear()); };
const pictures = new Map<string, string>();
/** Pictures and videos added to a post stay in the page. */
export const uploads = { keep(file: Blob) { const id = `file-${pictures.size + 1}`; pictures.set(id, URL.createObjectURL(file)); return id; } };
/** Called with each post the visitor publishes. */
export const hooks = { published: () => {}, suggested: () => {} };

function add(post: Partial<Post> & { body: string; author: User }): Post {
  counter += 1;
  const full: Post = { _id: `p${counter}`, createdAt: Date.now(), sources: [], diff: null, original: null, poll: null, images: [], replyToId: null, quoteOfId: null, question: false, acceptedReplyId: null, anchor: null, counts: { like: 0, til: 0, bug: 0, clean: 0, wow: 0 }, reposts: 0, mine: null, saved: false, reposted: false, editedAt: null, edits: [], thread: null, rootId: null, pinned: false, ...post };
  posts.push(full); return full;
}
const find = (id: unknown) => posts.find((post) => post._id === id) ?? null;

/** Cuts lines from the repository at a commit. */
async function cut({ owner, repo, commitSha, ref, path, startLine, endLine, ranges, proposed }: Record<string, never> & { ranges?: LineRange[]; proposed?: string; startLine: number; endLine: number }): Promise<Source> {
  const found = await getContents(owner, repo, commitSha, path).catch(() => null);
  if (found?.kind !== "file") throw new ConvexError("That file isn't in the repository at this commit.");
  const parts = (ranges ?? [{ start: startLine, end: endLine }]).map((range) => sliceLines(found.file.text!, range));
  if (parts.some((part) => part === null)) throw new ConvexError("Those lines don't exist in this file.");
  const code = parts.join("\n"); const next = proposed === undefined ? undefined : normalizeProposal(proposed);
  return { kind: "lines", provider: "github", owner, repo, commitSha, ref: ref ?? null, path, startLine, endLine, language: languageFromPath(path), code, license: "MIT", ...(ranges && ranges.length > 1 ? { ranges } : {}), ...(next !== undefined && next !== code ? { proposed: next } : {}) };
}
async function change({ owner, repo, baseSha, headSha, path, section }: Record<string, never> & { section?: LineRange }) {
  const loaded = await getChange(owner, repo, baseSha, headSha); const file = loaded.files.find((one) => one.filename === path);
  if (!file) throw new ConvexError("That file isn't part of this change.");
  const patch = section ? slicePatch(file.patch, section) : file.patch; const text = typeof patch === "string" ? patch : (patch as { patch: string } | null)?.patch ?? file.patch;
  const rows = patchRows(text);
  return { provider: "github", owner, repo, baseSha: loaded.baseSha, headSha, path, patch: text, additions: rows.filter((row) => row.kind === "add").length, deletions: rows.filter((row) => row.kind === "del").length, license: "MIT", ...(section ? { section } : {}) };
}

/* ---------- what a page gets ---------- */
const tagsOf = (post: Post) => postTagsFrom([...new Set([...post.sources.map((one) => one.language), ...(post.diff ? [languageFromPath(String(post.diff.path))] : [])])].map(languageTag), post.body);
const aboutRepo = (post: Post) => { const one = post.sources[0] ?? (post.diff as { owner: string; repo: string } | null); return one ? `${one.owner}/${one.repo}` : null; };
const roles: Record<string, string> = { ada: "owner", mina: "contributor" };
function view(post: Post) {
  const replies = posts.filter((one) => one.replyToId === post._id && one.thread === null); const parent = find(post.replyToId); const quoted = find(post.quoteOfId);
  const counts = { ...post.counts }; if (post.mine) counts[post.mine] += 1;
  const anchors = new Map<string, Anchor & { count: number }>();
  for (const { anchor } of replies) if (anchor) { const key = `${anchor.sourceIndex}-${anchor.startLine}-${anchor.endLine}`; anchors.set(key, { ...anchor, count: (anchors.get(key)?.count ?? 0) + 1 }); }
  const at = post.anchor && parent?.sources[post.anchor.sourceIndex];
  const mine = post.author === me; const repo = aboutRepo(post);
  return {
    _id: post._id, createdAt: post.createdAt, body: post.body, sources: post.sources, isReply: !!post.replyToId && post.thread === null, replyToId: post.replyToId, rootId: post.rootId, replyToLogin: parent?.author.login ?? null,
    reactionCounts: counts, reactionTotal: Object.values(counts).reduce((sum, n) => sum + n, 0), replyCount: replies.length, repostCount: post.reposts + (post.reposted ? 1 : 0), quoteCount: posts.filter((one) => one.quoteOfId === post._id).length,
    threadIndex: post.thread, threadCount: posts.filter((one) => one.rootId === post._id && one.thread !== null).length, question: post.question, acceptedReplyId: post.acceptedReplyId, anchor: post.anchor,
    anchorExcerpt: at ? { path: at.path, language: at.language, startLine: post.anchor!.startLine, code: at.code.split("\n").slice(post.anchor!.startLine - at.startLine, post.anchor!.endLine - at.startLine + 1).join("\n") } : null,
    anchorCounts: [...anchors.values()], quoted: post.quoteOfId ? (quoted ? { available: true, _id: quoted._id, createdAt: quoted.createdAt, body: quoted.body, sources: quoted.sources, author: publicUser(quoted.author), isReply: !!quoted.replyToId } : { available: false }) : null,
    author: publicUser(post.author), authorRole: repo && roles[post.author.login] ? { role: roles[post.author.login], repo } : null, viewerReaction: post.mine, viewerBookmarked: post.saved, viewerReposted: post.reposted, held: false, viewerIsAuthor: mine, pinned: post.pinned, editedAt: post.editedAt,
    diff: post.diff, original: post.original, images: post.images, removed: null,
    poll: post.poll && { options: post.poll.options.map((option, n) => ({ text: option.text, source: null, votes: mine || post.poll!.vote !== null ? option.votes + (post.poll!.vote === n ? 1 : 0) : null })), total: post.poll.options.reduce((sum, option) => sum + option.votes, 0) + (post.poll.vote === null ? 0 : 1), closesAt: post.poll.endsAt, closed: false, viewerVote: post.poll.vote },
  };
}
const top = () => posts.filter((post) => !post.replyToId).sort((a, b) => b.createdAt - a.createdAt);
const muted = new Set<string>(); const heard = () => top().filter((post) => !muted.has(post.author._id));
const list = (some: Post[]) => some.map(view);
const score = (post: Post) => Object.values(post.counts).reduce((sum, n) => sum + n, 0);
const entry = (user: User, number: number | null) => ({ user: publicUser(user), posts: number, role: roles[user.login] ?? null, viewerFollows: follows.has(user._id), isViewer: user === me });
const writers = (some: Post[]) => people.map((user) => entry(user, some.filter((post) => post.author === user).length)).filter((one) => one.posts).sort((a, b) => b.posts! - a.posts!);
type Args = Record<string, never>;
const repoPosts = ({ owner, repo }: Args) => top().filter((post) => aboutRepo(post) === `${owner}/${repo}`);
const tagged = ({ tag }: Args) => top().filter((post) => tagsOf(post).includes(tag));

async function write({ body, sources = [], diff = null, original = null, poll = null, replyToId = null, quoteOfId = null, question = false, anchor = null, thread = null, rootId = null, images = [] }: Record<string, never> & { sources?: never[]; images?: { storageId: string; durationMs?: number }[] }) {
  const text = String(body ?? "").trim(); if (!text) throw new ConvexError("Post can't be empty.");
  const options = poll as { options: string[]; duration: number } | null;
  return add({ author: me, body: text, sources: await Promise.all(sources.map(cut)), diff: diff ? await change(diff) : null, original, replyToId, quoteOfId, question, anchor, thread, rootId, images: images.map((one) => ({ url: pictures.get(one.storageId)!, durationMs: one.durationMs ?? null })), poll: options ? { options: options.options.map((option) => ({ text: option, votes: 0, source: null })), endsAt: Date.now() + options.duration, vote: null } : null });
}
const published = (post: Post) => { changed(); if (post.sources.some((source) => source.proposed !== undefined)) hooks.suggested(); else hooks.published(); return post._id; };
const flip = (set: Set<string>, key: string, on: boolean) => { if (on) set.add(key); else set.delete(key); changed(); return null; };

const calls: Record<string, (args: Args) => unknown> = {
  "users.viewer": () => ({ ...publicUser(me), role: "user", suspended: false }),
  "users.profile": ({ login }) => { const user = people.find((one) => one.login === login); return user ? { user: publicUser(user), followerCount: { you: 1, ada: 318, kojo: 204, mina: 167, tunde: 58 }[user.login]! + (follows.has(user._id) ? 1 : 0), followingCount: user === me ? follows.size : 24, collectionCount: 0, bio: user.bio || null, website: null, likesPublic: false, showLanguages: false, pinned: null, viewerFollows: follows.has(user._id), followsViewer: user.login === "mina", isViewer: user === me, viewerBlocks: false, blocksViewer: false, viewerMutes: false } : null; },
  "notifications.unreadCount": () => unread, "notifications.list": ({ mentions }) => (mentions ? [] : notes.map((one) => ({ ...one, read }))), "notifications.markAllRead": () => { if (unread) { unread = 0; changed(); } return null; },
  "feeds.forYou": () => ({ posts: list(heard()), hasMore: false }),
  "feeds.following": () => heard().flatMap((post) => (post.author === me || follows.has(post.author._id) ? [{ post: view(post), reason: "author", actorLogin: null, repo: null, tag: null }] : repoFollows.has(aboutRepo(post) ?? "") ? [{ post: view(post), reason: "repo", actorLogin: null, repo: aboutRepo(post), tag: null }] : [])),
  "posts.get": ({ postId }) => { const post = find(postId); return post && view(post); }, "posts.feed": () => list(top()),
  "posts.thread": ({ postId }) => list(posts.filter((post) => post.rootId === postId && post.thread !== null)),
  "posts.ancestors": ({ postId }) => { const chain: Post[] = []; for (let post = find(find(postId)?.replyToId); post; post = find(post.replyToId)) chain.unshift(post); return { posts: list(chain), more: false }; },
  "posts.replies": ({ postId }) => list(posts.filter((post) => post.replyToId === postId && post.thread === null)),
  "posts.repliesAt": ({ postId, anchor }) => list(posts.filter((post) => post.replyToId === postId && JSON.stringify(post.anchor) === JSON.stringify(anchor))),
  "search.posts": ({ q }) => { const words = String(q).toLowerCase().split(/\s+/).filter(Boolean); return list(posts.filter((post) => { const text = [post.body, post.author.login, ...post.sources.flatMap((one) => [one.code, one.path, one.repo])].join(" ").toLowerCase(); return words.every((word) => text.includes(word)); }).reverse()); },
  "posts.byRepo": (args) => list(repoPosts(args)), "posts.questionsByRepo": (args) => list(repoPosts(args).filter((post) => post.question)), "posts.topByRepo": (args) => list(repoPosts(args).sort((a, b) => score(b) - score(a))),
  "posts.byAuthor": ({ authorId }) => list(top().filter((post) => post.author._id === authorId)), "posts.repliesByAuthor": ({ authorId }) => list(posts.filter((post) => post.replyToId && post.author._id === authorId).reverse()),
  "posts.quotes": ({ postId }) => list(top().filter((post) => post.quoteOfId === postId)), "posts.edits": ({ postId }) => find(postId)?.edits ?? [], "posts.liked": ({ userId }) => (userId === me._id ? list(posts.filter((post) => post.mine === "like").reverse()) : []),
  "social.bookmarks": () => list(posts.filter((post) => post.saved).reverse()), "bookmarks.folders": () => [], "bookmarks.inFolder": () => [], "bookmarks.folderOf": () => null, "polls.vote": ({ postId, option }) => { find(postId)!.poll!.vote = option; changed(); return null; },
  "tags.summary": (args) => ({ recent: tagged(args).length, capped: false }), "tags.posts": (args) => list(tagged(args)), "tags.top": (args) => list(tagged(args).sort((a, b) => score(b) - score(a))), "tags.repos": (args) => (tagged(args).length ? [{ owner: "ada", repo: "tidepool", posts: tagged(args).length }] : []), "tags.people": (args) => writers(tagged(args)),
  "tags.forPost": ({ postId }) => { const post = find(postId); return post ? tagsOf(post) : []; }, "tags.followStatus": ({ tag }) => ({ followerCount: 41 + (tagFollows.has(tag) ? 1 : 0), viewerFollows: tagFollows.has(tag) }), "tags.follow": ({ tag }) => flip(tagFollows, tag, true), "tags.unfollow": ({ tag }) => flip(tagFollows, tag, false),
  "codeRefs.forFile": ({ owner, repo, path, sha }) => {
    const about = top().concat(posts.filter((post) => post.replyToId)).map((post) => ({ post, here: post.sources.filter((one) => one.owner === owner && one.repo === repo && one.path === path) })).filter((one) => one.here.length);
    const marks = new Map<string, { startLine: number; endLine: number; postIds: string[] }>();
    const rows = about.map(({ post, here }) => { const ranges = here.flatMap((one) => (one.ranges ?? [{ start: one.startLine, end: one.endLine }]).map((range) => ({ startLine: range.start, endLine: range.end }))); const atCommit = here.some((one) => one.commitSha === sha); if (atCommit) for (const range of ranges) { const key = `${range.startLine}-${range.endLine}`; const mark = marks.get(key) ?? { ...range, postIds: [] }; mark.postIds.push(post._id); marks.set(key, mark); } return { post: view(post), atCommit, ranges }; });
    return { marks: [...marks.values()], posts: rows };
  },
  "repos.fileHeat": ({ owner, repo }) => { const heat = new Map<string, number>(); for (const post of posts) for (const one of [...post.sources, ...(post.diff ? [post.diff as unknown as Source] : [])]) if (`${one.owner}/${one.repo}` === `${owner}/${repo}`) heat.set(one.path, (heat.get(one.path) ?? 0) + 1); return [...heat].map(([path, number]) => ({ path, posts: number })); },
  "repos.status": ({ owner, repo }) => ({ followerCount: 86 + (repoFollows.has(`${owner}/${repo}`) ? 1 : 0), viewerFollows: repoFollows.has(`${owner}/${repo}`) }), "repos.follow": ({ owner, repo }) => flip(repoFollows, `${owner}/${repo}`, true), "repos.unfollow": ({ owner, repo }) => flip(repoFollows, `${owner}/${repo}`, false),
  "repos.people": (args) => writers(repoPosts(args)), "repos.followers": () => [by("mina"), by("tunde")].map((user) => entry(user, null)),
  "people.suggested": ({ limit }) => people.filter((user) => user !== me && !follows.has(user._id) && !skipped.has(user._id)).slice(0, limit).map((user) => ({ user: publicUser(user), followerCount: 100, reason: user.login === "mina" ? "Contributes to ada/tidepool" : "Posts about ada/tidepool" })), "people.dismiss": ({ userId }) => flip(skipped, userId, true),
  "mentions.suggest": ({ q }) => people.filter((user) => user !== me && user.login.startsWith(String(q).toLowerCase())).map((user) => ({ login: user.login, name: user.name, avatarUrl: null, group: "following", role: null })),
  "social.follow": ({ userId }) => flip(follows, userId, true), "social.unfollow": ({ userId }) => flip(follows, userId, false),
  "social.react": ({ postId, kind }) => { find(postId)!.mine = kind; changed(); return null; }, "social.setBookmark": ({ postId, saved }) => { find(postId)!.saved = saved; changed(); return null; }, "social.setRepost": ({ postId, reposted }) => { find(postId)!.reposted = reposted; changed(); return null; },
  "social.muteUser": ({ userId }) => { muted.add(String(userId)); changed(); return null; },
  "views.forPost": () => 0,
  "posts.createText": async (args) => published(await write(args)), "posts.publish": async (args) => published(await write(args)), "posts.reply": async ({ postId, ...args }) => published(await write({ ...args, replyToId: postId } as never)),
  "posts.publishThread": async ({ parts, quoteOfId, question }) => { const all = parts as never[]; const first = await write({ ...(all[0] as object), quoteOfId, question } as never); for (const [n, part] of all.slice(1).entries()) await write({ ...(part as object), replyToId: first._id, rootId: first._id, thread: n + 1 } as never); return published(first); },
  "posts.edit": ({ postId, body }) => { const post = find(postId)!; if (post.body !== body) { post.edits.push({ body: post.body, at: post.editedAt ?? post.createdAt }); post.body = body; post.editedAt = Date.now(); changed(); } return null; },
  "posts.remove": ({ postId }) => { for (const post of posts.filter((one) => one._id === postId || one.rootId === postId)) posts.splice(posts.indexOf(post), 1); changed(); return null; },
  "posts.acceptAnswer": ({ postId, replyId }) => { find(postId)!.acceptedReplyId = replyId; changed(); return null; },
  "users.pin": () => null, "media.uploadUrl": () => "/api/upload", "media.register": () => null, "gists.importGist": () => { throw new ConvexError("That gist isn't available here."); }, "drafts.save": () => "draft", "drafts.remove": () => null,
};
export const answer = (name: string, args: unknown): unknown => calls[name]?.(args as Args) ?? (name in calls ? null : undefined);

/* ---------- what people have already said ---------- */
const head = main.at(-1)!;
const where = (path: string, from: string, to: string, files = head) => { const lines = files.files[path]!.split("\n"); const startLine = lines.findIndex((line) => line.includes(from)) + 1; const endLine = lines.findIndex((line, at) => at + 1 >= startLine && line.includes(to)) + 1; if (!startLine || !endLine) throw new Error(`sample: ${from}`); return { owner: "ada", repo: "tidepool", commitSha: files.sha, ref: "main", path, startLine, endLine } as never; };
const ago = (hours: number) => start - hours * HOUR;
const counts = (like: number, til: number, bug = 0) => ({ like, til, bug, clean: 0, wow: 0 });
export async function seed() {
  const cosine = add({ author: by("ada"), createdAt: ago(31), counts: counts(64, 27), reposts: 9, body: "The whole sea, in one `reduce`. Each wave is a cosine with its own size and speed, and the tide is just all of them added up. #tides", sources: [await cut(where("src/tides.ts", "The height of the sea", "harbour.datum,", head))] });
  cosine.sources[0] = await cut({ ...(where("src/tides.ts", "/** The height of the sea", "/** Whether the water") as object), endLine: (cosine.sources[0]!.endLine + 2) } as never);
  const window = add({ author: by("tunde"), createdAt: ago(9), counts: counts(17, 11, 3), reposts: 2, body: "`edge` tests one minute at a time, so a wide window takes a few hundred steps. Going by five and then back by one lands on the same minute.", sources: [await cut({ ...(where("src/pools.ts", "let t = low.getTime();", "return new Date(t);") as object), proposed: "  let t = low.getTime();\n  while (height(harbour, new Date(t)) < POOLS) {\n    t += direction * 5 * MINUTE;\n  }\n  while (height(harbour, new Date(t)) >= POOLS) {\n    t -= direction * MINUTE;\n  }\n  return new Date(t + direction * MINUTE);" } as never)] });
  const turn = add({ author: by("kojo"), createdAt: ago(5), counts: counts(38, 22), reposts: 6, body: "My first version put every high on a whole step, so it walked the curve a minute at a time. @ada fits a parabola through three points instead. Now it takes steps ten times as big and lands closer.", diff: await change({ owner: "ada", repo: "tidepool", baseSha: null, headSha: main[3]!.sha, path: "src/extremes.ts" } as never) });
  const ask = add({ author: by("mina"), createdAt: ago(1.4), question: true, counts: counts(29, 14), reposts: 4, body: "Why divide by `2 * bend` here? I can see it finds the tip of the curve, but not where the two comes from.", sources: [await cut(where("src/extremes.ts", "// Three points make", "found.push"))] });
  const two = ask.sources[0]!.startLine + 2;
  const because = add({ author: by("ada"), createdAt: ago(1.1), replyToId: ask._id, counts: counts(21, 9), body: "`before - after` is twice the slope at the middle point, since those two are two steps apart. The two undoes that." });
  ask.acceptedReplyId = because._id;
  add({ author: by("kojo"), createdAt: ago(.8), replyToId: ask._id, anchor: { sourceIndex: 0, startLine: two, endLine: two }, counts: counts(6, 2), body: "Worth a note that `bend` can't be zero here. If it were, neither `high` nor `low` would be true." });
  add({ author: by("ada"), createdAt: ago(7), replyToId: window._id, counts: counts(5, 0), body: "I like it. Would you open it as a change? @mina is in the same function on `time-to-walk-back`." });
  add({ author: by("mina"), createdAt: ago(4), replyToId: turn._id, counts: counts(4, 1), body: "The test for this is lovely too: the same tide at two step sizes, and they agree to a few seconds." });
  add({ author: by("mina"), createdAt: ago(20), counts: counts(12, 3), reposts: 1, body: "`time-to-walk-back` closes each window twenty minutes early. I have run up that beach once and that was enough.", diff: await change({ owner: "ada", repo: "tidepool", baseSha: head.sha, headSha: kinder.sha, path: "src/pools.ts" } as never) });
  add({ author: by("tunde"), createdAt: ago(44), counts: counts(23, 16), reposts: 3, body: "A parser can be this small and still tell you which line is wrong.", sources: [await cut(where("scripts/read_stations.py", "for number, line", "yield Wave"))] });
  const mine = add({ author: me, createdAt: ago(70), counts: counts(2, 1), body: "Reading this one from the bottom up. `edge` is a loop, a direction and nothing else.", sources: [await cut(where("src/pools.ts", "/** Steps away", "return new Date(t);"))] });
  const note = (kind: string, who: string[], hours: number, post: Post | null) => ({ _id: `n-${kind}`, kind, actors: who.map((login) => publicUser(by(login))), count: who.length, latestAt: ago(hours), post: post && { _id: post._id, excerpt: post.body }, snippet: null, repo: null, week: null, collection: null, viewerFollows: null });
  notes.push(note("follow", ["mina"], 2, null), note("reaction", ["kojo", "tunde"], 26, mine));
}
