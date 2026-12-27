import { test, expect, type Page, type Locator } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

test("a custom description waits for submission and keeps the offline preview above Begin", async ({ page }) => {
  const prompts: string[] = [];
  await page.route("**/api/world-weaver", async (route) => {
    const req = route.request();
    if (req.method() === "GET") return route.fulfill({ json: { enabled: true, requiresCode: true } });
    expect(req.headers()["x-world-weaver-code"]).toBe("class");
    prompts.push(req.postDataJSON().prompt);
    await route.fulfill({ status: 502, json: { error: "World Weaver timed out." } });
  });
  await page.goto("/");
  const field = page.getByLabel("Describe a life");
  await expect(field).toBeEmpty();
  await page.locator(".splash-examples button").first().click();
  await expect(field).not.toBeEmpty();
  const text = "I'm a printer in London in 1666. My brother and I have until dusk to save our type from the fire.";
  await field.fill(text);
  const create = page.getByRole("button", { name: /^Create my start/ });
  await expect(create).toBeDisabled();
  await page.getByLabel("World Weaver access code").fill("class");
  await field.focus();
  expect(prompts).toEqual([]);
  await create.click();
  await expect(page.getByRole("alert")).toContainText("timed out");
  await expect(field).toHaveValue(text);
  await page.getByLabel("Create offline").check();
  const warning = page.getByText(/Some details couldn’t be matched/);
  await expect(warning).toBeInViewport();
  await expect(page.locator(".start-preview")).toContainText("London");
  const begin = page.getByRole("button", { name: "Begin", exact: true });
  expect((await warning.boundingBox())!.y).toBeLessThan((await begin.boundingBox())!.y);
  await page.getByRole("button", { name: "More starts" }).click();
  await page.getByText("Set the details yourself").click();
  await page.getByLabel("Starting year").fill("1650");
  await expect(page.getByRole("dialog").locator(".start-preview")).toContainText("1650");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(field).toHaveValue(text);
  expect(prompts).toEqual([text]);
});

test("a custom phone start runs one retiring world worker and no terrain worker", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as any, Native = window.Worker;
    w.worldWorkers = [];
    w.maxWorldWorkers = 0;
    window.Worker = class extends Native {
      private record?: { alive: boolean };
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (!String(url).includes("/world/worker.ts")) return;
        this.record = { alive: true };
        w.worldWorkers.push(this.record);
        w.maxWorldWorkers = Math.max(w.maxWorldWorkers, w.worldWorkers.filter((r: { alive: boolean }) => r.alive).length);
      }
      terminate() {
        if (this.record) this.record.alive = false;
        super.terminate();
      }
    };
  });
  await page.goto("/");
  await expect(page.getByLabel("Describe a life")).toBeVisible();
  expect(await page.evaluate(() => (window as any).worldWorkers.length)).toBe(0);
  await page.getByLabel("Describe a life").fill("A Roman baker in Rome, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-terrain-ready", "true", { timeout: 60000 });
  expect(await page.evaluate(() => (window as any).worldWorkers.length)).toBe(1);
  expect(await page.evaluate(() => (window as any).maxWorldWorkers)).toBe(1);
  expect(await page.evaluate(() => (window as any).worldWorkers.filter((r: { alive: boolean }) => r.alive).length)).toBe(0);
  const clears = await page.evaluate(() => {
    const scene = (window as any).uhsGame.scene.getScene("world");
    const s = scene.runtime.engine.state, plot = s.plot;
    s.plot = { ...plot, cast: { study: "player" }, ended: false };
    s.revision++;
    const g = scene.castMarks, clear = g.clear;
    let calls = 0;
    g.clear = function () { calls++; return clear.call(this); };
    try {
      scene.drawCastMarks(0);
      scene.drawCastMarks(0);
      scene.drawCastMarks(1000);
      return calls;
    } finally {
      g.clear = clear;
      s.plot = plot;
      s.revision++;
    }
  });
  expect(clears).toBe(2);
});

test("portrait nods wait for their worker pixels", async ({ page }) => {
  await page.goto("/character-lab");
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.evaluate(async () => {
    const { createRoot } = (await import("/node_modules/.vite/deps/react-dom_client.js" as string)).default;
    const { createElement } = (await import("/node_modules/.vite/deps/react.js" as string)).default;
    const { CharacterSprite } = await import("/src/ui/CharacterSprite.tsx" as string);
    const { generateAppearance } = await import("/src/core/character.ts" as string);
    const sculpted = await import("/src/render/portraits/sculpted.ts" as string);
    const w = window as any;
    w.nodJobs = [];
    const Native = window.Worker;
    window.Worker = class extends Native {
      postMessage(data: any, ...rest: any[]) {
        if (data.pose && data.key) w.nodJobs.push({ worker: this, ...data });
        else super.postMessage(data, rest[0]);
      }
    };
    Math.random = () => 0.99;
    const appearance = generateAppearance("late-nod", 3, 30);
    const host = document.createElement("div");
    host.id = "nod-test";
    document.body.append(host);
    createRoot(host).render(createElement(CharacterSprite, { appearance, age: 30, portrait: true, motion: "npc", facing: "front" }));
    w.nodReady = () => sculpted.sculptedPoseReady(appearance, 30, 0, 0.5);
    w.nodPixels = () => host.querySelector("canvas")!.toDataURL();
    w.deliverNod = () => {
      const job = w.nodJobs.find((j: any) => j.pose.turn === 0 && j.pose.pitch === 0.5);
      const { color, mat, layer, depth } = sculpted.trace(appearance, 30, job.pose);
      job.worker.onmessage({ data: { key: job.key, color, mat, layer, depth } });
    };
  });
  await page.clock.runFor(1);
  await expect(page.locator("#nod-test canvas")).toBeAttached();
  await expect.poll(() => page.evaluate(() => (window as any).nodJobs.length)).toBeGreaterThan(0);
  const before = await page.evaluate(() => (window as any).nodPixels());
  await page.clock.runFor(7000);
  expect(await page.evaluate(() => (window as any).nodReady())).toBe(false);
  expect(await page.evaluate(() => (window as any).nodPixels())).toBe(before);
  await page.evaluate(() => (window as any).deliverNod());
  await page.clock.runFor(6960);
  expect(await page.evaluate(() => (window as any).nodReady())).toBe(true);
  expect(await page.evaluate(() => (window as any).nodPixels())).not.toBe(before);
});

