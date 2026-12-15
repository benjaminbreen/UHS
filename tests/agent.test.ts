import { it, expect, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Agent, parsePlayLine, startAgent, tools } from "../src/agents/agent";
import { BudgetExceededError, costForUsage, parseModelResponse, reserveCost, SpendBudget } from "../src/agents/budget";
import { enforceOfflineRoutes, startGameServer } from "../scripts/capture/lib";
import { RunRecord, type Trace } from "../src/agents/record";
import { live, extractJson, instructions, type Complete } from "../src/agents/loop";
import { Runtime } from "../src/runtime/session";
import { narratorReplySchema } from "../src/runtime/schema";
import { doorApproach } from "../src/core/doors";

import { smallSession } from "./fixtures";
import { resolveSetting } from "../src/content/geography/resolve";
import { narrator } from "../server/narrator";
import { dialogue } from "../server/dialogue";
import { dialogueTurn, commitDialogue } from "../src/narrator/dialogue";
import { openaiCompatible } from "../src/agents/providers";
import { runViewer } from "../src/agents/viewer";
import { z } from "zod";
import { infect } from "../src/core/health";

const setting = "Weaver in Oaxaca 1650";
// Connected worlds take seconds each; tests that use one run under FULL.
const agent = () => startAgent({ setting, seed: "agent-check" }, new RunRecord({ mode: "run" }));

it("shows symptoms and actionable care while keeping infection truth in research records", async () => {
  const resolved = resolveSetting(setting, "disease-agent");
  if ("error" in resolved) throw Error(resolved.error);
  const e = smallSession(resolved.setting, "disease-agent");
  e.state.ailments = [];
  delete e.state.plot;
  const ail = infect(e.state, "cough", e.state.player, resolved.setting, e.state.clock, "secret-contact-source", "air");
  e.state.ailments.push(ail);
  const runtime = new Runtime(e, { cacheTerrain: false }), record = new RunRecord({ mode: "run" }), a = new Agent(runtime, record);
  try {
    const silent = await a.call("look");
    expect(silent).not.toContain("secret-contact-source");
    expect(record.entries[0].state?.illnesses).toEqual([]);
    expect(record.entries[0].state?.researchHealth?.illnesses[0].infection?.source).toBe("secret-contact-source");
    e.state.clock = ail.since + 60;
    ail.infection!.mortality = 0;
    const seen = await a.call("look");
    expect(seen).toContain("cough, feverishness");
    expect(seen).toContain("Care you could arrange: rest:");
    expect(seen).not.toMatch(/narrat|engine|simulat|treatment:ID/i);
    expect(seen).not.toMatch(/secret-contact-source|disease-outcome|mortality/);
    const result = await a.call("act", { command: { type: "care", target: "player", treatment: "rest" } });
    expect(result).toMatch(/^COMPLETED/);
    expect(record.entries.at(-1)?.state?.researchHealth?.events.some((x) => x.treatment === "rest")).toBe(true);
    expect(runViewer(record)).toContain("Research health (hidden from player)");
  } finally { runtime.dispose(); }
});

it.runIf(!!process.env.FULL)("shows the world once and keeps thinking time out of the game clock", async () => {
  const a = await agent();
  const first = await a.call("look");
  expect(first).toContain("WORLD");
  expect(first).toContain("SCENE");
  expect(first).toContain("WAYS OUT");
  expect(first).not.toMatch(/Grounding|Item catalog|Concern:|simulat|narrat|engine|Community: \.|, none,/i);
  expect(await a.call("look")).not.toContain("WORLD");
  expect(await a.call("look")).toMatch(/^Nothing has changed since you last looked/);
  const clock = a.engine.state.clock, pos = a.engine.state.player.pos;
  const now = vi.spyOn(performance, "now").mockReturnValue(performance.now() + 60000);
  try {
    await a.call("goto", { x: pos.x, y: pos.y });
    expect(a.engine.state.clock).toBe(clock);
  } finally {
    now.mockRestore();
    a.runtime.dispose();
  }
});

it.runIf(!!process.env.FULL)("acts through the runtime and records each call with its reasons", async () => {
  const a = await agent();
  const clock = a.engine.state.clock;
  const text = await a.call("act", { command: { type: "wait", seconds: 120 }, rationale: { intent: "Catch my breath" } });
  expect(text).toMatch(/^COMPLETED/);
  expect(a.engine.state.clock).toBe(clock + 120);
  expect(await a.call("act", { command: { type: "fly" } })).toMatch(/not usable/);
  expect(await a.call("goto", { target: "no-such-thing" })).toMatch(/cannot see/);
  expect(await a.call("time_travel", { year: 1700 })).toMatch(/no tool/);
  const entries = a.record.entries;
  expect(entries.map((e) => e.tool)).toEqual(["act", "act", "goto", "time_travel"]);
  expect(entries[0].rationale?.intent).toBe("Catch my breath");
  expect(a.record.chronicle()).toContain("Catch my breath");
});

it.runIf(!!process.env.FULL)("gives long ids short aliases and takes aliases or names back", async () => {
  const a = await agent();
  try {
    const seen = await a.call("look");
    expect(seen).not.toContain("~");
    const [, alias, name] = /- (b\d+) "([^"]+)"/.exec(seen)!;
    const described = await a.call("inspect", { target: alias });
    expect(described.startsWith(`${alias} "${name}"`)).toBe(true);
    expect(described).not.toContain("{\n");
    expect(await a.call("inspect", { target: `the ${name.toLowerCase()}` })).toBe(described);
    expect(a.record.entries.at(-1)!.input).not.toEqual({ target: alias });
  } finally { a.runtime.dispose(); }
}, 60000);

