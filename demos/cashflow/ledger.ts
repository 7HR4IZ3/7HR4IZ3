/** LedgerStore.kt, carried over: every change goes through here, is checked, and either happens whole or not at all. It keeps its records in memory where the app keeps them in SQLite. */
import { AlertParser, AUTO_AT, Days, goalProgress, insights, isNamed, Learned, Money, norm, REASON_HINT, totals, Transfers, validDate, type Account, type ChartStyle, type Draft, type Entry, type Goal, type Insights, type ParsedAlert, type Progress, type ReviewItem, type Rule, type Suggestion } from "./core";

export const nudges = { CREDIT: "Money in", GOAL: "Goals", HABIT: "Spending habits", SUMMARY: "Weekly and monthly summary", REMINDER: "Reminders" };
interface Event extends ReviewItem { ignored: boolean; waiting: boolean }
export interface State { entries: Entry[]; review: ReviewItem[]; ignoredReview: ReviewItem[]; today: string; currency: string; capturePaused: boolean; confirmations: boolean; lastReceived: string | null; accounts: Account[]; suggestions: Suggestion[]; goals: Progress[]; insights: Insights; notify: Record<string, boolean>; rules: Rule[]; chartStyle: ChartStyle }
class Refused extends Error {}
const require = (ok: boolean, message: string): asserts ok => { if (!ok) throw new Refused(message); };

export class LedgerStore {
  private data = { entries: [] as Entry[], events: [] as Event[], seen: new Set<string>(), references: {} as Record<string, string>, accounts: [] as Account[], suggestions: [] as Suggestion[], goals: [] as Goal[], rules: [] as Rule[], pairs: {} as Record<string, boolean>, mine: [] as string[], notMine: [] as string[], currency: "NGN", paused: false, confirmations: true, chartStyle: "LINES" as ChartStyle, lastReceived: null as string | null, notify: { CREDIT: true, GOAL: true, HABIT: false, SUMMARY: true, REMINDER: true } as Record<string, boolean> };
  state!: State; private n = 0;
  constructor(private hooks: { now: () => string; recorded: (entry: Entry) => void; changed: () => void }) { this.reload(); }
  id = () => `r${++this.n}`;
  private reload() {
    const d = this.data, today = this.hooks.now().slice(0, 10), entries = [...d.entries].sort((a, b) => b.date.localeCompare(a.date)), live = new Set(entries.filter((e) => !e.deleted && !e.transferGroupId).map((e) => e.id));
    this.state = { entries, review: d.events.filter((e) => e.waiting && !e.ignored), ignoredReview: d.events.filter((e) => e.waiting && e.ignored), today, currency: d.currency, capturePaused: d.paused, confirmations: d.confirmations, lastReceived: d.lastReceived, accounts: d.accounts, suggestions: d.suggestions.filter((s) => live.has(s.firstId) && live.has(s.secondId)), goals: d.goals.filter((g) => !g.archived).flatMap((g) => goalProgress(g, entries, d.accounts, today) ?? []), insights: insights(entries, d.accounts, d.currency, today), notify: d.notify, rules: d.rules, chartStyle: d.chartStyle };
    this.hooks.changed();
  }
  private perform(block: () => void): string | null { const before = structuredClone(this.data); try { block(); this.reload(); return null; } catch (error) { this.data = before; return error instanceof Refused ? error.message : "Could not save. Please try again."; } }
  private put(entry: Entry) { const at = this.data.entries.findIndex((e) => e.id === entry.id); if (at < 0) this.data.entries.push(entry); else this.data.entries[at] = entry; }
  private entry(id: string) { const found = this.data.entries.find((e) => e.id === id); require(!!found, "Entry no longer exists"); return found!; }
  private group(e: Entry) { return e.transferGroupId ? this.data.entries.filter((o) => o.transferGroupId === e.transferGroupId && o.id !== e.id) : []; }

