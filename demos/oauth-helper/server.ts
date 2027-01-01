// The app's server, running in the page: its routes, its cookies, its settings, and the one place it can reach. Everything that passes is written down.
import { Redirect, type Cookies, type RequestHandler } from "./kit";
import { callback, start, tokens } from "./project/routes/api/oauth/service";
import * as allTokens from "./project/routes/api/tokens/+server";
import * as oneService from "./project/routes/api/tokens/[provider]/+server";
import { client, token } from "./provider";
import { integrations } from "./services";

export const HOME = "https://oauth-helper.example";
Object.assign(process.env, { API_URL: HOME }); for (const { id } of integrations) Object.assign(process.env, { [`${id.toUpperCase()}_CLIENT_ID`]: client(id).id, [`${id.toUpperCase()}_CLIENT_SECRET`]: client(id).secret });
console.log = () => { /* the start handler prints its request */ };

const jar = new Map<string, string>();
const cookies: Cookies = { get: (name) => jar.get(name), set: (name, value) => { jar.set(name, value); }, delete: (name) => { jar.delete(name); } };
export const cookie = (name: string) => jar.get(name);

export type Passed = { address: string; body: URLSearchParams; status: number; answer: string };
export let passed: Passed[] = [];
export const forget = () => { passed = []; };
/** The server's fetch. Only the made-up services answer. */
window.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const address = String(input); const body = new URLSearchParams(String(init?.body ?? "")); if (!/^https:\/\/[a-z]+\.example\/token$/.test(address)) throw new TypeError("Failed to fetch");
  const reply = token(address, body); passed.push({ address, body, status: reply.status, answer: await reply.clone().text() }); return reply;
}) as typeof fetch;

/** A request to the app's server. */
export async function ask(method: string, path: string, body?: unknown): Promise<{ status: number; location?: string; data?: any }> {
  const url = new URL(path, HOME); const [, api, kind, service, last] = url.pathname.split("/"); let run: RequestHandler | undefined;
  if (api === "api" && kind === "oauth" && service) run = last === "callback" ? callback(service) : last === "tokens" ? tokens(service) : start(service);
  else if (api === "api" && kind === "tokens") run = (service ? oneService : allTokens)[method as "GET" | "DELETE"] as unknown as RequestHandler;
  if (!run) return { status: 404 };
  try {
    const reply = await run({ url, cookies, params: { provider: service ?? "" }, fetch: window.fetch, request: new Request(url, { method, body: body === undefined ? undefined : JSON.stringify(body) }) });
    return { status: reply.status, data: reply.headers.get("content-type")?.includes("json") ? await reply.json() : undefined };
  } catch (error) { if (error instanceof Redirect) return { status: error.status, location: error.location }; throw error; }
}
