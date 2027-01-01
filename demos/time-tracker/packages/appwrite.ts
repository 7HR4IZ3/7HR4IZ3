/** Appwrite's database, as far as the project uses it, kept in memory. */
type Doc = Record<string, unknown> & { $id: string };
export const shelf = new Map<string, Doc>();
export const ID = { unique: () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (one) => one.toString(16).padStart(2, "0")).join("") };
const missing = () => Object.assign(new Error("Document with the requested ID could not be found."), { code: 404 });
export const databases = {
  async createDocument(_db: string, _collection: string, id: string, data: Record<string, unknown>) { await new Promise((done) => { setTimeout(done, 500); }); const doc = { $id: id, ...data }; shelf.set(id, doc); return doc; },
  async getDocument(_db: string, _collection: string, id: string) { const doc = shelf.get(id); if (!doc) throw missing(); return doc; },
};
export const DATABASE_ID = "timetracker-snapshots"; export const COLLECTION_ID = "snapshots";
