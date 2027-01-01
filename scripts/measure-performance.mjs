import { chromium, devices, webkit } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import { captureView, waitVisualSettle } from "./capture/lib.ts";
const base = process.env.PERF_URL ?? "http://127.0.0.1:4173";
const label = process.argv[2] ?? "current";
const frameCount = Number(process.env.PERF_FRAMES ?? 360);
const mobile = process.env.PERF_MOBILE === "1";
const firstStepOnly = process.env.PERF_FIRST_STEP === "1";
// Playwright's WebKit is the closest desktop stand-in for iOS Safari. It has no
// CDP, so the memory, CPU profile and throttle options are Chrome only.
const safari = process.env.PERF_BROWSER === "webkit";
const cpuRate = Number(process.env.PERF_CPU ?? 1);
const walkSeconds = Number(process.env.PERF_WALK ?? 0);
const visits = Number(process.env.PERF_VISITS ?? 0);
if (safari && (process.env.PERF_MEMORY === "1" || process.env.PERF_PROFILE || cpuRate > 1))
  throw Error("PERF_MEMORY, PERF_PROFILE and PERF_CPU need Chrome; drop PERF_BROWSER=webkit.");

/** Real held keys through the game's own input, so each step pays for its
 * redraw and interface update as it does in play. Turns when the way is blocked. */
async function walkSample(page, seconds) {
  const profiled = async (run) => {
    await page.evaluate(() => { window.__vitals.profile(true); window.__vitals.resetFrames(); });
    await run();
    return page.evaluate(() => window.__vitals.frames());
  };
  const where = () => page.evaluate(() => window.historySim.observe().player.pos);
  const idle = await profiled(() => page.waitForTimeout(4000));
  const start = await where();
  let cells = 0;
  const walk = await profiled(async () => {
    const keys = ["ArrowRight", "ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"];
    const until = Date.now() + seconds * 1000;
    for (let turn = 0, last = start; Date.now() < until; ) {
      await page.keyboard.down(keys[turn % keys.length]);
      for (let held = 0; held < 6 && Date.now() < until; held++) {
        await page.waitForTimeout(1000);
        const now = await where(), moved = Math.abs(now.x - last.x) + Math.abs(now.y - last.y);
        cells += moved;
        last = now;
        if (moved < 2) break;
      }
      await page.keyboard.up(keys[turn++ % keys.length]);
    }
  });
  await page.evaluate(() => window.__vitals.profile(false));
  return { seconds, cells, start, end: await where(), idle, walk };
}

