/** Hot Reload's own server (server/ in its repo) needs Bun, chokidar, esbuild and a real socket. This does its steps here: watch the folder, wait, build, zip, send. */
import { parse } from "acorn";
import JSZip from "../../acode-ionic/shims/jszip";
import { disk } from "../../acode-ionic/disk";
import { type Line, serve } from "./index";
export function watch(folder: string, built: () => void) {
  const clients = new Set<Line>(); let wait = 0, ready = false;
  const config = () => { try { return JSON.parse(disk.text(`${folder}/hot.reload.json`) ?? "{}"); } catch { return {}; } };
  async function build() {
    const code = disk.text(`${folder}/main.js`) ?? "";
    /* esbuild refuses a file that doesn't parse, so nothing is sent and the running plugin stays. */
    try { parse(code, { ecmaVersion: "latest", sourceType: "module" }); } catch { return; }
    const zip = new JSZip(); zip.file("main.js", `(()=>{${code}\n})();`); for (const name of ["icon.png", "plugin.json", "readme.md"]) { const body = await disk.load(`${folder}/${name}`); if (body !== null) zip.file(name, body); }
    const message = JSON.stringify({ type: "update", payload: { zip: await zip.generateAsync({ type: "base64" }) } }); clients.forEach((one) => one.say(message));
  }
  const again = () => { clearTimeout(wait); wait = window.setTimeout(build, config().debounce ?? 1000); };
  disk.on((path) => { if (ready && path.startsWith(`${folder}/`)) again(); });
  serve(/^ws:\/\/localhost:3000/, { open: (line) => clients.add(line), shut: (line) => clients.delete(line), hear: (_, data) => { if (JSON.parse(data).type === "done") built(); } });
  /* chokidar is told to pass over the files that were there from the start. */
  return () => { ready = true; };
}
