import { unstable_cache } from "next/cache";
import { ROOM } from "@/remote/link";

/**
 * A place for two browsers to leave each other one note, so that a phone can
 * meet a laptop. The notes sit in the cache Next.js already has, for ten
 * minutes, and nothing else goes through here once the two have met.
 */
const SLOT = /^(offer|answer)-\d{1,2}$/;
const MISSING = "no note";

/** Reading and writing have to be the same function, because its text is part of the cache's key. */
const note = (room: string, slot: string, sdp: string | null) =>
  unstable_cache(async () => { if (sdp === null) throw new Error(MISSING); return sdp; }, ["remote-note", room, slot], { revalidate: 600 })();

type Context = { params: Promise<{ room: string; slot: string }> };
const quiet = { "cache-control": "no-store" };

export async function GET(_request: Request, { params }: Context) {
  const { room, slot } = await params;
  if (!ROOM.test(room) || !SLOT.test(slot)) return new Response(null, { status: 400 });
  try {
    return Response.json({ sdp: await note(room, slot, null) }, { headers: quiet });
  } catch {
    return new Response(null, { status: 204, headers: quiet });
  }
}

export async function PUT(request: Request, { params }: Context) {
  const { room, slot } = await params;
  if (!ROOM.test(room) || !SLOT.test(slot)) return new Response(null, { status: 400 });
  const text = await request.text();
  if (text.length > 12_000) return new Response(null, { status: 413 });
  let sdp: unknown;
  try { sdp = (JSON.parse(text) as { sdp?: unknown }).sdp; } catch { return new Response(null, { status: 400 }); }
  if (typeof sdp !== "string" || !sdp.startsWith("v=0")) return new Response(null, { status: 400 });
  await note(room, slot, sdp);
  return new Response(null, { status: 204, headers: quiet });
}
