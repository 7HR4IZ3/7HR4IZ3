import { Money, type Direction, type Kind, type Status } from "./core";
/** MoneyWords.kt */
export const kinds: Record<Kind, string> = { INCOME: "Income", EXPENSE: "Expense", TRANSFER: "Own transfer", REFUND: "Refund", FEE: "Fee", UNCLASSIFIED: "Not yet classified" };
export const statuses: Record<Status, string> = { COMPLETED: "Completed", PENDING: "Pending", FAILED: "Payment failed" };
export const long: Record<string, string> = { NGN: "Nigerian naira", USD: "US dollar", GBP: "British pound", EUR: "Euro", CAD: "Canadian dollar", GHS: "Ghanaian cedi", KES: "Kenyan shilling", ZAR: "South African rand", INR: "Indian rupee", JPY: "Japanese yen", KWD: "Kuwaiti dinar" };
export const symbol: Record<string, string> = { NGN: "₦", USD: "$", GBP: "£", EUR: "€", CAD: "C$", GHS: "₵", KES: "KSh", ZAR: "R", INR: "₹", JPY: "¥", KWD: "KD" };
export const signed = (minor: number, currency: string) => minor < 0 ? `− ${Money.display(-minor, currency)}` : Money.display(minor, currency);
export const origin = (source: string) => source.toLowerCase() === "manual" ? "Entered by hand" : `Captured from ${source}`;
/** FlowScreens.kt: why an amount can't be recorded, and what each key does. */
export function amountProblem(text: string, currency: string): string | null {
  const clean = text.trim().replace(/\.+$/, ""); if (!Money.currencies.includes(currency)) return "Pick a currency, or leave this for later."; if (!clean) return "Enter the amount."; if (!/^[0-9]+(?:\.[0-9]+)?$/.test(clean)) return "Use digits and one decimal point.";
  const exp = Money.exponent(currency), decimals = (clean.split(".")[1] ?? "").length; if (decimals > exp) return exp === 0 ? `${currency} has no decimals.` : `${currency} allows at most ${exp} decimals.`; return Money.parse(clean, currency) === null ? "The amount must be more than zero." : null;
}
export const grouped = (text: string) => { const [whole, part] = text.split("."); const out = (whole || "0").replace(/\B(?=(\d{3})+$)/g, ","); return text.includes(".") ? `${out}.${part}` : out; };
export function pressKey(now: string, key: string, currency: string) {
  const exp = Money.exponent(currency); if (key === "<") return now.slice(0, -1); if (key === ".") return exp === 0 || now.includes(".") ? now : now === "" ? "0." : `${now}.`;
  if (now.replace(/\D/g, "").length >= 15 || (now.includes(".") && (now.split(".")[1] ?? "").length >= exp)) return now; return now === "0" ? key : now + key;
}
export const kindAfter = (kind: Kind, direction: Direction): Kind => (kind === "INCOME" && direction === "OUT") || ((kind === "EXPENSE" || kind === "FEE") && direction === "IN") ? "UNCLASSIFIED" : kind;
