import "./styles.css";
import { createMatrix } from "./matrix.js";
import { formatClock, formatCountdown, formatStopwatch, speak } from "./time.js";

const STORE_KEY = "phosphor:v1";
const MODES = ["clock", "timer", "stopwatch"];

const els = {
  canvas: document.getElementById("matrix"),
  readout: document.getElementById("readout"),
  announcer: document.getElementById("announcer"),
  tabs: [...document.querySelectorAll(".tab")],
  start: document.getElementById("start"),
  startLabel: document.getElementById("start-label"),
  reset: document.getElementById("reset"),
  lap: document.getElementById("lap"),
  timerSetup: document.getElementById("timer-setup"),
  chips: [...document.querySelectorAll(".chip")],
  customMinutes: document.getElementById("custom-minutes"),
  lapsPanel: document.getElementById("laps-panel"),
  laps: document.getElementById("laps"),
  lapsEmpty: document.getElementById("laps-empty"),
};

const matrix = createMatrix(els.canvas);

function clampMinutes(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 10;
  return Math.min(180, Math.max(1, Math.round(n)));
}

function readStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

const stored = readStore();

const state = {
  mode: MODES.includes(stored.mode) ? stored.mode : "clock",
  timerMinutes: clampMinutes(stored.timerMinutes ?? 10),
  running: false,
  // Timer: the wall-clock instant it reaches zero, so pausing and a sleeping
  // tab both stay honest.
  deadline: 0,
  remaining: 0,
  // Stopwatch: when the current run started, plus time banked before it.
  startedAt: 0,
  banked: 0,
  laps: [],
  raf: 0,
};

function writeStore() {
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({ mode: state.mode, timerMinutes: state.timerMinutes }),
    );
  } catch {
    // Storage can be full or blocked. The clock still works without it.
  }
}

/* Time ------------------------------------------------------------------- */

function timerRemaining() {
  if (!state.running) return state.remaining;
  return Math.max(0, (state.deadline - performance.now()) / 1000);
}

function stopwatchElapsed() {
  if (!state.running) return state.banked;
  return state.banked + (performance.now() - state.startedAt) / 1000;
}

function currentText() {
  if (state.mode === "clock") return formatClock(new Date());
  if (state.mode === "timer") return formatCountdown(timerRemaining());
  return formatStopwatch(stopwatchElapsed());
}

/* Rendering -------------------------------------------------------------- */

function render() {
  const text = currentText();
  if (els.readout.textContent !== text) {
    els.readout.textContent = text;
    matrix.draw(text);
    document.title =
      state.mode === "clock" ? "Phosphor" : `${text} — Phosphor`;
  }
}

function announce(message) {
  // Clear first so a repeated message is read again.
  els.announcer.textContent = "";
  window.setTimeout(() => {
    els.announcer.textContent = message;
  }, 60);
}

function renderLaps() {
  els.laps.replaceChildren(
    ...state.laps.map((lap, i) => {
      const li = document.createElement("li");
      const index = document.createElement("span");
      index.className = "lap-index";
      index.textContent = `#${state.laps.length - i}`;
      const total = document.createElement("span");
      total.textContent = formatStopwatch(lap.total);
      const split = document.createElement("span");
      split.className = "lap-split";
      split.textContent = `+${formatStopwatch(lap.split)}`;
      li.append(index, total, split);
      return li;
    }),
  );
  els.lapsEmpty.hidden = state.laps.length > 0;
}

function syncControls() {
  const isTimer = state.mode === "timer";
  const isStopwatch = state.mode === "stopwatch";

  els.timerSetup.hidden = !isTimer;
  els.lapsPanel.hidden = !isStopwatch;
  els.lap.hidden = !isStopwatch;
  els.reset.hidden = state.mode === "clock";
  // A wall clock has nothing to start, so the whole control row goes away
  // rather than leaving a button that does nothing when pressed.
  document.getElementById("controls").hidden = state.mode === "clock";

  // A timer that has run out has nothing left to start.
  const spent = isTimer && !state.running && state.remaining === 0;
  els.start.disabled = spent;
  els.startLabel.textContent = spent
    ? "Finished"
    : state.running
      ? "Pause"
      : "Start";

  for (const tab of els.tabs) {
    tab.setAttribute("aria-pressed", String(tab.dataset.mode === state.mode));
  }
  for (const chip of els.chips) {
    chip.setAttribute(
      "aria-pressed",
      String(Number(chip.dataset.minutes) === state.timerMinutes),
    );
  }

  els.customMinutes.value = String(state.timerMinutes);
  renderLaps();
}

/* The animation loop ----------------------------------------------------- */

let lastThirty = false;

function tick() {
  if (state.mode === "timer" && state.running) {
    const left = timerRemaining();
    if (left <= 0) {
      state.running = false;
      state.remaining = 0;
      releaseWakeLock();
      syncControls();
      announce("Timer finished");
      finishedFeedback();
      return;
    }
    // One nudge at the thirty-second mark, not a countdown by voice.
    if (!lastThirty && left <= 30) {
      lastThirty = true;
      announce("Thirty seconds left");
    }
  }
}

