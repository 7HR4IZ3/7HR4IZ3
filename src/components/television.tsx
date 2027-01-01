"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Demo, DemoDialog } from "@/components/demo";
import { useDesk } from "@/components/desk";
import { Icon, type IconName } from "@/components/icons";
import { Preview } from "@/components/preview";
import { useScene } from "@/components/scene";
import { CodeLine, CodeScreen, CodeText } from "@/models/code";
import type { Stage } from "@/stage/engine";
import { demos, demoKind, hasDemo } from "@/content/demos";

// What the set draws by itself, static and the test card, is 224 by 140 and scaled up hard.
const SCREEN_W = 224;
const SCREEN_H = 140;

const BONE = "#f7f1e1";
const BONE_RGB = [247, 241, 225] as const;
const INK = "#14110c";
const INK_RGB = [20, 17, 12] as const;

const STATIC_BURST_MS = 140; // ~6–8 frames of noise per channel change
const POWER_ON_MS = 480; // longer burst when the device first receives a channel
function drawStatic(off: CanvasRenderingContext2D, density = 0.42) {
  const noise = off.createImageData(SCREEN_W, SCREEN_H);
  const data = noise.data;
  for (let index = 0; index < data.length; index += 4) {
    const ink = Math.random() < density;
    data[index] = ink ? INK_RGB[0] : BONE_RGB[0];
    data[index + 1] = ink ? INK_RGB[1] : BONE_RGB[1];
    data[index + 2] = ink ? INK_RGB[2] : BONE_RGB[2];
    data[index + 3] = 255;
  }
  off.putImageData(noise, 0, 0);
}

// Weak-signal channel: light noise with a rolling scan band and a call sign.
function drawTuning(off: CanvasRenderingContext2D, now: number) {
  off.fillStyle = BONE;
  off.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const frame = off.getImageData(0, 0, SCREEN_W, SCREEN_H);
  const data = frame.data;
  const bandY = (now * 0.045) % (SCREEN_H + 80) - 40;
  for (let y = 0; y < SCREEN_H; y++) {
    const falloff = Math.max(0, 1 - Math.abs(y - bandY) / 26);
    const density = 0.09 + falloff * 0.5;
    for (let x = 0; x < SCREEN_W; x++) {
      if (Math.random() >= density) continue;
      const index = (y * SCREEN_W + x) * 4;
      data[index] = INK_RGB[0];
      data[index + 1] = INK_RGB[1];
      data[index + 2] = INK_RGB[2];
      data[index + 3] = 255;
    }
  }
  off.putImageData(frame, 0, 0);
  off.fillStyle = INK;
  off.font = "700 10px ui-monospace, Menlo, monospace";
  off.textAlign = "center";
  off.fillText("TUNING…", SCREEN_W / 2 + 1, SCREEN_H / 2 + 4);
}

function drawTestCard(off: CanvasRenderingContext2D) {
  off.fillStyle = BONE;
  off.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const centerX = SCREEN_W / 2;
  const centerY = 64;
  off.strokeStyle = INK;
  off.lineWidth = 2;
  off.strokeRect(8.5, 8.5, SCREEN_W - 17, SCREEN_H - 17);
  for (const radius of [50, 38, 26, 14]) {
    off.beginPath();
    off.arc(centerX, centerY, radius, 0, Math.PI * 2);
    off.stroke();
  }
  off.fillStyle = INK;
  off.beginPath();
  off.arc(centerX, centerY, 4, 0, Math.PI * 2);
  off.fill();
  off.lineWidth = 1;
  off.beginPath();
  off.moveTo(9, centerY);
  off.lineTo(SCREEN_W - 9, centerY);
  off.moveTo(centerX, 9);
  off.lineTo(centerX, SCREEN_H - 9);
  off.stroke();
  for (const [cornerX, cornerY] of [[14, 14], [SCREEN_W - 30, 14], [14, SCREEN_H - 22], [SCREEN_W - 30, SCREEN_H - 22]]) {
    off.fillRect(cornerX, cornerY, 16, 7);
  }
  off.fillStyle = INK;
  off.font = "700 9px ui-monospace, Menlo, monospace";
  off.textAlign = "left";
  off.fillText("THRAIZE", 15, 33);
  off.textAlign = "center";
  off.font = "700 11px ui-monospace, Menlo, monospace";
  off.fillText("SIGNAL BUREAU", centerX + 1, SCREEN_H - 18);
  off.font = "600 8px ui-monospace, Menlo, monospace";
  off.fillText("CH 00", centerX + 1, SCREEN_H - 30);
}

