/** The handful of Zod checks the project's schemas use, with the same answers, at a fraction of the size. */
type Issue = { path: (string | number)[]; message: string };
type Check = (value: unknown, path: (string | number)[], issues: Issue[]) => unknown;
class Schema {
  constructor(readonly run: Check, readonly shape?: Record<string, Schema>) {}
  private also(test: (value: never) => boolean, message: string) { return new Schema((value, path, issues) => { const before = issues.length; const out = this.run(value, path, issues); if (issues.length === before && !test(out as never)) issues.push({ path, message }); return out; }); }
  private size = (value: unknown) => (typeof value === "number" ? value : (value as { length: number }).length);
  min(least: number) { return this.also((value) => this.size(value) >= least, `expected at least ${least}`); }
  max(most: number) { return this.also((value) => this.size(value) <= most, `expected at most ${most}`); }
  length(exact: number) { return this.also((value) => this.size(value) === exact, `expected ${exact}`); }
  int() { return this.also(Number.isInteger, "expected a whole number"); }
  nonnegative() { return this.min(0); }
  positive() { return this.also((value) => value > 0, "expected more than 0"); }
  nullable() { return new Schema((value, path, issues) => (value === null ? null : this.run(value, path, issues))); }
  optional() { return new Schema((value, path, issues) => (value === undefined ? undefined : this.run(value, path, issues))); }
  default(other: unknown) { return new Schema((value, path, issues) => (value === undefined ? other : this.run(value, path, issues))); }
  safeParse(value: unknown) { const issues: Issue[] = []; const data = this.run(value, [], issues); return issues.length ? { success: false as const, error: { issues } } : { success: true as const, data }; }
  parse(value: unknown) { const done = this.safeParse(value); if (!done.success) throw new Error(done.error.issues[0].message); return done.data; }
}
const is = (kind: string) => () => new Schema((value, path, issues) => { if (typeof value !== kind || value !== value) issues.push({ path, message: `expected ${kind}` }); return value; });
const one = (list: readonly unknown[]) => new Schema((value, path, issues) => { if (!list.includes(value)) issues.push({ path, message: `expected one of ${list.join(", ")}` }); return value; });
const object = (shape: Record<string, Schema>): Schema => new Schema((value, path, issues) => {
  if (typeof value !== "object" || !value || Array.isArray(value)) { issues.push({ path, message: "expected object" }); return value; }
  const out: Record<string, unknown> = {}; for (const key in shape) { const made = shape[key].run((value as Record<string, unknown>)[key], [...path, key], issues); if (made !== undefined || key in value) out[key] = made; } return out;
}, shape);
export const z = {
  string: is("string"), number: is("number"), boolean: is("boolean"), unknown: () => new Schema((value) => value), enum: one, literal: (value: unknown) => one([value]), object,
  array: (item: Schema) => new Schema((value, path, issues) => { if (!Array.isArray(value)) { issues.push({ path, message: "expected array" }); return value; } return value.map((each, at) => item.run(each, [...path, at], issues)); }),
  discriminatedUnion: (key: string, list: Schema[]) => new Schema((value, path, issues) => { const fit = list.find((each) => each.shape?.[key].safeParse((value as Record<string, unknown> | null)?.[key]).success); if (!fit) { issues.push({ path: [...path, key], message: "no matching kind" }); return value; } return fit.run(value, path, issues); }),
};
