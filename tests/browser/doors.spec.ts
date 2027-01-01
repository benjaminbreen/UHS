import { test, expect } from "@playwright/test";
import { captureErrors } from "../../scripts/capture/lib";

test("review captures fail on uncaught browser errors", async ({ page }) => {
  const assertHealthy = captureErrors(page);
  assertHealthy();
  await Promise.all([
    page.waitForEvent("pageerror"),
    page.evaluate(() => { setTimeout(() => { throw Error("capture regression"); }, 0); }),
  ]);
  expect(assertHealthy).toThrow("capture regression");
});

test("Diorama hands steering and picking to the prison and takes them back on release", async ({ page }) => {
  const healthy = captureErrors(page);
  await page.goto("/?start=A%20baker%20in%20York%2C%20England%2C%201380&seed=review&go=1&style=diorama&ui=classic");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  const model = page.locator(".diorama-canvas"), pixels = page.locator(".game-container canvas[data-ready]");
  const bearing = () => page.evaluate(() => (window as any).uhsGame.scene.getScene("world").bearing);
  const pos = () => page.evaluate(() => (window as any).__uhs.engine.state.player.pos);
  await expect(model).toHaveAttribute("data-presented", "true", { timeout: 60000 });
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.stop(); r.ambientRate = 0; r.engine.cards = []; r.engine.state.plot = undefined;
  });
  await page.locator(".game-container").focus();
  await page.keyboard.press("z");
  await page.keyboard.press("z");
  await expect.poll(bearing).toBeCloseTo(2);
  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.engine.arrest("review", 1);
    // The bed is immediately north of the starting tile.
    r.command({ type: "move", dx: 0, dy: 1 });
  });
  await expect(model).toBeHidden();
  await expect(pixels).toHaveAttribute("data-presented", "true");
  await expect(pixels).toHaveCSS("opacity", "1");
  await expect(page.locator(".diorama-control:visible")).toHaveCount(0);
  expect(await bearing()).toBe(0);
  const cell = await pos();
  expect(cell.space).toMatch(/^prison:/);
  await page.keyboard.down("ArrowUp");
  await expect.poll(async () => (await pos()).y).toBeLessThan(cell.y);
  await page.keyboard.up("ArrowUp");
  expect((await pos()).x).toBe(cell.x);
  const click = await pixels.evaluate((canvas, { x, y }) => {
    const c = (window as any).uhsGame.scene.getScene("world").cameras.main, b = canvas.getBoundingClientRect();
    return { x: b.x + (x * 16 + 8 - c.worldView.x) * c.zoom, y: b.y + (y * 16 + 8 - c.worldView.y) * c.zoom };
  }, cell);
  await page.mouse.click(click.x, click.y);
  await expect.poll(pos).toEqual(cell);

  await page.evaluate(() => {
    const r = (window as any).__uhs;
    r.engine.serveSentence(); r.touch();
  });
  await expect(model).toHaveAttribute("data-presented", "true", { timeout: 30000 });
  await expect(page.getByRole("button", { name: "Turn the camera left" })).toBeVisible();
  await expect.poll(bearing).toBeCloseTo(2);
  await page.keyboard.press("c");
  await expect.poll(bearing).toBeCloseTo(1);
  await model.evaluate((canvas: HTMLCanvasElement) => canvas.getContext("webgl2")!.getExtension("WEBGL_lose_context")!.loseContext());
  await expect(model).toHaveCount(0);
  await expect(pixels).toHaveCSS("opacity", "1");
  expect(await bearing()).toBe(0);
  healthy();
});

/** The approach cell for a door, the way src/core/doors.ts computes it. */
const APPROACH = `(place, d) => {
  const dx = d.pos.x - (place.x + (place.w - 1) / 2),
    dy = d.pos.y - (place.y + (place.h - 1) / 2);
  return Math.abs(dx) > Math.abs(dy)
    ? { x: d.pos.x + Math.sign(dx), y: d.pos.y }
    : { x: d.pos.x, y: d.pos.y + Math.sign(dy) };
}`;

