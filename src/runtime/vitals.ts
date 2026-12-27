/**
 * Black box recorder for crashes we cannot watch happen.
 *
 * iOS Safari kills the whole web process when a tab runs out of memory: no
 * exception, no console, just "A problem repeatedly occurred". The only
 * evidence available is whatever survived in localStorage, so the running
 * session keeps a small snapshot there and the next load reads it back.
 */

import { holdProfiler, profileReport, resetProfile } from "../render/perf-switches";

type Counter = () => number;

type Snapshot = {
  at: number;
  /** Seconds since this session started. */
  uptime: number;
  counts: Record<string, number>;
  events: string[];
  errors: string[];
  /** Set on pagehide: a record without it means the process died. */
  closed?: boolean;
  ua: string;
  viewport: string;
};

const KEY = "uhs.vitals";
const CRASH = "uhs.vitals.crash";
const FLAG = "uhs.vitals.until";
/** Survives the reload after a crash, but a debugging session does not become
 * a permanent fixture of the game. ?vitals=0 clears it at once. */
const STICKS_FOR_MS = 12 * 60 * 60 * 1000;
let enabled = false;

/** Whether the on-screen readout should be shown, decided once at startup. */
export function vitalsEnabled() {
  return enabled;
}

/** The start screen's dev-mode box: the same switch as ?vitals=1. */
export function setVitalsEnabled(on: boolean) {
  enabled = on;
  profileFrames(on);
  try {
    if (on) localStorage.setItem(FLAG, String(Date.now() + STICKS_FOR_MS));
    else localStorage.removeItem(FLAG);
  } catch {
    // The readout still shows for this page load.
  }
  window.dispatchEvent(new Event("uhs-vitals"));
}

function readFlag() {
  const param = new URLSearchParams(window.location.search).get("vitals");
  try {
    if (param === "0") {
      localStorage.removeItem(CRASH);
      localStorage.removeItem(FLAG);
      return false;
    }
    if (param === "1")
      localStorage.setItem(FLAG, String(Date.now() + STICKS_FOR_MS));
    const until = Number(localStorage.getItem(FLAG) ?? 0);
    if (until && Date.now() > until) localStorage.removeItem(FLAG);
    return Date.now() < until;
  } catch {
    return param === "1";
  }
}
const WRITE_MS = 2000;
const EVENT_LIMIT = 40;
const ERROR_LIMIT = 20;

const counters = new Map<string, Counter>();
const events: string[] = [];
const errors: string[] = [];
let started = 0;
let installed = false;
let lastWrite = 0;
let previous: Snapshot | undefined;

/**
 * Expose a number worth watching over time. A count that climbs across
 * repeated open/close cycles and never falls is the leak.
 */
export function watchCount(name: string, read: Counter) {
  counters.set(name, read);
}

function stamp() {
  return ((Date.now() - started) / 1000).toFixed(1);
}

/** Note something the player did, so a crash can be tied to an action. */
export function markEvent(name: string) {
  if (!installed) return;
  events.push(`${stamp()}s ${name}`);
  if (events.length > EVENT_LIMIT) events.shift();
  write(true);
}

function noteError(kind: string, detail: unknown) {
  const text =
    detail instanceof Error
      ? `${detail.name}: ${detail.message}`
      : String(detail);
  errors.push(`${stamp()}s ${kind} ${text.slice(0, 300)}`);
  if (errors.length > ERROR_LIMIT) errors.shift();
  write(true);
}

function snapshot(closed = false): Snapshot {
  const counts: Record<string, number> = {};
  for (const [name, read] of counters) {
    try {
      counts[name] = read();
    } catch {
      counts[name] = -1;
    }
  }
  return {
    at: Date.now(),
    uptime: Number(stamp()),
    counts,
    events: [...events],
    errors: [...errors],
    closed: closed || undefined,
    ua: navigator.userAgent,
    viewport: `${Math.round(window.innerWidth)}x${Math.round(window.innerHeight)}@${window.devicePixelRatio}`,
  };
}

function write(force = false) {
  const now = Date.now();
  if (!force && now - lastWrite < WRITE_MS) return;
  lastWrite = now;
  try {
    localStorage.setItem(KEY, JSON.stringify(snapshot()));
  } catch {
    // A full or disabled store is not worth crashing over.
  }
}

let releaseProfiler: (() => void) | undefined;

/** Frame timing costs a few timer reads a frame, so it runs only while the
 * readout is on or a measuring script asks for it. */
function profileFrames(on: boolean) {
  if (on === !!releaseProfiler) return;
  if (!on) {
    releaseProfiler!();
    releaseProfiler = undefined;
    for (const name of ["fps", "p95ms", "worstMs", "hitches"]) counters.delete(name);
    return;
  }
  releaseProfiler = holdProfiler();
  // One report serves all four counters of a snapshot.
  let report = profileReport(), at = performance.now();
  const frames = () => {
    if (performance.now() - at > 900) (report = profileReport()), (at = performance.now());
    return report;
  };
  watchCount("fps", () => frames().fps);
  watchCount("p95ms", () => frames().p95);
  watchCount("worstMs", () => frames().worst);
  watchCount("hitches", () => frames().hitches);
}

