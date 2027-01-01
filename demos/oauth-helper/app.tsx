// The app's own pages, drawn again from their Svelte files with the same words and the same classes.
import { useEffect, useState, type ReactNode } from "react";
import { getAllIntegrations, type Integration } from "$lib/integrations/registry";
import { Copy, Mark, Trash, Check } from "./icons";
import { ask } from "./server";

const press = "rounded-md border-2 border-black bg-sky-300 px-4 py-2 font-bold text-black shadow-[4px_4px_0_#000] transition-all duration-200 hover:bg-yellow-200 hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0_#000] inline-flex items-center justify-center whitespace-nowrap text-sm focus-visible:outline-none focus-visible:ring-2";
const field = "w-full rounded-md border-2 border-black bg-sky-50 px-3 py-2 shadow-[4px_4px_0_#000] transition-all focus:ring-2 focus:ring-blue-500 text-sm flex h-9 focus-visible:outline-none";
export function Shell({ children }: { children: ReactNode }) {
  return <div className="sheet rounded-md border-2 border-black bg-white p-6 shadow-[6px_6px_0_#000]">
    <div className="mb-4 pb-6"><h1 className="text-center text-4xl font-extrabold text-black leading-none tracking-tight">OAuth Credential Generator</h1><p className="mt-2 text-center text-lg text-black">Configure your OAuth credentials for various integrations</p></div>
    {children}
    <p className="mt-6 text-center text-lg font-semibold text-black">Made with <span className="text-red-500">❤️</span> by Thraize</p>
  </div>;
}
type Values = Record<string, any>;
const defaults = (one: Integration): Values => Object.fromEntries(Object.entries(one.fields).map(([name, item]) => [name, item.type === "multiselect" || item.type === "multiinput" ? item.options.filter((option) => option.selected).map((option) => option.id) : item.type === "select" ? item.options[0]!.id : item.default]));
export function Home({ onTokens, onSubmit }: { onTokens: () => void; onSubmit: (service: string, values: Values) => void }) {
  const integrations = getAllIntegrations(); const [chosen, setChosen] = useState(integrations[0]!); const [values, setValues] = useState(() => defaults(integrations[0]!)); const [term, setTerm] = useState("");
  const pick = (one: Integration) => { setChosen(one); setValues(defaults(one)); };
  const flip = (name: string, scope: string) => setValues((old) => ({ ...old, [name]: old[name].includes(scope) ? old[name].filter((item: string) => item !== scope) : [...old[name], scope] }));
  return <>
    <div className="border-b shadow-sm"><div className="flex h-16 items-center justify-end px-6"><button type="button" className={press} onClick={onTokens}>View Tokens</button></div></div>
    <div className="space-y-8 rounded-md border-2 border-black bg-white p-6 pt-6 shadow-[6px_6px_0_#000]">
      <div className="space-y-4">
        <div><input type="text" aria-label="Search integrations" placeholder="Search integrations..." value={term} onChange={(event) => setTerm(event.target.value)} className={field} /></div>
        <p className="text-lg font-medium leading-none" id="pick">Select Integration</p>
        <div className="overflow-y-auto rounded-md border-2 border-black bg-sky-50 p-3 shadow-[4px_4px_0_#000]"><div className="tiles grid gap-2" role="group" aria-labelledby="pick">
          {integrations.filter((one) => one.name.toLowerCase().includes(term.toLowerCase())).map((one) => <button type="button" key={one.id} aria-pressed={one.id === chosen.id} onClick={() => pick(one)} className={`flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-black p-3 shadow-[3px_3px_0_#000] transition-all duration-200 hover:scale-105 hover:bg-yellow-200 focus-visible:ring-2 focus-visible:outline-none ${one.id === chosen.id ? "bg-sky-300" : "bg-sky-50"}`}>
            <span className="mb-1 flex h-8 w-8 items-center justify-center text-slate-700"><Mark name={one.icon} /></span><span className="text-center text-sm font-medium text-slate-900">{one.name}</span>
          </button>)}
        </div></div>
      </div>
      <form className="space-y-6 rounded-md border-2 border-black p-6 shadow-[6px_6px_0_#000]" onSubmit={(event) => { event.preventDefault(); onSubmit(chosen.id, values); }}>
        {Object.entries(chosen.fields).map(([name, item]) => <div key={chosen.id + name} className="space-y-2 rounded-md border-2 border-black p-4 shadow-[4px_4px_0_#000] transition-all duration-300 hover:shadow-[2px_2px_0_#000]">
          {item.type === "multiselect" ? <p className="text-lg font-medium leading-none">{item.label}</p> : <label htmlFor={name} className="text-lg font-medium leading-none">{item.label}</label>}
          {item.type === "text" && <input type="text" id={name} value={values[name] ?? ""} required={item.required} placeholder={`Enter ${item.label.toLowerCase()}`} onChange={(event) => setValues((old) => ({ ...old, [name]: event.target.value }))} className={field} />}
          {item.type === "select" && <select id={name} value={values[name]} onChange={(event) => setValues((old) => ({ ...old, [name]: event.target.value }))} className={field}>{item.options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}</select>}
          {item.type === "multiselect" && <div className="rounded-md border-2 border-black p-4 pt-4 shadow-[4px_4px_0_#000]"><div className="scopes grid gap-4">
            {item.options.map((scope) => { const on = values[name].includes(scope.id); return <label key={scope.id} className="flex cursor-pointer items-center space-x-2 text-sm font-medium leading-none"><input type="checkbox" className="sr-only peer" checked={on} onChange={() => flip(name, scope.id)} /><span className={`tick h-4 w-4 shrink-0 rounded-sm border box-content shadow ${on ? "bg-primary text-primary-foreground" : ""}`}>{on && <Check size={14} />}</span><span>{scope.label}</span></label>; })}
          </div></div>}
        </div>)}
        <button type="submit" className={`${press} go mt-8 w-full py-4`}>Generate Credentials</button>
      </form>
    </div>
  </>;
}
/** As the app hides them. */
const hideString = (str: string, start: number, end: number) => str.substring(0, start) + "**".repeat(20) + str.substring(str.length - end);
type Held = { provider: string; icon: string; tokens: { access_token: string; refresh_token?: string; expiry_date?: number; id?: string }[] };
export function Tokens({ onHome, runs }: { onHome: () => void; runs: string }) {
  const [held, setHeld] = useState<Held[] | null>(null); const [copied, setCopied] = useState(""); const [sure, setSure] = useState("");
  const load = async () => setHeld((await ask("GET", "/api/tokens")).data as Held[]); useEffect(() => { void load(); }, [runs]);
  const one = (label: string, title: string, value: string) => <div><p className="mb-1 font-medium">{label}</p><div className="hidden-token w-full rounded-md border-2 border-black px-2 shadow-[2px_2px_0_#000]" tabIndex={0} role="region" aria-label={label}><code className="text-sm">{hideString(value, 10, 10)}</code></div><div className="mt-2 flex justify-end"><button type="button" title={title} aria-label={title} className={`${press} small`} onClick={() => { void navigator.clipboard.writeText(value); setCopied(value); }}>{copied === value ? <Check /> : <Copy size={14} />}</button></div></div>;
  return <>
    <div className="shadow-sm"><div className="flex h-16 items-center justify-end px-6"><button type="button" className={press} onClick={onHome}>Back Home</button></div></div>
    <div className="space-y-8 rounded-md border-2 border-black bg-white p-6 pt-6 shadow-[6px_6px_0_#000]">
      {!held ? <p className="text-center">Loading integrations...</p> : !held.length ? <div className="rounded-lg border px-4 py-3 text-sm" role="status">No integrations connected yet.</div> : <div className="cards grid gap-6">{held.flatMap((item) => item.tokens.map((token) => <div key={item.provider} className="rounded-md border-2 border-black bg-sky-50 p-4 shadow-[4px_4px_0_#000]">
        <div className="border-b-2 border-black p-4 flex items-center"><Mark name={item.icon} /><h3 className="ml-3 font-bold capitalize leading-none tracking-tight">{item.provider}</h3></div>
        <div className="space-y-6 p-4">{one("Access Token:", "Copy access token", token.access_token)}{token.refresh_token && one("Refresh Token:", "Copy refresh token", token.refresh_token)}
          {token.expiry_date && <div><p className="mb-1 font-medium">Expires:</p><p className="text-sm">{new Date(token.expiry_date).toLocaleString()}</p></div>}
          <button type="button" title="Delete token" className={`${press.replace("bg-sky-300", "bg-red-300")} w-full`} onBlur={() => setSure("")} onClick={async () => { if (sure !== item.provider) { setSure(item.provider); return; } await ask("DELETE", "/api/tokens", { provider: item.provider, tokenId: token.id }); setSure(""); void load(); }}><Trash size={14} className="mr-2" />{sure === item.provider ? "Are you sure?" : "Delete Token"}</button>
        </div>
      </div>))}</div>}
    </div>
  </>;
}
const plain = "bg-primary text-primary-foreground shadow h-9 px-4 py-2 rounded-md text-sm font-medium inline-flex items-center justify-center whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2";
export function Success({ tokens, onHome }: { tokens: unknown; onHome: () => void }) {
  const [copied, setCopied] = useState(false);
  return <><div className="border-b"><div className="flex h-16 items-center justify-end gap-4 px-4"><button type="button" className={plain} onClick={onHome}>Back to Home</button><button type="button" className={plain} onClick={() => { void navigator.clipboard.writeText(JSON.stringify(tokens)); setCopied(true); }}>{copied ? <><Check className="mr-2" />Copied</> : "Copy Tokens"}</button></div></div>
    <div className="p-6"><div className="bg-muted rounded-md p-4"><pre className="overflow-auto text-sm" tabIndex={0} aria-label="Tokens">{JSON.stringify(tokens, null, 2)}</pre></div></div></>;
}
export function Failure({ message, onHome }: { message: string; onHome: () => void }) {
  return <><div className="border-b"><div className="flex h-16 items-center justify-end px-4"><button type="button" className={plain} onClick={onHome}>Back Home</button></div></div>
    <div className="p-6"><div className="bg-destructive/10 text-destructive rounded-md p-4" role="alert"><p>{message}</p></div></div></>;
}
