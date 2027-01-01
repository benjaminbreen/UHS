import { expect, test } from "@playwright/test";

test("World Weaver gets a typed local match once and carries the scene into Today", async ({ page }) => {
  const text = "A printer in London, 1666";
  const hook = "Your neighbour has found a cart with room for one case of type.";
  const followUp = { within: 30, missed: "The cart has gone.", choices: [
    { label: "Ask Will to help", effort: "steady", effect: "trust", outcome: "Together you load the case." },
    { label: "Carry it yourself", effort: "rush", outcome: "You lift the case alone." },
  ] };
  const prompts: string[] = [];
  await page.route("**/api/world-weaver", async (route) => {
    const req = route.request();
    if (req.method() === "GET") return route.fulfill({ json: { enabled: true } });
    prompts.push(req.postDataJSON().prompt);
    const setting = await page.evaluate(async (q) => {
      const path = "/src/content/geography/resolve.ts";
      return (await import(path)).resolveSetting(q, "wwreview").setting;
    }, text);
    await route.fulfill({ json: { setting: {
      ...setting, characterName: "Thomas Wood",
      brief: {
        hook, sex: "male",
        choices: [
          { label: "Check the larger case", effort: "rush", outcome: "The wooden tray is cracked.", followUp },
          { label: "Count the smaller type", effort: "steady", outcome: "There are enough letters for a page.", followUp },
        ],
        figures: [{ name: "Will Cole", role: "neighbour", sex: "male", documented: false }],
        moment: { where: "home", with: ["Will Cole"], doing: "Choosing a case of type", hour: 17 },
      },
    } } });
  });
  await page.goto("/?seed=wwreview");
  const field = page.getByLabel("Describe a life");
  await field.fill(text);
  await field.press("Tab");
  await field.focus();
  expect(prompts).toEqual([]);
  await page.getByRole("button", { name: /^Create my start/ }).click();
  await expect(page.locator(".descent-side")).toContainText(hook, { timeout: 30000 });
  await page.getByRole("button", { name: "Edit", exact: true }).click();
  await expect(field).toHaveValue(text);
  await page.getByRole("button", { name: /^Return to my start/ }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".descent-side")).toBeHidden({ timeout: 60000 });
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.locator(".today-scene")).toContainText(hook);
  await expect(page.getByRole("button", { name: "Read your opening story" })).toBeVisible();
  await expect(page.locator(".opening-choices button")).toHaveCount(2);
  await expect(page.locator(".plot-card")).toBeHidden();
  await page.getByRole("button", { name: "New world" }).click();
  await expect(field).toBeEmpty();
  await field.fill("Cosmonaut in trouble");
  await expect(page.getByRole("button", { name: /^Create my start/ })).toBeEnabled();
  await page.getByRole("button", { name: "Return to game" }).click();
  await expect(page.locator(".today-scene")).toContainText(hook);
  await page.getByRole("button", { name: /Check the larger case.*5 min/ }).click();
  await expect(page.locator(".today-scene")).toContainText("The wooden tray is cracked.");
  await expect(page.locator(".opening-choices")).toContainText("min left to decide");
  await page.getByRole("button", { name: /Ask Will to help.*trust/ }).click();
  await expect(page.locator(".today-scene")).toContainText("Together you load the case.");
  await expect(page.locator(".opening-choices")).toHaveCount(0);
  await page.getByRole("button", { name: /Talk to Will Cole/ }).click();
  await expect(page.getByRole("dialog", { name: /Conversation with Will Cole/ })).toBeVisible();
  expect(prompts).toEqual([text]);
});

test("World Weaver rerolls the same request and shares the selected life without another generation", async ({ page }) => {
  const text = "Cosmonaut in trouble";
  const prompts: { prompt: string; previous?: string }[] = [];
  const hooks = ["Your radio has gone silent.", "The flight clock has stopped."];
  const followUp = { within: 20, missed: "The station is out of range.", choices: [
    { label: "Request an early return", effort: "rush", effect: "earlyReturn", outcome: "You get the first recovery window." },
    { label: "Hold for the next pass", effort: "wait", effect: "lateReturn", outcome: "You stay in orbit for another pass." },
  ] };
  await page.route("**/api/world-weaver", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { enabled: true } });
    prompts.push(route.request().postDataJSON());
    const setting = await page.evaluate(async (q) => {
      const path = "/src/content/geography/resolve.ts";
      return (await import(path)).resolveSetting(q, "orbit").setting;
    }, text);
    await route.fulfill({ json: { setting: {
      ...setting, characterName: "Vera Orlova",
      brief: {
        hook: hooks[prompts.length - 1], sex: "female",
        moment: { where: "home", with: [], doing: "Checking the instruments", hour: 9 },
        choices: [
          { label: "Check your watch", effort: "rush", outcome: "Your watch still ticks.", followUp },
          { label: "Wait for sunrise", effort: "wait", outcome: "You see a sliver of light.", followUp },
        ],
      },
    } } });
  });
  await page.goto("/?seed=orbit");
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: {
    writeText: async (url: string) => { (window as any).copiedLife = url; },
  } }));
  await page.getByLabel("Describe a life").fill(text);
  await page.getByRole("button", { name: /^Create my start/ }).click();
  await expect(page.locator(".descent-side")).toContainText(hooks[0], { timeout: 30000 });
  await page.getByRole("button", { name: "Another version" }).click();
  await expect(page.locator(".descent-side")).toContainText(hooks[1], { timeout: 30000 });
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(page.locator(".arrival-options")).toContainText("Link copied");
  const link = await page.evaluate(() => (window as any).copiedLife);
  expect(link).toContain("/#life=");
  await page.goto(link);
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".descent-side")).toBeHidden({ timeout: 60000 });
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await expect(page.locator(".today-scene")).toContainText(hooks[1]);
  await expect(page.locator(".situation-status")).toContainText("IN ORBIT");
  await expect(page.locator(".region-section, .location-weather .sky, .today-work, .today-goals li")).toHaveCount(0);
  await expect(page.locator(".sky-card h1")).toHaveText("Vera Orlova");
  const landing = () => page.evaluate(() => (window as any).__uhs.engine.shipLook().lands);
  const before = await landing();
  await page.getByRole("button", { name: /Check your watch/ }).click();
  await page.getByRole("button", { name: /Request an early return/ }).click();
  await expect(page.locator(".today-scene")).toContainText("first recovery window");
  expect(await landing()).toBe(before - 90 * 60);
  expect(await page.evaluate(() => (window as any).historySim.observe().manifest.seed)).toMatch(/^world-/);
  expect(prompts).toEqual([{ prompt: text }, { prompt: text, previous: hooks[0] }]);
});

