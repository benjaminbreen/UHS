import { smallSession } from "./fixtures";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { dialogue } from "../server/dialogue";
import { strictSchema } from "../server/json-schema";
import { narrator } from "../server/narrator";
import { SpendBudget } from "../src/agents/budget";
import { createSession, Runtime } from "../src/runtime/session";
import { resolveSetting } from "../src/content/geography/resolve";
import { parseScenarioUrl } from "../src/content/geography/url";
import { civicProfile } from "../src/content/settlements/civic";
import { mapForCoordinate, tileCentre } from "../src/world/travel/network";
import { commitDialogue, dialogueTurn, type DialogueLine, dialogueContext, explainDialogue } from "../src/narrator/dialogue";
import { languageBrief, languageWindow } from "../src/content/history/languages";
import { orderKeeper } from "../src/content/history/order";
import { sceneDigest, worldCard } from "../src/narrator/prompt";
import { narratorPrompts } from "../src/narrator/prompts";
import { outlookOf } from "../src/core/outlook";
import { beliefOf, beliefsFor } from "../src/content/beliefs";
import { infect } from "../src/core/health";
import { statsOf } from "../src/core/stats";
import { bondsFor } from "../src/core/bonds";
import { kinOf } from "../src/core/kin";
import { liveOn, liveYears } from "../src/core/time/years";
import { lifeOutline } from "../src/narrator/life";
import { publicRole, telling } from "../src/core/word";
import { random } from "../src/core/random";

const reply = (body: unknown) =>
  new Response(
    JSON.stringify({
      choices: [{ message: { content: JSON.stringify(body) } }],
    }),
    { status: 200 },
  );
const post = (ip: string) =>
  new Request("http://localhost/api/dialogue", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify({ user: "NPC: someone.", provider: "haiku" }),
  });
const hosted = { UHS_ORIGIN: "https://game.example", OPENAI_API_KEY: "test", ANTHROPIC_API_KEY: "test" };
const completed = (text: string) => ({
  status: "completed", model: "gpt-6.3-astra", service_tier: "fast",
  output: [{ type: "message", content: [{ type: "output_text", text }] }],
  usage: { input_tokens: 400, output_tokens: 90, output_tokens_details: { reasoning_tokens: 30 } },
});
const events = (...data: unknown[]) => new Response(data.map(item => `data: ${JSON.stringify(item)}\n\n`).join(""));

