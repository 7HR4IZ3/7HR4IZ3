declare const Demo: { place: "tv" | "page"; still: boolean; frame: (fn: (now: number, seconds: number) => void) => () => void; every: (ms: number, fn: () => void) => () => void; after: (ms: number, fn: () => void) => () => void; on: (what: "rest" | "wake", fn: () => void) => void; ready: () => void; did: (mood?: string) => void };
declare const strings: Record<string, string>; declare const tag: any;
interface Element { get(query: string): any; getAll(query: string): any[] }
interface Window { root: HTMLElement; app: HTMLElement; editorManager: any; acode: { exec: (name: string, value?: string) => void }; toast: any }
declare module "*.hbs" { const text: string; export default text; }
