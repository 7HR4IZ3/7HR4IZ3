// Recharts' area chart, as far as the project uses it: two axes, grid, legend, the smooth line, the tooltip that follows the pointer, and the sweep when it first draws.
import { Children, cloneElement, isValidElement, useEffect, useId, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode } from "react";
declare const Demo: { still: boolean; frame: (fn: (now: number, seconds: number) => void) => () => void };
type Row = Record<string, number | string>; type Any = Record<string, any>;
const nothing = () => () => null;
export const XAxis = nothing(); export const YAxis = nothing(); export const CartesianGrid = nothing(); export const Tooltip = nothing(); export const Legend = nothing(); export const Area = nothing();
export const PieChart = nothing(); export const Pie = nothing(); export const Cell = nothing(); export const BarChart = nothing(); export const Bar = nothing();
export function ResponsiveContainer({ children }: { children: ReactElement<Any>; width?: string; height?: string }) {
  const box = useRef<HTMLDivElement>(null); const [size, set] = useState<[number, number] | null>(null);
  useLayoutEffect(() => { const read = () => { const { clientWidth: w, clientHeight: h } = box.current!; set((old) => (old && old[0] === w && old[1] === h ? old : [w, h])); }; read(); const seen = new ResizeObserver(read); seen.observe(box.current!); return () => seen.disconnect(); }, []);
  return <div ref={box} style={{ width: "100%", height: "100%", overflow: "hidden" }}>{size && cloneElement(children, { width: size[0], height: size[1] })}</div>;
}
/** Round numbers from nought to the top, four steps. */
const ticks = (most: number) => { const rough = Math.max(most, 1) / 4; const ten = 10 ** Math.floor(Math.log10(rough)); const step = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 7, 7.5, 8, 9, 10].map((one) => one * ten).find((one) => one >= rough - 1e-9 && (one >= 1 || ten < 1 || Number.isInteger(one)))!; return [0, 1, 2, 3, 4].map((one) => Number((one * step).toFixed(6))); };
/** d3's curveMonotoneX. */
function smooth(points: [number, number][]) {
  if (points.length < 2) return points.length ? `M${points[0]}` : ""; const n = points.length; const d: number[] = []; const m: number[] = [];
  for (let i = 0; i < n - 1; i += 1) d.push((points[i + 1]![1] - points[i]![1]) / (points[i + 1]![0] - points[i]![0]));
  for (let i = 1; i < n - 1; i += 1) { const a = d[i - 1]!; const b = d[i]!; const h0 = points[i]![0] - points[i - 1]![0]; const h1 = points[i + 1]![0] - points[i]![0]; const mid = (a * h1 + b * h0) / (h0 + h1); m[i] = (Math.sign(a) + Math.sign(b)) * Math.min(Math.abs(a), Math.abs(b), 0.5 * Math.abs(mid)) || 0; }
  m[0] = n > 2 ? (3 * d[0]! - m[1]!) / 2 : d[0]!; m[n - 1] = n > 2 ? (3 * d[n - 2]! - m[n - 2]!) / 2 : d[0]!;
  let path = `M${points[0]![0]},${points[0]![1]}`; for (let i = 0; i < n - 1; i += 1) { const h = (points[i + 1]![0] - points[i]![0]) / 3; path += `C${points[i]![0] + h},${points[i]![1] + h * m[i]!},${points[i + 1]![0] - h},${points[i + 1]![1] - h * m[i + 1]!},${points[i + 1]![0]},${points[i + 1]![1]}`; }
  return path;
}
export function AreaChart({ data, width = 0, height = 0, children }: { data: Row[]; width?: number; height?: number; children?: ReactNode }) {
  const parts = Children.toArray(children).filter(isValidElement) as ReactElement<Any>[]; const of = (kind: unknown) => parts.filter((one) => one.type === kind).map((one) => one.props); const defs = parts.filter((one) => one.type === "defs");
  const small = width < 520; const low = height < 230; const font = small ? 11 : 14; const side = small ? 36 : 60; const key = of(XAxis)[0]!.dataKey as string; const areas = of(Area); const clip = useId(); const [at, setAt] = useState<number | null>(null); const [part, setPart] = useState(Demo.still ? 1 : 0); const tip = useRef<HTMLDivElement>(null);
  useEffect(() => { if (Demo.still) return; let spent = 0; const stop = Demo.frame((_, seconds) => { spent += seconds; const t = Math.min(1, spent / 1.1); setPart(1 - (1 - t) ** 3); if (t === 1) stop(); }); return stop; }, []);
  const box = { left: side + 5, right: width - side - 5, top: 8, bottom: height - (small ? 24 : 30) - (low ? 0 : small ? 22 : 26) }; const wide = box.right - box.left;
  const x = (i: number) => (data.length < 2 ? box.left + wide / 2 : box.left + (wide * i) / (data.length - 1));
  const axes = Object.fromEntries(of(YAxis).map((axis) => [axis.yAxisId, { right: axis.orientation === "right", ticks: ticks(Math.max(0, ...areas.filter((area) => area.yAxisId === axis.yAxisId).flatMap((area) => data.map((row) => Number(row[area.dataKey]))))) }]));
  const y = (id: string, value: number) => box.bottom - ((box.bottom - box.top) * value) / (axes[id]!.ticks[4]! || 1);
  const gap = font * 6.1; const every = Math.max(1, Math.ceil((gap * (data.length - 1)) / Math.max(wide, 1))); const marks = data.flatMap((_, i) => ((data.length - 1 - i) % every === 0 ? [i] : []));
  const point = (clientX: number, el: Element) => { const r = el.getBoundingClientRect(); const i = Math.round(((clientX - r.left - box.left) / Math.max(wide, 1)) * (data.length - 1)); setAt(Math.max(0, Math.min(data.length - 1, i || 0))); };
  const row = at === null ? undefined : data[at]; const tipOf = of(Tooltip)[0];
  useLayoutEffect(() => { const el = tip.current; if (!el || at === null) return; const px = x(at); el.style.transform = `translate(${px + 12 + el.offsetWidth > width ? Math.max(0, px - 12 - el.offsetWidth) : px + 12}px,${Math.max(0, box.top + (box.bottom - box.top) * 0.2)}px)`; });
  if (!width) return null;
  return <div style={{ position: "relative", width, height }} className="recharts-wrapper">
    <svg width={width} height={height} style={{ fontSize: font, touchAction: "pan-y" }} role="img" tabIndex={0} aria-label={`${areas.map((one) => one.name).join(" and ")}, ${data.length} days`} onPointerMove={(event) => point(event.clientX, event.currentTarget)} onPointerDown={(event) => point(event.clientX, event.currentTarget)} onPointerLeave={(event) => { if (event.pointerType === "mouse") setAt(null); }} onBlur={() => setAt(null)} onKeyDown={(event) => { const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]; if (step && data.length) { event.preventDefault(); setAt((old) => Math.max(0, Math.min(data.length - 1, (old ?? (step > 0 ? -1 : data.length)) + step))); } }}>
      {defs}<defs><clipPath id={clip}><rect x={box.left - 4} y={0} width={Math.max(0, (wide + 8) * part)} height={height} /></clipPath></defs>
      <g stroke="#ccc" strokeDasharray="3 3">{[0, 1, 2, 3, 4].map((i) => { const at = box.bottom - ((box.bottom - box.top) * i) / 4; return <line key={i} x1={box.left} x2={box.right} y1={at} y2={at} />; })}{marks.map((i) => <line key={i} x1={x(i)} x2={x(i)} y1={box.top} y2={box.bottom} />)}</g>
      <g stroke="#666"><path d={`M${box.left},${box.bottom}H${box.right}M${box.left},${box.top}V${box.bottom}M${box.right},${box.top}V${box.bottom}`} fill="none" />{marks.map((i) => <line key={i} x1={x(i)} x2={x(i)} y1={box.bottom} y2={box.bottom + 6} />)}{Object.values(axes).map((axis) => axis.ticks.map((_, i) => { const at = box.bottom - ((box.bottom - box.top) * i) / 4; const from = axis.right ? box.right : box.left; return <line key={`${axis.right}${i}`} x1={from} x2={from + (axis.right ? 6 : -6)} y1={at} y2={at} />; }))}</g>
      <g fill="#666">{marks.map((i) => <text key={i} x={Math.min(width - gap / 2, Math.max(gap / 2, x(i)))} y={box.bottom + font + 8} textAnchor="middle">{small ? String(data[i]![key]).slice(5) : data[i]![key]}</text>)}{Object.values(axes).map((axis) => axis.ticks.map((value, i) => <text key={`${axis.right}${i}`} x={axis.right ? box.right + 9 : box.left - 9} y={box.bottom - ((box.bottom - box.top) * i) / 4 + font * 0.35} textAnchor={axis.right ? "start" : "end"}>{value}</text>))}</g>
      <g clipPath={`url(#${clip})`}>{areas.map((area) => { const line = smooth(data.map((one, i) => [x(i), y(area.yAxisId, Number(one[area.dataKey]))])); return <g key={area.dataKey}><path d={`${line}L${x(data.length - 1)},${box.bottom}L${x(0)},${box.bottom}Z`} fill={area.fill} fillOpacity={area.fillOpacity} /><path d={line} fill="none" stroke={area.stroke} strokeWidth={1} /></g>; })}</g>
      {row && <g><line x1={x(at!)} x2={x(at!)} y1={box.top} y2={box.bottom} stroke="#ccc" />{areas.map((area) => <circle key={area.dataKey} cx={x(at!)} cy={y(area.yAxisId, Number(row[area.dataKey]))} r={4} fill={area.stroke} stroke="#fff" strokeWidth={2} />)}</g>}
    </svg>
    {!low && <ul style={{ position: "absolute", left: 0, right: 0, bottom: 2, display: "flex", justifyContent: "center", gap: 10, fontSize: small ? 12 : 16, lineHeight: 1.5 }}>{areas.map((area) => <li key={area.dataKey} style={{ color: area.stroke, display: "flex", alignItems: "center", gap: 4 }}><svg width={14} height={14} viewBox="0 0 32 32" aria-hidden="true"><path strokeWidth={4} fill="none" stroke={area.stroke} d="M0,16h10.666666666666666A5.333333333333333,5.333333333333333,0,1,1,21.333333333333332,16H32M21.333333333333332,16A5.333333333333333,5.333333333333333,0,1,1,10.666666666666666,16" /></svg><span className="legend">{area.name}</span></li>)}</ul>}
    {row && tipOf && <div ref={tip} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none", zIndex: 2 }}>{cloneElement(tipOf.content, { active: true, label: row[key], payload: areas.map((area) => ({ name: area.name, value: row[area.dataKey], payload: row })) })}</div>}
  </div>;
}
