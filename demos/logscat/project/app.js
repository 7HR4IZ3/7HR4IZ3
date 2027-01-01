const $ = (id) => document.getElementById(id);

const state = {
  ws: null,
  connected: false,
  logcatRunning: false,
  paused: false,
  autoScroll: true,
  compact: false,
  logs: [],
  pending: 0,
  procMap: new Map(),
  filters: {
    app: "",
    tag: "",
    pid: "",
    level: "",
    text: "",
    caseSensitive: false,
    regex: false,
  },
  savedFilters: [],
};

const elements = {
  connectionStatus: $("connectionStatus"),
  logBody: $("logBody"),
  stats: $("stats"),
  pauseBtn: $("pauseBtn"),
  clearBtn: $("clearBtn"),
  startBtn: $("startBtn"),
  stopBtn: $("stopBtn"),
  applyBtn: $("applyBtn"),
  saveFilterBtn: $("saveFilterBtn"),
  savedFilters: $("savedFilters"),
  filterName: $("filterName"),
  exportFiltersBtn: $("exportFiltersBtn"),
  importFiltersInput: $("importFiltersInput"),
  appFilter: $("appFilter"),
  tagFilter: $("tagFilter"),
  pidFilter: $("pidFilter"),
  levelFilter: $("levelFilter"),
  textFilter: $("textFilter"),
  caseSensitive: $("caseSensitive"),
  regexMode: $("regexMode"),
  autoScroll: $("autoScroll"),
  compactMode: $("compactMode"),
  maxLines: $("maxLines"),
  bufferSize: $("bufferSize"),
  bufferApplyBtn: $("bufferApplyBtn"),
  filtersPanel: $("filtersPanel"),
  filtersBody: $("filtersBody"),
  toggleFiltersBtn: $("toggleFiltersBtn"),
  warningOverlay: $("warningOverlay"),
  warningMessage: $("warningMessage"),
  warningRetryBtn: $("warningRetryBtn"),
};

function saveCurrentFilters() {
  localStorage.setItem(
    "logscat.currentFilters",
    JSON.stringify({
      filters: state.filters,
      maxLines: state.maxLines,
    })
  );
}

function loadCurrentFilters() {
  const raw = localStorage.getItem("logscat.currentFilters");
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw);
    if (parsed.filters) {
      state.filters = { ...state.filters, ...parsed.filters };
    } else {
      state.filters = { ...state.filters, ...parsed };
    }
    if (parsed.maxLines) {
      state.maxLines = parsed.maxLines;
    }
  } catch {
    // ignore
  }
}

function saveSavedFilters() {
  localStorage.setItem("logscat.savedFilters", JSON.stringify(state.savedFilters));
}

function loadSavedFilters() {
  const raw = localStorage.getItem("logscat.savedFilters");
  if (!raw) return;
  try {
    state.savedFilters = JSON.parse(raw);
  } catch {
    state.savedFilters = [];
  }
}

function syncFilterInputs() {
  elements.appFilter.value = state.filters.app;
  elements.tagFilter.value = state.filters.tag;
  elements.pidFilter.value = state.filters.pid;
  elements.levelFilter.value = state.filters.level;
  elements.textFilter.value = state.filters.text;
  elements.caseSensitive.checked = state.filters.caseSensitive;
  elements.regexMode.checked = state.filters.regex;
  elements.maxLines.value = state.maxLines;
  if (!elements.bufferSize.value) {
    elements.bufferSize.value = 5000;
  }
}

function readFilterInputs() {
  state.filters = {
    app: elements.appFilter.value.trim(),
    tag: elements.tagFilter.value.trim(),
    pid: elements.pidFilter.value.trim(),
    level: elements.levelFilter.value,
    text: elements.textFilter.value.trim(),
    caseSensitive: elements.caseSensitive.checked,
    regex: elements.regexMode.checked,
  };
  const nextMax = Number(elements.maxLines.value);
  if (Number.isFinite(nextMax) && nextMax >= 200 && nextMax <= 20000) {
    state.maxLines = Math.floor(nextMax);
  }
  saveCurrentFilters();
}

function formatTime(ts) {
  if (!ts) return "";
  return ts.replace("T", " ").split(".")[0];
}

function getTextMatcher() {
  if (!state.filters.text) return null;
  if (state.filters.regex) {
    try {
      return new RegExp(state.filters.text, state.filters.caseSensitive ? "" : "i");
    } catch {
      return null;
    }
  }
  const needle = state.filters.caseSensitive
    ? state.filters.text
    : state.filters.text.toLowerCase();
  return needle;
}