describe("dialogue endpoint", () => {
  it("reports the provider's own error instead of a generic refusal", async () => {
    const response = await dialogue(post("198.51.100.40"), { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" }, async () =>
      new Response(JSON.stringify({ error: { message: "Incorrect API key provided." } }), { status: 401 }),
    );
    expect(response.status).toBe(502);
    expect((await response.json()).error).toBe("OpenRouter rejected the API key on this server. Incorrect API key provided.");
  });

  it("calls Anthropic directly when that key is set, with thinking off for ordinary talk", async () => {
    let sent: Record<string, any> | undefined;
    let url = "";
    const response = await dialogue(post("198.51.100.41"), { ANTHROPIC_API_KEY: "test", OPENROUTER_API_KEY: "test" }, async (input, init) => {
      url = String(input instanceof Request ? input.url : input);
      sent = JSON.parse(String((init as RequestInit).body));
      return new Response(JSON.stringify({
        id: "msg_1", type: "message", role: "assistant", model: "claude-haiku-5-5", stop_reason: "end_turn", stop_sequence: null,
        content: [{ type: "text", text: JSON.stringify({ dialogue: "Morning.", regard: 0 }) }],
        usage: { input_tokens: 10, output_tokens: 5 },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    });
    expect(url).toContain("api.anthropic.com/v1/messages");
    expect(sent).toMatchObject({ model: "claude-haiku-5-5", thinking: { type: "disabled" }, output_config: { format: { type: "json_schema" } } });
    expect(await response.json()).toMatchObject({ text: "Morning.", model: "claude-haiku-5-5", tokens: { out: 5 } });
  });

  it("streams the line as it is written, then the whole reply", async () => {
    const content = JSON.stringify({ mood: "wry", regard: 0, action: null, dialogue: 'Rain again. "Typical," she said.' });
    const events = [content.slice(0, 12), content.slice(12, 68), content.slice(68)]
      .map((part) => `data: ${JSON.stringify({ choices: [{ delta: { content: part } }] })}\n\n`)
      .concat(`data: ${JSON.stringify({ choices: [], usage: { completion_tokens: 9 } })}\n\ndata: [DONE]\n\n`);
    let sent: Record<string, any> | undefined;
    const request = new Request("http://localhost/api/dialogue", {
      method: "POST",
      headers: { "x-forwarded-for": "198.51.100.42" },
      body: JSON.stringify({ user: "NPC: someone.", provider: "haiku", stream: true }),
    });
    const response = await dialogue(request, { OPENROUTER_API_KEY: "test" }, async (_, init) => {
      sent = JSON.parse(String((init as RequestInit).body));
      return new Response(new Blob(events).stream(), { status: 200 });
    });
    const lines = (await response.text()).trim().split("\n").map((line) => JSON.parse(line));
    expect(sent?.stream).toBe(true);
    expect(sent?.model).toBe("anthropic/claude-haiku-5.5");
    const heard = lines.slice(0, -1).map((line) => line.partial.text);
    expect(heard[0]).toBe("");
    expect(heard[1]).toMatch(/^Rain again\. "Ty/);
    expect(heard[2]).toBe('Rain again. "Typical," she said.');
    expect(lines[1].partial).toMatchObject({ mood: "wry", regard: 0 });
    expect(lines.at(-1)).toMatchObject({ text: 'Rain again. "Typical," she said.', mood: "wry", tokens: { out: 9 } });
  });

  it("pins hosted dialogue to direct Astra Fast even when Haiku is requested", async () => {
    const text = JSON.stringify({ dialogue: "Morning.", regard: 1, mood: "happy" });
    const response = await dialogue(post("192.0.2.60"), hosted, async (url, init) => {
      expect(url).toBe("https://api.openai.com/v1/responses");
      expect(JSON.parse(String(init?.body))).toMatchObject({
        model: "gpt-6.3-astra", reasoning: { effort: "low" }, service_tier: "fast", store: false, stream: false,
        instructions: expect.stringContaining("Current events and relationships always take precedence"),
        input: "NPC: someone.", text: { format: { type: "json_schema", name: "npc_dialogue", strict: true } },
      });
      return Response.json(completed(text));
    });
    expect(await response.json()).toMatchObject({
      text: "Morning.", regard: 1, mood: "happy", model: "gpt-6.3-astra", tier: "fast",
      tokens: { in: 400, out: 90, reasoning: 30 },
    });
    expect((await dialogue(post("192.0.2.60"), { ...hosted, OPENAI_API_KEY: "" }, async () => { throw Error(); })).status).toBe(503);
  });

  it.each([{ service_tier: "default" }, { service_tier: undefined }, { model: "gpt-6-luna" }, { model: undefined }, { status: "incomplete" }])(
    "rejects unconfirmed Astra replies: %j", async override => {
      const response = await dialogue(post("192.0.2.61"), hosted, async () =>
        Response.json({ ...completed(JSON.stringify({ dialogue: "Here.", regard: 1 })), ...override }));
      expect(response.status).toBe(502);
      expect((await response.json()).error).toContain("Astra Fast");
    },
  );

  it("does not retry Astra on a spending limit, timeout or malformed reply", async () => {
    let calls = 0;
    const ask = (send: () => Response) => dialogue(post("192.0.2.63"), hosted, async () => { calls++; return send(); });
    const capped = await ask(() => new Response(null, { status: 402 }));
    expect(capped.status).toBe(402);
    expect((await capped.json()).error).toContain("OpenAI declined payment");
    const timeout = await ask(() => { throw new DOMException("Timeout", "TimeoutError"); });
    expect(timeout.status).toBe(502);
    expect((await timeout.json()).error).toContain("seconds");
    const malformed = await ask(() => Response.json(completed(JSON.stringify({ dialogue: "Here.", regard: 99 }))));
    expect(malformed.status).toBe(502);
    expect(calls).toBe(3);
    const large = new Request("http://localhost/api/dialogue", { method: "POST", body: JSON.stringify({ user: "染".repeat(4000) }) });
    expect((await dialogue(large, hosted, async () => { calls++; throw Error(); })).status).toBe(413);
    expect(calls).toBe(3);
  });

  it("previews Astra deltas but only accepts completed Fast or priority output", async () => {
    const text = JSON.stringify({ mood: "wry", regard: 1, dialogue: "I remember that winter." });
    const request = () => new Request("http://localhost/api/dialogue", {
      method: "POST", headers: { "x-forwarded-for": "192.0.2.62" }, body: JSON.stringify({ user: "NPC: someone.", stream: true }),
    });
    for (const tier of ["fast", "priority", "default", undefined, "interrupted"]) {
      const response = await dialogue(request(), hosted, async (_url, init) => {
        expect(JSON.parse(String(init?.body)).stream).toBe(true);
        return events(
          { type: "response.output_text.delta", delta: text.slice(0, -10) },
          { type: "response.output_text.delta", delta: text.slice(-10) },
          ...(tier === "interrupted" ? [] : [{ type: "response.completed", response: { ...completed(text), service_tier: tier } }]),
        );
      });
      const lines = (await response.text()).trim().split("\n").map(line => JSON.parse(line));
      expect(lines[0].partial).toMatchObject({ text: "I remember that", mood: "wry", regard: 1 });
      if (tier === "fast" || tier === "priority")
        expect(lines.at(-1)).toMatchObject({ text: "I remember that winter.", tier, ms: { firstText: expect.any(Number) }, tokens: { out: 90, reasoning: 30 } });
      else expect(lines.at(-1)).toEqual({ error: expect.stringContaining("Astra Fast") });
    }
  });

  it("bounds non-ASCII requests, preserves the latest question and life memory, and never commits a downgrade", async () => {
    const runtime = new Runtime(createSession("roman", "life-dialogue"), { cacheTerrain: false });
    const actor = runtime.engine.state.actors[0];
    const memory = "The winter batch ruined my blue cloth.";
    const question = `What happened to the blue cloth? ${"染".repeat(350)}`;
    const previews: string[] = [];
    const history: DialogueLine[] = Array.from({ length: 24 }, () => ({ speaker: "player", text: '染"'.repeat(200) }));
    const text = JSON.stringify({ dialogue: "The dye froze.", regard: 1, trade: true });
    const lives = runtime.lives;
    Object.assign(runtime, { lives: { recall: () => memory } });
    let body = "";
    runtime.modelFetch = async (_url, init) => {
      body = String(init?.body);
      return dialogue(new Request("http://localhost/api/dialogue", init), hosted, async () => events(
        { type: "response.output_text.delta", delta: text },
        { type: "response.completed", response: { ...completed(text), service_tier: "default" } },
      ));
    };
    try {
      const before = runtime.engine.hash();
      const reply = await dialogueTurn(runtime, actor.id, question, history, undefined, false, "", line => previews.push(line.text));
      expect(Buffer.byteLength(body)).toBeLessThanOrEqual(10000);
      const { user, provider } = JSON.parse(body);
      expect(user.length).toBeLessThanOrEqual(8000);
      expect(user).toContain(`Life story: ${memory}`);
      expect(user).toContain(question);
      expect(provider).toBeUndefined();
      expect(previews).toContain("The dye froze.");
      expect(reply).toEqual({ text: "", error: expect.stringContaining("Astra Fast") });
      commitDialogue(runtime, actor.id, question, reply);
      expect(runtime.engine.hash()).toBe(before);
      const explanation = await explainDialogue({ speaker: "npc", text: "It froze.", original: "染".repeat(700), context: user }, undefined, async (_url, init) => {
        body = String(init?.body);
        return dialogue(new Request("http://localhost/api/dialogue", init), hosted, async () =>
          Response.json(completed(JSON.stringify({ explanation: "The dye was spoiled." }))));
      });
      expect(Buffer.byteLength(body)).toBeLessThanOrEqual(10000);
      expect(explanation).toEqual({ explanation: "The dye was spoiled." });
    } finally { Object.assign(runtime, { lives }); runtime.dispose(); }
  });

  it("grounds a practitioner's response in visible symptoms and actual supplies without revealing exposure", () => {
    const resolved = resolveSetting("Doctor in London 1980", "health-dialogue");
    if ("error" in resolved) throw Error(resolved.error);
    const e = smallSession(resolved.setting, "health-dialogue");
    const actor = e.state.actors[0];
    actor.role = "Doctor";
    actor.medicalStock = { antibiotic: 2, rehydration: 0 };
    const ail = infect(e.state, "cough", e.state.player, resolved.setting, e.state.clock, "secret-exposure", "air");
    e.state.ailments = [ail];
    const runtime = new Runtime(e, { cacheTerrain: false });
    try {
      expect(dialogueContext(runtime, actor)).toContain("Visible symptoms in the player: none");
      ail.since = e.state.clock - 86400;
      const context = dialogueContext(runtime, actor);
      expect(context).toContain("Visible symptoms in the player: cough, feverishness, tiredness");
      expect(context).toContain("2 antibiotic courses");
      expect(context).not.toMatch(/secret-exposure|mortality|disease-outcome/);
    } finally { runtime.dispose(); }
  });
  it("explains the selected line and its language without creating a new dialogue turn", async () => {
    let sent: Record<string, any> | undefined;
    const request = new Request("http://localhost/api/dialogue", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.70" },
      body: JSON.stringify({ user: "Setting: prehistoric Britain.\nOn their mind: food.", provider: "haiku", realLanguage: true, explain: { dialogue: "Come eat.", original: "An invented reconstruction." } }),
    });
    const response = await dialogue(request, { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" }, async (_url, init) => {
      sent = JSON.parse(String((init as RequestInit).body));
      return reply({ explanation: "The invitation reflects their concern with food. The language is hypothetical, because no local text survives." });
    });
    expect(await response.json()).toEqual({ explanation: "The invitation reflects their concern with food. The language is hypothetical, because no local text survives." });
    expect(sent?.model).toBe("anthropic/claude-haiku-5.5");
    expect(sent?.response_format.json_schema.name).toBe("npc_explanation");
    expect(sent?.messages[1].content).toContain("Original-language line (language unnamed): An invented reconstruction.");
  });
  it("limits one caller without touching another", async () => {
    const env = { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" };
    const model = async () => reply({ dialogue: "Good day.", regard: 1 });
    const codes: number[] = [];
    for (let i = 0; i < 25; i++)
      codes.push((await dialogue(post("203.0.113.9"), env, model)).status);
    expect(codes.filter((c) => c === 200)).toHaveLength(20);
    expect(codes.filter((c) => c === 429)).toHaveLength(5);
    expect((await dialogue(post("203.0.113.10"), env, model)).status).toBe(200);
  });
  it("passes the model's regard through and refuses an out-of-range one", async () => {
    const env = { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" };
    const warm = await dialogue(
      post("198.51.100.1"),
      env,
      async () => reply({ dialogue: "Sit with me.", regard: 1 }),
    );
    expect(await warm.json()).toMatchObject({ regard: 1 });
    const absurd = await dialogue(
      post("198.51.100.2"),
      env,
      async () => reply({ dialogue: "Sit with me.", regard: 99 }),
    );
    expect(absurd.status).toBe(502);
  });
  it("passes the face the NPC wears through, and refuses one it cannot draw", async () => {
    const env = { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" };
    const cross = await dialogue(post("198.51.100.3"), env, async () =>
      reply({ dialogue: "Say that again.", regard: -1, mood: "angry" }),
    );
    expect(await cross.json()).toMatchObject({ mood: "angry", regard: -1 });
    // A line with no mood on it is a resting face, not an error.
    const quiet = await dialogue(post("198.51.100.4"), env, async () =>
      reply({ dialogue: "Mm.", regard: 0 }),
    );
    expect(await quiet.json()).not.toHaveProperty("mood");
    const invented = await dialogue(post("198.51.100.5"), env, async () =>
      reply({ dialogue: "Hm.", mood: "smouldering" }),
    );
    expect(invented.status).toBe(502);
  });
  it("asks for how the line is taken before the line itself", async () => {
    // Field order is generation order under strict mode, so the face and the
    // gauge arrive first. Streaming the text later depends on this holding.
    const env = { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" };
    let sent: Record<string, unknown> | undefined;
    await dialogue(post("198.51.100.6"), env, async (_url, init) => {
      sent = JSON.parse(String((init as RequestInit).body));
      return reply({ dialogue: "Aye.", mood: "neutral" });
    });
    const schema = (
      sent as unknown as {
        response_format: { json_schema: { schema: { properties: object } } };
      }
    ).response_format.json_schema.schema.properties;
    expect(Object.keys(schema)).toEqual([
      "mood",
      "regard",
      "trespass",
      "side",
      "action",
      "dialogue",
      "language",
      "original",
      "leave",
      "lead",
      "ask",
      "trade",
      "favour",
      "receive",
    ]);
  });
  it("generates the English meaning before translating it in real language mode", async () => {
    let sent: Record<string, any> | undefined;
    const request = new Request("http://localhost/api/dialogue", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": "198.51.100.71" },
      body: JSON.stringify({ user: "Setting: Paris, 1200 CE.", provider: "haiku", realLanguage: true }),
    });
    await dialogue(request, { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" }, async (_url, init) => {
      sent = JSON.parse(String((init as RequestInit).body));
      return reply({ dialogue: "Where are you going?", original: "Où vas-tu?", regard: 0 });
    });
    const properties = sent?.response_format.json_schema.schema.properties;
    expect(Object.keys(properties)).toEqual(["mood", "regard", "trespass", "side", "action", "dialogue", "language", "original", "leave", "lead", "ask", "trade", "favour", "receive"]);
    expect(sent?.messages[0].content).toContain("translate that exact line");
    expect(sent?.reasoning).toEqual({ effort: "low" });
  });
  it("offers the mood as a nullable enum, which is what strict mode accepts", () => {
    // Anthropic rejects an enum typed ["string", "null"], so null travels
    // as a separate branch.
    const schema = strictSchema(
      z.object({ mood: z.enum(["angry", "happy"]).optional() }),
    );
    const mood = (schema.properties as Record<string, Record<string, unknown>>)
      .mood;
    expect(mood.anyOf).toEqual([
      { type: "string", enum: ["angry", "happy"] },
      { type: "null" },
    ]);
  });
});

describe("narrator endpoint", () => {
  it("grounds a syncretist's outlook separately from their religious practice", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    const e = smallSession(start.setting, "narrator-belief");
    const actor = structuredClone(e.state.player);
    for (let i = 0; i < 1000; i++) {
      actor.id = `syncretist-${i}`;
      if (outlookOf(e.state.manifest.seed, actor, start.setting).stances[0]?.id === "temper.syncretist") break;
    }
    expect(outlookOf(e.state.manifest.seed, actor, start.setting).stances[0]?.id).toBe("temper.syncretist");
    actor.name = "Rukmini";
    actor.role = "Servant";
    actor.pos = { ...e.state.player.pos };
    e.state.actors = [actor];
    e.state.player.relations = [{ other: actor.id, kind: "servant" }];
    const scene = sceneDigest(e, "who is Rukmini");
    const belief = beliefOf(e.state.manifest.seed, actor, beliefsFor(start.setting, actor.origin?.community));
    expect(scene).toContain("your servant");
    expect(scene).not.toContain("your master");
    expect(scene).toContain("Outlook: Honours whatever power seems to answer.");
    expect(scene).toContain(`Religious practice: ${belief.system.label}; ${belief.observance} observance`);
    if (belief.keeps) expect(scene).toContain(belief.keeps);
    expect(worldCard(e)).toContain("Outlook describes attitudes, not a religious affiliation");
    expect(worldCard(e)).toContain("Religious practice:");
  });
  const turn = (ip: string) =>
    new Request("http://localhost/api/narrator", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify({ provider: "openai", system: "s", user: "u" }),
    });
  it("limits a caller, and keeps its budget separate from dialogue's", async () => {
    const env = { OPENAI_API_KEY: "test", OPENROUTER_API_KEY: "test" };
    const model = async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: JSON.stringify({ narration: "x" }) } }],
        }),
        { status: 200 },
      );
    const codes: number[] = [];
    for (let i = 0; i < 15; i++)
      codes.push((await narrator(turn("192.0.2.5"), env, model)).status);
    expect(codes.filter((c) => c === 429)).toHaveLength(3);
    // Spending the narrator budget must not close dialogue to the same player.
    const chat = await dialogue(
      post("192.0.2.5"),
      env,
      async () => reply({ dialogue: "Still here.", regard: 0 }),
    );
    expect(chat.status).toBe(200);
  });
});