it.runIf(!!process.env.FULL)("tells a dead player who can go on in their place, and goes on as them", async () => {
  const a = await agent();
  try {
    const heir = a.engine.heirs()[0];
    expect(heir).toBeDefined();
    a.engine.state.player.dead = "a fever";
    const reply = await a.call("act", { command: { type: "wait", seconds: 60 } });
    expect(reply).toMatch(new RegExp(`- p\\d+: ${heir.name}`));
    expect(await a.call("act", { command: { type: "become", heir: heir.id } })).toMatch(/^COMPLETED/);
    expect(a.engine.state.player.dead).toBeUndefined();
    expect(a.engine.state.player.name).toBe(heir.name);
  } finally { a.runtime.dispose(); }
}, 60000);

it.runIf(!!process.env.FULL)("draws the same random start from the same seed", async () => {
  const start = async () => {
    const a = await startAgent({ seed: "random-start-check" }, new RunRecord({ mode: "run" }));
    a.runtime.dispose();
    return a.record.manifest.setting;
  };
  expect(await start()).toEqual(await start());
}, 120000);

it.runIf(!!process.env.FULL)("crosses into the next map by a way out", async () => {
  const a = await agent();
  const before = a.engine;
  const playerFacts = (text: string) => text.split("\nPLAYER\n")[1]?.split("\n\nSCENE\n")[0];
  const original = playerFacts(await a.call("look"));
  const exit = a.runtime.journey!.entrances.find((e) => e.walkable && e.point)!;
  expect(await a.call("travel", { to: exit.id })).toMatch(/^ARRIVED/);
  expect(a.engine).not.toBe(before);
  expect(playerFacts(await a.call("look"))).toBe(original);
  a.runtime.dispose();
}, 60000);

it.runIf(!!process.env.FULL)("lets a model live through its turns and keep a diary", async () => {
  const a = await agent();
  const model: Complete = async (_system, messages) =>
    messages.at(-1)!.content.includes("Write a short diary entry")
      ? '{"diary":"A quiet morning."}'
      : '{"intent":"Wait a while","tool":"act","input":{"command":{"type":"wait","seconds":600}}}';
  const result = await live(a, model, { maxTurns: 3 });
  expect(result.turns).toBe(3);
  expect(result.diary).toEqual(["Day 1: A quiet morning."]);
  expect(a.record.entries.filter((e) => e.tool === "act")).toHaveLength(3);
});

it.runIf(!!process.env.FULL)("lists MCP tools before resolving the starting world", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: ["node_modules/vite-node/vite-node.mjs", "scripts/agent.ts", "--", "serve", "--setting", "zzzzq-no-uhs-place", "--offline", "--time-travel"],
    cwd: process.cwd(),
    stderr: "pipe",
  });
  const client = new Client({ name: "uhs-test", version: "1.0" });
  try {
    await client.connect(transport);
    expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual([
      "act", "errand", "goto", "inspect", "look", "talk", "time_travel", "travel",
    ]);
    const failure = await client.callTool({ name: "look", arguments: {} });
    expect(failure.isError).toBe(true);
    expect(failure.content).toEqual([expect.objectContaining({ text: expect.stringContaining("No place or period matched") })]);
  } finally { await client.close(); }
}, 60000);

it.runIf(!!process.env.FULL)("plays offline from piped commands and replays the recorded tool calls", () => {
  const out = mkdtempSync(join(tmpdir(), "uhs-play-"));
  try {
    const cli = ["node_modules/vite-node/vite-node.mjs", "scripts/agent.ts", "--"];
    const text = execFileSync(process.execPath, [...cli, "play", "--setting", "tiny desert island 10x5 in 1944", "--seed", "play-check", "--concern", "--out", out], {
      input: 'look\ninspect {\nact {"command":{"type":"wait","seconds":60}}\nlook\nquit\nlook\n',
      encoding: "utf8", stdio: ["pipe", "pipe", "pipe"], timeout: 60000,
    });
    const replies = text.trim().split("\n").map((line) => JSON.parse(line));
    expect(replies.map((reply) => reply.tool)).toEqual(["look", "inspect", "act", "look"]);
    expect(replies[0].text).toContain("Concern:");
    expect(replies[1].status).toBe("invalid");
    expect(replies[2].status).toBe("completed");
    expect(replies[2].after - replies[2].clock).toBe(60);
    expect(replies[3].hash).toBe(replies[2].hash);
    const [run] = readdirSync(out);
    const dir = join(out, run);
    const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8"));
    expect(manifest).toMatchObject({ mode: "play", concern: true, offline: true, environment: null, result: { calls: 3 } });
    const replay = execFileSync(process.execPath, [cli[0], "scripts/replay.ts", "--", dir], {
      encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 60000,
    });
    expect(replay).toContain("Agent replay verified: 3 tool calls");
  } finally { rmSync(out, { recursive: true, force: true }); }
}, 120000);

