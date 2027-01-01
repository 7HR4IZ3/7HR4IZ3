"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useScene } from "@/components/scene";
import { homeSource, hourFor, paceFor, projectNamed, readSource, type Block, type Home } from "@/content/home-source";
import type { Project } from "@/content/projects";
import { Builder } from "@/stage/builder";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const SEEN = "thraize-built";
const remember = () => { try { sessionStorage.setItem(SEEN, "1"); } catch { /* private mode */ } };

type Desk = {
  text: string; home: Home; problem: Home["problem"]; projects: { id: string; project: Project }[]; changed: boolean;
  typed: number; landed: number[]; opening: boolean; line: string | null; built: boolean; editing: boolean; canBuild: boolean;
  setText: (text: string) => void; edit: (on: boolean) => void; undo: () => void; replay: () => void; skip: () => void;
};
const first = readSource(homeSource);
const listOf = (blocks: Block[]) => blocks.flatMap((block) => { const project = block.tag === "Project" ? projectNamed(block.props.app ?? "") : undefined; return project ? [{ id: block.id, project }] : []; });
const none = () => undefined;
const DeskContext = createContext<Desk>({ text: homeSource, home: first, problem: null, projects: listOf(first.blocks), changed: false, typed: 0, landed: [], opening: false, line: null, built: true, editing: false, canBuild: false, setText: none, edit: none, undo: none, replay: none, skip: none });
export const useDesk = () => useContext(DeskContext);

/** The home page's code: what it says, who is typing it, and what a visitor has changed. */
export function DeskProvider({ here, children }: { here: boolean; children: ReactNode }) {
  const { stage, status } = useScene();
  const [text, setText] = useState(homeSource);
  const [source, setSource] = useState(homeSource);
  const home = useMemo(() => readSource(source), [source]);
  const problem = useMemo(() => readSource(text).problem, [text]);
  const list = useMemo(() => listOf(home.blocks), [home]);
  const [typed, setTyped] = useState(0);
  const [landed, setLanded] = useState<number[]>([]);
  const [opening, setOpening] = useState(false);
  const [line, setLine] = useState<string | null>(null);
  const [built, setBuilt] = useState(true);
  const [editing, setEditing] = useState(false);
  const builder = useRef<Builder | null>(null);

  const start = useCallback((made: NonNullable<typeof stage>) => {
    builder.current?.stop();
    const { blocks } = readSource(homeSource);
    Builder.clear(blocks);
    made.measure();
    document.documentElement.classList.remove("building");
    setBuilt(false); setTyped(0); setLanded([]); setLine(null);
    const crew = new Builder(made, { typed: setTyped, line: setLine, opening: (on) => { setOpening(on); if (!on) remember(); }, landed: (at) => setLanded((now) => [...now, at]) });
    builder.current = crew;
    void crew.run(homeSource, blocks).then(() => { if (builder.current === crew) setBuilt(true); });
  }, []);

  // The show, once the crew is here. Without them, or on a second visit, the page is simply finished.
  useEffect(() => {
    if (!here || !stage || !document.documentElement.classList.contains("building")) return;
    let gone = false;
    const patience = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 9000));
    void Promise.race([stage.sceneReady, patience]).then((ready) => { if (gone) return; if (ready && window.scrollY < 80) start(stage); else Builder.finish(); });
    return () => { gone = true; };
  }, [here, stage, start]);
  useEffect(() => {
    if (!here) return;
    return () => { builder.current?.stop(); builder.current = null; Builder.finish(); setBuilt(true); setOpening(false); setLine(null); setEditing(false); };
  }, [here]);

  const skip = useCallback(() => { builder.current?.skip(); if (!builder.current) Builder.finish(); remember(); }, []);
  // A device that can't keep up gets the finished page.
  useEffect(() => { if (status?.crawling && !built) skip(); }, [status?.crawling, built, skip]);

  // An edit waits a moment, and then the crew brings in only what it changed.
  useEffect(() => {
    if (text === source) return;
    const timer = setTimeout(() => setSource(text), 500);
    return () => clearTimeout(timer);
  }, [text, source]);
  const headline = home.blocks.find((block) => block.tag === "Headline")?.body;
  const known = useRef<Map<string, string> | null>(null);
  useIsoLayoutEffect(() => {
    const now = new Map(home.blocks.map((block) => [block.id, block.tag === "Headline" ? block.body : block.tag]));
    const before = known.current;
    known.current = now;
    if (!before || !stage || !here) return;
    stage.measure();
    void Builder.replace(stage, [...now.keys()].filter((id) => before.get(id) !== now.get(id)));
  }, [home, headline, stage, here]);
  const light = home.blocks.find((block) => block.tag === "Light")?.props.at;
  const pace = home.blocks.find((block) => block.tag === "Crew")?.props.pace;
  const lit = useRef(light);
  useEffect(() => { if (stage && lit.current !== light) void stage.slideTo(hourFor(light)); lit.current = light; }, [stage, light]);
  const paced = useRef(pace);
  useEffect(() => { if (stage && paced.current !== pace) stage.setPace(paceFor(pace)); paced.current = pace; }, [stage, pace]);

  const undo = useCallback(() => { setText(homeSource); setSource(homeSource); }, []);
  const edit = useCallback((on: boolean) => { setEditing(on); stage?.seat(on ? "sip" : "sit"); }, [stage]);
  const replay = useCallback(() => {
    if (!stage) return;
    undo(); setEditing(false);
    window.scrollTo({ top: 0 });
    setTimeout(() => start(stage), 120);
  }, [stage, start, undo]);
  const canBuild = !!status?.scene;
  const value = useMemo<Desk>(() => ({ text, home, problem, projects: list, changed: text !== homeSource, typed, landed, opening, line, built, editing, canBuild, setText, edit, undo, replay, skip }), [text, home, problem, list, typed, landed, opening, line, built, editing, canBuild, edit, undo, replay, skip]);
  return <DeskContext.Provider value={value}>{children}</DeskContext.Provider>;
}
