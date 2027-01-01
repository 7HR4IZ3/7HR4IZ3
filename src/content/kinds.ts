/**
 * What each project is at heart. The crew goes by this: each of them keeps to
 * their own kind. Every project has one, and a test says so.
 */
export type Kind = "agents" | "bridges" | "spaces" | "people" | "tools";

const slugs: Record<Kind, string[]> = {
  /** Software that does a piece of work for someone and reports back. */
  agents: ["kaizen-code", "snapshot", "opencode-annotate", "antichess", "video-creator", "thraize-bot"],
  /** Two things that couldn't talk, and now can: devices, languages, services. */
  bridges: ["stackjet", "wsgic-bridgeio", "oauth-helper", "appwrite-project-migrate", "whatsapp", "hoot", "transferly", "phone-unlock", "satchel", "passkey-qr"],
  /** Screens that leave the screen, and movement through the real world. */
  spaces: ["vrmac", "macland", "motion-cues"],
  /** Places where people meet, play or find each other. */
  people: ["checkaroundme", "watchparty", "socially", "oss-hub", "openhub", "whot-arena"],
  /** Editors, developer tools and everyday utilities. */
  tools: ["acode-beyond-android", "time-tracker", "vvveb-modernization", "dlm", "logscat", "sqlite-orm", "acode-plugins", "acode-ionic", "mond", "vvvebjs-plus", "spck-editor", "comic-downloader", "vsmobile", "cultbeauty-scraper", "portfolio", "edgepad", "cashflow"],
};
export const kinds = Object.fromEntries((Object.entries(slugs) as [Kind, string[]][]).flatMap(([kind, list]) => list.map((slug) => [slug, kind]))) as Record<string, Kind>;
export const ofKind = (kind: Kind) => slugs[kind];
