import { expect, test } from "@playwright/test";

test("a slow first frame can retry the same life without asking World Weaver again", async ({ page }) => {
  await page.clock.install();
  const prompt = "Housewife in Kochi 360 CE";
  const prompts: string[] = [];
  await page.route("**/api/world-weaver", async route => {
    const req = route.request();
    if (req.method() === "GET") return route.fulfill({ json: { enabled: true } });
    prompts.push(req.postDataJSON().prompt);
    const setting = await page.evaluate(async q => {
      const path = "/src/content/geography/resolve.ts";
      return (await import(path)).resolveSetting(q, "kochi-751").setting;
    }, prompt);
    await route.fulfill({ json: { setting } });
  });
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/src/runtime/bootstrap.tsx*", async route => {
    await pending;
    await route.continue().catch(() => {});
  });
  await page.goto("/?seed=kochi-751");
  await page.getByLabel("Describe a life").fill(prompt);
  await page.getByRole("button", { name: /^Create my start/ }).click();
  await page.locator(".descent-enter:enabled").click({ timeout: 120000 });
  const identity = await page.locator(".descent-who").innerText();
  await expect(page.getByRole("button", { name: /Another version/ })).toBeVisible();
  expect(prompts).toEqual([prompt]);
  await page.clock.fastForward(30_000);
  try {
    await page.getByRole("button", { name: /Retry this start/ }).click({ timeout: 5000 });
  } finally {
    await page.unroute("**/src/runtime/bootstrap.tsx*");
    release();
  }
  await expect(page.locator(".descent-who")).toHaveText(identity, { useInnerText: true, timeout: 120000 });
  await expect(page.getByRole("button", { name: /Another version/ })).toBeVisible();
  await page.locator('.game-container canvas[data-terrain-playable="true"]').waitFor({ state: "attached", timeout: 120000 });
  await page.getByRole("button", { name: /Enter life/ }).click();
  await expect(page.locator(".descent")).toHaveCount(0);
  expect(prompts).toEqual([prompt]);
});

test("arrival reveals the real character early and prepares a paused first frame", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route("**/src/world/worker.ts*", async route => {
    await pending;
    await route.continue().catch(() => {});
  });
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=arrival-regression");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await expect(page.locator(".descent").getByLabel("Character appearance")).toBeVisible({ timeout: 30000 });
  const identity = await page.locator(".descent-who p").first().innerText();
  await expect(page.locator(".descent-enter")).toBeDisabled();
  await expect(page.locator(".game-container canvas")).toHaveCount(0);
  await page.locator(".descent").getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".descent")).toHaveCount(0);
  release();
  await page.unroute("**/src/world/worker.ts*");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  const canvas = page.locator('.game-container canvas[data-terrain-ready="true"]');
  await canvas.waitFor({ state: "attached", timeout: 120000 });
  await expect(page.locator(".descent")).toBeVisible();
  await expect(page.locator(".descent-who p").first()).toHaveText(identity);
  await expect(page.locator(".descent .arrival-portrait")).toHaveClass("arrival-portrait is-settled");
  const state = () => page.evaluate(() => {
    const runtime = (window as any).uhs;
    return { clock: runtime.engine.state.clock, pos: runtime.engine.state.player.pos,
      locked: runtime.timeTravelLocked, public: !!(window as any).historySim };
  });
  const prepared = await state();
  expect(prepared.locked).toBe(true);
  expect(prepared.public).toBe(false);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("KeyI");
  expect(await state()).toEqual(prepared);
  await page.locator(".descent").getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.locator(".game-container canvas")).toHaveCount(0);
  // The sculpted-portrait tracer (6208e937) lives for the page; every world worker must go.
  await expect.poll(() => page.evaluate(() => (window as any).__vitals.now().counts.workers)).toBe(1);
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await canvas.waitFor({ state: "attached", timeout: 120000 });
  await page.getByRole("button", { name: /Enter life/ }).click();
  await expect(page.locator(".descent")).toHaveCount(0);
  expect((await state()).locked).toBe(false);
  expect((await state()).public).toBe(true);
  await expect(page.locator(".game-container")).toBeFocused();
  expect(errors).toEqual([]);
});

test("a historical journey preserves the original date and connects the family", async ({ page }) => {
  test.setTimeout(240000);
  const errors: string[] = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.route("**/api/time-arrival", route => route.fulfill({ json: { available: false } }));
  await page.goto("/");
  await page.locator("#opening-prompt").fill("Naples 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await page.locator(".game-container canvas").waitFor({ timeout: 120000 });
  await page.waitForFunction(() => !!(window as any).__uhs);
  const state = () => page.evaluate(() => {
    const r = (window as any).__uhs;
    return { year: r.engine.state.manifest.setting.year, name: r.engine.state.player.name,
      place: r.engine.world.pack.name, pos: r.engine.state.player.pos, locked: r.timeTravelLocked };
  });
  const original = await state();
  expect(original.year).toBe(100);
  expect(original.place).toMatch(/Naples|Neapolis/);
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await page.locator(".time-pill").click();
  await page.getByLabel("Exact destination year").fill("900");
  await page.keyboard.press("ArrowRight");
  expect((await state()).year).toBe(100);
  expect((await state()).pos).toEqual(original.pos);
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).waitFor({ timeout: 90000 });
  expect((await state()).year).toBe(900);
  expect((await state()).place).toBe("Napoli");
  expect((await state()).locked).toBe(true);
  await expect(page.locator(".time-person")).toContainText("generations after");
  await page.getByRole("button", { name: "Trace your family" }).click();
  expect(await page.locator(".time-relative").count()).toBeGreaterThan(25);
  await page.locator(".time-relative").first().click();
  await expect(page.locator(".time-family h1")).toHaveText(original.name);
  await page.getByRole("button", { name: "Close time" }).click();
  expect((await state()).locked).toBe(false);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByTitle("Travel through time — forward or backward").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByLabel("Exact destination year").fill("100");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).waitFor({ timeout: 90000 });
  expect((await state()).name).toBe(original.name);
  expect((await state()).year).toBe(100);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByTitle("Travel through time — forward or backward").click();
  await page.getByRole("button", { name: "Choose another world" }).click();
  await expect(page.getByTestId("time-modal")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});