describe("a conversation leaves a trace", () => {
  it("distinguishes mutual affection from a partner and a namesake, even when wary", async () => {
    const start = resolveSetting("A housewife in Kochi 360 CE", "aim-1025");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(smallSession(start.setting), { cacheTerrain: false });
    const s = runtime.engine.state;
    const [other, namesake] = s.actors.filter(a => a.householdId !== s.player.householdId);
    runtime.modelFetch = async () => new Response(JSON.stringify({ text: "Yes?" }));
    const ask = async () => (await dialogueTurn(runtime, other.id, "Are we married?", [])).context;
    other.name = namesake.name = "Krishna";
    other.trust = 0;
    s.bonds = [{ kind: "beloved", with: other.id, mutual: true, secret: true }];
    const context = await ask();
    expect(context).toContain("You and the player have feelings for each other");
    expect(context).toContain("not married to each other");
    expect(context).toContain("Keep it private");
    expect(context).not.toContain("Has not met the player");
    expect(dialogueContext(runtime, namesake)).not.toContain("feelings for each other");
    other.trust = -1;
    expect(dialogueContext(runtime, other)).toMatch(/feelings for each other.*distrust/);
    s.bonds = [{ kind: "beloved", with: other.id, mutual: true, opposed: true }];
    expect(dialogueContext(runtime, other)).toContain("Your family opposes the relationship.");
    // Partner relation overrides a still-mutual beloved bond and shows up symmetrically in Family, kinOf, and lifeOutline.
    s.player.relations = [{ other: other.id, kind: "partner" }];
    const asymPlayer = await ask();
    expect(asymPlayer).toContain("your partner");
    expect(asymPlayer).not.toContain("not married");
    expect(asymPlayer).toContain(`partner ${s.player.name} (the player)`);
    expect(lifeOutline(runtime, other).events.join(" ")).toContain(s.player.name);
    s.player.relations = [];
    other.relations = [{ other: s.player.id, kind: "partner" }];
    const asymActor = await ask();
    expect(asymActor).toContain("your partner");
    expect(asymActor).not.toContain("not married");
    expect(dialogueContext(runtime, other)).toContain("distrust");
    expect(kinOf(s).some((k) => k.kind === "partner" && k.actor.id === other.id)).toBe(true);
    // Unreciprocated beloved bond does not trigger mutual feelings once partner relation is removed.
    other.relations = [];
    s.bonds[0].mutual = false;
    expect(dialogueContext(runtime, other)).not.toContain("feelings for each other");
    // Two actors with undefined householdId are not household members and do not disable favours.
    s.player.householdId = undefined;
    other.householdId = undefined;
    other.trust = 1;
    const noHousehold = dialogueContext(runtime, other);
    expect(noHousehold).not.toContain("member of your household");
    if (runtime.engine.favourTargets(other)) expect(noHousehold).toContain("ask a favour");
  });

  it("never leaks beloved bonds onto wanderers, young heirs, or newcomer replacements", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    // Wanderer starts never fabricate local beloved bonds.
    const wanderSetting = { ...start.setting, environment: { ...start.setting.environment!, start: "wanderer" as const } };
    const wanderEngine = smallSession(wanderSetting, "wander-bonds");
    wanderEngine.state.player.age = 30;
    wanderEngine.state.player.relations = [];
    expect(bondsFor(wanderEngine.state, start.setting).length).toBeGreaterThan(0);
    expect(bondsFor(wanderEngine.state, wanderSetting)).toEqual([]);
    // Asymmetric partner relation prevents bondsFor from creating a beloved bond.
    const spouse = wanderEngine.state.actors.find((a) => a.kind === "human" && a.id !== "player")!;
    spouse.relations = [{ other: "player", kind: "partner" }];
    expect(bondsFor(wanderEngine.state, start.setting).some((b) => b.kind === "beloved")).toBe(false);
    // Heir succession clears the dead player's personal bonds.
    const heirEngine = smallSession(start.setting, "heir-bonds");
    const hs = heirEngine.state;
    const hh = hs.households!.find((h) => h.members.includes("player"))!;
    const heir = hs.actors.find((a) => a.householdId === hh.id && a.id !== "player")!;
    const outsider = hs.actors.find((a) => a.kind === "human" && a.householdId !== hh.id)!;
    heir.age = 12;
    hs.bonds = [{ kind: "beloved", with: outsider.id, mutual: true }];
    hs.player.dead = "fever";
    expect(heirEngine.becomeKin(heir.id)).toBe(true);
    expect(hs.bonds).toEqual([]);
    const heirRuntime = new Runtime(heirEngine, { cacheTerrain: false });
    expect(dialogueContext(heirRuntime, outsider)).not.toContain("feelings for each other");
    // In-place newcomer replacement across years clears bonds pointing at the reused actor ID.
    const yearsEngine = smallSession(start.setting, "years-bonds");
    const ys = yearsEngine.state;
    const seed = ys.manifest.seed;
    const target = ys.actors.find((a) => a.kind === "human" && a.householdId !== ys.player.householdId && random(seed, "years-town", a.id, "newcomer") < 0.7)!;
    const oldName = target.name;
    target.age = 95;
    ys.bonds = [{ kind: "beloved", with: target.id, mutual: true }];
    const life = liveYears(yearsEngine);
    const later = liveOn(yearsEngine, life, life.from + 10);
    const replaced = later.state.actors.find((a) => a.id === target.id)!;
    expect(replaced).toBeDefined();
    expect(replaced.name).not.toBe(oldName);
    expect(later.state.bonds?.some((b) => b.with === target.id)).toBe(false);
    const laterRuntime = new Runtime(later, { cacheTerrain: false });
    expect(dialogueContext(laterRuntime, replaced)).not.toContain("feelings for each other");
  });

  it("records what was said on the person spoken to, and reads it back", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(
      smallSession(start.setting, "dialogue-test"),
      { cacheTerrain: false },
    );
    const state = runtime.engine.state;
    const actor = state.actors.find((a) => a.kind === "human");
    if (!actor) throw Error("No one to speak with.");
    // Stand next to them; the intent is refused at a distance like any other.
    state.player.pos = { ...actor.pos };
    const trust = actor.trust;
    expect(dialogueContext(runtime, actor)).not.toContain("remembers you saying");
    // How they know the player comes from where both live, not from talk alone.
    expect(dialogueContext(runtime, actor)).toMatch(/member of your household|your (?:partner|parent|child|master|apprentice|servant)|Neighbours|friend of yours|trade|knows everyone|around the quarter|Has not met/);

    runtime.narrate([
      { type: "converse", with: actor.id, said: "I asked about the ford", told: "It floods every spring.", delta: 1 },
    ]);
    expect(actor.trust).toBe(trust + 1);
    expect(actor.memories.at(-2)).toContain("I asked about the ford");
    expect(dialogueContext(runtime, actor)).toContain("I asked about the ford");
    expect(dialogueContext(runtime, actor)).toContain('What you told the player in earlier talk: "It floods every spring."');
    expect(dialogueContext(runtime, actor)).not.toContain("Your memories, oldest first");
  });
  it("mourns the dead on the household's record rather than invented ones", async () => {
    const start = resolveSetting("knoxville 1790");
    if (!("setting" in start)) throw Error("Fixture setting");
    const runtime = new Runtime(smallSession(start.setting, "loss"), { cacheTerrain: false });
    const state = runtime.engine.state;
    const household = state.households!.find((h) => h.id !== state.player.householdId && state.actors.some((a) => a.householdId === h.id && !/-member-/.test(a.id)))!;
    const head = state.actors.find((a) => a.householdId === household.id && !/-member-/.test(a.id))!;
    let context = "";
    runtime.modelFetch = async (_url, init) => {
      context = JSON.parse(String(init?.body)).user;
      return new Response(JSON.stringify({ text: "Morning.", regard: 0 }));
    };
    household.history = [{ year: start.setting.year - 1, kind: "died", as: "daughter" }];
    await dialogueTurn(runtime, head.id, "How is your family?", []);
    expect(context).toContain("- Lost: their daughter, last year, and it is still raw.");
    household.history = [];
    await dialogueTurn(runtime, head.id, "How is your family?", []);
    expect(context).not.toMatch(/Lost: (a baby of their own|a first husband or wife|their (mother|father|daughter))/);
  });
  it("refuses an exchange with someone out of reach", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(
      smallSession(start.setting, "dialogue-test"),
      { cacheTerrain: false },
    );
    const state = runtime.engine.state;
    const actor = state.actors.find((a) => a.kind === "human");
    if (!actor) throw Error("No one to speak with.");
    state.player.pos = { ...actor.pos, x: actor.pos.x + 40 };
    const before = actor.memories.length;
    runtime.narrate([
      { type: "converse", with: actor.id, said: "shouted across town", delta: 2 },
    ]);
    expect(actor.memories).toHaveLength(before);
  });
  it("walks off when they have had enough", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(
      smallSession(start.setting, "dialogue-test"),
      { cacheTerrain: false },
    );
    const state = runtime.engine.state;
    const actor = state.actors.find((a) => a.kind === "human" && a.pos.space === "outside");
    if (!actor) throw Error("No one to speak with.");
    state.player.pos = { ...actor.pos, x: actor.pos.x - 1 };
    actor.trust = 3;
    runtime.narrate([
      { type: "converse", with: actor.id, said: "fuck your hoop", delta: -3, leave: "away" },
    ]);
    expect(actor.errand?.label).toBe("Walking it off");
    expect(actor.trust).toBe(-3);
    // The conversation holds them; they go once it is over.
    runtime.engine.advance(60);
    expect(actor.activity).toBe("Walking it off");
    expect(Math.hypot(actor.pos.x - state.player.pos.x, actor.pos.y - state.player.pos.y)).toBeGreaterThan(3);
  });
  it("remembers being bumped a moment ago", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(
      smallSession(start.setting, "dialogue-test"),
      { cacheTerrain: false },
    );
    const state = runtime.engine.state;
    const actor = state.actors.find((a) => a.kind === "human" && a.householdId !== state.player.householdId);
    if (!actor) throw Error("No one to speak with.");
    state.player.pos = { ...actor.pos, x: actor.pos.x - 1 };
    runtime.command({ type: "move", dx: 1, dy: 0 });
    expect(dialogueContext(runtime, actor)).toContain("bumped into you");
  });
  it("reflects paused help asks and work invitations in dialogueContext", () => {
    const start = resolveSetting("knoxville 1790");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(smallSession(start.setting, "dialogue-help"), { cacheTerrain: false });
    const state = runtime.engine.state;
    const actor = state.actors.find((a) => a.kind === "human" && a.householdId !== state.player.householdId)!;
    actor.role = "Fisher";
    actor.trust = 2;
    const work = runtime.engine.helpWith(actor)!;
    expect(dialogueContext(runtime, actor)).toContain(work.what);
    actor.trust = -3;
    state.asks = [{ id: "h1", kind: "help", by: actor.id, what: work.what, task: work.task, meet: actor.work, accepted: true, at: state.clock, until: state.clock + 86400 }];
    expect(dialogueContext(runtime, actor)).toContain("won't work together right now");
    runtime.dispose();
  });
  it("gives Oaxaca speakers local possibilities, not an eastern seaboard default", () => {
    const start = resolveSetting("Weaver in Oaxaca 1650", "playtest");
    if ("error" in start) throw Error(start.error);
    const { lon, lat, year } = start.setting;
    expect(languageWindow(lon, lat, 1450)?.id).toBe("meso-oaxaca");
    for (const date of [year, 1520, 1700, 1850]) {
      const brief = languageBrief(lon, lat, date);
      expect(brief).not.toMatch(/Algonquian|eastern seaboard|best guess/);
      for (const language of ["Zapotec", "Mixtec", "Spanish"]) expect(brief).toContain(language);
    }
    expect(languageBrief(-70, 45, year)).toContain("Algonquian");
    expect(languageBrief(-78.3, 37.6, 1700)).toContain("Algonquian");
  });
  it("routes formal complaints to the city magistrate's staff only in urban Kyoto during their tenure", () => {
    const start = resolveSetting("Dyer in Kyoto 1750", "playtest");
    if ("error" in start) throw Error(start.error);
    const { setting } = start;
    const officer = "the city magistrate's officer";
    const keeper = orderKeeper(setting);
    expect(keeper.who).toBe(officer);
    expect(keeper.hall?.test(civicProfile(setting).label)).toBe(true);
    const snapped = orderKeeper({ ...setting, ...tileCentre(mapForCoordinate(setting)) });
    expect(snapped.who).toBe(officer);
    expect(snapped.hall?.test(civicProfile(setting).label)).toBe(true);
    expect(orderKeeper({ ...setting, year: 1667 }).who).not.toBe(officer);
    expect(orderKeeper({ ...setting, year: 1668 }).who).toBe(officer);
    expect(orderKeeper({ ...setting, year: 1867 }).who).toBe(officer);
    expect(orderKeeper({ ...setting, year: 1868 }).who).toBe("the police");
    expect(orderKeeper({ ...setting, settlement: "village" }).who).toBe("the village headman");
    const basin = resolveSetting("Kyoto Basin 1750", "playtest");
    if ("error" in basin) throw Error(basin.error);
    expect(orderKeeper(basin.setting).who).toBe(officer);
    const coord = parseScenarioUrl("/1750/@35.01,135.77", "", "playtest");
    if (!coord) throw Error("Expected Kyoto coordinate start.");
    expect(orderKeeper(coord.setting).who).toBe(officer);
    const osaka = resolveSetting("Osaka 1750", "playtest");
    if ("error" in osaka) throw Error(osaka.error);
    expect(orderKeeper(osaka.setting).who).not.toBe(officer);
    expect(orderKeeper({ ...osaka.setting, ...tileCentre(mapForCoordinate(osaka.setting)) }).who).not.toBe(officer);
  });
  it("resolves a deep-time language from coordinates, not the modern place name", () => {
    // Karaganda, 2269 BCE: once answered in modern Kazakh.
    expect(languageWindow(73.1, 49.8, -2269)?.id).toBe("kazakh-pre-sintashta");
    expect(languageBrief(73.1, 49.8, -2269)).toMatch(/^Language: best guess Post-Botai/);
    expect(languageWindow(73.1, 49.8, -13000)?.id).toBe("paleo-north-asia");
    expect(languageWindow(-100, 40, -13000)?.id).toBe("paleo-anywhere");
    expect(languageWindow(2.35, 48.85, 1200)?.id).toBe("medieval-romance");
    expect(languageWindow(-0.1, 51.5, 100)?.id).toBe("eu-roman-britain");
    expect(languageWindow(2.35, 48.85, 1850)).toBeUndefined();
    // One box for the subcontinent once gave Kerala Old Indo-Aryan.
    expect(languageWindow(76.3, 10, -1000)?.id).toBe("sa-peninsula-early");
    expect(languageWindow(72.4, 34.8, -1500)?.id).toBe("sa-proto-indo-aryan");
  });
});