  save(draft: Draft, entryId: string | null, reviewId: string | null) { return this.perform(() => {
    require(draft.directionConfirmed, "Choose whether money came in or went out");
    const reviewed = reviewId ? this.data.events.find((e) => e.id === reviewId && e.waiting && !e.ignored) : undefined; require(!reviewId || !!reviewed, "This alert is no longer waiting for review");
    const amount = Money.parse(draft.amount, draft.currency); require(amount !== null, "Enter a positive amount with the right decimal places and a supported currency");
    require(draft.kind !== "INCOME" || draft.direction === "IN", "Income must be money in. Choose a different kind for money out."); require(!["EXPENSE", "FEE"].includes(draft.kind) || draft.direction === "OUT", "Spending and fees must be money out. Choose a different kind for money in.");
    const date = draft.date || this.hooks.now().slice(0, 10); require(validDate(date), "Use a real date in YYYY-MM-DD format");
    const old = entryId ? this.entry(entryId) : null; require(!old?.deleted, "Restore this record before editing it");
    const isTransfer = draft.kind === "TRANSFER", sameLeg = !!old && isTransfer && old.amountMinor === amount && old.currency === draft.currency && old.direction === draft.direction, keptGroup = sameLeg ? old.transferGroupId : null;
    const item: Entry = { id: old?.id ?? this.id(), amountMinor: amount, currency: draft.currency, direction: draft.direction, kind: draft.kind, status: draft.status, counterparty: draft.counterparty.trim(), account: draft.account.trim() || "Unassigned", note: draft.note.trim(), date, source: old?.source ?? reviewed?.source ?? "Manual", deleted: false, userEdited: !!old || !!reviewId, revision: (old?.revision ?? 0) + 1, capturedAt: old?.capturedAt || this.hooks.now(), transferGroupId: keptGroup, counterAccount: isTransfer ? old?.counterAccount ?? "" : "" };
    if (isNamed(item.account) && !this.data.accounts.some((a) => norm(a.name) === norm(item.account))) this.data.accounts.push({ id: this.id(), name: item.account, role: "SPENDING", hints: [], archived: false });
    if (old) for (const other of this.group(old)) this.put(keptGroup === null ? { ...other, transferGroupId: null, revision: other.revision + 1 } : { ...other, counterAccount: isNamed(item.account) ? item.account : other.counterAccount });
    this.put(item);
    if (reviewed) { reviewed.waiting = false; if (Learned.confirmable.has(reviewed.reason) && reviewed.draft.amount) this.data.rules = Learned.learn(this.data.rules, reviewed.source, reviewed.text, item.direction, item.kind, this.id()); }
  }); }
  remove(id: string) { return this.perform(() => { const e = this.entry(id); for (const other of this.group(e)) this.put({ ...other, transferGroupId: null, revision: other.revision + 1 }); this.put({ ...e, deleted: true, transferGroupId: null, revision: e.revision + 1 }); }); }
  restore(id: string) { return this.perform(() => { const e = this.entry(id); this.put({ ...e, deleted: false, revision: e.revision + 1 }); }); }
  setIgnored(id: string, ignored: boolean) { return this.perform(() => { const e = this.data.events.find((one) => one.id === id); if (e) e.ignored = ignored; }); }

