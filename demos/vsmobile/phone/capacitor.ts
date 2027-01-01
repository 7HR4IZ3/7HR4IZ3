/** What the phone gives the app: Capacitor's files, and the AlpineTerminal plugin with its Linux. Each answers as the real one does when all goes well, after a short wait. */
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const kept = new Map<string, string>();
export const Capacitor = { getPlatform: () => "android", isNativePlatform: () => true };
export enum Directory { Data = "DATA", Documents = "DOCUMENTS", Cache = "CACHE" } export enum Encoding { UTF8 = "utf8" }
const key = (one: any) => `${one.directory}/${one.path}`, lost = () => { throw new Error("File does not exist."); };
export const Filesystem = {
  readdir: async () => { await wait(120); return { files: [] as any[] }; }, readFile: async (one: any) => ({ data: kept.get(key(one)) ?? lost() }), stat: async (one: any) => (kept.has(key(one)) ? { type: "file", size: 1, mtime: 0, uri: key(one) } : lost()), mkdir: async (one: any) => { kept.set(key(one), ""); }, deleteFile: async (one: any) => { kept.delete(key(one)); },
  writeFile: async (one: any) => { kept.set(key(one), one.data); await wait(30); return { uri: key(one) }; }, downloadFile: async (one: any) => { await wait(620); kept.set(key(one), ""); return { path: key(one) }; }, getUri: async (one: any) => ({ uri: `file:///data/${key(one)}` }),
};
const alpine = {
  exec: async () => { await wait(110); return { output: "", error: "", exitCode: 0 }; }, startProcess: async () => { await wait(260); return { pid: "86" }; }, initializeAlpine: async () => { await wait(160); return { success: true, message: "" }; }, getAlpineStatus: async () => ({ initialized: true, prootAvailable: true, rootfsPath: "alpine", architecture: "arm64-v8a" }), getCodeServerStatus: async () => ({ running: false, installed: true }),
  extractTarGz: async () => { await wait(560); kept.set("DATA/alpine", ""); return { success: true, message: "", filesExtracted: 9120 }; }, addListener: async () => ({ remove() {} }),
};
export const registerPlugin = <T>(_name: string, _more?: unknown) => alpine as unknown as T;