test("interiors stay centered when they fit and follow within the building at higher zoom", async ({ page }) => {
  await page.goto("/");
  await page.locator("#opening-prompt").fill("A potter in Central India, 304 BCE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 40000 });
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.stop();
    r.ambientRate = 0;
    const house = e.state.households.find((h: any) => h.members.includes("player"));
    const place = e.world.place(house.residence);
    e.state.player.pos = { ...place.entrance, space: "outside" };
    const result = r.command({ type: "interact", target: place.id, action: "enter" });
    if (result.status !== "completed") throw Error(JSON.stringify(result));
  });
  await page.waitForFunction(() => !!(window as any).uhsGame.scene.getScene("world").roomView);
  for (const viewport of [{ width: 2048, height: 1108 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    await expect.poll(() => page.evaluate(() => {
      const scene = (window as any).uhsGame.scene.getScene("world");
      return scene.cameras.main.width === scene.scale.width && scene.cameras.main.height === scene.scale.height;
    })).toBe(true);
    for (const zoom of [1, 2, 4]) {
      await page.evaluate((zoom) => (window as any).__uhs.setZoom(zoom), zoom);
      await expect.poll(() => page.evaluate((zoom) => {
        const camera = (window as any).uhsGame.scene.getScene("world").cameras.main;
        return Math.abs(camera.zoom - zoom) < 0.001;
      }, zoom)).toBe(true);
      for (const side of ["left", "right"]) {
        await page.evaluate((side) => {
          const r = (window as any).__uhs, e = r.engine;
          const cells = [...e.interiorOf(e.state.player.pos.space).walk] as string[];
          cells.sort((a, b) => Number(a.split(",")[0]) - Number(b.split(",")[0]));
          const [x, y] = cells[side === "left" ? 0 : cells.length - 1].split(",").map(Number);
          e.state.player.pos = { ...e.state.player.pos, x, y };
          r.emit();
        }, side);
        await expect.poll(() => page.evaluate(() => {
          const scene = (window as any).uhsGame.scene.getScene("world");
          const c = scene.cameras.main, room = scene.roomView;
          if (!room) return false;
          const framed = (start: number, size: number, viewStart: number, viewSize: number) =>
            size + 32 <= viewSize
              ? Math.abs(start + size / 2 - viewStart - viewSize / 2) * c.zoom <= 2
              : start - viewStart <= 17 && start + size - viewStart >= viewSize - 17;
          const p = scene.entities.get("player");
          return framed(room.image.x, room.pixel.W, c.worldView.x, c.worldView.width) &&
            framed(room.image.y, room.pixel.H, c.worldView.y, c.worldView.height) &&
            c.worldView.contains(p.x, p.y);
        })).toBe(true);
      }
      if (zoom === 2)
        await page.screenshot({ path: `artifacts/interior-framing-${viewport.width}.png` });
    }
  }
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    const room = e.interiorOf(e.state.player.pos.space);
    e.state.player.pos = { ...room.exit, space: e.state.player.pos.space };
    const exit = e.state.objects.find((o: any) => o.kind === "exit" && o.pos.space === e.state.player.pos.space);
    const result = r.command({ type: "interact", target: exit.id, action: "exit" });
    if (result.status !== "completed") throw Error(JSON.stringify(result));
  });
  await expect.poll(() => page.evaluate(() => {
    const scene = (window as any).uhsGame.scene.getScene("world"), p = scene.entities.get("player");
    return !scene.roomView && scene.runtime.engine.state.player.pos.space === "outside" && scene.cameras.main.worldView.contains(p.x, p.y);
  })).toBe(true);
});

test("task views browse the day without moving the player or opening game shortcuts", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 40000 });
  expect(await page.evaluate(() => (window as any).__uhs.engine.world.pack.setting.year)).toBe(100);
  await page.getByRole("button", { name: "Today", exact: true }).click();
  await page.locator(".today-work .work-card-head").click();
  await page.getByRole("button", { name: "About today's work", exact: true }).click();
  const task = page.locator(".tasks");
  await expect(task).toBeVisible();
  await expect(task).toHaveAttribute("data-settled", "true");
  const position = () => page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }));
  const before = await position();
  await page.keyboard.down("ArrowDown");
  await page.waitForTimeout(400);
  await page.keyboard.up("ArrowDown");
  await page.keyboard.press("i");
  expect(await position()).toEqual(before);
  await expect(page.getByRole("dialog", { name: "inventory", exact: true })).toHaveCount(0);
  const title = await task.locator("h1").textContent();
  await page.keyboard.press("ArrowRight");
  await expect(task.locator("h1")).not.toHaveText(title!);
  await page.screenshot({ path: "artifacts/integration-task-desktop.png", animations: "disabled" });
  await task.getByRole("button", { name: /View: Campfire/ }).click();
  await expect(task.getByRole("button", { name: /View: Close/ })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(task.getByRole("button", { name: "Close", exact: true })).toBeInViewport();
  await page.screenshot({ path: "artifacts/integration-task-mobile.png", animations: "disabled" });
  await page.keyboard.press("Escape");
  await expect(task).toHaveCount(0);
  expect(errors).toEqual([]);
});