function funeralConversation(trust: number) {
  const start = resolveSetting("Central India 813 BCE", "funeral-dialogue");
  if ("error" in start) throw Error(start.error);
  const runtime = new Runtime(smallSession(start.setting, "funeral-dialogue"), { cacheTerrain: false });
  const state = runtime.engine.state;
  const actor = state.actors.find((a) => a.householdId !== state.player.householdId)!;
  actor.name = "Shatrughna";
  if (actor.origin) actor.origin.sex = "male";
  if (actor.appearance?.physique) actor.appearance.physique.sex = "male";
  actor.trust = trust;
  actor.memories = ["spoke:0:We met here before."];
  state.player.pos = { ...actor.pos };
  actor.relations = (actor.relations ?? []).filter((r) => r.other !== state.player.id);
  if (trust > 0) actor.relations = [{ other: state.player.id, kind: "friend" }];
  state.plot = {
    id: "feast", title: "A Neighbour's Feast", wording: 2,
    words: { host: actor.name, hostRole: actor.role, why: "has buried a parent", occasion: "funeral feast", amount: "four measures of rice", due: "by sundown" },
    cast: { host: actor.id }, began: state.clock, deadline: state.clock + 14400,
    owed: 4, total: 4, fired: [],
  };
  return { runtime, actor };
}

