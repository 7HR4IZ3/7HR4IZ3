/** What the wrapper is built on, and what answers for it in the browser. Its auth folder was never opened: auth.ts only answers the three calls that index.ts makes. */
export default { "@whiskeysockets/baileys": "baileys.ts", "node-cache": "small.ts", pino: "small.ts", "node:events": "events.ts", "./auth/index.js": "auth.ts" };