for (const [id, prompt, landform, camp] of [
  ["island", "tiny desert island", "islet", "none"],
  ["pilot", "ww2 pilot downed, floating in atlantic", "open-ocean", "none"],
  ["everest", "Everest base camp", "local", "expedition"],
  ["roman", "Roman military camp", "local", "military"],
])
  test(`${id} starts through World Weaver`, async ({ page }) => {
    const { enabled } = await (await page.request.get("/api/world-weaver")).json();
    test.skip(!enabled, "World Weaver needs OPENAI_API_KEY on the dev server");
    test.setTimeout(300000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/");
    await page.getByLabel("Describe a life").fill(prompt);
    await page.getByRole("button", { name: /^Create my start/ }).click();
    await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
    await page.waitForFunction(() => !!(window as any).__uhs?.engine, null, {
      timeout: 150000,
    });
    await expect(
      page
        .getByLabel("Playable historical world.", { exact: false })
        .locator("canvas"),
    ).toHaveAttribute("data-terrain-ready", "true", { timeout: 120000 });
    await expect(
      page
        .getByLabel("Playable historical world.", { exact: false })
        .locator("canvas"),
    ).toHaveAttribute("data-terrain-pending", "0", { timeout: 120000 });
    const result = await page.evaluate(() => {
      const r = (window as any).__uhs,
        e = r.engine;
      return {
        situation: e.world.pack.setting.situation,
        year: e.world.pack.setting.year,
        afloat: e.state.player.afloat,
        places: e.world.places.length,
      };
    });
    expect(result.situation.landform).toBe(landform);
    expect(result.situation.camp).toBe(camp);
    if (id === "pilot") {
      expect(result.afloat).toBe("raft");
      expect(result.year).toBe(1944);
      const before = await page.evaluate(
        () => (window as any).__uhs.engine.state.player.pos.x,
      );
      await page.keyboard.down("ArrowRight");
      await expect
        .poll(() =>
          page.evaluate(() => (window as any).__uhs.engine.state.player.pos.x),
        )
        .toBeGreaterThan(before);
      await page.keyboard.up("ArrowRight");
    }
    await page.screenshot({ path: `artifacts/situation-${id}.png` });
    expect(errors).toEqual([]);
  });


test("running impacts hurt and fatal fire offers a new world", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 40000 });
  await expect(page.locator(".plot-card")).toBeHidden();
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.stop();
    r.ambientRate = 0;
    e.state.actors = [];
    e.state.objects = [];
    e.state.fauna = [];
    e.state.fires = [];
    e.world.fauna = undefined;
    e.world.canCross = undefined;
    e.world.topography = undefined;
    e.world.elevation = () => 0;
    e.world.terrain = () => "grass";
    e.world.decoration = () => undefined;
    e.world.blocked = (x: number) => x === 3;
    e.terrainCollision.clear();
    e.state.player.pos = { x: 0, y: 0, space: "outside" };
    e.state.player.health = 100;
    r.emit();
  });
  await page.locator(".game-container").focus();
  await page.keyboard.down("Shift");
  await page.keyboard.down("ArrowRight");
  await expect.poll(() => page.evaluate(() => (window as any).__uhs.engine.state.player.health)).toBeLessThan(100);
  await page.keyboard.up("ArrowRight");
  await page.keyboard.up("Shift");
  expect(await page.evaluate(() => (window as any).__uhs.engine.state.player.pos.x)).toBe(2);
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine, p = e.state.player;
    e.cards = [];
    e.state.plot = undefined;
    e.state.fires = [{ x: p.pos.x, y: p.pos.y, until: e.state.clock + 300 }];
    r.command({ type: "wait", seconds: 30 });
  });
  const death = page.getByRole("alertdialog", { name: / has died$/ });
  await expect(death).toBeVisible();
  await expect(death).toContainText("burns");
  const hearts = page.locator(".corner-bar .corner-hearts");
  await expect(hearts).toBeVisible();
  await expect(hearts).toHaveAttribute("aria-label", "Health 0 of 100");
  await page.screenshot({ path: "artifacts/hazard-death-desktop.png", animations: "disabled" });
  const ended = await page.evaluate(() => {
    const r = (window as any).__uhs;
    return { health: r.engine.state.player.health, clock: r.engine.state.clock };
  });
  expect(ended.health).toBe(0);
  await page.keyboard.press("ArrowLeft");
  expect(await page.evaluate(() => (window as any).__uhs.engine.state.clock)).toBe(ended.clock);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(death.getByRole("button", { name: "Close this life", exact: true })).toBeInViewport();
  await page.screenshot({ path: "artifacts/hazard-death-mobile.png", animations: "disabled" });
  await death.getByRole("button", { name: "Close this life", exact: true }).click();
  await expect(death).toHaveCount(0);
  await expect(page.getByRole("dialog")).toBeVisible();
  expect(errors).toEqual([]);
});

test("refusing to leave during dialogue ends talk and produces a real threat", async ({ page }) => {
  let requests = 0;
  await page.route("**/api/dialogue", async (route) => {
    requests++;
    const { user } = route.request().postDataJSON();
    const refused = user.includes("Player says: No, I'm staying.");
    await route.fulfill({ json: { text: refused ? "Get out of my house." : "Leave my house.", regard: refused ? -1 : 0, trespass: refused ? "refused" : "warned" } });
  });
  await page.goto("/");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 40000 });
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.stop();
    r.ambientRate = 0;
    const h = e.state.households.find((h: any) => h.residence && h.id !== e.state.player.householdId && h.members.some((id: string) => e.state.actors.some((a: any) => a.id === id)));
    const actor = e.state.actors.find((a: any) => a.id === h.members[0]);
    const house = e.world.place(h.residence), room = e.interiorOf(house.id);
    const cells = [...room.walk] as string[];
    const pair = cells.find((cell) => { const [x, y] = cell.split(",").map(Number); return room.walk.has(`${x + 1},${y}`); })!;
    const [x, y] = pair.split(",").map(Number);
    house.owner = actor.id;
    house.access = "household";
    e.state.permissions[house.owner] = 0;
    actor.age = 34;
    actor.health = 100;
    delete actor.injury;
    actor.stats = { strength: 60, agility: 60, endurance: 60, wit: 50, openness: 50, conscientiousness: 50, extraversion: 100, agreeableness: 0, neuroticism: 0 };
    actor.pos = { x, y, space: house.id };
    e.state.player.pos = { x: x + 1, y, space: house.id };
    for (const id of h.members) {
      const member = e.state.actors.find((a: any) => a.id === id);
      if (member) { member.trust = 0; member.relations = []; }
    }
    actor.activity = "At home";
    actor.offRoutine = true;
    e.confront(e.state.clock);
    e.state.plot = undefined;
    r.emit();
  });
  const answer = page.locator(".toast").getByRole("button", { name: "Answer" });
  await expect(answer).toBeVisible();
  expect(requests).toBe(0);
  await page.screenshot({ path: "artifacts/household-warning.png" });
  await answer.click();
  const conversation = page.getByRole("dialog", { name: /Conversation with/ });
  await expect(conversation.getByText(/^(Leave my house\.|LEAVE MY HOUSE!!)$/)).toBeVisible();
  const respond = conversation.getByRole("button", { name: "Respond", exact: true });
  if (await respond.count()) await respond.click();
  await conversation.getByRole("textbox", { name: "Your response" }).fill("No, I'm staying.");
  await conversation.getByRole("button", { name: "Send response" }).click();
  await expect(conversation.locator(".dialogue-line.npc:not([data-typing])")).toContainText("GET OUT OF MY HOUSE!!", { timeout: 20000 });
  await expect(conversation.getByRole("textbox", { name: "Your response" })).toHaveCount(0);
  await expect(conversation.getByRole("button", { name: "Leave", exact: true })).toBeVisible();
  expect(await page.evaluate(() => {
    const e = (window as any).__uhs.engine;
    return e.state.actors.some((a: any) => a.terror?.fight && a.terror.cause === "anger");
  })).toBe(true);
});

