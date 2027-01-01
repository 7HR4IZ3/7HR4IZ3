import { useState } from "react";
import { Check, CirclePlus, Clock, Ellipsis, File, ListFilter, Net, Send } from "./icons";
import { clips, Still } from "./stills";
import { find, link, NETS, patch, publish, remove, save, seen, stamp, type Post, type State, type Status } from "./store";
import { Badge, Button, Card, CardHeader, Dropdown, Input, MenuItem, MenuLabel, MenuLine, Modal, Progress } from "./ui";

export type Go = (page: "posts" | "videos" | "settings" | "upload", post?: number | string) => void;
const named = (id: string) => NETS.find((one) => one.id === id)!;
const Nets = ({ post }: { post: Post }) => <span className="nets" aria-label={post.nets.map((id) => named(id).name).join(", ")} role="img">{post.nets.map((id) => <span key={id} data-done={post.status !== "Draft" || post.sending?.done.includes(id) || undefined} title={named(id).name}><Net name={id} /></span>)}</span>;
const TABS = ["All", "Active", "Draft", "Archived"] as const;

/** src/routes/+page.svelte: the tabs, the filter, the table and its menus. */
export function Posts({ state, term, go }: { state: State; term: string; go: Go }) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("All"); const [show, setShow] = useState<Status[]>(["Active", "Draft", "Archived"]); const [open, setOpen] = useState<number | null>(null); const [ask, setAsk] = useState<Post | null>(null); const [csv, setCsv] = useState("");
  const rows = state.posts.filter((post) => (tab === "All" ? show.includes(post.status) : post.status === tab) && post.name.toLowerCase().includes(term.toLowerCase())); const shown = open === null ? undefined : find(open);
  const flip = (status: Status) => setShow(show.includes(status) ? show.filter((one) => one !== status) : [...show, status]);
  return <>
    <div className="flex items-center top-row">
      <div role="tablist" aria-label="Posts" className="bg-muted text-muted-foreground inline-flex h-9 items-center justify-center rounded-lg p-1" onKeyDown={(event) => { const step = { ArrowRight: 1, ArrowLeft: 3 }[event.key]; if (!step) return; const next = (TABS.indexOf(tab) + step) % 4; setTab(TABS[next]!); (event.currentTarget.children[next] as HTMLElement).focus(); }}>{TABS.map((one) => <button key={one} type="button" role="tab" aria-selected={tab === one} tabIndex={tab === one ? 0 : -1} data-state={tab === one ? "active" : "inactive"} onClick={() => setTab(one)} className="focus-visible:ring-ring data-[state=active]:bg-background data-[state=active]:text-foreground inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 data-[state=active]:shadow">{one}</button>)}</div>
      <div className="ml-auto flex items-center gap-2">
        <Dropdown button={(props) => <Button {...props} variant="outline" size="sm" className="h-7 gap-1 tool" aria-label="Filter"><ListFilter className="h-3.5 w-3.5" /><span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Filter</span></Button>}><MenuLabel>Filter by</MenuLabel><MenuLine />{(["Active", "Draft", "Archived"] as const).map((one) => <MenuItem key={one} checked={show.includes(one)} onPick={() => { setTab("All"); flip(one); }}>{one}</MenuItem>)}</Dropdown>
        <Button size="sm" variant="outline" className="h-7 gap-1 tool" aria-label="Export" onClick={() => setCsv(["Name,Status,Networks,Views,Created at", ...rows.map((post) => `"${post.name}",${post.status},${post.nets.join(" ")},${seen(post)},${stamp(post.at)}`)].join("\n"))}><File className="h-3.5 w-3.5" /><span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Export</span></Button>
        <Button size="sm" className="h-7 gap-1 tool" aria-label="Add Post" onClick={() => go("upload")}><CirclePlus className="h-3.5 w-3.5" /><span className="sr-only sm:not-sr-only sm:whitespace-nowrap">Add Post</span></Button>
      </div>
    </div>
    <Card className="mt-2 list">
      <CardHeader title="Posts">Manage your posts and view how they are doing.</CardHeader>
      <div className="p-6 list-in"><div className="relative w-full overflow-auto"><table className="w-full caption-bottom text-sm">
        <thead><tr className="border-b"><th scope="col" className="pic-col"><span className="sr-only">Image</span></th>{["Name", "Status"].map((one) => <th key={one} scope="col" className="text-muted-foreground h-10 px-2 text-left align-middle font-medium">{one}</th>)}<th scope="col" className="text-muted-foreground hidden h-10 px-2 text-left align-middle font-medium md:table-cell">Posted to</th><th scope="col" className="text-muted-foreground h-10 px-2 text-left align-middle font-medium views">Views</th><th scope="col" className="text-muted-foreground hidden h-10 px-2 text-left align-middle font-medium lg:table-cell">Created at</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{rows.map((post) => <tr key={post.id} className="hover:bg-muted/50 border-b transition-colors" data-sending={!!post.sending || undefined}>
          <td className="p-2 align-middle pic-col"><Still name={post.clip} className="rounded-md" /></td>
          <td className="p-2 align-middle font-medium name"><button type="button" className="name-link focus-visible:outline-none focus-visible:ring-2 rounded-sm" onClick={() => setOpen(post.id)}>{post.name}</button><span className="under"><Nets post={post} /></span>{post.sending && <Progress value={post.sending.part} label="Posting" />}</td>
          <td className="p-2 align-middle state"><Badge variant={post.status === "Draft" ? "secondary" : "outline"}>{post.sending ? "Posting" : post.due ? <><Clock className="mr-1" size={12} />{stamp(post.due).slice(11)}</> : post.status}</Badge></td>
          <td className="hidden p-2 align-middle md:table-cell"><Nets post={post} /></td>
          <td className="p-2 align-middle views">{seen(post).toLocaleString("en-US")}</td>
          <td className="hidden p-2 align-middle lg:table-cell whitespace-nowrap">{stamp(post.at)}</td>
          <td className="p-2 align-middle acts"><div className="flex items-center justify-end gap-1">{post.status === "Draft" && <Button size="sm" disabled={!!post.sending} onClick={() => publish(post.id)} aria-label={`Post ${post.name}`} className="gap-1 post"><Send size={13} />Post</Button>}
            <Dropdown button={(props) => <Button {...props} size="icon" variant="ghost" aria-label={`Actions for ${post.name}`}><Ellipsis className="h-4 w-4" /></Button>}><MenuLabel>Actions</MenuLabel>{post.status === "Draft" ? <MenuItem onPick={() => go("upload", post.id)}>Edit</MenuItem> : <MenuItem onPick={() => patch(post.id, { status: post.status === "Active" ? "Archived" : "Active", fresh: undefined })}>{post.status === "Active" ? "Archive" : "Restore"}</MenuItem>}<MenuItem onPick={() => setAsk(post)}>Delete</MenuItem></Dropdown></div></td>
        </tr>)}</tbody>
      </table>{!rows.length && <p className="text-muted-foreground p-6 text-center text-sm">No posts.</p>}</div></div>
      <div className="p-6 pt-0 foot"><div className="text-muted-foreground text-xs">Showing <strong>{rows.length ? `1-${rows.length}` : 0}</strong> of <strong>{state.posts.length}</strong> posts</div></div>
    </Card>
    {shown && <Modal side="right" label={shown.name} onClose={() => setOpen(null)}><Still name={shown.clip} className="rounded-md big" /><h2 className="text-lg font-semibold">{shown.name}</h2><p className="text-muted-foreground text-sm">{shown.caption}</p><ul className="space-y-4">{shown.nets.map((id) => { const most = Math.max(1, ...Object.values(shown.views)); const count = shown.views[id] ?? 0; return <li key={id}><div className="flex items-center gap-2 text-sm font-medium bar-row"><Net name={id} />{named(id).name}<span className="ml-auto">{count.toLocaleString("en-US")}</span></div><Progress value={(count / most) * 100} label={`${named(id).name} views`} /></li>; })}</ul></Modal>}
    {csv && <Modal side="right" label="Export" onClose={() => setCsv("")}><h2 className="text-lg font-semibold">posts.csv</h2><pre className="bg-muted rounded-md p-4 text-xs" tabIndex={0}>{csv}</pre></Modal>}
    {ask && <Modal side="middle" label="Delete post" onClose={() => setAsk(null)}><h2 className="text-lg font-semibold">Are you absolutely sure?</h2><p className="text-muted-foreground text-sm">This deletes {ask.name}.</p><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setAsk(null)}>Cancel</Button><Button variant="destructive" onClick={() => { remove(ask.id); setAsk(null); }}>Delete</Button></div></Modal>}
  </>;
}

