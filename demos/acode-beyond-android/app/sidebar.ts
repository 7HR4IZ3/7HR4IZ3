/** The Files side of Acode's sidebar: its own icon rail, its own list and its own file tree, over the shared disk. */
// @ts-ignore
import sidebarApps from "../project/sidebarApps/index.js";
// @ts-ignore
import filesApp, { fixHeight } from "../project/sidebarApps/files/index.js";
import { PROJECT, base, disk, up } from "./disk";
export default function files(sidebar: any, { collapsableList, FileTree, open }: any) {
  sidebarApps.init(sidebar); sidebarApps.add(...filesApp); const box = sidebarApps.get("files") as HTMLElement, state: Record<string, boolean> = {}; let tree: any = null;
  const label = () => box.querySelectorAll<HTMLElement>(".tile[data-type]").forEach((row) => { row.tabIndex = 0; row.setAttribute("role", "treeitem"); });
  const list = collapsableList(base(PROJECT), "folder", { async ontoggle(this: any) { tree?.destroy(); tree = null; list.$ul.innerHTML = ""; if (list.collapsed) return; tree = new FileTree(list.$ul, { expandedState: state, onExpandedChange: (url: string, on: boolean) => { state[url] = on; label(); }, getEntries: async (dir: string) => disk.list(dir).map((name) => ({ name, url: `${dir}/${name}`, isDirectory: disk.isDir(`${dir}/${name}`), isFile: !disk.isDir(`${dir}/${name}`) })), onFileClick: (path: string) => { open(path); if (innerWidth <= 750) sidebar.hide(); } }); await tree.load(PROJECT); fixHeight(list); label(); } });
  Object.assign(list.$title.dataset, { type: "root", url: PROJECT, name: base(PROJECT) }); box.setAttribute("role", "tree"); box.append(list); list.expand(); sidebar.get(".app-icons-container .icon")?.setAttribute("aria-label", "Files");
  let wait = new Set<string>(), due = false; return (path: string) => { wait.add(up(path)); if (due) return; due = true; queueMicrotask(async () => { due = false; const dirs = wait; wait = new Set(); for (const dir of dirs) if (dir === PROJECT || dir.startsWith(`${PROJECT}/`)) await tree?.refreshFolder(dir); label(); }); };
}
