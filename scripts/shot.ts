/** Screenshots and visual playtesting of the running game.
 *
 * One-shot screenshots:
 *   npm run shot -- [out.png] ["a prompt"] [more.png "another prompt" ...]
 *   npm run shot -- artifacts/ostia.png "A Roman baker in Ostia, 100 CE"
 *
 * Visual playtest (the shared Agent commands, and the page as a person uses it):
 *   printf 'look\nshot artifacts/1.png\ngoto b1\nenter b1\nshot artifacts/2.png\n' |
 *     npm run shot -- --play --setting "Weaver in Oaxaca 1650" --seed play1
 *     (verbs beyond the agent's: shot, ui, text, click, dblclick, rightclick, hover, fill, select, type,
 *      key, hold, tap, drag, scroll, pause, zoom, at, js, eval; see docs/AGENTS.md)
 *   npm run shot -- --play --setting "Weaver in Oaxaca 1650" --script steps.txt
 *
 * Starts an offline private Vite server by default (UHS_OFFLINE=1, UHS_STILL=1).
 * Set UHS_URL or PORT to use a running server, or UHS_SHOT_TIMEOUT_MS for the deadline.
 * UHS_GROUND=soft or UHS_GROUND=classic picks the ground look.
 * UHS_VIEWPORT="390x844@3" UHS_BROWSER=webkit plays at phone size in the engine behind iOS Safari.
 */
import { enforceOfflineRoutes, launchBrowser, SAFE_LOCAL_API, startGameServer } from "./capture/lib";
import { expect, type Browser, type Locator, type Page } from "@playwright/test";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline";
import { loadEnv } from "vite";
import { SpendBudget } from "../src/agents/budget";
import { gameServices } from "./agent-environment";

const argv = process.argv.slice(2);
const has = (flag: string) => argv.includes(flag);
const flag = (name: string) => {
  const i = argv.indexOf(name);
  return i < 0 ? undefined : argv[i + 1];
};
const flagAll = (name: string) => {
  const values: string[] = [];
  for (let i = 0; i < argv.length; i++)
    if (argv[i] === name && argv[i + 1] !== undefined) values.push(argv[++i]);
  return values;
};

const playMode = has("--play") || has("--script") || flagAll("--cmd").length > 0;
if (has("--uncapped") || has("--no-budget"))
  throw Error("Uncapped paid capture is refused; use --max-usd <amount>.");
const paid = has("--paid") && !has("--offline");
const budget = paid ? new SpendBudget(has("--max-usd") ? Number(flag("--max-usd")) : undefined) : undefined;
const paidEnv: Record<string, string | undefined> | undefined = paid
  ? { ...loadEnv("development", process.cwd(), ""), ...process.env }
  : undefined;
const shotTimeout = Number(process.env.UHS_SHOT_TIMEOUT_MS ?? 120000);
if (!Number.isSafeInteger(shotTimeout) || shotTimeout <= 0 || shotTimeout > 2 ** 31 - 1)
  throw Error("UHS_SHOT_TIMEOUT_MS must be a positive timeout in milliseconds.");

async function enforceCappedPaidRoutes(
  page: Page,
  origin: string,
  cap: SpendBudget,
  env: Record<string, string | undefined>,
) {
  const serve = gameServices(env, cap);
  await page.route(/\/api\//, async (route) => {
    const req = route.request();
    const reqUrl = new URL(req.url());
    if (reqUrl.origin !== origin || !reqUrl.pathname.startsWith("/api/")) return route.continue();
    if (SAFE_LOCAL_API.test(reqUrl.pathname)) return route.continue();
    if (req.method() === "GET") {
      if (reqUrl.pathname === "/api/world-weaver") return route.fulfill({ json: { enabled: false } });
      if (reqUrl.pathname === "/api/time-arrival" || reqUrl.pathname === "/api/task-lore")
        return route.fulfill({ json: { available: false } });
    }
    const res = await serve(reqUrl.pathname, { method: req.method(), headers: req.headers(), body: req.postData() });
    return route.fulfill({
      status: res.status,
      headers: Object.fromEntries(res.headers),
      body: await res.text(),
    });
  });
}

const log = (msg: string) => (playMode ? console.error(msg) : console.log(msg));

