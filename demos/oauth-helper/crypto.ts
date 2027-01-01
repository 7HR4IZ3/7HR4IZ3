/** Node's randomBytes, from the browser's own random numbers. */
const hex = (bytes: Uint8Array) => Array.from(bytes, (one) => one.toString(16).padStart(2, "0")).join("");
export default { randomBytes: (count: number) => { const bytes = crypto.getRandomValues(new Uint8Array(count)); return { toString: (_kind: string) => hex(bytes) }; } };