/** Kyoto, seed review. Cross x = -64 in both directions and go home through the same door. */
async function revisit(page, memory, profiler) {
  const start = await page.evaluate(() => {
    const { player, places, clock } = window.historySim.observe();
    const home = places.find(p => p.owner === "player" && p.entrance && p.entrance.x === player.home?.x && p.entrance.y === player.home.y);
    if (player.pos.x !== -66 || player.pos.y !== 55 || player.pos.space !== "outside" || !home)
      throw Error("PERF_VISITS expects the Kyoto dyer, seed review, at (-66, 55) outside the workshop");
    return { ...player.pos, home: home.id, door: home.entrance, clock };
  });
  const run = (commands) => page.evaluate(async (commands) => {
    const sim = window.historySim, steps = [];
    for (const command of commands) {
      const start = performance.now();
      const { revision, player } = sim.observe();
      const observed = performance.now();
      const result = sim.act({ actionId: "visits-" + revision, expectedRevision: revision, command });
      const sent = performance.now();
      if (result.status !== "completed") throw Error(JSON.stringify([command, result.reason]));
      for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
      const settled = performance.now(), at = sim.observe().player.pos;
      steps.push({ observe: observed - start + (performance.now() - settled), act: sent - observed });
      if (command.type === "move" && at.space === player.pos.space &&
          (at.x !== player.pos.x + command.dx || at.y !== player.pos.y + command.dy))
        throw Error("Fixed route obstructed at " + JSON.stringify({ at, clock: sim.observe().clock }));
    }
    return steps;
  }, commands);
  const route = Array.from({ length: 16 }, (_, i) => ({ type: "move", dx: i % 8 < 4 ? 1 : -1, dy: 0 }));
  const samples = [];
  const record = async (phase, space) => {
    await waitVisualSettle(page);
    const sample = await page.evaluate(() => {
      const info = document.querySelector(".diorama-canvas:not([hidden])")?.rendererInfo;
      const rendered = document.querySelector(".diorama-canvas:not([hidden])")?.dataset.space;
      return { pos: window.historySim.observe().player.pos, rendered, gpu: info?.memory, render: info?.render, heap: performance.memory?.usedJSHeapSize };
    });
    if ((sample.rendered && sample.rendered !== space) || sample.pos.space !== space || (space === "outside" && (sample.pos.x !== start.door.x || sample.pos.y !== start.door.y)))
      throw Error("Unexpected position in " + phase + ": " + JSON.stringify(sample.pos));
    samples.push({ phase, ...sample });
  };
  let inside;
  const visit = async (i) => {
    await run([{ type: "interact", target: start.home, action: "enter" }]);
    await record("room-" + i, start.home);
    if (i === 0) inside = await profile("inside", () => page.waitForTimeout(3000));
    await run([{ type: "move", dx: 0, dy: 1 }]);
    await record("street-" + i, "outside");
  };
  memory?.phase("warmup");
  // Let the morning crowd pass before starting either renderer's walk.
  const startAt = 7 * 3600 + 600;
  if (start.clock > startAt) throw Error("PERF_VISITS missed the 07:10 start");
  if (start.clock < startAt) await run([{ type: "wait", seconds: startAt - start.clock }]);
  // The row beside the workshops has stalls and animals. Walk in the street.
  await run([{ type: "move", dx: 0, dy: 1 }, ...route]);
  const profile = async (phase, action) => {
    memory?.phase(phase);
    await page.evaluate(() => { window.__vitals.profile(true); window.__vitals.resetFrames(); });
    const steps = await action();
    return { ...await page.evaluate(() => window.__vitals.frames()), steps };
  };
  await profiler?.send("Profiler.start");
  const walk = await profile("route", () => run([...route, ...route, ...route]));
  if (profiler) {
    const { profile } = await profiler.send("Profiler.stop");
    mkdirSync("artifacts/performance", { recursive: true });
    writeFileSync(`artifacts/performance/${label}-route.cpuprofile`, JSON.stringify(profile));
  }
  await visit(0);
  const rooms = await profile("visits", async () => {
    for (let i = 1; i <= visits; i++) {
      await visit(i);
      if (i % 5) continue;
      await page.locator(".face").click();
      await page.locator(".character").click();
      await page.locator(".modal-character").waitFor();
      await page.keyboard.press("Escape");
      await page.locator(".modal-character").waitFor({ state: "hidden" });
      await page.keyboard.press("Escape");
    }
  });
  await page.evaluate(() => window.__vitals.profile(false));
  return { start, walk, inside, rooms, samples };
}