test("a door is solid until it is opened, and the leaf follows it", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=doors-regression");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  const canvas = page.locator(".game-container canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 120_000,
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // The player's own household: its door must answer them.
  const door = await page.evaluate(() => {
    const r = (window as any).__uhs,
      e = r.engine,
      p = e.state.player;
    const place = e.world.places.find((q: any) => {
      const d = e.doorOf(q.id);
      return (
        d &&
        !d.open &&
        e.doorVerdict(q, "player") === "open"
      );
    });
    if (!place) throw Error("No door the player may open");
    const d = e.doorOf(place.id);
    // Stand outside the door itself, which is not always the lot's entrance.
    const dx = d.pos.x - (place.x + (place.w - 1) / 2),
      dy = d.pos.y - (place.y + (place.h - 1) / 2);
    p.pos =
      Math.abs(dx) > Math.abs(dy)
        ? { x: d.pos.x + Math.sign(dx), y: d.pos.y, space: "outside" }
        : { x: d.pos.x, y: d.pos.y + Math.sign(dy), space: "outside" };
    // Face the wall the door is in.
    p.direction =
      d.pos.y < p.pos.y ? 0 : d.pos.x > p.pos.x ? 1 : d.pos.y > p.pos.y ? 2 : 3;
    // Talk outranks the door; keep this fixture's approach clear of neighbours.
    e.state.actors = e.state.actors.filter((a: any) =>
      a.pos.space !== "outside" || Math.max(Math.abs(a.pos.x - p.pos.x), Math.abs(a.pos.y - p.pos.y)) > 3);
    r.emit();
    return { id: d.id, place: place.id, x: d.pos.x, y: d.pos.y };
  });
  await expect
    .poll(() => canvas.getAttribute("data-doors"), { timeout: 20_000 })
    .toMatch(/\/[1-9]/);

  // Shut, it is a wall.
  expect(
    await page.evaluate(
      (d) => (window as any).__uhs.engine.blocked(d.x, d.y, "outside"),
      door,
    ),
  ).toBe(true);
  expect(
    await page.evaluate(() => (window as any).__uhs.verbs().primary.label),
  ).toMatch(/Open the door/);
  await page.locator(".game-container").focus();
  await page.keyboard.press("KeyF");
  await expect.poll(() => page.evaluate((place) => {
    const view = (window as any).uhsGame.scene.getScene("world").doors.get(place);
    return { open: (window as any).__uhs.engine.doorOf(place)?.open, openness: view?.openness };
  }, door.place)).toEqual({ open: true, openness: 1 });
  expect(
    await page.evaluate(
      (d) => (window as any).__uhs.engine.blocked(d.x, d.y, "outside"),
      door,
    ),
  ).toBe(false);
  // And the open door is now the way in.
  expect(
    await page.evaluate(() => (window as any).__uhs.verbs().primary.label),
  ).toMatch(/Enter|Climb/i);
  expect(errors).toEqual([]);
});

test("knocking runs, and an open door is walked through", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=doors-regression");
  await page.getByRole("button", { name: "Begin", exact: true }).click();
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  const canvas = page.locator(".game-container canvas");
  await expect(canvas).toHaveAttribute("data-ready", "true", {
    timeout: 120_000,
  });

  // Knocking has to survive the command schema, not just the engine.
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const knocked = await page.evaluate((APPROACH) => {
    const r = (window as any).__uhs,
      e = r.engine;
    const place = e.world.places.find(
      (q: any) => e.doorOf(q.id) && !e.doorOf(q.id).open,
    ) ?? e.world.places.find((q: any) => e.doorOf(q.id));
    if (!place) throw Error("No door in the test world");
    const d = e.doorOf(place.id);
    d.open = false;
    const at = eval(APPROACH)(place, d);
    e.state.player.pos = { ...at, space: "outside" };
    r.emit();
    const label = r.doorVerb()?.label ?? "";
    const before = e.state.events.length;
    // Through the session, so the command schema is exercised too.
    r.command(r.doorVerb()!.command);
    return {
      label,
      notice: r.notice,
      said: e.state.events.slice(before).map((v: any) => v.text),
    };
  }, APPROACH);
  expect(knocked.label).toMatch(/Knock at|Open the door/);
  expect(knocked.notice).not.toMatch(/not supported/);
  expect(knocked.said.join(" ")).toMatch(
    /Nobody answers|opens the door|go away|daylight|You open the door/,
  );

  // An open door is a way in: walk onto it and you are inside.
  const inside = await page.evaluate((APPROACH) => {
    const r = (window as any).__uhs,
      e = r.engine;
    const place = e.world.places.find((q: any) => e.doorOf(q.id)?.open);
    if (!place) throw Error("No door stands open");
    const d = e.doorOf(place.id);
    const at = eval(APPROACH)(place, d);
    e.state.player.pos = { ...at, space: "outside" };
    r.command({ type: "move", dx: d.pos.x - at.x, dy: d.pos.y - at.y });
    const space = e.state.player.pos.space;
    return { space, place: place.id };
  }, APPROACH);
  expect(inside.space).toBe(inside.place);
  await expect.poll(() => page.evaluate(() => {
    const scene = (window as any).uhsGame.scene.getScene("world");
    return scene.roomView?.space === (window as any).__uhs.engine.state.player.pos.space && !scene.fadingOut;
  })).toBe(true);
  const back = await page.evaluate(() => {
    const r = (window as any).__uhs, e = r.engine;
    const scene = (window as any).uhsGame.scene.getScene("world");
    const camera = scene.cameras.main;
    const bounds = camera.getBounds();
    // Movement redraws must keep the room's centered bounds between frames.
    const p = e.state.player.pos;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) {
      if (e.blocked(p.x + dx, p.y + dy, p.space)) continue;
      r.command({ type: "move", dx, dy });
      scene.draw();
      const current = camera.getBounds();
      if (!camera.useBounds || current.x !== bounds.x || current.y !== bounds.y || current.width !== bounds.width || current.height !== bounds.height)
        throw Error("Interior movement reset the centered camera bounds");
      r.command({ type: "move", dx: -dx, dy: -dy });
      break;
    }
    // And back out through the exit every interior is built with.
    const exit = e.state.objects.find(
      (o: any) => o.kind === "exit" && o.pos.space === e.state.player.pos.space,
    );
    const at = e.state.player.pos;
    if (exit)
      r.command({ type: "move", dx: exit.pos.x - at.x, dy: exit.pos.y - at.y });
    return e.state.player.pos.space;
  });
  expect(back).toBe("outside");
  expect(errors).toEqual([]);
});

