type Any = any;
type JQueryStatic = ((...given: unknown[]) => Any) & { fn: Record<string, Any> };
declare const $: JQueryStatic;
declare const Demo: { place: "tv" | "page"; still: boolean; on(what: "rest" | "wake", fn: () => void): void; after(ms: number, fn: () => void): () => void; ready(): void; did(mood?: "yes" | "no" | "wow"): void };
declare module "*.js" { const all: Any; export default all; export const VvvebJS: Any, BuilderPage: Any, Folder: Any, StorageHandler: Any, ClipboardPlugin: Any, SearchBarPlugin: Any, Bootstrap5Plugin: Any; }
