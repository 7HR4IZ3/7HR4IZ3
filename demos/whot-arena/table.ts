import { DEFAULT_ROOM_SETTINGS, type RoomSettings } from "./project/lib/rules";
import { seeded } from "./seed";

/** Supabase's place: the practice table asks for its room's rules, and gets the ones chosen on the House rules screen. */
export const table: { rules: RoomSettings; seed?: number } = { rules: DEFAULT_ROOM_SETTINGS, seed: 368 };
export const isSupabaseConfigured = () => true;
export const createClient = () => ({
  from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => {
    // The very first deal is a chosen one: a Whot in hand, and a Pick Two on its way. Every deal after it is chance.
    if (table.seed) { const chance = Math.random; Math.random = seeded(table.seed); table.seed = undefined; setTimeout(() => { Math.random = chance; }, 0); }
    return { data: { rule_config: table.rules } };
  } }) }) }),
});
