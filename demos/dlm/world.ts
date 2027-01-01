/** The bits of Bun that dlm calls, answered by the page. Loaded before the project's own code. */
import { fetch, net } from "./net";
export const desktop = { notify: (_title: string, _text: string) => {} };
const empty = () => new Blob([]).stream();
(globalThis as any).Bun = {
  serve: ({ fetch: answer }: { fetch: (request: Request) => Promise<Response> }) => { net.socket = answer; return { stop() {} }; },
  which: () => "bun",
  spawn: ({ cmd }: { cmd: string[] }) => {
    if (cmd[0] === "notify-send") { desktop.notify(cmd[1], cmd[2]); return { stdout: empty(), stderr: empty(), exited: Promise.resolve(0) }; }
    throw new Error(`Executable not found in $PATH: "${cmd[0]}"`);
  },
};
(globalThis as any).fetch = fetch;
(globalThis as any).process ??= { env: {}, platform: "linux" };
(globalThis as any).process.env.HOME = "/home/you";
if (!crypto.randomUUID) (crypto as any).randomUUID = () => "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (Number(c) ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (Number(c) / 4)))).toString(16));
