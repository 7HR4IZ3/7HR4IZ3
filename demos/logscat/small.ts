/** The page is already open, so nothing here has to read files. Lines arrive whole. */
export const createReadStream = () => ({ pipe() {} });
export const existsSync = () => false;
export const join = (...parts: string[]) => parts.join("/");
export const normalize = (path: string) => path;
export const dirname = (path: string) => path;
export const fileURLToPath = (url: unknown) => String(url);
export const createInterface = ({ input }: { input: { on: (what: string, fn: (line: string) => void) => void } }) => ({ on: (_: "line", fn: (line: string) => void) => input.on("line", fn) });
