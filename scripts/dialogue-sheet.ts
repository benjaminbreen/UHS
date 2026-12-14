/**
 * Puts the same player lines to a fixed cast of NPCs and writes the replies side by side, to judge NPC prompt changes.
 *
 *   npm run dialogue:sheet                       prompts only, no calls
 *   npm run dialogue:sheet -- --paid             Astra Fast, $1 cap (--max-usd to change; --provider haiku for dev comparison)
 *   npm run dialogue:sheet -- --paid --setting "Dyer in Kyoto, 1350" --line "Who rules here?"
 *   npm run dialogue:sheet -- --setting "Fisher in Kochi, 360" --repeat 3 \
 *     --scene "speaker=Trader;heard=Kavitha>Kavitha:fish basket;line=I was carrying them for her."
 *
 * A --scene stages one person instead of the fixed cast: speaker (a name, or part of a role), trust, heard
 * (Teller>Owner:thing, a story about the player at one remove), saw (Owner:thing, the same seen first-hand),
 * and its own lines (line=a|b). --repeat runs every conversation that many times from the same start.
 *
 * Writes artifacts/dialogue/<seed>-<time>.md. Each NPC's lines run as one conversation, so repetition shows.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { loadEnv } from "vite";
import { dialogue } from "../server/dialogue";
import { SpendBudget } from "../src/agents/budget";
import { resolveSetting } from "../src/content/geography/resolve";
import { hear } from "../src/core/word";
import { dialogueTurn, type DialogueLine } from "../src/narrator/dialogue";
import { createSettingSession, Runtime } from "../src/runtime/session";
import type { Actor } from "../src/core/types";

const args = process.argv.slice(2);
const all = (name: string) => args.flatMap((a, i) => (a === name && args[i + 1] ? [args[i + 1]] : []));
const paid = args.includes("--paid") && !args.includes("--offline");
const budget = new SpendBudget(args.includes("--max-usd") ? Number(all("--max-usd")[0]) : undefined);
const upstream = budget.wrap(fetch);
const provider = all("--provider")[0] === "haiku" ? "haiku" : "openai";
const seed = all("--seed")[0] ?? "sheet";
const settings = all("--setting").length ? all("--setting") : ["Farm hand in Iroquoia, 1199", "Dyer in Kyoto, 1350", "Clerk in Lagos, 1925"];
const lines = all("--line").length
  ? all("--line")
  : ["", "How's the work going?", "What do you dream about?", "What's the news?", "You're a liar and everyone knows it."];
const scenes = all("--scene").map((scene) => Object.fromEntries(scene.split(";").filter((part) => part.includes("=")).map((part) => [part.slice(0, part.indexOf("=")).trim(), part.slice(part.indexOf("=") + 1).trim()])));
const repeat = Math.max(1, Number(all("--repeat")[0] ?? 1) || 1);
const env = paid ? { ...loadEnv("development", process.cwd(), ""), ...process.env } : {};
if (provider === "haiku" && env.UHS_ORIGIN) throw Error("Haiku comparisons are for local development only.");

/** Kin, a stranger, a child and an elder: the cases that most often go wrong. */
function cast(runtime: Runtime): [string, Actor][] {
  const { player, actors } = runtime.engine.state;
  const people = actors.filter((a) => a.kind === "human" && a.id !== player.id);
  const kin = (a: Actor) => a.householdId === player.householdId || a.relations?.some((r) => r.other === player.id);
  const picks: [string, Actor | undefined][] = [
    ["kin", people.find((a) => kin(a) && (a.age ?? 30) >= 13)],
    ["stranger", people.find((a) => !kin(a) && (a.age ?? 30) >= 18 && (a.age ?? 30) < 60)],
    ["child", people.find((a) => !kin(a) && (a.age ?? 30) < 13)],
    ["elder", people.find((a) => !kin(a) && (a.age ?? 30) >= 60)],
  ];
  return picks.filter((p): p is [string, Actor] => !!p[1]);
}

function person(runtime: Runtime, who = "") {
  const query = who.trim().toLowerCase();
  if (!query) throw Error("No person named in --scene.");
  const { player, actors } = runtime.engine.state;
  const people = actors.filter((a) => a.kind === "human" && a.id !== player.id);
  const found = people.find((a) => a.name.toLowerCase() === query) ?? people.find((a) => a.role.toLowerCase().includes(query));
  if (!found) throw Error(`No such person here: ${who}`);
  return found;
}
/** Puts one person in a known state: how they stand with the player, what they heard or saw. */
function stage(runtime: Runtime, actor: Actor, scene: Record<string, string>) {
  const { state } = runtime.engine;
  const find = (who: string) => person(runtime, who);
  const story = (text: string, hops: number) => {
    const [whose, object] = text.split(":"), [teller, owner] = whose.includes(">") ? whose.split(">") : [undefined, whose];
    hear(actor, { act: "made off with", object, victim: find(owner)?.id, tone: hops ? -4 : -8, at: state.clock, hops, ...(teller ? { from: find(teller)?.id } : {}) });
    actor.trust += hops ? -2 : -8;
    if (!hops) {
      actor.wronged = state.clock;
      actor.memories.push(`Saw player pick up ${object}`);
    }
  };
  if (scene.heard) story(scene.heard, 1);
  if (scene.saw) story(scene.saw, 0);
  if (scene.trust !== undefined) {
    const trust = scene.trust.trim() ? Number(scene.trust) : NaN;
    if (!Number.isFinite(trust)) throw Error(`Invalid trust in --scene: ${scene.trust}`);
    actor.trust = trust;
  }
}
const restore = (actor: Actor, saved: Actor) => {
  for (const key of Object.keys(actor)) delete (actor as unknown as Record<string, unknown>)[key];
  Object.assign(actor, saved);
};