async function waitVisualSettle(page: Page, timeout = shotTimeout) {
  await page.waitForFunction(
    () => {
      const canvas = document.querySelector<HTMLCanvasElement>(".game-container canvas[data-ready]");
      if (!canvas || canvas.dataset.ready !== "true") return false;
      if (canvas.dataset.terrainReady !== "true") return false;
      if (canvas.dataset.terrainPending && canvas.dataset.terrainPending !== "0") return false;
      const scene = (window as any).uhsGame?.scene.getScene("world");
      return !scene?.fadingOut && !scene?.cameras?.main?.fadeEffect?.isRunning;
    },
    {},
    { timeout },
  );
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}

async function openWorld(
  browser: Browser,
  site: string,
  prompt: string,
  seed: string | undefined,
  label: string,
) {
  // UHS_VIEWPORT="390x844" for a phone, "390x844@3" for a phone's pixel density as well.
  const [width, height, deviceScaleFactor = 1] = (process.env.UHS_VIEWPORT ?? "1440x1100").split(/[x@]/).map(Number);
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor, hasTouch: width < 700, isMobile: width < 700 });
  page.setDefaultTimeout(shotTimeout);
  const started = performance.now();
  const elapsed = () => `${((performance.now() - started) / 1000).toFixed(1)}s`;
  let stage = "opening the starting screen";
  let submitted = false;
  let failure: Error | undefined;
  let rejectRun!: (reason: Error) => void;
  const interrupted = new Promise<never>((_, reject) => { rejectRun = reject; });
  const stop = (error: Error) => {
    failure ??= error;
    rejectRun(failure);
  };
  page.on("pageerror", (error) => stop(Error(`Browser error: ${error.message}`, { cause: error })));
  page.on("crash", () => stop(Error("The browser crashed while running the game.")));
  // A real load, not `framenavigated`: Begin rewrites the URL with pushState.
  page.on("domcontentloaded", () => {
    if (submitted) stop(Error("The game page navigated or reloaded after Begin."));
  });
  page.on("console", (m) => { if (m.type() === "error") console.error("browser", m.text()); });
  const phase = (next: string) => {
    if (failure) throw failure;
    stage = next;
    log(`shot ${label} [${elapsed()}] ${stage}`);
  };
  const startError = page.locator(".splash-content:not([inert]) [role='alert']").filter({ visible: true });
  const waitForStart = async (target: Locator) => {
    await target.filter({ visible: true }).or(startError).first().waitFor();
    if (await startError.first().isVisible())
      throw Error(`Could not start ${JSON.stringify(prompt)}: ${await startError.first().innerText()}`);
  };
  const enterWorld = async () => {
    phase("opening the starting screen");
    const url = new URL(site);
    url.searchParams.set("start", prompt);
    if (seed) url.searchParams.set("seed", seed);
    if (process.env.UHS_GROUND) url.searchParams.set("ground", process.env.UHS_GROUND);
    if (paid) await enforceCappedPaidRoutes(page, url.origin, budget!, paidEnv!);
    else await enforceOfflineRoutes(page, url.origin);
    await page.goto(url.href, { waitUntil: "domcontentloaded" });
    await page.locator("#opening-prompt").fill(prompt);
    phase("submitting the starting prompt");
    submitted = true;
    const begin = page.locator(".splash-begin:enabled");
    await waitForStart(begin);
    await begin.click();
    const enter = page.getByRole("button", { name: /Enter life/ });
    phase("generating the world");
    await waitForStart(enter);
    phase("entering the game");
    await enter.click();
    await page.waitForFunction(() => !!(window as any).historySim);
    const computer = page.locator(".computer .computer-name button");
    if (await computer.isVisible()) {
      if (process.env.UHS_COMPUTER) return;
      await computer.click();
    }
    await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: shotTimeout });
    phase("initializing the renderer");
    await waitVisualSettle(page, shotTimeout);
  };
  return { page, phase, elapsed, interrupted, stop, enterWorld, stage: () => stage };
}