/** Where each channel sits in the page: 0 is the test card, then the record, then a channel for each project. */
function useChannel(stage: Stage | null) {
  const [chapter, setChapter] = useState(0);
  useEffect(() => {
    // Where the chapters are changes only with the layout, so scrolling needs no more than a sum.
    let places: { at: number; top: number; bottom: number }[] = [];
    const read = () => {
      const top = stage?.top ?? window.scrollY;
      const line = top + window.innerHeight * 0.48;
      let best = -1;
      let near = Infinity;
      for (const place of places) {
        if (place.bottom <= top || place.top >= top + window.innerHeight) continue;
        const distance = Math.abs((place.top + place.bottom) / 2 - line);
        if (distance < near) { near = distance; best = place.at; }
      }
      if (best >= 0) setChapter(best);
    };
    const survey = () => {
      const top = window.scrollY;
      if (document.documentElement.dataset.held === undefined) places = [...document.querySelectorAll<HTMLElement>("[data-chapter]")].map((element) => { const box = element.getBoundingClientRect(); return { at: Number(element.dataset.chapter), top: box.top + top, bottom: box.bottom + top }; });
      read();
    };
    const sizes = new ResizeObserver(survey);
    const sheet = document.querySelector("[data-scene-sheet]");
    if (sheet) sizes.observe(sheet);
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", survey);
    return () => { sizes.disconnect(); window.removeEventListener("scroll", read); window.removeEventListener("resize", survey); };
  }, [stage]);
  return chapter;
}

function Key({ icon, label, onClick, on, disabled }: { icon: IconName; label: string; onClick: () => void; on?: boolean; disabled?: boolean }) {
  return <button type="button" className="bcast__key" aria-label={label} data-name={label} aria-pressed={on} disabled={disabled} onClick={onClick}><Icon name={icon} size={18} /></button>;
}

/** What he is typing to put the page right, for as long as he types it. */
function useFix(stage: Stage | null) {
  const [line, setLine] = useState<string | null>(null);
  useEffect(() => stage?.watchFix(setLine), [stage]);
  return line;
}

/**
 * The television. It changes channel as you read down the page, the way it
 * always has: static, then the project in a few big pixels. Press it and the
 * picture gives way to a working demo, as sharp as the app itself. The coder sits on top of it, so it is also
 * where the page's own code is typed.
 */