/** Where the frames went: the slowest sections and the last few hitches. */
export function frameReport() {
  if (!releaseProfiler) return "";
  const { sections, log } = profileReport();
  const line = (parts: [string, number][]) => parts.map(([name, ms]) => `${name} ${ms.toFixed(1)}`).join(", ");
  return [
    `ms per frame: ${line(sections.slice(0, 6).map((s) => [s.name, s.mean]))}`,
    ...log.map((hitch) => `${hitch.total.toFixed(0)} ms hitch: ${line(hitch.sections)}`),
  ].join("\n");
}

/** The previous session's last snapshot, read once at install. */
export function lastSession() {
  return previous;
}

export function currentVitals() {
  return snapshot();
}

export function installVitals() {
  if (installed) return;
  installed = true;
  started = Date.now();
  enabled = readFlag();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) previous = JSON.parse(raw) as Snapshot;
    // The next snapshot overwrites KEY within seconds, so a kill is kept apart
    // until a later one replaces it; otherwise a second reload loses it.
    if (previous && !previous.closed) localStorage.setItem(CRASH, raw!);
    else {
      const kept = localStorage.getItem(CRASH);
      if (kept) previous = JSON.parse(kept) as Snapshot;
    }
  } catch {
    previous = undefined;
  }

  // Reachable from a remote Web Inspector on the device itself.
  (window as unknown as Record<string, unknown>).__vitals = {
    now: currentVitals,
    last: lastSession,
    mark: markEvent,
    // For a measuring script or a remote inspector: profile(true), play, frames().
    profile: profileFrames,
    frames: profileReport,
    resetFrames: resetProfile,
  };
  profileFrames(enabled);

  countWorkers();
  watchCount("domCanvas", () => document.getElementsByTagName("canvas").length);
  watchCount("domNodes", () => document.getElementsByTagName("*").length);
  watchCount("heapMB", () =>
    Math.round(
      ((performance as unknown as { memory?: { usedJSHeapSize: number } })
        .memory?.usedJSHeapSize ?? 0) / 1e6,
    ),
  );

  // A resize storm is the other way iOS kills a Phaser tab: the URL bar
  // collapsing reallocates the drawing buffer, and a layout that reacts to the
  // new height can drive it in a loop.
  let resizes = 0;
  window.addEventListener("resize", () => resizes++);
  watchCount("resizes", () => resizes);

  window.addEventListener("error", (e) =>
    noteError("error", e.error ?? e.message),
  );
  window.addEventListener("unhandledrejection", (e) =>
    noteError("rejection", e.reason),
  );
  window.addEventListener("pagehide", () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(snapshot(true)));
    } catch {
      // ignore
    }
  });
  document.addEventListener("visibilitychange", () => {
    markEvent(document.hidden ? "hidden" : "visible");
  });
  setInterval(() => write(), WRITE_MS);

  if (previous && !previous.closed) {
    const age = Math.round((Date.now() - previous.at) / 1000);
    console.warn(
      `[vitals] previous session ended without unload ${age}s ago — likely a process kill.`,
      previous,
    );
  }
}

/**
 * Every worker is a second copy of the module graph it loads, so on a phone
 * the live count matters more than anything on the main thread. Counting them
 * at the constructor catches all five spawn sites at once.
 */
function countWorkers() {
  let live = 0;
  let made = 0;
  const Native = window.Worker;
  class Counted extends Native {
    constructor(url: string | URL, options?: WorkerOptions) {
      super(url, options);
      live++;
      made++;
    }
    terminate() {
      live--;
      super.terminate();
    }
  }
  window.Worker = Counted;
  watchCount("workers", () => live);
  watchCount("workersMade", () => made);
}

/**
 * Hook a Phaser game up: texture and scene counts, plus the context-loss event
 * that a GPU-side kill fires before the tab dies.
 */
export function watchGame(game: Phaser.Game | undefined) {
  if (!game) {
    counters.delete("textures");
    counters.delete("textureMB");
    counters.delete("scenes");
    return;
  }
  watchCount("textures", () => Object.keys(game.textures.list).length);
  // What the sheets actually cost: a decoded texture is width x height x 4
  // bytes whatever the PNG compressed to, and this is the budget that kills
  // the tab.
  watchCount("textureMB", () => {
    let bytes = 0;
    for (const texture of Object.values(
      game.textures.list as Record<string, Phaser.Textures.Texture>,
    ))
      for (const source of texture?.source ?? [])
        bytes += (source.width ?? 0) * (source.height ?? 0) * 4;
    return Math.round(bytes / 1e6);
  });
  watchCount("scenes", () => game.scene.scenes.length);
  const canvas = game.canvas;
  canvas?.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    noteError("webglcontextlost", "gpu context lost");
  });
  canvas?.addEventListener("webglcontextrestored", () =>
    markEvent("webglcontextrestored"),
  );
}