async function enterLife(page: Page) {
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=world-mobile-polish&go=1");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute(
    "data-ready",
    "true",
    { timeout: 40000 },
  );
  await expect(page.locator(".plot-card")).toBeHidden();
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.ambientRate = 0; r.engine.cards = []; r.engine.state.plot = undefined;
  });
}

async function goOutside(page: Page) {
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    const { player, objects } = r.engine.state;
    if (player.pos.space === "outside") return;
    const exit = objects.find((o: any) => o.kind === "exit" && o.pos.space === player.pos.space);
    const command = { type: "interact", action: "exit", target: exit.id };
    if (r.engine.validate(command)) r.walkTo(exit.pos);
    else r.command(command);
  });
  await expect.poll(() => page.evaluate(() => (window as any).__uhs.engine.state.player.pos.space), { timeout: 30000 }).toBe("outside");
  const canvas = page.locator(".game-container canvas");
  await expect(canvas).toHaveAttribute("data-terrain-chunk-count", /^[1-9]\d*$/, { timeout: 60000 });
  await expect(canvas).toHaveAttribute("data-terrain-playable", "true", { timeout: 60000 });
}

async function reachable(locator: Locator) {
  await expect(locator).toBeInViewport();
  await expect.poll(() => locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return el === hit || el.contains(hit);
  })).toBe(true);
}

