/** Names in place of CodeMirror tags, so a theme file can be read for its colours. */
export const tags: any = new Proxy({}, { get: (_, name: string) => ["definition", "constant", "function", "standard", "local", "special"].includes(name) ? (inner: string) => `${name}(${inner})` : name });