  /** An alert arrives: read it, and record it, link it, ask about it or leave it alone. */
  ingest(text: string, source: string, key: string, respectPause = true) {
    let created: Entry | null = null; const d = () => this.data;
    const problem = this.perform(() => {
      require(text.trim() !== "", "Paste a payment alert first"); require(text.length <= 8192, "This alert is too long");
      if ((respectPause && d().paused) || d().seen.has(key)) return; let parsed = AlertParser.parse(text, d().currency, this.hooks.now().slice(0, 10)); if (parsed.irrelevant) return;
      parsed = this.applyLearned(parsed, source, text); d().lastReceived = this.hooks.now(); d().seen.add(key); const draft = parsed.draft; if (!draft) return;
      const referenceKey = parsed.reference ? `ref:${source}:${parsed.reference}` : null, existing = referenceKey ? d().entries.find((e) => e.id === d().references[referenceKey]) : undefined; let reason = parsed.reason, linked = false; const amount = Money.parse(draft.amount, draft.currency);
      if (existing) {
        if (existing.amountMinor === amount && existing.currency === draft.currency && existing.direction === draft.direction) { linked = true; if (!existing.deleted && !existing.userEdited && existing.status === "PENDING" && draft.status !== "PENDING") this.put({ ...existing, status: draft.status, revision: existing.revision + 1 }); else if (existing.status !== draft.status && !existing.deleted) reason = "Check this status update against the existing record"; }
        else reason = "Reference matches but payment details differ";
      }
      if (reason === null && !linked && amount !== null) {
        const fresh = this.annotate({ id: this.id(), amountMinor: amount, currency: draft.currency, direction: draft.direction, kind: draft.kind, status: draft.status, counterparty: draft.counterparty, account: "Unassigned", note: "", date: draft.date, source, deleted: false, userEdited: false, revision: 1, capturedAt: this.hooks.now(), transferGroupId: null, counterAccount: "" }, text, source);
        this.put(fresh); created = this.pairOrSuggest(fresh); if (referenceKey) d().references[referenceKey] = fresh.id;
      }
      if (reason !== null) d().events.push({ id: key, source, text, reason, draft, ignored: false, waiting: true });
    });
    const made = created as Entry | null; if (!problem && made && made.status === "COMPLETED" && this.data.confirmations) this.hooks.recorded(made);
    return problem;
  }
  private applyLearned(parsed: ParsedAlert, source: string, text: string): ParsedAlert {
    const draft = parsed.draft; if (!draft?.amount || !Learned.confirmable.has(parsed.reason!)) return parsed; const rule = Learned.best(this.data.rules, source, Learned.words(text)); if (!rule) return parsed;
    const learned = { ...draft, direction: rule.direction, kind: rule.kind !== "UNCLASSIFIED" ? rule.kind : draft.kind }; if (rule.confirmations < AUTO_AT) return { ...parsed, draft: { ...learned, directionConfirmed: false }, reason: REASON_HINT };
    rule.uses++; return { ...parsed, draft: { ...learned, directionConfirmed: true }, reason: null };
  }
  private annotate(entry: Entry, text: string, source: string): Entry {
    const account = Transfers.matchAccount(this.data.accounts, source, text); const e = account ? { ...entry, account: account.name } : entry; if (e.status !== "COMPLETED") return e;
    const own = Transfers.ownCounterparty({ accounts: this.data.accounts, myNames: [], mine: new Set(this.data.mine), notMine: new Set(this.data.notMine) }, e.counterparty, e.account); return own ? { ...e, kind: "TRANSFER", counterAccount: own.account ?? "" } : e;
  }
  private pairOrSuggest(entry: Entry): Entry {
    if (entry.status !== "COMPLETED" || entry.transferGroupId) return entry; const partners = Transfers.counterparts(entry, this.data.entries, 600); if (partners.length !== 1) return entry; const other = partners[0]!, key = Transfers.pairKey(entry.account, other.account), known = key ? this.data.pairs[key] : undefined;
    if (entry.kind === "TRANSFER" || known === true) return this.link(entry, other); if (known === false) return entry;
    if (!this.data.suggestions.some((s) => [s.firstId, s.secondId].includes(entry.id) && [s.firstId, s.secondId].includes(other.id))) this.data.suggestions.push({ id: this.id(), firstId: other.id, secondId: entry.id }); return entry;
  }
  private link(a: Entry, b: Entry) { const group = this.id(), leg = (self: Entry, other: Entry): Entry => ({ ...self, kind: "TRANSFER", transferGroupId: group, revision: self.revision + 1, counterAccount: isNamed(other.account) ? other.account : self.counterAccount }), first = leg(a, b); this.put(first); this.put(leg(b, a)); return first; }
  private remember(counterparty: string, mine: boolean) { const key = norm(counterparty); if (!key) return; this.data.mine = this.data.mine.filter((one) => one !== key); this.data.notMine = this.data.notMine.filter((one) => one !== key); (mine ? this.data.mine : this.data.notMine).push(key); }
  answerTransfer(id: string, mine: boolean) { return this.perform(() => { const s = this.data.suggestions.find((one) => one.id === id); require(!!s, "This question is no longer open"); const a = this.entry(s!.firstId), b = this.entry(s!.secondId); if (mine && !a.deleted && !b.deleted && !a.transferGroupId && !b.transferGroupId) this.link(a, b); const key = Transfers.pairKey(a.account, b.account); if (key) this.data.pairs[key] = mine; this.remember(a.counterparty, mine); this.remember(b.counterparty, mine); this.data.suggestions = this.data.suggestions.filter((one) => one.id !== id); }); }
  markTransfer(id: string, counterAccount: string) { return this.perform(() => { const e = this.entry(id); this.put({ ...e, kind: "TRANSFER", counterAccount, userEdited: true, revision: e.revision + 1 }); this.remember(e.counterparty, true); }); }
  unlinkTransfer(id: string) { return this.perform(() => { const e = this.entry(id); for (const leg of [e, ...this.group(e)]) { this.put({ ...leg, kind: leg.direction === "IN" ? "INCOME" : "EXPENSE", transferGroupId: null, counterAccount: "", userEdited: true, revision: leg.revision + 1 }); this.remember(leg.counterparty, false); } }); }
  saveAccount(account: Account) { return this.perform(() => { const name = account.name.trim(); require(name !== "" && name.length <= 40, "Give the account a name of up to 40 characters"); require(isNamed(name), "Choose a different account name"); const old = this.data.accounts.find((a) => a.id === account.id); require(!this.data.accounts.some((a) => a.id !== old?.id && norm(a.name) === norm(name)), "You already have an account with this name"); const saved = { ...account, id: old?.id ?? this.id(), name, hints: [...new Set(account.hints.map((one) => one.trim()).filter(Boolean))].slice(0, 10) }; if (old) { this.data.accounts = this.data.accounts.map((a) => a.id === old.id ? saved : a); const renamed = (v: string) => norm(v) === norm(old.name) ? name : v; this.data.entries = this.data.entries.map((e) => ({ ...e, account: renamed(e.account), counterAccount: renamed(e.counterAccount) })); } else this.data.accounts.push(saved); }); }
  saveGoal(goal: Goal) { return this.perform(() => { const name = goal.name.trim(); require(name !== "" && name.length <= 40, "Give the goal a name of up to 40 characters"); require(goal.amountMinor > 0, "Enter an amount above zero"); if (goal.period === "CUSTOM") { const a = Days.number(goal.customStart), b = Days.number(goal.customEnd); require(a !== null && b !== null, "Use real dates in YYYY-MM-DD format"); require(b >= a, "The end date must not be before the start"); } this.data.goals.push({ ...goal, id: this.id(), name }); }); }
  archiveGoal(id: string) { return this.perform(() => { this.data.goals = this.data.goals.map((g) => g.id === id ? { ...g, archived: true } : g); }); }
  forget(id: string | null) { this.perform(() => { this.data.rules = id ? this.data.rules.filter((r) => r.id !== id) : []; }); }
  set<K extends "currency" | "paused" | "confirmations" | "chartStyle">(key: K, value: LedgerStore["data"][K]) { this.perform(() => { this.data[key] = value; }); }
  setNotify(key: string, on: boolean) { this.perform(() => { this.data.notify = { ...this.data.notify, [key]: on }; }); }
  creditDetail(entry: Entry) { if (entry.direction !== "IN" || entry.kind === "TRANSFER" || !this.data.notify.CREDIT) return null; const net = totals(this.data.entries.filter((e) => e.date === entry.date), entry.currency).net; return `Money in. Net for the day: ${net < 0 ? "-" : "+"}${Money.display(Math.abs(net), entry.currency)}`; }
  csv() { const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`; return ["id,date,amount,currency,direction,kind,status,counterparty,account,note,source,counter_account,transfer_group", ...this.state.entries.filter((e) => !e.deleted).map((e) => [e.id, e.date, Money.decimal(e.amountMinor, e.currency), e.currency, e.direction, e.kind, e.status, e.counterparty, e.account, e.note, e.source, e.counterAccount, e.transferGroupId ?? ""].map(cell).join(","))].join("\r\n"); }
  /** Sample records, put in before the first picture. */
  fill(entries: Partial<Entry>[], accounts: Omit<Account, "id">[], goals: Partial<Goal>[]) { this.perform(() => { this.data.accounts = accounts.map((a) => ({ ...a, id: this.id() })); for (const e of entries) this.put({ id: this.id(), amountMinor: 0, currency: "NGN", direction: "OUT", kind: "EXPENSE", status: "COMPLETED", counterparty: "", account: "Unassigned", note: "", date: "", source: "Manual", deleted: false, userEdited: false, revision: 1, capturedAt: `${e.date}T12:00:00Z`, transferGroupId: null, counterAccount: "", ...e }); this.data.goals = goals.map((g) => ({ id: this.id(), name: "", type: "SPENDING_LIMIT", amountMinor: 0, currency: "NGN", period: "MONTHLY", customStart: "", customEnd: "", counterparty: "", accounts: [], archived: false, ...g })); }); }
}