describe("what a speaker knows of other people", () => {
  // Three households far apart, of different quarters and workplaces: nobody knows anybody until a case says so.
  const town = () => {
    const start = resolveSetting("A housewife in Kochi 360 CE", "aim-1025");
    if ("error" in start) throw Error(start.error);
    const runtime = new Runtime(smallSession(start.setting), { cacheTerrain: false });
    runtime.modelFetch = async () => new Response(JSON.stringify({ text: "Yes?" }));
    const s = runtime.engine.state;
    const settle = (household: number, x: number) => {
      const h = s.households![household];
      h.home = { x, y: 0, space: "outside" };
      for (const a of s.actors) if (a.householdId === h.id) a.home = { ...h.home };
    };
    s.households!.forEach((_, i) => settle(i, i * 100));
    s.actors.forEach((a, i) => {
      a.origin = { ...a.origin!, community: `quarter-${i}` };
      a.work = { x: i * 50, y: 90, space: "outside" };
      a.relations = [];
      a.trust = 1;
    });
    const [, , speaker, , first, second] = s.actors;
    first.role = "Fishmonger";
    second.role = "Housewife";
    const near = (x = 110) => settle(2, x);
    const ask = async (line: string, who = speaker, history: DialogueLine[] = []) => (await dialogueTurn(runtime, who.id, line, history)).context ?? "";
    return { runtime, s, speaker, first, second, near, ask };
  };
  const added = (context: string) => context.split("\n").filter((line) => /The player named|you know:|nobody living here|You heard this|Whose it was/.test(line)).join("\n");

  it("tells people of one name apart, and says when the speaker has a namesake", async () => {
    const { runtime, s, speaker, first, second, near, ask } = town();
    first.name = second.name = "Kavitha";
    // Workplaces a few tiles apart and nothing else in common: near each other, not colleagues.
    first.work = { ...speaker.work, x: speaker.work.x + 6 };
    second.work = { ...speaker.work, x: speaker.work.x - 6 };
    second.role = "Net Maker";
    const nearby = await ask("Where is Kavitha?");
    expect(nearby).toContain("You know two: Kavitha, a fishmonger, works near you; Kavitha, a net maker, works near you.");
    expect(nearby).not.toMatch(/works where you do|works with you|colleague/);
    second.role = "Housewife";
    near();
    expect(await ask("where is kavitha's stall?")).toContain('The player named "Kavitha". You know two: Kavitha, a fishmonger, a neighbour; Kavitha, a housewife, a neighbour. If it is not clear which they mean, ask which, or say which you take them to mean.');
    second.role = "Fishmonger";
    first.age = 40;
    expect(await ask("Where is Kavitha?")).toContain("Kavitha, a fishmonger, a neighbour, the older; Kavitha, a fishmonger, a neighbour, the younger");
    // Still there two lines later, when the player no longer says the name.
    expect(await ask("The one who sells fish.", speaker, [{ speaker: "player", text: "Where is Kavitha?" }, { speaker: "npc", text: "Which one?" }])).toContain("You know two: Kavitha");
    expect(await ask("Where is Kavitha?", speaker, [{ speaker: "npc", text: "What do you want?" }])).not.toContain("does not end with a question");
    expect(await ask("How is the catch?", first)).toContain("Another Kavitha you know: a fishmonger, of your household.");
    speaker.relations = [{ other: first.id, kind: "friend" }];
    const friend = await ask("Where is Kavitha?");
    expect(friend).toContain("Kavitha, a fishmonger, your friend; Kavitha, a fishmonger, a neighbour");
    expect(friend).not.toContain("partner");
    speaker.name = "Kavitha";
    expect(dialogueContext(runtime, speaker)).toContain("Others called Kavitha you know: a fishmonger, your friend; a fishmonger, a neighbour.");
    expect(await ask("Do you know Kavitha?")).toContain("Besides yourself you know two");
    const ids = [...s.actors.map((a) => a.id), ...s.objects.map((o) => o.id), ...s.households!.map((h) => h.id), ...runtime.engine.world.places.map((place) => place.id)];
    for (const id of ids) expect(added(await ask("Do you know Kavitha?"))).not.toContain(id);
  });

  it("admits ignorance of a townsperson only when nothing else in the prompt names them", async () => {
    const { s, speaker, first, second, near, ask } = town();
    first.name = "Kavitha";
    expect(await ask("Do you know Kavitha?")).toContain("You know nobody living here called Kavitha. Say so rather than guess.");
    expect(added(await ask("Do you know Meenakshi?"))).toBe("");
    expect(added(await ask("How is the work going?"))).toBe("");
    speaker.figure = { real: true };
    expect(await ask("Do you know Kavitha?")).not.toContain("nobody living here");
    delete speaker.figure;
    // Thirty tiles puts a household on the favour list though it is past neighbour range.
    near(128);
    const favour = await ask("Do you know Kavitha?");
    expect(favour).toContain("Kavitha (fishmonger)");
    expect(favour).not.toContain("nobody living here");
    near(200);
    speaker.word = [{ act: "Kavitha's household owes money and cannot pay", tone: -3, at: s.clock, hops: 1, about: first.id }];
    expect(await ask("Do you know Kavitha?")).not.toContain("nobody living here");
    // Children of different houses are not tied by sharing a place to be.
    speaker.word = [];
    speaker.age = first.age = 9;
    first.work = { ...speaker.work };
    expect(await ask("Do you know Kavitha?")).toContain("nobody living here");
    first.name = "Selvi";
    second.name = "Kavitha";
    second.role = "Pickpocket";
    near();
    const covert = await ask("Do you know Kavitha?");
    expect(covert).toContain("You know one: Kavitha, a neighbour.");
    expect(covert.toLowerCase()).not.toContain("pickpocket");
    // Mutual beloved across town knows the player by name; unreciprocated does not.
    near(200);
    s.player.name = "Malini";
    s.bonds = [{ kind: "beloved", with: speaker.id, mutual: true }];
    expect(await ask("Do you know Malini?")).toContain('The player named "Malini". You know one: Malini, the player themself.');
    s.bonds[0].mutual = false;
    expect(await ask("Do you know Malini?")).toContain("You know nobody living here called Malini.");
    // Short particles like "no" in multi-word names do not suppress the nobody line via outdoor prompt text.
    first.name = "Taira no Tada";
    expect(await ask("Do you know Taira no Tada?")).toContain("You know nobody living here called Taira no Tada.");
  });

  it("takes a name as the player would mean it", async () => {
    const { speaker, first, second, near, ask } = town();
    near();
    first.name = "May";
    second.name = "King";
    expect(added(await ask("May I come in? Who is the king here?"))).toBe("");
    expect(await ask("I spoke to May yesterday.")).toContain('The player named "May".');
    first.name = "染子";
    expect(await ask("Do you know 染子?")).toContain('The player named "染子".');
    first.name = "Li";
    expect(added(await ask("li is a word, and so is an."))).toBe("");
    expect(await ask("Is Li here?")).toContain('The player named "Li".');
    first.name = "Taira no Tada";
    expect(await ask("is taira no tada about?")).toContain('The player named "Taira no Tada". You know one: Taira no Tada, a fishmonger, a neighbour.');
    // Names in the newest line win when earlier turns mentioned other people, and repeated lines stay in window.
    second.name = "Anand";
    const history: DialogueLine[] = [
      { speaker: "player", text: "Where is Anand?" },
      { speaker: "player", text: "Where is Taira no Tada?" },
      { speaker: "player", text: "How is the weather?" },
    ];
    const latest = await ask("Where is Anand?", speaker, history);
    expect(latest).toContain('The player named "Anand".');
    first.name = "A(b[";
    expect(typeof await ask("Do you know A(b[?")).toBe("string");
  });

  it("keeps what was heard apart from what was seen, and is guarded only about hearsay", async () => {
    const { runtime, s, speaker, first, second, near, ask } = town();
    near();
    speaker.role = "Trader";
    first.name = "Kavitha";
    const story = { act: "made off with", object: "fish basket", victim: first.id, tone: -4, at: s.clock, hops: 1, from: second.id };
    // engine.provoke() records victim: witness.id and precedes hear() for bystander witnesses.
    speaker.word = [{ act: "made off with fish basket", victim: second.id, tone: -4, at: s.clock, hops: 1, from: second.id }, story];
    speaker.trust = -1;
    const heard = await ask("I was carrying them for her.");
    expect(heard.match(/told you the player/g)).toHaveLength(1);
    expect(heard).toContain(`${second.name} is a housewife, a neighbour. Kavitha is a fishmonger, a neighbour. You heard this; you did not see it.`);
    expect(heard).toContain("Guarded, not silent");
    expect(heard).not.toContain("Curt and cold");
    // A memory of their own leads while they hold a story; without one the life opens as it always did.
    expect(heard).toMatch(/Life story: At \d+ /);
    expect(dialogueContext(runtime, second)).toMatch(/Life story: By 360 CE /);
    const moves = new Set<string>();
    for (let turn = 0; turn < 40; turn++) {
      s.clock += 1;
      moves.add(/This turn: ([^.]+)/.exec(await ask("I was carrying them for her."))?.[1] ?? "");
    }
    expect([...moves].sort()).toEqual(["", "ask where the fish basket is now", "ask who else saw it", "say what it would take for you to believe them"]);
    // Seeing it, or being the one wronged, is not hearsay and is not softened.
    s.objects.push({ id: "basket-7", kind: "container", name: "Fish basket", sprite: "chest", pos: { ...speaker.pos }, inventory: {}, owner: first.id });
    speaker.memories.push("Saw player pick up basket-7");
    const seen = await ask("I was carrying them for her.");
    expect(seen).toContain("This happened; it is not hearsay, and you have not forgotten it. Whose it was: Kavitha is a fishmonger, a neighbour.");
    expect(seen).toContain("Curt and cold");
    expect(seen).not.toContain("Guarded, not silent");
    speaker.memories.pop();
    speaker.terror = { cause: "assault", fight: false, place: speaker.pos.space, until: s.clock + 60 };
    for (let turn = 0; turn < 15; turn++) {
      s.clock += 1;
      expect(await ask("I was carrying them for her.")).not.toContain("This turn:");
    }
    delete speaker.terror;
    speaker.wronged = s.clock;
    expect(await ask("I was carrying them for her.")).not.toContain("Guarded, not silent");
    // A question about something else still finds its own line first.
    speaker.wronged = undefined;
    const place = runtime.lives.meet(speaker).outline.events.find((line) => !/^At \d+ /.test(line))!;
    expect(runtime.lives.recall(speaker, place.match(/[\p{L}]{7,}/gu)!.slice(0, 4).join(" ")).startsWith(place)).toBe(true);
  });

  it("keeps the name line when the prompt is cut to fit", async () => {
    const { speaker, first, near, ask } = town();
    near();
    first.name = "Kavitha";
    const history: DialogueLine[] = Array.from({ length: 24 }, () => ({ speaker: "npc", text: "word ".repeat(120) }));
    const context = await ask("Where is Kavitha?", speaker, history);
    expect(context.length).toBeLessThanOrEqual(8000);
    expect(context).toContain('The player named "Kavitha". You know one: Kavitha, a fishmonger, a neighbour.');
  });

  it("handles family-personal, hyphenated, apostrophe, workplace, dead, and outlaw edge cases", async () => {
    const { runtime, s, speaker, first, second, near, ask } = town();
    // Localized covert outlaw labels are hidden while open roles stay public.
    for (const role of ["Pickpocket", "Suri", "Footpad", "Mugger", "Highwayman", "Brigand", "Dacoit", "Bandido", "Spy"]) {
      expect(publicRole(role)).toBe("");
    }
    expect(publicRole("Fishmonger")).toBe("fishmonger");
    expect(publicRole("Crispy Baker")).toBe("crispy baker");
    // Nearby workplace tie keeps acquaintance and knownAs consistent.
    near(200);
    s.player.name = "Malini";
    s.player.work = { ...speaker.work, x: speaker.work.x + 3 };
    const coworker = await ask("Do you know Malini?");
    expect(coworker).toContain('The player named "Malini". You know one: Malini, the player themself.');
    expect(coworker).not.toContain("Has not met the player before.");
    // Time-travel year mismatch suppresses knownAs for the player too.
    runtime.timeTravel = { currentYear: 1900, origin: { world: { pack: { setting: { year: 360 } } } } } as unknown as Runtime["timeTravel"];
    expect(await ask("Do you know Malini?")).toContain("You know nobody living here called Malini.");
    runtime.timeTravel = undefined;
    // Family-personal names match by personal name rather than family surname.
    speaker.name = "Wang Lan";
    speaker.origin = { ...speaker.origin!, namePersonal: "Lan" };
    first.name = "Wang Ming";
    first.origin = { ...first.origin!, namePersonal: "Ming" };
    first.householdId = speaker.householdId;
    speaker.relations = [{ other: first.id, kind: "partner" }];
    expect(dialogueContext(runtime, speaker)).not.toMatch(/(?:Another|Others called) Wang you know/);
    expect(await ask("Where is Ming?")).toContain('The player named "Ming". You know one: Wang Ming');
    // Apostrophe surnames stay intact instead of falling back to a known first-name twin.
    speaker.relations = [];
    first.householdId = s.households![0].id;
    s.households![2].members = s.households![2].members.filter((id) => id !== first.id);
    s.households![0].members.push(first.id);
    near();
    first.name = "Méabh O'Brien";
    second.name = "Méabh Kelly";
    expect(await ask("Do you know Méabh O'Brien?")).toContain("You know nobody living here called Méabh O'Brien.");
    // Hyphenated names in context do not contradict themselves; unrelated shared words do not suppress nobody-here.
    first.name = "Min-jun";
    speaker.word = [{ act: "Min-jun's household owes money", tone: -3, at: s.clock, hops: 1, about: first.id }];
    expect(await ask("Do you know Min-jun?")).not.toContain("nobody living here");
    first.name = "Taira no Tada";
    second.name = "Taira no Kiyomori";
    speaker.word = [{ act: "Taira no Kiyomori's household owes money", tone: -3, at: s.clock, hops: 1, about: second.id }];
    expect(await ask("Do you know Taira no Tada?")).toContain("You know nobody living here called Taira no Tada.");
    // Gossip-only words (w.about) do not swap LifeBook.recall to a personal memory.
    expect(runtime.lives.recall(speaker)).toMatch(/^By 360 CE /);
    // Dead actors in hearsay are described in past tense, not as living strangers.
    first.name = "Kavitha Devi";
    first.dead = "fever";
    speaker.word = [{ act: "made off with", object: "fish basket", victim: first.id, tone: -2, at: s.clock, hops: 1, from: second.id }];
    const deadCtx = await ask("What happened?");
    expect(deadCtx).toContain("Kavitha Devi was a fishmonger, now dead.");
    expect(deadCtx).not.toContain("Kavitha Devi is ");
    first.dead = undefined;
    // Three same-role namesakes of distinct ages get distinct labels; same-age twins fall back to household.
    const third = s.actors[3];
    for (const h of s.households!) h.members = h.members.filter((id) => id !== first.id && id !== second.id && id !== third.id);
    s.households![2].members.push(first.id, second.id, third.id);
    for (const [a, age] of [[first, 50], [second, 35], [third, 20]] as const) {
      a.name = "Kavitha"; a.role = "Fishmonger"; a.age = age; a.householdId = s.households![2].id;
    }
    const three = await ask("Where is Kavitha?");
    expect(three).toContain("about 50");
    expect(three).toContain("about 35");
    expect(three).toContain("about 20");
    expect(three.match(/the older/g)?.length ?? 0).toBe(0);
    // Same-age same-role twins fall back to household head name when they are not the head.
    third.age = 35;
    s.households![2].members = [first.id, second.id, third.id];
    const head = first.name;
    const sameAge = await ask("Where is Kavitha?");
    expect(sameAge).toContain(`about 35, of ${head}'s household`);
    // Non-theft, pre-articled vehicle, 3-hop, trust < -4, and asked-question guards on heardOnly / dialogueMove.
    speaker.trust = -1;
    speaker.word = [{ act: "struck", object: first.name, victim: first.id, tone: -2, at: s.clock, hops: 1, from: second.id }];
    for (let i = 0; i < 25; i++) {
      s.clock += 1;
      expect(await ask("Nothing happened.")).not.toContain(`ask where the ${first.name} is now`);
    }
    speaker.word = [{ act: "made off with", object: "fish basket", victim: first.id, tone: -1, at: s.clock, hops: 3, from: second.id }];
    for (let i = 0; i < 25; i++) {
      s.clock += 1;
      expect(await ask("Nothing happened.")).not.toContain("fish basket");
    }
    speaker.word = [{ act: "took", object: "the delivery truck", victim: first.id, tone: -2, at: s.clock, hops: 1, from: second.id }];
    const truckMoves = new Set<string>();
    for (let i = 0; i < 40; i++) {
      s.clock += 1;
      truckMoves.add(/This turn: ([^.]+)/.exec(await ask("Nothing happened."))?.[1] ?? "");
    }
    expect(truckMoves.has("ask where the delivery truck is now")).toBe(true);
    expect([...truckMoves].some((m) => m.includes("the the "))).toBe(false);
    for (let i = 0; i < 15; i++) {
      s.clock += 1;
      expect(await ask("Yes.", speaker, [{ speaker: "npc", text: "Really?" }])).not.toContain("This turn:");
    }
    speaker.trust = -5;
    expect(await ask("Hello.")).not.toContain("Guarded, not silent");
  });

  it("respects phrase separators, possessives, covered spans, NFC, article stripping, and boundary ties", async () => {
    const { runtime, s, speaker, first, second, near, ask } = town();
    const third = s.actors[3];
    // Possessives on non-final tokens and punctuation separators never merge into a stranger's full name.
    for (const h of s.households!) h.members = h.members.filter((id) => id !== first.id && id !== second.id && id !== third.id);
    s.households![0].members.push(first.id);
    first.householdId = s.households![0].id;
    s.households![2].members.push(second.id, third.id);
    second.householdId = s.households![2].id;
    third.householdId = s.households![2].id;
    near();
    first.name = "John Green";
    first.origin = { ...first.origin!, namePersonal: "John" };
    second.name = "John Carter";
    second.origin = { ...second.origin!, namePersonal: "John" };
    const cloak = await ask("Have you seen John's green cloak?");
    expect(cloak).toContain('The player named "John". You know one: John Carter');
    expect(cloak).not.toContain("John Green");
    // Context text with "John's green" or punctuation between names does not suppress nobody-living-here.
    speaker.word = [{ act: "John's green cloak went missing", tone: -2, at: s.clock, hops: 1, about: third.id }];
    expect(await ask("Do you know John Green?")).toContain("You know nobody living here called John Green.");
    first.name = "Wang Wei";
    first.origin = { ...first.origin!, namePersonal: "Wei" };
    second.name = "Chen Wei";
    second.origin = { ...second.origin!, namePersonal: "Wei" };
    const splitPunct = await ask("Did you ask Wang? Wei told me to check.");
    expect(splitPunct).toContain('The player named "Wei". You know one: Chen Wei');
    expect(splitPunct).not.toContain("Wang Wei");
    speaker.word = [{ act: "Saw Wang, Wei ran off", tone: -2, at: s.clock, hops: 1, about: third.id }];
    expect(await ask("Do you know Wang Wei?")).toContain("You know nobody living here called Wang Wei.");
    // Multi-word namePersonal sub-phrases are not emitted after a longer full-name match, including 5+ token names.
    first.name = "Abdul Rahman al-Ansari";
    first.origin = { ...first.origin!, namePersonal: "Abdul Rahman" };
    second.name = "Abdul Rahman al-Tamimi";
    second.origin = { ...second.origin!, namePersonal: "Abdul Rahman" };
    third.name = "Fatima";
    third.origin = { ...third.origin!, namePersonal: "Fatima" };
    const ansari = added(await ask("Do you know Abdul Rahman al-Ansari?"));
    expect(ansari).toBe("You know nobody living here called Abdul Rahman al-Ansari. Say so rather than guess.");
    const both = added(await ask("Have you seen Abdul Rahman al-Tamimi and Fatima?"));
    expect(both).toContain('The player named "Abdul Rahman al-Tamimi".');
    expect(both).toContain('The player named "Fatima".');
    first.name = "Abdul Rahman ibn Abdul Rahman";
    const fiveToken = added(await ask("Do you know Abdul Rahman ibn Abdul Rahman?"));
    expect(fiveToken).toBe("You know nobody living here called Abdul Rahman ibn Abdul Rahman. Say so rather than guess.");
    // NFD-decomposed accented names match NFC actors.
    second.name = "János";
    second.origin = { ...second.origin!, namePersonal: "János" };
    expect(await ask(`Where is ${"János".normalize("NFD")}?`)).toContain('The player named "János". You know one: János');
    // telling() strips leading articles from pre-articled Word.object values.
    const nameOf = (id: string) => (id === first.id ? "Kavitha" : undefined);
    expect(telling({ act: "took", object: "the delivery truck", victim: first.id, tone: -2, at: s.clock, hops: 1 }, nameOf)).toBe("took Kavitha's delivery truck");
    expect(telling({ act: "took", object: "the delivery truck", victim: first.id, tone: -2, at: s.clock, hops: 2 }, nameOf)).toBe("took a delivery truck");
    expect(telling({ act: "took", object: "a car", victim: first.id, tone: -2, at: s.clock, hops: 2 }, nameOf)).toBe("took a car");
    expect(telling({ act: "took", object: "an ox", victim: first.id, tone: -2, at: s.clock, hops: 2 }, nameOf)).toBe("took an ox");
    // All-same-age same-role namesakes fall back to household head without "about <age>".
    second.name = "Kavitha"; second.role = "Fishmonger"; second.age = 35;
    third.name = "Kavitha"; third.role = "Fishmonger"; third.age = 35;
    s.households![2].members = [second.id, third.id];
    const twins = await ask("Where is Kavitha?");
    expect(twins).toContain("of Kavitha's household");
    expect(twins).not.toContain("about 35");
    // Dead kin in hearsay names the prior tie in past tense.
    second.dead = "fever";
    speaker.relations = [{ other: second.id, kind: "partner" }];
    speaker.word = [{ act: "made off with", object: "fish basket", victim: second.id, tone: -2, at: s.clock, hops: 1, from: third.id }];
    expect(await ask("What happened?")).toContain("Kavitha was a fishmonger, your partner, now dead.");
    second.dead = undefined;
    speaker.relations = [];
    // Household membership resolves via household.members even when householdId is unset.
    const playerHouse = s.households!.find((h) => h.id === s.player.householdId || h.members.includes(s.player.id))!;
    const savedHouseId = speaker.householdId;
    speaker.householdId = undefined;
    playerHouse.members.push(speaker.id);
    expect(dialogueContext(runtime, speaker)).toContain("a member of your household");
    playerHouse.members = playerHouse.members.filter((id) => id !== speaker.id);
    speaker.householdId = savedHouseId;
    // Nearby covert outlaw calling out during dialogueInterruption() never leaks their covert role.
    third.name = "Kenji";
    third.role = "Suri";
    third.pos = { ...speaker.pos, x: speaker.pos.x + 1 };
    speaker.trust = 2;
    speaker.word = [];
    let sawInterrupt = false;
    for (let i = 0; i < 120; i++) {
      s.clock += 1;
      const ctx = await ask("How is the day?", speaker, [{ speaker: "npc", text: "Quiet enough." }]);
      if (ctx.includes("has called to you with a question")) {
        sawInterrupt = true;
        expect(ctx.toLowerCase()).not.toContain("suri");
      }
    }
    expect(sawInterrupt).toBe(true);
  });
});

