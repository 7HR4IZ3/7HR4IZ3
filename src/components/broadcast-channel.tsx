"use client";

import { useEffect, useRef } from "react";
import { featuredProjects, broadcastEvidence } from "@/content/projects";
import type { PointerSignal } from "@/components/pointer-signal";

// Broadcast device geometry. The evidence is broadcast at 224×140 and upscaled
// with pixelated rendering — the dither pattern is the resolution.
const SCREEN_W = 224;
const SCREEN_H = 140;

const BONE = "#f7f1e1";
const BONE_RGB = [247, 241, 225] as const;
const INK = "#14110c";
const INK_RGB = [20, 17, 12] as const;

// CH labels 0–8. Channels 2–7 orbit the featured builds in featuredOrder,
// matching the machine-stage chapter contract.
const CHANNEL_NAMES = ["TEST CARD", "TUNING", "KAIZEN CODE", "SNAPSHOT", "VRMAC", "MOTION CUES", "OPENCODE ANNOTATE", "ACODE", "CLOSEDOWN"] as const;
const STATUS_NAMES = ["BUREAU IDENT", "SEARCHING", "SIGNAL LOCKED", "SIGNAL LOCKED", "SIGNAL LOCKED", "SIGNAL LOCKED", "SIGNAL LOCKED", "SIGNAL LOCKED", "TRANSMISSION ENDS"] as const;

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

// Evidence images are cached module-level so revisiting a channel never re-decodes.
// Creation is deferred to the first client-side draw: `new Image()` has no meaning on the server.
let channelImageCache: HTMLImageElement[] | null = null;
let imageLoadRevision = 0;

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