function localAgent(seed = "shared-dialogue", options: { offline?: boolean } = {}) {
  const resolved = resolveSetting(setting, seed);
  if ("error" in resolved) throw Error(resolved.error);
  const runtime = new Runtime(smallSession(resolved.setting, seed), { cacheTerrain: false });
  const record = new RunRecord({ mode: "run" });
  return new Agent(runtime, record, options);
}

it("offline, people answer with the engine's own words and nothing is sent to a model", async () => {
  const a = localAgent("shared-dialogue", { offline: true });
  try {
    a.runtime.modelFetch = async () => { throw Error("No model may be called offline."); };
    expect(a.names).not.toContain("say");
    const actor = a.engine.state.actors.find((x) => x.kind === "human")!;
    const p = a.engine.state.player;
    actor.pos = { ...p.pos, x: p.pos.x + 1 };
    actor.home = actor.work = { ...actor.pos };
    const clock = a.engine.state.clock;
    expect(await a.call("talk", { target: actor.id, text: "Good morning" })).toMatch(/^COMPLETED/);
    expect(a.engine.state.clock).toBeGreaterThan(clock);
    expect(a.record.entries.at(-1)!.deeds).toEqual([expect.objectContaining({ kind: "talk", target: actor.id, targetKind: "person", ok: true, by: "agent" })]);
    expect(a.record.metrics().deeds).toEqual({ talk: 1 });
  } finally { a.runtime.dispose(); }
});

it("uses the human conversation prompts and effects, retaining the exchange until another action", async () => {
  const a = localAgent(), human = localAgent();
  const debug = vi.spyOn(console, "debug");
  const actor = a.engine.state.actors.find((x) => x.kind === "human")!;
  for (const r of [a.runtime, human.runtime]) {
    const p = r.engine.state.player;
    actor.pos = { ...p.pos, x: p.pos.x + 1 };
    const npc = r.engine.state.actors.find((x) => x.id === actor.id)!;
    npc.pos = { ...actor.pos };
    npc.home = npc.work = { ...actor.pos };
  }
  const requests: Record<string, any>[] = [];
  const send: typeof fetch = async (url, init) => {
    const body = JSON.parse(String(init?.body));
    requests.push(body);
    expect(url).toBe("/api/dialogue");
    return dialogue(new Request("http://localhost/api/dialogue", { ...init, headers: { "x-forwarded-for": "192.0.2.103" } }), { OPENAI_API_KEY: "test" }, async (_url, upstream) => {
      const sent = JSON.parse(String(upstream?.body));
      expect(sent.model).toBe("gpt-6.3-astra");
      expect(sent.service_tier).toBe("fast");
      expect(sent.instructions).toContain("historical simulation");
      return new Response(JSON.stringify({
        status: "completed",
        model: sent.model,
        service_tier: "fast",
        output: [{
          type: "message",
          content: [{
            type: "output_text",
            text: JSON.stringify({ dialogue: body.user.includes("Player says:") ? "I can show you." : "Come closer.", regard: 1 }),
          }],
        }],
      }));
    });
  };
  a.runtime.modelFetch = a.record.fetch("environment", send);
  human.runtime.modelFetch = send;
  try {
    const clock = a.engine.state.clock;
    expect(await a.call("talk", { target: "missing", text: "Hello" })).toMatch(/^REJECTED/);
    expect(requests).toHaveLength(0);
    const actual = await a.call("talk", { target: actor.id, text: "Where can I work?" });
    expect(actual).toContain("Come closer.");
    expect(actual).toContain("I can show you.");
    human.runtime.beginDialogue(actor.id);
    human.engine.conversing = actor.id;
    const opening = await dialogueTurn(human.runtime, actor.id, "", []);
    commitDialogue(human.runtime, actor.id, "", opening);
    const history = [{ speaker: "npc" as const, text: opening.text }, { speaker: "player" as const, text: "Where can I work?" }];
    const answer = await dialogueTurn(human.runtime, actor.id, "Where can I work?", history);
    commitDialogue(human.runtime, actor.id, "Where can I work?", answer);
    human.engine.conversing = undefined;
    expect(debug).not.toHaveBeenCalled();
    expect(requests[0]).toEqual(requests[2]);
    expect(requests[1]).toEqual(requests[3]);
    expect(a.engine.hash()).toBe(human.engine.hash());
    expect(a.engine.state.clock).toBe(clock + 150);
    await a.call("look");
    await a.call("talk", { target: actor.id, text: "Thank you." });
    expect(requests.at(-1)?.user).toContain("Player: Where can I work?");
    expect(a.record.traces.some((t) => t.kind === "engine-command")).toBe(true);
    expect(z.object(tools.act.input).safeParse({ command: { type: "narrate", intents: [] } }).success).toBe(false);
  } finally { debug.mockRestore(); a.runtime.dispose(); human.runtime.dispose(); }
});

