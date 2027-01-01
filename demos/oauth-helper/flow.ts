// One sign-in from the first request to the last, and everything that was said on the way.
import { answer, authorize, client, host } from "./provider";
import { ask, cookie, forget, HOME, passed } from "./server";
declare const Demo: { still: boolean; after: (ms: number, fn: () => void) => () => void; did: (mood?: string) => void };
export type Detail = { name: string; value: string; tone?: "bad" | "good"; was?: string };
export type Step = { id: string; way: "app" | "over" | "back"; say: string; note?: string; tone?: "bad" | "good"; details: Detail[] };
export type Change = "sent" | "state" | "code" | "missing";
export type Popup = { at: "asking"; service: string; scope: string[] } | { at: "working"; service: string } | { at: "success"; service: string; tokens: unknown } | { at: "error"; service: string; message: string } | null;
export type Now = { steps: Step[]; popup: Popup; address: string; runs: number; change: Change };
export let now: Now = { steps: [], popup: null, address: "", runs: 0, change: "sent" };
const ears = new Set<() => void>(); export const hear = (fn: () => void) => { ears.add(fn); return () => { ears.delete(fn); }; }; export const read = () => now;
const set = (next: Partial<Now>) => { now = { ...now, ...next }; ears.forEach((fn) => fn()); };
const wait = (ms: number) => new Promise<void>((done) => { if (Demo.still) done(); else Demo.after(ms, done); });
const step = (one: Omit<Step, "id">) => set({ steps: [...now.steps, { ...one, id: `${now.runs}-${now.steps.length}` }] });
const all = (query: URLSearchParams): Detail[] => [...query].map(([name, value]) => ({ name, value: name === "client_secret" ? "•".repeat(12) : value }));
/** One letter, swapped for another. */
const nudge = (value: string) => `${value[0] === "7" ? "4" : "7"}${value.slice(1)}`;

let pending: ReturnType<typeof authorize> | null = null; let last: { service: string; body: Record<string, unknown> } = { service: "quillmoor", body: {} };
export async function begin(service: string, body: Record<string, unknown>, quick = false) {
  last = { service, body }; forget(); set({ steps: [], runs: now.runs + 1, popup: null, address: "" }); const run = now.runs;
  const reply = await ask("POST", `/api/oauth/${service}`, body); const url = new URL(reply.data.redirectURL as string);
  step({ way: "app", say: `POST /api/oauth/${service}`, note: "state kept in a cookie", details: [{ name: "scopes", value: (body.scopes as string[]).join(" ") }, { name: `${service}_oauth_state`, value: cookie(`${service}_oauth_state`)! }] });
  if (!quick) await wait(420); if (run !== now.runs) return;
  step({ way: "over", say: "GET /authorize", note: "state, scope", details: all(url.searchParams) });
  pending = authorize(String(url)); set({ popup: { at: "asking", service, scope: pending.scope }, address: `${url.host}${url.pathname}${url.search}` });
}
export function change(kind: Change) { set({ change: kind }); if (now.popup?.at !== "asking") void begin(last.service, last.body); }
export async function reply(allowed: boolean) {
  const mine = pending; if (!mine) return; pending = null; const { service } = mine; const run = now.runs;
  const sent = new URL(answer(mine, allowed)); const came = new URL(sent); const query = came.searchParams;
  if (allowed && now.change === "state") query.set("state", nudge(query.get("state")!)); if (allowed && now.change === "code") query.set("code", nudge(query.get("code")!)); if (allowed && now.change === "missing") query.delete("code");
  const changed = String(sent) !== String(came);
  step({ way: "back", say: allowed ? "302 with a code" : "302 access_denied", note: changed ? "changed on the way" : allowed ? "code, state" : "error, state", tone: changed || !allowed ? "bad" : undefined, details: [...sent.searchParams].map(([name, value]) => ({ name, value: query.get(name) ?? "missing", ...(query.get(name) !== value ? { was: value, tone: "bad" as const } : {}) })) });
  set({ popup: { at: "working", service }, address: `${came.host}${came.pathname}${came.search}` }); await wait(650); if (run !== now.runs) return;
  const kept = cookie(`${service}_oauth_state`)!; const state = query.get("state") ?? "";
  const done = await ask("GET", `${came.pathname}${came.search}`);
  step({ way: "app", say: `GET …/${service}/callback`, note: state === kept ? "state matches the cookie" : "state is not the cookie's", tone: state === kept ? "good" : "bad", details: [{ name: "state", value: state, tone: state === kept ? "good" : "bad" }, { name: "cookie", value: kept }] });
  for (const call of passed) {
    await wait(520); if (run !== now.runs) return;
    step({ way: "over", say: "POST /token", note: "code, client_secret", details: all(call.body) }); await wait(620); if (run !== now.runs) return;
    const good = call.status === 200; const data = good ? (JSON.parse(call.answer) as Record<string, unknown>) : {};
    step({ way: "back", say: good ? "200 access_token" : `${call.status} ${call.answer}`, note: good ? "refresh_token, expires_in" : "code refused", tone: good ? "good" : "bad", details: good ? Object.entries(data).map(([name, value]) => ({ name, value: String(value) })) : [{ name: "body", value: call.answer, tone: "bad" }] });
  }
  await wait(480); if (run !== now.runs) return;
  const to = new URL(done.location!, HOME); const good = to.pathname === "/oauth/success"; const message = to.searchParams.get("message") || "An unknown error occurred";
  step({ way: "app", say: `${done.status} ${to.pathname}`, note: good ? "tokens kept in a cookie" : message, tone: good ? "good" : "bad", details: [{ name: "location", value: done.location! }] });
  const tokens = good ? (await ask("GET", `/api/oauth/${to.searchParams.get("provider")}/tokens`)).data : null;
  set({ popup: good ? { at: "success", service, tokens } : { at: "error", service, message }, address: `${to.host}${to.pathname}${to.search}` }); Demo.did(good ? "wow" : "no");
}
export const shut = () => { pending = null; set({ popup: null, address: "", runs: now.runs + 1 }); };
export const again = () => void begin(last.service, last.body);
export { client, host };
