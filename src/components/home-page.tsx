"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CodeWindow } from "@/components/code-window";
import { PlayRow } from "@/components/crew-controls";
import { Hours } from "@/components/hours";
import { useScene } from "@/components/scene";
import { homeSource, projectNamed, readSource, type Block } from "@/content/home-source";
import { projects } from "@/content/projects";
import { contactHref, siteConfig } from "@/content/site";
import { Builder, blockFor, boxOf, keyOf, type Desk, type Piece } from "@/stage/builder";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const never = () => () => undefined;
const SEEN = "thraize-built";
const alsoFrom2026 = ["snapshot", "phone-unlock", "satchel", "edgepad", "passkey-qr", "cashflow", "vrmac", "opencode-annotate"];

const plain = (href: string) => (/^(#|\/|https:\/\/|mailto:)/.test(href) ? href : "#work");

function Words({ text }: { text: string }) {
  return text.split(" ").map((word, index) => <Fragment key={`${word}${index}`}><span data-word="" data-part="words" className="word">{word}</span>{" "}</Fragment>);
}

const ratioOf = (block: Block) => {
  const media = projectNamed(block.props.name ?? "")?.media;
  return Math.max(0.72, media ? media.width / media.height : 1);
};

function Project({ block, shape }: { block: Block; shape: "wide" | "wide-right" | "row" }) {
  const known = projectNamed(block.props.name ?? "");
  const media = known?.media;
  const ratio = shape === "row" ? ratioOf(block) : 1.6;
  const live = known?.links.find((link) => !link.href.includes("github.com"));
  const code = known?.links.find((link) => link.href.includes("github.com"));
  return (
    <article className={`project project--${shape}`} data-block={keyOf(block.id)} style={{ ["--ratio" as string]: ratio }}>
      <div className="project__stand">
        <div className="frame" data-part="frame" data-ledge="top" data-lamp="">
          {media
            ? <Image src={media.src} alt={media.alt} width={media.width} height={media.height} sizes={shape === "row" ? "(max-width: 760px) 92vw, 60vw" : "(max-width: 760px) 92vw, 820px"} loading={shape === "wide" ? "eager" : "lazy"} />
            : <span className="frame__name" aria-hidden="true">{(block.props.name ?? "New").slice(0, 18)}</span>}
        </div>
        <i className="shelf shelf--own" data-ledge="shelf" aria-hidden="true" />
      </div>
      <div className="project__label">
        <div data-part="text">
          <h3>{known ? <Link href={`/work/${known.slug}`}>{known.title}</Link> : block.props.name || "Untitled"}</h3>
          <p className="project__line">{block.props.line}</p>
          {block.body && <p className="project__text">{block.body}</p>}
        </div>
        {known && (
          <p className="project__links" data-part="plate">
            {live && <a href={live.href} target="_blank" rel="noreferrer">{live.label}</a>}
            <Link href={`/work/${known.slug}`} aria-label={`How I built ${known.title}`}>How it’s built</Link>
            {code && <a href={code.href} target="_blank" rel="noreferrer" aria-label={`${known.title} source code`}>Code</a>}
            {known.privateCode && <span>Private code</span>}
          </p>
        )}
      </div>
    </article>
  );
}

function More({ block }: { block: Block }) {
  const items = alsoFrom2026.map((slug) => projects.find((item) => item.slug === slug)).filter((item) => !!item);
  return (
    <section className="more" data-block={keyOf(block.id)} aria-labelledby="more-title">
      <h2 id="more-title" data-part="text">{block.props.title}</h2>
      <ul>
        {items.map((item) => (
          <li key={item.slug} data-part="text"><Link href={`/work/${item.slug}`}><strong>{item.title}</strong><span>{item.line}</span></Link></li>
        ))}
      </ul>
      <p data-part="plate" className="more__all"><Link className="button button--plain" href="/work">All {projects.length} projects</Link></p>
    </section>
  );
}

function Contact({ block }: { block: Block }) {
  return (
    <section className="contact" id="contact" data-block={keyOf(block.id)} aria-labelledby="contact-title">
      <h2 id="contact-title"><Words text={block.props.title ?? ""} /></h2>
      <p data-part="text" className="contact__text">{siteConfig.availability}</p>
      <div className="contact__links">
        <a className="button" data-part="plate" href={contactHref}>{siteConfig.contact.email}</a>
        <a className="button button--plain" data-part="plate" href={siteConfig.contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a className="button button--plain" data-part="plate" href={siteConfig.contact.github} target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </section>
  );
}

/** Lays the blocks out: a hero, then rows of pictures standing on shelves, then the rest. */
function Page({ blocks }: { blocks: Block[] }) {
  const out: ReactNode[] = [];
  let hero: ReactNode[] = [];
  let buttons: ReactNode[] = [];
  let row: Block[] = [];
  let jobs: Block[] = [];
  let wides = 0;
  let started = false;
  const flushButtons = () => { if (buttons.length) { hero.push(<div className="buttons" key={`b${hero.length}`}>{buttons}</div>); buttons = []; } };
  const flushHero = () => {
    flushButtons();
    if (hero.length && !started) hero.push(<PlayRow key="play" />);
    if (hero.length) out.push(<section className={started ? "passage" : "hero"} key={`h${out.length}`} aria-label={started ? undefined : "Introduction"}>{hero}</section>);
    hero = [];
    started = true;
  };
  const flushRow = () => {
    if (!row.length) return;
    const items = row;
    out.push(
      <div className="row" key={`r${keyOf(items[0].id)}`} style={{ gridTemplateColumns: items.map((item) => `minmax(0, ${ratioOf(item).toFixed(3)}fr)`).join(" ") }}>
        {items.map((block) => <Project block={block} shape="row" key={block.id} />)}
        <i className="shelf" data-ledge="shelf" aria-hidden="true" />
      </div>,
    );
    row = [];
  };
  const flushJobs = () => {
    if (!jobs.length) return;
    out.push(
      <div className="jobs" key={`j${out.length}`}>
        {jobs.map((block) => (
          <article key={block.id} data-block={keyOf(block.id)}>
            <div data-part="text"><h3>{block.props.at}</h3><p>{block.props.as}</p></div>
            <p data-part="text">{block.body}</p>
          </article>
        ))}
      </div>,
    );
    jobs = [];
  };
  const flush = () => { flushHero(); flushRow(); flushJobs(); };

  for (const block of blocks) {
    const key = keyOf(block.id);
    if (block.tag !== "Project") flushRow();
    if (block.tag !== "Job") flushJobs();
    if (block.tag === "Headline") {
      hero.push(<h1 key={block.id} data-block={key}><Words text={block.body} /></h1>);
      if (!started) hero.push(<i className="shelf" data-ledge="shelf" aria-hidden="true" key="shelf" />);
    } else if (block.tag === "Text") { flushButtons(); hero.push(<p className="lead" key={block.id} data-block={key} data-part="text">{block.body}</p>); }
    else if (block.tag === "Button") buttons.push(<a className={`button${block.props.look === "plain" ? " button--plain" : ""}`} key={block.id} data-block={key} data-part="plate" href={plain(block.props.to ?? "")}>{block.body}</a>);
    else {
      flushHero();
      if (block.tag === "Hours") out.push(<Hours key={block.id} blockKey={key} title={block.props.title ?? ""} />);
      if (block.tag === "Section") out.push(<header className="title" id={block.props.id} key={block.id} data-block={key}><h2><Words text={block.props.title ?? ""} /></h2></header>);
      if (block.tag === "Project") {
        if (block.props.size === "wide") {
          flushRow();
          out.push(<div className="row row--wide" key={block.id}><Project block={block} shape={wides % 2 ? "wide-right" : "wide"} /><i className="shelf" data-ledge="shelf" aria-hidden="true" /></div>);
          wides += 1;
        } else { row.push(block); if (row.length === 3 || row.reduce((sum, item) => sum + ratioOf(item), 0) > 3) flushRow(); }
      }
      if (block.tag === "More") out.push(<More key={block.id} block={block} />);
      if (block.tag === "Job") jobs.push(block);
      if (block.tag === "Contact") out.push(<Contact key={block.id} block={block} />);
    }
  }
  flush();
  return out;
}

export function HomePage() {
  const { stage, status, setTools } = useScene();
  const [text, setText] = useState(homeSource);
  const [source, setSource] = useState(homeSource);
  const read = useMemo(() => readSource(source), [source]);
  const draft = useMemo(() => readSource(text), [text]);
  const pieces = useMemo<Piece[]>(() => read.blocks.map((block) => ({ key: keyOf(block.id), raw: block.raw })), [read]);
  const desk = useRef<Desk | null>(null);
  const builder = useRef<Builder | null>(null);
  const before = useRef<Set<string> | null>(null);
  const [typing, setTyping] = useState(false);
  const [done, setDone] = useState(0);
  const [open, setOpen] = useState(false);
  const [built, setBuilt] = useState(true);
  const first = useRef(pieces);
  // The code window floats over everything, the crew included, so it lives outside the page.
  const body = useSyncExternalStore(never, () => document.body, () => null);

  const start = useCallback((made: NonNullable<typeof stage>) => {
    const list = first.current;
    if (!desk.current) return;
    builder.current?.stop();
    desk.current.pre.textContent = "";
    Builder.clear(list);
    document.documentElement.classList.remove("building");
    setBuilt(false); setDone(0);
    made.measure();
    const crew = new Builder(made, desk.current);
    builder.current = crew;
    crew.onTyping = setTyping;
    crew.onProgress = (count, of) => setDone(count / of);
    void crew.run(list).then(() => { if (builder.current === crew) { setBuilt(true); setTyping(false); try { sessionStorage.setItem(SEEN, "1"); } catch { /* private mode */ } } });
  }, []);

  // The show, once the scene is ready. Without the scene, or on a second visit, the page is simply finished.
  useEffect(() => {
    if (!stage) return;
    let gone = false;
    const wanted = document.documentElement.classList.contains("building");
    if (!wanted) return;
    const patience = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 9000));
    void Promise.race([stage.sceneReady, patience]).then((ready) => {
      if (gone) return;
      if (ready) start(stage); else Builder.finish();
    });
    return () => { gone = true; };
  }, [stage, start]);
  useEffect(() => () => { builder.current?.stop(); Builder.finish(); }, []);

  const skip = useCallback(() => {
    builder.current?.skip();
    if (!builder.current) Builder.finish();
    try { sessionStorage.setItem(SEEN, "1"); } catch { /* private mode */ }
  }, []);

  // A device that can't keep up gets the finished page.
  useEffect(() => { if (status?.crawling && !built) skip(); }, [status?.crawling, built, skip]);

  // An edit waits a moment, then only the changed pieces are swapped.
  useEffect(() => {
    if (text === source) return;
    const timer = setTimeout(() => setSource(text), 650);
    return () => clearTimeout(timer);
  }, [text, source]);
  useIsoLayoutEffect(() => {
    const now = new Set(pieces.map((piece) => piece.key));
    const old = before.current;
    before.current = now;
    if (!old || !stage) return;
    const fresh = pieces.filter((piece) => !old.has(piece.key)).map((piece) => piece.key);
    if (!fresh.length) { stage.measure(); return; }
    const target = blockFor(fresh[0]);
    if (target) {
      const box = boxOf(target);
      if (box.top < 60 || box.top > innerHeight * 0.55) window.scrollTo({ top: Math.max(0, box.top + scrollY - 130), behavior: "smooth" });
    }
    if (desk.current) void new Builder(stage, desk.current).replace(fresh);
  }, [pieces, stage]);

  const edit = useCallback((on: boolean) => { if (on && builder.current) skip(); setOpen(on); }, [skip]);

  const onDesk = useCallback((made: Desk) => { desk.current = made; }, []);
  const replay = useCallback(() => {
    if (!stage) return;
    setText(homeSource); setSource(homeSource); setOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    setTimeout(() => start(stage), 60);
  }, [stage, start]);
  useEffect(() => { setTools({ edit: () => edit(true), replay, editing: open }); return () => setTools(null); }, [setTools, edit, replay, open]);

  return (
    <>
      <main id="main-content" className="home" tabIndex={-1}><Page blocks={read.blocks} /></main>
      {body && createPortal(<CodeWindow
        onDesk={onDesk} text={text} onText={setText} problem={draft.problems[0] ?? null} changed={text !== homeSource}
        onUndo={() => { setText(homeSource); setSource(homeSource); }} open={open} onOpen={edit} built={built} typing={typing} progress={done} onSkip={skip}
        building={!!status?.building}
      />, body)}
    </>
  );
}
