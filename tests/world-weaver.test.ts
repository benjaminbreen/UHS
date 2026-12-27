import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { resolveSetting, settingFor } from "../src/content/geography/resolve";
import { places } from "../src/content/geography/places";
import { settingSchema } from "../src/content/geography/types";
import { authoredStarts } from "../src/content/geography/authored-starts";
import { parseScenarioUrl, scenarioUrl } from "../src/content/geography/url";
import { createSettingSession as createLocalSession } from "../src/runtime/session";
import { composeIntro, introText } from "../src/core/intro";
import { strictSchema } from "../server/json-schema";
import { worldWeaver } from "../server/world-weaver";
import { smallSession } from "./fixtures";
const get = (text: string) => {
  const r = resolveSetting(text);
  if ("error" in r) throw Error(r.error);
  return r.setting;
};
describe("World Weaver setting resolution", () => {
  it("resolves aliases, periods, explicit BCE dates, centuries, roles and climate treatments locally", () => {
    expect(get("Elizabethan London")).toMatchObject({
      placeId: "london",
      water: "river-ew",
    });
    expect(get("Hellenistic Alexandria")).toMatchObject({
      placeId: "alexandria",
      water: "coast-n",
    });
    expect(get("ancient roman legionary in umbria")).toMatchObject({
      placeId: "umbria",
      role: "Legionary",
      settlement: "camp",
    });
    expect(get("free black farmer in 19th century Haiti")).toMatchObject({
      placeId: "haiti",
      role: "Farmer",
      community: "Free Black household",
    });
    expect(get("paleolithic shaman siberia")).toMatchObject({
      climate: "tundra",
      settlement: "camp",
    });
    expect(get("Normandy 100 BCE").year).toBe(-99);
    expect(get("Beijing 14th century").year).toBeGreaterThanOrEqual(1301);
    expect(get("Beijing 14th century").year).toBeLessThanOrEqual(1400);
    expect(get("medieval").placeId).toBe("normandy");
    expect(resolveSetting("a place not in the catalog")).toHaveProperty(
      "error",
    );
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    for (const place of places) expect(() => settingFor(place)).not.toThrow();
    expect(get("19th-century Haiti").year).toBeGreaterThanOrEqual(1801);
    expect(get("19th-century Haiti").year).toBeLessThanOrEqual(1900);
    expect(get("Roman farmer in Haiti").placeId).toBe("haiti");
  });
  it("never calls a provider in free mode; protects and validates the optional World Weaver boundary", async () => {
    let calls = 0;
    const london = places.find((p) => p.id === "london")!;
    const setting = settingFor(london);
    const followUp = { within: 15, missed: "The boats have left.", choices: [
      { label: "Raise the alarm", effort: "rush", outcome: "The boatmen hear you." },
      { label: "Watch the wind", effort: "steady", outcome: "You see the smoke drift inland." },
    ] };
    const choice = {
      placeId: london.id,
      placeName: london.name,
      lon: london.lon,
      lat: london.lat,
      year: london.year,
      role: setting.role,
      characterName: setting.characterName,
      community: setting.community,
      climate: london.climate,
      water: london.water,
      relief: london.relief,
      culture: london.culture,
      settlement: london.settlement,
      architecture: london.architecture,
      hook: "Your neighbour has spotted smoke by the river.",
      choices: [
        { label: "Run to the quay", effort: "rush", outcome: "You see flames behind the boats.", followUp },
        { label: "Watch the smoke", effort: "wait", outcome: "You spot a second plume.", followUp },
      ],
    };
    let sent = "", extra = {};
    const provider = (async (_url, init) => {
      calls++;
      sent = JSON.parse(init!.body as string).messages[0].content;
      return new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ ...choice, ...extra }) } }],
        }),
      );
    }) as typeof fetch;
    const request = (code = "class", prompt = "Elizabethan London") =>
      new Request("http://local/api/world-weaver", {
        method: "POST",
        headers: { "X-World-Weaver-Code": code },
        body: JSON.stringify({ prompt }),
      });
    const env = {
      UHS_WORLD_WEAVER_ENABLED: "1",
      OPENAI_API_KEY: "test-key",
      UHS_WORLD_WEAVER_ACCESS_CODE: "class",
    };
    expect((await worldWeaver(request(), {}, provider)).status).toBe(503);
    expect(
      (
        await worldWeaver(
          request(),
          { OPENAI_API_KEY: "test-key", UHS_WORLD_WEAVER_ENABLED: "0" },
          provider,
        )
      ).status,
    ).toBe(503);
    expect((await worldWeaver(request("wrong"), env, provider)).status).toBe(
      401,
    );
    expect(calls).toBe(0);
    // No code configured: open to everyone.
    const open = await worldWeaver(
      new Request("http://local/api/world-weaver", {
        method: "POST",
        body: JSON.stringify({ prompt: "Elizabethan London" }),
      }),
      { OPENAI_API_KEY: "test-key" },
      provider,
    );
    expect(open.status).toBe(200);
    calls = 0;
    const response = await worldWeaver(request(), env, provider);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.setting).toEqual({ ...setting, brief: { hook: choice.hook, choices: choice.choices } });
    expect(calls).toBe(1);
    // The place drawn for an open description is one the model can pick by id.
    const catalog: { id: string }[] = JSON.parse(/^Catalog: (.*)$/m.exec(sent)![1]);
    expect(catalog.map((p) => p.id)).toContain(/\(catalog id ([\w-]+)\)/.exec(sent)![1]);
    expect(Object.keys(catalog[0])).toEqual(["id", "name", "lon", "lat"]);
    expect(sent).toContain("<description>\nElizabethan London\n</description>");
    // What the keywords find is a hint in the prompt. Only what the model returns is staged.
    const hinted = await worldWeaver(request("class", "Roman military camp"), env, provider);
    expect((await hinted.json()).setting.situation).toBeUndefined();
    expect(sent).toContain("KEYWORD READING. A keyword match on the description suggests a start in a military camp.");
    extra = { situation: JSON.parse(/situation is (\{[^}]*\})\./.exec(sent)![1]) };
    const camp = await worldWeaver(request("class", "Roman military camp"), env, provider);
    expect((await camp.json()).setting.situation.camp).toBe("military");
    extra = {};
    expect(calls).toBe(3);
    // Its own caller, so these do not spend the shared per-minute budget.
    const keyword = async (prompt: string) => (await (await worldWeaver(new Request("http://local/api/world-weaver", {
      method: "POST",
      headers: { "X-World-Weaver-Code": "class", "x-forwarded-for": "keyword" },
      body: JSON.stringify({ prompt }),
    }), env, provider)).json()).setting;
    const overlook = await keyword("the shining");
    expect(overlook).toMatchObject({ placeId: "overlook-hotel", startIn: "hotel", venueRoom: "Colorado Lounge" });
    expect(settingSchema.safeParse(overlook).success).toBe(true);
    expect(await keyword("kabuki")).toMatchObject({ startIn: "theatre", venue: "kabuki-theatre" });
    expect(calls).toBe(3);
    expect(await keyword("a farmer in London, 1600, whose son is away at school and who fears the plague")).not.toHaveProperty("startIn");
    expect(sent).toContain('inside a school, ill with "plague"');
    extra = { startIn: "tavern" };
    expect((await keyword("in a tavern in London, 1600")).startIn).toBe("tavern");
    extra = {};
    expect(calls).toBe(5);
    // The model's slips are mended: trust with nobody to hold it, a place and a person at once, a name it never introduced.
    extra = { choices: [{ ...choice.choices[0], effect: "trust", at: "temple", who: "Hob" }, choice.choices[1]] };
    const mended = (await keyword("Elizabethan London")).brief.choices[0];
    expect(mended.who).toBe("neighbour");
    expect(mended).not.toHaveProperty("effect");
    expect(mended).not.toHaveProperty("at");
    extra = {};
    // A class on one address, more of them than run at once: the last waits its turn and none is refused.
    const gates: (() => void)[] = [];
    const gated = (async () => {
      await new Promise<void>((open) => gates.push(open));
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(choice) } }] }));
    }) as typeof fetch;
    const crowd = Array.from({ length: 13 }, () => worldWeaver(new Request("http://local/api/world-weaver", {
      method: "POST",
      headers: { "X-World-Weaver-Code": "class", "x-forwarded-for": "school" },
      body: JSON.stringify({ prompt: "Elizabethan London" }),
    }), env, gated));
    await vi.waitFor(() => expect(gates).toHaveLength(12), { timeout: 20000 });
    gates[0]();
    await vi.waitFor(() => expect(gates).toHaveLength(13), { timeout: 20000 });
    gates.slice(1).forEach((open) => open());
    expect((await Promise.all(crowd)).map((r) => r.status)).toEqual(Array(13).fill(200));
    const named = await worldWeaver(
      new Request("http://local/api/world-weaver", {
        method: "POST",
        headers: { "X-World-Weaver-Code": "class" },
        body: JSON.stringify({ prompt: "I am Ea-Nasir in Mesopotamia, 1750 BCE" }),
      }),
      env,
      provider,
    );
    expect((await named.json()).setting.characterName).toBe("Ea-Nasir");
    const legacyRequest = new Request("http://local/api/world-weaver", {
      method: "POST",
      headers: { "X-Classroom-Code": "class" },
      body: JSON.stringify({ prompt: "Elizabethan London" }),
    });
    expect(
      (
        await worldWeaver(
          legacyRequest,
          {
            UHS_WORLD_WEAVER_ENABLED: "1",
            OPENAI_API_KEY: "test-key",
            UHS_CLASSROOM_CODE: "class",
          },
          provider,
        )
      ).status,
    ).toBe(200);
    const malformed = (async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: '{"placeId":"london","lat":999}' } }],
        }),
      )) as typeof fetch;
    expect((await worldWeaver(request(), env, malformed)).status).toBe(502);
    Object.assign(followUp.choices[0], { effect: "grant-any-item" });
    expect((await worldWeaver(request(), env, provider)).status).toBe(502);
  });
  it.runIf(!!process.env.FULL)("plays a named figure as themself: their work, people and aim, not a drawn trade", async () => {
    const alexandria = places.find((p) => p.id === "alexandria")!;
    const choice = {
      placeId: "alexandria", placeName: "Alexandria", lon: alexandria.lon, lat: alexandria.lat, year: -331,
      role: "king of Macedon", characterName: "Alexander", community: "the Macedonian court",
      climate: alexandria.climate, water: alexandria.water, relief: alexandria.relief, culture: alexandria.culture,
      settlement: alexandria.settlement, architecture: alexandria.architecture,
      figure: "Alexander III of Macedon", work: "ruler", sex: "male", age: 24, situation: null,
      hook: "Today you mark out the walls of your new city with barley meal.",
      choices: [
        { label: "Pace the circuit", effort: "rush", outcome: "You find a gap by the harbour.", followUp: {
          within: 30, missed: "The builders moved on.", choices: [
            { label: "Pay for more meal", effort: "steady", effect: "pay", outcome: "You mark out the missing section." },
            { label: "Take Hephaestion’s advice", effort: "rush", effect: "trust", outcome: "You leave space for a gate." },
          ],
        } },
        { label: "Review the survey", effort: "steady", outcome: "You notice a bend in the line.", followUp: {
          within: 60, missed: "The men have started digging.", choices: [
            { label: "Straighten the line", effort: "rush", outcome: "You shift the marker." },
            { label: "Trace the slope", effort: "steady", outcome: "You follow the ridge." },
          ],
        } },
      ],
      aim: { text: "Conquer the Persian Empire.", reason: "You are heir to Philip's war.", means: "Lead the army east." },
      kin: [], figures: [{ name: "Hephaestion", role: "companion", sex: "male", documented: true, age: 26, tie: "closest friend" }],
      tidings: [{ text: "Darius is gathering a new army in Babylon.", documented: true }],
      moment: { where: "hall", with: ["Hephaestion"], doing: "Planning the new city" },
    };
    const provider = (async () => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(choice) } }] }))) as typeof fetch;
    const response = await worldWeaver(
      new Request("http://local/api/world-weaver", { method: "POST", body: JSON.stringify({ prompt: "alexander the great" }) }),
      { OPENAI_API_KEY: "test-key" },
      provider,
    );
    expect(response.status).toBe(200);
    const { setting } = await response.json();
    // The model's -331 is 331 BCE, which the game counts as -330.
    expect(setting.year).toBe(-330);
    const link = new URL(scenarioUrl(setting, { exact: true, seed: "alexander", pace: "quick" }), "https://example.test");
    const shared = parseScenarioUrl(link.pathname, link.search, "different", link.hash)!;
    expect(shared).toMatchObject({ setting, seed: "alexander", pace: "quick", source: "life" });
    expect(parseScenarioUrl("/", "", "other", "#life=broken")).toBeUndefined();
    const engine = createLocalSession(shared.setting!, shared.seed);
    const s = engine.state;
    expect(s.player.role).toBe("king of Macedon");
    expect(s.player.origin?.livelihood).toBe("ruler");
    expect(s.player.age).toBe(24);
    expect(s.lifeAim?.text).toBe("Conquer the Persian Empire.");
    const friend = s.actors.find((a) => a.name === "Hephaestion")!;
    expect(s.player.pos.space).not.toBe("outside");
    expect(friend.pos.space).toBe(s.player.pos.space);
    expect(friend.activity).toBe("Planning the new city");
    expect(friend.age).toBe(26);
    expect(friend.figure).toMatchObject({ real: true, tie: "closest friend" });
    expect(engine.workPlan()).toBeUndefined();
    expect(s.plot).toBeUndefined();
    expect(s.ailments).toEqual([]);
    const text = introText(composeIntro(s, engine.world.pack.setting, "Alexandria"));
    expect(text).toContain("a king of Macedon");
    expect(text).toContain("barley meal");
    expect(text).toContain("Darius");
    expect(text).toContain("Hephaestion is here with you.");
    expect(text).not.toContain("has come to Egypt");
    expect(engine.dailyGoals()).toEqual([]);
    expect(engine.openingDecision()?.choices).toHaveLength(2);
    const { clock } = s, fatigue = s.player.fatigue;
    const choose = (actionId: string, choice: number, card = "opening") => engine.act({
      actionId, expectedRevision: s.revision, command: { type: "choose", card, choice },
    });
    expect(choose("premature", 0, "opening:follow").status).not.toBe("completed");
    expect(choose("bad", 2).status).not.toBe("completed");
    expect(choose("first", 0).status).toBe("completed");
    expect(s.record?.at(-1)?.line).toBe(choice.choices[0].outcome);
    expect(s.clock).toBe(clock + 300);
    expect(s.player.fatigue).toBeGreaterThanOrEqual(fatigue + 8);
    expect(choose("repeat", 1).status).not.toBe("completed");
    const follow = engine.openingDecision()!;
    expect(follow.choices.map((c) => c.label)).toEqual(choice.choices[0].followUp.choices.map((c) => c.label));
    expect(s.openingDue).toBe(s.clock + 1800);
    s.player.inventory.coin = 0;
    expect(choose("unaffordable", 0, follow.id).status).not.toBe("completed");
    const trust = friend.trust;
    expect(choose("gate", 1, follow.id).status).toBe("completed");
    expect(friend.trust).toBe(trust + 1);
    expect(s.openingDue).toBeUndefined();
    expect(engine.openingDecision()).toBeUndefined();
    expect(choose("again", 1, follow.id).status).not.toBe("completed");
    expect(s.record?.filter((r) => r.card === follow.id)).toHaveLength(1);
    // The opening answered, the rest of the day is the person's own.
    expect(engine.dailyGoals().find((g) => g.id === "day-of-work")?.text).toContain("a king of Macedon");
  });
  it("closes a missed opportunity and records it once", () => {
    const followUp = { within: 10, missed: "The cart leaves without you.", choices: [
      { label: "Take the seat", effort: "rush" as const, effect: "pay" as const, outcome: "You pay the driver." },
      { label: "Decline", effort: "steady" as const, outcome: "You wave goodbye." },
    ] };
    const engine = smallSession({ ...get("London 1666"), brief: {
      hook: "A driver offers you a seat.", choices: [
        { label: "Ask the fare", effort: "rush", outcome: "The fare is a coin.", followUp },
        { label: "Help load the cart", effort: "steady", effect: "earn", outcome: "The driver pays you.", followUp },
      ],
    } }, "cart");
    const s = engine.state, before = s.player.inventory.coin ?? 0;
    engine.act({ actionId: "load", expectedRevision: s.revision, command: { type: "choose", card: "opening", choice: 1 } });
    expect(s.player.inventory.coin).toBe(before + 1);
    engine.act({ actionId: "miss", expectedRevision: s.revision, command: { type: "wait", seconds: 660 } });
    expect(engine.openingDecision()).toBeUndefined();
    expect(s.record?.filter((r) => r.card === "opening:follow")).toMatchObject([{ choice: -1, line: followUp.missed }]);
    expect(engine.validate({ type: "choose", card: "opening:follow", choice: 0 })).toBeTruthy();
  });
  it.runIf(!!process.env.FULL)("resolves every authored start, and sends a response to a building before its follow-up can be answered", () => {
    for (const row of authoredStarts) {
      const found = resolveSetting(`The ${row.keys[0].toUpperCase()}`, "authored");
      if ("error" in found) throw Error(`${row.keys[0]}: ${found.error}`);
      const { setting } = found, brief = setting.brief!;
      expect(found.authored).toBe(true);
      expect(settingSchema.safeParse(JSON.parse(JSON.stringify(setting))).success).toBe(true);
      if (row.name) expect(setting).toMatchObject({ characterName: row.name, role: row.role, character: { age: row.age } });
      const known = [...(brief.kin ?? []), ...(brief.figures ?? [])].map((x) => x.name);
      for (const name of [...(brief.moment?.with ?? []), ...brief.choices!.flatMap((c) => c.who ?? [])]) expect(known).toContain(name);
    }
    // More than the keyword is a description for World Weaver, not an authored start.
    expect(get("Versailles 1750").brief?.hook).toBeUndefined();
    const socrates = get("death of socrates"), followUp = { within: 10, missed: "The doors are shut.", choices: [
      { label: "Tell the {boss}", effort: "rush" as const, outcome: "The {boss} hears you out." },
      { label: "Say nothing", effort: "wait" as const, outcome: "You keep it to yourself." },
    ] };
    const engine = createLocalSession({ ...socrates, brief: { ...socrates.brief, choices: [
      { label: "Go to the temple", effort: "rush", at: "temple", outcome: "You set off.", followUp },
      socrates.brief!.choices![1],
    ] } }, "hemlock");
    const s = engine.state, follow = { type: "choose" as const, card: "opening:follow", choice: 0 };
    expect(s.player).toMatchObject({ name: "Socrates", age: 70 });
    expect(s.actors.find((a) => a.name === "Crito")?.pos.space).toBe(s.player.pos.space);
    expect(engine.awayFromRoutine).toBe(true);
    engine.act({ actionId: "go", expectedRevision: s.revision, command: { type: "choose", card: "opening", choice: 0 } });
    const errand = engine.openingErrand()!;
    expect(errand).toMatchObject({ met: false });
    expect(s.openingDue).toBe(s.clock + 45 * 60);
    expect(engine.validate(follow)).toContain("You need to be at");
    s.player.pos = { ...s.player.pos, space: errand.place! };
    expect(engine.openingErrand()?.met).toBe(true);
    expect(engine.openingDecision()!.choices[0].label).not.toContain("{");
    engine.act({ actionId: "tell", expectedRevision: s.revision, command: follow });
    expect(s.record?.at(-1)?.line).toMatch(/^The \w[\w ]* hears you out\.$/);
    expect(engine.awayFromRoutine).toBe(false);
  });
  it("gives every nested object in the model's schema the strict-mode shape", () => {
    const visit = (node: Record<string, unknown>): void => {
      if (node.type === "object" || (Array.isArray(node.type) && node.type.includes("object")))
        expect(node.additionalProperties).toBe(false);
      for (const v of Object.values(node)) if (v && typeof v === "object") visit(v as Record<string, unknown>);
    };
    visit(strictSchema(z.object({ kin: z.array(z.object({ name: z.string() })).optional() })));
  });
});
