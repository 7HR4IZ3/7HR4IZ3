/** Cashflow's own rules, carried over from Kotlin name for name: Models.kt, Parser.kt, Accounts.kt, Goals.kt, Insights.kt, Learned.kt, Dates.kt and PaperDates.kt. No screen and no clock in here. */
export type Direction = "IN" | "OUT"; export type Kind = "INCOME" | "EXPENSE" | "TRANSFER" | "REFUND" | "FEE" | "UNCLASSIFIED"; export type Status = "COMPLETED" | "PENDING" | "FAILED"; export type ChartStyle = "LINES" | "PULSE" | "BARS";
export interface Entry { id: string; amountMinor: number; currency: string; direction: Direction; kind: Kind; status: Status; counterparty: string; account: string; note: string; date: string; source: string; deleted: boolean; userEdited: boolean; revision: number; capturedAt: string; transferGroupId: string | null; counterAccount: string }
export interface Draft { amount: string; currency: string; direction: Direction; kind: Kind; status: Status; counterparty: string; account: string; note: string; date: string; directionConfirmed: boolean }
export const draftOf = (more: Partial<Draft> = {}): Draft => ({ amount: "", currency: "NGN", direction: "OUT", kind: "EXPENSE", status: "COMPLETED", counterparty: "", account: "Unassigned", note: "", date: "", directionConfirmed: true, ...more });
export interface ReviewItem { id: string; source: string; text: string; reason: string; draft: Draft }

// --- Money
export const Money = {
  currencies: ["NGN", "USD", "GBP", "EUR", "CAD", "GHS", "KES", "ZAR", "INR", "JPY", "KWD"],
  exponent: (currency: string) => currency === "JPY" ? 0 : currency === "KWD" ? 3 : 2,
  parse(value: string, currency: string): number | null {
    if (!Money.currencies.includes(currency)) return null; const clean = value.trim(); if (!/^[0-9]+(?:\.[0-9]+)?$/.test(clean)) return null;
    const [whole, part = ""] = clean.split("."), exp = Money.exponent(currency); if (part.length > exp) return null; const minor = Number(whole + part.padEnd(exp, "0")); return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
  },
  decimal(minor: number, currency: string) { const exp = Money.exponent(currency), digits = String(minor).padStart(exp + 1, "0"); return exp === 0 ? digits : `${digits.slice(0, -exp)}.${digits.slice(-exp)}`; },
  display(minor: number, currency: string) { const [whole, part] = Money.decimal(minor, currency).split("."); return `${currency} ${whole!.replace(/\B(?=(\d{3})+$)/g, ",")}${part ? `.${part}` : ""}`; },
};
export interface Totals { incoming: number; outgoing: number; net: number }
export function totals(entries: Entry[], currency: string): Totals {
  let incoming = 0, outgoing = 0; for (const e of entries) { if (e.deleted || e.currency !== currency || e.status !== "COMPLETED" || e.kind === "TRANSFER") continue; if (e.direction === "IN") incoming += e.amountMinor; else outgoing += e.amountMinor; } return { incoming, outgoing, net: incoming - outgoing };
}

