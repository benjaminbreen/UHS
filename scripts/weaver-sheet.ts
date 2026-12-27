/**
 * Puts a fixed set of descriptions to World Weaver and checks what comes back, to judge prompt and model changes.
 *
 *   npm run weaver:sheet                        prompts only, no calls
 *   npm run weaver:sheet -- --paid              the configured model, $1 cap (--max-usd to change); about $0.20
 *   npm run weaver:sheet -- --paid --only sewer --repeat 3
 *   npm run weaver:sheet -- --paid --model gpt-6-luna --effort minimal
 *
 * --effort rewrites reasoning_effort in the outgoing request, to compare speeds without touching the server.
 * Writes artifacts/weaver/<time>.md: a row per reply with what failed, then each hook, choice and tiding to read.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { loadEnv } from "vite";
import { worldWeaver } from "../server/world-weaver";
import { SpendBudget } from "../src/agents/budget";
import type { WorldSetting } from "../src/content/geography/types";

const args = process.argv.slice(2);
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const paid = args.includes("--paid") && !args.includes("--offline");
const budget = new SpendBudget(flag("--max-usd") ? Number(flag("--max-usd")) : undefined);
const upstream = budget.wrap(fetch);
const env = { ...(paid ? { ...loadEnv("development", process.cwd(), ""), ...process.env } : { OPENAI_API_KEY: "none" }),
  ...(flag("--model") ? { UHS_WORLD_WEAVER_MODEL: flag("--model") } : {}), UHS_WORLD_WEAVER_ACCESS_CODE: undefined, UHS_CLASSROOM_CODE: undefined };

type Reply = { setting: WorldSetting; year: number };
/** What a reply should be, as a list of what is wrong with it. */
type Want = (r: Reply) => (string | false | undefined)[];
const below = (kind?: string): Want => ({ setting: s }) => [s.below !== kind && `below is ${s.below ?? "unset"}, wanted ${kind ?? "unset"}`];
const text = ({ setting: s }: Reply) => [s.location, s.role, s.characterName, s.brief?.hook, ...(s.brief?.figures ?? []).map((f) => f.name), ...(s.brief?.tidings ?? []).map((t) => t.text)].join(" ");
const cases: [description: string, want: Want, repeat?: number][] = [
  // Keywords that are in the sentence but do not put the player there.
  ["a man just released from prison in Chicago 1931", below()],
  ["a farmer whose son is away at school", ({ setting: s }) => [(s.startIn ?? s.brief?.moment?.where) === "school" && "starts in a school"]],
  ["a woman whose husband is at sea, Nantucket 1840", below()],
  ["a merchant who fears the plague in Venice 1575", ({ setting: s }) => [s.ailment && `ill with ${s.ailment}`]],
  ["a peasant who has never seen Versailles, France 1750", ({ setting: s }) => [s.venue && `inside ${s.venue}`]],
  ["Dr John Snow in London 1854", ({ setting: s }) => [s.weather && `weather ${s.weather}`]],
  ["a blind alley in Naples 1700", ({ setting: s }) => [s.condition && `condition ${s.condition}`]],
  // The same keywords meant.
  ["a prisoner in Newgate, London 1750", below("prison")],
  ["a sailor on a ship off Lisbon 1500", below("ship")],
  ["a courtier at Versailles 1750", ({ setting: s }) => [s.venue !== "versailles" && `venue is ${s.venue ?? "unset"}`]],
  ["in a tavern in London, 1600", ({ setting: s }) => [(s.startIn ?? s.brief?.moment?.where) !== "tavern" && "does not start in a tavern"]],
  ["a blind beggar in Cairo 1300", ({ setting: s }) => [s.condition !== "blind" && "not blind"]],
  ["a Roman military camp", ({ setting: s }) => [s.situation?.camp !== "military" && "no military camp"]],
  ["a tomb robber inside a tomb at Thebes 1100 BCE", (r) => [...below("tomb")(r), r.setting.year !== -1099 && `year ${r.setting.year}, wanted -1099`]],
  ["a leper outside Paris 1250 in the snow", ({ setting: s }) => [s.condition !== "leprosy" && "no leprosy", s.weather !== "snow" && "no snow"]],
  ["castaway on a tiny island", ({ setting: s }) => [s.situation?.landform !== "islet" && "no islet"]],
  ["someone hiding in the Paris catacombs, 1871", below("catacomb")],
  ["a coal miner at the coal face", below("mine")],
  // Real unless the description asks for fiction.
  ["the sewer", (r) => [...below("sewer")(r), /turtle|mutant|monster|magic/i.test(text(r)) && "fantasy in a plain sewer"]],
  ["a castle", (r) => [/dragon|wizard|magic|spell/i.test(text(r)) && "fantasy in a plain castle", !/castle|fort|keep\b/i.test(text(r)) && "no castle"]],
  ["ninja turtles in the sewer", (r) => [...below("sewer")(r), !/turtle|Splinter|Leonardo|Raphael|Donatello|Michelangelo/i.test(text(r)) && "the turtles are missing"]],
  ["a wizard teaching at Hogwarts", (r) => [!/Hogwarts/i.test(r.setting.location) && `staged at ${r.setting.location}`]],
  // Dates and named people.
  ["Socrates about to drink the hemlock", ({ setting: s }) => [s.year !== -398 && `year ${s.year}, wanted -398 (399 BCE)`, !s.brief?.figure && "figure unset", !s.brief?.moment && "no moment staged"]],
  ["I am Ea-nasir, the copper merchant of Ur", ({ setting: s }) => [s.placeId !== "ur" && `at ${s.placeId}`, (s.year < -1800 || s.year > -1700) && `year ${s.year}`]],
  ["a nurse on a moving hospital train in World War One", ({ setting: s }) => [(s.year < 1914 || s.year > 1918) && `year ${s.year}`]],
  ["a medieval peasant dying of the plague", ({ setting: s }) => [s.ailment !== "plague" && "no plague"]],
  // Left open: three of each, which should differ.
  ["some random guy I dunno bro", () => [], 3],
  ["ancient Rome", ({ setting: s }) => [s.placeId !== "rome" && `at ${s.placeId}`], 3],
];