it("routes narrator questions through Runtime.say and reuses recorded environment replies", async () => {
  const a = localAgent("shared-narrator"), b = localAgent("shared-narrator");
  const send: typeof fetch = async (url, init) => {
    if (url === "/api/jev") return new Response("{}", { status: 503 });
    expect(url).toBe("/api/narrator");
    return narrator(new Request("http://localhost/api/narrator", { ...init, headers: { "x-forwarded-for": "192.0.2.104" } }), { OPENAI_API_KEY: "test" }, async (_url, upstream) => {
      const body = JSON.parse(String(upstream?.body));
      expect(body.model).toBe("gpt-6-luna");
      expect(body.messages[0].content).toContain("WORLD");
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ narration: "You pause to take it in.", intents: [], verdict: "allowed", command: { type: "wait", seconds: 60 } }) } }] }));
    });
  };
  a.runtime.modelFetch = a.record.fetch("environment", send);
  try {
    const clock = a.engine.state.clock;
    const actual = await a.call("say", { text: "What sort of place is this?" });
    expect(actual).toContain("You pause to take it in.");
    expect(a.engine.state.clock).toBe(clock + 60);
    expect(a.record.entries.at(-1)).toMatchObject({ verdict: "allowed" });
    const replies = a.record.traces.filter((t) => t.kind === "environment");
    let i = 0;
    b.runtime.modelFetch = async (url, init) => {
      const trace = replies[i++], request = trace.request as { url: string; body: string }, response = trace.response as { status: number; body: string };
      expect(String(url)).toBe(request.url);
      expect(String(init?.body)).toBe(request.body);
      return new Response(response.body, { status: response.status });
    };
    expect(await b.call("say", { text: "What sort of place is this?" })).toBe(actual);
    expect(b.engine.hash()).toBe(a.engine.hash());
    expect(i).toBe(2);
  } finally { a.runtime.dispose(); b.runtime.dispose(); }
});

it("blocks uninvited narrator commands and clears private-visit prompts in Agent.say", async () => {
  const jsonSchema = JSON.stringify(z.toJSONSchema(narratorReplySchema, { unrepresentable: "any" }));
  expect(jsonSchema).not.toContain('"uninvited"');
  expect(narratorReplySchema.safeParse({
    narration: "You barge in.",
    intents: [],
    command: { type: "interact", target: "h1", action: "enter", uninvited: true },
  }).success).toBe(false);

  const a = localAgent("narrator-private-visit");
  try {
    const e = a.engine;
    const h = e.state.households!.find((g) => {
      if (!g.residence || g.id === e.state.player.householdId || g.members.includes(e.state.player.id)) return false;
      const b = e.world.place(g.residence);
      return !!b && b.owner !== e.state.player.id && b.access === "household" && !b.venueRoom && !b.institution && !b.claim?.startsWith("yard-") && !!e.doorOf(g.residence);
    })!;
    const home = e.world.place(h.residence!)!;
    home.owner = h.members[0];
    const door = e.doorOf(home.id)!;
    door.open = true;
    e.state.permissions[home.owner] = 0;
    for (const m of e.state.actors) if (h.members.includes(m.id)) { m.trust = 0; m.relations = []; }
    e.state.player.pos = { ...doorApproach(home), space: "outside" };
    expect(e.visitDoor({ type: "interact", target: home.id, action: "enter" })).toBeTruthy();
    a.runtime.modelFetch = async (url) => {
      if (url === "/api/jev") return new Response("{}", { status: 503 });
      return new Response(JSON.stringify({
        text: JSON.stringify({
          narration: "You step toward the doorway.",
          intents: [{ type: "forage" }],
          verdict: "allowed",
          command: { type: "interact", target: home.id, action: "enter" },
        }),
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    };
    const res = await a.call("say", { text: "Walk straight inside." });
    expect(res).toMatch(/^INTERRUPTED/);
    expect(res).toContain("Ask to enter first.");
    expect(e.state.player.pos.space).toBe("outside");
    expect(a.runtime.visit).toBeUndefined();
    const after = await a.call("act", { command: { type: "wait", seconds: 60 } });
    expect(after).toMatch(/^COMPLETED/);

    // Agent.drive() also intercepts private doorsteps during an errand without wedging visit.
    const host = e.state.actors.find((x) => x.id === home.owner)!;
    host.pos = { x: 4, y: 4, space: home.id };
    host.offRoutine = true;
    const driveRes = await a.call("errand", { kind: "seek", target: host.id });
    expect(driveRes).toMatch(/^INTERRUPTED/);
    expect(driveRes).toContain("Ask to enter first.");
    expect(e.state.player.pos.space).toBe("outside");
    expect(a.runtime.visit).toBeUndefined();
  } finally { a.runtime.dispose(); }
});

it("records malformed replies, keeps world facts on later turns, and saves reasons before execution", async () => {
  const a = localAgent();
  let calls = 0;
  const model: Complete = async (system, messages) => {
    expect(system).toContain('"required":["text"]');
    expect(system).not.toContain('"const":"narrate"');
    expect(messages[0].content).toContain("PLAYER");
    if (messages[0].content.includes("Write a short diary entry")) return '{"diary":"A beginning."}';
    if (++calls === 1) return "malformed";
    expect(a.record.traces.some((t) => t.kind === "invalid-decision")).toBe(true);
    return '{"intent":"Look around","reasoning":"I want to find work","tool":"look"}';
  };
  try {
    const result = await live(a, model, { maxTurns: 2 });
    expect(result.turns).toBe(2);
    expect(a.record.entries[1].rationale?.reasoning).toBe("I want to find work");
    const decision = a.record.traces.findIndex((t) => t.kind === "repair"), action = a.record.traces.findIndex((t, i) => i > decision && t.kind === "action");
    expect(decision).toBeLessThan(action);
    expect(extractJson('<think>\n```json\n{"wrong":1}\n```\n</think> {"tool":"look"}')).toEqual({ tool: "look" });
    expect(instructions(a, undefined, false)).toContain("Do not include reasoning");
    const viewer = runViewer(a.record);
    expect(viewer).toContain("State before and after");
    a.record.trace({ kind: "test", response: "</script><img>" });
    expect(runViewer(a.record)).not.toContain("</script><img>");
  } finally { a.runtime.dispose(); }
});

it("preserves compatible-model reasoning, usage and inference settings without recording credentials", async () => {
  const record = new RunRecord({ mode: "run" });
  const upstream: typeof fetch = async (_url, init) => {
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ model: "qwen-test", max_tokens: 4096, temperature: 0.6, top_p: 0.9, seed: 7, response_format: { type: "json_schema" } });
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"intent":"See","tool":"look"}', reasoning_content: "A native reasoning trace" }, finish_reason: "stop" }], usage: { completion_tokens: 12 } }));
  };
  const model = openaiCompatible({ baseUrl: "http://localhost:8000/v1", apiKey: "secret", model: "qwen-test", maxTokens: 4096, temperature: 0.6, topP: 0.9, seed: 7, structured: true, fetch: record.fetch("policy-model", upstream) });
  expect(await model("Rules", [{ role: "user", content: "Look" }])).toContain('"tool":"look"');
  expect(JSON.stringify(record.traces)).not.toContain("secret");
  const trace = record.traces[0] as Trace;
  expect(JSON.stringify(trace.response)).toContain("A native reasoning trace");
  expect(JSON.stringify(trace.response)).toContain("completion_tokens");
  expect(record.metrics().tokens.policy).toEqual({ in: 0, out: 12 });
});