export function Television() {
  const { stage, status } = useScene();
  const desk = useDesk();
  const chapter = useChannel(stage);
  const tube = useRef<HTMLCanvasElement>(null);
  const chassis = useRef<HTMLDivElement>(null);
  const state = useRef({ channel: -1, slug: "", burst: 0, drawn: "", tiltX: 0, tiltY: 0, x: 0, y: 0 });
  const [tuned, setTuned] = useState<string | null>(null); // the channel whose static has cleared
  const [wanted, setWanted] = useState<string | null>(null); // the demo someone has asked for
  const [up, setUp] = useState<string | null>(null); // the demo that has drawn its first picture
  const [broken, setBroken] = useState<string[]>([]); // those that wouldn't start: their picture stays
  const [open, setOpen] = useState(false);
  const fix = useFix(stage);
  const bigger = useRef<HTMLButtonElement>(null);

  const entry = chapter >= 2 ? desk.projects[chapter - 2] : undefined;
  const project = entry?.project;
  const channel = chapter === 1 ? 1 : project ? chapter : 0;
  const demo = project && hasDemo(project.slug) && !broken.includes(project.slug) ? project.slug : null;
  const showCode = desk.editing || desk.opening;
  const showDemo = !!demo && !showCode && desk.line === null && !open && wanted === entry!.id;
  const showPreview = !!project && !showCode && desk.line === null && tuned === entry!.id;

  useEffect(() => {
    const now = state.current;
    const slug = entry?.id ?? "";
    if (now.channel === channel && now.slug === slug) return;
    const first = now.channel === -1;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    Object.assign(now, { channel, slug, drawn: "", burst: calm ? 0 : Math.max(performance.now(), now.burst) + (first ? POWER_ON_MS : STATIC_BURST_MS) });
    window.dispatchEvent(new Event("tv"));
    const wait = setTimeout(() => { setTuned(slug); setWanted(null); setUp(null); }, calm ? 0 : first ? POWER_ON_MS : STATIC_BURST_MS);
    return () => clearTimeout(wait);
  }, [channel, entry?.id]);

  useEffect(() => {
    const canvas = tube.current;
    const box = chassis.current;
    const screen = canvas?.getContext("2d");
    if (!canvas || !box || !screen) return;
    const off = document.createElement("canvas");
    off.width = SCREEN_W;
    off.height = SCREEN_H;
    const pen = off.getContext("2d", { willReadFrequently: true });
    if (!pen) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = matchMedia("(hover: hover) and (pointer: fine)").matches && !calm;
    let frame = 0;
    let timer = 0;
    // The tube is drawn only while something on it changes: a burst of static, the tuning band, or the tilt catching up with the pointer.
    const wake = () => { if (!frame && !document.hidden) { clearTimeout(timer); timer = 0; frame = requestAnimationFrame(draw); } };
    const move = (event: PointerEvent) => { wake(); state.current.x = (event.clientX / window.innerWidth) * 2 - 1; state.current.y = (event.clientY / window.innerHeight) * -2 + 1; };
    if (fine) window.addEventListener("pointermove", move, { passive: true });
    function draw(now: number) {
      frame = 0;
      const set = state.current;
      if (fine && (Math.abs(set.y * -2 - set.tiltX) > 0.02 || Math.abs(set.x * -2.5 - set.tiltY) > 0.02)) {
        set.tiltX += (set.y * -2 - set.tiltX) * 0.08;
        set.tiltY += (set.x * -2.5 - set.tiltY) * 0.08;
        box!.style.setProperty("--bcast-tilt-x", `${set.tiltX.toFixed(2)}deg`);
        box!.style.setProperty("--bcast-tilt-y", `${set.tiltY.toFixed(2)}deg`);
        wake();
      }
      if (now < set.burst) { drawStatic(pen!); screen!.drawImage(off, 0, 0); wake(); return; }
      if (set.channel === 1 && !calm) {
        // Hidden behind the page, or only noise: a few pictures a second are plenty.
        const box = canvas!.getBoundingClientRect();
        const cover = document.elementFromPoint(box.left + box.width / 2, Math.min(innerHeight - 2, Math.max(2, box.top + box.height / 2)))?.closest("[data-cover]");
        if (!cover) { drawTuning(pen!, now); screen!.drawImage(off, 0, 0); }
        if (!timer) timer = window.setTimeout(() => { timer = 0; wake(); }, cover ? 400 : 80);
        return;
      }
      const key = `${set.slug}:${set.channel}`;
      if (key === set.drawn) return;
      set.drawn = key;
      if (set.channel === 0) drawTestCard(pen!); else drawStatic(pen!);
      screen!.drawImage(off, 0, 0);
    }
    window.addEventListener("tv", wake);
    document.addEventListener("visibilitychange", wake);
    wake();
    return () => { cancelAnimationFrame(frame); clearTimeout(timer); window.removeEventListener("tv", wake); document.removeEventListener("visibilitychange", wake); window.removeEventListener("pointermove", move); };
  }, []);

  const last = desk.projects.length + 1;
  const turn = (by: number) => {
    const next = Math.min(last, Math.max(0, (chapter === 1 ? (by > 0 ? 1 : 1) : channel) + by));
    const to = next === 1 ? (by > 0 ? 2 : 0) : next;
    document.querySelector(`[data-chapter="${to}"]`)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  };
  const name = showCode ? "THIS PAGE" : project ? (project.title.length > 14 ? project.shortTitle : project.title).toUpperCase() : channel === 1 ? "TUNING" : "TEST CARD";
  const number = String(showCode ? 0 : channel).padStart(2, "0");
  let live: ReactNode = null;
  if (showCode) live = <CodeScreen />;
  else if (desk.line !== null) live = <CodeLine text={desk.line} />;
  else if (showDemo) live = <Demo key={demo} slug={demo} title={project!.title} place="tv" onReady={() => setUp(demo)} onFail={() => setBroken((list) => [...list, demo])} onEscape={() => bigger.current?.focus()} />;

  return (
    <div className="bcast" role="region" aria-label="Television">
      <div className="bcast__chassis" ref={chassis} data-ledge="stuck" data-fixing={fix ? "" : undefined}>
        <div className="bcast__topbar" aria-hidden="true">
          <span className="bcast__reel"><i /><i /><i /></span>
          <span className="bcast__call">{showDemo && up === demo ? demoKind[demos[demo].kind].toUpperCase() : "THRAIZE SIGNAL BUREAU"}</span>
          <span className="bcast__lamp" data-busy={!desk.built || undefined} />
        </div>
        <div className="bcast__screen">
          <canvas ref={tube} className="bcast__tube" width={SCREEN_W} height={SCREEN_H} role="img" aria-label={project ? `${project.title}, in a few big pixels` : "A test card"} aria-hidden={live && (!showDemo || up === demo) ? true : undefined} />
          {showPreview && <Preview key={`picture-${entry!.id}`} slug={project!.slug} className="bcast__preview" moving />}
          {showPreview && demo && !showDemo && !open && <button type="button" className="bcast__try" aria-label={`Try ${project!.title}`} onClick={() => setWanted(entry!.id)}><span><Icon name="play" size={22} /></span></button>}
          {live && <div className="bcast__live" key={showCode ? "code" : desk.line !== null ? "line" : entry?.id} data-demo={showDemo ? (up === demo ? "on" : "wait") : undefined} role="group" aria-label={showCode ? "The code of this page" : project ? `A working demo of ${project.title}` : undefined}>{live}</div>}
          <span className="bcast__scanlines" aria-hidden="true" />
          <span className="bcast__tint" aria-hidden="true" />
        </div>
        <div className="bcast__caption">
          <p className="bcast__channel" hidden={!!fix}><span>CH {number}</span><b data-short={project && !showCode ? "" : undefined}> · {name}</b></p>
          {fix && <p className="bcast__fix" aria-hidden="true"><CodeText text={fix} /></p>}
          <div className="bcast__keys">
            {demo && !showCode && !desk.opening && <button type="button" ref={bigger} className="bcast__key" aria-label={`Open the ${project!.title} demo bigger`} data-name="Bigger" onClick={() => setOpen(true)}><Icon name="bigger" size={18} /></button>}
            <Key icon="down" label="Next channel" onClick={() => turn(1)} disabled={channel >= last} />
            <Key icon="up" label="Previous channel" onClick={() => turn(-1)} disabled={channel === 0} />
            {desk.opening
              ? <Key icon="skip" label="Finish the build now" onClick={desk.skip} />
              : <>
                {desk.canBuild && !desk.editing && <Key icon="again" label="Watch it being built again" onClick={desk.replay} />}
                {desk.changed && <Key icon="undo" label="Undo my changes" onClick={desk.undo} />}
                <Key icon={desk.editing ? "check" : "pencil"} label={desk.editing ? "Done" : "Edit this page"} on={desk.editing} onClick={() => desk.edit(!desk.editing)} />
              </>}
          </div>
        </div>
      </div>
      {open && demo && <DemoDialog slug={demo} title={project!.title} onClose={() => { setOpen(false); bigger.current?.focus(); }} />}
      <p className="sr-only" role="status">{status?.building && desk.opening ? "The crew is building this page." : ""}</p>
    </div>
  );
}
