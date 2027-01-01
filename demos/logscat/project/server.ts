import { setInterval, setTimeout } from "../clock"; // demo: the clock stops when nobody is looking
import http from "http";
import { createReadStream, existsSync } from "fs";
import { join, normalize, dirname } from "path";
import { spawn } from "child_process";
import { createInterface } from "readline";
import { fileURLToPath } from "url";
import WebSocket, { WebSocketServer } from "ws";
import type Stream from "stream";

type Entry = {
	raw: any;
	ts: string;
	pid: any;
	tid: any;
	level: any;
	tag: any;
	msg: any;
	proc: any;
};

const publicDir = join(dirname(fileURLToPath("/logscat/server.js" /* demo: was import.meta.url */)), "public");
const clients = new Set<WebSocket>();

const logBuffer: Entry[] = [];
let maxBuffered = 5000;

let procMap = new Map();
let logcatProc: ReturnType<typeof spawn> | null = null;
let isStopping = false;

function broadcast(payload: Object) {
	const message = JSON.stringify(payload);
	for (const ws of clients) {
		if (ws.readyState === WebSocket.OPEN) {
			ws.send(message);
		}
	}
}

function bufferLog(entry: Entry) {
	logBuffer.push(entry);
	if (logBuffer.length > maxBuffered) {
		logBuffer.splice(0, logBuffer.length - maxBuffered);
	}
}

function parseThreadtime(line: string) {
	const re =
		/^(\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2}\.\d+)\s+(\d+)\s+(\d+)\s+([VDIWEF])\s+([^:]+):\s(.*)$/;
	const match = line.match(re);
	if (!match) return null;

	const [, datePart, timePart, pid, tid, level, tag, message] = match;
	if (!datePart || !timePart || !pid || !tid || !level || !tag || !message) {
		return null;
	}
	const now = new Date();
	const year = now.getFullYear();
	const [mm, dd] = datePart.split("-");
	const timestamp = `${year}-${mm}-${dd}T${timePart}`;

	return {
		raw: line,
		ts: timestamp,
		pid,
		tid,
		level,
		tag: tag.trim(),
		msg: message,
		proc: procMap.get(pid) ?? "",
	};
}

function attachStreamLines(
	stream: Stream.Readable,
	onLine: (line: string) => void,
) {
	const rl = createInterface({ input: stream });
	rl.on("line", (line) => {
		if (line.length > 0) onLine(line);
	});
	return rl;
}

async function runCommand(command: string[]): Promise<string> {
	return new Promise((resolve, reject) => {
		const proc = spawn(command[0]!, command.slice(1));
		let output = "";
		proc.stdout.on("data", (chunk) => {
			output += chunk.toString();
		});
		proc.stderr.on("data", (chunk) => {
			output += chunk.toString();
		});
		proc.on("error", reject);
		proc.on("close", () => resolve(output));
	});
}

function parsePsOutput(output: string) {
	const lines = output.split(/\r?\n/).filter((line) => line.trim().length > 0);
	if (lines.length === 0) return new Map();

	const map = new Map();
	for (const line of lines.slice(1)) {
		const parts = line.trim().split(/\s+/);
		const pidIndex = parts.findIndex((part) => /^\d+$/.test(part));
		if (pidIndex === -1) continue;
		const pid = parts[pidIndex];
		const name = parts[parts.length - 1];
		if (pid && name) map.set(pid, name);
	}

	return map;
}

async function refreshProcMap() {
	const commands = [
		["adb", "shell", "ps", "-A", "-o", "PID,NAME"],
		["adb", "shell", "ps", "-A"],
	];

	for (const command of commands) {
		try {
			const output = await runCommand(command);
			if (output.trim().length === 0) continue;
			const newMap = parsePsOutput(output);
			if (newMap.size > 0) {
				procMap = newMap;
				broadcast({ type: "procmap", data: Array.from(procMap.entries()) });
				return;
			}
		} catch {
			// ignore and try fallback
		}
	}
}