test("a passerby's story is ready before opening their portrait and stays the same in conversation", async ({ page }) => {
  await page.route("**/api/life", route => route.fulfill({ status: 503, json: { error: "Offline" } }));
  await page.route("**/api/dialogue", route => route.fulfill({ status: 503, json: { error: "Offline" } }));
  await enterLife(page);
  const id = await page.evaluate(() => {
    const r = (window as any).__uhs;
    const person = r.engine.state.actors.find((a: any) => a.kind === "human" && !a.dead && a.age >= 18);
    person.pos = { ...r.engine.state.player.pos };
    r.emit();
    return person.id;
  });
  await expect.poll(() => page.evaluate(id => {
    const r = (window as any).__uhs;
    return r.lives.get(r.engine.state.actors.find((a: any) => a.id === id))?.story?.local;
  }, id)).toBe(true);
  await page.evaluate(id => (window as any).__uhs.select(id), id);
  await page.locator("button.focus-thumbnail.portrait").click();
  await page.getByRole("button", { name: /Life story/ }).first().click();
  const reader = page.locator(".life-body");
  await expect(reader).toBeVisible();
  const story = await reader.innerText();
  expect(story.trim().split(/\s+/).length).toBeGreaterThanOrEqual(300);
  expect(await reader.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await reachable(page.locator(".life-close"));
  await page.screenshot({ path: `artifacts/mobile/life-${page.viewportSize()?.width}.png` });
  await page.locator(".life-close").click();
  await page.getByRole("button", { name: "Close dialog", exact: true }).click();
  await page.evaluate(() => (window as any).__uhs.select());
  await page.keyboard.press("q");
  await page.locator(".dialogue-life").click();
  await expect(reader).toHaveText(story, { useInnerText: true });
  await page.locator(".life-close").click();
  await expect(page.locator(".dialogue-life")).toBeFocused();
});

test.describe("phone screenshots", () => {
  test.use({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 3 });

  test("keeps rendering the outdoor world across repeated captures", async ({ page }) => {
    await enterLife(page);
    await goOutside(page);
    await expect(page.locator(".game-container canvas")).toHaveAttribute("data-terrain-ready", "true", { timeout: 60000 });
    const game = await page.evaluateHandle(() => (window as any).uhsGame);
    expect(await game.evaluate(g => g.config.disablePreFX)).toBe(true);
    expect(await game.evaluate(g => g.renderer.pipelines?.renderTargets.length ?? 0)).toBe(0);
    for (let i = 0; i < 3; i++) {
      const frame = await game.evaluate(g => g.loop.frame);
      await page.screenshot();
      await expect.poll(() => game.evaluate(g => g.loop.frame)).toBeGreaterThan(frame);
      expect(await game.evaluate(g => g.renderer.gl?.isContextLost() ?? false)).toBe(false);
    }
    await page.locator(".topbar-avatar").click();
    await expect(page.getByRole("dialog", { name: "character", exact: true })).toBeVisible();
  });
});

test("opening stories keep their action visible and their text readable", async ({ page }) => {
  await enterLife(page);
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.engine.cards.push({ kind: "title", title: "A Long Road Home to Constantinople", text: "",
      intro: { body: [[{ text: "You begin another day with your family, hoping for news from your son. ".repeat(12) }],
        [{ text: "Your household", note: "The home you share with your family.", mark: "note" }, { text: " depends on the work you do today." }]], },
      aim: "See Chloe of Corinth, your five-year-old daughter, safely into adulthood, with choices of her own." });
    r.engine.state.clock++;
    r.emit();
  });
  await page.getByRole("button", { name: "Open character panel" }).click();
  await page.getByRole("tab", { name: "Today" }).click();
  await page.getByRole("button", { name: "Read your opening story" }).click();
  const card = page.locator(".plot-card"), reader = card.locator(".plot-reader");
  const begin = card.getByRole("button", { name: "Return to game", exact: true });
  await expect(begin).toBeFocused();
  for (const [width, height] of [[320, 568], [390, 664], [844, 390], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await reachable(begin);
    await reader.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(card.locator(".plot-intent")).toBeInViewport();
    const bounds = await card.evaluate((el) => {
      const reader = el.querySelector(".plot-reader")!, goal = el.querySelector(".plot-intent")!.getBoundingClientRect();
      const prose = el.querySelector(".plot-prose")!.getBoundingClientRect(), action = el.querySelector(".plot-foot")!.getBoundingClientRect();
      return { overflow: reader.scrollWidth > reader.clientWidth, goalWidth: goal.width, proseWidth: prose.width, overlap: goal.bottom > action.top };
    });
    expect(bounds.overflow).toBe(false);
    expect(bounds.goalWidth).toBeGreaterThanOrEqual(bounds.proseWidth - 1);
    expect(bounds.overlap).toBe(false);
    expect(await page.locator(".topbar").evaluate((el) => (el as HTMLElement).inert)).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({ content: ".plot-prose { font-size: 34px !important; }" });
  await reachable(begin);
  await page.keyboard.press("Tab");
  const name = card.getByRole("button", { name: "Your household", exact: true });
  await expect(name).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(name).toHaveAttribute("aria-expanded", "true");
  await expect(card.getByRole("note")).toBeInViewport();
  await page.keyboard.press("Escape");
  await expect(card.getByRole("note")).toBeHidden();
  await page.keyboard.press("Shift+Tab");
  await expect(begin).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(card).toBeHidden();
  await expect(page.locator(".topbar")).not.toHaveAttribute("inert");
});

test("pinch zooms the world and a tap still walks", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "CDP injects the two real touch contacts; panel tests also run in WebKit.");
  await enterLife(page);
  await goOutside(page);
  const canvas = page.locator(".game-container canvas");
  expect(
    await page.evaluate(() => {
      const game = (window as any).uhsGame;
      return {
        terrainWorkers: game.scene.getScene("world").terrainStream.pool.length,
        characterWorkers: game.scene.getScene("world").characters.pool.length,
        shadows: ["nature-shadows", "prop-shadows", "lighting-shadows"].some(
          (key) => game.textures.exists(key),
        ),
        tiltShiftMatchesRenderer: !!game.renderer.gl === game.scene
          .getScene("world")
          .cameras.main.postPipelines.some(
            (pipeline: any) => pipeline.name === "TiltShift",
          ),
      };
    }),
  ).toEqual({ terrainWorkers: 0, characterWorkers: 1, shadows: false, tiltShiftMatchesRenderer: true });
  // Without this the browser pinch-zooms the page over the game instead.
  await expect(canvas).toHaveCSS("touch-action", "none");
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll("input,textarea,select")].every(
        (e) => parseFloat(getComputedStyle(e).fontSize) >= 16,
      ),
    ),
  ).toBe(true);

  const zoom = () => page.evaluate(() => (window as any).__uhs.zoom);
  const before = await zoom();
  const cdp = await page.context().newCDPSession(page);
  const cy = 400;
  const send = (type: string, points: { x: number; y: number; id: number }[]) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: type as any,
      touchPoints: points.map((p) => ({ x: p.x, y: p.y, id: p.id })),
    });
  await send("touchStart", [
    { x: 155, y: cy, id: 1 },
    { x: 235, y: cy, id: 2 },
  ]);
  for (const d of [60, 90, 120, 150]) {
    await send("touchMove", [
      { x: 195 - d, y: cy, id: 1 },
      { x: 195 + d, y: cy, id: 2 },
    ]);
    await page.waitForTimeout(40);
  }
  const after = await zoom();
  await send("touchEnd", []);
  expect(after).toBeGreaterThan(before);
  // A pinch must not leave the player walking off toward the first finger.
  expect(await page.evaluate(() => (window as any).__uhs.running)).toBe(false);

  // A one-finger tap still walks.
  const pos = () =>
    page.evaluate(() => {
      const p = (window as any).__uhs.engine.state.player.pos;
      return `${p.x},${p.y}`;
    });
  const start = await pos();
  // Tap uncovered ground clear of the HUD.
  expect(await page.evaluate(() => document.elementFromPoint(120, 500)?.tagName)).toBe("CANVAS");
  await send("touchStart", [{ x: 120, y: 500, id: 1 }]);
  await send("touchEnd", []);
  await expect.poll(pos, { timeout: 15000 }).not.toBe(start);
});

