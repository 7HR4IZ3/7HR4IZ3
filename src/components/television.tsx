"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Demo, DemoDialog } from "@/components/demo";
import { useDesk } from "@/components/desk";
import { Icon, type IconName } from "@/components/icons";
import { useScene } from "@/components/scene";
import { CodeLine, CodeScreen, CodeText } from "@/models/code";
import type { Stage } from "@/stage/engine";
import { demos, demoKind, hasDemo } from "@/content/demos";
import { broadcastSources } from "@/content/projects";

// Broadcast device geometry. The evidence is broadcast at 224×140 and upscaled
// with pixelated rendering — the dither pattern is the resolution.
const SCREEN_W = 224;
const SCREEN_H = 140;

const BONE = "#f7f1e1";
const BONE_RGB = [247, 241, 225] as const;
const INK = "#14110c";
const INK_RGB = [20, 17, 12] as const;

// 8×8 Bayer matrix, normalized to (0..1).
const BAYER_8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
].map((value) => (value + 0.5) / 64);

const STATIC_BURST_MS = 140; // ~6–8 frames of noise per channel change
const POWER_ON_MS = 480; // longer burst when the device first receives a channel
const RESOLVE_MS = 1500; // how long the 1-bit picture shows before the working demo is loaded

// Pictures are kept between visits to a channel, so none is decoded twice.
const pictures = new Map<string, HTMLImageElement>();
let imageLoadRevision = 0;
function pictureOf(src: string) {
  let image = pictures.get(src);
  if (!image) {
    image = new Image();
    image.onload = image.onerror = () => { imageLoadRevision += 1; window.dispatchEvent(new Event("tv")); };
    image.src = src;
    pictures.set(src, image);
  }
  return image;
}

// Some assets decode (onload, naturalWidth set) but paint nothing into a canvas —
// those are pulled from rotation and the channel falls back to live tuning noise.
const blankImages = new WeakSet<HTMLImageElement>();

function isBlankDraw(frame: ImageData, image: HTMLImageElement): boolean {
  const data = frame.data;
  let high = 0;
  let low = 255;
  for (let index = 0; index < data.length; index += 4) {
    const level = (data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114) | 0;
    if (level < low) low = level;
    if (level > high) high = level;
  }
  if (high - low <= 2) {
    blankImages.add(image);
    return true;
  }
  return false;
}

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

function drawEvidence(off: CanvasRenderingContext2D, image: HTMLImageElement) {
  const naturalWidth = image.naturalWidth;
  const naturalHeight = image.naturalHeight;
  if (!naturalWidth || !naturalHeight) return false;
  off.fillStyle = BONE;
  off.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const scale = Math.max(SCREEN_W / naturalWidth, SCREEN_H / naturalHeight);
  const drawWidth = naturalWidth * scale;
  const drawHeight = naturalHeight * scale;
  off.drawImage(image, (SCREEN_W - drawWidth) / 2, (SCREEN_H - drawHeight) / 2, drawWidth, drawHeight);

  const frame = off.getImageData(0, 0, SCREEN_W, SCREEN_H);
  if (isBlankDraw(frame, image)) return false;
  const data = frame.data;

  // Auto-levels: stretch luminance between its 8th and 88th percentiles so
  // pale captures and dark screenshots both land in a readable middle tonality.
  const histogram = new Array<number>(256).fill(0);
  for (let index = 0; index < data.length; index += 4) {
    const level = (data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114) | 0;
    histogram[level] += 1;
  }
  const pixelCount = SCREEN_W * SCREEN_H;
  let low = 0;
  let high = 255;
  let accumulated = 0;
  for (let value = 0; value < 256; value++) {
    accumulated += histogram[value];
    if (accumulated >= pixelCount * 0.08) { low = value; break; }
  }
  accumulated = 0;
  for (let value = 255; value >= 0; value--) {
    accumulated += histogram[value];
    if (accumulated >= pixelCount * 0.12) { high = value; break; }
  }
  const span = Math.max(8, high - low);

  for (let y = 0; y < SCREEN_H; y++) {
    const bayerRow = (y & 7) * 8;
    for (let x = 0; x < SCREEN_W; x++) {
      const index = (y * SCREEN_W + x) * 4;
      const level = data[index] * 0.299 + data[index + 1] * 0.587 + data[index + 2] * 0.114;
      const tone = Math.min(1, Math.max(0, (level - low) / span));
      const ink = tone + (BAYER_8[bayerRow + (x & 7)] - 0.5) * 0.58 < 0.5;
      if (ink) {
        data[index] = INK_RGB[0];
        data[index + 1] = INK_RGB[1];
        data[index + 2] = INK_RGB[2];
      } else {
        data[index] = BONE_RGB[0];
        data[index + 1] = BONE_RGB[1];
        data[index + 2] = BONE_RGB[2];
      }
      data[index + 3] = 255;
    }
  }
  off.putImageData(frame, 0, 0);
  return true;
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
 * always has: static, then the real capture in 1-bit dither, and then a working
 * demo of the project. The coder sits on top of it, so it is also
 * where the page's own code is typed.
 */
export function Television() {
  const { stage, status } = useScene();
  const desk = useDesk();
  const chapter = useChannel(stage);
  const tube = useRef<HTMLCanvasElement>(null);
  const chassis = useRef<HTMLDivElement>(null);
  const state = useRef({ channel: -1, src: "", slug: "", burst: 0, drawn: "", tiltX: 0, tiltY: 0, x: 0, y: 0 });
  const [resolved, setResolved] = useState<string | null>(null);
  const [up, setUp] = useState<string | null>(null); // the demo that has drawn its first picture
  const [broken, setBroken] = useState<string[]>([]); // those that wouldn't start: their picture stays
  const [open, setOpen] = useState(false);
  const fix = useFix(stage);
  const bigger = useRef<HTMLButtonElement>(null);

  const entry = chapter >= 2 ? desk.projects[chapter - 2] : undefined;
  const project = entry?.project;
  const src = project ? broadcastSources[project.slug]?.src ?? project.media?.src ?? "" : "";
  const channel = chapter === 1 ? 1 : project ? chapter : 0;
  const demo = project && hasDemo(project.slug) && !broken.includes(project.slug) ? project.slug : null;
  const showCode = desk.editing || desk.opening;
  const showDemo = !!demo && !showCode && desk.line === null && !open && resolved === entry!.id;

  useEffect(() => {
    const now = state.current;
    const slug = entry?.id ?? "";
    if (now.channel === channel && now.slug === slug) return;
    const first = now.channel === -1;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    Object.assign(now, { channel, src, slug, drawn: "", burst: calm ? 0 : Math.max(performance.now(), now.burst) + (first ? POWER_ON_MS : STATIC_BURST_MS) });
    window.dispatchEvent(new Event("tv"));
    const wait = setTimeout(() => setResolved(slug), calm ? 0 : RESOLVE_MS);
    return () => clearTimeout(wait);
  }, [channel, src, entry?.id]);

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
      const key = `${set.slug}:${set.channel}:${imageLoadRevision}`;
      if (key === set.drawn) return;
      set.drawn = key;
      if (!set.src) drawTestCard(pen!);
      else {
        const image = pictureOf(set.src);
        if (!image.complete || !image.naturalWidth || blankImages.has(image) || !drawEvidence(pen!, image)) drawStatic(pen!);
      }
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
          <canvas ref={tube} className="bcast__tube" width={SCREEN_W} height={SCREEN_H} role="img" aria-label={project ? `${project.title}, a real capture in 1-bit dither` : "A test card"} aria-hidden={live && (!showDemo || up === demo) ? true : undefined} />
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
