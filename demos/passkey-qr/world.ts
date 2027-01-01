import { Demo } from "./demo";
import type { Pipe } from "./bytes";
/** What lies between the computer and the phone: the air that carries Bluetooth, and the relay the phone's maker runs. */
export const world = { computerBluetooth: true, phoneBluetooth: true, qr: null as null | { size: number; modules: string }, dialog: false, title: "", site: "", headline: "" };
const ears: (() => void)[] = []; let due = false;
export const onChange = (fn: () => void) => ears.push(fn);
export const changed = () => { if (due) return; due = true; queueMicrotask(() => { due = false; ears.forEach((fn) => fn()); }); };
export const wait = (ms: number) => new Promise<void>((done) => Demo.after(ms, done));

const listeners = new Set<(data: Uint8Array) => void>();
export const air = { listen(fn: (data: Uint8Array) => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }, broadcast(data: Uint8Array) { if (world.phoneBluetooth && world.computerBluetooth) for (const fn of [...listeners]) fn(data); } };
const rooms = new Map<string, (pipe: Pipe) => void>();
export const relay = { wait(address: string) { return new Promise<Pipe>((done) => rooms.set(address, done)); }, join(address: string, pipe: Pipe) { const go = rooms.get(address); rooms.delete(address); if (!go) throw new Error("no such tunnel"); go(pipe); } };