function matchesFilter(entry) {
  const { app, tag, pid, level, text, caseSensitive, regex } = state.filters;
  const procName = entry.proc || state.procMap.get(entry.pid) || "";

  if (app) {
    const hay = caseSensitive ? procName : procName.toLowerCase();
    const needle = caseSensitive ? app : app.toLowerCase();
    if (!hay.includes(needle)) return false;
  }

  if (tag) {
    const hay = caseSensitive ? entry.tag : (entry.tag || "").toLowerCase();
    const needle = caseSensitive ? tag : tag.toLowerCase();
    if (!hay.includes(needle)) return false;
  }

  if (pid && entry.pid !== pid) return false;
  if (level && entry.level !== level) return false;

  if (text) {
    const matcher = getTextMatcher();
    const hay = entry.msg || entry.raw || "";
    if (!matcher) return false;
    if (matcher instanceof RegExp) {
      if (!matcher.test(hay)) return false;
    } else {
      const target = caseSensitive ? hay : hay.toLowerCase();
      if (!target.includes(matcher)) return false;
    }
  }

  return true;
}

function renderLogs() {
  elements.logBody.innerHTML = "";
  const fragment = document.createDocumentFragment();

  const compact = state.compact;
  const filtered = state.logs.filter(matchesFilter);
  for (const entry of filtered) {
    const procName = entry.proc || state.procMap.get(entry.pid) || "";
    const row = document.createElement("div");
    row.className = `log-row level-${entry.level || ""}`;
    if (compact) row.classList.add("compact");

    row.innerHTML = `
      <span>${formatTime(entry.ts)}</span>
      <span>${entry.pid || ""}</span>
      <span>${entry.level || ""}</span>
      <span>${entry.tag || procName}</span>
      <span>${entry.msg || entry.raw || ""}</span>
    `;
    fragment.appendChild(row);
  }

  elements.logBody.appendChild(fragment);
  updateStats();

  if (state.autoScroll && !state.paused) {
    elements.logBody.scrollTop = elements.logBody.scrollHeight;
  }
}

function updateStats() {
  const total = state.logs.length;
  const showing = state.logs.filter(matchesFilter).length;
  const pending = state.pending;
  const status = state.connected ? "Live" : "Offline";
  elements.stats.textContent = `${status} · ${showing}/${total} lines${pending ? ` · ${pending} pending` : ""}`;
}

function updateActionButtons() {
  const canControl = state.connected;
  const running = state.logcatRunning;
  elements.startBtn.disabled = !canControl || running;
  elements.stopBtn.disabled = !canControl || !running;
  elements.pauseBtn.disabled = !canControl || !running;
  elements.pauseBtn.textContent = state.paused ? "Resume" : "Pause";
}

function setLogcatRunning(running) {
  state.logcatRunning = running;
  if (!running && state.paused) {
    state.paused = false;
    state.pending = 0;
    renderLogs();
  }
  updateActionButtons();
}

function appendLog(entry) {
  state.logs.push(entry);
  if (state.logs.length > state.maxLines) {
    state.logs.splice(0, state.logs.length - state.maxLines);
  }

  if (state.paused) {
    state.pending += 1;
    updateStats();
    return;
  }

  if (matchesFilter(entry)) {
    const procName = entry.proc || state.procMap.get(entry.pid) || "";
    const row = document.createElement("div");
    row.className = `log-row level-${entry.level || ""}`;
    if (state.compact) row.classList.add("compact");

    row.innerHTML = `
      <span>${formatTime(entry.ts)}</span>
      <span>${entry.pid || ""}</span>
      <span>${entry.level || ""}</span>
      <span>${entry.tag || procName}</span>
      <span>${entry.msg || entry.raw || ""}</span>
    `;
    elements.logBody.appendChild(row);

    if (elements.logBody.children.length > state.maxLines) {
      elements.logBody.removeChild(elements.logBody.firstChild);
    }
  }

  updateStats();
  if (state.autoScroll) {
    elements.logBody.scrollTop = elements.logBody.scrollHeight;
  }
}

function setConnectionStatus(text, color) {
  elements.connectionStatus.textContent = text;
  elements.connectionStatus.style.background = color;
}

function showWarning(message) {
  elements.warningMessage.textContent = message;
  elements.warningOverlay.classList.remove("hidden");
}

function hideWarning() {
  elements.warningOverlay.classList.add("hidden");
}