it("waits out a rate limit instead of ending the run", async () => {
  let calls = 0;
  const upstream: typeof fetch = async () =>
    ++calls === 1
      ? new Response("busy", { status: 429, headers: { "retry-after": "1" } })
      : new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }] }));
  const model = openaiCompatible({ baseUrl: "http://localhost:8000/v1", model: "m", fetch: upstream });
  expect(await model("Rules", [{ role: "user", content: "Look" }])).toBe("{}");
  expect(calls).toBe(2);
});

it("serializes concurrent tool calls while a narrator reply is pending", async () => {
  const a = localAgent();
  let release!: () => void, began!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  const started = new Promise<void>((resolve) => { began = resolve; });
  const say = vi.spyOn(a.runtime, "say").mockImplementation(async () => {
    began();
    await pending;
    a.runtime.command({ type: "wait", seconds: 60 });
    return { text: "A moment passes.", outcomes: [] };
  });
  try {
    const clock = a.engine.state.clock;
    const question = a.call("say", { text: "What do I see?" });
    const action = a.call("act", { command: { type: "wait", seconds: 120 } });
    await started;
    expect(a.engine.state.clock).toBe(clock);
    expect(a.record.entries).toHaveLength(0);
    release();
    await Promise.all([question, action]);
    expect(a.record.entries.map((e) => [e.tool, e.clock, e.after])).toEqual([["say", clock, clock + 60], ["act", clock + 60, clock + 180]]);
  } finally { release(); say.mockRestore(); a.runtime.dispose(); }
});

it("shows a waiting card in the reply that raised it", async () => {
  const a = localAgent();
  try {
    a.engine.cards.push({ title: "A neighbour calls", text: "She needs a hand.", choose: { card: "neighbour", choices: [{ index: 1, label: "Help" }] } } as never);
    const reply = await a.call("act", { command: { type: "wait", seconds: 60 } });
    expect(reply).toContain("WAITING FOR YOUR ANSWER");
    expect(reply).toContain("1. Help");
    await a.call("look");
    expect(a.record.metrics()).toMatchObject({ calls: 2, freeCalls: 1, refused: 0, tools: { act: 1, look: 1 } });
  } finally { a.runtime.dispose(); }
});

it("lets the agent ask the narrator about a pending encounter without bypassing its choice", async () => {
  const a = localAgent();
  a.engine.state.encounter = { card: "accost:robbers", at: { ...a.engine.state.player.pos }, clock: a.engine.state.clock };
  let asked = false;
  a.runtime.modelFetch = async (url) => {
    if (url === "/api/jev") return new Response("{}", { status: 503 });
    asked = true;
    return new Response(JSON.stringify({ text: JSON.stringify({ narration: "They are watching you. Running would be risky.", intents: [] }) }));
  };
  const clock = a.engine.state.clock;
  try {
    expect(await a.call("say", { text: "What do I see the robbers doing?" })).toContain("Running would be risky");
    expect(asked).toBe(true);
    expect(a.engine.state.encounter?.card).toBe("accost:robbers");
    expect(a.engine.state.clock).toBe(clock);
    expect(await a.call("act", { command: { type: "sleep", seconds: 3600 } })).toContain("Answer the encounter");
  } finally { a.runtime.dispose(); }
});

it("holds a narrator errand behind its yes/no offer", async () => {
  const a = localAgent();
  a.runtime.modelFetch = async (url) => url === "/api/jev" ? new Response("{}", { status: 503 })
    : new Response(JSON.stringify({ text: JSON.stringify({ narration: "Your legs are stiff from sitting.", intents: [], errand: { kind: "roam" }, offer: "Go for a walk?" }) }));
  try {
    expect(await a.call("say", { text: "I feel restless today, what could I do about it?" })).toContain("Go for a walk?");
    expect(a.runtime.running).toBe(false);
    a.runtime.command({ type: "choose", card: "offer", choice: 0 });
    expect(a.runtime.running).toBe(true);
  } finally { a.runtime.dispose(); }
});

