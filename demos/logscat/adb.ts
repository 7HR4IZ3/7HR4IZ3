/** A made-up phone on the end of adb. It writes lines just as `adb logcat -v threadtime` does, and answers `adb shell ps`. */
import { Demo } from "./demo";
type Ear = (...all: any[]) => void;
const ears = () => { const all: Record<string, Ear[]> = {}; return { on(what: string, fn: Ear) { (all[what] ??= []).push(fn); }, emit(what: string, ...data: any[]) { for (const fn of all[what] ?? []) fn(...data); } }; };
type Proc = ReturnType<typeof ears> & { stdout: ReturnType<typeof ears>; stderr: ReturnType<typeof ears>; kill: () => void };
type Level = "V" | "D" | "I" | "W" | "E" | "F";

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
const some = (from: number, to: number) => Math.floor(from + Math.random() * (to - from + 1));
const procs = new Map<string, number>([["system_server", 1487], ["com.android.systemui", 2103], ["surfaceflinger", 642], ["com.example.orbit", 8123], ["com.example.lens", 0], ["com.example.tape", 7740], ["android.hardware.wifi", 598], ["com.android.phone", 2291]]);
let top = 8300;
let reader: Proc | null = null;
let plugged = true;
const two = (value: number, wide = 2) => String(value).padStart(wide, "0");
function line(app: string, level: Level, tag: string, text: string, when = new Date()) {
  const pid = procs.get(app) || 1487; const tid = Math.random() < 0.55 ? pid : pid + some(3, 60);
  return `${two(when.getMonth() + 1)}-${two(when.getDate())} ${two(when.getHours())}:${two(when.getMinutes())}:${two(when.getSeconds())}.${two(when.getMilliseconds(), 3)} ${String(pid).padStart(5)} ${String(tid).padStart(5)} ${level} ${tag.padEnd(8)}: ${text}`;
}
const write = (app: string, level: Level, tag: string, text: string) => { if (plugged && reader) reader.stdout.emit("line", line(app, level, tag, text)); };
/** A few lines one after another, with the small gaps a phone leaves. */
const tell = (lines: [string, Level, string, string][], gap = 45) => lines.forEach((one, at) => { Demo.after(at * gap, () => write(...one)); });