// --- Dates
const civil = (days: number): [number, number, number] => { const z = days + 719468, era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365), doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9); return [yoe + era * 400 + (m <= 2 ? 1 : 0), m, d]; };
const civilToDays = (y: number, m: number, d: number) => { const year = m <= 2 ? y - 1 : y, era = Math.floor(year / 400), yoe = year - era * 400, doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy; return era * 146097 + doe - 719468; };
const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export const Days = {
  number(date: string): number | null { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date.trim()); if (!m) return null; const day = civilToDays(+m[1]!, +m[2]!, +m[3]!); return Days.date(day) === m[0] ? day : null; },
  date(day: number) { const [y, m, d] = civil(day); return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; },
  weekday: (day: number) => (((day + 3) % 7) + 7) % 7, weekStart: (day: number) => day - Days.weekday(day),
  monthStart(day: number) { const [y, m] = civil(day); return civilToDays(y, m, 1); }, monthEnd(day: number) { const [y, m] = civil(day); return m === 12 ? civilToDays(y + 1, 1, 1) - 1 : civilToDays(y, m + 1, 1) - 1; },
  sameMonth(a: number, b: number) { const [y, m] = civil(a), [v, n] = civil(b); return y === v && m === n; },
  short(day: number) { const [, m, d] = civil(day); return `${months[m - 1]} ${d}`; },
  label(date: string) { const day = Days.number(date); if (day === null) return date || "Unknown date"; const [, m, d] = civil(day); return `${names[Days.weekday(day)]} ${d} ${months[m - 1]}`; },
};
export const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Days.number(value) !== null;