async function converse(runtime: Runtime, label: string, actor: Actor, lines: string[]) {
  const prompts: string[] = [];
  runtime.modelFetch = async (url, init) => {
    prompts.push(JSON.parse(String(init?.body)).user);
    if (!paid) return new Response(JSON.stringify({ text: "(offline)", regard: 0 }));
    const body = JSON.stringify({ ...JSON.parse(String(init?.body)), provider, stream: undefined });
    // Each NPC its own caller, so the per-minute limit meant for players does not throttle the sheet.
    const headers = { "content-type": "application/json", "x-forwarded-for": `${label}-${actor.id}` };
    return dialogue(new Request(`http://localhost${url}`, { method: "POST", headers, body }), env, upstream);
  };
  const history: DialogueLine[] = [];
  const out = [`### ${label}: ${actor.name}, ${actor.role}, ${actor.age ?? "adult"}`, ""];
  for (const said of lines) {
    const reply = await dialogueTurn(runtime, actor.id, said, history);
    if (said) {
      history.push({ speaker: "player", text: said });
      out.push(`> **Player:** ${said}`);
    }
    const tags = [reply.mood, reply.regard ? `regard ${reply.regard}` : "", reply.leave ? `leaves ${reply.leave}` : ""].filter(Boolean).join(", ");
    out.push(reply.error ? `**${actor.name}:** _error: ${reply.error}_` : `**${actor.name}:** ${reply.action ? `_[${reply.action}]_ ` : ""}${reply.text}${tags ? ` _(${tags})_` : ""}`, "");
    if (reply.error) break;
    history.push({ speaker: "npc", text: reply.text, action: reply.action });
  }
  out.push("<details><summary>Prompts</summary>", "", ...prompts.map((p, i) => `Turn ${i + 1}:\n\n\`\`\`\n${p}\n\`\`\`\n`), "</details>", "");
  return out.join("\n");
}

const sections: string[] = [];
for (const name of settings) {
  const start = resolveSetting(name, seed);
  if (!("setting" in start)) {
    console.error(`${name}: ${"error" in start ? start.error : "not resolved"}`);
    continue;
  }
  const runtime = new Runtime(createSettingSession(start.setting, seed), { cacheTerrain: false });
  const people: [string, Actor][] = scenes.length
    ? scenes.map((scene) => [Object.entries(scene).map(([key, value]) => `${key}=${value}`).join("; "), person(runtime, scene.speaker)])
    : cast(runtime);
  console.log(`${name}: ${people.map(([label, a]) => `${label} ${a.name}`).join(", ")}`);
  const parts: string[] = [];
  // In turn, not at once: modelFetch belongs to the runtime.
  for (const [n, [label, actor]] of people.entries()) {
    const unstaged = structuredClone(actor);
    if (scenes[n]) stage(runtime, actor, scenes[n]);
    // A conversation leaves memories behind; each take starts from the same person.
    const staged = structuredClone(actor), asks = structuredClone(runtime.engine.state.asks);
    for (let take = 0; take < repeat; take++) {
      parts.push(await converse(runtime, repeat > 1 ? `${label} (take ${take + 1})` : label, actor, scenes[n]?.line?.split("|") ?? lines));
      restore(actor, structuredClone(staged));
      runtime.engine.state.asks = structuredClone(asks);
    }
    restore(actor, structuredClone(unstaged));
  }
  runtime.dispose();
  sections.push(`## ${name}\n\n${parts.join("\n")}`);
}
mkdirSync("artifacts/dialogue", { recursive: true });
const file = `artifacts/dialogue/${seed}-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.md`;
const model = paid ? (provider === "haiku" ? "Haiku" : "gpt-6.3-astra Fast") : "offline: prompts only";
if (paid) console.log(`API spend $${budget.spentUsd.toFixed(4)} / $${budget.maxUsd.toFixed(2)}`);
writeFileSync(file, `# Dialogue sheet (${model}, seed ${seed})\n\n${sections.join("\n\n")}`);
console.log(file);