function startLogcat() {
	if (logcatProc || isStopping) return;

	logcatProc = spawn("adb", ["logcat", "-v", "threadtime"], {
		stdio: ["ignore", "pipe", "pipe"],
	});

	logcatProc.on("error", (err) => {
		const message = err instanceof Error ? err.message : String(err);
		broadcast({ type: "error", data: `adb logcat failed: ${message}` });
		logcatProc = null;
		broadcast({ type: "status", data: "logcat_stopped" });
	});

	broadcast({ type: "status", data: "logcat_started" });

	if (logcatProc.stdout) {
		attachStreamLines(logcatProc.stdout, (line) => {
			const parsed = parseThreadtime(line);
			const entry = parsed ?? {
				raw: line,
				ts: new Date().toISOString(),
				pid: "",
				tid: "",
				level: "",
				tag: "",
				msg: line,
				proc: "",
			};

			bufferLog(entry);
			broadcast({ type: "log", data: entry });
		});
	}

	if (logcatProc.stderr) {
		attachStreamLines(logcatProc.stderr, (line) => {
			broadcast({ type: "error", data: line });
		});
	}

	logcatProc.on("exit", (code) => {
		broadcast({ type: "status", data: `logcat_exited:${code}` });
		if (code && code !== 0) {
			broadcast({ type: "error", data: `adb logcat exited with code ${code}` });
		}
		logcatProc = null;
		if (isStopping) {
			isStopping = false;
			broadcast({ type: "status", data: "logcat_stopped" });
			return;
		}
		setTimeout(() => startLogcat(), 1500);
	});
}

function stopLogcat() {
	if (!logcatProc) return;
	isStopping = true;
	logcatProc.kill();
}

setInterval(refreshProcMap, 5000);
refreshProcMap();
startLogcat();

const port = Number(process.env.LOGSCAT_PORT ?? 4321);
const hostname = process.env.LOGSCAT_HOST ?? "0.0.0.0";

const server = http.createServer((req, res) => {
	const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
	const { pathname } = url;

	const normalized = pathname === "/" ? "/index.html" : pathname;
	const safePath = normalize(normalized).replace(/^([.]{2}(\/|\\|$))+/, "");
	const cleanPath = safePath.replace(/^[/\\]+/, "");
	const absolutePath = join(publicDir, cleanPath);
	const parentPath = join(publicDir, "..", cleanPath);

	if (!absolutePath.startsWith(publicDir)) {
		res.writeHead(403);
		res.end("Forbidden");
		return;
	}

	const absoluteExists = existsSync(absolutePath);

	if (!absoluteExists && !existsSync(parentPath)) {
		res.writeHead(404);
		res.end("Not found");
		return;
	}

	if (cleanPath.endsWith(".js")) {
		res.writeHead(200, { "Content-Type": "text/javascript" });
	}

	createReadStream(absoluteExists ? absolutePath : parentPath).pipe(res);
});

const wss = new WebSocketServer({ noServer: true });

server.on("upgrade", (req, socket, head) => {
	const url = new URL(req.url ?? "/", `http://${req.headers.host}`);
	if (url.pathname !== "/ws") {
		socket.destroy();
		return;
	}
	wss.handleUpgrade(req, socket, head, (ws) => {
		wss.emit("connection", ws, req);
	});
});

wss.on("connection", (ws) => {
	clients.add(ws);
	ws.send(JSON.stringify({ type: "status", data: "connected" }));
	ws.send(
		JSON.stringify({
			type: "init",
			data: {
				buffered: logBuffer,
				procmap: Array.from(procMap.entries()),
			},
		}),
	);
	ws.send(
		JSON.stringify({
			type: "status",
			data: logcatProc ? "logcat_started" : "logcat_stopped",
		}),
	);

	ws.on("message", (message) => {
		const text = typeof message === "string" ? message : message.toString();
		if (text === "stop") stopLogcat();
		if (text === "start") startLogcat();
		if (text.startsWith("{")) {
			try {
				const payload = JSON.parse(text);
				if (payload?.type === "setBuffer") {
					const next = Number(payload.value);
					if (Number.isFinite(next) && next > 100 && next <= 50000) {
						maxBuffered = Math.floor(next);
						ws.send(
							JSON.stringify({ type: "status", data: `buffer:${maxBuffered}` }),
						);
					}
				}
			} catch {
				// ignore
			}
		}
	});

	ws.on("close", () => {
		clients.delete(ws);
	});
});

server.listen(port, hostname, () => {
	console.log(`logscat listening on http://${hostname}:${port}`);
});
