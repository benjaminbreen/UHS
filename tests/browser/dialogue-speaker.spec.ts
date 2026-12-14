import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});

test("conversation keeps the player's words under their name while waiting, on retry, and in history", async ({ page }) => {
  let answer!: () => void;
  const reply = new Promise<void>((resolve) => { answer = resolve; });
  let whereAttempts = 0;
  await page.route("**/api/dialogue", async (route) => {
    const user: string = route.request().postDataJSON().user;
    if (user.includes("Player says: Where?")) {
      if (++whereAttempts === 1) return route.fulfill({ status: 503, json: { error: "Offline" } });
      return route.fulfill({ json: { text: "By the pier.", action: "points toward the river", original: "Gang-ga-e.", language: "Korean", regard: 0 } });
    }
    const answering = user.includes("Player says: When?");
    if (answering) await reply;
    await route.fulfill({ json: { text: answering ? "At dawn." : "Meet me here.", regard: 0 } });
  });
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=world-mobile-polish&go=1");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect(page.locator(".plot-card")).toBeHidden();
  const { player, npc } = await page.evaluate(() => {
    const r = (window as any).__uhs, state = r.engine.state;
    r.stop();
    r.ambientRate = 0;
    r.engine.cards = [];
    state.plot = undefined;
    const actor = state.actors.find((a: any) => a.kind === "human" && !a.dead && a.age >= 18);
    actor.pos = { ...state.player.pos };
    actor.memories = ["spoke:0:earlier remark"];
    state.player.name = "Kalyanavarman Parameshwaravarman";
    r.engine.allyCall = actor.id;
    r.emit();
    return { player: state.player.name, npc: actor.name };
  });
  const input = page.getByRole("textbox", { name: "Your response" });
  await expect(page.locator(".dialogue-last")).toHaveText(`Last time ${player} said “earlier remark”`);
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toHaveText("Meet me here.");
  await input.fill("When?");
  await input.press("Enter");
  await expect(page.locator(".dialogue-thinking")).toContainText(npc);
  await expect(page.locator(".dialogue-line.player")).toHaveText(`${player}: When?`);
  await expect(page.locator(".dialogue-line.npc")).toHaveCount(0);
  expect(await page.locator(".dialogue-history").evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  answer();
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toHaveText(`${npc}: At dawn.`);
  await expect(page.locator(".dialogue-line")).toHaveText([`${player}: When?`, `${npc}: At dawn.`]);
  await expect(input).toBeFocused();
  await input.fill("Where?");
  await input.press("Enter");
  await expect(page.locator(".dialogue-error")).toContainText("Offline");
  await expect(page.locator(".dialogue-line.player")).toHaveText([`${player}: Where?`]);
  await page.getByRole("button", { name: "Try again" }).click();
  const recovered = page.locator(".dialogue-line.npc:not([data-typing])");
  await expect(recovered).toContainText("Gang-ga-e.");
  await expect(page.locator(".dialogue-line.player")).toHaveText([`${player}: Where?`]);
  expect(await recovered.evaluate((el, name) => {
    const action = el.querySelector(".dialogue-action");
    const label = el.querySelector("strong");
    const spans = Array.from(el.querySelectorAll(".dialogue-glossed > span"), (s) => s.textContent);
    return !!action && !!label && Boolean(action.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING)
      && spans.length === 2 && spans[0] === `${name}: Gang-ga-e.` && spans[1] === `${name}: By the pier.`;
  }, npc)).toBe(true);
  await page.getByRole("button", { name: "Show the whole conversation" }).click();
  await expect(page.locator(".dialogue-line")).toHaveCount(5);
  await expect(page.locator(".dialogue-line").nth(0)).toHaveText(`${npc}: Meet me here.`);
  await expect(page.locator(".dialogue-line").nth(1)).toHaveText(`${player}: When?`);
  await expect(page.locator(".dialogue-line").nth(2)).toHaveText(`${npc}: At dawn.`);
  await expect(page.locator(".dialogue-line").nth(3)).toHaveText(`${player}: Where?`);
  await expect(page.locator(".dialogue-line").nth(4)).toContainText(`${npc}: By the pier.`);
});

test.describe("desktop conversation panel", () => {
  test.use({
    viewport: { width: 1280, height: 800 },
    hasTouch: false,
    isMobile: false,
  });

  test("desktop conversation panel keeps long turns readable, history scrollable, and input focused without key leaks", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const shotDir = process.env.UHS_DIALOGUE_SHOT_DIR;
  let answer!: () => void;
  let onHeld!: () => void;
  let heldReady = Promise.resolve();
  let holdReply = false;
  let turnRequests = 0;
  const armHold = () => {
    holdReply = true;
    heldReady = new Promise<void>((resolve) => { onHeld = resolve; });
  };
  const longReply = [
    "Listen closely, because I will not say it twice before the tide turns.",
    "The salt barges came in late past the sandbar, and the customs clerk took two baskets off the top before anyone even lit a lantern.",
    "If you want your share before dusk, go down to the lower landing, speak to the factor with the scarred cheek, and keep your voice low when the bailiff walks past the warehouse door.",
    "Bring a dry sack, count the weight yourself, and do not sign his tally until the copper is sitting in your own palm.",
  ].join(" ");
  await page.route("**/api/dialogue", async (route) => {
    const user: string = route.request().postDataJSON().user;
    if (user.includes("Player says:")) {
      turnRequests++;
      if (holdReply) {
        holdReply = false;
        const wait = new Promise<void>((resolve) => { answer = resolve; });
        onHeld();
        await wait;
      }
      try {
        if (user.includes("Player says: Tell me everything.")) {
          return await route.fulfill({ json: { text: longReply, action: "sets the ledger down and leans forward across the counter", regard: 0 } });
        }
        return await route.fulfill({ json: { text: "Keep your eyes open near the south gate and ask for the ferryman.", action: "glances toward the door", regard: 0 } });
      } catch { return; }
    }
    return route.fulfill({ json: { text: "What brings you here at this hour?", regard: 0 } });
  });
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=world-mobile-polish&go=1");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect(page.locator(".plot-card")).toBeHidden();
  const actorName = await page.evaluate(() => {
    const r = (window as any).__uhs, state = r.engine.state;
    r.stop();
    r.ambientRate = 0;
    r.engine.cards = [];
    state.plot = undefined;
    const actor = state.actors.find((a: any) => a.kind === "human" && !a.dead && a.age >= 18);
    actor.pos = { ...state.player.pos };
    r.engine.allyCall = actor.id;
    r.emit();
    return actor.name as string;
  });

  const dialog = page.locator(".dialogue-speech");
  const input = page.getByRole("textbox", { name: "Your response" });
  const historyBox = page.locator(".dialogue-history");
  const foot = page.locator(".dialogue-foot");

  await expect(dialog).toHaveAttribute("data-modal", "true");
  await expect(foot).toBeVisible();
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toHaveText("What brings you here at this hour?");
  await expect(input).toBeFocused();

  // Verify the life-story book badge stays tucked on the portrait rather than floating at the bottom.
  const badgeCheck = await page.evaluate(() => {
    const portrait = document.querySelector(".dialogue-portrait")?.getBoundingClientRect();
    const badge = document.querySelector(".dialogue-life > svg")?.getBoundingClientRect();
    return !!portrait && !!badge && badge.bottom <= portrait.bottom + 2 && badge.top >= portrait.top - 2;
  });
  expect(badgeCheck).toBe(true);

  // Hold reply in-flight to verify focus continuity, zero key leakage into WorldScene, and double-submit guard.
  armHold();
  const snapshotWorld = () => page.evaluate(() => {
    const r = (window as any).__uhs, s = r.engine.state;
    return {
      x: s.player.pos.x,
      y: s.player.pos.y,
      clock: s.clock,
      zoom: r.zoom,
      events: s.events.length,
      otherDialogs: document.querySelectorAll('[role="dialog"]:not(.dialogue-speech)').length,
    };
  });
  const primaryShortcuts = ["w", "ArrowRight", " ", "x", "f", "e", "i", "m", "q"];
  const allShortcutSpecs: [string, string][] = [
    ["w", "KeyW"], ["a", "KeyA"], ["s", "KeyS"], ["d", "KeyD"],
    ["ArrowUp", "ArrowUp"], ["ArrowDown", "ArrowDown"], ["ArrowLeft", "ArrowLeft"], ["ArrowRight", "ArrowRight"],
    [" ", "Space"], ["x", "KeyX"], ["f", "KeyF"], ["e", "KeyE"],
    ["q", "KeyQ"], ["i", "KeyI"], ["m", "KeyM"], ["n", "KeyN"],
    ["r", "KeyR"], ["t", "KeyT"], ["b", "KeyB"], ["g", "KeyG"],
    ["l", "KeyL"], ["k", "KeyK"], ["+", "Equal"], ["-", "Minus"], ["0", "Digit0"],
  ];
  const fireAllShortcuts = async () => {
    for (const key of primaryShortcuts) await page.keyboard.press(key);
    await page.evaluate((specs) => {
      const target = document.activeElement ?? document.body;
      for (const [key, code] of specs) {
        target.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true }));
        target.dispatchEvent(new KeyboardEvent("keyup", { key, code, bubbles: true, cancelable: true }));
      }
    }, allShortcutSpecs);
  };
  // Verify idle modal owns input: none of the 25 gameplay shortcuts leak when dialog has focus.
  const beforeIdle = await snapshotWorld();
  await dialog.focus();
  await fireAllShortcuts();
  expect(await snapshotWorld()).toEqual(beforeIdle);
  await expect(dialog).toBeVisible();

  // Hold reply in-flight to verify focus continuity, zero shortcut leakage while busy, and double-submit guard.
  const beforeBusy = await snapshotWorld();
  await input.fill("Tell me everything.");
  await input.press("Enter");
  // Second immediate Enter while busy must not trigger a duplicate request.
  await input.press("Enter");
  await heldReady;
  await expect(page.locator(".dialogue-thinking")).toContainText(actorName);
  await expect(input).toHaveAttribute("readonly", "");
  await expect(input).toBeFocused();

  await fireAllShortcuts();
  await expect(input).toBeFocused();
  await expect(input).toHaveValue("");
  expect(await snapshotWorld()).toEqual(beforeBusy);
  expect(turnRequests).toBe(1);

  answer();
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("sitting in your own palm.");
  await expect(input).toBeFocused();
  await expect(input).not.toHaveAttribute("readonly", "");
  if (shotDir) await page.screenshot({ path: `${shotDir}/desktop-long-reply.png`, animations: "disabled" });

  // Add two more exchanges and open full scrollable history above the pinned footer.
  for (const msg of ["Who else saw the clerk?", "Should I bring help?"]) {
    await input.fill(msg);
    await input.press("Enter");
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("ferryman.");
  }
  await page.getByRole("button", { name: "Show the whole conversation" }).click();
  await expect(historyBox).toHaveClass(/is-full/);
  await expect(page.locator(".dialogue-line")).toHaveCount(7);

  // Verify pinned footer stays below history inside the viewport, with no Send-button overlap from the choice hand.
  const layout = await page.evaluate(() => {
    const dlg = document.querySelector(".dialogue-speech")!.getBoundingClientRect();
    const hist = document.querySelector(".dialogue-history")!.getBoundingClientRect();
    const ft = document.querySelector(".dialogue-foot")!.getBoundingClientRect();
    const send = document.querySelector(".dialogue-input button")!.getBoundingClientRect();
    const hand = document.querySelector(".dialogue-foot .plot-hand")?.getBoundingClientRect();
    return {
      dlgTop: dlg.top,
      dlgBottom: dlg.bottom,
      vh: window.innerHeight,
      histBottom: hist.bottom,
      footTop: ft.top,
      footBottom: ft.bottom,
      noHorizOverflow: document.querySelector(".dialogue-history")!.scrollWidth <= document.querySelector(".dialogue-history")!.clientWidth + 1,
      handClearOfSend: !hand || hand.left >= send.right - 1 || hand.top >= send.bottom - 1,
    };
  });
  expect(layout.dlgTop).toBeGreaterThanOrEqual(0);
  expect(layout.dlgBottom).toBeLessThanOrEqual(layout.vh + 1);
  expect(layout.footTop).toBeGreaterThanOrEqual(layout.histBottom - 1);
  expect(layout.footBottom).toBeLessThanOrEqual(layout.vh + 1);
  expect(layout.noHorizOverflow).toBe(true);
  expect(layout.handClearOfSend).toBe(true);
  if (shotDir) await page.screenshot({ path: `${shotDir}/desktop-history.png`, animations: "disabled" });

  // Dismissal transition while an async reply is in flight must abort cleanly with zero leaked state/clock change.
  armHold();
  const beforeDismiss = await snapshotWorld();
  await input.fill("One more question before I go.");
  await input.press("Enter");
  await heldReady;
  await expect(input).toHaveAttribute("readonly", "");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  answer();
  await page.waitForTimeout(150);
  expect(await snapshotWorld()).toEqual(beforeDismiss);
  });
});

