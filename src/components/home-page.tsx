"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Code } from "@/apps/code";
import { HomeContext, type HomeTools } from "@/apps/kaizen";
import { ProjectWindow } from "@/components/project-window";
import { Room, useScene } from "@/components/scene";
import { Capsule, Window } from "@/components/window";
import { CODE, crewFor, homeSource, hourFor, projectNamed, readSource, ringOf } from "@/content/home-source";
import { arrange, sizeOf, working } from "@/content/rooms";
import { Builder } from "@/stage/builder";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
const SEEN = "thraize-built";
const remember = () => { try { sessionStorage.setItem(SEEN, "1"); } catch { /* private mode */ } };

export function HomePage() {
  const { stage, status } = useScene();
  const [text, setText] = useState(homeSource);
  const [source, setSource] = useState(homeSource);
  const home = useMemo(() => readSource(source), [source]);
  const draft = useMemo(() => readSource(text), [text]);
  const [typed, setTyped] = useState(0);
  const [landed, setLanded] = useState<number[]>([]);
  const [built, setBuilt] = useState(true);
  const [open, setOpen] = useState(false);
  const builder = useRef<Builder | null>(null);

  const windows = useMemo(() => {
    const list = ringOf(home.blocks).map((block) => ({ id: block.id!, project: block.id === CODE ? undefined : projectNamed(block.props.app ?? "") }));
    const spots = arrange(list.map(({ id, project }) => (id === CODE ? working.openhub : sizeOf(project))), list.findIndex(({ id }) => id === CODE));
    return list.map((item, index) => ({ ...item, spot: spots[index] }));
  }, [home]);
  const name = home.blocks.find((block) => block.tag === "Name");
  const does = home.blocks.find((block) => block.tag === "Does");
  const light = home.blocks.find((block) => block.tag === "Sky")?.props.light;
  const size = home.blocks.find((block) => block.tag === "Crew")?.props.size;

  const start = useCallback((made: NonNullable<typeof stage>) => {
    builder.current?.stop();
    const { blocks } = readSource(homeSource);
    made.clear(blocks.filter((block) => block.id && block.id !== CODE).map((block) => block.id!));
    document.documentElement.classList.remove("building");
    setBuilt(false); setTyped(0); setLanded([]);
    const crew = new Builder(made, { typed: setTyped, landed: (line) => setLanded((now) => [...now, line]) });
    builder.current = crew;
    void crew.run(homeSource, blocks).then(() => { if (builder.current === crew) { setBuilt(true); remember(); } });
  }, []);

  // The show, once the scene is ready. Without the scene, or on a second visit, the page is simply finished.
  useEffect(() => {
    if (!stage || !document.documentElement.classList.contains("building")) return;
    let gone = false;
    const patience = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 9000));
    void Promise.race([stage.sceneReady, patience]).then((ready) => { if (gone) return; if (ready) start(stage); else Builder.finish(); });
    return () => { gone = true; };
  }, [stage, start]);
  useEffect(() => () => { builder.current?.stop(); Builder.finish(); }, []);
  // Someone who came for one window goes straight to it.
  useEffect(() => {
    if (!stage) return;
    const visit = () => { const to = { "#contact": "satchel", "#work": "macland" }[location.hash] ?? location.hash.slice(1); if (to) stage.go(to); };
    visit();
    window.addEventListener("hashchange", visit);
    return () => window.removeEventListener("hashchange", visit);
  }, [stage]);

  const skip = useCallback(() => { builder.current?.skip(); if (!builder.current) Builder.finish(); remember(); }, []);
  // A device that can't keep up gets the finished page.
  useEffect(() => { if (status?.crawling && !built) skip(); }, [status?.crawling, built, skip]);

  // An edit waits a moment, and then the crew brings in only what it changed.
  useEffect(() => {
    if (text === source) return;
    const timer = setTimeout(() => setSource(text), 600);
    return () => clearTimeout(timer);
  }, [text, source]);
  const writing = useRef(false);
  useEffect(() => { writing.current = open; }, [open]);
  const known = useRef<Set<string> | null>(null);
  useIsoLayoutEffect(() => {
    const now = new Set(windows.map((item) => item.id));
    const before = known.current;
    known.current = now;
    if (!before || !stage) return;
    stage.sync();
    const fresh = windows.filter((item) => !before.has(item.id)).map((item) => item.id);
    if (!fresh.length) return;
    stage.clear(fresh);
    const goal = stage.windows.get(fresh[0]);
    // Look over at what the line brought in, then come back to the code if it's still being written.
    if (goal) stage.face(goal.home);
    void stage.wait(0.5).then(async () => {
      const all: Promise<void>[] = [];
      for (const id of fresh) { all.push(stage.bring(id)); await stage.wait(0.4); }
      await Promise.all(all);
      await stage.wait(0.7);
      const code = stage.windows.get(CODE);
      if (writing.current && code) stage.face(code.home);
    });
  }, [windows, stage]);
  const lit = useRef<string | undefined>(light);
  useEffect(() => { if (stage && lit.current !== light) void stage.slideTo(hourFor(light)); lit.current = light; }, [stage, light]);
  const sized = useRef<string | undefined>(size);
  useEffect(() => { if (stage && sized.current !== size) stage.setCrew(crewFor(size)); sized.current = size; }, [stage, size]);

  const undo = useCallback(() => { setText(homeSource); setSource(homeSource); }, []);
  const edit = useCallback((on: boolean) => { setOpen(on); if (stage) { stage.go(CODE); stage.seat(on ? "sip" : "sit"); } }, [stage]);
  const replay = useCallback(() => { if (!stage) return; undo(); setOpen(false); stage.seat("type"); setTimeout(() => start(stage), 80); }, [stage, start, undo]);
  const jobs = useMemo(() => windows.map((item) => item.id), [windows]);
  const done = status?.set ?? jobs;
  const tools = useMemo<HomeTools>(() => ({ rebuild: replay, skip, jobs, done }), [replay, skip, jobs, done]);

  return (
    <HomeContext.Provider value={tools}>
      <main id="main-content" tabIndex={-1}>
        <Capsule title={(name?.body || "Thraize").slice(0, 24)} line={(does?.body || "Full-stack engineer").slice(0, 40)} free />
        <Room start={CODE} label="Work, in windows around you. Left and right arrow keys turn.">
          {windows.map(({ id, project, spot }) => (id === CODE
            ? (
              <Window key={id} id={id} spot={spot} label="OpenHub" kind="is-code" coder fixed tint="246,211,122" project={projectNamed("OpenHub")}>
                <Code text={text} typed={typed} landed={landed} built={built} open={open} changed={text !== homeSource} problem={draft.problem} onText={setText} onOpen={edit} onUndo={undo} onSkip={skip} onReplay={replay} canBuild={!!status?.scene}
                  onLine={(line) => { const to = home.blocks.find((block) => block.line === line)?.id; if (to) stage?.go(to); }} />
              </Window>
            )
            : project && <ProjectWindow key={id} id={id} spot={spot} project={project} room={windows} />))}
        </Room>
      </main>
    </HomeContext.Provider>
  );
}