/** src/routes/upload, which the project leaves empty. */
export function Upload({ state, go, from }: { state: State; go: Go; from?: number | string }) {
  const old = typeof from === "number" ? find(from) : undefined; const [clip, setClip] = useState(old?.clip ?? (typeof from === "string" ? from : "boat")); const [name, setName] = useState(old?.name ?? "Harbour at seven"); const [caption, setCaption] = useState(old?.caption ?? "Gold for six minutes, then gone."); const [nets, setNets] = useState<string[]>(() => old?.nets ?? state.linked.slice()); const [when, setWhen] = useState("now");
  const live = nets.filter((id) => state.linked.includes(id)); const over = live.filter((id) => caption.length > named(id).most); const ready = !!name.trim() && live.length > over.length;
  const keep = (due?: number) => save({ id: old?.id, clip, name: name.trim() || "Untitled", caption, nets: live, due });
  return <Card className="upload">
    <CardHeader title={old ? "Edit Post" : "Add Post"} />
    <form className="p-6 upload-in" onSubmit={(event) => { event.preventDefault(); if (!ready) return; const later = { now: 0, soon: 10, hour: 3600 }[when]!; const id = keep(later ? Date.now() + later * 1000 : undefined); go("posts"); if (!later) publish(id); }}>
      <div className="space-y-4"><Still name={clip} className="rounded-md wide" /><div role="group" aria-label="Video" className="clips">{clips.map((one) => <button key={one} type="button" aria-label={one} aria-pressed={clip === one} onClick={() => setClip(one)}><Still name={one} /></button>)}</div></div>
      <div className="space-y-4">
        <label className="field"><span className="text-sm font-medium">Name</span><Input value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label className="field"><span className="text-sm font-medium">Caption</span><textarea rows={3} value={caption} onChange={(event) => setCaption(event.target.value)} className="border-input focus-visible:ring-ring flex w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 resize-none" /></label>
        <div className="field"><span className="text-sm font-medium" id="to">Post to</span><div role="group" aria-labelledby="to" className="to">{NETS.map(({ id, name: label, most }) => { const linked = state.linked.includes(id); const on = linked && nets.includes(id); const long = on && caption.length > most; return <button key={id} type="button" disabled={!linked} aria-pressed={on} data-long={long || undefined} title={linked ? label : `${label} isn't connected`} onClick={() => setNets(on ? nets.filter((one) => one !== id) : [...nets, id])}><Net name={id} /><span>{label}</span>{on && <small>{most - caption.length > 999 ? <Check size={13} /> : most - caption.length}</small>}</button>; })}</div></div>
        <div className="flex items-center gap-2 send"><select aria-label="When" value={when} onChange={(event) => setWhen(event.target.value)} className="border-input focus-visible:ring-ring h-9 rounded-md border px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1"><option value="now">Now</option><option value="soon">In 10 seconds</option><option value="hour">In an hour</option></select><Button variant="outline" className="ml-auto" onClick={() => { keep(); go("posts"); }}>Save draft</Button><Button type="submit" disabled={!ready} className="gap-2">{when === "now" ? <><Send size={15} />Post</> : <><Clock size={15} />Schedule</>}</Button></div>
      </div>
    </form>
  </Card>;
}
/** The Videos page the sidebar points at. */
export const Videos = ({ go }: { go: Go }) => <Card><CardHeader title="Videos" /><div className="p-6 shelf">{clips.map((one) => <button key={one} type="button" onClick={() => go("upload", one)} aria-label={`Post ${one}`} className="focus-visible:ring-2 focus-visible:outline-none rounded-md"><Still name={one} className="rounded-md" /><span><CirclePlus size={22} /></span></button>)}</div></Card>;
/** src/routes/settings/integrations, which the project leaves empty. */
export const Integrations = ({ state }: { state: State }) => <Card><CardHeader title="Integrations" /><ul className="p-6 links">{NETS.map(({ id, name }) => { const on = state.linked.includes(id); return <li key={id} className="rounded-lg border p-4 flex items-center gap-4"><Net name={id} size={20} /><div><p className="text-sm font-medium leading-none">{name}</p><p className="text-muted-foreground text-xs">{on ? "sample account" : "Not connected"}</p></div><Button size="sm" variant={on ? "outline" : "default"} className="ml-auto" aria-label={`${on ? "Disconnect" : "Connect"} ${name}`} onClick={() => link(id)}>{on ? "Disconnect" : "Connect"}</Button></li>; })}</ul></Card>;