async function shoot(browser: Browser, site: string, out: string, prompt: string) {
  const session = await openWorld(browser, site, prompt, process.env.UHS_SEED, out);
  const { page, phase, elapsed, interrupted, stop } = session;
  const timer = setTimeout(() => stop(Error(`Shot exceeded its ${shotTimeout / 1000}s deadline.`)), shotTimeout);
  try {
    await Promise.race([
      (async () => {
        await session.enterWorld();
        if (process.env.UHS_ZOOM || process.env.UHS_AT || process.env.UHS_EVAL) phase("applying capture options");
        if (process.env.UHS_ZOOM)
          await page.evaluate((zoom) => (window as any).__uhs.setZoom(zoom), Number(process.env.UHS_ZOOM));
        if (process.env.UHS_SEED)
          await page.evaluate(() => (window as any).__uhs.stop());
        if (process.env.UHS_AT) {
          const [x, y] = process.env.UHS_AT.split(",").map(Number);
          await page.evaluate(
            ([x, y]) => {
              const r = (window as any).__uhs;
              r.engine.state.player.pos = { x, y, space: "outside" };
              r.emit();
            },
            [x, y],
          );
          await waitVisualSettle(page);
        }
        if (process.env.UHS_EVAL) {
          console.log(await page.evaluate(`(async (r) => { ${process.env.UHS_EVAL} })(window.__uhs)`));
          if (process.env.UHS_WAIT) await page.waitForTimeout(Number(process.env.UHS_WAIT));
          await waitVisualSettle(page);
        }
        phase("capturing the screenshot");
        for (const key of process.env.UHS_KEYS ?? "") {
          await page.keyboard.press(key);
          await page.waitForTimeout(Number(process.env.UHS_WAIT ?? 300));
        }
        await waitVisualSettle(page);
        mkdirSync(dirname(out), { recursive: true });
        const actual = await page.evaluate(() => {
          const r = (window as any).__uhs, s = r.engine.state;
          return { seed: s.manifest.seed, setting: { location: s.manifest.setting?.location, year: s.manifest.setting?.year, role: s.player.role }, camera: s.player.pos, zoom: r.zoom };
        });
        if (process.env.UHS_SEED && actual.seed !== process.env.UHS_SEED)
          throw Error(`Expected seed ${process.env.UHS_SEED}, got ${actual.seed}`);
        await page.screenshot({ path: out });
        console.log(JSON.stringify({ path: resolve(out), ...actual }));
      })(),
      interrupted,
    ]);
  } catch (error) {
    const failedAt = elapsed();
    clearTimeout(timer);
    mkdirSync(dirname(out), { recursive: true });
    await page.screenshot({ path: out.replace(/\.png$/i, "") + "-failure.png", timeout: 2000 }).catch(() => {});
    const screen = await page.locator("body").innerText({ timeout: 1000 }).catch(() => "");
    if (screen) console.error(screen.slice(0, 1600));
    throw Error(`${session.stage()} failed after ${failedAt}: ${error instanceof Error ? error.message : error}`, { cause: error });
  } finally {
    clearTimeout(timer);
    await page.close();
  }
}

async function* commandStream(): AsyncGenerator<string> {
  const cmds = flagAll("--cmd");
  const scriptPath = flag("--script");
  if (scriptPath) {
    for (const line of readFileSync(scriptPath, "utf8").split("\n")) yield line;
  }
  for (const line of cmds) yield line;
  if (!scriptPath && !cmds.length) {
    const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
    for await (const line of rl) yield line;
  }
}

