import { test, expect } from "@playwright/test";
import { captureErrors, waitVisualSettle } from "../../scripts/capture/lib";
import type { CharacterFrameRequest } from "../../src/render/characters/worker";

test("New keeps one map and yields hidden actions to the world across style changes", async ({ page }) => {
  const healthy = captureErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?start=A%20dyer%20in%20Kyoto%2C%201350&seed=review&go=1&style=diorama&ui=new");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await waitVisualSettle(page);
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.stop(); r.ambientRate = 0;
  });
  const game = page.locator(".game-container"), map = page.locator("canvas.minimap");
  await expect(page.locator(".diorama-canvas")).toHaveAttribute("data-presented", "true");
  await expect(map).toHaveCount(1);
  await expect(map).toHaveAttribute("data-map-builds", /[1-9]/, { timeout: 30000 });
  const before = await map.elementHandle(), builds = await map.getAttribute("data-map-builds");
  const work = page.locator('.world-prompt:not([data-rest]) [data-key="F"]');
  await expect(work).toContainText("Hold F");
  const other = page.locator('.world-prompt[data-rest] [data-key="E"]');
  await expect(other).toBeVisible();
  await game.focus();
  // Keep the same pair of actions while checking both states of the walking mark.
  expect(await other.evaluate((el) => {
    const app = el.closest(".app")!, box = el.getBoundingClientRect();
    const hit = () => document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
    app.setAttribute("data-walking", "");
    el.focus();
    const passed = hit()?.matches(".game-container canvas[data-ready]") && document.activeElement !== el;
    app.removeAttribute("data-walking");
    el.focus();
    return passed && el.contains(hit()) && document.activeElement === el;
  })).toBe(true);
  await game.focus();
  await page.keyboard.press("Tab");
  await expect(page.locator('.sidebar [role=tab][aria-selected="true"]')).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator(".sidebar :focus")).toHaveCount(1);
  await expect(page.locator(".map-button canvas.minimap")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(game).toBeFocused();
  await expect(page.locator(".round-map canvas.minimap")).toHaveCount(1);
  expect(await map.evaluate((el, previous) => el === previous, before)).toBe(true);
  await expect(map).toHaveAttribute("data-map-builds", builds!);
  const today = page.locator(".corner-actions").getByText("Today");
  await today.click();
  await expect(page.getByRole("tab", { name: "Today" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(today).toBeFocused();
  await page.keyboard.down("f");
  expect(await page.evaluate(() => (window as any).__uhs.workHold !== undefined)).toBe(true);
  await page.keyboard.up("f");
  await page.keyboard.press("m");
  await page.getByRole("button", { name: "Earth", exact: true }).click();
  await page.keyboard.press("Tab");
  const globe = page.locator(".map-stage canvas[tabindex]");
  await expect(globe).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(page.locator(".map-journey")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(globe).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator(".map-modal")).toHaveCount(0);
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.engine.state.player.heldItem = "water";
    r.touch();
  });
  await expect.poll(() => page.evaluate(() => (window as any).uhsGame.scene.getScene("world").stage().posed.get("player")?.prop)).toBe("icon:water");
  // Switch while airborne, before Phaser gets a chance to finish the jump.
  expect(await page.evaluate(() => {
    const scene = (window as any).uhsGame.scene.getScene("world"), im = scene.entities.get("player");
    scene.launch(im, { duration: 600, height: 24 }, im.x, im.y);
    return new Promise<boolean>((resolve) => {
      im.getData("arc").once("update", () => {
        const pos = scene.stage().position("player");
        scene.setOffstage(false);
        scene.setOffstage(true);
        resolve(scene.stage().position("player") === pos && im.getData("arc").isActive());
      });
    });
  })).toBe(true);
  await expect.poll(() => page.evaluate(() => (window as any).uhsGame.scene.getScene("world").stage().position("player").arc)).toBeUndefined();
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.getByLabel("Visual style", { exact: true }).selectOption("pixel");
  await page.keyboard.press("Escape");
  await waitVisualSettle(page);
  await expect(page.locator(".diorama-canvas")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as any).uhsGame.scene.getScene("world").entities.get("player").getData("heldSprite"))).toBe("icon:water");
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    delete r.engine.state.player.heldItem;
    r.touch();
  });
  await expect(work).toBeVisible();
  await page.setViewportSize({ width: 780, height: 540 });
  await expect.poll(() => work.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return el.contains(document.elementFromPoint(r.right - 4, r.top + r.height / 2));
  })).toBe(true);
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.engine.state.player.name = "Kalyanavarman Parameshwaravarman";
    r.touch();
  });
  await page.getByRole("navigation", { name: "Quick access" }).getByText("Inventory").click();
  await expect(page.getByRole("tab", { name: "Inventory" })).toBeFocused();
  await expect(page.locator(".sky-card .character h1")).toContainText("Parameshwaravarman");
  await expect(page.locator(".region-section .map-button")).toBeHidden();
  await expect.poll(() => page.locator(".context-section").evaluate((el) => el.clientHeight - el.querySelector(".side-tabs")!.clientHeight)).toBeGreaterThan(60);
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.command({ type: "sleep", seconds: r.engine.untilMorning() });
  });
  await expect(page.locator(".evening-sleep.ready")).toBeFocused({ timeout: 20000 });
  await page.keyboard.press("Shift+Tab");
  await expect(page.getByRole("button", { name: "Let the years pass" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog", { name: "The years" })).toBeVisible();
  healthy();
});

test("minimaps finish their first build and zoom rebuilds during view updates", async ({ page }) => {
  await page.goto("/?start=A%20Roman%20baker%20in%20Ostia%2C%20100%20CE&seed=minimap-rebuild");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await waitVisualSettle(page);
  await expect(page.locator("canvas.minimap")).toHaveAttribute("data-map-builds", "1", { timeout: 30000 });
  await expect(page.locator(".corner-actions")).toBeVisible();
  await expect(page.locator(".diorama-canvas")).toHaveCount(0);
  expect(await page.evaluate(() => performance.getEntriesByType("resource")
    .filter((e) => /\/three(\.js|\/)|\/diorama\/(index|bust)\.ts/.test(e.name)).map((e) => e.name))).toEqual([]);
  await page.getByRole("button", { name: "Open the map", exact: true }).click();
  const map = page.locator("canvas.large-map");
  await expect(map).toHaveAttribute("data-map-builds", "1", { timeout: 30000 });
  const before = await map.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await page.evaluate(() => {
    const w = window as any;
    w.__mapUpdates = setInterval(() => w.__uhs.emit(false), 16);
  });
  try {
    await page.locator(".map-modal").getByRole("button", { name: "Zoom out", exact: true }).click();
    await expect(map).toHaveAttribute("data-map-builds", "2", { timeout: 30000 });
  } finally {
    await page.evaluate(() => clearInterval((window as any).__mapUpdates));
  }
  const after = await map.evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  expect(after).not.toEqual(before);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await page.locator(".map-button").click();
  await expect(page.locator(".map-modal")).toBeVisible();
});

test("props keep their atlas ground anchors across animation and redraws", async ({ page }) => {
  await page.goto("/");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  const result = await page.evaluate(() => {
    const w = window as any, r = w.__uhs, e = r.engine;
    const scene = w.uhsGame.scene.getScene("world");
    r.stop();
    scene.options.freeze = true;
    const frames = ["study-prop-council-fire-0", "study-propb-midden-0", "study-propb-pitch-roman-0", "study-propb-stall-awning-0"];
    const props = frames.map((sprite, i) => ({
      id: `anchor-study-${i}`, kind: "container", sprite, inventory: {},
      pos: { ...e.state.player.pos, x: e.state.player.pos.x + i * 4 - 4, y: e.state.player.pos.y - 4 },
    }));
    e.state.objects.push(...props);
    scene.draw();
    const failures: string[] = [];
    for (const prop of props) {
      const im = scene.entities.get(prop.id);
      const names = scene.textures.get("props").getFrameNames()
        .filter((name: string) => name === prop.sprite || name.startsWith(`${prop.sprite}-f`) || name.startsWith(`${prop.sprite}-m`));
      for (const name of names) {
        im.setFrame(name);
        const before = [im.x, im.y, im.displayOriginX, im.displayOriginY];
        scene.draw();
        const after = [im.x, im.y, im.displayOriginX, im.displayOriginY];
        if (before.some((value, i) => Math.abs(value - after[i]) > 1e-9)) failures.push(name);
        if (Math.abs(im.originX - im.frame.pivotX) > 1e-9 || Math.abs(im.originY - im.frame.pivotY) > 1e-9)
          failures.push(`${name}:pivot`);
      }
    }
    return { failures, props: props.length };
  });
  expect(result).toEqual({ failures: [], props: 4 });
});

test("character workers preserve the synchronous sprite pixels", async ({ page }) => {
  await page.goto("/character-lab");
  const result = await page.evaluate(async () => {
    const { drawCharacterG } = await import("/src/render/characters/doll/draw.ts" as string);
    const { dollStyle } = await import("/src/render/characters/doll/hybrid.ts" as string);
    const { originalAppearance, generateAppearance } = await import("/src/core/character.ts" as string);
    const { loadCarriedArt, portableProps, iconCarriedArt } = await import("/src/render/characters/props.ts" as string);
    const { drawGarmentIcon, GARMENT_ICON } = await import("/src/render/garment-icons.ts" as string);
    const { lightingPreset } = await import("/src/render/lighting.ts" as string);
    const { setSpriteLight, spriteLightFor } = await import("/src/render/characters/v2/pixels.ts" as string);
    const worker = new Worker(new URL("/src/render/characters/worker.ts", location.href), { type: "module" });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 80;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    const art = await loadCarriedArt();
    const axe = art.get(portableProps.find((p: { id: string }) => p.id === "axe").sprite);
    const sack = art.get(portableProps.find((p: { id: string }) => p.id === "sack").sprite);
    const bow = iconCarriedArt("icon:bow", (c: CanvasRenderingContext2D) => drawGarmentIcon(c, "bow", 0, 0), GARMENT_ICON);
    const cases = [
      { a: originalAppearance, pose: "walk", frame: 7 },
      { a: generateAppearance("worker-pixels", 1, 60), pose: "chop", frame: 2, prop: axe },
      { a: generateAppearance("worker-pixels", 2, 30, { sex: "female" }), pose: "carry", frame: 1, prop: sack && { ...sack, kind: "head" } },
      { a: generateAppearance("worker-pixels", 3, 5), pose: "breathe", frame: 3, prop: sack && { ...sack, kind: "back" } },
      { a: { ...originalAppearance, headSize: "large" }, pose: "draw", frame: 2, prop: bow },
    ] satisfies { a: CharacterFrameRequest["appearance"]; pose: CharacterFrameRequest["pose"]; frame: number; prop?: unknown }[];
    let frames = 0;
    try {
      for (const id of ["morning", "midday", "night"])
        for (const [index, sample] of cases.entries())
          for (let facing = 0; facing < 8; facing++) {
            const preset = lightingPreset(id);
            const light = { ...spriteLightFor(preset.cast, id === "night"), warm: `#${preset.tint}`, cool: preset.ambientAlpha ? `#${preset.ambient}` : "#241c38" };
            setSpriteLight(light);
            drawCharacterG(ctx, sample.a, 2, sample.pose, sample.frame, sample.prop, facing);
            setSpriteLight(undefined);
            const expected = ctx.getImageData(0, 0, 80, 80).data;
            const prop = sample.prop && {
              sprite: sample.prop.sprite, kind: sample.prop.kind,
              width: sample.prop.width, height: sample.prop.height,
              pixels: sample.prop.image.getContext("2d").getImageData(0, 0, sample.prop.width, sample.prop.height).data,
            };
            const actual = await new Promise<Uint8ClampedArray>((resolve, reject) => {
              worker.onmessage = (event) => event.data.error ? reject(Error(event.data.error)) : resolve(event.data.pixels);
              worker.onerror = (event) => reject(Error(event.message));
              worker.postMessage({
                signature: String(frames), appearance: sample.a, direction: 2, facing, pose: sample.pose, frame: sample.frame, prop, light,
                style: dollStyle, expression: "neutral", gaze: 0,
              } satisfies CharacterFrameRequest);
            });
            if (actual.length !== expected.length || actual.some((value, i) => value !== expected[i]))
              return { frames, mismatch: `${id}:${index}:${facing}` };
            frames++;
          }
    } finally {
      worker.terminate();
    }
    return { frames, mismatch: null };
  });
  expect(result).toEqual({ frames: 120, mismatch: null });
});

test("a world redraw keeps the player and NPC head positions between animation frames", async ({ page }) => {
  await page.goto("/?start=A%20tailor%20in%20London%2C%201400&seed=sprite-audit");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await page.waitForFunction(() => {
    const scene = (window as any).uhsGame?.scene.getScene("world");
    return scene?.entities.get("player")?.texture.key.startsWith("character-") &&
      [...scene.humanActors.keys()].some(id => id !== "player" && scene.entities.get(id)?.texture.key.startsWith("character-"));
  });
  const result = await page.evaluate(() => {
    const scene = (window as any).uhsGame.scene.getScene("world");
    const people = [...scene.humanActors.keys()].map(id => scene.entities.get(id)).filter(im => im?.texture.key.startsWith("character-"));
    const sample = () => people.map(im => [im.texture.key, im.displayOriginY, scene.headTop(im) - im.y]);
    const before = sample();
    scene.draw();
    const after = sample();
    const pixels = new Uint8Array(12 * 24 * 4);
    pixels[(7 * 12 + 4) * 4 + 3] = 255;
    scene.textures.addUint8Array("test-crown", pixels, 12, 24);
    return { before, after, rawCrown: scene.crownOf("test-crown") };
  });
  expect(result.after).toEqual(result.before);
  expect(result.rawCrown).toBe(7);
});

test("rasterised terrain survives a trip indoors", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "More starts", exact: true }).click();
  await page.getByText("Browse starting lives").click();
  await page.getByRole("button", { name: /Korean farmer/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Begin" }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  const canvas = page.locator(".game-container canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 120_000,
  });
  await page.waitForTimeout(8000);
  const stat = async (k: string) => Number(await canvas.getAttribute(k));
  const before = await stat("data-terrain-chunk-count");
  const builtBefore = await stat("data-terrain-chunks-built");
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    (window as any).__home = { ...r.engine.state.player.pos };
  });
  const go = (inside: boolean) =>
    page.evaluate((inside) => {
      const r = (window as any).__uhs,
        e = r.engine;
      const place = e.world.places.find((q: any) => e.doorOf(q.id)?.open);
      e.state.player.pos = inside
        ? { x: 6, y: 8, space: place.id }
        : { ...(window as any).__home };
      r.emit();
    }, inside);
  await go(true);
  await page.waitForTimeout(800);
  const indoors = await stat("data-terrain-chunk-count");
  await go(false);
  await page.waitForTimeout(500);
  const back = await stat("data-terrain-chunk-count");
  const builtBack = await stat("data-terrain-chunks-built");
  console.log(
    `CHUNKS before=${before} indoors=${indoors} back=${back} | rasterised before=${builtBefore} after=${builtBack}`,
  );
  // The regression this guards: disposing the stream indoors dropped every
  // rasterised chunk, so stepping back out re-streamed the settlement.
  // Streaming continues in the background, so the counts only ever grow; the
  // regression is the drop to zero.
  expect(before).toBeGreaterThan(0);
  expect(indoors).toBeGreaterThanOrEqual(before);
  expect(back).toBeGreaterThanOrEqual(indoors);
});
