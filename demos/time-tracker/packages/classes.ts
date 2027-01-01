// The three small packages the project joins class names with: clsx, tailwind-merge and class-variance-authority, as far as it uses them.
type Value = string | number | boolean | null | undefined | Value[] | Record<string, unknown>;
export function clsx(...values: Value[]): string { return values.flatMap((value) => (!value ? [] : Array.isArray(value) ? clsx(...value) : typeof value === "object" ? Object.keys(value).filter((key) => value[key]) : typeof value === "boolean" ? [] : String(value))).filter(Boolean).join(" "); }

/** What a class sets, so a later one can replace an earlier one. */
const GROUPS: [RegExp, string[]][] = [
  [/^(?:block|inline-block|inline|flex|inline-flex|grid|hidden|contents)$/, ["display"]], [/^(?:static|fixed|absolute|relative|sticky)$/, ["position"]],
  [/^size-/, ["size", "width", "height"]], [/^w-/, ["width"]], [/^h-/, ["height"]], [/^min-w-/, ["min-width"]], [/^min-h-/, ["min-height"]], [/^max-w-/, ["max-width"]], [/^max-h-/, ["max-height"]],
  [/^-?m-/, ["mt", "mr", "mb", "ml"]], [/^-?mx-/, ["mr", "ml"]], [/^-?my-/, ["mt", "mb"]], [/^-?mt-/, ["mt"]], [/^-?mr-/, ["mr"]], [/^-?mb-/, ["mb"]], [/^-?ml-/, ["ml"]],
  [/^p-/, ["pt", "pr", "pb", "pl"]], [/^px-/, ["pr", "pl"]], [/^py-/, ["pt", "pb"]], [/^pt-/, ["pt"]], [/^pr-/, ["pr"]], [/^pb-/, ["pb"]], [/^pl-/, ["pl"]],
  [/^gap-x-/, ["gap-x"]], [/^gap-y-/, ["gap-y"]], [/^gap-/, ["gap-x", "gap-y"]], [/^rounded(?:-(?:none|sm|md|lg|xl|2xl|full|\[.*\]))?$/, ["rounded"]],
  [/^border(?:-[0248])?$/, ["border-width"]], [/^border-(?:dashed|solid|none)$/, ["border-style"]], [/^border-[btlrxy](?:-\d)?$/, ["border-side"]], [/^border-/, ["border-color"]],
  [/^text-(?:xs|sm|base|lg|xl|2xl|3xl|4xl|\[\d.*\])$/, ["font-size"]], [/^text-(?:left|center|right|start|end)$/, ["text-align"]], [/^text-/, ["color"]], [/^bg-gradient/, ["bg-image"]], [/^bg-/, ["background"]],
  [/^font-(?:sans|mono|serif)$/, ["font-family"]], [/^font-/, ["font-weight"]], [/^leading-/, ["line-height"]], [/^justify-/, ["justify"]], [/^items-/, ["items"]], [/^opacity-/, ["opacity"]], [/^shrink/, ["shrink"]], [/^line-clamp-/, ["line-clamp"]], [/^shadow/, ["shadow"]], [/^max-w-/, ["max-width"]], [/^space-y-/, ["space-y"]], [/^ring-offset-\d/, ["ring-offset"]], [/^transition/, ["transition"]], [/^duration-/, ["duration"]], [/^tracking-/, ["tracking"]], [/^overflow-/, ["overflow"]],
];
export function twMerge(names: string): string {
  const taken = new Set<string>(); const out: string[] = [];
  for (const name of names.split(/\s+/).filter(Boolean).reverse()) {
    const cut = name.replace(/\[[^\]]*\]/g, (part) => "x".repeat(part.length)).lastIndexOf(":") + 1; const when = name.slice(0, cut);
    const group = GROUPS.find(([shape]) => shape.test(name.slice(cut)))?.[1];
    if (group?.every((one) => taken.has(when + one))) continue;
    group?.forEach((one) => taken.add(when + one)); out.push(name);
  }
  return out.reverse().join(" ");
}
type Variants = Record<string, Record<string, string>>;
export const cva = (base: string, { variants, defaultVariants }: { variants: Variants; defaultVariants: Record<string, string> } = { variants: {}, defaultVariants: {} }) => (chosen: Record<string, string | null | undefined> = {}) => clsx(base, ...Object.keys(variants).map((key) => variants[key]![chosen[key] ?? defaultVariants[key]!]), chosen.className);
