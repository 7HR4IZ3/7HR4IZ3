/** The few date-fns functions the project uses. */
export const addDays = (date: Date, days: number) => { const out = new Date(date); out.setDate(out.getDate() + days); return out; };
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const two = (value: number) => String(value).padStart(2, "0");
export const format = (date: Date, shape: string) => shape.replace(/yyyy|LLLL|LLL|MM|dd|d|y/g, (part) => ({ yyyy: String(date.getFullYear()), y: String(date.getFullYear()), LLLL: MONTHS[date.getMonth()]!, LLL: MONTHS[date.getMonth()]!.slice(0, 3), MM: two(date.getMonth() + 1), dd: two(date.getDate()), d: String(date.getDate()) })[part]!);
const day = (date: Date, end: boolean) => { const out = new Date(date); if (end) out.setHours(23, 59, 59, 999); else out.setHours(0, 0, 0, 0); return out; };
export const startOfWeek = (date: Date, { weekStartsOn = 0 } = {}) => day(addDays(date, -((date.getDay() - weekStartsOn + 7) % 7)), false);
export const endOfWeek = (date: Date, options = {}) => day(addDays(startOfWeek(date, options), 6), true);
export const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);
export const endOfMonth = (date: Date) => day(new Date(date.getFullYear(), date.getMonth() + 1, 0), true);