const frames = (page: Page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

/** A control by what a person would call it: the label of a button, tab, link, field or option,
 * else any text on the page. Anything that reads as a selector (".today button") is one. */
async function control(page: Page, target: string): Promise<Locator> {
  if (/^(?:[.#[]|css=|xpath=|text=|[a-z][\w-]*[.#[:])/.test(target)) return page.locator(target).first();
  const named = (["button", "tab", "link", "menuitem", "checkbox", "radio", "option", "switch", "textbox", "combobox", "slider"] as const)
    .map((role) => page.getByRole(role, { name: target }))
    .reduce((a, b) => a.or(b))
    .or(page.getByLabel(target)).or(page.getByPlaceholder(target))
    .filter({ visible: true });
  return (await named.count()) ? named.first() : page.getByText(target).filter({ visible: true }).first();
}

/** What can be pressed, filled or picked right now, each with the pixel to tap. */
const controlsOnScreen = (page: Page) => page.evaluate(() => {
  const seen: { role: string; label: string; x: number; y: number; disabled?: true; value?: string }[] = [];
  const query = "button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=link], [role=menuitem], [role=checkbox], [role=radio], [role=switch], [role=slider], [role=option], [contenteditable=true]";
  for (const el of document.querySelectorAll<HTMLElement>(query)) {
    const box = el.getBoundingClientRect(), style = getComputedStyle(el);
    if (box.width < 2 || box.height < 2 || box.bottom < 0 || box.right < 0 || box.top > innerHeight || box.left > innerWidth) continue;
    if (style.visibility === "hidden" || style.display === "none" || el.closest("[inert]")) continue;
    const x = Math.round(box.left + box.width / 2), y = Math.round(box.top + box.height / 2);
    // Something else drawn over it, a modal say, takes the click instead.
    const top = document.elementFromPoint(x, y);
    if (top && top !== el && !el.contains(top) && !top.contains(el)) continue;
    const field = el as HTMLInputElement;
    const label = (el.getAttribute("aria-label") || el.innerText || el.title || field.placeholder || el.getAttribute("name") || "").replace(/\s+/g, " ").trim().slice(0, 90);
    const disabled = field.disabled || el.getAttribute("aria-disabled") === "true";
    seen.push({ role: el.getAttribute("role") ?? (el.tagName === "A" ? "link" : el.tagName === "INPUT" ? field.type : el.tagName.toLowerCase()), label, x, y,
      ...(disabled ? { disabled: true as const } : {}),
      ...(/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) ? { value: field.type === "checkbox" || field.type === "radio" ? String(field.checked) : field.value.slice(0, 90) } : {}) });
  }
  return seen.slice(0, 150);
});

async function runVisualPlay(browser: Browser, site: string) {
  const prompt = flag("--setting") ?? "A Roman baker in Ostia, 100 CE";
  const seed = flag("--seed") ?? process.env.UHS_SEED;
  const timeTravel = has("--time-travel");
  const concern = has("--concern");
  const session = await openWorld(browser, site, prompt, seed, "play");
  const { page, phase, interrupted } = session;
  try {
    await Promise.race([session.enterWorld(), interrupted]);
    phase("attaching agent to live browser runtime");
    await page.evaluate(
      async ({ offline, timeTravel, concern }) => {
        const [{ Agent, parsePlayLine }, { RunRecord }] = await Promise.all([
          import("/src/agents/agent.ts" as string),
          import("/src/agents/record.ts" as string),
        ]);
        const r = (window as any).__uhs;
        r.stop();
        const record = new RunRecord({ mode: "play", offline });
        const agent = new Agent(r, record, { offline, timeTravel, concern, manageLives: false });
        (window as any).__uhsPlay = { agent, record, parsePlayLine };
      },
      { offline: !paid, timeTravel, concern },
    );
    phase("ready for commands");
    // From here a browser error is reported on the next reply instead of ending the session.
    interrupted.catch(() => {});
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    const reply = (obj: object) => console.log(JSON.stringify(pageErrors.length ? { ...obj, pageErrors: pageErrors.splice(0) } : obj));
    for await (const raw of commandStream()) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const [, verb, rest = ""] = /^(\S+)(?:\s+(.*))?$/.exec(line)!;
      if (verb === "quit" || verb === "q") break;
      // One command that fails says so and the session goes on.
      try {
        if (verb === "shot" || verb === "screenshot") {
          const out = rest.trim() || "artifacts/shot.png";
          await waitVisualSettle(page);
          mkdirSync(dirname(out), { recursive: true });
          await page.screenshot({ path: out });
          const state = await page.evaluate(() => {
            const r = (window as any).__uhs, s = r.engine.state;
            return { pos: s.player.pos, zoom: r.zoom, clock: s.clock, hash: r.engine.hash() };
          });
          reply({ tool: "shot", status: "saved", path: resolve(out), ...state });
          continue;
        }
        if (verb === "zoom") {
          const z = Number(rest);
          if (!Number.isFinite(z) || z <= 0) {
            reply({ tool: "zoom", status: "invalid", text: `Invalid zoom: ${rest}` });
            continue;
          }
          await page.evaluate((level) => (window as any).__uhs.setZoom(level), z);
          await waitVisualSettle(page);
          reply({ tool: "zoom", status: "completed", zoom: z });
          continue;
        }
        if (verb === "at") {
          const xy = /^(-?\d+)\s+(-?\d+)(?:\s+(\S+))?$/.exec(rest);
          if (!xy) {
            reply({ tool: "at", status: "invalid", text: "Usage: at <x> <y> [space]" });
            continue;
          }
          await page.evaluate(
            ([x, y, space]) => {
              const r = (window as any).__uhs;
              r.engine.state.player.pos = { x, y, space: space ?? r.engine.state.player.pos.space };
              r.emit();
            },
            [Number(xy[1]), Number(xy[2]), xy[3]] as const,
          );
          await waitVisualSettle(page);
          reply({ tool: "at", status: "completed", x: Number(xy[1]), y: Number(xy[2]) });
          continue;
        }
        if (verb === "js") {
          // An expression over `r`, the live runtime: for finding things no verb reports.
          reply({ tool: "js", value: await page.evaluate((src) => new Function("r", `return (${src})`)((window as any).__uhs), rest) });
          continue;
        }
        if (verb === "tap") {
          const xy = /^(\d+)\s+(\d+)$/.exec(rest.trim());
          if (!xy) {
            reply({ tool: "tap", status: "invalid", text: "Usage: tap <x> <y>, in viewport pixels" });
            continue;
          }
          const x = Number(xy[1]), y = Number(xy[2]);
          // A finger at phone size, where the game listens for touches; the mouse otherwise.
          if ((page.viewportSize()?.width ?? 1440) < 700) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
          await frames(page);
          reply({ tool: "tap", status: "completed", x, y, pos: await page.evaluate(() => (window as any).__uhs.engine.state.player.pos) });
          continue;
        }
        if (verb === "key") {
          await page.keyboard.press(rest.trim());
          await frames(page);
          reply({ tool: "key", status: "completed", key: rest.trim() });
          continue;
        }
        if (verb === "hold") {
          // Held keys are how the player walks and works: "hold f 3000", "hold ArrowRight 1500".
          const held = /^(\S+)\s+(\d+)$/.exec(rest.trim());
          if (!held) {
            reply({ tool: "hold", status: "invalid", text: "Usage: hold <key> <milliseconds>" });
            continue;
          }
          await page.keyboard.down(held[1]);
          await page.waitForTimeout(Number(held[2]));
          await page.keyboard.up(held[1]);
          await frames(page);
          reply({ tool: "hold", status: "completed", key: held[1], ms: Number(held[2]), pos: await page.evaluate(() => (window as any).__uhs.engine.state.player.pos) });
          continue;
        }
        if (verb === "type") {
          await page.keyboard.type(rest);
          await frames(page);
          reply({ tool: "type", status: "completed", text: rest });
          continue;
        }
        if (verb === "pause") {
          // Real time, for a walk or an animation to play out; `wait` is game time.
          const ms = Number(rest);
          if (!Number.isFinite(ms) || ms < 0 || ms > 60000) {
            reply({ tool: "pause", status: "invalid", text: "Usage: pause <milliseconds, up to 60000>" });
            continue;
          }
          await page.waitForTimeout(ms);
          reply({ tool: "pause", status: "completed", ms, ...(await page.evaluate(() => {
            const s = (window as any).__uhs.engine.state;
            return { pos: s.player.pos, clock: s.clock };
          })) });
          continue;
        }
        if (verb === "ui") {
          reply({ tool: "ui", status: "completed", controls: await controlsOnScreen(page) });
          continue;
        }
        if (verb === "text") {
          const text = await (rest.trim() ? await control(page, rest.trim()) : page.locator("body")).innerText({ timeout: 5000 });
          reply({ tool: "text", status: "completed", text: text.replace(/\n{3,}/g, "\n\n").slice(0, 6000) });
          continue;
        }
        if (verb === "click" || verb === "dblclick" || verb === "rightclick" || verb === "hover") {
          const target = rest.trim(), found = await control(page, target);
          if (verb === "hover") await found.hover({ timeout: 5000 });
          else if (verb === "dblclick") await found.dblclick({ timeout: 5000 });
          else await found.click({ timeout: 5000, button: verb === "rightclick" ? "right" : "left" });
          await frames(page);
          reply({ tool: verb, status: "completed", target });
          continue;
        }
        if (verb === "fill" || verb === "select") {
          // "fill Seed = harvest", "select Pace = quick": the field as labelled, then what goes in it.
          const parts = /^(.+?)\s+=\s*(.*)$/.exec(rest.trim());
          if (!parts) {
            reply({ tool: verb, status: "invalid", text: `Usage: ${verb} <label-or-selector> = <value>` });
            continue;
          }
          const found = await control(page, parts[1]);
          if (verb === "fill") await found.fill(parts[2], { timeout: 5000 });
          else await found.selectOption({ label: parts[2] }, { timeout: 5000 }).catch(() => found.selectOption(parts[2], { timeout: 5000 }));
          await frames(page);
          reply({ tool: verb, status: "completed", target: parts[1], value: parts[2] });
          continue;
        }
        if (verb === "drag") {
          const n = rest.trim().split(/\s+/).map(Number);
          if (n.length !== 4 || n.some((v) => !Number.isFinite(v))) {
            reply({ tool: "drag", status: "invalid", text: "Usage: drag <x1> <y1> <x2> <y2>, in viewport pixels" });
            continue;
          }
          await page.mouse.move(n[0], n[1]);
          await page.mouse.down();
          await page.mouse.move(n[2], n[3], { steps: 12 });
          await page.mouse.up();
          await frames(page);
          reply({ tool: "drag", status: "completed", from: [n[0], n[1]], to: [n[2], n[3]] });
          continue;
        }
        if (verb === "scroll") {
          // The wheel, over a pixel when given: a panel scrolls, the map zooms.
          const n = rest.trim().split(/\s+/).map(Number);
          if (!Number.isFinite(n[0]) || (n.length !== 1 && n.length !== 3) || n.some((v) => !Number.isFinite(v))) {
            reply({ tool: "scroll", status: "invalid", text: "Usage: scroll <dy> [x y]" });
            continue;
          }
          if (n.length === 3) await page.mouse.move(n[1], n[2]);
          await page.mouse.wheel(0, n[0]);
          await frames(page);
          reply({ tool: "scroll", status: "completed", dy: n[0] });
          continue;
        }
        if (verb === "eval") {
          const value = await page.evaluate(`(async (r) => { ${rest} })(window.__uhs)`);
          await waitVisualSettle(page);
          reply({ tool: "eval", status: "completed", value });
          continue;
        }
        const result = await page.evaluate(async (cmdLine) => {
          const { agent, record, parsePlayLine } = (window as any).__uhsPlay;
          const parsed = parsePlayLine(cmdLine);
          if (!parsed) return null;
          if ("error" in parsed) return { tool: cmdLine.split(/\s+/, 1)[0], status: "invalid", text: parsed.error };
          const text = await agent.call(parsed.tool, parsed.input);
          const entry = record.entries.at(-1);
          return { tool: parsed.tool, status: entry.status, text, clock: entry.clock, after: entry.after, hash: entry.hash };
        }, line);
        if (result) reply(result);
      } catch (error) {
        reply({ tool: verb, status: "error", text: String((error as Error).message ?? error).split("\n")[0] });
      }
    }
  } finally {
    await page.close();
  }
}

const server = await startGameServer({
  reuseDefault: false,
  offline: true,
  log: (line) => log(`shot ${line}`),
  viteStdio: playMode ? "stderr" : "inherit",
});
let browser: Browser | undefined;
let failed = 0;
try {
  log(`shot launching ${process.env.UHS_BROWSER === "webkit" ? "WebKit" : "Chrome"}`);
  browser = await launchBrowser();
  if (playMode) {
    await runVisualPlay(browser, server.url);
  } else {
    const rest: string[] = [];
    for (let i = 0; i < argv.length; i++) {
      if (argv[i] === "--paid" || argv[i] === "--offline") continue;
      if (argv[i] === "--max-usd") { i++; continue; }
      rest.push(argv[i]);
    }
    const jobs: [string, string][] = [];
    for (let i = 0; i < rest.length; i += 2)
      jobs.push([rest[i], rest[i + 1] ?? "A Roman baker in Ostia, 100 CE"]);
    if (!jobs.length) jobs.push(["artifacts/shot.png", "A Roman baker in Ostia, 100 CE"]);
    for (const [out, prompt] of jobs)
      await shoot(browser, server.url, out, prompt).catch((error) => {
        failed++;
        console.error(`shot failed: ${out}\n`, error);
      });
  }
} finally {
  try {
    await browser?.close();
  } finally {
    server.close();
  }
}
if (failed) process.exit(1);
