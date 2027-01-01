/** Packages and servers that aren't here, and what answers for them. Everything else the demo runs is the project's own, in ./project. */
import { readdirSync } from "node:fs";
const own = (folder = ""): string[] => readdirSync(`${import.meta.dir}/project/${folder}`, { withFileTypes: true }).flatMap((one) => (one.isDirectory() ? own(`${folder}${one.name}/`) : [`${folder}${one.name}`]));
const project = Object.fromEntries(own().filter((file) => /\.tsx?$/.test(file)).map((file) => [`@/${file.replace(/\.tsx?$/, "")}`, `project/${file}`]));
const from = (name: string) => `packages/${name}`;
export default {
  ...project, "@/lib/appwrite": from("appwrite.ts"), appwrite: from("appwrite.ts"),
  "@radix-ui/react-select": from("select.tsx"), "@radix-ui/react-tabs": from("tabs.tsx"), "@radix-ui/react-dialog": from("dialog.tsx"), "@radix-ui/react-popover": from("popover.tsx"), "@radix-ui/react-toast": from("toast.tsx"), "@radix-ui/react-label": from("label.ts"), "@radix-ui/react-separator": from("separator.ts"), "@radix-ui/react-slot": from("slot.tsx"),
  clsx: from("classes.ts"), "tailwind-merge": from("classes.ts"), "class-variance-authority": from("classes.ts"), "lucide-react": from("lucide.tsx"), recharts: from("recharts.tsx"), papaparse: from("papaparse.ts"), "date-fns": from("date-fns.ts"), "react-day-picker": from("day-picker.tsx"), jspdf: from("jspdf.ts"), "jspdf-autotable": from("jspdf-autotable.ts"),
};
