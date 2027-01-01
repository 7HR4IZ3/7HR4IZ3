/** SvelteKit's two answers, and the cookie jar it gives each request. */
export class Redirect { constructor(readonly status: number, readonly location: string) {} }
export const redirect = (status: number, location: string): never => { throw new Redirect(status, location); };
export const json = (data: unknown, init?: ResponseInit) => new Response(JSON.stringify(data), { ...init, headers: { "content-type": "application/json" } });
export type Cookies = { get: (name: string) => string | undefined; set: (name: string, value: string, options?: unknown) => void; delete: (name: string, options?: unknown) => void };
export type RequestHandler = (event: { url: URL; request: Request; cookies: Cookies; params: Record<string, string>; fetch: typeof fetch }) => Promise<Response>;