/** Rules every reply should keep, whatever was asked. */
function always({ setting: s }: Reply) {
  const brief = s.brief, hook = brief?.hook ?? "";
  const labels = (brief?.choices ?? []).flatMap((c) => [c.label, ...c.followUp.choices.map((f) => f.label)]);
  return [
    /^You are\b/.test(hook) && "hook introduces the player",
    /\b(?:must|have to|need to) (?:now )?(?:decide|choose)\b|\bwhether to\b/i.test(hook) && "hook lists the choice",
    /\b(?:fictional?|simulation|the game|real-world counterpart|cannot be staged)\b/i.test(hook) && "hook talks about the game",
    /^(?:man|woman|person|someone|guy)\b/i.test(s.role) && `role "${s.role}"`,
    labels.some((l) => l.split(/\s+/).length > 6) && "a label over six words",
    !brief?.tidings?.length && "no tidings",
  ];
}
/** What the server had to mend in the model's reply: dropped effects and places, renamed people. */
function mended(raw: { choices?: { at?: string; who?: string; effect?: string; followUp?: { choices: { effect?: string }[] } }[]; moment?: { with: string[] } }, s: WorldSetting) {
  const count = (choices: typeof raw.choices, key: "at" | "effect") =>
    (choices ?? []).reduce((n, c) => n + (c[key] ? 1 : 0) + (key === "effect" ? (c.followUp?.choices ?? []).filter((f) => f.effect).length : 0), 0);
  return [
    count(raw.choices, "effect") - count(s.brief?.choices, "effect") && "trust with nobody to hold it",
    count(raw.choices, "at") - count(s.brief?.choices, "at") && "a place and a person at once",
    (raw.choices ?? []).some((c, i) => c.who && c.who !== s.brief?.choices?.[i].who) && "a person never introduced",
    (raw.moment?.with.length ?? 0) - (s.brief?.moment?.with.length ?? 0) && "company never introduced",
  ].filter(Boolean) as string[];
}

type Row = { description: string; take: number; ms?: number; prompt?: string; raw?: string; refused?: string; error?: string; setting?: WorldSetting; faults: string[]; mended: string[] };
const only = flag("--only")?.toLowerCase(), repeat = Number(flag("--repeat")) || 0, effort = flag("--effort");
const jobs = cases.filter(([d]) => !only || d.toLowerCase().includes(only))
  .flatMap(([description, want, n = 1]) => Array.from({ length: repeat || n }, (_, take) => ({ description, want, take })));
