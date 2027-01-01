import "./world";
import { Demo } from "./demo";
import "./project/server";
import { phone } from "./adb";
// @ts-expect-error the project's page script, as it is
import "./project/app.js";

const $ = (id: string) => document.getElementById(id)!;
const cable = $("cable") as HTMLButtonElement;
const device = $("device");
const tap = (id: string, run: () => void, mood: "yes" | "no" | "wow") => $(id).addEventListener("click", () => { run(); device.dataset.app = id; Demo.after(700, () => { if (device.dataset.app === id) delete device.dataset.app; }); Demo.did(mood); });
tap("tapCamera", phone.camera, "yes"); tap("tapMusic", phone.music, "yes"); tap("tapCrash", phone.crash, "no");
cable.addEventListener("click", () => { phone.cable(); device.classList.toggle("out", !phone.plugged); cable.setAttribute("aria-pressed", String(phone.plugged)); });
$("applyBtn").addEventListener("click", () => Demo.did("yes"));
// On a small window the filters start folded, with the page's own button.
if (innerWidth < 720 && Demo.place !== "tv") $("toggleFiltersBtn").click();
if (innerWidth < 1200) $("compactMode").click();
// Enter in a filter does what Apply does.
for (const field of document.querySelectorAll<HTMLInputElement>(".filters input[type=text]:not(#filterName)")) field.addEventListener("keydown", (event) => { if (event.key === "Enter") $("applyBtn").click(); });
Demo.after(350, () => Demo.ready());
