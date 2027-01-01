// Two made-up timesheets, dated from today so the app's own "Last 7 days" and "This month" find something.
import { parseCSVRow } from "./project/utils/csvParser";
import { rows } from "./packages/papaparse";
type Job = { project: string; client: string; tasks: string[]; users: string[]; billable: boolean };
const WORK: Job[] = [
  { project: "Ferry app", client: "Bluewater Ferries", tasks: ["Tide table layout", "Crossing times import", "Delay banner", "Winter schedule"], users: ["Nia", "Teo"], billable: true },
  { project: "Kite shop", client: "Kestrel Kites", tasks: ["Product pages", "Basket totals", "Wind guide", "Checkout fixes"], users: ["Nia"], billable: true },
  { project: "Seed list", client: "Thimble Garden", tasks: ["Sowing calendar", "Photo sorting", "Search by month"], users: ["Juno", "Teo"], billable: true },
  { project: "Admin", client: "Juniper Lane", tasks: ["Invoices", "Weekly planning", "Backups"], users: ["Nia", "Juno"], billable: false },
];
const MORE: Job[] = [
  { project: "Museum guide", client: "Lantern Museum", tasks: ["Audio stops", "Floor plan", "Large print view", "Ticket page"], users: ["Juno"], billable: true },
  { project: "Bread club", client: "Oat and Ember", tasks: ["Order form", "Delivery rounds", "Recipe cards"], users: ["Teo", "Nia"], billable: true },
  { project: "Ferry app", client: "Bluewater Ferries", tasks: ["Group bookings", "Harbour map"], users: ["Teo"], billable: true },
];
const HEAD = ["Project", "Client", "Description", "Task", "User", "Group", "Email", "Tags", "Billable", "Start Date", "Start Time", "End Date", "End Time", "Duration (h)", "Duration (decimal)", "Billable Rate (USD)", "Billable Amount (USD)"];
const two = (value: number) => String(value).padStart(2, "0"); const clock = (minutes: number) => `${two(Math.floor(minutes / 60))}:${two(minutes % 60)}:00`;
function sheet(jobs: Job[], days: number, seed: number) {
  let n = seed; const chance = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 2 ** 32; }; const out = [HEAD]; const today = new Date();
  for (let back = days; back >= 1; back -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - back); const day = date.getDay(); if (day === 0 || (day === 6 && chance() < 0.7)) continue;
    let at = 540 + Math.floor(chance() * 4) * 10; const many = day === 6 ? 1 : 1 + Math.floor(chance() * 2.7 + (Math.sin(back / 3) + 1) * 0.5);
    for (let one = 0; one < many; one += 1) {
      const job = jobs[Math.floor(chance() ** 1.3 * jobs.length)]!; const pick = <T,>(list: T[]) => list[Math.floor(chance() * list.length)]!; const spent = 35 + Math.floor(chance() * 150); const when = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}T00:00:00`;
      out.push([job.project, job.client, pick(job.tasks), "", pick(job.users), "", "", "", job.billable ? "Yes" : "No", when, clock(at), when, clock(at + spent), `${Math.floor(spent / 60)}:${two(spent % 60)}:00`, (spent / 60).toFixed(2), "0", "0"]); at += spent + 20;
    }
  }
  return out.map((row) => row.join(",")).join("\n");
}
export const SHEET = "https://timesheets.example/studio.csv";
export const sheets: Record<string, () => string> = { [SHEET]: () => sheet(MORE, 21, 77) };
/** The shared snapshot the app opens with, saved the way the app saves one. */
export function snapshot() {
  const [head, ...body] = rows(sheet(WORK, 30, 5)); const rate = 60;
  const timeEntries = body.map((row) => parseCSVRow(Object.fromEntries(head!.map((name, at) => [name, row[at]])))).map((entry) => ({ ...entry, amount: entry.timeDecimal * rate }));
  return { createdAt: new Date().toISOString(), data: JSON.stringify({ title: "Juniper Lane, last 30 days", timeEntries, defaultHourlyRate: rate, defaultRoundingInterval: 15, currentFilters: {}, activeView: "dashboard" }) };
}
