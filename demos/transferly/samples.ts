/** The files already on each screen: two drawings, a note and a sound, all made here. */
export type Sample = { name: string; icon: "image" | "text" | "audio"; make: () => Promise<File> };

const picture = (name: string, draw: (pen: CanvasRenderingContext2D, w: number, h: number) => void) => async () => {
  const canvas = document.createElement("canvas"); canvas.width = 1200; canvas.height = 800;
  draw(canvas.getContext("2d")!, 1200, 800);
  return new File([await new Promise<Blob>((done) => { canvas.toBlob((blob) => done(blob!), "image/png"); })], name, { type: "image/png" });
};
const fade = (pen: CanvasRenderingContext2D, from: number, to: number, ...stops: string[]) => { const paint = pen.createLinearGradient(0, from, 0, to); stops.forEach((stop, at) => paint.addColorStop(at / (stops.length - 1), stop)); return paint; };
const shape = (pen: CanvasRenderingContext2D, paint: string | CanvasGradient, path: string) => { pen.fillStyle = paint; pen.fill(new Path2D(path)); };
/** The same small unevenness every time. */
const grain = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const lagoon = picture("lagoon.png", (pen, w, h) => {
  const luck = grain(41);
  pen.fillStyle = fade(pen, 0, 470, "#31285c", "#8a3f73", "#ea6f5d", "#ffc27a"); pen.fillRect(0, 0, w, 480);
  const glow = pen.createRadialGradient(760, 430, 20, 760, 430, 420); glow.addColorStop(0, "rgba(255,240,190,.9)"); glow.addColorStop(1, "rgba(255,190,120,0)"); pen.fillStyle = glow; pen.fillRect(0, 0, w, 480);
  pen.fillStyle = "#fff2c9"; pen.beginPath(); pen.arc(760, 420, 74, 0, 7); pen.fill();
  for (const [x, y, size, alpha] of [[180, 120, 1, .28], [420, 190, .7, .22], [930, 150, 1.2, .2], [640, 90, .8, .16]]) { pen.fillStyle = `rgba(255,214,190,${alpha})`; pen.beginPath(); for (let part = 0; part < 6; part += 1) { pen.moveTo(x + part * 38 * size + 62 * size, y + Math.sin(part * 2) * 8); pen.ellipse(x + part * 38 * size, y + Math.sin(part * 2) * 8, 62 * size, 13 * size, 0, 0, 7); } pen.fill(); }
  shape(pen, "#7d4470", "M0 420C160 372 260 402 380 412S620 380 760 424 1040 378 1200 408V480H0Z");
  shape(pen, "#54305f", "M0 448C120 420 240 446 360 444S600 452 700 462 980 428 1200 446V482H0Z");
  pen.fillStyle = fade(pen, 478, 800, "#f2916a", "#a9507a", "#3c2c63", "#211a44"); pen.fillRect(0, 478, w, 322);
  for (let row = 0; row < 190; row += 1) { const y = 482 + Math.pow(luck(), 1.5) * 310; const near = (y - 478) / 320; const x = 760 + (luck() - .5) * (130 + near * 560); const long = 16 + near * 110 * luck(); pen.fillStyle = `rgba(255,226,170,${(.55 - near * .42) * (1 - Math.abs(x - 760) / 420)})`; pen.fillRect(x - long / 2, y, long, 1.5 + near * 3.5); }
  shape(pen, "#1b1436", "M300 566C330 590 470 592 520 562L508 606C470 622 360 622 322 606ZM404 560L408 444 414 444 412 562ZM416 452C470 480 480 530 470 552L416 556Z");
  shape(pen, "#150f2b", "M0 800V650C120 630 220 690 330 742S470 790 520 800Z");
  pen.strokeStyle = "#150f2b"; pen.lineCap = "round";
  for (const [x, y, tall, lean, leaf] of [[120, 700, 430, 70, 150], [36, 690, 330, -24, 120]]) {
    const top = [x + lean, y - tall]; pen.lineWidth = 15; pen.beginPath(); pen.moveTo(x, y); pen.quadraticCurveTo(x - lean * .2, y - tall * .5, top[0], top[1]); pen.stroke();
    for (const turn of [-2.95, -2.45, -1.9, -1.3, -.72, -.22, .28]) { const [ex, ey] = [top[0] + Math.cos(turn) * leaf, top[1] + Math.sin(turn) * leaf * .55 + leaf * .34]; const [mx, my] = [top[0] + Math.cos(turn) * leaf * .62, top[1] + Math.sin(turn) * leaf * .72 - 8]; pen.fillStyle = "#150f2b"; pen.beginPath(); pen.moveTo(top[0], top[1]); pen.quadraticCurveTo(mx, my - 18, ex, ey); pen.quadraticCurveTo(mx, my + 22, top[0], top[1] + 8); pen.fill(); }
  }
});
const kites = picture("kites.png", (pen, w, h) => {
  pen.fillStyle = fade(pen, 0, h, "#3f8fd8", "#8cc8ee", "#e6f4f4"); pen.fillRect(0, 0, w, h);
  for (const [x, y, size] of [[160, 210, 1.2], [860, 130, .9], [700, 430, 1.5]]) { pen.fillStyle = "rgba(255,255,255,.72)"; pen.beginPath(); for (const [dx, dy, r] of [[0, 0, 46], [52, -24, 60], [116, -6, 50], [164, 8, 32], [70, 14, 46]]) { pen.moveTo(x + (dx + r) * size, y + dy * size); pen.arc(x + dx * size, y + dy * size, r * size, 0, 7); } pen.fill(); }
  shape(pen, "#7fb069", "M0 660C240 600 420 640 640 670S1010 622 1200 648V800H0Z"); shape(pen, "#568a4c", "M0 730C260 680 520 724 760 734S1060 700 1200 716V800H0Z");
  for (const [x, y, size, turn, one, two, hand] of [[420, 260, 150, .35, "#e4572e", "#ffc145", 560], [820, 340, 110, -.3, "#5b3fa8", "#f29cb7", 700], [640, 130, 80, .1, "#12836d", "#f7ecd0", 620]] as [number, number, number, number, string, string, number][]) {
    pen.strokeStyle = "rgba(40,50,70,.55)"; pen.lineWidth = 2; pen.beginPath(); pen.moveTo(x, y); pen.quadraticCurveTo(hand - 40, 560, hand, 716); pen.stroke();
    pen.save(); pen.translate(x, y); pen.rotate(turn); pen.scale(size / 100, size / 100);
    shape(pen, one, "M0 -100L62 -18 0 0ZM0 110L-62 -18 0 0Z"); shape(pen, two, "M0 -100L-62 -18 0 0ZM0 110L62 -18 0 0Z");
    pen.strokeStyle = one; pen.lineWidth = 4; pen.beginPath(); pen.moveTo(0, 110); pen.bezierCurveTo(50, 150, -50, 190, 6, 236); pen.stroke(); for (const at of [150, 190, 228]) shape(pen, two, `M${at % 3 * 6} ${at}l-18 -10v20zM${at % 3 * 6} ${at}l18 -10v20z`);
    pen.restore();
  }
  for (const [x, coat] of [[560, "#1f3b57"], [620, "#b23a48"], [700, "#e9b949"]] as [number, string][]) { pen.fillStyle = "#4a3021"; pen.beginPath(); pen.arc(x, 702, 9, 0, 7); pen.fill(); shape(pen, coat, `M${x - 11} 744L${x - 7} 712H${x + 7}L${x + 11} 744Z`); pen.fillStyle = "#26303c"; pen.fillRect(x - 6, 744, 4, 20); pen.fillRect(x + 2, 744, 4, 20); }
});
const list = async () => new File(["Packing for the lake\n\n- Tent, and the pegs this time\n- Two lamps, spare batteries\n- Kite string (red spool)\n- Rice, pepper, the small pot\n- Rain jackets\n- Charger\n"], "packing-list.txt", { type: "text/plain" });
/** Waves coming in and going out: about 9 MB, so there is something to watch. */
const waves = async () => {
  const rate = 44100; const frames = rate * 54; const data = new DataView(new ArrayBuffer(44 + frames * 4)); const luck = grain(7);
  [..."RIFF"].forEach((letter, at) => data.setUint8(at, letter.charCodeAt(0))); data.setUint32(4, 36 + frames * 4, true); [..."WAVEfmt "].forEach((letter, at) => data.setUint8(8 + at, letter.charCodeAt(0)));
  data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 2, true); data.setUint32(24, rate, true); data.setUint32(28, rate * 4, true); data.setUint16(32, 4, true); data.setUint16(34, 16, true); [..."data"].forEach((letter, at) => data.setUint8(36 + at, letter.charCodeAt(0))); data.setUint32(40, frames * 4, true);
  let left = 0; let right = 0;
  for (let at = 0; at < frames; at += 1) { const time = at / rate; const swell = Math.pow(Math.sin(time * .42) * .5 + .5, 2) * .8 + .12; const soft = .02 + swell * .09; left += (luck() * 2 - 1 - left) * soft; right += (luck() * 2 - 1 - right) * soft; const loud = swell * 30000 * Math.min(1, time, (frames / rate - time)); data.setInt16(44 + at * 4, left * loud, true); data.setInt16(46 + at * 4, right * loud, true); }
  return new File([data.buffer], "waves.wav", { type: "audio/wav" });
};
export const samples: Record<string, Sample[]> = {
  a: [{ name: "lagoon.png", icon: "image", make: lagoon }, { name: "waves.wav", icon: "audio", make: waves }],
  b: [{ name: "kites.png", icon: "image", make: kites }, { name: "packing-list.txt", icon: "text", make: list }],
};