test("sidebar previews link to the world without moving or selecting, and empty inventory offers a next step", async ({ page }) => {
  page.setDefaultTimeout(15000);
  await page.goto("/?start=A%20Roman%20baker%20in%20Ostia%2C%20100%20CE&seed=ui-sidebar-polish&ui=classic");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 60000 });
  const before = await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.stop(); r.ambientRate = 0; r.select();
    return { pos: { ...r.engine.state.player.pos }, clock: r.engine.state.clock };
  });
  await page.getByRole("tab", { name: "Nearby", exact: true }).click();
  await page.getByRole("button", { name: "Show everything", exact: true }).click();
  const row = page.locator(".nearby-list > button[data-world-target]").first();
  const id = await row.getAttribute("data-world-target");
  await row.hover();
  await expect.poll(() => page.evaluate(() => (window as any).uhsGame.scene.getScene("world").preview?.id)).toBe(id);
  await expect(page.locator(".map-highlight")).toBeVisible();
  expect(await page.evaluate(() => {
    const r = (window as any).__uhs;
    return { pos: r.engine.state.player.pos, clock: r.engine.state.clock, selected: r.selected };
  })).toEqual({ ...before, selected: undefined });
  await page.locator(".brand").hover();
  await expect(page.locator(".map-highlight")).toHaveCount(0);
  await row.focus();
  await expect(page.locator(".map-highlight")).toBeVisible();
  await page.getByRole("tab", { name: "Today", exact: true }).click();
  await page.locator(".today-work .work-card-head").click();
  await page.getByRole("button", { name: "About today's work", exact: true }).click();
  await expect(page.locator(".tasks")).toBeVisible();
  await page.getByRole("button", { name: "Show on map", exact: true }).click();
  await expect(page.locator(".tasks")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__uhs.selected)).toBeUndefined();
  await expect(page.getByRole("button", { name: "Clear destination", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Clear destination", exact: true }).click();
  expect(await page.evaluate(() => (window as any).__uhs.guide)).toBeUndefined();
  expect(await page.evaluate(() => (window as any).__uhs.selected)).toBeUndefined();
  expect(await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }))).toEqual(before.pos);
  await page.getByRole("tab", { name: "Inventory", exact: true }).click();
  await page.evaluate(() => { const r = (window as any).__uhs; r.engine.state.player.inventory = {}; r.emit(); });
  await expect(page.getByRole("heading", { name: "Travelling light" })).toBeVisible();
  await page.getByRole("button", { name: "Look nearby", exact: true }).click();
  await expect(page.getByRole("tab", { name: "Nearby", exact: true })).toHaveAttribute("aria-selected", "true");
  await page.evaluate(() => { const r = (window as any).__uhs; r.engine.nearby = () => []; r.emit(false); });
  await expect(page.getByRole("heading", { name: "A quiet stretch of the world" })).toBeVisible();
  await page.getByRole("button", { name: "People only", exact: true }).click();
  await expect(page.getByRole("heading", { name: "No one within earshot" })).toBeVisible();
  await page.getByRole("button", { name: "Look for things nearby", exact: true }).click();
  await expect(page.getByRole("heading", { name: "A quiet stretch of the world" })).toBeVisible();
  await page.evaluate(() => { const r = (window as any).__uhs; r.dayGoals = () => []; r.emit(false); });
  await page.getByRole("tab", { name: "Today", exact: true }).click();
  await expect(page.getByRole("heading", { name: "The day is yours" })).toBeVisible();

});

test("notifications pause for reading, refresh repeated messages, and can be dismissed", async ({ page }) => {
  await page.goto("/character-lab");
  await page.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-01T00:00:01Z"));
  await page.evaluate(async () => {
    const { createRoot } = (await import("/node_modules/.vite/deps/react-dom_client.js" as string)).default;
    const { createElement } = (await import("/node_modules/.vite/deps/react.js" as string)).default;
    const { Toasts } = await import("/src/ui/Toasts.tsx" as string);
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;inset:0;z-index:100;background:#101626";
    document.body.append(host);
    const root = createRoot(host), w = window as any;
    w.toastEvents = [];
    w.toastOmit = [];
    w.renderToasts = () => root.render(createElement(Toasts, { events: [...w.toastEvents], omit: w.toastOmit, onHistory: () => { w.historyOpened = true; } }));
    w.addToast = (id: number, text: string) => {
      w.toastEvents.push({ id, time: 0, kind: "action", text });
      w.renderToasts();
    };
    w.renderToasts();
  });
  await page.clock.runFor(16);
  await page.evaluate(() => (window as any).addToast(1, "You picked up a branch."));
  await page.clock.runFor(16);
  const toast = page.locator(".toast");
  await expect(toast).toHaveCount(1);
  await page.clock.runFor(3000);
  await toast.hover();
  await page.clock.runFor(7000);
  await expect(toast).toHaveCount(1);
  await page.mouse.move(1200, 900);
  await page.clock.runFor(800);
  await page.evaluate(() => (window as any).addToast(2, "You picked up a branch."));
  await page.clock.runFor(16);
  await expect(page.locator(".toast-count")).toHaveText("×2");
  await page.clock.runFor(1800);
  await expect(toast).toHaveCount(1);
  await page.getByRole("button", { name: "Recent events", exact: true }).click();
  expect(await page.evaluate(() => (window as any).historyOpened)).toBe(true);
  await page.getByRole("button", { name: "Dismiss notification", exact: true }).click();
  await page.clock.runFor(240);
  await expect(toast).toHaveCount(0);
  await page.evaluate(() => (window as any).addToast(3, "You gathered some firewood."));
  await page.clock.runFor(16);
  await page.mouse.move(1200, 900);
  await page.getByRole("button", { name: "Dismiss notification", exact: true }).blur();
  await page.clock.runFor(4700);
  await expect(toast).toHaveCount(0);
  await page.evaluate(() => (window as any).addToast(4, "You finished your work."));
  await page.clock.runFor(16);
  await expect(toast).toHaveCount(1);
  await page.evaluate(() => { const w = window as any; w.toastOmit = ["You finished your work."]; w.renderToasts(); });
  await page.clock.runFor(16);
  await expect(toast).toHaveCount(0);
  await page.evaluate(() => { const w = window as any; w.toastOmit = []; w.renderToasts(); });
  await page.clock.runFor(16);
  await expect(toast).toHaveCount(0);
});