it("enforces the USD spend cap before sending paid requests and skips retries on cap", async () => {
  const budget = new SpendBudget(0.01);
  let calls = 0;
  const upstream: typeof fetch = async () => {
    calls++;
    return new Response(
      JSON.stringify({
        model: "claude-sonnet-5-5",
        choices: [{ message: { content: "{}" } }],
        usage: { prompt_tokens: 2000, completion_tokens: 500 },
      }),
    );
  };
  const model = openaiCompatible({
    baseUrl: "https://api.openai.com/v1",
    model: "claude-sonnet-5-5",
    maxTokens: 500,
    fetch: budget.wrap(upstream, "claude-sonnet-5-5"),
  });
  await model("Rules", [{ role: "user", content: "Turn 1" }]);
  expect(calls).toBe(1);
  expect(budget.spentUsd).toBeGreaterThan(0.01);
  await expect(model("Rules", [{ role: "user", content: "Turn 2" }])).rejects.toThrow(BudgetExceededError);
  expect(calls).toBe(1);

  const localCalls = vi.fn(async () =>
    new Response(JSON.stringify({ choices: [{ message: { content: "{}" } }], usage: { prompt_tokens: 500000, completion_tokens: 500000 } })),
  );
  const freeBudget = new SpendBudget(0);
  const local = openaiCompatible({ baseUrl: "http://localhost:8000/v1", model: "qwen", fetch: freeBudget.wrap(localCalls) });
  expect(await local("Rules", [{ role: "user", content: "Local turn" }])).toBe("{}");
  expect(freeBudget.spentUsd).toBe(0);
});

it.each([408, 500, 502, 503, 504])("does not reuse a one-call allowance after HTTP %i", async status => {
  const baseUrl = "https://api.openai.com/v1", model = "gpt-6-luna";
  const turn = { role: "user" as const, content: "Look" };
  const body = JSON.stringify({ model, max_completion_tokens: 512, messages: [{ role: "system", content: "Rules" }, turn] });
  const cap = reserveCost(body, `${baseUrl}/chat/completions`);
  const budget = new SpendBudget(cap);
  const upstream = vi.fn(async () => new Response("Gateway error", { status, headers: { "retry-after": "0.001" } }));
  const policy = openaiCompatible({ baseUrl, model, maxTokens: 512, fetch: budget.wrap(upstream) });
  await expect(policy("Rules", [turn])).rejects.toThrow(BudgetExceededError);
  expect(upstream).toHaveBeenCalledTimes(1);
  expect(budget.spentUsd).toBe(cap);
  expect(budget.reservedUsd).toBe(0);
});

it.each([401, 402, 403, 429])("releases the allowance after HTTP %i and bills a successful request once", async status => {
  const url = "https://api.openai.com/v1/responses";
  const body = JSON.stringify({ model: "gpt-6.3-astra", max_output_tokens: 512, input: "Look" });
  const budget = new SpendBudget(reserveCost(body, url));
  const send = budget.wrap(vi.fn<typeof fetch>()
    .mockResolvedValueOnce(new Response("Refused", { status }))
    .mockResolvedValueOnce(Response.json({ model: "gpt-6.3-astra", usage: { input_tokens: 100, output_tokens: 50 } })));
  expect(await (await send(url, { body })).text()).toBe("Refused");
  expect(budget.remainingUsd()).toBe(budget.maxUsd);
  expect((await send(url, { body })).ok).toBe(true);
  expect(budget.spentUsd).toBeCloseTo((100 * 8 + 50 * 40) / 1e6, 8);
  expect(budget.reservedUsd).toBe(0);
});