async function sampleMemory(page) {
  const cdp = await page.context().newCDPSession(page);
  const workers = new Map(), pending = new Map(), samples = [], peaks = new Map();
  const errors = new Set();
  let serial = 0, busy = false, phase = "shell";
  const started = Date.now();
  cdp.on("Target.attachedToTarget", ({ sessionId, targetInfo }) => {
    workers.set(sessionId, targetInfo.url);
  });
  cdp.on("Target.detachedFromTarget", ({ sessionId }) => {
    workers.delete(sessionId);
    for (const [id, request] of pending)
      if (request.sessionId === sessionId) {
        pending.delete(id);
        request.resolve(undefined);
      }
  });
  cdp.on("Target.receivedMessageFromTarget", ({ message }) => {
    const response = JSON.parse(message), request = pending.get(response.id);
    if (!request) return;
    pending.delete(response.id);
    if (response.error) errors.add(response.error.message);
    request.resolve(response.result);
  });
  await cdp.send("Target.setAutoAttach", {
    autoAttach: true, waitForDebuggerOnStart: false, flatten: false,
    filter: [{ type: "worker", exclude: false }, { exclude: true }],
  });
  const readWorker = async (sessionId) => {
    const id = ++serial;
    let resolve;
    const response = new Promise((done) => { resolve = done; });
    pending.set(id, { sessionId, resolve });
    const timeout = setTimeout(() => {
      pending.delete(id);
      if (workers.has(sessionId)) errors.add("Worker heap sample timed out");
      resolve(undefined);
    }, 5000);
    try {
      await cdp.send("Target.sendMessageToTarget", {
        sessionId, message: JSON.stringify({ id, method: "Runtime.getHeapUsage" }),
      });
      return await response;
    } catch (error) {
      if (workers.has(sessionId)) errors.add(error.message);
    } finally {
      clearTimeout(timeout);
      pending.delete(id);
    }
  };
  const sample = async () => {
    if (busy) return;
    busy = true;
    try {
      const sessions = [...workers];
      const [main, ...heaps] = await Promise.all([
        cdp.send("Runtime.getHeapUsage"),
        ...sessions.map(([id]) => readWorker(id)),
      ]);
      const active = sessions.flatMap(([id, url], i) => {
        const heap = heaps[i];
        if (!heap || !workers.has(id)) return [];
        const previous = peaks.get(id);
        peaks.set(id, { url, usedSize: Math.max(previous?.usedSize ?? 0, heap.usedSize) });
        return [{ url, ...heap }];
      });
      samples.push({ ms: Date.now() - started, phase, main, workers: active,
        sampledJSHeap: main.usedSize + active.reduce((n, h) => n + h.usedSize, 0) });
    } catch (error) {
      errors.add(error.message);
    } finally { busy = false; }
  };
  const timer = setInterval(sample, 250);
  page.once("close", () => clearInterval(timer));
  await sample();
  return {
    phase(next) { phase = next; },
    async stop() {
      clearInterval(timer);
      while (busy) await new Promise((resolve) => setTimeout(resolve, 10));
      await sample();
      await cdp.detach();
      return { intervalMs: 250, mainPeak: Math.max(...samples.map((s) => s.main.usedSize)),
        sampledJSHeapPeak: Math.max(...samples.map((s) => s.sampledJSHeap)),
        workerPeaks: [...peaks.values()], errors: [...errors], samples };
    },
  };
}
// Playwright's own disabled features plus MacAppCodeSignClone. Without it, installed
// Chrome leaves a 750 MB copy of itself in the temp folder after every run.
const chromeArgs = ["--disable-features=AvoidUnnecessaryBeforeUnloadCheckSync,DestroyProfileOnBrowserClose,DialMediaRouteProvider,GlobalMediaControls,HttpsUpgrades,LensOverlay,MediaRouter,PaintHolding,ThirdPartyStoragePartitioning,BlockOriginHeaderModificationOnRedirect,Translate,AutoDeElevate,OptimizationHints,MacAppCodeSignClone"];
const browser = await (safari ? webkit.launch() : chromium.launch({ channel: "chrome", args: chromeArgs }));
const reports = [];
try {
  for (const world of process.env.PERF_WORLD ? ["custom"] : ["anatolia", "alexandria"]) {
    const page = await browser.newPage({
      ...(!mobile ? { viewport: { width: 1440, height: 1000 } }
        : safari ? devices["iPhone 14"]
        : { viewport: { width: 375, height: 812 }, screen: { width: 375, height: 812 },
          isMobile: true, hasTouch: true, deviceScaleFactor: 3 }),
    });
    if (cpuRate > 1)
      await (await page.context().newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: cpuRate });
    const memory = process.env.PERF_MEMORY === "1" ? await sampleMemory(page) : undefined;
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      // Keep generated world seeds identical across benchmark runs.
      let serial = 0;
      crypto.randomUUID = () =>
        `00000000-0000-4000-8000-${String(++serial).padStart(12, "0")}`;
      window.longTasks = [];
      if (PerformanceObserver.supportedEntryTypes?.includes("longtask"))
        new PerformanceObserver((list) =>
          window.longTasks.push(
            ...list
              .getEntries()
              .map((e) => ({ start: e.startTime, ms: e.duration })),
          ),
        ).observe({ type: "longtask", buffered: true });
    });
    if (firstStepOnly && !mobile) await page.addInitScript(() => {
      const post = Worker.prototype.postMessage;
      window.edgeCounts = {};
      Worker.prototype.postMessage = function (message, ...args) {
        if (message?.prepare?.setting.playableMap) {
          const { seed, setting } = message.prepare;
          const prepared = ({ data }) => {
            if (!data.prepared) return;
            this.removeEventListener("message", prepared);
            const edges = window.edgeCounts[seed + "/" + setting.playableMap.id] =
              { total: setting.playableMap.exits.length, ready: data.prepared.entrances?.length ?? 0 };
            data.entrancePort?.addEventListener("message", () => {
              if (++edges.ready === edges.total) edges.finishedMs = Math.round(performance.now() - window.beginAt);
            });
          };
          this.addEventListener("message", prepared);
        }
        return post.call(this, message, ...args);
      };
    });
    const start = Date.now();
    await page.route("**/api/world-weaver", (route) => route.fulfill({ json: { enabled: false } }));
    await page.goto(base);
    const prompt = page.getByLabel("Describe a life");
    await prompt.waitFor();
    const shellMs = Date.now() - start;
    await prompt
      .fill(
        process.env.PERF_WORLD ?? (world === "anatolia"
          ? "A hunter in Anatolia, 6500 BCE"
          : "Hellenistic Alexandria"),
      );
    await page.getByRole("button", { name: "Begin", exact: true }).evaluate((button) => button.addEventListener("click", () => {
      window.longTasks = [];
      const start = window.beginAt = performance.now(), stages = {};
      window.startupStages = stages;
      const selectors = {
        portraitMs: ".arrival-details.is-ready, .descent-who p",
        engineMs: ".arrival-enter:not([disabled]), .descent-enter:not([disabled])",
        playableMs: '.game-container canvas[data-ready][data-terrain-playable="true"]',
      };
      const observer = new MutationObserver(() => {
        for (const [stage, selector] of Object.entries(selectors))
          if (stages[stage] === undefined && document.querySelector(selector))
            stages[stage] = Math.round(performance.now() - start);
        if (stages.playableMs !== undefined) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "disabled", "data-terrain-playable"] });
    }, { once: true, capture: true }));
    const selection = Date.now();
    memory?.phase("loading");
    await page.getByRole("button", { name: "Begin", exact: true }).click();
    if (memory) {
      await page.getByRole("button", { name: /Enter life/ }).waitFor({ timeout: 120000 });
      memory.phase("arrival");
      await page.waitForTimeout(Number(process.env.PERF_CARD_MS ?? 5000));
      memory.phase("loading");
    }
    await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
    const canvas = page.locator(
      '.game-container canvas[data-ready="true"][data-terrain-ready="true"]',
    );
    const [readyMs, entryMs] = firstStepOnly ? [] : await Promise.all([
      canvas.waitFor({ timeout: 90000 }).then(() => Date.now() - selection),
      page.waitForFunction(() => !!window.historySim, null, { timeout: 90000 })
        .then(() => Date.now() - selection),
    ]);
    const startupTasks = await page.evaluate(() => window.longTasks);
    const startupStages = await page.evaluate(() => window.startupStages);
    if (firstStepOnly) {
      await page.waitForFunction(() => !!window.historySim, null, { timeout: 90000 });
      const first = await page.evaluate(() => window.historySim.observe().player.pos);
      let step;
      for (const key of ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"]) {
        await page.keyboard.down(key);
        try {
          const moved = await page.waitForFunction((from) => {
            const { player, manifest } = window.historySim.observe();
            const mapId = manifest.setting.playableMap?.id;
            if (player.pos.x !== from.x || player.pos.y !== from.y)
              return { firstMovementMs: Math.round(performance.now() - window.beginAt),
                mapId, exitsAtFirstStep: window.edgeCounts?.[manifest.seed + "/" + mapId]?.ready, to: player.pos, seed: manifest.seed, location: manifest.setting.location, year: manifest.setting.year };
          }, first, { timeout: 1500 });
          step = await moved.jsonValue();
        } catch (e) {
          if (e.name !== "TimeoutError") throw e;
        } finally { await page.keyboard.up(key); }
        if (step) break;
      }
      if (!step) throw Error("No arrow key moved the player.");
      mkdirSync("artifacts/performance", { recursive: true });
      await waitVisualSettle(page);
      await page.screenshot({ path: `artifacts/performance/${label}.png` });
      const edges = !mobile && step.mapId && await (await page.waitForFunction((key) => {
        const counts = window.edgeCounts[key];
        return counts && counts.ready === counts.total && counts;
      }, step.seed + "/" + step.mapId, { timeout: 120000 })).jsonValue();
      reports.push({ world, view: await page.evaluate(captureView), from: first, ...step, edges, startupStages: await page.evaluate(() => window.startupStages), errors, memory: await memory?.stop() });
      if (errors.length) throw Error(errors.join("\n"));
      await page.close();
      continue;
    }
    await waitVisualSettle(page);
    const visibleMs = Date.now() - selection;
    const view = await page.evaluate(captureView);
    if (memory) {
      memory.phase("idle");
      await page.waitForTimeout(Number(process.env.PERF_IDLE_MS ?? 30000));
    }
    const profiler = process.env.PERF_PROFILE
      ? await page.context().newCDPSession(page)
      : undefined;
    await profiler?.send("Profiler.enable");
    const revisitSample = visits ? await revisit(page, memory, profiler) : undefined;
    memory?.phase("movement");
    await profiler?.send("Profiler.start");
    const sample = await page.evaluate(async (frameCount) => {
      const frames = [],
        commands = [],
        statuses = {};
      let last = performance.now(),
        direction = 0;
      const scene = window.uhsGame?.scene.getScene("world");
      const characters = scene?.characters;
      const originalFrame = characters?.frame;
      const characterCalls = [];
      const frameCalls = [];
      let frameWork = 0;
      if (characters) characters.frame = function (...args) {
        const began = performance.now();
        try { return originalFrame.apply(this, args); }
        finally {
          const ms = performance.now() - began;
          characterCalls.push(ms);
          frameWork += ms;
        }
      };
      window.longTasks = [];
      const start = window.historySim.observe().player.pos;
      const dirs = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ];
      for (let i = 0; i < frameCount; i++) {
        await new Promise((resolve) =>
          requestAnimationFrame((now) => {
            frames.push(now - last);
            last = now;
            frameCalls.push(frameWork);
            frameWork = 0;
            resolve();
          }),
        );
        if (i % 9 === 0) {
          const obs = window.historySim.observe(),
            [dx, dy] = dirs[direction],
            t = performance.now();
          const result = window.historySim.act({
            actionId: `perf-${i}`,
            expectedRevision: obs.revision,
            command: { type: "move", dx, dy },
          });
          commands.push(performance.now() - t);
          statuses[result.status] = (statuses[result.status] ?? 0) + 1;
          if (result.status === "rejected" || i % 45 === 0)
            direction = (direction + 1) % 4;
        }
      }
      frames.splice(0, 5);
      if (characters) characters.frame = originalFrame;
      frames.sort((a, b) => a - b);
      commands.sort((a, b) => a - b);
      characterCalls.sort((a, b) => a - b);
      frameCalls.sort((a, b) => a - b);
      return {
        p50: frames[Math.floor(frames.length * 0.5)],
        p95: frames[Math.floor(frames.length * 0.95)],
        max: frames.at(-1),
        hitches: frames.filter((ms) => ms >= 24).length,
        characterCallP95: characterCalls[Math.floor(characterCalls.length * 0.95)],
        characterCallMax: characterCalls.at(-1),
        characterWorkP95: frameCalls[Math.floor(frameCalls.length * 0.95)],
        characterWorkMax: frameCalls.at(-1),
        characterFrames: characters?.cache.size,
        characterPending: characters?.pending?.size,
        characterWorkers: characters?.pool?.length,
        longTasks: window.longTasks,
        commandP95: commands[Math.floor(commands.length * 0.95)],
        commandMax: commands.at(-1),
        statuses,
        start,
        end: window.historySim.observe().player.pos,
        manifest: window.historySim.observe().manifest,
        heap: performance.memory?.usedJSHeapSize,
      };
    }, frameCount);
    const walk = walkSeconds ? await walkSample(page, walkSeconds) : undefined;
    // Not `canvas`: after a walk the terrain is streaming again and no longer "ready".
    const metrics = await page.locator(".game-container canvas[data-ready]").evaluate((c) => ({ ...c.dataset }));
    mkdirSync("artifacts/performance", { recursive: true });
    if (profiler) {
      const { profile } = await profiler.send("Profiler.stop");
      writeFileSync(
        `artifacts/performance/${label}-${world}.cpuprofile`,
        JSON.stringify(profile),
      );
      await profiler.detach();
    }
    const minimaps = await page
      .locator("canvas.minimap, canvas.large-map")
      .evaluateAll((maps) =>
        maps.map((map) => ({
          className: map.className,
          builds: map.dataset.mapBuilds,
        })),
      );
    await page.screenshot({
      path: `artifacts/performance/${label}-${world}.png`,
    });
    reports.push({
      world,
      shellMs,
      readyMs,
      visibleMs,
      view,
      entryMs,
      startupStages,
      startupTasks,
      sample,
      walk,
      revisits: revisitSample,
      vitals: await page.evaluate(() => window.__vitals?.now().counts),
      metrics,
      minimaps,
      errors,
      memory: await memory?.stop(),
    });
    if (errors.length) throw Error(errors.join("\n"));
    await page.close();
  }
  const blank = await browser.newPage();
  const cadence = await blank.evaluate(async () => {
    let f = [],
      last = performance.now();
    for (let i = 0; i < 60; i++)
      await new Promise((r) =>
        requestAnimationFrame((t) => {
          f.push(t - last);
          last = t;
          r();
        }),
      );
    f = f.slice(5).sort((a, b) => a - b);
    return {
      p50: f[Math.floor(f.length * 0.5)],
      p95: f[Math.floor(f.length * 0.95)],
    };
  });
  const result = {
    recordedAt: new Date().toISOString(),
    base,
    browser: safari ? "webkit" : "chrome",
    cpuRate,
    mobile,
    cadence,
    reports,
  };
  writeFileSync(
    `artifacts/performance/${label}.json`,
    JSON.stringify(result, null, 2),
  );
  console.log(JSON.stringify({ ...result, reports: reports.map((r) => ({ ...r,
    memory: r.memory && { ...r.memory, samples: r.memory.samples.length } })) }, null, 2));
} finally {
  await browser.close();
}