function channelImages(): HTMLImageElement[] {
  if (channelImageCache === null) {
    channelImageCache = broadcastEvidence.map((evidence) => {
      const image = new Image();
      image.onload = () => { imageLoadRevision += 1; };
      image.onerror = () => { imageLoadRevision += 1; };
      image.src = evidence.src;
      return image;
    });
  }
  return channelImageCache;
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
  off.fillText("THRAIZE", 15, 26);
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

function drawClosedown(off: CanvasRenderingContext2D) {
  off.fillStyle = BONE;
  off.fillRect(0, 0, SCREEN_W, SCREEN_H);
  const centerX = SCREEN_W / 2;
  const centerY = 62;
  off.strokeStyle = INK;
  off.lineWidth = 3;
  off.beginPath();
  off.arc(centerX, centerY, 46, 0, Math.PI * 2);
  off.stroke();
  off.lineWidth = 1.5;
  off.beginPath();
  off.arc(centerX, centerY, 30, 0, Math.PI * 2);
  off.stroke();
  off.fillStyle = INK;
  off.beginPath();
  off.arc(centerX, centerY, 6, 0, Math.PI * 2);
  off.fill();
  off.font = "700 10px ui-monospace, Menlo, monospace";
  off.textAlign = "center";
  off.fillText("TRANSMISSION ENDS", centerX + 1, SCREEN_H - 22);
  off.font = "600 8px ui-monospace, Menlo, monospace";
  off.fillText("THRAIZE — SIGNAL BUREAU", centerX + 1, 20);
}

type BroadcastState = {
  chapter: number;
  burstUntil: number;
  drawnKey: string;
  tiltX: number;
  tiltY: number;
};

/**
 * The broadcast device. A fixed-position CRT chassis rendering the featured
 * evidence as a 1-bit Bayer-dithered halftone over bone paper. Channels follow
 * the machine-stage chapters: ident, tuning, six resolved builds, closedown.
 * Channel changes fire a static burst; the render loop settles between draws.
 */
export function BroadcastChannel({ chapter, pointer }: { chapter: number; pointer: PointerSignal }) {
  const tubeRef = useRef<HTMLCanvasElement>(null);
  const chassisRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<BroadcastState>({ chapter: -1, burstUntil: 0, drawnKey: "", tiltX: 0, tiltY: 0 });

  const channel = chapter <= 1 ? chapter : chapter >= 8 ? 8 : chapter;
  const evidence = channel >= 2 && channel <= 7 ? featuredProjects[channel - 2] : undefined;
  const name = CHANNEL_NAMES[channel] ?? "TEST CARD";
  const status = STATUS_NAMES[channel] ?? "BUREAU IDENT";
  const label = `CH ${String(channel).padStart(2, "0")} · ${name}`;
  const screenLabel = evidence ? `${label}. ${evidence.title} evidence broadcast in 1-bit dither.` : label;

  // Channel change → static burst. The first burst is the power-on.
  useEffect(() => {
    const state = stateRef.current;
    if (state.chapter === chapter) return;
    const powerOn = state.chapter === -1;
    state.chapter = chapter;
    const now = performance.now();
    state.burstUntil = Math.max(now, state.burstUntil) + (powerOn ? POWER_ON_MS : STATIC_BURST_MS);
  }, [chapter]);

  useEffect(() => {
    const tube = tubeRef.current;
    const chassis = chassisRef.current;
    if (!tube || !chassis) return;
    const screen = tube.getContext("2d");
    if (!screen) return;
    const off = document.createElement("canvas");
    off.width = SCREEN_W;
    off.height = SCREEN_H;
    const offContext = off.getContext("2d", { willReadFrequently: true });
    if (!offContext) return;

    let animationFrame = 0;
    const frame = (now: number) => {
      animationFrame = requestAnimationFrame(frame);
      const state = stateRef.current;

      // Pointer tilt: the chassis leans toward the cursor, ±2.5°, eased.
      const pointerState = pointer.get();
      const targetTiltX = pointerState.active ? pointerState.y * -2 : 0;
      const targetTiltY = pointerState.active ? pointerState.x * -2.5 : 0;
      state.tiltX += (targetTiltX - state.tiltX) * 0.08;
      state.tiltY += (targetTiltY - state.tiltY) * 0.08;
      chassis.style.setProperty("--bcast-tilt-x", `${state.tiltX.toFixed(3)}deg`);
      chassis.style.setProperty("--bcast-tilt-y", `${state.tiltY.toFixed(3)}deg`);

      if (now < state.burstUntil) {
        drawStatic(offContext);
        screen.drawImage(off, 0, 0);
        return;
      }

      const channelIndex = state.chapter <= 1 ? state.chapter : state.chapter >= 8 ? 8 : state.chapter;
      if (channelIndex === 1) {
        // The tuning channel never settles: it stays alive between chapters.
        drawTuning(offContext, now);
        screen.drawImage(off, 0, 0);
        return;
      }

      if (channelIndex >= 2 && channelIndex <= 7) {
        const image = channelImages()[channelIndex - 2];
        if (blankImages.has(image)) {
          // Evidence physically failed to paint — hold the channel on live noise.
          drawTuning(offContext, now);
          screen.drawImage(off, 0, 0);
          return;
        }
      }

      // Resolved channels redraw only when their inputs change.
      const key = `${channelIndex}:${imageLoadRevision}`;
      if (key === state.drawnKey) return;
      state.drawnKey = key;
      let drew = false;
      if (channelIndex >= 2 && channelIndex <= 7) {
        const image = channelImages()[channelIndex - 2];
        if (image.complete && image.naturalWidth > 0) drew = drawEvidence(offContext, image);
      } else if (channelIndex === 0) {
        drawTestCard(offContext);
        drew = true;
      } else {
        drawClosedown(offContext);
        drew = true;
      }
      if (!drew && channelIndex >= 2) drawStatic(offContext); // evidence still decoding — hold on noise
      if (drew) screen.drawImage(off, 0, 0);
    };

    animationFrame = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animationFrame);
  }, [pointer]);

  return (
    <div className="bcast">
      <div className="bcast__chassis" ref={chassisRef}>
        <div className="bcast__topbar" aria-hidden="true">
          <span className="bcast__reel"><i /><i /><i /></span>
          <span className="bcast__call">THRAIZE — SIGNAL BUREAU</span>
          <span className="bcast__lamp" />
        </div>
        <div className="bcast__screen">
          <canvas ref={tubeRef} className="bcast__tube" width={SCREEN_W} height={SCREEN_H} role="img" aria-label={screenLabel} />
          <span className="bcast__scanlines" aria-hidden="true" />
          <span className="bcast__tint" aria-hidden="true" />
        </div>
        <div className="bcast__caption">
          <span className="bcast__channel">{label}</span>
          <span className="bcast__status">{status}</span>
        </div>
        <div className="bcast__foot" aria-hidden="true">
          <span>1-BIT · BONE × INK</span>
          <span>224 × 140 · BAYER</span>
        </div>
      </div>
    </div>
  );
}