let song = 41;
const murmur: (() => [string, Level, string, string])[] = [
  () => ["com.example.orbit", "D", "OrbitSync", `Synced ${some(2, 9)} notes in ${some(40, 380)} ms`],
  () => ["com.example.orbit", "V", "OrbitView", `onDraw frame ${some(1000, 9999)}, ${some(3, 15)} ms`],
  () => ["com.example.orbit", "I", "okhttp.OkHttpClient", `--> GET https://api.example.com/notes?page=${some(1, 6)}`],
  () => ["com.example.orbit", "I", "okhttp.OkHttpClient", `200 https://api.example.com/notes (${some(60, 420)}ms)`],
  () => ["com.example.orbit", "W", "OrbitCache", `Cache is ${some(81, 97)}% full, dropping oldest entries`],
  () => ["com.example.orbit", "I", "Choreographer", `Skipped ${some(31, 74)} frames!  The application may be doing too much work on its main thread.`],
  () => ["com.example.tape", "D", "TapePlayer", `position ${Math.floor(song / 60)}:${two((song += 1) % 60)}, buffer ${some(20, 30)} s`],
  () => ["com.example.tape", "V", "TapePlayer", `decoder drained ${some(8, 48)} KB`],
  () => ["system_server", "D", "BatteryService", `level:${some(61, 64)}, scale:100, status:2, temp:${some(281, 312)}`],
  () => ["system_server", "I", "ActivityTaskManager", `Displayed com.example.orbit/.NotesActivity: +${some(140, 690)}ms`],
  () => ["system_server", "D", "ConnectivityService", "NetworkAgentInfo [WIFI () - 104] validation passed"],
  () => ["system_server", "W", "NotificationService", "Toast already killed. pkg=com.example.orbit"],
  () => ["system_server", "D", "PowerManagerService", `Acquiring wake lock "AudioMix" (uid=1041, pid=${procs.get("com.example.tape")})`],
  () => ["com.android.systemui", "D", "StatusBar", `disable: <e i a s b h r c s > animate=true`.replace(/[<>]/g, "")],
  () => ["com.android.systemui", "I", "chatty", `uid=10152 identical ${some(2, 9)} lines`],
  () => ["surfaceflinger", "W", "SurfaceFlinger", `Dropping HWVSYNC event ${some(900, 9999)}`],
  () => ["android.hardware.wifi", "D", "WifiHAL", `RSSI ${some(-71, -48)} dBm, link ${pick([144, 433, 866])} Mbps`],
  () => ["com.android.phone", "E", "RILJ", "GET_NEIGHBORING_CELL_IDS failed: REQUEST_NOT_SUPPORTED"],
  () => ["com.example.orbit", "E", "OrbitSync", `Upload failed: timeout after 10000 ms, retry ${some(1, 3)} of 3`],
];
const awake = (app: string) => { if (!procs.get(app)) procs.set(app, (top += some(11, 60))); return procs.get(app)!; };
let said = -1;
/** Anything but what it said last. */
const mutter = () => { let at = some(0, murmur.length - 1); if (at === said) at = (at + 1) % murmur.length; said = at; return murmur[at](); };
let crashes = 0;
/** What the phone's own buttons do. */
export const phone = {
  camera() {
    const fresh = !procs.get("com.example.lens"); const pid = awake("com.example.lens"); const size = some(2400, 3900); const shot = some(1200, 9800);
    tell([
      ["system_server", "I", "ActivityTaskManager", "START u0 {act=android.intent.action.MAIN cmp=com.example.lens/.ShutterActivity} from uid 10091"],
      ...(fresh ? [["system_server", "I", "ActivityManager", `Start proc ${pid}:com.example.lens/u0a201 for top-activity`] as [string, Level, string, string]] : []),
      ["com.example.lens", "D", "CameraManager", "Opening camera 0 (back, 4080x3072)"],
      ["com.example.lens", "I", "LensShutter", `Exposure 1/${some(60, 500)}, ISO ${some(50, 800)}, focus locked`],
      ["com.example.lens", "D", "LensSaver", `Writing IMG_${shot}.jpg, ${size} KB`],
      ["com.example.lens", "I", "LensSaver", `Saved /sdcard/DCIM/IMG_${shot}.jpg`],
    ]);
  },
  music() { tell([["com.example.tape", "I", "TapePlayer", "play: Side B, track 3"], ["system_server", "D", "MediaFocusControl", "requestAudioFocus() from uid/pid 10177/7740 AUDIOFOCUS_GAIN"], ["com.example.tape", "D", "AudioTrack", "start(37): 48000 Hz, stereo, 960 frames"], ["com.example.tape", "W", "AudioTrack", "restartIfDisabled(37): device output changed, restarting"]]); song = 0; },
  /** The notes app falls over: in Kotlin first, in native code the next time. Then the phone starts it again. */
  crash() {
    const app = "com.example.orbit"; const pid = awake(app); crashes += 1;
    if (crashes % 2) tell([
      [app, "D", "AndroidRuntime", "Shutting down VM"], [app, "E", "AndroidRuntime", "FATAL EXCEPTION: main"], [app, "E", "AndroidRuntime", `Process: ${app}, PID: ${pid}`],
      [app, "E", "AndroidRuntime", "java.lang.NullPointerException: Attempt to invoke virtual method 'java.lang.String com.example.orbit.Note.getTitle()' on a null object reference"],
      [app, "E", "AndroidRuntime", "\tat com.example.orbit.NotesActivity.openNote(NotesActivity.kt:88)"], [app, "E", "AndroidRuntime", "\tat com.example.orbit.NotesActivity.onTap(NotesActivity.kt:61)"], [app, "E", "AndroidRuntime", "\tat android.view.View.performClick(View.java:7659)"], [app, "E", "AndroidRuntime", "\tat android.os.Looper.loop(Looper.java:294)"],
      ["system_server", "W", "ActivityTaskManager", `  Force finishing activity ${app}/.NotesActivity`], [app, "I", "Process", `Sending signal. PID: ${pid} SIG: 9`],
    ], 30);
    else tell([
      [app, "F", "libc", `Fatal signal 11 (SIGSEGV), code 1 (SEGV_MAPERR), fault addr 0x0 in tid ${pid} (example.orbit), pid ${pid} (example.orbit)`], [app, "F", "DEBUG", "*** *** *** *** *** *** *** *** *** *** *** *** *** *** *** ***"], [app, "F", "DEBUG", `pid: ${pid}, tid: ${pid}, name: example.orbit  >>> ${app} <<<`.replace(/[<>]/g, "")], [app, "F", "DEBUG", "Cause: null pointer dereference"],
      [app, "F", "DEBUG", "      #00 pc 000000000001c2f4  /data/app/com.example.orbit/lib/arm64/libink.so (stroke_join+52)"], [app, "F", "DEBUG", "      #01 pc 000000000001b9a0  /data/app/com.example.orbit/lib/arm64/libink.so (Java_com_example_orbit_Ink_draw+148)"],
    ], 30);
    Demo.after(420, () => { write("system_server", "I", "ActivityManager", `Process ${app} (pid ${pid}) has died: fg  TOP`); procs.set(app, 0); const next = awake(app); Demo.after(500, () => { write("system_server", "I", "ActivityManager", `Start proc ${next}:${app}/u0a188 for top-activity`); write(app, "I", "OrbitSync", "Restored 1 unsaved note"); }); });
  },
  get plugged() { return plugged; },
  /** Pull the cable out, or put it back. */
  cable() { plugged = !plugged; if (plugged) begin(); else if (reader) { const was = reader; reader = null; was.emit("exit", 1); } },
};
function begin() {
  if (!reader) return;
  reader.stdout.emit("line", "--------- beginning of main");
  const now = Date.now(); for (let at = 90; at > 0; at -= 1) { const [app, level, tag, text] = mutter(); reader.stdout.emit("line", line(app, level, tag, text, new Date(now - at * 410 + some(0, 300)))); if (at === 64) reader.stdout.emit("line", "--------- beginning of system"); }
}
let next = 0;
Demo.every(130, () => { if (!plugged || !reader || (next -= 1) > 0) return; next = some(1, 5); write(...mutter()); });

export function spawn(command: string, words: string[], _options?: unknown): Proc {
  const proc: Proc = Object.assign(ears(), { stdout: ears(), stderr: ears(), kill() { if (reader === proc) reader = null; Demo.after(20, () => proc.emit("exit", null)); } });
  if (command !== "adb") { Demo.after(0, () => proc.emit("error", new Error(`spawn ${command} ENOENT`))); return proc; }
  if (words[0] === "shell") Demo.after(30, () => {
    if (!plugged) proc.stderr.emit("data", "adb: no devices/emulators found\n");
    else proc.stdout.emit("data", `  PID NAME\n${[...procs].filter(([, pid]) => pid).map(([name, pid]) => `${String(pid).padStart(5)} ${name}`).join("\n")}\n`);
    proc.emit("close");
  });
  if (words[0] === "logcat") { reader = proc; Demo.after(40, () => { if (reader !== proc) return; if (plugged) begin(); else proc.stderr.emit("line", "- waiting for device -"); }); }
  return proc;
}