describe("plot conversation", () => {
  it.each([5, 0, -5])("keeps obligations separate from relationship and acknowledgment (trust %s)", async (trust) => {
    const { runtime, actor } = funeralConversation(trust);
    let context = "";
    runtime.modelFetch = async (_url, init) => {
      context = JSON.parse(String(init?.body)).user;
      return new Response(JSON.stringify({ text: "Thank you.", regard: 0 }));
    };
    try {
      const history: DialogueLine[] = [
        { speaker: "npc", text: "Bring four measures of rice by sundown." },
        { speaker: "player", text: "Of course, I'll bring it." },
        { speaker: "npc", text: "Thank you.", action: "takes your hand" },
        ...Array.from({ length: 8 }, (): DialogueLine => ({ speaker: "player", text: "I'm here." })),
      ];
      await dialogueTurn(runtime, actor.id, "I'm sorry about your parents.", history);
      expect(context).toContain("After agreement, let the subject rest");
      expect(context).toContain("Of course, I'll bring it.");
      expect(context).toContain("[takes your hand]");
      expect(context).not.toContain("Hold to your demand");
      expect(context).toContain("answer that alone");
      expect(context).not.toContain("On their mind: is ");
      expect(context).not.toContain("audible fart");
      expect(context.indexOf("Voice:")).toBeGreaterThan(context.indexOf("Conversation so far"));
      expect(context).toContain("Will not talk about:");
      expect(context).not.toContain("Dreams of:");
      if (trust > 0) {
        expect(context).toContain("The player is a friend of yours.");
        expect(context).not.toContain("The player is your friend.");
        expect(context).not.toContain("Talk as people who live together do");
      }
      if (trust < 0) {
        expect(context).toContain("hostile toward");
        expect(context).not.toContain("Talk to them as a friend");
      }
      runtime.engine.state.plot!.deadline = runtime.engine.state.clock + 1800;
      expect(dialogueContext(runtime, actor)).toContain("within an hour");
      await dialogueTurn(runtime, actor.id, "I'm staying.", Array.from({ length: 24 }, (): DialogueLine => ({ speaker: "player", text: "x".repeat(400) })));
      expect(context.length).toBeLessThanOrEqual(8000);
      expect(context).toContain("Player says: I'm staying.");
      runtime.engine.state.plot!.owed = 0;
      expect(dialogueContext(runtime, actor)).toContain("It has been paid");
    } finally { runtime.dispose(); }
  });

  it.skipIf(!process.env.DIALOGUE_LIVE)("compares live friend, neutral and enemy funeral conversations", async () => {
    const { loadEnv } = await import("vite");
    const { mkdir, writeFile } = await import("node:fs/promises");
    const env = { ...loadEnv("development", process.cwd(), ""), ...process.env };
    const upstream = new SpendBudget(Number(env.DIALOGUE_MAX_USD ?? 1)).wrap(fetch);
    const results = [];
    for (const [relationship, trust] of [["friend", 5], ["neutral", 0], ["enemy", -5]] as const) {
      const { runtime, actor } = funeralConversation(trust);
      const history: DialogueLine[] = [];
      runtime.modelFetch = async (_url, init) => dialogue(new Request("http://localhost/api/dialogue", {
        ...init, headers: { "Content-Type": "application/json", "x-forwarded-for": `live-${relationship}` },
      }), env, upstream);
      try {
        for (const input of ["", "Of course, I'll bring the rice by sundown.", "I love you, man.", "I'm sorry about your mom and dad.", "Would you like me to stay with you for a while?", "Actually, I can't bring the rice."]) {
          const response = await dialogueTurn(runtime, actor.id, input, history);
          expect(response.error).toBeUndefined();
          if (input) history.push({ speaker: "player", text: input });
          history.push({ speaker: "npc", text: response.text, action: response.action });
          if (response.leave) break;
        }
        results.push({ relationship, trust, history });
      } finally { runtime.dispose(); }
    }
    await mkdir("artifacts/dialogue", { recursive: true });
    await writeFile(`artifacts/dialogue/funeral-comparison${process.env.DIALOGUE_RUN ? `-${process.env.DIALOGUE_RUN}` : ""}.json`, JSON.stringify(results, null, 2));
    console.log(JSON.stringify(results, null, 2));
  }, 180000);
});