test.describe("private visits", () => {
  test.use({ hasTouch: true });
  test("walking, Find and touch stop outside until an invited visitor chooses Enter", async ({ page }) => {
    test.setTimeout(270000);
    await page.goto("/?start=Housewife%20in%20Kochi%20360%20CE&seed=kochi-751&go=1");
    await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
    await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
    const host = await page.evaluate(() => {
      const r = (window as any).__uhs, e = r.engine, s = e.state, p = s.player;
      r.stop(); r.ambientRate = 0; e.cards = []; s.plot = undefined;
      const h = s.households.find((h: any) => {
        if (!h.residence || h.members.includes(p.id)) return false;
        const b = e.world.place(h.residence), door = e.doorOf(h.residence);
        return b?.access === "household" && b.door && door && h.members.includes(b.owner) &&
          !e.playerBlocked(door.pos.x, door.pos.y + 1, "outside");
      });
      const b = e.world.place(h.residence), door = e.doorOf(b.id);
      const actor = s.actors.find((a: any) => a.id === b.owner);
      door.open = true;
      p.pos = { ...door.pos, y: door.pos.y + 1 }; p.direction = 0;
      for (const a of s.actors) {
        if (h.members.includes(a.id)) { a.trust = 1; a.relations = []; }
        if (a.pos.space === "outside" && Math.hypot(a.pos.x - p.pos.x, a.pos.y - p.pos.y) < 4)
          a.pos = { ...p.pos, y: p.pos.y + 6 };
      }
      actor.pos = { ...e.interiorOf(b.id).entry, space: b.id };
      actor.activity = "At home"; actor.offRoutine = true;
      const dormant = e.world.dormant?.bind(e.world);
      e.world.dormant = (id: string) => id === actor.id || !!dormant?.(id);
      s.clock = 10 * 3600;
      r.resumeAmbient(); r.emit();
      return { name: actor.name, id: actor.id, home: b.id, from: p.pos };
    });
    const dialog = page.getByRole("dialog", { name: `${host.name}’s home` });
    const pos = () => page.evaluate(() => (window as any).__uhs.engine.state.player.pos);
    await page.locator(".game-container").focus();
    await page.keyboard.down("ArrowUp");
    await expect(dialog).toBeVisible({ timeout: 15000 });
    await expect(dialog.getByText("Leave", { exact: true })).toBeFocused();
    await page.keyboard.press("i");
    await page.keyboard.press("Control+Digit1");
    await page.keyboard.press("Control+Digit3");
    await expect(dialog).toBeVisible();
    await page.screenshot({ path: "artifacts/visit-desktop.png" });
    await page.keyboard.press("Escape");
    await page.keyboard.down("ArrowUp");
    await page.keyboard.up("ArrowUp");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(await pos()).toEqual(host.from);
    await page.keyboard.press("f");
    await dialog.getByText("Go in uninvited").dblclick();
    await expect(dialog.getByText("Go in anyway")).toBeVisible();
    await expect(dialog.getByText("Cancel")).toBeFocused();
    await dialog.getByText("Cancel").click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // Live outdoor dialogue must not resurface when a private visit opens and is dismissed.
    const otherId = await page.evaluate(host => {
      const r = (window as any).__uhs, e = r.engine, s = e.state, p = s.player;
      const h = s.households.find((x: any) => x.residence === host.home);
      const other = s.actors.find((a: any) => a.kind === "human" && a.id !== host.id && !h?.members.includes(a.id) && !a.dead);
      const spot = [{ x: p.pos.x + 1, y: p.pos.y }, { x: p.pos.x - 1, y: p.pos.y }, { x: p.pos.x, y: p.pos.y + 1 }]
        .find(pt => !e.blocked(pt.x, pt.y, "outside")) ?? { x: p.pos.x + 1, y: p.pos.y };
      Object.assign(other, { pos: { ...spot, space: "outside" }, offRoutine: true, terror: undefined });
      r.emit();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "q", bubbles: true }));
      return other.id;
    }, host);
    await expect(page.getByRole("dialog", { name: /^Conversation with / })).toBeVisible();
    await page.evaluate(host => {
      const r = (window as any).__uhs;
      r.command({ type: "interact", target: host.home, action: "enter" });
    }, host);
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.evaluate(({ otherId, from }) => {
      const r = (window as any).__uhs;
      const other = r.engine.state.actors.find((a: any) => a.id === otherId);
      if (other) other.pos = { ...from, y: from.y + 6 };
      r.emit();
    }, { otherId, from: host.from });
    await page.evaluate(host => {
      const r = (window as any).__uhs, s = r.engine.state;
      const another = s.actors.find((a: any) => a.kind === "human" && a.id !== host.id);
      another.name = host.name;
      s.lifeAim = { id: "kin", text: "Keep in touch.", subjects: [another.id, host.id], step: { type: "talk", actor: host.id, text: `Speak with ${host.name}.`, done: false } };
      r.emit();
    }, host);
    await page.getByRole("button", { name: "Today", exact: true }).click();
    await page.locator(".aim-action").filter({ hasText: `Find ${host.name}` }).click();
    await expect(dialog).toBeVisible();
    expect(await page.evaluate(() => (window as any).__uhs.engine.state.lifeAim.step.done)).toBe(false);
    expect(await page.evaluate(() => (window as any).__uhs.running)).toBe(false);
    await dialog.getByText("Leave", { exact: true }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    const stick = page.getByLabel("Movement joystick");
    await expect(stick).toBeVisible();
    const box = (await stick.boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 36);
    await expect(dialog).toBeVisible();
    await page.mouse.up();
    await dialog.getByText("Leave", { exact: true }).tap();
    await page.locator(".touch-primary[data-kind=door]").tap();
    await expect(dialog).toBeVisible();
    const headerBox = (await dialog.locator(".visit-header h2").boundingBox())!;
    const closeBox = (await dialog.locator(".close-modal").boundingBox())!;
    expect(headerBox.x + headerBox.width).toBeLessThanOrEqual(closeBox.x + 1);
    await page.screenshot({ path: "artifacts/visit-phone.png" });
    await dialog.locator(".visit-ask").tap();
    expect(await page.evaluate(id => {
      const r = (window as any).__uhs, a = r.engine.state.actors.find((a: any) => a.id === id);
      const aim = r.aimAction();
      return { invited: r.visit?.invited, activity: a.activity, space: a.pos.space, aimVerb: aim?.verb, aimId: aim?.person?.id, aimDone: aim?.step.done };
    }, host.id)).toMatchObject({ invited: true, aimVerb: "talk", aimId: host.id, aimDone: false });
    await expect(dialog.getByText(/Come in,/)).toBeVisible();
    await page.screenshot({ path: "artifacts/visit-answer.png" });
    expect(await pos()).toEqual(host.from);
    await dialog.getByRole("button", { name: "Enter", exact: true }).tap();
    await expect.poll(pos).toMatchObject({ space: host.home });
    await expect(dialog).toBeHidden();
  });
});
