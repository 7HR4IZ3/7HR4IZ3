/** backend/bottle/main.py and the sample rows of models.py, answered here in place of http://localhost:9999. */
const LOREM = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Earum, ratione quidem. Neque distinctio nulla optio adipisci perferendis beatae, voluptas delectus quae corrupti natus hic voluptates ipsum repellat asperiores architecto exercitationem!";
const BODY = [LOREM, LOREM, LOREM].join("/nl/"), today = new Date();
type Row = Record<string, string | number>;
const randint = (from: number, to: number) => from + Math.floor(Math.random() * (to - from + 1));
const post = (title: string, date: string, rating: number, i: number): Row => ({ id: i + 1, author_id: 1, title, image: `blog/cover-${i % 4 + 1}.svg`, date, body: BODY, category: "LifeStyle, Food, Healthy, Sports, Entertainment", tag: "Projects, Design, Travel, Brand, Trending, Knowledge, Food", rating });
const tables: Record<string, Row[]> = {
  posts: [
    ...["Brython vs pyscript", "Top 3 web frameworks", "Django or flask", "Wsgi vs Asgi", "Python for web-dev", "Django or flask part2", "Wsgi vs Asgi part2", "Python for web-dev part2"].map((t, i) => post(t, "2022-05-17", 4, i)),
    ...Array.from({ length: 100 }, (_, i) => post(`dummy post number ${randint(0, 500)} on index ${60 + i}`, `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`, randint(0, 5), i + 8)),
  ],
  plans: [["Membership", "mai-people", "30", 2], ["Dedicated", "mai-business", "60", 5], ["Private", "mai-rocket-outline", "90", 2]].map(([title, icon_cls, price, rating], i) => ({ id: i + 1, title, icon_cls, detail: "Choose the plan that right for you", price, period: "monthly", rating }) as Row),
};
/** SQL's "like": % is anything, and capitals don't matter. */
const like = (value: string, pattern: string) => new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".")}$`, "is").test(value);

export function answer(address: string): unknown {
  const url = new URL(address), [, , table, second, third] = url.pathname.replace(/\/$/, "").split("/"), ask = url.searchParams; let data = tables[table] ?? [];
  if (second === "length") return data.length;
  if (second === "random") return Array.from({ length: +third }, () => data.at(randint(0, data.length) - 1));
  const keyword = ask.get("keyword"), title = ask.get("title");
  if (keyword) data = data.filter((row) => like(String(row.title), `%${keyword.trim().replace(/ /g, "%")}%`) || like(String(row.body), `%${keyword}%`));
  else if (title) return data.filter((row) => row.title === title);
  const total = data.length, from = ask.get("from"), to = ask.get("to"), limit = ask.get("limit");
  if (from && to) data = data.slice(+from - 1, +to);
  if (limit) data = data.slice(0, +limit);
  return { data, total, length: data.length };
}
