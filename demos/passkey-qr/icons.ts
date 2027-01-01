import { h } from "./view";
const draw = (d: string, more: Record<string, any> = {}) => h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "ic", ...more }, ...d.split("|").map((one) => h("path", { d: one })));
export const icon = {
  lock: () => draw("M7 11V8a5 5 0 0 1 10 0v3|M6 11h12a1.5 1.5 0 0 1 1.5 1.5v6A1.5 1.5 0 0 1 18 20H6a1.5 1.5 0 0 1-1.5-1.5v-6A1.5 1.5 0 0 1 6 11Z"),
  bluetooth: () => draw("m7 7.5 10 9L12 21V3l5 4.5-10 9"),
  cable: () => draw("M9 3v5|M15 3v5|M7 8h10v3a5 5 0 0 1-10 0V8Z|M12 16v5"),
  again: () => draw("M4.5 12a7.5 7.5 0 1 0 2.4-5.5L4.5 8.8|M4.5 4.3v4.5H9"),
  wifi: () => draw("M4 10a11.5 11.5 0 0 1 16 0|M7 13.4a7.2 7.2 0 0 1 10 0|M10.2 16.8a2.6 2.6 0 0 1 3.6 0"),
  net: () => draw("M6 6h.01|M12 6h.01|M18 6h.01|M6 12h.01|M12 12h.01|M18 12h.01|M6 18h.01|M12 18h.01|M18 18h.01", { class: "ic dots" }),
  passkey: () => draw("M9.5 11.5a3.6 3.6 0 1 0 0-7.200 3.600 3.600 0 0 0 0 7.200Z|M3 19.500c.3-3.500 2.900-5.400 6.500-5.400 1.100 0 2.100.2 3 .5|M17.300 15.200v5.300l1.700-1.200|M17.300 15.200a2.700 2.700 0 1 0 0-5.300 2.700 2.700 0 0 0 0 5.300Z"),
  back: () => draw("M14.500 5.500 8 12l6.500 6.500"), reload: () => draw("M19 12a7 7 0 1 1-2.200-5.100L19 9|M19 4.500V9h-4.500"), key: () => draw("M8 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z|M11.500 12H21v3.500|M17 12v2.500"),
  close: () => draw("m7 7 10 10|M17 7 7 17"),
  enter: () => draw("M5 12h13|m13 7 5 5-5 5"),
  battery: () => h("svg", { viewBox: "0 0 27 13", "aria-hidden": "true", class: "bat" }, h("rect", { x: 0.6, y: 0.6, width: 22.8, height: 11.8, rx: 3.8, fill: "none", stroke: "currentColor", "stroke-opacity": 0.4 }), h("rect", { x: 2.2, y: 2.2, width: 17, height: 8.6, rx: 2.3, fill: "currentColor" }), h("path", { d: "M25 4.4v4.2c.9-.3 1.5-1.1 1.5-2.1S25.900 4.700 25 4.400Z", fill: "currentColor", opacity: 0.5 })),
  bars: () => h("svg", { viewBox: "0 0 18 12", "aria-hidden": "true", class: "bars" }, ...[0, 1, 2, 3].map((i) => h("rect", { x: i * 4.7, y: 8 - i * 2.6, width: 3, height: 4 + i * 2.6, rx: 1, fill: "currentColor" }))),
  face: (cls = "") => h("svg", { viewBox: "0 0 64 64", "aria-hidden": "true", class: `face ${cls}` }, h("g", { class: "parts" }, ...["M4 18V11a7 7 0 0 1 7-7h7", "M46 4h7a7 7 0 0 1 7 7v7", "M60 46v7a7 7 0 0 1-7 7h-7", "M18 60h-7a7 7 0 0 1-7-7v-7", "M20 24v5", "M44 24v5", "M33 24v11a2.500 2.500 0 0 1-2.500 2.500H29", "M21 43c5.500 5.200 16.500 5.200 22 0"].map((d) => h("path", { d }))), h("g", { class: "tick" }, h("circle", { cx: 32, cy: 32, r: 28 }), h("path", { d: "m20 33 8.500 8.500L45 24.500" }))),
  camera: () => h("svg", { viewBox: "0 0 60 60", "aria-hidden": "true" }, h("path", { d: "M12 22a5 5 0 0 1 5-5h5l3-5h10l3 5h5a5 5 0 0 1 5 5v19a5 5 0 0 1-5 5H17a5 5 0 0 1-5-5Z", fill: "#3a3a3c" }), h("circle", { cx: 30, cy: 31, r: 9.500, fill: "none", stroke: "#f2f2f7", "stroke-width": 3 }), h("circle", { cx: 42.500, cy: 23, r: 1.800, fill: "#ffd60a" })),
  shortcut: () => h("svg", { viewBox: "0 0 24 24", "aria-hidden": "true", class: "ic" }, h("path", { d: "M8 4h5a5 5 0 0 1 0 10H9" }), h("path", { d: "M16 20h-5a5 5 0 0 1 0-10h4" })),
};
