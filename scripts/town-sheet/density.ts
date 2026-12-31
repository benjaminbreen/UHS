/** How built-up and how well laid out a generated city is. No browser.
 *
 *   npx tsx scripts/town-sheet/density.ts "New York 1930" "Chicago 1950"
 *   printf '%s\n' "Lahore 1910" "Paris 1888" | xargs -P4 -I{} npx tsx scripts/town-sheet/density.ts "{}"
 *
 * Two lines per setting. The first, over the whole map: sites, the home site's
 * radius, buildings, those of three storeys or more, towers, strip-kit shops,
 * and the commonest building families. The second scores the home site's plan;
 * see `layoutScore`.
 */
import { resolveSetting } from "../../src/content/geography/resolve";
import { createSettingSession } from "../../src/runtime/session";
import { towerStyleFor } from "../../src/content/towers";
import { buildingModels } from "../../src/content/graphics/models";

type Cell = { x: number; y: number };
const key = (x: number, y: number) => `${x},${y}`;
const percent = (a: number, b: number) => Math.round((100 * a) / (b || 1));

/** What a street plan gets wrong, from the plan alone.
 * doors: houses whose door is within four cells of a street.
 * main, side: length of main and side streets with a building along them. An
 * east-west street is fronted from its north side, since doors face south; a
 * north-south one from either side. A set piece's own ground counts as a
 * front, and the mouth of a side street is left out of the length.
 * vacant, set: shares of the centre left empty, and under set-piece grounds.
 * bends: right angles where a main road turns with nothing else meeting it.
 * strays: cells of a street a leftover track is still drawn across.
 * crowded: statues and columns so close to a front that they are drawn over it. */
function layoutScore(p: any, objects: any[]) {
  const c = p.site.center, R = p.site.profile.radius;
  const streets = p.roads.filter((r: any) => /-(street|old)-\d/.test(r.id) && r.kind !== "bridge");
  const isMain = (r: any) => /-(street-0|old-1)/.test(r.id);
  const cover = new Set<string>(), built = new Set<string>();
  for (const r of streets) {
    const span = r.span ?? 1, lo = (span - 1) >> 1, alongX = r.points[0].y === r.points.at(-1).y;
    for (const q of r.points) for (let d = -lo; d < span - lo; d++) cover.add(alongX ? key(q.x, q.y + d) : key(q.x + d, q.y));
  }
  const houses = p.places.filter((b: any) => !b.claim?.startsWith("yard"));
  for (const b of houses) for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) built.add(key(x, y));
  const grounds = new Set<string>();
  for (const q of p.plots) if (q.precinct) for (let y = q.y; y < q.y + q.h; y++) for (let x = q.x; x < q.x + q.w; x++) grounds.add(key(x, y));
  const near = (q: Cell, n: number) => {
    for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) if (cover.has(key(q.x + dx, q.y + dy))) return true;
    return false;
  };
  const length = { main: 0, side: 0 }, fronted = { main: 0, side: 0 };
  for (const r of streets) {
    const lo = ((r.span ?? 1) - 1) >> 1, hi = (r.span ?? 1) - 1 - lo, alongX = r.points[0].y === r.points.at(-1).y;
    for (const q of r.points) {
      if (Math.hypot(q.x - c.x, q.y - c.y) > R * 0.85) continue;
      const beside = (d: number) => alongX ? [key(q.x, q.y - lo - d)] : [key(q.x - lo - d, q.y), key(q.x + hi + d, q.y)];
      if (beside(4).every((k) => cover.has(k))) continue;
      let hit = false;
      for (let d = 1; d <= 8 && !hit; d++) hit = beside(d).some((k) => built.has(k) || grounds.has(k));
      const kind = isMain(r) ? "main" : "side";
      length[kind]++;
      if (hit) fronted[kind]++;
    }
  }
  let town = 0, vacant = 0;
  for (let y = c.y - R; y <= c.y + R; y++) for (let x = c.x - R; x <= c.x + R; x++) {
    if (Math.hypot(x - c.x, y - c.y) > R * 0.7 || !p.surface.has(key(x, y))) continue;
    town++;
    if (p.pavement?.get(key(x, y)) === "vacant" && !built.has(key(x, y))) vacant++;
  }
  const set = p.plots.filter((q: any) => q.precinct).reduce((n: number, q: any) => n + q.w * q.h, 0);
  const ends = new Map<string, Set<string>>();
  for (const r of streets.filter(isMain)) for (const q of [r.points[0], r.points.at(-1)])
    (ends.get(key(q.x, q.y)) ?? ends.set(key(q.x, q.y), new Set()).get(key(q.x, q.y))!).add(r.points[0].y === r.points.at(-1).y ? "x" : "y");
  const through = new Map<string, number>();
  for (const r of streets) for (const q of r.points) through.set(key(q.x, q.y), (through.get(key(q.x, q.y)) ?? 0) + 1);
  const bends = [...ends].filter(([k, axes]) => axes.size === 2 && through.get(k) === 2).length;
  let strays = 0;
  for (const r of p.roads) if (r.kind === "path" && /-worksite-/.test(r.id)) for (const q of r.points.slice(1, -1)) if (cover.has(key(q.x, q.y))) strays++;
  const crowded = objects.filter((o) => /monument-\d|statue/.test(o.sprite ?? "") && o.pos.space === "outside" && houses.some((b: any) =>
    o.pos.x >= b.x - 1 && o.pos.x <= b.x + b.w && o.pos.y >= b.y && o.pos.y < b.y + b.h + 4)).length;
  return `doors ${percent(houses.filter((b: any) => near(b.entrance, 4)).length, houses.length)}% main ${percent(fronted.main, length.main)}% side ${percent(fronted.side, length.side)}% vacant ${percent(vacant, town)}% set ${percent(set, town)}% bends ${bends} strays ${strays} crowded ${crowded}`;
}