test("a walking NPC stays beside the player while the conversation is open", async ({ page }) => {
  await page.route("**/api/dialogue", (route) => route.fulfill({ json: { text: "Hello there.", regard: 0 } }));
  await page.goto("/?start=A%20Roman%20baker%20in%20Ostia%2C%20100%20CE&seed=talk-routine");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 40000 });
  const start = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.stop();
    r.ambientRate = 0;
    e.state.plot = undefined;
    const actor = e.state.actors.find((a: any) => a.kind === "human" && !a.dead);
    const pos = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
    Object.assign(actor, { pos, offRoutine: false, hunger: 0, task: undefined, errand: undefined, terror: undefined, mount: undefined });
    const routine = { start: e.state.clock / 60, period: 10, segments: [{ from: 0, to: 10, pos,
      path: Array.from({ length: 100 }, (_, i) => ({ x: pos.x + i, y: pos.y })), activity: "work", label: "Walking" }] };
    const itinerary = e.world.itinerary?.bind(e.world);
    e.world.itinerary = (id: string) => id === actor.id ? routine : itinerary?.(id);
    const pending = e.world.routinePending?.bind(e.world);
    e.world.routinePending = (id: string) => id === actor.id ? false : pending?.(id);
    r.emit();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "q", bubbles: true }));
    return { id: actor.id, pos };
  });
  const conversation = page.getByRole("dialog", { name: /Conversation with/ });
  await expect(conversation).toBeVisible();
  const result = await page.evaluate(({ id }) => {
    const r = (window as any).__uhs, e = r.engine;
    const scene = (window as any).uhsGame.scene.getScene("world");
    const actor = e.state.actors.find((a: any) => a.id === id);
    const image = scene.entities.get(id);
    const before = { x: image.x, y: image.y };
    scene.moveAmbient(e.state.clock + 120);
    const after = { x: image.x, y: image.y };
    for (const seconds of [1, 6, 90]) r.command({ type: "pass", seconds });
    return { before, after, pos: actor.pos, conversing: e.conversing,
      walkedOff: e.state.events.some((event: any) => event.text.includes("calls after you")) };
  }, start);
  expect(Math.hypot(result.after.x - result.before.x, result.after.y - result.before.y)).toBeLessThanOrEqual(2);
  expect(result.pos).toEqual(start.pos);
  expect(result.conversing).toBe(start.id);
  expect(result.walkedOff).toBe(false);
  await expect(conversation).toBeVisible();
});

test("walking indoors does not replay an earlier swing", async ({ page }) => {
  await page.goto("/?start=A%20Roman%20baker%20in%20Ostia%2C%20100%20CE&seed=indoor-swing");
  await page.locator("#opening-prompt").fill("A Roman baker in Ostia, 100 CE");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 40000 });
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.stop();
    r.ambientRate = 0;
    e.state.plot = undefined;
    const home = e.state.households.find((h: any) => h.members.includes("player"));
    const place = e.world.place(home.residence);
    e.state.player.pos = { ...place.entrance, space: "outside" };
    if (r.command({ type: "interact", target: place.id, action: "enter" }).status !== "completed") throw Error("Could not enter home");
  });
  await page.waitForFunction(() => !!(window as any).uhsGame.scene.getScene("world").roomView);
  await page.evaluate(async () => {
    const r = (window as any).__uhs, scene = (window as any).uhsGame.scene.getScene("world");
    const modulePath = "/src/render/combat-effects.ts";
    const { CombatEffects } = await import(modulePath);
    const sweep = CombatEffects.prototype.sweep;
    (window as any).indoorSwings = 0;
    CombatEffects.prototype.sweep = function (...args: any[]) {
      (window as any).indoorSwings++;
      return sweep.apply(this, args);
    };
    r.command({ type: "stow" });
    r.command({ type: "swing", power: 1 });
    scene.combat().consume(r.swingEffect);
  });
  await page.waitForFunction(() => (window as any).indoorSwings === 1);
  const until = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine, scene = (window as any).uhsGame.scene.getScene("world");
    for (let n = 0; n < 4; n++) {
      const p = e.state.player.pos;
      const step = [[1, 0], [0, 1], [-1, 0], [0, -1]].find(([dx, dy]) => !e.blocked(p.x + dx, p.y + dy, p.space) && !e.actorAt({ ...p, x: p.x + dx, y: p.y + dy }));
      if (!step) throw Error("No room to walk");
      if (r.command({ type: "move", dx: step[0], dy: step[1] }).status !== "completed") throw Error("Could not walk");
      scene.combat().consume(r.swingEffect);
    }
    return scene.time.now + 500;
  });
  await page.waitForFunction((until) => (window as any).uhsGame.scene.getScene("world").time.now > until, until);
  expect(await page.evaluate(() => (window as any).indoorSwings)).toBe(1);
});