function houseConversation(profile: "friend" | "timid" | "aggressive") {
  const start = resolveSetting("London 1600", "trespass-dialogue");
  if ("error" in start) throw Error(start.error);
  const runtime = new Runtime(smallSession(start.setting, "trespass-dialogue"), { cacheTerrain: false });
  const e = runtime.engine, s = e.state;
  const actor = s.actors.find((a) => a.householdId !== s.player.householdId)!;
  const house = e.world.place(s.households!.find((h) => h.id === actor.householdId)!.residence!)!;
  house.owner = actor.id;
  house.access = "household";
  s.actors = [actor];
  actor.age = 34;
  actor.health = 100;
  actor.trust = profile === "friend" ? 5 : 0;
  actor.relations = [];
  actor.stats = { ...statsOf(s.manifest.seed, actor),
    extraversion: profile === "timid" ? 10 : 90,
    agreeableness: profile === "timid" ? 90 : 10,
    neuroticism: profile === "timid" ? 90 : 10,
  };
  actor.pos = { x: 3, y: 3, space: house.id };
  s.player.pos = { x: 4, y: 3, space: house.id };
  s.player.health = 100;
  s.permissions = {};
  s.plot = undefined;
  e.world.blocked = () => false;
  e.world.canCross = undefined;
  e.world.topography = undefined;
  e.conversing = actor.id;
  return { runtime, e, actor, house };
}

