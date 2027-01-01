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
    actor.offRoutine = true;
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

  test("desktop conversation panel keeps long turns readable, history scrollable, walk-away live, and busy input isolated", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const shotDir = process.env.UHS_DIALOGUE_SHOT_DIR;
    let answer!: () => void;
    let onHeld!: () => void;
    let onRouteDone!: () => void;
    let heldReady = Promise.resolve();
    let routeDone = Promise.resolve();
    let holdReply = false;
    let turnRequests = 0;
    const armHold = () => {
      holdReply = true;
      heldReady = new Promise<void>((resolve) => { onHeld = resolve; });
      routeDone = new Promise<void>((resolve) => { onRouteDone = resolve; });
    };
    const longReply = [
      "Listen closely, because I will not say it twice before the tide turns.",
      "The salt barges came in late past the sandbar, and the customs clerk took two baskets off the top before anyone even lit a lantern.",
      "If you want your share before dusk, go down to the lower landing, speak to the factor with the scarred cheek, and keep your voice low when the bailiff walks past the warehouse door.",
      "Bring a dry sack, count the weight yourself, and do not sign his tally until the copper is sitting in your own palm.",
    ].join(" ");
    const tallStreamReply = Array.from({ length: 5 }, (_, i) =>
      `Ledger entry ${i + 1}: ${longReply}`,
    ).join(" ");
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
          if (user.includes("Player says: Who else saw the clerk?")) {
            return await route.fulfill({ json: { text: "The harbor master's boy saw him slip behind the salt sheds before the evening bell.", action: "lowers his voice", regard: 0 } });
          }
          if (user.includes("Player says: Should I bring help?")) {
            return await route.fulfill({ json: { text: "Bring your cousin if he can hold his tongue, and ask for the ferryman near the south gate.", action: "glances toward the door", regard: 0 } });
          }
          if (user.includes("Player says: Will you stay here?")) {
            return await route.fulfill({ json: { text: "No, the watch is changing — I must go.", leave: true, regard: 0 } });
          }
          return await route.fulfill({ json: { text: "Meet me by the jetty.", regard: 0 } });
        } catch {
          return;
        } finally {
          onRouteDone?.();
        }
      }
      return route.fulfill({ json: { text: "What brings you here at this hour?", regard: 0 } });
    });
    await page.goto("/?start=Farmer%20in%20Seoul%201750&seed=world-mobile-polish&go=1");
    await page.getByRole("button", { name: /Enter life/ }).click({ timeout: 120000 });
    await expect(page.locator(".game-container canvas")).toHaveAttribute("data-ready", "true", { timeout: 120000 });
    await expect(page.locator(".plot-card")).toBeHidden();
    const { actorId, actorName } = await page.evaluate(() => {
      const r = (window as any).__uhs, state = r.engine.state;
      r.stop();
      r.ambientRate = 0;
      r.engine.cards = [];
      state.plot = undefined;
      const actor = state.actors.find((a: any) => a.kind === "human" && !a.dead && a.age >= 18);
      actor.pos = { ...state.player.pos };
      actor.offRoutine = true;
      r.engine.allyCall = actor.id;
      r.emit();
      return { actorId: actor.id as string, actorName: actor.name as string };
    });

    const dialog = page.locator(".dialogue-speech");
    const input = page.getByRole("textbox", { name: "Your response" });
    const historyBox = page.locator(".dialogue-history");
    const foot = page.locator(".dialogue-foot");

    // Conversation intentionally leaves world walk-away live (no data-modal="true" blocking WorldScene).
    await expect(dialog).not.toHaveAttribute("data-modal", "true");
    await expect(foot).toBeVisible();
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toHaveText("What brings you here at this hour?");
    await expect(input).toBeFocused();
    await expect(input).toHaveAttribute("data-walkable", "");

    // Verify the life-story book badge stays tucked on the portrait rather than floating at the bottom.
    const badgeCheck = await page.evaluate(() => {
      const portrait = document.querySelector(".dialogue-portrait")?.getBoundingClientRect();
      const badge = document.querySelector(".dialogue-life > svg")?.getBoundingClientRect();
      return !!portrait && !!badge && badge.bottom <= portrait.bottom + 2 && badge.top >= portrait.top - 2;
    });
    expect(badgeCheck).toBe(true);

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
    const appShortcutSpecs: [string, string][] = [
      ["e", "KeyE"], ["q", "KeyQ"], ["i", "KeyI"], ["m", "KeyM"], ["n", "KeyN"],
      ["r", "KeyR"], ["t", "KeyT"], ["b", "KeyB"], ["g", "KeyG"],
      ["l", "KeyL"], ["k", "KeyK"], ["+", "Equal"], ["-", "Minus"], ["0", "Digit0"],
    ];
    const allShortcutSpecs: [string, string][] = [
      ["w", "KeyW"], ["a", "KeyA"], ["s", "KeyS"], ["d", "KeyD"],
      ["ArrowUp", "ArrowUp"], ["ArrowDown", "ArrowDown"], ["ArrowLeft", "ArrowLeft"], ["ArrowRight", "ArrowRight"],
      [" ", "Space"], ["x", "KeyX"], ["f", "KeyF"],
      ...appShortcutSpecs,
    ];
    const dispatchKeys = (specs: [string, string][]) => page.evaluate((list) => {
      const target = document.activeElement ?? document.body;
      for (const [key, code] of list) {
        target.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true }));
        target.dispatchEvent(new KeyboardEvent("keyup", { key, code, bubbles: true, cancelable: true }));
      }
    }, specs);

    // While idle with input focused, App shortcuts stay blocked and typing WASD/Space/X/F never moves the player.
    const beforeIdle = await snapshotWorld();
    await dispatchKeys(appShortcutSpecs);
    await page.keyboard.type("wasd xf");
    await expect(input).toHaveValue("wasd xf");
    expect(await snapshotWorld()).toEqual(beforeIdle);
    await input.fill("");

    // With empty idle input (data-walkable), arrow keys still let the player walk away from the speaker.
    const walkKey = await page.evaluate(() => {
      const r = (window as any).__uhs, e = r.engine, p = e.state.player.pos;
      const dirs: [string, number, number][] = [
        ["ArrowRight", 1, 0], ["ArrowLeft", -1, 0], ["ArrowDown", 0, 1], ["ArrowUp", 0, -1],
      ];
      return dirs.find(([, dx, dy]) => !e.blocked(p.x + dx, p.y + dy, p.space))?.[0] ?? "ArrowRight";
    });
    const beforeWalk = await snapshotWorld();
    await page.keyboard.down(walkKey);
    try {
      await expect.poll(async () => {
        const cur = await snapshotWorld();
        return cur.x !== beforeWalk.x || cur.y !== beforeWalk.y;
      }, { timeout: 3000 }).toBe(true);
    } finally {
      await page.keyboard.up(walkKey);
    }
    await page.evaluate((id) => {
      const r = (window as any).__uhs, state = r.engine.state;
      r.stop();
      const actor = state.actors.find((a: any) => a.id === id);
      if (actor) Object.assign(actor, { pos: { ...state.player.pos }, offRoutine: true });
      r.emit();
    }, actorId);

    // Hold reply in-flight to verify focus continuity, zero shortcut leakage (including arrows) while busy, and double-submit guard.
    armHold();
    const beforeBusy = await snapshotWorld();
    await input.fill("Tell me everything.");
    await input.press("Enter");
    // Second immediate Enter while busy must not trigger a duplicate request.
    await input.press("Enter");
    await heldReady;
    await expect(page.locator(".dialogue-thinking")).toContainText(actorName);
    await expect(input).toHaveAttribute("readonly", "");
    await expect(input).not.toHaveAttribute("data-walkable", "");
    await expect(input).toBeFocused();

    for (const key of ["w", "ArrowRight", " ", "x", "f", "e", "i", "m", "q"]) await page.keyboard.press(key);
    await dispatchKeys(allShortcutSpecs);
    await expect(input).toBeFocused();
    await expect(input).toHaveValue("");
    expect(await snapshotWorld()).toEqual(beforeBusy);
    expect(turnRequests).toBe(1);

    answer();
    await routeDone;
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("sitting in your own palm.");
    await expect(input).toBeFocused();
    await expect(input).not.toHaveAttribute("readonly", "");
    await expect(input).toHaveAttribute("data-walkable", "");
    if (shotDir) await page.screenshot({ path: `${shotDir}/desktop-long-reply.png`, animations: "disabled" });

    // Stream a tall reply via NDJSON chunks, scroll down mid-stream, and verify landing preserves scrollTop without yanking up.
    await page.evaluate((streamText) => {
      const orig = window.fetch.bind(window);
      (window as any).__finishTallStream = null;
      (window as any).__restoreFetch = () => { window.fetch = orig; };
      window.fetch = (inputArg: RequestInfo | URL, init?: RequestInit) => {
        const url = typeof inputArg === "string" ? inputArg : inputArg instanceof URL ? inputArg.href : inputArg.url;
        const body = typeof init?.body === "string" ? init.body : "";
        if (url.includes("/api/dialogue") && body.includes("Player says: Read the full ledger.")) {
          const enc = new TextEncoder();
          const stream = new ReadableStream({
            start(controller) {
              controller.enqueue(enc.encode(JSON.stringify({ partial: { text: streamText, regard: 0 } }) + "\n"));
              (window as any).__finishTallStream = () => {
                controller.enqueue(enc.encode(JSON.stringify({ text: streamText, regard: 0 }) + "\n"));
                controller.close();
              };
            },
          });
          return Promise.resolve(new Response(stream, { status: 200, headers: { "Content-Type": "application/x-ndjson" } }));
        }
        return orig(inputArg, init);
      };
    }, tallStreamReply);
    await input.fill("Read the full ledger.");
    await input.press("Enter");
    await expect(page.locator(".dialogue-line.npc[data-typing]")).toContainText("Ledger entry 5:");
    const streamOverflow = await historyBox.evaluate((el) => {
      const scrollable = el.scrollHeight > el.clientHeight + 40;
      el.scrollTop = 48;
      return { scrollable, top: el.scrollTop };
    });
    expect(streamOverflow.scrollable).toBe(true);
    expect(streamOverflow.top).toBeGreaterThanOrEqual(44);
    await page.evaluate(() => {
      (window as any).__finishTallStream?.();
      (window as any).__restoreFetch?.();
    });
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("Ledger entry 5:");
    expect(await historyBox.evaluate((el) => el.scrollTop)).toBeGreaterThanOrEqual(44);

    // Add two distinct exchanges and open full scrollable history above the pinned footer.
    await input.fill("Who else saw the clerk?");
    await input.press("Enter");
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("salt sheds");
    await input.fill("Should I bring help?");
    await input.press("Enter");
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toContainText("ferryman near the south gate.");
    await page.getByRole("button", { name: "Show the whole conversation" }).click();
    await expect(historyBox).toHaveClass(/is-full/);
    await expect(page.locator(".dialogue-line")).toHaveCount(9);

    // Verify pinned footer stays below scrollable history inside the viewport, active reply is emphasized, and hand clears Send.
    const layout = await page.evaluate(() => {
      const dlg = document.querySelector(".dialogue-speech")!.getBoundingClientRect();
      const histEl = document.querySelector(".dialogue-history")!;
      const hist = histEl.getBoundingClientRect();
      const ft = document.querySelector(".dialogue-foot")!.getBoundingClientRect();
      const send = document.querySelector(".dialogue-input button")!.getBoundingClientRect();
      const hand = document.querySelector(".dialogue-foot .plot-hand")?.getBoundingClientRect();
      const pastLine = document.querySelector(".dialogue-history.is-full p.dialogue-line.past");
      const currentLine = document.querySelector(".dialogue-history.is-full > p.dialogue-line.npc:last-child");
      return {
        dlgTop: dlg.top,
        dlgBottom: dlg.bottom,
        vh: window.innerHeight,
        histBottom: hist.bottom,
        footTop: ft.top,
        footBottom: ft.bottom,
        histScrollable: histEl.scrollHeight > histEl.clientHeight,
        noHorizOverflow: histEl.scrollWidth <= histEl.clientWidth + 1,
        handClearOfSend: !hand || hand.left >= send.right - 1 || hand.top >= send.bottom - 1,
        pastFontSize: pastLine ? parseFloat(getComputedStyle(pastLine).fontSize) : 0,
        currentFontSize: currentLine ? parseFloat(getComputedStyle(currentLine).fontSize) : 0,
      };
    });
    expect(layout.dlgTop).toBeGreaterThanOrEqual(0);
    expect(layout.dlgBottom).toBeLessThanOrEqual(layout.vh + 1);
    expect(layout.footTop).toBeGreaterThanOrEqual(layout.histBottom - 1);
    expect(layout.footBottom).toBeLessThanOrEqual(layout.vh + 1);
    expect(layout.histScrollable).toBe(true);
    expect(layout.noHorizOverflow).toBe(true);
    expect(layout.handClearOfSend).toBe(true);
    expect(layout.currentFontSize).toBeGreaterThan(layout.pastFontSize);
    if (shotDir) await page.screenshot({ path: `${shotDir}/desktop-history.png`, animations: "disabled" });

    // Non-input focus fallback: when the NPC leaves and the input unmounts, focus moves to the footer choice button.
    await input.fill("Will you stay here?");
    await input.press("Enter");
    await expect(input).toHaveCount(0);
    const leftFocusInFoot = await page.evaluate(() => {
      const active = document.activeElement;
      return active instanceof HTMLButtonElement && !!document.querySelector(".dialogue-foot")?.contains(active);
    });
    expect(leftFocusInFoot).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Verify pixel look preserves the 7px carpenter frame around .dialogue-foot and keeps dialogue line typography.
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByLabel("Interface", { exact: true }).selectOption("classic");
    await page.getByLabel("Story cards").selectOption("pixel");
    await page.keyboard.press("Escape");
    await page.evaluate((id) => {
      const r = (window as any).__uhs;
      r.engine.allyCall = id;
      r.emit();
    }, actorId);
    await expect(page.locator(".dialogue-floor")).toHaveAttribute("data-look", "pixel");
    await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toHaveText("What brings you here at this hour?");
    const pixelCheck = await page.evaluate(() => {
      const frame = document.querySelector(".dialogue-speech .plot-frame")!;
      const ft = document.querySelector(".dialogue-foot")!.getBoundingClientRect();
      const fr = frame.getBoundingClientRect();
      const line = document.querySelector(".dialogue-speech p.dialogue-line")!;
      const fcs = getComputedStyle(frame);
      const lcs = getComputedStyle(line);
      return {
        padTop: parseFloat(fcs.paddingTop),
        padBottom: parseFloat(fcs.paddingBottom),
        footInsideFrame: ft.bottom <= fr.bottom - 6 && ft.left >= fr.left + 6 && ft.right <= fr.right - 6,
        lineMinHeight: parseFloat(lcs.minHeight),
        lineFontSize: parseFloat(lcs.fontSize),
      };
    });
    expect(pixelCheck.padTop).toBeGreaterThanOrEqual(7);
    expect(pixelCheck.padBottom).toBeGreaterThanOrEqual(7);
    expect(pixelCheck.footInsideFrame).toBe(true);
    expect(pixelCheck.lineMinHeight).toBeLessThan(pixelCheck.lineFontSize * 2.5);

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
    await routeDone;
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
  const longExplanation = [
    "In 1750 Joseon villages, river-crossing corvee fell jointly on neighboring households along the creek.",
    "When spring rain threatened the timber piers, wardens demanded lumber quotas before dusk, and private carters insisted on coin rather than grain tallies.",
    "That tension explains why the speaker presses you to weigh silver against community standing before returning to the warden.",
  ].join(" ");
  await page.route("**/api/dialogue", async (route) => {
    const body = route.request().postDataJSON();
    if (body.explain) {
      return route.fulfill({ json: { explanation: longExplanation } });
    }
    const user: string = body.user;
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
    actor.offRoutine = true;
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
  await expect(page.locator(".dialogue-line.npc:not([data-typing])")).toBeVisible();
  // p.dialogue-last must wrap cleanly and stay visually subordinate to the opening dialogue line.
  const restingCheck = await page.evaluate(() => {
    const last = document.querySelector(".dialogue-last")!;
    const line = document.querySelector(".dialogue-line")!;
    const lastCs = getComputedStyle(last);
    const lineCs = getComputedStyle(line);
    const tools = Array.from(document.querySelectorAll(".dialogue-tools .icon-button")).map((b) => b.getBoundingClientRect());
    const send = document.querySelector(".dialogue-input button")!.getBoundingClientRect();
    const choice = document.querySelector(".dialogue-foot .plot-choice")!.getBoundingClientRect();
    return {
      text: last.textContent ?? "",
      whiteSpace: lastCs.whiteSpace,
      noOverflow: last.scrollWidth <= last.clientWidth + 1,
      lastSmaller: parseFloat(lastCs.fontSize) < parseFloat(lineCs.fontSize),
      minToolW: Math.min(...tools.map((r) => r.width)),
      minToolH: Math.min(...tools.map((r) => r.height)),
      sendW: send.width,
      sendH: send.height,
      choiceH: choice.height,
    };
  });
  expect(restingCheck.text).toBe(`Last time ${player} said “I will settle the account before dusk”`);
  expect(restingCheck.whiteSpace).not.toBe("nowrap");
  expect(restingCheck.noOverflow).toBe(true);
  expect(restingCheck.lastSmaller).toBe(true);
  expect(restingCheck.minToolW).toBeGreaterThanOrEqual(43.5);
  expect(restingCheck.minToolH).toBeGreaterThanOrEqual(43.5);
  expect(restingCheck.sendW).toBeGreaterThanOrEqual(43.5);
  expect(restingCheck.sendH).toBeGreaterThanOrEqual(43.5);
  expect(restingCheck.choiceH).toBeGreaterThanOrEqual(43.5);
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

  // Opening Explain on a 390x420 keyboard viewport must bound .dialogue-notices without crushing history or clipping the footer.
  await page.getByRole("button", { name: "Explain this line" }).click();
  await expect(page.locator(".dialogue-explanation")).toContainText("community standing");
  const explainKbBoxes = await page.evaluate(() => {
    const dlg = document.querySelector(".dialogue-speech")!.getBoundingClientRect();
    const notices = document.querySelector(".dialogue-notices")!;
    const hist = document.querySelector(".dialogue-history")!.getBoundingClientRect();
    const ft = document.querySelector(".dialogue-foot")!.getBoundingClientRect();
    const inp = document.querySelector(".dialogue-input input")!.getBoundingClientRect();
    return {
      dlgTop: dlg.top,
      dlgBottom: dlg.bottom,
      noticesHeight: notices.getBoundingClientRect().height,
      noticesScrollable: notices.scrollHeight > notices.clientHeight,
      histHeight: hist.height,
      footBottom: ft.bottom,
      inpBottom: inp.bottom,
    };
  });
  expect(explainKbBoxes.dlgTop).toBeGreaterThanOrEqual(79);
  expect(explainKbBoxes.dlgBottom).toBeLessThanOrEqual(501);
  expect(explainKbBoxes.noticesScrollable).toBe(true);
  expect(explainKbBoxes.histHeight).toBeGreaterThan(60);
  expect(explainKbBoxes.footBottom).toBeLessThanOrEqual(explainKbBoxes.dlgBottom + 1);
  expect(explainKbBoxes.inpBottom).toBeLessThanOrEqual(501);
  await page.getByRole("button", { name: "Explain this line" }).click();
  await expect(page.locator(".dialogue-explanation")).toHaveCount(0);

  // Open full history while keyboard is still up and verify real scroll overflow + pinned footer.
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
  expect(fullKbBoxes.scrollH).toBeGreaterThan(fullKbBoxes.clientH);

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
