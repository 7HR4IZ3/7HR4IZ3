import list from "@/content/demos.json";

/**
 * Working demos of the projects. Each is a page of its own in public/demos and
 * runs in a locked frame, so nothing it does can reach this site.
 *
 * code: the project's own code runs. logic: its real rules, inside a new shell.
 * rebuild: made again by hand to look and behave like it.
 */
export type DemoKind = "code" | "logic" | "rebuild";
export type DemoShape = "wide" | "phone";
export const demos = list as Record<string, { kind: DemoKind; shape: DemoShape }>;
export const hasDemo = (slug: string) => Object.hasOwn(demos, slug);
export const demoKind: Record<DemoKind, string> = { code: "Real code", logic: "Real logic", rebuild: "Rebuilt" };