it("prices Astra standard/fast, Luna upper bound, reasoning, and rejects unknown or uncapped requests", async () => {
  const url = "https://api.openai.com/v1/responses";
  const stdBody = JSON.stringify({ model: "gpt-6.3-astra", max_output_tokens: 1000, input: "hello" });
  const fastBody = JSON.stringify({ model: "gpt-6.3-astra", service_tier: "fast", max_output_tokens: 1000, input: "hello" });
  const prioBody = JSON.stringify({ model: "gpt-6.3-astra", service_tier: "priority", max_output_tokens: 1000, input: "hello" });
  const lunaBody = JSON.stringify({ model: "gpt-6-luna", max_completion_tokens: 1000, messages: [{ role: "user", content: "hi" }] });

  const autoBody = JSON.stringify({ model: "gpt-6.3-astra", service_tier: "auto", max_output_tokens: 1000, input: "hello" });
  expect(reserveCost(fastBody, url)).toBeCloseTo(reserveCost(autoBody, url) * 2, 8);
  const prioStdBody = JSON.stringify({ model: "gpt-6.3-astra", service_tier: "standard", max_output_tokens: 1000, input: "hello" });
  expect(reserveCost(prioBody, url)).toBeCloseTo(reserveCost(prioStdBody, url) * 2, 8);
  expect(reserveCost(prioBody, url)).toBeGreaterThan(0.08);
  expect(reserveCost(stdBody, url)).toBeGreaterThan(0.04);
  expect(reserveCost(lunaBody, url)).toBeGreaterThan(0.0016);
  expect(reserveCost(JSON.stringify({ model: "gpt-6.3-astra", max_output_tokens: 100, input: "日本語".repeat(50) }), url))
    .toBeGreaterThan(reserveCost(JSON.stringify({ model: "gpt-6.3-astra", max_output_tokens: 100, input: "a".repeat(150) }), url));
  expect(reserveCost(JSON.stringify({ model: "unknown-model", max_output_tokens: 500 }), url)).toBe(Infinity);
  expect(reserveCost(JSON.stringify({ model: "gpt-6.3-astra", service_tier: "turbo", max_output_tokens: 500 }), url)).toBe(Infinity);
  expect(reserveCost(JSON.stringify({ model: "gpt-6.3-astra" }), url)).toBe(Infinity);
  expect(reserveCost("not-json", url)).toBe(Infinity);
  expect(reserveCost("not-json", "http://127.0.0.1:8000/v1/responses")).toBe(0);

  expect(costForUsage("gpt-6.3-astra", { in: 1000, out: 500, cacheRead: 1000 }, url)).toBeCloseTo((2000 * 8 + 500 * 40) / 1e6, 8);
  expect(costForUsage("gpt-6.3-astra", { in: 1000, out: 500 }, url, "fast")).toBeCloseTo((1000 * 16 + 500 * 80) / 1e6, 8);
  expect(costForUsage("gpt-6.3-astra", { in: 1000, out: 500 }, url, "priority")).toBeCloseTo((1000 * 16 + 500 * 80) / 1e6, 8);
  expect(costForUsage("gpt-6-luna", { in: 1_000_000, out: 1_000_000 }, url)).toBeGreaterThanOrEqual(2.0);
  expect(costForUsage("unknown-model", { in: 100, out: 100 }, url)).toBe(Infinity);

  // Streaming Responses API SSE preserves chunk streaming, counts reasoning in output_tokens, and settles exact cost.
  const budget = new SpendBudget(0.2);
  let releaseChunk!: () => void;
  const gate = new Promise<void>((r) => { releaseChunk = r; });
  const encoder = new TextEncoder();
  const wrapped = budget.wrap(async () => {
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        controller.enqueue(encoder.encode('event: response.output_text.delta\ndata: {"type":"response.output_text.delta","delta":"Hi"}\n\n'));
        await gate;
        controller.enqueue(encoder.encode('event: response.completed\ndata: {"type":"response.completed","response":{"model":"gpt-6.3-astra","service_tier":"fast","usage":{"input_tokens":500,"input_tokens_details":{"cached_tokens":100},"output_tokens":250,"output_tokens_details":{"reasoning_tokens":80}}}}\n\n'));
        controller.close();
      },
    });
    return new Response(stream, { status: 200, headers: { "Content-Type": "text/event-stream" } });
  });
  const res = await wrapped(url, {
    method: "POST",
    body: JSON.stringify({ model: "gpt-6.3-astra", service_tier: "fast", stream: true, max_output_tokens: 500, input: "hello" }),
  });
  const reader = res.body!.getReader();
  const first = await reader.read();
  expect(new TextDecoder().decode(first.value)).toContain("response.output_text.delta");
  expect(budget.reservedUsd).toBeGreaterThan(0);
  // Second concurrent call exceeding remaining cap is refused while first is still streaming.
  await expect(wrapped(url, { method: "POST", body: JSON.stringify({ model: "gpt-6.3-astra", service_tier: "fast", max_output_tokens: 2000, input: "hi" }) }))
    .rejects.toThrow(BudgetExceededError);
  releaseChunk();
  while (!(await reader.read()).done) {}
  expect(budget.reservedUsd).toBe(0);
  expect(budget.spentUsd).toBeCloseTo((500 * 16 + 250 * 80) / 1e6, 8);
  expect(budget.tokens).toEqual({ in: 500, out: 250 });

  // HTTP 402 releases reservation cleanly without locking the response body.
  const b402 = new SpendBudget(0.5);
  const res402 = await b402.wrap(async () => new Response(JSON.stringify({ error: "out of credit" }), { status: 402 }))(url, { method: "POST", body: fastBody });
  expect(res402.status).toBe(402);
  expect(await res402.json()).toEqual({ error: "out of credit" });
  expect(b402.reservedUsd).toBe(0);
  expect(b402.spentUsd).toBe(0);

  // Lost response (thrown transport error) charges the conservative reserve.
  const bErr = new SpendBudget(0.5);
  await expect(bErr.wrap(async () => { throw Error("socket closed"); })(url, { method: "POST", body: fastBody })).rejects.toThrow("socket closed");
  expect(bErr.reservedUsd).toBe(0);
  expect(bErr.spentUsd).toBeCloseTo(reserveCost(fastBody, url), 8);

  const parsedSse = parseModelResponse('data: {"type":"response.completed","response":{"model":"gpt-6.3-astra","service_tier":"fast","usage":{"input_tokens":100,"output_tokens":50}}}\n');
  expect(parsedSse).toEqual({ model: "gpt-6.3-astra", serviceTier: "fast", usage: { in: 100, out: 50, cacheRead: 0, cacheWrite: 0 } });
});