function connect() {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${proto}://${location.host}/ws`);
  state.ws = ws;

  ws.addEventListener("open", () => {
    state.connected = true;
    setConnectionStatus("Connected", "#c9fdd7");
    updateStats();
    updateActionButtons();
  });

  ws.addEventListener("close", () => {
    state.connected = false;
    setLogcatRunning(false);
    setConnectionStatus("Disconnected", "#ffeaa0");
    updateStats();
    setTimeout(connect, 1500);
  });

  ws.addEventListener("message", (event) => {
    let payload;
    try {
      payload = JSON.parse(event.data);
    } catch {
      return;
    }

    if (payload.type === "init") {
      state.logs = payload.data.buffered || [];
      state.procMap = new Map(payload.data.procmap || []);
      renderLogs();
      return;
    }

    if (payload.type === "procmap") {
      state.procMap = new Map(payload.data || []);
      return;
    }

    if (payload.type === "log") {
      appendLog(payload.data);
      return;
    }

    if (payload.type === "error") {
      showWarning(payload.data || "adb logcat error");
      return;
    }

    if (payload.type === "status" && typeof payload.data === "string") {
      if (payload.data.startsWith("buffer:")) {
        const next = Number(payload.data.split(":")[1]);
        if (Number.isFinite(next)) elements.bufferSize.value = next;
      }
      if (payload.data === "logcat_started") {
        hideWarning();
        setLogcatRunning(true);
      }
      if (payload.data === "logcat_stopped") {
        setLogcatRunning(false);
      }
      if (payload.data.startsWith("logcat_exited")) {
        setLogcatRunning(false);
      }
      if (payload.data === "connected") {
        updateActionButtons();
      }
    }
  });
}

function renderSavedFilters() {
  elements.savedFilters.innerHTML = "";
  for (const item of state.savedFilters) {
    const row = document.createElement("div");
    row.className = "saved-item";

    const label = document.createElement("span");
    label.textContent = item.name;

    const applyBtn = document.createElement("button");
    applyBtn.className = "btn";
    applyBtn.textContent = "Apply";
    applyBtn.addEventListener("click", () => {
      state.filters = { ...state.filters, ...item.filters };
      syncFilterInputs();
      saveCurrentFilters();
      renderLogs();
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "btn";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => {
      state.savedFilters = state.savedFilters.filter((f) => f !== item);
      saveSavedFilters();
      renderSavedFilters();
    });

    row.append(label, applyBtn, deleteBtn);
    elements.savedFilters.appendChild(row);
  }
}

function initControls() {
  elements.applyBtn.addEventListener("click", () => {
    readFilterInputs();
    renderLogs();
  });

  elements.saveFilterBtn.addEventListener("click", () => {
    readFilterInputs();
    const name = elements.filterName.value.trim();
    if (!name) return;
    state.savedFilters.push({ name, filters: { ...state.filters } });
    elements.filterName.value = "";
    saveSavedFilters();
    renderSavedFilters();
  });

  elements.exportFiltersBtn.addEventListener("click", () => {
    const payload = {
      savedFilters: state.savedFilters,
      currentFilters: state.filters,
      maxLines: state.maxLines,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "logscat-filters.json";
    a.click();
    URL.revokeObjectURL(url);
  });

  elements.importFiltersInput.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const payload = JSON.parse(text);
      if (Array.isArray(payload.savedFilters)) {
        state.savedFilters = payload.savedFilters;
        saveSavedFilters();
        renderSavedFilters();
      }
      if (payload.currentFilters) {
        state.filters = { ...state.filters, ...payload.currentFilters };
        if (payload.maxLines) {
          state.maxLines = payload.maxLines;
        }
        syncFilterInputs();
        saveCurrentFilters();
        renderLogs();
      }
    } catch {
      // ignore invalid import
    } finally {
      elements.importFiltersInput.value = "";
    }
  });

  elements.pauseBtn.addEventListener("click", () => {
    if (!state.logcatRunning) return;
    state.paused = !state.paused;
    if (!state.paused) {
      state.pending = 0;
      renderLogs();
    }
    updateActionButtons();
  });

  elements.clearBtn.addEventListener("click", () => {
    state.logs = [];
    state.pending = 0;
    renderLogs();
  });

  elements.startBtn.addEventListener("click", () => {
    if (!state.connected) return;
    state.ws?.send("start");
  });

  elements.stopBtn.addEventListener("click", () => {
    if (!state.connected) return;
    state.ws?.send("stop");
  });

  elements.autoScroll.addEventListener("change", () => {
    state.autoScroll = elements.autoScroll.checked;
  });

  elements.compactMode.addEventListener("change", () => {
    state.compact = elements.compactMode.checked;
    renderLogs();
  });

  elements.toggleFiltersBtn.addEventListener("click", () => {
    elements.filtersPanel.classList.toggle("collapsed");
    elements.toggleFiltersBtn.textContent = elements.filtersPanel.classList.contains(
      "collapsed"
    )
      ? "Expand"
      : "Collapse";
  });

  elements.maxLines.addEventListener("change", () => {
    readFilterInputs();
    renderLogs();
  });

  elements.bufferApplyBtn.addEventListener("click", () => {
    const next = Number(elements.bufferSize.value);
    if (!Number.isFinite(next)) return;
    state.ws?.send(JSON.stringify({ type: "setBuffer", value: next }));
  });

  elements.warningRetryBtn.addEventListener("click", () => {
    hideWarning();
    state.ws?.send("start");
  });
}

loadCurrentFilters();
loadSavedFilters();
syncFilterInputs();
renderSavedFilters();
initControls();
updateActionButtons();
connect();