// --- AlertParser
export const REASON_DIRECTION = "Check whether money came in or went out", REASON_CONFIRM = "Confirm the payment details";
export interface ParsedAlert { draft: Draft | null; reason: string | null; reference?: string; irrelevant?: boolean }
export const AlertParser = {
  parse(text: string, _currency: string, today: string): ParsedAlert {
    if (/\b(otp|one[- ]time|verification code|security code|passcode)\b/i.test(text)) return { draft: null, reason: null, irrelevant: true };
    const inWords = /\b(credited|received|credit alert|deposit received)\b/i.test(text), outWords = /\b(debited|sent|paid|debit alert|payment to)\b/i.test(text);
    const amounts = [...text.matchAll(/(NGN|USD|GBP|EUR|CAD|GHS|KES|ZAR|INR|JPY|KWD|₦|£|€)\s*([0-9][0-9,]*(?:\.[0-9]+)?)/gi)];
    if (!inWords && !outWords && !amounts.length) return { draft: null, reason: null, irrelevant: true };
    const directionKnown = inWords !== outWords; const base = draftOf({ currency: "", date: today, kind: "UNCLASSIFIED", direction: inWords ? "IN" : "OUT", directionConfirmed: directionKnown });
    if (amounts.length !== 1) return { draft: base, reason: amounts.length ? "Several amounts appear in this alert" : "Amount or currency missing" };
    const raw = amounts[0]![1]!.toUpperCase(), currency = ({ "₦": "NGN", "£": "GBP", "€": "EUR" } as Record<string, string>)[raw] ?? raw, rawAmount = amounts[0]![2]!;
    if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)(?:\.[0-9]+)?$/.test(rawAmount)) return { draft: { ...base, currency }, reason: "Check the amount separators" };
    const amount = rawAmount.replaceAll(",", ""); if (Money.parse(amount, currency) === null) return { draft: { ...base, currency }, reason: "Check the amount" };
    const pending = /\b(pending|processing|scheduled|initiated)\b/i.test(text), failed = /\b(failed|declined|unsuccessful|cancelled)\b/i.test(text), reversal = /\b(reversed|reversal|refund)\b/i.test(text);
    const counterparty = cleanCounterparty(/\b(?:to|from)\s+(\p{L}[\p{L} .'-]{0,70})/iu.exec(text)?.[1] ?? "");
    const reference = /\b(?:ref(?:erence)?|session id)[: #]+([a-z0-9-]{5,80})/i.exec(text)?.[1]?.toUpperCase();
    const draft: Draft = { ...base, amount, currency, counterparty, status: failed ? "FAILED" : pending ? "PENDING" : "COMPLETED", kind: reversal ? "REFUND" : "UNCLASSIFIED" };
    const explicit = /\b(debited|credited|debit alert|credit alert)\b/i.test(text);
    return { draft, reference, reason: !directionKnown ? REASON_DIRECTION : reversal ? "Link this refund or reversal to its original payment" : !explicit ? REASON_CONFIRM : null };
  },
  displayName: (raw: string) => cleanCounterparty(raw).split(" ").map((w) => w.length > 3 && /\p{L}/u.test(w) && w === w.toUpperCase() ? w[0]! + w.slice(1).toLowerCase() : w).join(" "),
};
function cleanCounterparty(raw: string) {
  let name = raw; const stop = /\s+(?:view|log\s?in|login|check|available|avail|balance|bal|ref(?:erence)?|session|narration|desc(?:ription)?|on|via|using|at|for|dated?|thank)\b/i.exec(name); if (stop) name = name.slice(0, stop.index);
  for (let i = name.indexOf(". "); i !== -1; i = name.indexOf(". ", i + 1)) if (i >= 2 && /\p{L}/u.test(name[i - 1]!) && /\p{L}/u.test(name[i - 2]!)) { name = name.slice(0, i); break; }
  return name.trim().replace(/[.,-]+$/, "").trim();
}

// --- Accounts and transfers
export type Role = "SPENDING" | "SAVINGS" | "OTHER";
export interface Account { id: string; name: string; role: Role; hints: string[]; archived: boolean }
export interface Suggestion { id: string; firstId: string; secondId: string }
export const norm = (value: string) => value.trim().toLowerCase(); export const isNamed = (account: string) => account.trim() !== "" && norm(account) !== "unassigned";
const wholeWord = (hay: string, needle: string) => needle.length >= 3 && new RegExp(`(^|\\W)${needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(\\W|$)`).test(hay);
export function savings(entries: Entry[], accounts: Account[], currency: string, from?: string, to?: string, only?: Set<string>) {
  const roles = new Map(accounts.map((a) => [norm(a.name), a.role])), wanted = only && new Set([...only].map(norm)); let saved = 0, withdrawn = 0;
  for (const e of entries) {
    if (e.deleted || e.currency !== currency || e.status !== "COMPLETED" || e.kind !== "TRANSFER" || (from && e.date < from) || (to && e.date > to) || (e.transferGroupId && e.direction === "IN")) continue;
    const [source, destination] = e.direction === "OUT" ? [e.account, e.counterAccount] : [e.counterAccount, e.account], a = roles.get(norm(source)), b = roles.get(norm(destination));
    if (b === "SAVINGS" && a !== "SAVINGS" && (!wanted || wanted.has(norm(destination)))) saved += e.amountMinor; if (a === "SAVINGS" && b !== "SAVINGS" && (!wanted || wanted.has(norm(source)))) withdrawn += e.amountMinor;
  }
  return { saved, withdrawn, net: saved - withdrawn };
}
export interface Ownership { accounts: Account[]; myNames: string[]; mine: Set<string>; notMine: Set<string> }
export const Transfers = {
  matchAccount(accounts: Account[], source: string, text: string) { const hay = [norm(source), norm(text)], hits = accounts.filter((a) => !a.archived && a.hints.some((hint) => norm(hint).length >= 3 && hay.some((one) => one.includes(norm(hint))))); return hits.length === 1 ? hits[0]! : null; },
  ownCounterparty(own: Ownership, counterparty: string, ownAccount: string): { account: string | null } | null {
    const cp = norm(counterparty); if (!cp || own.notMine.has(cp)) return null;
    const hit = own.accounts.find((a) => !a.archived && norm(a.name) !== norm(ownAccount) && (wholeWord(cp, norm(a.name)) || a.hints.some((one) => norm(one) === cp))); if (hit) return { account: hit.name };
    return own.myNames.some((one) => wholeWord(cp, norm(one))) || own.mine.has(cp) ? { account: null } : null;
  },
  counterparts(entry: Entry, entries: Entry[], seconds: number) {
    const at = Date.parse(entry.capturedAt); if (Number.isNaN(at)) return [];
    const different = (a: Entry, b: Entry) => isNamed(a.account) && isNamed(b.account) ? norm(a.account) !== norm(b.account) : isNamed(a.account) !== isNamed(b.account) ? true : a.source !== b.source;
    return entries.filter((o) => o.id !== entry.id && !o.deleted && o.status === "COMPLETED" && !o.transferGroupId && o.currency === entry.currency && o.amountMinor === entry.amountMinor && o.direction !== entry.direction && different(entry, o) && Math.abs(Date.parse(o.capturedAt) - at) <= seconds * 1000);
  },
  pairKey: (a: string, b: string) => isNamed(a) && isNamed(b) ? [norm(a), norm(b)].sort().join("|") : null,
};

// --- Goals
export type GoalType = "SPENDING_LIMIT" | "SAVING_TARGET"; export type GoalPeriod = "WEEKLY" | "MONTHLY" | "CUSTOM"; export type GoalState = "ON_TRACK" | "CLOSE" | "OVER" | "REACHED" | "ENDED";
export interface Goal { id: string; name: string; type: GoalType; amountMinor: number; currency: string; period: GoalPeriod; customStart: string; customEnd: string; counterparty: string; accounts: string[]; archived: boolean }
export interface Progress { goal: Goal; from: string; to: string; amountMinor: number; remainingMinor: number; fraction: number; daysLeft: number; perDayMinor: number; state: GoalState }
export function spending(entries: Entry[], currency: string, from: string, to: string, counterparty = "") {
  const scope = norm(counterparty); let total = 0, refunded = 0;
  for (const e of entries) { if (e.deleted || e.currency !== currency || e.status !== "COMPLETED" || e.kind === "TRANSFER" || e.date < from || e.date > to) continue; if (e.direction === "OUT" && (!scope || norm(e.counterparty).includes(scope))) total += e.amountMinor; if (e.direction === "IN" && e.kind === "REFUND" && !scope) refunded += e.amountMinor; }
  return Math.max(0, total - refunded);
}
export function goalProgress(goal: Goal, entries: Entry[], accounts: Account[], todayDate: string): Progress | null {
  const today = Days.number(todayDate); if (today === null) return null; let start: number | null, end: number | null;
  if (goal.period === "WEEKLY") { start = Days.weekStart(today); end = start + 6; } else if (goal.period === "MONTHLY") { start = Days.monthStart(today); end = Days.monthEnd(today); } else { start = Days.number(goal.customStart); end = Days.number(goal.customEnd); }
  if (start === null || end === null || end < start) return null; const from = Days.date(start), to = Days.date(end), limit = goal.type === "SPENDING_LIMIT";
  const amount = limit ? spending(entries, goal.currency, from, to, goal.counterparty) : Math.max(0, savings(entries, accounts, goal.currency, from, to, goal.accounts.length ? new Set(goal.accounts) : undefined).net);
  const remaining = Math.max(0, goal.amountMinor - amount), daysLeft = Math.max(0, end - today + 1), fraction = amount / goal.amountMinor, over = today > end; let state: GoalState;
  if (limit) state = amount > goal.amountMinor ? "OVER" : amount >= goal.amountMinor - Math.floor(goal.amountMinor / 5) ? "CLOSE" : over ? "ENDED" : "ON_TRACK";
  else { const elapsed = (Math.min(today, end) - start + 1) / (end - start + 1); state = amount >= goal.amountMinor ? "REACHED" : over ? "ENDED" : elapsed >= 0.25 && fraction < 0.8 * elapsed ? "CLOSE" : "ON_TRACK"; }
  return { goal, from, to, amountMinor: amount, remainingMinor: remaining, fraction, daysLeft, perDayMinor: daysLeft > 0 ? Math.floor(remaining / daysLeft) : 0, state };
}

// --- InsightEngine
export interface Signal { kind: string; positive: boolean | null; text: string }
export interface Insights { month: { saved: number } | null; signals: Signal[] }
const median = (values: number[]) => { const sorted = [...values].sort((a, b) => a - b); return sorted.length ? sorted[sorted.length >> 1]! : 0; };
const groupBy = <T>(list: T[], key: (one: T) => string) => { const map = new Map<string, T[]>(); for (const one of list) { const k = key(one); const had = map.get(k); if (had) had.push(one); else map.set(k, [one]); } return map; };
export function insights(entries: Entry[], accounts: Account[], currency: string, todayDate: string): Insights {
  const today = Days.number(todayDate); if (today === null) return { month: null, signals: [] };
  const debits = entries.filter((e) => !e.deleted && e.currency === currency && e.status === "COMPLETED" && e.kind !== "TRANSFER" && e.direction === "OUT"); const day = (e: Entry) => Days.number(e.date)!;
  const large = (): Signal | null => { const recent = debits.filter((e) => day(e) >= today - 6 && day(e) <= today), history = debits.filter((e) => !recent.includes(e)); if (history.length < 8) return null; const usual = median(history.map((e) => e.amountMinor)); if (usual <= 0) return null; const big = recent.filter((e) => e.amountMinor > usual * 3).sort((a, b) => b.amountMinor - a.amountMinor)[0]; return big ? { kind: "LARGE_DEBIT", positive: null, text: `A payment of ${Money.display(big.amountMinor, currency)} stands out, about ${Math.round(big.amountMinor / usual)} times your usual.` } : null; };
  const small = (): Signal | null => { const top = [...groupBy(debits.filter((e) => e.date === todayDate && e.counterparty.trim()), (e) => norm(e.counterparty)).values()].filter((g) => g.length >= 4).sort((a, b) => b.length - a.length)[0]; return top ? { kind: "FREQUENT_SMALL", positive: null, text: `${top.length} payments to ${top[0]!.counterparty} today.` } : null; };
  const pace = (): Signal | null => { const start = Days.weekStart(today), elapsed = today - start + 1; if (elapsed < 3) return null; const before = [1, 2, 3, 4].map((n) => spending(entries, currency, Days.date(start - 7 * n), Days.date(start - 7 * n + 6))); if (before.filter((v) => v > 0).length < 3) return null; const expected = median(before) * elapsed / 7; if (expected <= 0) return null; const change = (spending(entries, currency, Days.date(start), Days.date(today)) - expected) / expected, percent = Math.round(Math.abs(change) * 100); return change <= -0.2 ? { kind: "SPENDING_PACE", positive: true, text: `Spending is ${percent}% lower than your usual week so far.` } : change >= 0.2 ? { kind: "SPENDING_PACE", positive: false, text: `Spending is ${percent}% higher than your usual week so far.` } : null; };
  const recurring = (): Signal | null => { for (const group of groupBy(debits.filter((e) => e.counterparty.trim()), (e) => `${norm(e.counterparty)}|${e.amountMinor}`).values()) { if (group.length !== 3) continue; const days = group.map(day).sort((a, b) => a - b); if (today - days[2]! > 45) continue; const gaps = [days[1]! - days[0]!, days[2]! - days[1]!], label = gaps.every((g) => g >= 6 && g <= 8) ? "weekly" : gaps.every((g) => g >= 27 && g <= 34) ? "monthly" : null; if (label) return { kind: "NEW_RECURRING", positive: null, text: `${group[0]!.counterparty} looks like a ${label} payment of ${Money.display(group[0]!.amountMinor, currency)}.` }; } return null; };
  const streak = (): Signal | null => { let weeks = 0; for (let n = 1; n <= 12; n++) { const start = Days.weekStart(today) - 7 * n; if (savings(entries, accounts, currency, Days.date(start), Days.date(start + 6)).net > 0) weeks++; else break; } return weeks >= 2 ? { kind: "SAVING_STREAK", positive: true, text: `You've added to savings ${weeks} weeks in a row.` } : null; };
  return { month: { saved: savings(entries, accounts, currency, Days.date(Days.monthStart(today)), Days.date(today)).saved }, signals: [large(), small(), pace(), recurring(), streak()].filter((one): one is Signal => one !== null) };
}

// --- Learned
export interface Rule { id: string; source: string; words: string[]; sample: string; direction: Direction; kind: Kind; confirmations: number; uses: number }
export const AUTO_AT = 2, REASON_HINT = "This looks like an alert you corrected before. Please confirm it.";
export const Learned = {
  confirmable: new Set([REASON_DIRECTION, REASON_CONFIRM, REASON_HINT]),
  words: (text: string) => [...new Set(text.toLowerCase().replace(/\b(?:hi|hello|dear)\s+[\p{L}' .-]{1,60}?(?=[,!:\n]|$)/gu, " ").replace(/[0-9][0-9,.]*/g, " ").match(/\p{L}{2,}/gu) ?? [])].sort().slice(0, 60),
  sample: (text: string) => text.replaceAll("\n", " ").replace(/[0-9][0-9,.]*/g, "#").trim().slice(0, 90),
  best(rules: Rule[], source: string, words: string[]) { let top: Rule | null = null, high = 0; for (const rule of rules) { if (rule.source !== source) continue; const a = new Set(rule.words), both = words.filter((w) => a.has(w)).length, score = a.size && words.length ? both / new Set([...a, ...words]).size : 0; if (score >= 0.75 && score > high) { top = rule; high = score; } } return top; },
  learn(rules: Rule[], source: string, text: string, direction: Direction, kind: Kind, id: string): Rule[] {
    const words = Learned.words(text); if (words.length < 4) return rules; const learned: Kind = ["INCOME", "EXPENSE", "FEE"].includes(kind) ? kind : "UNCLASSIFIED", match = Learned.best(rules, source, words);
    if (!match) return [...rules, { id, source, words, sample: Learned.sample(text), direction, kind: learned, confirmations: 1, uses: 0 }].slice(-200);
    const updated = match.direction === direction && (learned === "UNCLASSIFIED" || match.kind === learned || match.kind === "UNCLASSIFIED") ? { ...match, confirmations: match.confirmations + 1, kind: learned !== "UNCLASSIFIED" ? learned : match.kind } : { ...match, direction, kind: learned, confirmations: 1 };
    return rules.map((one) => one.id === match.id ? updated : one);
  },
};

// --- FlowSeries
export type Period = "DAY" | "WEEK" | "MONTH" | "ALL"; export interface FlowPoint { start: number; label: string; inMinor: number; outMinor: number }
export function flowSeries(entries: Entry[], currency: string, period: Period, today: number | null): FlowPoint[] {
  if (today === null) return []; const dated = entries.flatMap((e) => { const day = Days.number(e.date); return day === null ? [] : [[day, e] as const]; }); let from = today - 6, step = 1;
  if (period === "MONTH") { const start = Days.monthStart(today); from = today - start < 6 ? today - 6 : start; }
  if (period === "ALL") { const first = dated.length ? Math.min(...dated.map(([d]) => d)) : today - 6, span = Math.max(7, today - first + 1); if (span <= 31) from = today - span + 1; else { from = first; step = span <= 31 * 7 ? 7 : 30; } }
  const count = Math.min(36, Math.max(1, Math.floor((today - from) / step) + 1)), origin = today - (count - 1) * step;
  return Array.from({ length: count }, (_, i) => { const s = origin + i * step, sum = totals(dated.filter(([d]) => d >= s && d <= s + step - 1).map(([, e]) => e), currency); return { start: s, label: Days.short(s), inMinor: sum.incoming, outMinor: sum.outgoing }; });
}
export function inPeriod(entry: Entry, period: Period, today: number | null) { if (period === "ALL" || today === null) return true; const day = Days.number(entry.date); if (day === null) return false; return period === "DAY" ? day === today : period === "WEEK" ? day >= today - 6 && day <= today : Days.sameMonth(day, today); }