function loop() {
  render();
  tick();
  if (state.running || state.mode === "clock") {
    state.raf = requestAnimationFrame(loop);
  }
}

function startLoop() {
  cancelAnimationFrame(state.raf);
  state.raf = requestAnimationFrame(loop);
}

/* Wake lock: a timer you cannot see is a timer you miss. ------------------ */

let wakeLock = null;

async function acquireWakeLock() {
  if (!("wakeLock" in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request("screen");
    wakeLock.addEventListener("release", () => {
      wakeLock = null;
    });
  } catch {
    wakeLock = null;
  }
}

function releaseWakeLock() {
  wakeLock?.release?.().catch(() => {});
  wakeLock = null;
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && state.running) acquireWakeLock();
});

/* Actions ---------------------------------------------------------------- */

function setMode(mode) {
  if (mode === state.mode) return;
  // Leaving a running timer or stopwatch resets it rather than leaving a
  // background count nobody can see.
  if (state.running) pause({ quiet: true });

  state.mode = mode;
  state.laps = [];
  state.banked = 0;
  state.remaining = state.timerMinutes * 60;
  lastThirty = false;

  writeStore();
  syncControls();
  startLoop();
}

function play() {
  if (state.mode === "timer") {
    if (state.remaining <= 0) state.remaining = state.timerMinutes * 60;
    state.deadline = performance.now() + state.remaining * 1000;
    state.running = true;
    lastThirty = state.remaining <= 30;
    acquireWakeLock();
    announce(`Timer started for ${speak(state.remaining)}`);
  } else if (state.mode === "stopwatch") {
    state.startedAt = performance.now();
    state.running = true;
    announce("Stopwatch started");
  } else {
    return;
  }
  syncControls();
  startLoop();
}

function pause({ quiet = false } = {}) {
  if (!state.running) return;
  if (state.mode === "timer") {
    state.remaining = timerRemaining();
    if (!quiet) announce(`Timer paused with ${speak(state.remaining)} left`);
  } else {
    state.banked = stopwatchElapsed();
    if (!quiet) announce(`Stopwatch paused at ${speak(state.banked)}`);
  }
  state.running = false;
  releaseWakeLock();
  syncControls();
  startLoop();
}

function reset() {
  state.running = false;
  releaseWakeLock();
  lastThirty = false;

  if (state.mode === "timer") {
    state.remaining = state.timerMinutes * 60;
    announce(`Timer reset to ${speak(state.remaining)}`);
  } else if (state.mode === "stopwatch") {
    state.banked = 0;
    state.laps = [];
    announce("Stopwatch cleared");
  }
  syncControls();
  startLoop();
}

function addLap() {
  if (state.mode !== "stopwatch") return;
  const total = stopwatchElapsed();
  const previous = state.laps.reduce((sum, lap) => sum + lap.split, 0);
  state.laps.unshift({ total, split: Math.max(0, total - previous) });
  announce(`Lap ${state.laps.length}`);
  renderLaps();
}

function toggleStart() {
  if (state.mode === "clock") return;
  if (state.running) pause();
  else play();
}

function setTimerMinutes(minutes) {
  state.timerMinutes = clampMinutes(minutes);
  state.running = false;
  state.remaining = state.timerMinutes * 60;
  lastThirty = false;
  releaseWakeLock();
  writeStore();
  syncControls();
  startLoop();
}

function finishedFeedback() {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce) {
    document.body.animate(
      [
        { filter: "brightness(1)" },
        { filter: "brightness(1.6)" },
        { filter: "brightness(1)" },
        { filter: "brightness(1.6)" },
        { filter: "brightness(1)" },
      ],
      { duration: 900, easing: "ease-in-out" },
    );
  }
  // Start is disabled once a timer is spent, and a disabled element cannot
  // hold focus. Reset is the next useful action, so it takes the focus.
  els.reset.focus();
}

/* Wiring ----------------------------------------------------------------- */

for (const tab of els.tabs) {
  tab.addEventListener("click", () => setMode(tab.dataset.mode));
}

els.start.addEventListener("click", toggleStart);
els.reset.addEventListener("click", reset);
els.lap.addEventListener("click", addLap);

for (const chip of els.chips) {
  chip.addEventListener("click", () => setTimerMinutes(chip.dataset.minutes));
}

els.customMinutes.addEventListener("change", () => {
  setTimerMinutes(els.customMinutes.value);
});

document.addEventListener("keydown", (event) => {
  // Never steal keys from a field the user is typing in.
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
  ) {
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  switch (event.key) {
    case " ":
      event.preventDefault();
      toggleStart();
      break;
    case "r":
    case "R":
      if (state.mode !== "clock") reset();
      break;
    case "l":
    case "L":
      addLap();
      break;
    case "1":
      setMode("clock");
      break;
    case "2":
      setMode("timer");
      break;
    case "3":
      setMode("stopwatch");
      break;
  }
});

/* Boot ------------------------------------------------------------------- */

state.remaining = state.timerMinutes * 60;
syncControls();
startLoop();