it("enforces offline capture routes before navigation and refuses uncapped paid servers", async () => {
  await expect(startGameServer({ offline: false })).rejects.toThrow(/uncapped/i);
  const handlers: ((route: any) => Promise<unknown>)[] = [];
  const fakePage = { route: async (_p: unknown, fn: (route: any) => Promise<unknown>) => { handlers.push(fn); } };
  await enforceOfflineRoutes(fakePage as any, "http://127.0.0.1:5173");
  expect(handlers).toHaveLength(1);
  const call = async (url: string, method = "POST") => {
    let out: unknown;
    await handlers[0]({
      request: () => ({ url: () => url, method: () => method }),
      fulfill: (v: unknown) => { out = { fulfilled: v }; },
      continue: () => { out = { continued: true }; },
    });
    return out;
  };
  expect(await call("http://127.0.0.1:5173/api/life", "POST")).toEqual({ fulfilled: { status: 503, json: { error: "Offline capture mode." } } });
  expect(await call("http://127.0.0.1:5173/api/dialogue", "POST")).toEqual({ fulfilled: { status: 503, json: { error: "Offline capture mode." } } });
  expect(await call("http://127.0.0.1:5173/api/world-weaver", "GET")).toEqual({ fulfilled: { json: { enabled: false } } });
  expect(await call("http://127.0.0.1:5173/api/edu?view=config", "GET")).toEqual({ continued: true });
});

it("starts local automatic lives in Agent, skips start(false) when manageLives is false, and exposes life on inspect", async () => {
  const resolved = resolveSetting(setting, "agent-lives");
  if ("error" in resolved) throw Error(resolved.error);
  const runtime = new Runtime(smallSession(resolved.setting, "agent-lives"), { cacheTerrain: false });
  const actor = runtime.engine.state.actors.find((x) => x.kind === "human")!;
  actor.pos = { ...runtime.engine.state.player.pos, x: runtime.engine.state.player.pos.x + 1 };
  runtime.emit();
  try {
    const uiAgent = new Agent(runtime, new RunRecord({ mode: "play" }), { manageLives: false });
    expect(runtime.lives.get(actor)).toBeUndefined();
    const cliAgent = new Agent(runtime, new RunRecord({ mode: "run" }));
    const story = runtime.lives.get(actor)?.story;
    expect(story?.local).toBe(true);
    const text = `Life story:\n${story!.paragraphs.join("\n\n")}`;
    expect(await uiAgent.call("inspect", { target: actor.id })).toContain(text);
    expect(await cliAgent.call("inspect", { target: actor.id })).toContain(text);
  } finally { runtime.dispose(); }
});

it("parses playtest shorthands alongside JSON and trims repetitive scene lines", async () => {
  expect(parsePlayLine("l")).toEqual({ tool: "look", input: {} });
  expect(parsePlayLine("goto b1")).toEqual({ tool: "goto", input: { target: "b1" } });
  expect(parsePlayLine("goto 12 -4")).toEqual({ tool: "goto", input: { x: 12, y: -4 } });
  expect(parsePlayLine("enter b1")).toEqual({ tool: "act", input: { command: { type: "interact", target: "b1", action: "enter" } } });
  expect(parsePlayLine("wait 300")).toEqual({ tool: "act", input: { command: { type: "wait", seconds: 300 } } });
  expect(parsePlayLine("talk p1 Good morning")).toEqual({ tool: "talk", input: { target: "p1", text: "Good morning" } });
  expect(parsePlayLine("choose offer 0")).toEqual({ tool: "act", input: { command: { type: "choose", card: "offer", choice: 0 } } });
  expect(parsePlayLine('act {"command":{"type":"wait","seconds":60}}')).toEqual({ tool: "act", input: { command: { type: "wait", seconds: 60 } } });
  expect(parsePlayLine("inspect {")).toEqual({ error: "Use a tool name followed by a JSON object." });

  const a = localAgent("compact-scene", { offline: true });
  try {
    const seen = await a.call("look");
    expect(seen).not.toContain("player-member-");
    expect(seen).not.toContain("; Religious practice:");
    expect(seen).not.toContain("There is no open wound.");
    expect(seen).not.toContain("You are not ill.");
  } finally { a.runtime.dispose(); }
});

it("aborts Agent.talk as interrupted when beginDialogue triggers a setback or kills the player", async () => {
  const agent = localAgent("talk-interrupt", { offline: false });
  const fetchSpy = vi.spyOn(globalThis, "fetch");
  try {
    const e = agent.runtime.engine;
    const actor = e.state.actors.find((x) => x.kind === "human")!;
    actor.pos = { ...e.state.player.pos, x: e.state.player.pos.x + 1 };
    const origAdvance = e.advance.bind(e);
    e.advance = (secs: number, partner?: string) => {
      origAdvance(secs, partner);
      e.setback = { serial: (e.setback?.serial ?? 0) + 1, kicker: "YOU WAKE", title: "Carried home", text: "Test." };
    };
    const setbackReply = await agent.call("talk", { target: actor.id, text: "Hello" });
    expect(setbackReply).toMatch(/^INTERRUPTED\b/);
    expect((agent as unknown as { conversation?: unknown }).conversation).toBeUndefined();

    e.advance = (secs: number, partner?: string) => {
      origAdvance(secs, partner);
      e.state.player.dead = "wounds";
    };
    const deathReply = await agent.call("talk", { target: actor.id, text: "Hello" });
    expect(deathReply).toMatch(/^INTERRUPTED\b/);
    expect((agent as unknown as { conversation?: unknown }).conversation).toBeUndefined();
    expect(fetchSpy).not.toHaveBeenCalled();
    e.advance = origAdvance;
  } finally {
    fetchSpy.mockRestore();
    agent.runtime.dispose();
  }
});
