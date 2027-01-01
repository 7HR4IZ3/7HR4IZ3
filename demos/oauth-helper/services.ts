import type { Integration } from "./project/lib/integrations/registry";
/** Six services that don't exist, described the way the app describes real ones. */
const scopes = (label: string, ...list: [string, string, boolean?][]) => ({ type: "multiselect" as const, label, required: true, options: list.map(([id, name, selected = false]) => ({ id, label: name, selected })) });
export const integrations: Integration[] = [
  { id: "quillmoor", name: "Quillmoor", icon: "quill", fields: { scopes: scopes("Scopes", ["notes.read", "Read Notes", true], ["notes.write", "Write Notes"], ["profile", "Profile", true], ["shelves.read", "Read Shelves"]) } },
  { id: "tidebox", name: "Tidebox", icon: "wave", fields: { scopes: scopes("Access Permissions", ["files.read", "Read Files", true], ["files.write", "Write Files"], ["sharing.read", "View Sharing", true], ["account.read", "Account Info"]) } },
  { id: "fernpost", name: "Fernpost", icon: "fern", fields: { scopes: scopes("Permissions", ["letters.read", "Read Letters", true], ["letters.send", "Send Letters"], ["addresses", "Address Book"]) } },
  { id: "kitewire", name: "Kitewire", icon: "kite", fields: { scopes: scopes("Bot Permissions", ["rooms:read", "View Rooms", true], ["chat:write", "Send Messages", true], ["people:read", "View People"]) } },
  { id: "plotwell", name: "Plotwell", icon: "plot", fields: { environment: { type: "select", label: "Environment", required: true, options: [{ id: "sandbox", label: "Sandbox", selected: true }, { id: "production", label: "Production", selected: false }] }, scopes: scopes("Permissions", ["charts.read", "Read Charts", true], ["charts.write", "Edit Charts"]) } },
  { id: "hobnail", name: "Hobnail", icon: "boot", fields: { workspace: { type: "text", label: "Workspace ID", required: false, default: "green-hill" }, scopes: scopes("Permissions", ["walks.read", "Read Walks", true], ["walks.write", "Add Walks"], ["maps", "Maps", true]) } },
];
