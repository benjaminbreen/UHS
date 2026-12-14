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
