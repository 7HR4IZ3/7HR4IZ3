/** The few things the plugin asks of a computer: paths, a temporary folder and somewhere to write a picture. Everything stays in memory. */
export const disk = new Map<string, string>();
export const existsSync = (path: string) => disk.has(path);
export const mkdirSync = () => undefined;
export const writeFileSync = (path: string, data: unknown) => { disk.set(path, String(data)); };
export const join = (...parts: string[]) => parts.join("/");
export const dirname = (path: string) => path.replace(/\/[^/]*$/, "");
export const tmpdir = () => "/tmp";
export const fileURLToPath = () => "/plugin/index.js";
/** A saved picture stays as the base64 text it came as. */
(globalThis as { Buffer?: unknown }).Buffer ??= { from: (text: string) => text };

const schema = { describe: () => schema, optional: () => schema };
export const tool = Object.assign(<T>(one: T) => one, { schema: { string: () => schema } });