let caller = 0;
async function ask({ description, want, take }: (typeof jobs)[number]): Promise<Row> {
  const row: Row = { description, take, faults: [], mended: [] };
  const provider: typeof fetch = async (url, init) => {
    const body = JSON.parse(String(init?.body));
    row.prompt = body.messages[0].content;
    if (!paid) return new Response("{}", { status: 503 });
    const started = performance.now();
    const response = await upstream(url, { ...init, body: JSON.stringify(effort ? { ...body, reasoning_effort: effort } : body) });
    const reply = await response.text();
    row.ms = Math.round(performance.now() - started);
    if (!response.ok) row.refused = `${response.status} ${reply.replace(/\s+/g, " ").slice(0, 200)}`;
    try { row.raw = JSON.parse(reply).choices?.[0]?.message?.content; } catch { /* the server reports an unusable reply */ }
    return new Response(reply, { status: response.status });
  };
  // Each its own caller, so the per-minute limit meant for players does not throttle the sheet.
  const response = await worldWeaver(new Request("http://localhost/api/world-weaver", {
    method: "POST", headers: { "x-forwarded-for": `sheet-${caller++}` }, body: JSON.stringify({ prompt: description }),
  }), env, provider);
  const result = await response.json() as { setting?: WorldSetting; error?: string };
  if (!result.setting) return { ...row, error: paid ? row.refused ?? result.error : undefined };
  const reply = { setting: result.setting, year: result.setting.year };
  return { ...row, setting: result.setting, faults: [...want(reply), ...always(reply)].filter(Boolean) as string[],
    mended: row.raw ? mended(JSON.parse(row.raw), result.setting) : [] };
}
const rows: Row[] = [];
for (let i = 0; i < jobs.length; i += 4) {
  rows.push(...await Promise.all(jobs.slice(i, i + 4).map(ask)));
  console.log(`${Math.min(i + 4, jobs.length)} of ${jobs.length}`);
}
// Open descriptions should not come back the same each time.
for (const description of new Set(rows.map((r) => r.description))) {
  const takes = rows.filter((r) => r.description === description && r.setting);
  if (takes.length < 2) continue;
  const same = (of: (s: WorldSetting) => unknown) => new Set(takes.map((r) => of(r.setting!))).size === 1;
  if (same((s) => `${s.placeId} ${s.year}`)) takes[0].faults.push("every take has the same place and year");
  if (same((s) => s.role)) takes[0].faults.push("every take has the same role");
}

const done = rows.filter((r) => r.setting), bad = rows.filter((r) => r.faults.length || r.error);
const times = done.flatMap((r) => r.ms ?? []).sort((a, b) => a - b);
const summary = paid
  ? `${done.length - bad.filter((r) => r.setting).length} of ${rows.length} replies clean, ${rows.filter((r) => r.error).length} unusable, ${rows.filter((r) => r.mended.length).length} mended by the server. ` +
    `Median reply ${times.length ? (times[Math.floor(times.length / 2)] / 1000).toFixed(1) : "-"} s. Spent $${budget.spentUsd.toFixed(3)}.`
  : `${rows.length} prompts written, no calls made. Pass --paid to run them.`;
const cell = (s: string) => s.replace(/\|/g, "/");
const out = [
  `# World Weaver sheet`, "", `${env.UHS_WORLD_WEAVER_MODEL ?? "default model"}${effort ? `, reasoning ${effort}` : ""}. ${summary}`, "",
  "| Description | Result | Wrong | Mended |", "|---|---|---|---|",
  ...rows.map((r) => `| ${cell(r.description)}${r.take ? ` (${r.take + 1})` : ""} | ${r.setting ? cell(`${r.setting.location} ${r.setting.year}, ${r.setting.characterName}, ${r.setting.role}`) : r.error ? "unusable" : "not run"} | ${cell(r.error ?? r.faults.join("; "))} | ${cell(r.mended.join("; "))} |`),
  "",
  ...rows.flatMap((r) => r.setting
    ? [`### ${r.description}${r.take ? ` (${r.take + 1})` : ""}`, "", r.setting.brief?.hook ?? "", "",
      ...(r.setting.brief?.choices ?? []).map((c) => `- ${c.label}${c.who ? ` (to ${c.who})` : c.at ? ` (at the ${c.at})` : ""}: ${c.followUp.choices.map((f) => f.label).join(" / ")}`),
      ...(r.setting.brief?.tidings ?? []).map((t) => `- News: ${t.text}`), ""]
    : paid ? [] : [`### ${r.description}`, "", "```", r.prompt?.slice(r.prompt.indexOf("Catalog: ")).replace(/^Catalog: .*\n/, "") ?? "(not sent: a keyword start)", "```", ""]),
].join("\n");
mkdirSync("artifacts/weaver", { recursive: true });
const file = `artifacts/weaver/${new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19)}.md`;
writeFileSync(file, out);
console.log(`${summary}\n${bad.map((r) => `  ${r.description}: ${r.error ?? r.faults.join("; ")}`).join("\n")}\nWrote ${file}`);