test("the phone HUD keeps work and touch controls reachable through rotation", async ({ page }) => {
  await enterLife(page);
  for (const [width, height] of [[320, 568], [375, 812], [844, 390], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".touch-stick")).toBeVisible();
    const widthAtRotation = await page.locator(".game-container canvas").evaluate(async (el: HTMLCanvasElement) => {
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      return [el.width, el.parentElement!.clientWidth];
    });
    expect(widthAtRotation[0]).toBe(widthAtRotation[1]);
    await reachable(page.getByRole("button", { name: "Open regional map", exact: true }));
    await reachable(page.getByRole("button", { name: "Narration", exact: true }));
    const work = page.getByRole("region", { name: "Today's work" }).locator(".work-title b");
    await expect(work).toBeInViewport();
    expect(await work.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true);
    const primary = await page.locator(".touch-primary").boundingBox();
    expect(Math.min(primary!.width, primary!.height)).toBeGreaterThanOrEqual(72);
    const controls = await page.locator(".touch-controls button:visible").evaluateAll((buttons) =>
      buttons.map((button) => {
        const { left, right, top, bottom, width, height } = button.getBoundingClientRect();
        return { left, right, top, bottom, width, height };
      }));
    for (const [i, button] of controls.entries()) {
      expect(button.left).toBeGreaterThanOrEqual(0);
      expect(button.right).toBeLessThanOrEqual(width);
      expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(44);
      for (const other of controls.slice(i + 1))
        expect(button.right <= other.left || button.left >= other.right || button.top >= other.bottom || button.bottom <= other.top).toBe(true);
    }
  }
});

