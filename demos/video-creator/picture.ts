/** The picture behind the words: an endless road, drawn live, where the things in the story come past. It stands in for the footage the real renderer loops. */
import { STYLE, type Line } from "./captions";
const INK = "#1b1a26";
const svg = (body: string) => { const img = new Image(); img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="-12 -12 224 224"><g stroke="${INK}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" fill="none">${body}</g></svg>`)}`; return img; };
const f = (d: string, c: string) => `<path d="${d}" fill="${c}"/>`, l = (d: string, c = INK, w = 7) => `<path d="${d}" stroke="${c}" stroke-width="${w}"/>`, o = (x: number, y: number, r: number, c: string, plain = false) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"${plain ? ' stroke="none"' : ""}/>`, r = (x: number, y: number, w: number, h: number, c: string, round = 8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${round}" fill="${c}"/>`;
const eyes = (x: number, y: number, gap: number, s = 7) => o(x - gap, y, s, INK, true) + o(x + gap, y, s, INK, true) + o(x - gap + s * 0.3, y - s * 0.3, s * 0.3, "#fff", true) + o(x + gap + s * 0.3, y - s * 0.3, s * 0.3, "#fff", true);
/** What can come down the road, and the words that call for it. */
const THINGS: Record<string, [RegExp, string]> = {
  kitten: [/\bkittens?\b/, f("M20 150c0-36 22-60 56-60s58 24 58 60c0 22-20 32-57 32s-57-10-57-32z", "#f2b366") + f("M34 104l-6-36l32 18zM120 104l6-36l-32 18z", "#f2b366") + eyes(77, 128, 20) + l("M77 142v6M68 152q9 8 18 0M40 140H16M114 140h24", INK, 5) + f("M128 168c34 4 46-14 42-34c16 20 8 50-22 52z", "#f2b366")],
  cat: [/\bcats?\b|\bmeow/, f("M44 190c-10-40 4-76 52-76s62 36 52 76z", "#8d93a8") + f("M44 82c0-34 22-54 52-54s52 20 52 54s-22 48-52 48s-52-14-52-48z", "#8d93a8") + f("M50 52L42 8l38 24zM142 52l8-44l-38 24z", "#8d93a8") + f("M150 186c42 4 48-40 26-62c-2 20-8 36-28 34z", "#8d93a8") + eyes(96, 78, 22, 9) + f("M90 94h12l-6 7z", "#ff8fa3") + l("M96 101q-8 12-16 4M96 101q8 12 16 4M52 92H24M54 102l-26 8M140 92h28M138 102l26 8", INK, 5)],
  dog: [/\bdogs?\b|\bpupp(y|ies)\b/, f("M46 190c-8-44 10-74 50-74s58 30 50 74z", "#d99a5b") + f("M46 80c0-32 20-52 50-52s50 20 50 52s-20 54-50 54s-50-22-50-54z", "#d99a5b") + f("M52 44c-26-2-38 32-28 64c20 4 32-14 32-40zM140 44c26-2 38 32 28 64c-20 4-32-14-32-40z", "#8a5a35") + eyes(96, 74, 22, 8) + f("M84 92h24l-12 13z", INK) + l("M96 105v8M80 112q16 14 32 0", INK, 5) + f("M90 120h14v12c0 10-14 10-14 0z", "#ff8fa3")],
  bird: [/\bbirds?\b|\bparrot|\bpigeon|\bduck|\bchickens?\b|\bgoose\b/, f("M30 110c0-46 30-76 72-76c34 0 56 24 56 56c0 50-34 84-76 84c-32 0-52-28-52-64z", "#ffd34d") + f("M152 78l38 12l-38 14z", "#ff8a3d") + f("M50 108c20-14 54-8 62 16c-16 22-50 20-62-16z", "#f2a93b") + o(122, 72, 9, INK, true) + l("M80 174v18h-14M104 172v20h-14")],
  animal: [/\bgoats?\b|\bsheep\b|\bcows?\b|\bhorses?\b|\banimals?\b/, f("M30 92h104c20 0 24 18 24 34v20H30c-16 0-16-54 0-54z", "#f4efe4") + l("M44 148v40M68 148v40M120 148v40M144 148v40", INK, 9) + f("M130 100c-6-30 4-56 32-56c20 0 32 16 28 34c-4 16-22 20-34 22z", "#f4efe4") + l("M150 46c-4-18-16-26-30-24M168 44c2-16-4-28-16-32") + o(166, 66, 6, INK, true) + l("M168 98v16", INK, 9) + l("M34 96l-16-12")],
  octopus: [/\boctop/, f("M100 20c42 0 66 30 66 68c0 24-8 34-8 50c0 16 14 18 26 12c-2 24-34 30-44 8c-4 26-34 30-40 6c-8 24-38 20-40-6c-12 20-42 14-44-10c14 6 26 2 26-12c0-16-8-26-8-48c0-38 24-68 66-68z", "#e5687f") + eyes(100, 84, 24, 11) + l("M84 112q16 12 32 0", INK, 6) + `<g stroke="none" fill="#f9a7b5"><circle cx="62" cy="64" r="8"/><circle cx="76" cy="44" r="6"/><circle cx="140" cy="62" r="7"/></g>`],
  fish: [/\bfish|\bsharks?\b|\bwhales?\b|\bseas?\b|\bocean\b|\bswim/, f("M20 100c26-46 86-58 128-18l36-26c-4 30-4 58 0 88l-36-26c-42 40-102 28-128-18z", "#4db6e5") + o(56, 90, 9, INK, true) + l("M92 64q16 36 0 72M30 112q12 6 22 0", INK, 6)],
  heart: [/\bhearts?\b|\bloved?\b|\bwedding|\bmarr(y|ied)\b|\bdate\b|\bgirlfriend|\bboyfriend/, f("M100 180C30 130 14 96 20 66C28 28 80 22 100 62C120 22 172 28 180 66C186 96 170 130 100 180z", "#ff5470") + l("M48 78c0-16 10-24 22-24", "#fff", 9)],
  key: [/\bkeys?\b/, o(64, 74, 46, "#ffc53d") + o(64, 74, 17, "#fff") + f("M92 106l14-14l84 84l-2 14h-22v-16h-16v-16h-16z", "#ffc53d")],
  lock: [/\block(s|ed|smith)?\b|\bdoors?\b|\blandlord|\bdeposit\b/, l("M58 92V62c0-56 84-56 84 0v30", INK, 27) + l("M58 92V62c0-56 84-56 84 0v30", "#cfd6e4", 13) + r(36, 88, 128, 100, "#ffc53d", 16) + o(100, 128, 14, INK, true) + l("M100 134v26", INK, 11)],
  phone: [/\bphone|\bcall(ed|s)?\b|\btext(ed|s)?\b|\bmessages?\b|\bphoto|\bapp\b|\bpost(ed)?\b(?! office)/, r(54, 8, 92, 184, "#2e3350", 18) + r(64, 28, 72, 134, "#7fe0ff", 6) + f("M76 52h48v34H98l-12 12v-12H76z", "#fff") + o(100, 178, 5, "#fff", true)],
  letter: [/\bletters?\b|\bpost\b|\benvelopes?\b|\bmail\b|\bnotes?\b|\bstatement\b|\breceipt\b|\bemail/, r(14, 46, 172, 116, "#fff3dc", 10) + l("M18 54l82 62l82-62M20 156l56-54M180 156l-56-54") + o(100, 112, 15, "#e5484d")],
  money: [/\bmoney\b|\bpaid\b|\bpay\b|\bcash\b|\bcharged?s?\b|\brent\b|\bcosts?\b|\bnaira\b|\bdollars?\b|\btax/, r(10, 58, 180, 96, "#69c27d", 10) + o(100, 106, 28, "#d7f2dd") + l("M110 92c-6-8-22-6-22 4c0 12 24 8 24 20c0 10-18 12-24 2M100 82v48", INK, 6) + l("M30 76h12M158 136h12", INK, 6)],
  bread: [/\bbread\b|\bbak(e|ed|ing|ery)\b|\bloaf\b|\bdough\b/, f("M30 160c-26-12-26-74 10-88c40-18 84-18 122 0c34 14 34 76 8 88c-44 12-96 12-140 0z", "#e0a050") + l("M64 82l16 36M98 74l14 40M132 82l12 32", "#fff0c9", 12)],
  cake: [/\bcakes?\b|\bbirthday|\bparty\b/, f("M26 112h148v66c0 10-148 10-148 0z", "#ffb3c7") + f("M26 112c0-20 148-20 148 0c0 22-18 22-20 6c-4 30-26 30-30 2c-4 22-22 20-26 0c-6 30-30 26-32 0c-4 18-40 16-40-8z", "#fff") + l("M100 94V56") + f("M100 50c-12-12-2-22 0-34c8 12 12 24 0 34z", "#ffc53d")],
  food: [/\bfood\b|\bpizzas?\b|\blunch\b|\bdinner\b|\bcook(ed|ing)?\b|\bkitchen\b|\bjollof\b|\brice\b|\brestaurant|\beat(ing)?\b|\bate\b/, f("M100 186L18 46c50-32 114-32 164 0z", "#ffd34d") + f("M14 52c48-44 124-44 172 0l-10 16c-44-34-108-34-152 0z", "#d98a3d") + o(74, 82, 14, "#e5484d") + o(122, 88, 14, "#e5484d") + o(98, 132, 12, "#e5484d")],
  coffee: [/\bcoffee\b|\btea\b|\bcafe\b/, f("M36 76h104v62c0 54-104 54-104 0z", "#fff") + l("M140 92c40-8 40 48 0 44") + f("M36 76c0-16 104-16 104 0s-104 16-104 0z", "#7a4a2d") + l("M66 50c-10-14 10-20 0-36M104 50c-10-14 10-20 0-36", INK, 6)],
  rain: [/\brain(ed|ing|y)?\b|\bstorms?\b|\bflood/, f("M50 110c-44 0-44-54-4-56c8-46 78-50 90-8c42-8 56 64 8 64z", "#dfe8f5") + l("M58 134l-10 28M100 134l-10 28M142 134l-10 28", "#4db6e5", 12)],
  snow: [/\bsnow|\bwinter\b|\bcold\b|\bice\b|\bfreez/, l("M100 14v172M26 57l148 86M26 143l148-86M80 28l20 18l20-18M80 172l20-18l20 18M32 84l26-8l-6-26M168 84l-26-8l6-26M32 116l26 8l-6 26M168 116l-26 8l6 26", INK, 21) + l("M100 14v172M26 57l148 86M26 143l148-86M80 28l20 18l20-18M80 172l20-18l20 18M32 84l26-8l-6-26M168 84l-26-8l6-26M32 116l26 8l-6 26M168 116l-26 8l6 26", "#d4f1ff", 9)],
  moon: [/\bmoons?\b|\bnights?\b|\bmidnight\b|\bstars?\b|\bspace\b|\bastronaut/, o(100, 100, 82, "#fff0c4") + `<g stroke="none" fill="#e6d29c"><circle cx="72" cy="76" r="16"/><circle cx="128" cy="122" r="22"/><circle cx="118" cy="62" r="9"/><circle cx="66" cy="132" r="10"/></g>`],
  sun: [/\bsun(ny|shine)?\b|\bsummer\b|\bbeach\b|\bhot\b/, l("M100 6v24M100 170v24M6 100h24M170 100h24M34 34l17 17M149 149l17 17M166 34l-17 17M51 149l-17 17", INK, 19) + l("M100 6v24M100 170v24M6 100h24M170 100h24M34 34l17 17M149 149l17 17M166 34l-17 17M51 149l-17 17", "#ffc53d", 8) + o(100, 100, 50, "#ffc53d") + eyes(100, 94, 17, 6) + l("M86 112q14 12 28 0", INK, 6)],
  car: [/\bcars?\b|\btaxi|\bdrive|\bdriving|\bdrove\b|\btraffic\b|\broads?\b|\bstreets?\b/, f("M14 138v-34c0-12 20-16 32-18l24-34h66l28 34c18 2 26 8 26 22v30z", "#ff6b5e") + f("M78 64h22v24H62zM112 64h18l20 24h-38z", "#bfe9ff") + o(54, 142, 22, "#3a3f55") + o(54, 142, 7, "#fff", true) + o(146, 142, 22, "#3a3f55") + o(146, 142, 7, "#fff", true)],
  bus: [/\bbus(es)?\b|\btrains?\b|\bstation\b|\bdanfo\b/, r(16, 40, 168, 110, "#ffc53d", 16) + r(30, 58, 36, 34, "#bfe9ff", 4) + r(76, 58, 36, 34, "#bfe9ff", 4) + r(122, 58, 48, 34, "#bfe9ff", 4) + l("M18 112h164", INK, 6) + o(56, 154, 20, "#3a3f55") + o(144, 154, 20, "#3a3f55")],
  bike: [/\bbikes?\b|\bbicycle|\bcycl/, o(46, 132, 38, "none") + o(154, 132, 38, "none") + l("M46 132l34-62h54l20 62M80 70l24 62H46M104 132l30-62M68 52h26M134 70l-6-26h20", "#ff5470", 10)],
  plant: [/\bplants?\b|\bgarden|\btrees?\b|\bflowers?\b|\bfarm|\bgrass\b|\bleaf\b/, f("M56 130h88l-12 58H68z", "#d9744a") + l("M100 130V62") + f("M100 96c-50 6-64-24-64-48c38-4 62 14 64 48z", "#5fbf6a") + f("M100 74c44 4 62-20 62-54c-38 0-62 20-62 54z", "#7fd68a")],
  book: [/\bbooks?\b|\bread(ing)?\b|\bschool|\bexams?\b|\bteacher|\bclass\b|\buniversity\b|\bstudy|\bfolder\b|\blibrary\b/, f("M100 52c-26-20-58-22-84-14v124c26-8 58-6 84 14c26-20 58-22 84-14V38c-26-8-58-6-84 14z", "#fff") + l("M100 52v124M34 66c16-4 32-2 48 6M34 94c16-4 32-2 48 6M166 66c-16-4-32-2-48 6M166 94c-16-4-32-2-48 6", INK, 6) + f("M140 32h24v52l-12-10l-12 10z", "#e5484d")],
  code: [/\bcod(e|ed|ing)\b|\bcomputer|\blaptop|\bwebsite|\bsoftware|\bbugs?\b|\bprogram|\binternet\b|\bdeveloper|\bproduction\b|\bdeploy/, r(30, 30, 140, 98, "#2e3350", 12) + l("M70 60L50 79l20 19M130 60l20 19l-20 19M110 54L90 104", "#7fe0ff", 9) + f("M10 140h180l-14 24H24z", "#cfd6e4")],
  work: [/\bwork(ed|ing)?\b|\bjobs?\b|\boffice\b|\bboss\b|\bmeetings?\b|\binterview|\bmanager\b|\btreasurer\b/, r(14, 60, 172, 116, "#b9774a", 14) + l("M70 58V38c0-10 60-10 60 0v20M16 110h168") + r(86, 98, 28, 26, "#ffc53d", 5)],
  music: [/\bmusic\b|\bsongs?\b|\bsing|\bsang\b|\bchoir\b|\bguitar\b|\bsolo\b|\bband\b|\bpiano\b|\bdanc/, l("M72 150V40l90-20v108", INK, 13) + f("M72 56l90-20v20L72 76z", "#a78bfa") + `<ellipse cx="50" cy="152" rx="28" ry="21" fill="#a78bfa"/><ellipse cx="140" cy="130" rx="28" ry="21" fill="#a78bfa"/>`],
  ball: [/\bfootball\b|\bsoccer\b|\bball\b|\bmatch\b|\bgames?\b|\bgoal/, o(100, 100, 84, "#fff") + f("M100 68l32 24l-12 38H80L68 92z", INK) + l("M100 68V18M132 92l48-16M120 130l30 42M80 130l-30 42M68 92L20 76", INK, 6)],
  robot: [/\brobots?\b|\bvacuum\b|\bmachine\b|\bai\b/, l("M100 46V22") + o(100, 16, 10, "#ff5470") + r(34, 46, 132, 84, "#cfd6e4", 18) + r(50, 62, 100, 48, "#2e3350", 12) + o(78, 86, 11, "#7fe0ff", true) + o(122, 86, 11, "#7fe0ff", true) + r(54, 138, 92, 46, "#aab4c8", 12) + l("M34 150H16v24M166 150h18v24")],
  ghost: [/\bghosts?\b|\bhaunt|\bscar(y|ed)\b|\bstrange\b|\bweird\b/, f("M40 184V92c0-96 120-96 120 0v92l-20-16l-20 16l-20-16l-20 16l-20-16z", "#f6f4ff") + eyes(100, 92, 22, 10) + `<ellipse cx="100" cy="124" rx="10" ry="14" fill="${INK}" stroke="none"/>`],
  clock: [/\blate\b|\bclock\b|\bminutes?\b|\bhours?\b|\bmorning\b|\btime\b|\byears?\b|\bweeks?\b|\bmonths?\b|\bdays?\b/, o(100, 104, 80, "#fff") + l("M100 56v50l32 20", INK, 10) + l("M100 30v8M100 170v8M26 104h8M166 104h8", INK, 7) + l("M36 34L18 52M164 34l18 18", "#ff5470", 14)],
  house: [/\bhouses?\b|\bhome\b|\bneighbou?rs?\b|\bflat(mate)?\b|\bbedroom\b|\brooms?\b|\bfloor\b|\bstairs\b|\bapartment\b|\bhall\b|\bshop/, f("M34 92v92h132V92z", "#fff0d2") + f("M12 100L100 18l88 82z", "#e5687f") + r(84, 124, 34, 60, "#7a4a2d", 4) + r(48, 112, 24, 24, "#7fd3ff", 3) + r(130, 112, 24, 24, "#7fd3ff", 3)],
  people: [/\bfriends?\b|\bfamily\b|\bmother\b|\bmum\b|\bmom\b|\bfather\b|\bdad\b|\bsister\b|\bbrother\b|\bpeople\b|\beveryone\b|\bnobody\b|\bsomeone\b|\bthey\b/, f("M108 184c0-44 14-62 38-62s38 18 38 62z", "#7fd3ff") + o(146, 90, 25, "#b9774a") + f("M14 184c0-54 20-76 50-76s50 22 50 76z", "#ffc53d") + o(64, 66, 33, "#e8b48c") + eyes(64, 66, 11, 4) + l("M56 80q8 6 16 0", INK, 5)],
  camera: [/\bcameras?\b|\bvideos?\b|\bfilm|\bmirrors?\b/, r(14, 54, 124, 94, "#4b5170", 14) + f("M138 88l46-26v78l-46-26z", "#7fe0ff") + o(60, 101, 24, "#7fe0ff") + o(112, 76, 7, "#ff5470", true)],
};
const SPARE = `${f("M100 14l25 55l60 7l-44 41l12 59l-53-30l-53 30l12-59l-44-41l60-7z", "#ffc53d")}${eyes(100, 92, 17, 7)}${l("M86 112q14 12 28 0", INK, 6)}`;
const ready = new Map<string, HTMLImageElement>();
const image = (name: string) => { if (!ready.has(name)) ready.set(name, svg(THINGS[name]?.[1] ?? SPARE)); return ready.get(name)!; };
/** The things a text talks about, in the order it mentions them. */
export function things(text: string) { const t = text.toLowerCase(); return Object.entries(THINGS).map(([name, [words]]) => ({ name, at: t.search(words) })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at).map((x) => x.name); }

type Palette = { sky: [string, string]; far: string; ground: [string, string]; road: [string, string]; blocks: string[]; stars?: boolean };
const LOOKS: Record<string, Palette> = {
  day: { sky: ["#3fa9f5", "#c9efff"], far: "#7cc4a4", ground: ["#8ad06b", "#7cc35d"], road: ["#e9d9a8", "#dfcc94"], blocks: ["#ff8f6b", "#ffd05a", "#5bb8ff", "#f6f1e4"] },
  dusk: { sky: ["#3b2a78", "#ff9a76"], far: "#6b3f86", ground: ["#8a4f9e", "#7c4490"], road: ["#ffc59a", "#f7b286"], blocks: ["#ff5f8f", "#ffb347", "#7d6bff", "#ffe3c9"] },
  night: { sky: ["#0b1030", "#3a4a92"], far: "#1c2760", ground: ["#27408a", "#213879"], road: ["#7c8fd8", "#6c80cc"], blocks: ["#5ff0d0", "#8f7bff", "#3f63d8", "#ffd86b"], stars: true },
  sea: { sky: ["#04364f", "#1fa3b5"], far: "#0c5c74", ground: ["#e8cf9a", "#dcc087"], road: ["#fff1cc", "#f5e3b6"], blocks: ["#ff7c8c", "#ffb454", "#4fe0c0", "#c792ff"] },
  snow: { sky: ["#6fa8dc", "#eef7ff"], far: "#b9d3ea", ground: ["#f4fbff", "#e6f1fa"], road: ["#c3d8ee", "#b4cce6"], blocks: ["#ff8f9c", "#7cc0ff", "#ffffff", "#9be0c8"] },
};
export type Film = { title: string; lines: Line[]; duration: number; look: string; cards: { from: number; to: number; name: string }[]; rain: boolean };
export function plan(title: string, told: string, texts: string[], beats: { from: number; to: number }[], lines: Line[], duration: number): Film {
  const whole = `${title}. ${told}`, seen = things(whole), has = (...n: string[]) => n.some((x) => seen.includes(x)), code = [...title].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7);
  const look = has("octopus", "fish") ? "sea" : has("snow") ? "snow" : has("moon", "ghost") ? "night" : ["day", "dusk"][code % 2], cards: Film["cards"] = [], used = new Set<string>();
  beats.forEach(({ from, to }, i) => { const mine = things(i ? texts[i] : title).filter((n) => seen.includes(n)); let pick = mine.filter((n) => !used.has(n) && (n !== "people" && n !== "clock" || mine.length < 2)).slice(0, to - from > 5 ? 2 : 1); if (!pick.length) pick = [seen.find((n) => !used.has(n) && n !== "people" && n !== "clock") ?? mine[0] ?? seen[i % Math.max(1, seen.length)] ?? "star"]; pick.forEach((name, k) => { used.add(name); image(name); cards.push({ from: from + (to - from) * k / pick.length, to: from + (to - from) * (k + 1) / pick.length, name }); }); });
  return { title, lines, duration, look, cards, rain: has("rain") };
}

const ease = (t: number) => 1 - (1 - t) ** 3, clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), rnd = (n: number) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
const shade = (c: string, k: number) => { const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return `rgb(${v.map((x) => Math.round(k > 0 ? x + (255 - x) * k : x * (1 + k))).join()})`; };
/** One moment of the film. The picture is 1080 by 1920; `top` and `tall` say which part of its height is shown. */
export function paint(c: CanvasRenderingContext2D, film: Film, t: number, still = false) {
  const p = LOOKS[film.look], W = 1080, H = 1920, hop = still ? 0 : Math.abs(Math.sin(t * 5.2)), horizon = 790 - hop * 12, lift = 640 + hop * 46, go = still ? 1.2 : t * 7.5, sway = still ? 0 : Math.sin(t * 0.7) * 150;
  const sky = c.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, p.sky[0]); sky.addColorStop(1, p.sky[1]); c.fillStyle = sky; c.fillRect(0, 0, W, horizon + 4);
  if (p.stars) { c.fillStyle = "#fff"; for (let i = 0; i < 70; i++) { c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(i + t * 1.5)); const s = 2 + rnd(i) * 5; c.fillRect(rnd(i + 9) * W, rnd(i + 40) * horizon * 0.9, s, s); } c.globalAlpha = 1; }
  else if (film.look === "sea") { c.fillStyle = "rgba(255,255,255,.28)"; for (let i = 0; i < 26; i++) { const y = H - ((t * (60 + rnd(i) * 90) + rnd(i + 3) * H) % H); c.beginPath(); c.arc(rnd(i) * W + Math.sin(t + i) * 20, y, 5 + rnd(i + 5) * 13, 0, 7); c.fill(); } }
  else { c.fillStyle = "rgba(255,255,255,.85)"; for (let i = 0; i < 5; i++) { const x = (rnd(i) * 1500 + t * (8 + i * 3)) % 1500 - 200, y = 130 + rnd(i + 7) * 420, s = 0.7 + rnd(i + 2) * 0.7; c.beginPath(); for (const [dx, dy, r] of [[0, 0, 56], [64, -26, 66], [132, 0, 54], [66, 14, 62]]) { c.moveTo(x + dx * s + r * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, 7); } c.fill(); } }
  c.fillStyle = p.far; c.beginPath(); c.moveTo(0, horizon + 4); for (let x = 0; x <= W; x += 30) c.lineTo(x, horizon - 60 - 46 * Math.sin(x * 0.006 + sway * 0.004) - 26 * Math.sin(x * 0.017 + 2)); c.lineTo(W, horizon + 4); c.fill();
  // The ground, in strips that come closer.
  const at = (x: number, y: number, z: number): [number, number, number] => { const s = 900 / z; return [W / 2 + (x * 1 - sway / 900 * (z - 3) * 0.16) * s / 2.2, horizon + (lift - y) * s / 900 * 1.5, s]; };
  c.fillStyle = p.ground[0]; c.fillRect(0, horizon, W, H - horizon);
  for (let i = 26; i >= 0; i--) { const z0 = Math.max(0.62, i * 1.6 - go % 3.2 + 0.4), z1 = Math.max(0.62, z0 + 1.6); if (z1 <= 0.63) continue; const odd = (i + 2 * Math.floor(go / 3.2)) % 2, [, y0] = at(0, 0, z0), [, y1] = at(0, 0, z1); if (odd) { c.fillStyle = p.ground[1]; c.fillRect(0, y1, W, y0 - y1 + 1); } c.fillStyle = p.road[odd]; c.beginPath(); for (const [x, z] of [[-1, z1], [1, z1], [1, z0], [-1, z0]] as const) { const [px, py] = at(x, 0, z); c.lineTo(px, py + (z === z0 ? 1 : 0)); } c.fill(); }
  // Blocks along both sides, far ones first.
  for (let i = 22; i >= 0; i--) {
    const k = i + Math.floor(go / 2.1), z = i * 2.1 - go % 2.1 + 1.1; if (z < 0.9) continue;
    for (const side of [-1, 1]) {
      const n = k * 2 + (side > 0 ? 1 : 0); if (rnd(n) < 0.24) continue; const wide = 0.5 + rnd(n + 3) * 0.55, tall = (0.35 + rnd(n + 5) ** 2 * 1.5) * 420, x = side * (1.75 + rnd(n + 8) * 1.5), color = p.blocks[Math.floor(rnd(n + 13) * p.blocks.length)], [x0, yb] = at(x - wide / 2, 0, z), [x1] = at(x + wide / 2, 0, z), [, yt] = at(x, tall, z), [bx0, byt] = at(x - wide / 2, tall, z + 0.8), [bx1] = at(x + wide / 2, tall, z + 0.8), [, byb] = at(x, 0, z + 0.8);
      c.globalAlpha = clamp((44 - z) / 10) * clamp((z - 0.9) * 3);
      c.fillStyle = shade(color, -0.26); c.beginPath(); if (side > 0) { c.moveTo(x0, yb); c.lineTo(bx0, byb); c.lineTo(bx0, byt); c.lineTo(x0, yt); } else { c.moveTo(x1, yb); c.lineTo(bx1, byb); c.lineTo(bx1, byt); c.lineTo(x1, yt); } c.fill();
      c.fillStyle = shade(color, 0.34); c.beginPath(); c.moveTo(x0, yt); c.lineTo(x1, yt); c.lineTo(bx1, byt); c.lineTo(bx0, byt); c.fill();
      c.fillStyle = color; c.fillRect(x0, yt, x1 - x0, yb - yt + 1); c.globalAlpha = 1;
    }
  }
  // The thing this part of the story is about.
  for (const card of film.cards) {
    const into = t - card.from, left = card.to - t; if (into < -0.02 || left < -0.35) continue; const img = image(card.name); if (!img.complete || !img.naturalWidth) continue;
    const arrive = still ? 1 : ease(clamp(into / 0.75)), gone = still ? 0 : clamp(-left / 0.35), size = (70 + 560 * arrive) * (1 + gone * 1.5), x = 540 + (still ? 0 : Math.sin(t * 1.7) * 16) + (1 - arrive) * -sway * 0.3, y = 1030 - 90 * arrive - (still ? 0 : Math.abs(Math.sin(t * 2.6)) * 44) + gone * 220;
    c.globalAlpha = (1 - gone) * clamp(into * 6 + 0.2); c.fillStyle = "rgba(20,18,40,.24)"; c.beginPath(); c.ellipse(x, 1300 - 250 * (1 - arrive), size * 0.34, size * 0.06, 0, 0, 7); c.fill();
    c.save(); c.translate(x, y); c.rotate(still ? 0 : Math.sin(t * 1.9) * 0.07); const edge = size * 0.022; for (let a = 0; a < 8; a++) c.drawImage(white(img), -size / 2 + Math.cos(a * Math.PI / 4) * edge, -size / 2 + Math.sin(a * Math.PI / 4) * edge, size, size); c.drawImage(img, -size / 2, -size / 2, size, size); c.restore(); c.globalAlpha = 1;
  }
  if (film.rain) { c.strokeStyle = "rgba(226,240,255,.62)"; c.lineWidth = 5; c.beginPath(); for (let i = 0; i < 90; i++) { const x = rnd(i) * (W + 200), y = (rnd(i + 31) * H + t * (1500 + rnd(i + 3) * 700)) % (H + 80) - 80; c.moveTo(x, y); c.lineTo(x - 16, y + 62); } c.stroke(); }
  c.fillStyle = "rgba(0,0,0,.035)"; c.fillRect(0, 0, W, H);
  for (const line of film.lines) if (t >= line.from && t < line.to) write(c, line);
}
const whites = new WeakMap<HTMLImageElement, HTMLCanvasElement>();
function white(img: HTMLImageElement) { let w = whites.get(img); if (!w) { w = document.createElement("canvas"); w.width = w.height = 240; const c = w.getContext("2d")!; c.drawImage(img, 0, 0, 240, 240); c.globalCompositeOperation = "source-in"; c.fillStyle = "#fff"; c.fillRect(0, 0, 240, 240); whites.set(img, w); } return w; }
/** Words as libass sets them: DejaVu Sans Bold, white with a dark outline, wrapped inside the margins. */
function write(c: CanvasRenderingContext2D, { style, text }: Line) {
  const s = STYLE[style], size = s.size / 1.164, room = 1080 - s.left - s.right, x = s.left + room / 2; c.font = `700 ${size}px "DejaVu Sans","DejaVu Bold",Verdana,sans-serif`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = "round";
  const all = text.split(" "), fit = (max: number) => { const out: string[] = []; let now = ""; for (const w of all) { const next = now ? `${now} ${w}` : w; if (now && c.measureText(next).width > max) { out.push(now); now = w; } else now = next; } out.push(now); return out; };
  let lines = fit(room); if (lines.length > 1) for (let max = room * 0.55; max < room; max += 12) { const even = fit(max); if (even.length === lines.length) { lines = even; break; } }
  const first = style === "Title" ? s.edge + size * 0.93 : 1920 - s.edge - size * 0.24 - (lines.length - 1) * s.size;
  lines.forEach((l2, i) => { const y = first + i * s.size; c.strokeStyle = "rgba(0,0,0,.44)"; c.lineWidth = s.outline * 2; c.strokeText(l2, x + s.shadow, y + s.shadow); c.strokeStyle = "#101010"; c.strokeText(l2, x, y); c.fillStyle = "#fff"; c.fillText(l2, x, y); });
}
