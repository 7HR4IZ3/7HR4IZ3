import { Days, type Account, type Entry, type Goal } from "./core";
/** Everything here is made up: the banks, the shops, the people and the amounts. */
export const bank = "Harbour Bank", wallet = "Kite Wallet";
export const accounts: Omit<Account, "id">[] = [{ name: bank, role: "SPENDING", hints: ["harbour"], archived: false }, { name: "Kite", role: "SPENDING", hints: ["kite"], archived: false }, { name: "Nest", role: "SAVINGS", hints: [], archived: false }];
export function entries(today: number): Partial<Entry>[] {
  const rows: [number, string, number, string, Partial<Entry>?][] = [
    [30, "Bright Studio", 185000, bank, { direction: "IN", kind: "INCOME", note: "Logo work" }], [29, "Corner Kitchen", 4200, wallet], [28, "Fuel", 15000, "Manual"], [27, "Lark Mobile", 5000, bank, { note: "Data" }], [26, "Sunny Market", 22400, wallet], [25, "Corner Kitchen", 3800, wallet],
    [24, "Nest", 15000, bank, { kind: "TRANSFER", counterAccount: "Nest" }], [22, "Ridge Gym", 12000, bank], [21, "Blue Door Books", 7600, wallet], [20, "Ada Stores", 9800, wallet], [19, "Tunde", 30000, wallet, { direction: "IN", kind: "INCOME", note: "Paid back" }], [18, "Corner Kitchen", 5100, wallet],
    [17, "Nest", 15000, bank, { kind: "TRANSFER", counterAccount: "Nest" }], [16, "Sunny Market", 18650, wallet], [15, "City Ride", 2700, wallet], [14, "Bright Studio", 96000, bank, { direction: "IN", kind: "INCOME" }], [13, "Power Top Up", 20000, bank], [12, "Corner Kitchen", 4400, wallet], [11, "Ada Stores", 6350, wallet],
    [10, "Nest", 20000, bank, { kind: "TRANSFER", counterAccount: "Nest" }], [9, "Haircut", 3500, "Manual"], [8, "City Ride", 3100, wallet], [7, "Sunny Market", 24900, wallet], [6, "Cloud Notes", 9.99, bank, { currency: "USD", note: "Yearly" }], [5, "Fern and Co", 58000, bank, { direction: "IN", kind: "UNCLASSIFIED" }], [5, "Corner Kitchen", 4750, wallet],
    [4, "Lark Mobile", 5000, bank, { note: "Data" }], [3, "Nest", 15000, bank, { kind: "TRANSFER", counterAccount: "Nest" }], [3, "Ada Stores", 11200, wallet], [2, "City Ride", 2950, wallet], [2, "Blue Door Books", 6200, wallet, { status: "PENDING" }], [1, "Sunny Market", 19800, wallet, { kind: "UNCLASSIFIED" }], [1, "Tunde", 12000, wallet, { direction: "IN", kind: "UNCLASSIFIED" }], [0, "Corner Kitchen", 4300, wallet, { kind: "UNCLASSIFIED" }], [0, "Bus fare", 800, "Manual"],
  ];
  return rows.map(([ago, counterparty, amount, source, more], i) => { const date = Days.date(today - ago); return { counterparty, amountMinor: Math.round(amount * 100), source, account: source === bank ? bank : source === wallet ? "Kite" : "Unassigned", date, capturedAt: `${date}T0${i % 10}:${10 + i % 50}:00Z`, ...more }; });
}
export const goals = (today: number): Partial<Goal>[] => [{ name: "Monthly spending", amountMinor: 20000000, period: "CUSTOM", customStart: Days.date(today - 21), customEnd: Days.date(today + 9) }, { name: "Rainy day fund", type: "SAVING_TARGET", amountMinor: 8000000, period: "CUSTOM", customStart: Days.date(today - 25), customEnd: Days.date(today + 5) }];

// --- alerts that are waiting to arrive
export interface Alert { id: string; from: string; text: string }
let n = 0; const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!; const money = (low: number, high: number, step: number) => { const v = (Math.round((low + Math.random() * (high - low)) / step) * step).toFixed(2); return v.replace(/\B(?=(\d{3})+\.)/g, ","); }; const ref = (two: string) => `${two}-${Math.floor(10000 + Math.random() * 89999)}`;
export interface Kit { id: string; make: () => Alert[] }
const one = (id: string, from: string, text: () => string): Kit => ({ id, make: () => [{ id: `a${++n}`, from, text: text() }] });
export const kits: Kit[] = [
  one("in", bank, () => `Credit alert: NGN ${money(20000, 90000, 500)} from ${pick(["Bright Studio", "Fern and Co", "Tunde"])}. Ref: ${ref("HB")}`),
  one("out", wallet, () => `Debit alert: NGN ${money(1500, 9000, 50)} to ${pick(["Corner Kitchen", "City Ride", "Ada Stores"])}. Ref: ${ref("KT")}`),
  one("unsure", wallet, () => `You sent NGN ${money(2000, 15000, 100)} to ${pick(["Sunny Market", "Blue Door Books", "Ridge Gym"])}. Thank you for using Kite.`),
  one("save", bank, () => `Debit alert: NGN ${money(5000, 20000, 1000)} to Nest. Ref: ${ref("HB")}`),
  { id: "pair", make: () => { const amount = money(8000, 25000, 500); return [{ id: `a${++n}`, from: bank, text: `Debit alert: NGN ${amount} to wallet. Ref: ${ref("HB")}` }, { id: `a${++n}`, from: wallet, text: `Credit alert: NGN ${amount} from bank. Ref: ${ref("KT")}` }]; } },
  one("code", bank, () => `${Math.floor(100000 + Math.random() * 899999)} is your one-time code. Never share it.`),
  one("odd", wallet, () => `Debit alert: NGN ${money(900, 4000, 50)} to Lark Mobile. Balance NGN ${money(40000, 90000, 10)}`),
];
