/** The other side: one made-up service, as strict as a real one. It knows its client, its codes work once, and a code only works with the address it was sent to. */
const HOME = "https://oauth-helper.example";
const word = (size: number) => Array.from(crypto.getRandomValues(new Uint8Array(size)), (one) => "abcdefghijkmnpqrstuvwxyz23456789"[one % 32]).join("");
type Ask = { service: string; client: string; back: string; scope: string[]; state: string };
const clients: Record<string, { id: string; secret: string }> = {}; const codes = new Map<string, Ask & { used: boolean }>();
export const client = (service: string) => (clients[service] ??= { id: `demo-${service}`, secret: word(20) });
export const host = (service: string) => `https://${service}.example`;
/** GET /authorize: what the consent page will show, or why it won't. */
export function authorize(address: string): Ask {
  const url = new URL(address); const service = url.hostname.split(".")[0]!; const of = (name: string) => url.searchParams.get(name) ?? "";
  if (of("client_id") !== client(service).id || of("redirect_uri") !== `${HOME}/api/oauth/${service}/callback` || of("response_type") !== "code") throw new Error("unknown client");
  return { service, client: of("client_id"), back: of("redirect_uri"), scope: of("scope").split(" ").filter(Boolean), state: of("state") };
}
export function answer(ask: Ask, allowed: boolean) {
  const code = word(18); if (allowed) codes.set(code, { ...ask, used: false });
  return `${ask.back}?${new URLSearchParams(allowed ? { code, state: ask.state } : { error: "access_denied", state: ask.state })}`;
}
/** POST /token. A bad code gets a plain 400. */
export function token(address: string, body: URLSearchParams) {
  const service = new URL(address).hostname.split(".")[0]!; const of = (name: string) => body.get(name) ?? ""; const kept = codes.get(of("code")); const who = client(service);
  const good = of("grant_type") === "authorization_code" && of("client_id") === who.id && of("client_secret") === who.secret && kept && !kept.used && kept.service === service && kept.back === of("redirect_uri");
  if (!good) return new Response("invalid_grant", { status: 400, headers: { "content-type": "text/plain" } });
  kept.used = true;
  return new Response(JSON.stringify({ access_token: `demo_access_${word(26)}`, refresh_token: `demo_refresh_${word(26)}`, expires_in: 3600, token_type: "Bearer", scope: kept.scope.join(" ") }), { headers: { "content-type": "application/json" } });
}
