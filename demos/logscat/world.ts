/** What the page script expects of a browser tab of its own: storage that stays, and a WebSocket to its server. */
import { PageSocket } from "./http";
const kept = new Map<string, string>([
  ["logscat.currentFilters", JSON.stringify({ filters: {}, maxLines: 1000 })],
  ["logscat.savedFilters", JSON.stringify([{ name: "Crashes", filters: { app: "", tag: "", pid: "", level: "E", text: "", regex: false } }, { name: "Orbit only", filters: { app: "com.example.orbit", tag: "", pid: "", level: "", text: "", regex: false } }, { name: "Slow or failed", filters: { app: "", tag: "", pid: "", level: "", text: "failed|skipped|timeout", regex: true } }])],
]);
Object.defineProperty(window, "localStorage", { configurable: true, value: { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, text: string) => { kept.set(key, text); } } });
(window as any).WebSocket = PageSocket;