test("phone dialogs, sheets, and menus stay usable across sizes and rotation", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enterLife(page);
  await page.evaluate(() => { const r = (window as any).__uhs; r.stop(); r.ambientRate = 0; });
  for (const [width, height] of [[320, 568], [390, 664], [430, 740], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect(page.locator(".topbar-avatar")).toBeInViewport();
    await page.locator(".topbar-avatar").click();
    const dialog = page.getByRole("dialog", { name: "character", exact: true });
    await expect(dialog).toBeVisible();
    const overlaps = await dialog.evaluate((el) => {
      const avatar = el.querySelector(".header-avatar")!.getBoundingClientRect();
      const name = el.querySelector("h2")!.getBoundingClientRect();
      return avatar.right > name.left && avatar.left < name.right && avatar.bottom > name.top && avatar.top < name.bottom;
    });
    expect(overlaps).toBe(false);
    for (const tab of ["Profile", "Household", "Stats", "Beliefs", "Ideology"]) {
      const button = dialog.getByRole("tab", { name: tab, exact: true });
      await button.scrollIntoViewIfNeeded();
      await reachable(button);
      await button.click();
      expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    }
    await dialog.getByRole("tab", { name: "Profile", exact: true }).click();
    await expect(dialog).toHaveScreenshot(`character-${width}x${height}.png`, { animations: "disabled", mask: [dialog.locator("canvas")], maxDiffPixelRatio: 0.005 });
    await page.screenshot({ path: `artifacts/mobile/character-${width}x${height}.png`, animations: "disabled" });
    await dialog.locator(".day-plan li[role='button']").first().click();
    const task = page.locator(".tasks");
    await expect(dialog).toBeHidden();
    await reachable(task.getByRole("button", { name: "Close", exact: true }));
    await task.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await reachable(task.getByRole("button", { name: "Close", exact: true }));
    await page.screenshot({ path: `artifacts/mobile/task-${width}x${height}.png`, animations: "disabled" });
    await task.getByRole("button", { name: "Close", exact: true }).click();
    await expect(task).toBeHidden();

    await page.getByRole("button", { name: "Narration", exact: true }).click();
    await expect(page.locator(".touch-controls")).toBeHidden();
    await reachable(page.getByRole("button", { name: "Close narrator", exact: true }));
    await page.getByRole("button", { name: "Rest", exact: true }).click();
    await expect(page.locator(".narrator-panel")).toHaveAttribute("aria-hidden", "true");
    for (const option of await page.getByRole("menuitem").all()) await reachable(option);
    if (width === 390) await expect(page.locator(".rest-options")).toHaveScreenshot("rest-menu.png", { animations: "disabled", maxDiffPixels: 20 });
    await page.screenshot({ path: `artifacts/mobile/rest-${width}x${height}.png`, animations: "disabled" });
    await page.getByRole("button", { name: "Close open panel", exact: true }).click({ position: { x: 4, y: 4 } });

    await page.getByRole("button", { name: "Open regional map", exact: true }).click();
    const map = page.getByRole("dialog", { name: "map", exact: true });
    await reachable(map.getByRole("button", { name: "Close dialog", exact: true }));
    await reachable(map.getByRole("button", { name: "Period style", exact: true }));
    await reachable(map.getByRole("button", { name: "Earth", exact: true }));
    expect(await map.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.screenshot({ path: `artifacts/mobile/map-${width}x${height}.png`, animations: "disabled" });
    await map.getByRole("button", { name: "Close dialog", exact: true }).click();

    for (const name of ["Notebook", "Settings", "inventory"]) {
      if (name === "inventory") { await page.locator(".game-container").focus(); await page.keyboard.press("i"); }
      else await page.getByRole("button", { name, exact: true }).click();
      const panel = page.getByRole("dialog", { name: name.toLowerCase(), exact: true });
      await reachable(panel.getByRole("button", { name: "Close dialog", exact: true }));
      if (width === 390 && name === "Settings") {
        const close = panel.getByRole("button", { name: "Close dialog", exact: true });
        await expect(close).toBeFocused();
        await page.keyboard.press("Shift+Tab");
        expect(await panel.evaluate((el) => el.contains(document.activeElement))).toBe(true);
        await page.keyboard.press("Tab");
        await expect(close).toBeFocused();
      }
      if (name === "Settings") {
        for (const tab of ["Display", "Audio", "Journeys", "Developer"]) {
          const button = panel.getByRole("tab", { name: tab, exact: true });
          await button.scrollIntoViewIfNeeded(); await reachable(button); await button.click();
        }
      }
      expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await panel.evaluate((el) => { el.scrollTop = el.scrollHeight; });
      await reachable(panel.getByRole("button", { name: "Close dialog", exact: true }));
      await page.screenshot({ path: `artifacts/mobile/${name.toLowerCase()}-${width}x${height}.png`, animations: "disabled" });
      await panel.getByRole("button", { name: "Close dialog", exact: true }).click();
    }

    await page.locator(".world-selector").click();
    await reachable(page.getByRole("button", { name: "Close time", exact: true }));
    await page.locator(".time-veil").evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await reachable(page.getByRole("button", { name: "Close time", exact: true }));
    await page.locator(".time-veil").evaluate((el) => { el.scrollTop = 0; });
    await page.screenshot({ path: `artifacts/mobile/time-${width}x${height}.png`, animations: "disabled" });
    await page.getByRole("button", { name: "Close time", exact: true }).click();

    await page.evaluate(() => { const r = (window as any).__uhs; r.select(r.engine.world.places[0].id); });
    await expect(page.locator(".sidebar")).toBeVisible();
    await expect(page.locator(".touch-controls")).toBeHidden();
    const sheet = page.locator(".sidebar");
    expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    const lastAction = sheet.locator(".context-section button").last();
    await lastAction.scrollIntoViewIfNeeded();
    await reachable(lastAction);
    await reachable(page.getByRole("button", { name: "Close character panel", exact: true }));
    await page.screenshot({ path: `artifacts/mobile/inspect-${width}x${height}.png`, animations: "disabled" });
    await sheet.evaluate((el) => { el.scrollTop = 0; });
    await reachable(page.getByRole("button", { name: "Close character panel", exact: true }));
    await page.getByRole("button", { name: "Close character panel", exact: true }).click();
    await page.evaluate(() => (window as any).__uhs.select());
    await expect(page.locator(".touch-stick")).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("the narrator and game fit the phone keyboard viewport", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await enterLife(page);
  await page.evaluate(() => { const r = (window as any).__uhs; r.stop(); r.ambientRate = 0; });
  await page.setViewportSize({ width: 390, height: 664 });
  // The game follows its container back out after a keyboard or a bar has squeezed it.
  await page.setViewportSize({ width: 390, height: 330 });
  await page.waitForTimeout(100);
  await page.setViewportSize({ width: 390, height: 664 });
  await expect.poll(() => page.locator(".game-container canvas").evaluate((el: HTMLCanvasElement) =>
    Math.abs(el.height - el.parentElement!.clientHeight) < 2 && Math.abs(el.width - el.parentElement!.clientWidth) < 2)).toBe(true);
  await page.getByRole("button", { name: "Narration", exact: true }).click();
  const command = page.getByRole("textbox", { name: "Action command", exact: true });
  await command.focus();
  await page.evaluate(() => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, "height", { configurable: true, get: () => 420 });
    Object.defineProperty(viewport, "offsetTop", { configurable: true, get: () => 80 });
    viewport.dispatchEvent(new Event("resize"));
    viewport.dispatchEvent(new Event("scroll"));
  });
  await expect.poll(() => page.locator(".app").evaluate((el) => Math.round(el.getBoundingClientRect().bottom))).toBe(500);
  await reachable(command);
  await reachable(page.getByRole("button", { name: "Close narrator", exact: true }));
  await command.fill("walk toward the house");
  await expect(page.locator(".touch-controls")).toBeHidden();
  await page.screenshot({ path: "artifacts/mobile/keyboard-viewport.png", animations: "disabled" });
  await page.evaluate(() => {
    delete (window.visualViewport as any).height;
    delete (window.visualViewport as any).offsetTop;
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  expect(errors).toEqual([]);
});

test("joystick walks, sprint is deliberate, and cancellation clears movement", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Multi-touch input injection uses CDP.");
  await enterLife(page);
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.stop(); r.ambientRate = 0;
    e.cards = []; e.state.plot = undefined;
    e.state.actors = []; e.state.objects = []; e.state.fauna = [];
    e.world.blocked = () => false; e.world.canCross = () => true;
    e.world.topography = undefined; e.world.terrain = () => "grass"; e.world.elevation = () => 0;
    e.world.decoration = () => undefined; e.world.fauna = undefined;
    e.terrainCollision.clear(); e.state.player.pos = { x: 0, y: 0, space: "outside" };
    e.state.player.direction = 1; e.state.player.fatigue = 0; r.emit();
  });
  const cdp = await page.context().newCDPSession(page);
  const send = (type: string, points: { x: number; y: number; id: number }[]) => cdp.send("Input.dispatchTouchEvent", { type: type as any, touchPoints: points });
  const stick = (await page.locator(".touch-stick").boundingBox())!;
  const centre = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2, id: 1 };
  const edge = { ...centre, x: centre.x + 38 };
  const x = () => page.evaluate(() => (window as any).__uhs.engine.state.player.pos.x);
  await send("touchStart", [centre]);
  expect(await x()).toBe(0);
  await send("touchMove", [edge]);
  await expect.poll(x).toBeGreaterThan(1);
  expect(await page.evaluate(() => (window as any).uhsGame.scene.getScene("world").touchStick.run)).toBe(false);
  await expect(page.locator("canvas[data-character-pose]")).toHaveAttribute("data-character-pose", "walk");
  const animation = await page.evaluate(async () => {
    const scene = (window as any).uhsGame.scene.getScene("world");
    const textures = new Set<string>();
    const start = scene.entities.get("player").x;
    for (let i = 0; i < 24; i++) {
      await new Promise(requestAnimationFrame);
      textures.add(scene.entities.get("player").texture.key);
    }
    return { textures: textures.size, distance: scene.entities.get("player").x - start };
  });
  expect(animation.distance).toBeGreaterThan(0);
  expect(animation.textures).toBeGreaterThan(1);
  const run = (await page.getByRole("button", { name: "Run. Hold while moving", exact: true }).boundingBox())!;
  const sprint = { x: run.x + run.width / 2, y: run.y + run.height / 2, id: 2 };
  await send("touchStart", [edge, sprint]);
  await expect(page.getByRole("button", { name: "Run. Hold while moving", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("canvas[data-character-pose]")).toHaveAttribute("data-character-pose", "run");
  await send("touchEnd", [edge]);
  await expect(page.locator("canvas[data-character-pose]")).toHaveAttribute("data-character-pose", "walk");
  await send("touchCancel", []);
  expect(await page.evaluate(() => (window as any).uhsGame.scene.getScene("world").touchStick)).toBeUndefined();
  expect(await page.evaluate(() => (window as any).uhsGame.scene.getScene("world").pendingDirection)).toBeUndefined();

  await send("touchStart", [centre]); await send("touchMove", [edge]);
  await page.getByRole("button", { name: "Rest", exact: true }).click();
  await send("touchEnd", []);
  await expect(page.locator(".touch-controls")).toBeHidden();
  expect(await page.evaluate(() => (window as any).uhsGame.scene.getScene("world").touchStick)).toBeUndefined();
  const stopped = await x();
  await page.getByRole("button", { name: "Close open panel", exact: true }).click({ position: { x: 4, y: 4 } });
  await page.keyboard.press("Shift");
  expect(await x()).toBe(stopped);
});

test("fishing lesson -> dialogue -> mobile keyboard -> dismiss keyboard -> close dialogue -> return to lesson -> resume play preserves focus, movement, and world state", async ({ page, browserName }) => {
  test.setTimeout(360000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shotDir = process.env.UHS_TRACK_A_SHOT_DIR;
  let turnRequests = 0;
  let releaseReply!: () => void;
  let onReplyHeld!: () => void;
  let replyHeld = Promise.resolve();
  let holdNextReply = false;
  await page.route("**/api/dialogue", async (route) => {
    const body = route.request().postDataJSON();
    const user: string = body?.user ?? "";
    if (user.includes("Player says:")) {
      turnRequests++;
      if (holdNextReply) {
        holdNextReply = false;
        const gate = new Promise<void>((resolve) => { releaseReply = resolve; });
        onReplyHeld();
        await gate;
      }
      return route.fulfill({
        json: {
          text: "Keep the reed line taut against the tide and I will meet you right back by the skiff.",
          action: "gestures toward the landing baskets",
          regard: 0,
        },
      });
    }
    return route.fulfill({ json: { text: "Wait a moment before you cast out.", regard: 0 } });
  });

  await page.goto("/?start=Housewife%20in%20Kochi%20360%20CE&seed=kochi-751&go=1");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect(page.locator(".plot-card")).toBeHidden();

  // 1. Start a Kochi fishing lesson with real ambientRate active (proving runtime.hold pauses ambient time).
  const ids = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    r.stop();
    r.ambientRate = 20;
    s.clock = Math.floor(s.clock / 86400) * 86400 + 8 * 3600;
    s.introduced = true;
    s.evening = undefined;
    e.cards = [];
    s.plot = undefined;
    const fisher = s.actors.find((a: any) => a.kind === "human" && !a.dead && /fish/i.test(a.role) && a.householdId !== s.player.householdId)
      ?? s.actors.find((a: any) => a.kind === "human" && !a.dead && a.householdId !== s.player.householdId);
    fisher.role = "Fisher";
    fisher.trust = 1;
    fisher.health = 100;
    fisher.offRoutine = true;
    delete fisher.terror;
    delete fisher.shuns;
    fisher.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    fisher.work = { ...fisher.pos };
    s.player.direction = 1;
    s.player.memories = [];
    s.player.skills = { ...(s.player.skills ?? {}), fishing: 0 };
    s.player.helped = {};
    delete s.player.held;
    delete s.player.heldItem;
    const basket = {
      id: "kochi-mobile-landing-baskets",
      name: "Baskets for the fresh catch",
      kind: "container",
      prop: "basket",
      sprite: "basket",
      pos: { ...s.player.pos, y: s.player.pos.y + 1 },
      owner: fisher.id,
      inventory: {},
    };
    s.objects = s.objects.filter((o: any) => o.id !== basket.id);
    s.objects.push(basket);
    s.asks = [];
    e.answerAsk(fisher, "accepted", { kind: "help", target: fisher.name, what: "fish with hand lines" });
    (e as any).helpStep();
    r.emit();
    return { fisherId: fisher.id as string, basketId: basket.id as string };
  });

  const lessonFloor = page.locator(".plot-floor[data-modal='true']:not(.dialogue-floor)");
  await expect(lessonFloor).toBeVisible({ timeout: 15000 });
  await expect(page.locator(".touch-controls")).toBeHidden();
  await expect(lessonFloor.locator(".work-choices button").first()).toBeEnabled({ timeout: 10000 });
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest(".work-choices"))).toBe(true);
  const clockAtLessonOpen = await page.evaluate(() => (window as any).__uhs.engine.state.clock);
  const posAtLessonOpen = await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }));
  await page.locator(".game-container").focus();
  for (const code of ["KeyE", "KeyF", "KeyQ", "KeyW", "KeyA", "KeyS", "KeyD", "KeyX", "Space"]) {
    await page.keyboard.press(code);
  }
  await page.waitForTimeout(350);
  expect(await page.evaluate(({ basketId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    const basket = s.objects.find((o: any) => o.id === basketId);
    return {
      held: r.held,
      clock: s.clock,
      pos: { ...s.player.pos },
      carried: basket?.carriedBy,
      stolen: s.player.memories.includes(`property:${basketId}`),
    };
  }, ids)).toEqual({
    held: true,
    clock: clockAtLessonOpen,
    pos: posAtLessonOpen,
    carried: undefined,
    stolen: false,
  });

  // 2. Open dialogue while the fishing lesson remains preserved underneath.
  await page.evaluate(({ fisherId }) => {
    const r = (window as any).__uhs;
    r.engine.allyCall = fisherId;
    r.emit();
  }, ids);
  const dialogueFloor = page.locator(".dialogue-floor");
  const input = page.getByRole("textbox", { name: "Your response" });
  const closeBtn = page.getByRole("button", { name: "Close conversation" });
  await expect(dialogueFloor).toBeVisible();
  await expect(dialogueFloor).not.toHaveAttribute("data-modal", "true");
  await expect(lessonFloor).toBeHidden();
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toBeVisible();
  await expect(input).toBeFocused();
  const clockAfterDialogueOpen = await page.evaluate(() => (window as any).__uhs.engine.state.clock);
  expect(await page.evaluate(() => (window as any).__uhs.held)).toBe(true);

  // 3. Summon mobile keyboard (visualViewport 420px@80) and reply with double-submit + shortcut isolation checks.
  await input.focus();
  await page.evaluate(() => {
    const vv = window.visualViewport!;
    Object.defineProperty(vv, "height", { configurable: true, get: () => 420 });
    Object.defineProperty(vv, "offsetTop", { configurable: true, get: () => 80 });
    vv.dispatchEvent(new Event("resize"));
    vv.dispatchEvent(new Event("scroll"));
  });
  await expect(dialogueFloor).toHaveAttribute("data-keyboard", "true");

  holdNextReply = true;
  replyHeld = new Promise<void>((resolve) => { onReplyHeld = resolve; });
  await input.fill("Will you wait by the skiff?");
  await input.press("Enter");
  await input.press("Enter");
  await replyHeld;
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("readonly", "");
  await expect(input).toHaveAttribute("aria-busy", "true");
  await expect(input).not.toHaveAttribute("data-walkable", "");
  expect(turnRequests).toBe(1);
  // Blur input while thinking so WorldScene.dialogueThinking() is exercised directly on mobile too, then refocus.
  await page.locator(".game-container").focus();
  await expect(input).not.toBeFocused();
  for (const code of ["KeyE", "KeyF", "KeyQ", "KeyD", "ArrowRight", "Space", "KeyX"]) {
    await page.keyboard.press(code);
  }
  await input.focus();
  await page.waitForTimeout(300);
  expect(await page.evaluate(({ basketId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    return {
      held: r.held,
      clock: s.clock,
      pos: { ...s.player.pos },
      stolen: s.player.memories.includes(`property:${basketId}`),
    };
  }, ids)).toEqual({
    held: true,
    clock: clockAfterDialogueOpen,
    pos: posAtLessonOpen,
    stolen: false,
  });

  releaseReply();
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("back by the skiff.");
  await expect(input).toBeFocused();
  await expect(input).not.toHaveAttribute("readonly", "");
  expect(turnRequests).toBe(1);
  // One committed spoken turn advances exactly 60s (proving zero duplicate commits and zero ambient tick).
  const clockAfterReply = await page.evaluate(() => (window as any).__uhs.engine.state.clock);
  expect(clockAfterReply).toBe(clockAfterDialogueOpen + 60);

  const kbGeometry = await page.evaluate(() => {
    const dlg = document.querySelector(".dialogue-speech")!.getBoundingClientRect();
    const inp = document.querySelector(".dialogue-input input")!.getBoundingClientRect();
    const close = document.querySelector('button[aria-label="Close conversation"]')!.getBoundingClientRect();
    return { dlgTop: dlg.top, dlgBottom: dlg.bottom, inpBottom: inp.bottom, closeTop: close.top };
  });
  expect(kbGeometry.dlgTop).toBeGreaterThanOrEqual(79);
  expect(kbGeometry.dlgBottom).toBeLessThanOrEqual(501);
  expect(kbGeometry.closeTop).toBeGreaterThanOrEqual(79);
  expect(kbGeometry.inpBottom).toBeLessThanOrEqual(501);
  if (shotDir) await page.screenshot({ path: `${shotDir}/mobile-${browserName}-dialogue-keyboard.png`, animations: "disabled" });

  // 4. Dismiss mobile keyboard cleanly without stealing focus or advancing time.
  await input.blur();
  await page.evaluate(() => {
    delete (window.visualViewport as any).height;
    delete (window.visualViewport as any).offsetTop;
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(dialogueFloor).not.toHaveAttribute("data-keyboard", "true");
  await expect(input).not.toBeFocused();
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => (window as any).__uhs.engine.state.clock)).toBe(clockAfterReply);

  // 5. Close dialogue and return cleanly to the fishing lesson with focus restored and zero duplicates.
  await closeBtn.click();
  await expect(dialogueFloor).toBeHidden();
  await expect(lessonFloor).toBeVisible();
  const choice = lessonFloor.locator(".work-choices button").nth(2);
  await expect(choice).toBeEnabled({ timeout: 10000 });
  expect(await page.evaluate(({ basketId }) => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    return {
      held: r.held,
      clock: s.clock,
      queuedCards: e.cards.length,
      lessonFloors: document.querySelectorAll(".plot-floor:not(.dialogue-floor)").length,
      focusInsideLesson: !!document.activeElement?.closest(".plot-floor"),
      stolen: s.player.memories.includes(`property:${basketId}`),
    };
  }, ids)).toEqual({
    held: true,
    clock: clockAfterReply,
    queuedCards: 0,
    lessonFloors: 1,
    focusInsideLesson: true,
    stolen: false,
  });
  if (shotDir) await page.screenshot({ path: `${shotDir}/mobile-${browserName}-return-to-lesson.png`, animations: "disabled" });

  // 6. Complete the fishing lesson and resume play: verify zero stale modals/locks, world resumes, and player moves again.
  await choice.click();
  await expect(page.locator(".work-outcome")).toBeVisible();
  expect(await page.evaluate(() => (window as any).__uhs.engine.cards.filter((c: any) => c.choose?.card?.startsWith("help:")).length)).toBe(0);
  await page.evaluate(() => { (window as any).__uhs.engine.cards = []; });
  const continueBtn = page.getByRole("button", { name: "Continue" });
  await expect(continueBtn).toBeFocused();
  await continueBtn.click();
  await expect(lessonFloor).toBeHidden();
  await expect(page.locator(".touch-controls")).toBeVisible();

  const resumedState = await page.evaluate(({ fisherId, basketId }) => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    const basket = s.objects.find((o: any) => o.id === basketId);
    return {
      held: r.held,
      staleModals: document.querySelectorAll('[data-modal="true"], .dialogue-floor, .collapse-notice').length,
      headerInert: !!document.querySelector("header")?.hasAttribute("inert"),
      mainInert: !!document.querySelector("main")?.hasAttribute("inert"),
      queuedCards: e.cards.length,
      fisherAsks: (s.asks ?? []).filter((a: any) => a.by === fisherId).length,
      helpedCount: Object.values(s.player.helped ?? {}).reduce((sum: number, n: any) => sum + Number(n), 0),
      fisherTrust: fisher.trust,
      fisherOwes: !!fisher.owes,
      basketCarried: basket?.carriedBy,
      stolen: s.player.memories.includes(`property:${basketId}`),
    };
  }, ids);
  expect(resumedState).toEqual({
    held: false,
    staleModals: 0,
    headerInert: false,
    mainInert: false,
    queuedCards: 0,
    fisherAsks: 0,
    helpedCount: 1,
    fisherTrust: expect.any(Number),
    fisherOwes: true,
    basketCarried: undefined,
    stolen: false,
  });
  expect(resumedState.fisherTrust).toBeGreaterThanOrEqual(4);
  expect(turnRequests).toBe(1);

  // Confirm player can actually move again after closing dialogue + lesson, and ambient displayClock resumes.
  const walkKey = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine, p = e.state.player.pos;
    const dirs: [string, number, number][] = [
      ["ArrowRight", 1, 0], ["ArrowLeft", -1, 0], ["ArrowDown", 0, 1], ["ArrowUp", 0, -1],
    ];
    return dirs.find(([, dx, dy]) => !e.blocked(p.x + dx, p.y + dy, p.space) && !e.actorAt({ ...p, x: p.x + dx, y: p.y + dy }))?.[0] ?? "ArrowRight";
  });
  const posBeforeMove = await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }));
  const displayClockBefore = await page.evaluate(() => (window as any).__uhs.displayClock());
  await page.locator(".game-container").focus();
  await page.keyboard.down(walkKey);
  try {
    await expect.poll(async () => {
      const cur = await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }));
      return cur.x !== posBeforeMove.x || cur.y !== posBeforeMove.y;
    }, { timeout: 5000 }).toBe(true);
  } finally {
    await page.keyboard.up(walkKey);
  }
  await expect.poll(
    () => page.evaluate(() => (window as any).__uhs.displayClock()),
    { timeout: 3000 },
  ).toBeGreaterThan(displayClockBefore);
  if (shotDir) await page.screenshot({ path: `${shotDir}/mobile-${browserName}-resumed-play.png`, animations: "disabled" });
});