test("Kochi fishing lesson causal chain stays isolated behind modals, stacks SetbackCard cleanly, guards all overlay states, and preserves intentional theft", async ({ page }) => {
  test.setTimeout(360000);
  const shotDir = process.env.UHS_TRACK_A_SHOT_DIR;
  let resolveReply!: () => void;
  const replyGate = new Promise<void>((resolve) => { resolveReply = resolve; });
  await page.route("**/api/dialogue", async (route) => {
    const body = route.request().postDataJSON();
    if (body?.user?.includes("Player says: Teach me?")) await replyGate;
    await route.fulfill({ json: { text: "Watch the line.", regard: 0 } });
  });
  await page.goto("/?start=Housewife%20in%20Kochi%20360%20CE&seed=kochi-751&go=1");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect(page.locator(".plot-card")).toBeHidden();
  await page.getByRole("button", { name: "Open the side panel", exact: true }).click();

  const ids = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    r.stop();
    r.ambientRate = 0;
    e.cards = [];
    s.plot = undefined;
    const fisher = s.actors.find((a: any) => a.kind === "human" && !a.dead && /fish/i.test(a.role) && a.householdId !== s.player.householdId)
      ?? s.actors.find((a: any) => a.kind === "human" && !a.dead && a.householdId !== s.player.householdId);
    fisher.role = "Fisher";
    fisher.trust = 1;
    fisher.health = 100;
    delete fisher.terror;
    delete fisher.shuns;
    fisher.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    fisher.work = { ...fisher.pos };
    s.player.direction = 1;
    s.player.memories = [];
    delete s.player.held;
    delete s.player.heldItem;
    const basket = {
      id: "kochi-test-landing-baskets",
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
    e.answerAsk(fisher, "accepted", { kind: "help", target: fisher.name, what: "fish with hand lines" });
    (e as any).helpStep();
    r.emit();
    return { fisherId: fisher.id, fisherName: fisher.name, basketId: basket.id };
  });

  // 1. Fishing lesson PlotCard owns input: gameplay shortcuts must NOT steal, move, fight, or open background modals.
  const plotFloor = page.locator(".plot-floor[data-modal='true']");
  const floor = page.locator(".plot-floor .plot-speech");
  await expect(floor).toBeVisible();
  await expect(plotFloor).toBeVisible();
  const plotFloorZ = await plotFloor.evaluate((el) => Number(getComputedStyle(el).zIndex));
  const posAtCardOpen = await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }));
  await page.locator(".game-container").focus();
  for (const code of ["KeyE", "KeyF", "KeyQ", "KeyR", "KeyM", "KeyN", "KeyI", "KeyB", "KeyG", "KeyT", "KeyW", "KeyA", "KeyS", "KeyD", "KeyX"]) {
    await page.keyboard.press(code);
  }
  const afterKeys = await page.evaluate(({ fisherId, basketId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    const basket = s.objects.find((o: any) => o.id === basketId);
    return {
      trust: fisher.trust,
      terror: !!fisher.terror,
      carried: basket?.carriedBy,
      held: s.player.held,
      pos: { ...s.player.pos },
      anyModal: !!document.querySelector(".modal-backdrop"),
      dialogueOpen: !!document.querySelector(".dialogue-floor"),
    };
  }, ids);
  expect(afterKeys).toEqual({
    trust: 1,
    terror: false,
    carried: undefined,
    held: undefined,
    pos: posAtCardOpen,
    anyModal: false,
    dialogueOpen: false,
  });

  // Repeated Space must not bypass the typewriter or double-act; single Space finishes typewriter and arms WorkChoices.
  await page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", repeat: true, bubbles: true, cancelable: true }));
  });
  await page.keyboard.press("Space");
  const choice = page.locator(".work-choices button").nth(2);
  await expect(choice).toBeEnabled({ timeout: 10000 });
  expect(await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }))).toEqual(posAtCardOpen);
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest(".work-choices"))).toBe(true);
  if (shotDir) await page.screenshot({ path: `${shotDir}/desktop-fishing-lesson-modal.png`, animations: "disabled" });
  await page.keyboard.press("Control+Digit1");
  await expect(page.locator(".work-outcome")).toBeHidden();
  await expect(page.locator(".audio-lab")).toBeHidden();
  await page.getByRole("button", { name: "Notebook" }).click();
  await expect(page.locator(".modal-backdrop")).toBeVisible();
  expect(await page.evaluate(() => (window as any).__uhs.held)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".modal-backdrop")).toBeHidden();
  await expect(floor).toBeVisible();
  await page.keyboard.press("Space");
  await expect(choice).toBeEnabled({ timeout: 10000 });
  await choice.click();
  await expect(page.locator(".work-outcome")).toBeVisible();
  // Ensure no duplicate fishing lesson was queued; clear any unrelated ambient askStep cards from the 2.5h jump.
  expect(await page.evaluate(() => (window as any).__uhs.engine.cards.filter((c: any) => c.choose?.card?.startsWith("help:")).length)).toBe(0);
  await page.evaluate(() => { (window as any).__uhs.engine.cards = []; });
  await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
  // Repeated Enter dispatched directly on the focused Continue button must be defaultPrevented (no native click bypass).
  const repeatPrevented = await page.evaluate(() => {
    const ev = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", repeat: true, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(ev);
    return ev.defaultPrevented;
  });
  expect(repeatPrevented).toBe(true);
  await expect(floor).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(floor).toBeHidden();
  await expect(page.locator(".dialogue-floor")).toBeHidden();
  const afterLesson = await page.evaluate(({ fisherId, basketId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    const basket = s.objects.find((o: any) => o.id === basketId);
    return { trust: fisher.trust, owes: !!fisher.owes, carried: basket?.carriedBy, runtimeHeld: r.held };
  }, ids);
  expect(afterLesson.trust).toBeGreaterThanOrEqual(4);
  expect(afterLesson.owes).toBe(true);
  expect(afterLesson.carried).toBeUndefined();
  expect(afterLesson.runtimeHeld).toBe(false);

  // 2. While DialogueModal is thinking (readOnly/aria-busy input), even if blurred, WASD/Space/X/E/F/Q do not walk away, jump, or steal.
  await page.evaluate(({ fisherId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    fisher.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    fisher.work = { ...fisher.pos };
    s.player.direction = 1;
    r.engine.allyCall = fisherId;
    r.emit();
  }, ids);
  const dialogueFloor = page.locator(".dialogue-floor");
  const input = page.getByRole("textbox", { name: "Your response" });
  await expect(input).toBeVisible();
  await expect(dialogueFloor).not.toHaveAttribute("data-modal", "true");
  const dialogueFloorZ = await dialogueFloor.evaluate((el) => Number(getComputedStyle(el).zIndex));
  await input.fill("Teach me?");
  await input.press("Enter");
  await expect(page.locator(".dialogue-thinking")).toBeVisible();
  // Explicitly blur the input so WorldScene.dialogueThinking() itself is exercised.
  await page.locator(".game-container").focus();
  await expect(input).not.toBeFocused();
  const posBefore = await page.evaluate(() => ({ ...(window as any).__uhs.engine.state.player.pos }));
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(350);
  await page.keyboard.up("KeyD");
  for (const code of ["ArrowRight", "Space", "KeyX", "KeyE", "KeyF", "KeyQ"]) await page.keyboard.press(code);
  const duringThinking = await page.evaluate(({ basketId }) => {
    const s = (window as any).__uhs.engine.state;
    return {
      pos: { ...s.player.pos },
      stolen: s.player.memories.includes(`property:${basketId}`),
    };
  }, ids);
  expect(duringThinking).toEqual({ pos: posBefore, stolen: false });
  resolveReply();
  await expect(page.locator(".dialogue-thinking")).toBeHidden();

  // 2b. Sidebar overlay coexisting with DialogueModal still pauses ambient time via nonDialogueCovered.
  expect(await page.evaluate(() => (window as any).__uhs.held)).toBe(false);
  await page.getByRole("tab", { name: "Inventory", exact: true }).click({ timeout: 10000 });
  const inspectBtn = page.locator(".inventory-list button[data-item]").first();
  await expect(inspectBtn).toBeVisible();
  await inspectBtn.click();
  await expect(page.locator(".inspect[data-modal='true']")).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__uhs.held)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".inspect[data-modal='true']")).toBeHidden();
  await expect(dialogueFloor).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).__uhs.held)).toBe(false);

  // 3a. Broken-arm blackout SetbackCard visibly supersedes DialogueModal AND clears pendingComputer with higher computed z-index;
  // shortcuts while open and Enter dismissal transition do not leak to theft or Talk.
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    e.pendingComputer = "office";
    e.setback = {
      serial: (e.setback?.serial ?? 0) + 1,
      kicker: "YOU WAKE",
      title: "Carried home",
      text: "Someone put you on the ground. You wake ten hours later. You have a broken arm.",
      injury: "broken-arm",
    };
    r.emit();
  });
  const setback = page.locator(".collapse-notice");
  await expect(setback).toBeVisible();
  await expect(dialogueFloor).toBeHidden();
  await expect(page.locator(".computer")).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__uhs.engine.pendingComputer)).toBeUndefined();
  const setbackZ = await setback.evaluate((el) => Number(getComputedStyle(el).zIndex));
  expect(setbackZ).toBeGreaterThan(dialogueFloorZ);
  expect(setbackZ).toBeGreaterThan(plotFloorZ);
  if (shotDir) await page.screenshot({ path: `${shotDir}/desktop-setback-supersedes-modals.png`, animations: "disabled" });
  for (const code of ["KeyE", "KeyF", "KeyQ", "KeyD", "KeyX"]) await page.keyboard.press(code);
  await page.keyboard.press("Enter");
  await expect(setback).toBeHidden();
  await expect(dialogueFloor).toBeHidden();
  expect(await page.evaluate(({ basketId }) => (window as any).__uhs.engine.state.player.memories.includes(`property:${basketId}`), ids)).toBe(false);

  // 3b. SetbackCard supersedes an open PlotCard AND closes an open FishingGame cleanly via closeFishing(), keeping runtime.held === true.
  await page.evaluate(({ fisherId }) => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    e.cards = [{ kind: "speech", title: "fisher", text: "Stay back from the landing.", speaker: fisher.id }];
    r.emit();
  }, ids);
  await expect(plotFloor).toBeVisible();
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    r.openFishing(true);
    e.setback = {
      serial: (e.setback?.serial ?? 0) + 1,
      kicker: "YOU WAKE",
      title: "Carried home",
      text: "Someone put you on the ground. You wake ten hours later. You have a broken arm.",
      injury: "broken-arm",
    };
    r.emit();
  });
  await expect(setback).toBeVisible();
  await expect(plotFloor).toBeHidden();
  expect(await page.evaluate(() => ({
    held: (window as any).__uhs.held,
    fishing: (window as any).__uhs.fishing,
    headerInert: document.querySelector("header")?.hasAttribute("inert"),
    mainInert: document.querySelector("main")?.hasAttribute("inert"),
    fixed: getComputedStyle(document.querySelector(".collapse-notice")!).position === "fixed",
  }))).toEqual({ held: true, fishing: undefined, headerInert: true, mainInert: true, fixed: true });
  await page.keyboard.press("Escape");
  await expect(setback).toBeHidden();
  expect(await page.evaluate(() => (window as any).__uhs.held)).toBe(false);

  // 3c. INJURED SetbackCard swallows Escape/Enter/Space/Tab during pre-ready lockout and holds ambient clock.
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    e.setback = {
      serial: (e.setback?.serial ?? 0) + 1,
      kicker: "INJURED",
      title: "Broken arm",
      text: "Your arm snaps.",
      injury: "broken-arm",
    };
    r.emit();
  });
  await expect(setback).toBeVisible();
  const preReady = await page.evaluate(() => {
    const prevented = ["Escape", "Enter", " ", "Tab"].map((key) => {
      const ev = new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true });
      window.dispatchEvent(ev);
      return ev.defaultPrevented;
    });
    return {
      held: (window as any).__uhs.held,
      prevented,
      stillOpen: !!document.querySelector(".collapse-notice"),
    };
  });
  expect(preReady).toEqual({ held: true, prevented: [true, true, true, true], stillOpen: true });
  await expect(setback.getByRole("button", { name: "Carry on" })).toBeVisible({ timeout: 10000 });
  await page.keyboard.press("Escape");
  await expect(setback).toBeHidden();

  // 3d. SkillSky 900ms level-up timer survives intervening re-renders when unblocked.
  const hasPick = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    e.state.player.techniques = [];
    for (let i = 0; i < 20 && !e.pendingPicks().some((x: any) => x.skill === "hunting"); i++) {
      e.grantXp("hunting", 50);
    }
    r.emit();
    return e.pendingPicks().some((x: any) => x.skill === "hunting");
  });
  expect(hasPick).toBe(true);
  await page.waitForTimeout(150);
  await page.evaluate(() => { (window as any).__uhs.emit(); });
  await page.waitForTimeout(150);
  await page.evaluate(() => { (window as any).__uhs.emit(); });
  const skyDialog = page.locator('.vault[role="dialog"][aria-label="Skills"]');
  await expect(skyDialog).toBeVisible({ timeout: 4000 });
  await page.getByRole("button", { name: "Close skills" }).click();
  await expect(skyDialog).toBeHidden();

  // 4. Negative control: with modals closed, deliberate KeyE on owned baskets still executes Steal.
  await page.evaluate(({ fisherId, basketId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    const basket = s.objects.find((o: any) => o.id === basketId);
    fisher.pos = { ...s.player.pos, x: s.player.pos.x + 1 };
    basket.pos = { ...s.player.pos, y: s.player.pos.y + 1 };
    r.emit();
  }, ids);
  await page.locator(".game-container").focus();
  const trustBeforeSteal = await page.evaluate(({ fisherId }) => (window as any).__uhs.engine.state.actors.find((a: any) => a.id === fisherId).trust, ids);
  await page.keyboard.press("KeyE");
  const afterSteal = await page.evaluate(({ fisherId, basketId }) => {
    const r = (window as any).__uhs, s = r.engine.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    return { trust: fisher.trust, stolen: s.player.memories.includes(`property:${basketId}`) };
  }, ids);
  expect(afterSteal.trust).toBe(trustBeforeSteal - 8);
  expect(afterSteal.stolen).toBe(true);

  // 4b. PlotCard leaving state sets inert and blocks Enter/Tab on focused Answer button during the 180ms close transition.
  const clockBeforeLeave = await page.evaluate(({ fisherId }) => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    e.approacher = { id: fisherId, until: s.clock + 300, situation: "Waiting." };
    e.cards = [{ kind: "speech", title: "fisher", text: "Wait a moment.", speaker: fisherId }];
    r.emit();
    return s.clock;
  }, ids);
  await expect(floor).toBeVisible();
  const leavingGuard = await page.evaluate(async () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true }));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const el = document.querySelector(".plot-floor") as HTMLElement | null;
    if (!el) return { found: false, leaving: false, inert: false, enterPrevented: false, tabPrevented: false };
    const enterEv = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", bubbles: true, cancelable: true });
    const tabEv = new KeyboardEvent("keydown", { key: "Tab", code: "Tab", bubbles: true, cancelable: true });
    (document.activeElement ?? el).dispatchEvent(enterEv);
    (document.activeElement ?? el).dispatchEvent(tabEv);
    return {
      found: true,
      leaving: el.getAttribute("data-leaving") === "true",
      inert: el.hasAttribute("inert"),
      enterPrevented: enterEv.defaultPrevented,
      tabPrevented: tabEv.defaultPrevented,
    };
  });
  expect(leavingGuard).toEqual({ found: true, leaving: true, inert: true, enterPrevented: true, tabPrevented: true });
  await expect(floor).toBeHidden();
  await expect(dialogueFloor).toBeHidden();
  expect(await page.evaluate(() => (window as any).__uhs.engine.state.clock)).toBe(clockBeforeLeave);

  // 4c. EveningLedger ignores repeated Escape/Enter without leaking Escape to App.tsx.
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    e.state.evening = {
      day: (e.state.evening?.day ?? 0) + 1,
      chain: ["Fished by the jetty."],
      stock: [],
      regard: [],
      short: {},
      households: 1,
      tomorrow: { condition: "clear", label: "Clear", tempC: 20 },
    };
    r.emit();
  });
  const eveningEl = page.locator(".evening[data-modal='true']");
  await expect(eveningEl).toBeVisible();
  const eveningRepeat = await page.evaluate(() => {
    const ev = new KeyboardEvent("keydown", { key: "Escape", code: "Escape", repeat: true, bubbles: true, cancelable: true });
    document.body.dispatchEvent(ev);
    return { prevented: ev.defaultPrevented, stillOpen: !!document.querySelector(".evening") };
  });
  expect(eveningRepeat).toEqual({ prevented: true, stillOpen: true });
  await page.keyboard.press("Escape");
  if (await eveningEl.isVisible()) await page.keyboard.press("Escape");
  await expect(eveningEl).toBeHidden();

  // 4d. DeathCard renders in portal, clears open PlotCard/FishingGame, traps Tab, ignores Escape on card, and blocks repeat Enter.
  await page.evaluate(({ fisherId }) => {
    const r = (window as any).__uhs, e = r.engine;
    e.cards = [{ kind: "speech", title: "fisher", text: "Before death.", speaker: fisherId }];
    r.openFishing(true);
    r.emit();
  }, ids);
  await expect(page.locator(".fg-overlay")).toBeVisible();
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    e.state.player.dead = "a beating";
    e.state.player.health = 0;
    r.emit();
  });
  const deathCard = page.locator(".death-card[data-modal='true']");
  await expect(deathCard).toBeVisible();
  await expect(page.locator(".fg-overlay")).toBeHidden();
  await expect(floor).toBeHidden();
  expect(await page.evaluate(() => (window as any).__uhs.fishing)).toBeUndefined();
  if (!(await deathCard.evaluate((el) => el.classList.contains("stage-card")))) {
    await page.keyboard.press("Space");
  }
  await expect(deathCard).toHaveClass(/stage-card/);
  const deathGuards = await page.evaluate(() => {
    const rep = new KeyboardEvent("keydown", { key: "Enter", code: "Enter", repeat: true, bubbles: true, cancelable: true });
    document.activeElement!.dispatchEvent(rep);
    const esc = new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true });
    window.dispatchEvent(esc);
    const tab = new KeyboardEvent("keydown", { key: "Tab", code: "Tab", bubbles: true, cancelable: true });
    window.dispatchEvent(tab);
    return {
      repeatPrevented: rep.defaultPrevented,
      stillOpenAfterEsc: !!document.querySelector(".death-card"),
      focusInsideDeath: !!document.activeElement?.closest(".death-card"),
    };
  });
  expect(deathGuards).toEqual({ repeatPrevented: true, stillOpenAfterEsc: true, focusInsideDeath: true });
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    delete e.state.player.dead;
    e.state.player.health = 100;
    r.emit();
  });
  await expect(deathCard).toBeHidden();

  // 5. Replacing runtime.engine clears all active modals, PlotCard, DialogueModal, FishingGame, and runtime.held cleanly.
  await page.evaluate(({ fisherId }) => {
    const r = (window as any).__uhs, e = r.engine, s = e.state;
    const fisher = s.actors.find((a: any) => a.id === fisherId);
    e.cards = [{ kind: "speech", title: "fisher", text: "Before reload.", speaker: fisher.id }];
    r.openFishing(true);
    r.emit();
  }, ids);
  await expect.poll(() => page.evaluate(() => (window as any).__uhs.held)).toBe(true);
  await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    const next = new e.constructor(e.world, e.items, e.snapshot());
    next.cards = [];
    r.replace(next);
  });
  await expect.poll(() => page.evaluate(() => ({
    held: (window as any).__uhs.held,
    fishing: (window as any).__uhs.fishing,
    modals: document.querySelectorAll('[data-modal="true"], .dialogue-floor, .collapse-notice').length,
  }))).toEqual({ held: false, fishing: undefined, modals: 0 });
});