test("phone conversation keeps reply pinned above virtual keyboard and transitions cleanly back to an active plot", async ({ page, browserName }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const shotDir = process.env.UHS_DIALOGUE_SHOT_DIR;
  let turnRequests = 0;
  let answer!: () => void;
  let onHeld!: () => void;
  let heldReady = Promise.resolve();
  let hold = false;
  const longNpcLine = [
    "You have come all this way down the wet road, so hear the full account before you choose.",
    "Three households owe timber to the bridge warden before the rain swells the creek tonight.",
    "My brother already hauled two beams to the bank, yet the carter wants silver in advance or he leaves the rest in the mud.",
  ].join(" ");
  await page.route("**/api/dialogue", async (route) => {
    const user: string = route.request().postDataJSON().user;
    if (user.includes("Player says:")) {
      turnRequests++;
      if (hold) {
        hold = false;
        const wait = new Promise<void>((resolve) => { answer = resolve; });
        onHeld();
        await wait;
      }
      try {
        return await route.fulfill({ json: { text: longNpcLine, action: "wipes rain from his sleeve", regard: 0 } });
      } catch { return; }
    }
    return route.fulfill({ json: { text: "Wait — before you go back to that matter.", regard: 0 } });
  });
  await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=world-mobile-polish&go=1");
  await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
  await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
  await expect(page.locator(".plot-card")).toBeHidden();

  // Stage an active plot card with an approaching speaker who can be answered into conversation.
  const { player, actorId } = await page.evaluate(() => {
    const r = (window as any).__uhs, state = r.engine.state;
    r.stop();
    r.ambientRate = 0;
    const actor = state.actors.find((a: any) => a.kind === "human" && !a.dead && a.age >= 18);
    actor.pos = { ...state.player.pos };
    actor.memories = ["spoke:0:I will settle the account before dusk"];
    state.player.name = "Kalyanavarman Parameshwaravarman";
    r.engine.cards = [{
      kind: "speech",
      title: "The bridge timber",
      text: "The warden waits on word before nightfall.",
      speaker: actor.id,
    }];
    r.emit();
    return { player: state.player.name as string, actorId: actor.id as string };
  });

  // Active plot card is mounted on screen; open conversation while plot card remains active underneath.
  await expect(page.locator(".plot-floor:not(.dialogue-floor)")).toBeVisible();
  await page.evaluate((id) => {
    const r = (window as any).__uhs;
    r.engine.allyCall = id;
    r.emit();
  }, actorId);

  const floor = page.locator(".dialogue-floor");
  const input = page.getByRole("textbox", { name: "Your response" });
  const closeBtn = page.getByRole("button", { name: "Close conversation" });

  await expect(floor).toBeVisible();
  // p.dialogue-last must wrap cleanly without ellipsis-hiding the remembered quote on 390px screens.
  const lastWrap = await page.locator(".dialogue-last").evaluate((el) => {
    const cs = getComputedStyle(el);
    return {
      text: el.textContent ?? "",
      whiteSpace: cs.whiteSpace,
      noOverflow: el.scrollWidth <= el.clientWidth + 1,
    };
  });
  expect(lastWrap.text).toBe(`Last time ${player} said “I will settle the account before dusk”`);
  expect(lastWrap.whiteSpace).not.toBe("nowrap");
  expect(lastWrap.noOverflow).toBe(true);
  if (shotDir) await page.screenshot({ path: `${shotDir}/phone-${browserName}-resting.png`, animations: "disabled" });

  // Summon simulated mobile virtual keyboard (390x420 visual viewport at offsetTop=80).
  await input.focus();
  await page.evaluate(() => {
    const vv = window.visualViewport!;
    Object.defineProperty(vv, "height", { configurable: true, get: () => 420 });
    Object.defineProperty(vv, "offsetTop", { configurable: true, get: () => 80 });
    vv.dispatchEvent(new Event("resize"));
    vv.dispatchEvent(new Event("scroll"));
  });
  await expect(floor).toHaveAttribute("data-keyboard", "true");

  // Submit a long-reply turn while virtual keyboard is open; guard against double submit & key leakage.
  hold = true;
  heldReady = new Promise<void>((resolve) => { onHeld = resolve; });
  await input.fill("What happened at the bridge?");
  await input.press("Enter");
  await input.press("Enter");
  await heldReady;
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("readonly", "");
  expect(turnRequests).toBe(1);
  answer();
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("leaves the rest in the mud.");
  await expect(input).toBeFocused();

  // Verify the entire panel, close button, scrolling history, and pinned reply input fit within [80, 500].
  const kbBoxes = await page.evaluate(() => {
    const dlg = document.querySelector(".dialogue-speech")!.getBoundingClientRect();
    const hist = document.querySelector(".dialogue-history")!.getBoundingClientRect();
    const inp = document.querySelector(".dialogue-input input")!.getBoundingClientRect();
    const close = document.querySelector('button[aria-label="Close conversation"]')!.getBoundingClientRect();
    const hEl = document.querySelector(".dialogue-history")!;
    return {
      dlgTop: dlg.top,
      dlgBottom: dlg.bottom,
      histHeight: hist.height,
      histScrollable: hEl.scrollHeight >= hEl.clientHeight,
      histNoHorizOverflow: hEl.scrollWidth <= hEl.clientWidth + 1,
      inpTop: inp.top,
      inpBottom: inp.bottom,
      closeTop: close.top,
      closeBottom: close.bottom,
    };
  });
  expect(kbBoxes.dlgTop).toBeGreaterThanOrEqual(79);
  expect(kbBoxes.dlgBottom).toBeLessThanOrEqual(501);
  expect(kbBoxes.closeTop).toBeGreaterThanOrEqual(79);
  expect(kbBoxes.inpBottom).toBeLessThanOrEqual(501);
  expect(kbBoxes.histHeight).toBeGreaterThan(60);
  expect(kbBoxes.histNoHorizOverflow).toBe(true);
  if (shotDir) await page.screenshot({ path: `${shotDir}/phone-${browserName}-keyboard.png`, animations: "disabled" });

  // Open full history while keyboard is still up and verify smooth scroll + pinned footer.
  await page.getByRole("button", { name: "Show the whole conversation" }).click();
  await expect(page.locator(".dialogue-history.is-full")).toBeVisible();
  const fullKbBoxes = await page.evaluate(() => {
    const dlg = document.querySelector(".dialogue-speech")!.getBoundingClientRect();
    const inp = document.querySelector(".dialogue-input input")!.getBoundingClientRect();
    const hEl = document.querySelector(".dialogue-history")!;
    return { dlgTop: dlg.top, dlgBottom: dlg.bottom, inpBottom: inp.bottom, scrollH: hEl.scrollHeight, clientH: hEl.clientHeight };
  });
  expect(fullKbBoxes.dlgTop).toBeGreaterThanOrEqual(79);
  expect(fullKbBoxes.dlgBottom).toBeLessThanOrEqual(501);
  expect(fullKbBoxes.inpBottom).toBeLessThanOrEqual(501);

  // Dismiss mobile virtual keyboard and verify panel restores cleanly without stealing focus back.
  await input.blur();
  await page.evaluate(() => {
    delete (window.visualViewport as any).height;
    delete (window.visualViewport as any).offsetTop;
    window.visualViewport!.dispatchEvent(new Event("resize"));
  });
  await expect(floor).not.toHaveAttribute("data-keyboard", "true");
  await expect(input).not.toBeFocused();
  if (shotDir) await page.screenshot({ path: `${shotDir}/phone-${browserName}-history.png`, animations: "disabled" });

  // Close conversation and verify return to the active plot card with no extra clock advance.
  const clockBeforeClose = await page.evaluate(() => (window as any).__uhs.engine.state.clock);
  await closeBtn.click();
  await expect(floor).toBeHidden();
  await expect(page.locator(".plot-floor:not(.dialogue-floor)")).toBeVisible();
  const clockAfterClose = await page.evaluate(() => (window as any).__uhs.engine.state.clock);
  expect(clockAfterClose).toBe(clockBeforeClose);
  expect(turnRequests).toBe(1);
});