for (const q of process.argv.slice(2)) {
  const r = resolveSetting(q) as any;
  if (r.error) { console.log(q, r.error); continue; }
  const e = createSettingSession(r.setting, "panel") as any;
  const from = e.state.player.pos, plans = new Set<any>();
  for (let dy = -192; dy <= 192; dy += 4)
    for (let dx = -192; dx <= 192; dx += 4) {
      const x = Math.round(from.x) + dx, y = Math.round(from.y) + dy;
      const p = e.world.planAt(x, y);
      if (p) plans.add(p);
    }
  let n = 0, tower = 0, strip = 0, tall = 0, home: any;
  const families: Record<string, number> = {};
  for (const p of plans) {
    if (!home || p.site.profile.radius > home.site.profile.radius) home = p;
    for (const b of p.places) {
      const f: string = b.sprite ?? "", m = buildingModels[f] as any;
      if (!m || b.claim?.startsWith("yard")) continue;
      n++;
      if (towerStyleFor(f)) tower++;
      if (f.startsWith("candidate-")) strip++;
      // The anchor is the wall's foot in sprite pixels: over 200 is three storeys.
      if (m.anchor[1] > 200) tall++;
      const k = f.replace(/-(north|east|west)$/, "").replace(/-urban.*$/, "").replace(/-\d+$/, "").replace(/^candidate-modern-.*/, "strip-kit");
      families[k] = (families[k] ?? 0) + 1;
    }
  }
  const top = Object.entries(families).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k}:${v}`).join(" ");
  console.log(`${q.padEnd(18)} sites ${String(plans.size).padStart(2)} homeR ${home?.site.profile.radius} bld ${String(n).padStart(4)} tall ${String(tall).padStart(4)} towers ${String(tower).padStart(3)} strip ${String(strip).padStart(3)} | ${top}`);
  console.log(`${"".padEnd(18)} ${layoutScore(home, e.state.objects)}`);
}