describe("provoked householders", () => {
  it.each(["timid", "aggressive"] as const)("escalates a %s householder's warning and explicit refusal during dialogue", async (profile) => {
    const { runtime, e, actor } = houseConversation(profile);
    try {
      runtime.modelFetch = async () => new Response(JSON.stringify({ text: "Leave my house.", regard: 0, trespass: "warned" }));
      const warning = await dialogueTurn(runtime, actor.id, "", []);
      commitDialogue(runtime, actor.id, "", warning);
      expect(e.trespassContext(actor)).toContain("ALREADY told");
      expect(actor.terror).toBeUndefined();
      runtime.modelFetch = async () => new Response(JSON.stringify({ text: "Get out of my house.", regard: -1, trespass: "refused" }));
      const response = await dialogueTurn(runtime, actor.id, "No, I'm staying.", []);
      expect(response.text).toBe("GET OUT OF MY HOUSE!!");
      expect(response.mood).toBe("angry");
      commitDialogue(runtime, actor.id, "No, I'm staying.", response);
      expect(actor.memories).toContain("The player stayed in my home after being told to leave");
      expect(response.ended).toBe(true);
      if (profile === "timid") {
        expect(actor.pos.space).toBe("outside");
        expect(actor.errand).toBeDefined();
        expect(e.state.complaints?.some((c) => c.by === actor.id)).toBe(true);
      } else {
        expect(actor.terror?.fight).toBe(true);
        expect(actor.activity).toMatch(/Squaring up|Attacking/);
        expect(response.action).toBe("raises a hand, ready to strike");
        const before = e.state.player.health!;
        e.advance(120);
        expect(e.state.player.health).toBeLessThan(before);
      }
    } finally { runtime.dispose(); }
  });

  it("shoves before striking, and a fresh insult brings the blow forward", () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      const p = e.state.player;
      actor.pos = { ...p.pos, x: p.pos.x - 1 };
      actor.terror = { until: e.state.clock + 300, place: actor.pos.space, fight: true, strikeAfter: e.state.clock + 90, cause: "anger" };
      e.advance(12);
      expect(p.health).toBe(100);
      expect(e.state.events.some((x) => x.text.includes("shoves you"))).toBe(true);
      e.regard(actor, -2, "anger");
      e.advance(30);
      expect(p.health).toBeLessThan(100);
      expect(e.brokeOff).toBe(actor.id);
      actor.trust = -3;
      actor.terror.cause = "anger";
      e.regard(actor, 1);
      expect(actor.terror).toBeUndefined();
      expect(e.state.events.some((x) => x.text.includes("lowers their fists"))).toBe(true);
      e.regard(actor, -3, "alarm", true);
      expect(actor.terror).toBeUndefined();
    } finally { runtime.dispose(); }
  });

  it("telegraphs each blow: stepping away dodges it, a guard facing them blocks it", () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      const p = e.state.player;
      e.conversing = undefined;
      actor.pos = { ...p.pos, x: p.pos.x - 1 };
      actor.terror = { until: e.state.clock + 600, place: actor.pos.space, fight: true, strikeAfter: e.state.clock, cause: "anger" };
      e.combatUntil = e.state.clock + 600;
      const windup = () => { for (let i = 0; i < 4 && actor.terror?.windup === undefined; i++) e.advance(6); };
      windup();
      expect(actor.terror.windup).toBeDefined();
      p.pos = { ...p.pos, x: p.pos.x + 2 };
      e.advance(18);
      expect(p.health).toBe(100);
      expect(e.state.events.some((x) => x.text.includes("swings and misses"))).toBe(true);
      actor.pos = { ...p.pos, x: p.pos.x - 1 };
      actor.terror.staggered = undefined;
      windup();
      p.direction = 3;
      e.guard();
      e.advance(18);
      expect(p.health).toBe(100);
      expect(e.state.events.some((x) => x.text.includes("You block"))).toBe(true);
      actor.health = 20;
      e.advance(6);
      expect(actor.terror?.fight).toBe(false);
      expect(e.state.events.some((x) => x.text.includes("has had enough"))).toBe(true);
    } finally { runtime.dispose(); }
  });

  it("calls a friend into the player's fight, who acts on the side they take", () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      const s = e.state, p = s.player;
      e.conversing = undefined;
      const ally = { ...structuredClone(actor), id: "ally", name: "Ally", trust: 5, terror: undefined, offRoutine: false, householdId: p.householdId };
      const free = [[-1, 0], [0, 1], [1, 0], [0, -1]].map(([dx, dy]) => ({ ...p.pos, x: p.pos.x + dx, y: p.pos.y + dy })).filter((q) => !e.blocked(q.x, q.y, q.space));
      ally.pos = free[1];
      s.actors.push(ally);
      actor.pos = free[0];
      actor.terror = { until: s.clock + 600, place: actor.pos.space, fight: true, strikeAfter: s.clock + 600, cause: "anger" };
      e.combatUntil = s.clock + 600;
      e.advance(6);
      expect(e.allyCall).toBe("ally");
      expect(e.allyContext(ally)).toContain("A FIGHT IS HAPPENING");
      e.sideReply(ally, "join");
      const before = actor.health!;
      e.advance(60);
      expect(actor.health).toBeLessThan(before);
      expect(s.events.some((x) => x.text.includes("Ally hits"))).toBe(true);
      (e as unknown as { strikePerson(a: typeof ally, f: number, push: number[]): void }).strikePerson(ally, 1, [0, 1]);
      expect(ally.terror).toBeUndefined();
      expect(s.events.some((x) => x.text.includes("by mistake"))).toBe(true);
      e.sideReply(ally, "stop");
    } finally { runtime.dispose(); }
  });

  it("draws a crowd to a fight, and passers-by show what they have heard", () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      const s = e.state;
      const watcher = { ...structuredClone(actor), id: "watcher", name: "Watcher", trust: 0, terror: undefined, offRoutine: false };
      watcher.pos = { ...s.player.pos, y: s.player.pos.y + 2 };
      s.actors.push(watcher);
      e.conversing = undefined;
      e.provoke(actor, "insulted me");
      expect(watcher.activity).toMatch(/the fight/);
      expect(s.complaints?.[0]).toMatchObject({ by: actor.id, seen: true });
      delete actor.terror;
      e.advance(12);
      expect(watcher.offRoutine).toBe(false);
      watcher.word = [{ act: "struck", victim: actor.id, tone: -6, at: s.clock, hops: 1 }];
      // Free again, they may have gone to pet the house cat.
      watcher.pos = { ...s.player.pos, y: s.player.pos.y + 2 };
      e.advance(12);
      expect(s.events.some((x) => x.text.includes("gives you a hard look"))).toBe(true);
    } finally { runtime.dispose(); }
  });

  it.each([10, 80])("remembers the actual gift outcome in a stranger's opening at hunger %i", async hunger => {
    const e = createSession("roman", "gift-dialogue");
    const runtime = new Runtime(e, { cacheTerrain: false });
    try {
      const actor = e.state.actors.find(a => a.kind === "human")!;
      actor.householdId = "visiting";
      actor.relations = [];
      actor.trust = 0;
      actor.pos = { ...e.state.player.pos };
      actor.hunger = hunger;
      e.state.player.heldItem = "bread";
      const offer = runtime.command({ type: "give", target: actor.id, item: "bread" });
      const fact = offer?.events.find(e => e.interaction?.kind === "gift")!;
      expect(fact.text.includes("eat it right away")).toBe(hunger > 40);
      expect(runtime.beginDialogue(actor.id).result?.status).toBe("completed");
      let prompt = "";
      runtime.modelFetch = async (_, init) => {
        prompt = JSON.parse(String(init?.body)).user;
        return new Response(JSON.stringify({ text: "Hello." }));
      };
      await dialogueTurn(runtime, actor.id, "", []);
      expect(prompt).toContain(fact.text);
      expect(prompt).toContain("Just now, firsthand");
      expect(prompt).not.toMatch(/Has not met the player before|You have not met them/);
      expect(actor.encounters).toEqual([fact]);
    } finally { runtime.dispose(); }
  });

  it("takes a gift as a peace offering once a day has passed", () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      const p = e.state.player;
      const item = Object.keys(e.items).find((id) => id !== "coin")!;
      p.heldItem = item;
      actor.trust = -3;
      actor.wronged = e.state.clock;
      expect(runtime.command({ type: "give", target: actor.id, item })?.events.at(-1)?.interaction).toMatchObject({ accepted: false });
      expect(dialogueContext(runtime, actor)).toContain("refuses your offer");
      actor.wronged = e.state.clock - 90000;
      actor.word = [{ act: "insulted", victim: actor.id, tone: -3, at: 0, hops: 0 }];
      e.execute({ type: "give", target: actor.id, item });
      expect(dialogueContext(runtime, actor)).toContain("as an offer to make peace");
      expect(actor.word?.some((w) => w.act === "insulted")).toBe(false);
    } finally { runtime.dispose(); }
  });

  it("confronts and escalates lingering even while a conversation is open", async () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      e.advance(18);
      expect(e.confronting).toBe(actor.id);
      expect(e.trespassContext(actor)).toContain("ALREADY told");
      const warning = actor.encounters?.at(-1)!;
      expect(warning.interaction).toMatchObject({ kind: "warning", actor: actor.id });
      const clock = e.state.clock;
      const opening = runtime.beginDialogue(actor.id);
      expect(opening.result?.status).toBe("completed");
      expect(e.state.clock).toBe(clock);
      runtime.modelFetch = async () => new Response(JSON.stringify({ text: "Well?" }));
      const reply = await dialogueTurn(runtime, actor.id, "", [], undefined, false, opening.situation);
      expect(reply.context).toContain(warning.text);
      expect(reply.context).toContain("ALREADY told");
      e.trespassReply(actor, "warned");
      expect(actor.encounters).toEqual([warning]);
      e.advance(96);
      expect(actor.terror?.fight).toBe(true);
    } finally { runtime.dispose(); }
  });

  it.each(["friend", "warm", "invited", "own", "public", "outside"])("does not escalate a %s visit", (kind) => {
    const { runtime, e, actor, house } = houseConversation("aggressive");
    try {
      if (kind === "friend") actor.relations = [{ other: e.state.player.id, kind: "friend" }];
      if (kind === "warm") actor.trust = 2;
      if (kind === "invited") e.state.permissions[house.owner] = e.state.clock + 3600;
      if (kind === "own") e.state.player.householdId = actor.householdId;
      if (kind === "public") house.access = "public";
      if (kind === "outside") e.state.player.pos.space = actor.pos.space = "outside";
      e.trespassReply(actor, "refused");
      e.advance(120);
      expect(actor.terror).toBeUndefined();
      expect(actor.errand).toBeUndefined();
      expect((actor.encounters ?? []).map(e => e.interaction?.kind)).toEqual(["friend", "warm", "invited"].includes(kind) ? ["welcome"] : []);
    } finally { runtime.dispose(); }
  });

  it("waits for an awake witness on the player's floor and warns once per visit", () => {
    const { runtime, e, actor, house } = houseConversation("aggressive");
    try {
      actor.offRoutine = true;
      actor.activity = "Sleeping";
      e.advance(6);
      actor.activity = "At home";
      actor.pos.space = house.id + "@1";
      e.advance(6);
      expect(actor.encounters).toBeUndefined();
      actor.pos.space = house.id;
      e.advance(6);
      e.state.player.pos.space = house.id + "@1";
      e.advance(6);
      e.state.player.pos.space = house.id;
      e.advance(6);
      expect(actor.encounters).toHaveLength(1);
      e.state.player.pos.space = "outside";
      e.advance(6);
      e.state.player.pos.space = house.id;
      actor.pos = { ...e.state.player.pos, x: e.state.player.pos.x - 1 };
      actor.activity = "At home";
      actor.offRoutine = true;
      e.advance(6);
      expect(actor.encounters?.map(e => e.interaction?.kind)).toEqual(["warning", "warning"]);
    } finally { runtime.dispose(); }
  });

  it("lets someone agree to go and actually leave without punishment", () => {
    const { runtime, e, actor } = houseConversation("aggressive");
    try {
      commitDialogue(runtime, actor.id, "", { text: "Get out!", trespass: "warned" });
      commitDialogue(runtime, actor.id, "All right, I'm going.", { text: "Go, then.", trespass: "leaving", regard: 0 });
      expect(actor.terror).toBeUndefined();
      e.state.player.pos.space = "outside";
      e.advance(120);
      expect(actor.terror).toBeUndefined();
      expect(e.confronting).toBeUndefined();
    } finally { runtime.dispose(); }
  });

  it.each(["friend", "timid", "aggressive"] as const)("makes a %s act on serious insults, including insults to family", async (profile) => {
    for (const said of ["Fuck you.", "Your mother is a worthless fool."]) {
      const { runtime, e, actor } = houseConversation(profile);
      try {
        e.state.player.pos.space = actor.pos.space = "outside";
        runtime.modelFetch = async () => new Response(JSON.stringify({ text: "Don't speak to me like that.", regard: -3 }));
        const response = await dialogueTurn(runtime, actor.id, said, []);
        expect(response.text).toBe("DON'T SPEAK TO ME LIKE THAT!!");
        commitDialogue(runtime, actor.id, said, response);
        expect(actor.trust).toBeLessThanOrEqual(-3);
        if (profile === "timid") expect(e.state.complaints?.some((c) => c.by === actor.id)).toBe(true);
        else expect(actor.terror?.fight).toBe(true);
      } finally { runtime.dispose(); }
    }
  });

  it.each(["friend", "timid", "aggressive"] as const)("makes a %s act on breaking a witnessed object", (profile) => {
    const { runtime, e, actor } = houseConversation(profile);
    try {
      e.state.player.pos.space = actor.pos.space = "outside";
      e.state.objects = [{ id: "test-pot", name: "Cooking pot", kind: "container", prop: "pot", sprite: "study-prop-earthen-pot-0", pos: { ...e.state.player.pos, y: 4 }, inventory: { grain: 2 }, owner: actor.id }];
      const result = e.execute({ type: "interact", target: "test-pot", action: "strike" });
      expect(e.state.objects[0].broken, String(result)).toBe(true);
      expect(actor.memories.some((m) => m.includes("test-pot"))).toBe(true);
      if (profile === "timid") expect(e.state.complaints?.some((c) => c.by === actor.id)).toBe(true);
      else expect(actor.terror?.fight).toBe(true);
    } finally { runtime.dispose(); }
  });

  it.each(["friend", "timid", "aggressive"] as const)("makes a %s act on witnessed theft", (profile) => {
    const { runtime, e, actor } = houseConversation(profile);
    try {
      e.state.player.pos.space = actor.pos.space = "outside";
      e.state.objects = [{ id: "test-store", name: "Household store", kind: "container", sprite: "chest", pos: { ...e.state.player.pos, y: 4 }, inventory: { bread: 2 }, owner: actor.id }];
      e.execute({ type: "interact", target: "test-store", action: "take" });
      expect(actor.memories.some((m) => m.includes("take test-store"))).toBe(true);
      if (profile === "timid") expect(e.state.complaints?.some((c) => c.by === actor.id)).toBe(true);
      else expect(actor.terror?.fight).toBe(true);
    } finally { runtime.dispose(); }
  });

  it("generates era- and place-appropriate narrator prompt suggestions without anachronisms", () => {
    const chicago = resolveSetting("Chicago 1935");
    if ("error" in chicago) throw Error(chicago.error);
    const e1935 = smallSession(chicago.setting, "prompts-1935");
    e1935.state.player.pos = { x: 0, y: 0, space: "outside" };
    const p1935 = narratorPrompts(e1935, "clear");
    expect(p1935.length).toBeGreaterThanOrEqual(3);
    expect(p1935.every((line) => line.length <= 54)).toBe(true);
    expect(p1935.some((line) => /radio|paper|factory|hiring|diner|store|work/i.test(line))).toBe(true);

    const paleo = resolveSetting("London 12000 BCE");
    if ("error" in paleo) throw Error(paleo.error);
    const ePaleo = smallSession(paleo.setting, "prompts-paleo");
    ePaleo.state.player.pos = { x: 0, y: 0, space: "outside" };
    const pPaleo = narratorPrompts(ePaleo, "clear");
    expect(pPaleo.some((line) => /tracks|hearth|flaking|weather/i.test(line))).toBe(true);
    expect(pPaleo.some((line) => /radio|paper|factory|train|forum|guild/i.test(line))).toBe(false);

    const kyoto = resolveSetting("Kyoto 1350");
    if ("error" in kyoto) throw Error(kyoto.error);
    const eKyoto = smallSession(kyoto.setting, "prompts-kyoto");
    eKyoto.state.player.pos = { x: 0, y: 0, space: "outside" };
    const pKyoto = narratorPrompts(eKyoto, "rain");
    expect(pKyoto.some((line) => /post-horse|tea|bookshops|rain/i.test(line))).toBe(true);
    expect(pKyoto.some((line) => /radio|factory|two-cent/i.test(line))).toBe(false);
  });
});
