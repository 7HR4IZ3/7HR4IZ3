import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Failure, Home, Shell, Success, Tokens } from "./app";
import { again, begin, change, hear, read, reply, shut, type Change, type Step } from "./flow";
import { Lock, Mark, Person, Check, X } from "./icons";
import { integrations } from "./services";

declare const Demo: { place: "tv" | "page"; still: boolean; ready: () => void };
Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { const back = document.activeElement as HTMLElement | null; const box = Object.assign(document.createElement("textarea"), { value: text }); box.style.cssText = "position:fixed;opacity:0;font-size:16px"; document.body.append(box); box.select(); document.execCommand("copy"); box.remove(); back?.focus({ preventScroll: true }); } } });
const named = (id: string) => integrations.find((one) => one.id === id)!;

/** The made-up service asks. There is nobody to sign in as, so it asks for nothing but a yes. */
function Consent({ service, scope }: { service: string; scope: string[] }) {
  const one = named(service); const field = Object.values(one.fields).find((item) => item.type === "multiselect") as { options: { id: string; label: string }[] };
  return <div className="consent" data-service={service}>
    <div className="consent-mark"><Mark name={one.icon} size={26} /></div>
    <h2>OAuth Helper would like to use your {one.name}</h2>
    <p className="consent-who"><Person size={15} />sample account</p>
    <ul>{scope.map((id) => <li key={id}><Check size={15} />{field.options.find((option) => option.id === id)?.label ?? id}</li>)}</ul>
    <div className="consent-keys"><button type="button" onClick={() => void reply(false)}>Deny</button><button type="button" className="yes" onClick={() => void reply(true)}>Allow</button></div>
  </div>;
}
function Arrow({ way }: { way: Step["way"] }) { return way === "app" ? null : <svg className="arrow" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4H100" vectorEffect="non-scaling-stroke" /></svg>; }
function Line({ step }: { step: Step }) {
  const [open, setOpen] = useState(false);
  return <li className="step" data-way={step.way} data-tone={step.tone}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}><span className="say">{step.say}</span><Arrow way={step.way} /><span className="note">{step.note}</span></button>
    {open && <dl>{step.details.map((one) => <div key={one.name} data-tone={one.tone}><dt>{one.name}</dt><dd>{one.was && <del>{one.was}</del>}{one.value}</dd></div>)}</dl>}
  </li>;
}
const CHANGES: [Change, string][] = [["sent", "As sent"], ["state", "Change state"], ["code", "Change code"], ["missing", "Drop code"]];
function App() {
  const now = useSyncExternalStore(hear, read); const [page, setPage] = useState<"home" | "tokens">("home"); const [front, setFront] = useState<"app" | "popup">("popup"); const list = useRef<HTMLOListElement>(null);
  const { popup } = now; const service = named(popup?.service ?? now.steps[1]?.details.find((one) => one.name === "client_id")?.value.replace("demo-", "") ?? "quillmoor");
  useLayoutEffect(() => { const el = list.current; if (el) el.scrollTo({ top: el.scrollHeight, behavior: Demo.still ? "auto" : "smooth" }); }, [now.steps.length]);
  useEffect(() => { setFront(popup ? "popup" : "app"); }, [popup?.at, popup === null]);
  const home = () => { shut(); setPage("home"); };
  return <main data-front={front}>
    <nav className="tabs" aria-label="Windows"><button type="button" aria-pressed={front === "app"} onClick={() => setFront("app")}>OAuth Helper</button><button type="button" aria-pressed={front === "popup"} disabled={!popup} onClick={() => setFront("popup")}>{popup && popup.at !== "asking" ? "Callback" : service.name}</button></nav>
    <section className="window app" aria-label="OAuth Helper">
      <div className="bar"><i /><i /><i /><span><Lock size={12} />oauth-helper.example{page === "tokens" ? "/tokens" : ""}</span></div>
      <div className="view"><Shell>{page === "home" ? <Home onTokens={() => setPage("tokens")} onSubmit={(id, values) => void begin(id, values)} /> : <Tokens onHome={() => setPage("home")} runs={`${now.runs}${popup?.at}`} />}</Shell></div>
    </section>
    <section className="window popup" aria-label={`Sign-in window, ${service.name}`} data-at={popup?.at ?? "shut"}>
      <div className="bar"><i /><i /><i /><span><Lock size={12} /><bdi>{now.address}</bdi></span></div>
      <div className="view" aria-live="polite">{popup?.at === "asking" && <Consent service={popup.service} scope={popup.scope} />}{popup?.at === "working" && <div className="working" role="status" aria-label="Loading"><span /></div>}{popup?.at === "success" && <Success tokens={popup.tokens} onHome={home} />}{popup?.at === "error" && <Failure message={popup.message} onHome={home} />}{!popup && <div className="none"><button type="button" onClick={again}>Ask {service.name} again</button></div>}</div>
    </section>
    <section className="wire" aria-label="What is said between them">
      <header><b>OAuth Helper</b><b>{service.name}</b></header>
      <ol ref={list} aria-live="polite">{now.steps.map((step) => <Line key={step.id} step={step} />)}</ol>
      <footer role="group" aria-label="Change the answer on its way back">{CHANGES.map(([kind, name]) => <button key={kind} type="button" aria-pressed={now.change === kind} onClick={() => change(kind)}>{kind === "sent" ? <Check size={13} /> : <X size={13} />}{name}</button>)}</footer>
    </section>
  </main>;
}
void begin("quillmoor", { scopes: ["notes.read", "profile"] }, true).then(() => { createRoot(document.getElementById("root")!).render(<App />); requestAnimationFrame(() => Demo.ready()); });
