import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import type { WorldSetting } from "../../content/geography/types";
import { masonry, type Masonry } from "../../content/settlements/terraces";
import { block, clay, part, shared, tube } from "./clay";
import { brinkMeshes, crag, cragBody, cragOf, cragSkin, Rock, shoulder, type Brinks, type Spot } from "./crags";
import { CHUNK, countryOf, layAt, surfaceHeight, turfColour, WATERLINE } from "./ground";
import { waterUniforms } from "./water";
import { hash, noise } from "./pixels";
import { Press, turfBlades, place } from "./plants";
import { reliefOf, TIER, UP } from "./relief";
import { froth, surfaces } from "./swatch";

/** Distances from the step's line, downhill positive. The band is set back so both sides keep room to walk. */
const BACK = -0.35, LIP = 0.13, FOOT = 0.36, COPE = 0.27;
type Cut = Parameters<typeof clay>[0];
/** A wall somebody built: its capping, its face, and how the face is laid. */
type Look = {
  cope: THREE.Color; body: THREE.Color; cut: Cut;
  /** How far the foot stands out, for walls that lean back into the hill. */
  foot?: number;
  /** Painted bands, from the top: down to this share of the height, this colour. */
  bands?: [number, THREE.Color][];
  /** Timber ends left sticking out of the face. */
  pegs?: true;
};
const C = (c: string) => new THREE.Color(c);
const laid = (rows: number, per: number, mortar: string, mottle: number, bevel = 0.035, depth = 0.7): Cut => ({ coursed: { rows, per, bevel, depth, mortar: C(mortar), mottle } });
const cut = (x: number, y: number, depth: number, soft = 0): Cut => ({ carved: { grain: [x, y, x], depth, soft } });
const LOOKS: Record<Masonry, Look> = {
  drystone: { cope: C("#d3cab6"), body: C("#a39480"), cut: cut(0.5, 0.26, 0.085) },
  rubble: { cope: C("#ddd1b4"), body: C("#a98f6e"), cut: cut(0.56, 0.4, 0.095) },
  ashlar: { cope: C("#ecdfbf"), body: C("#d3b888"), cut: laid(3, 1, "#8d7450", 0.24, 0.045) },
  marble: { cope: C("#e6e1d8"), body: C("#d3cdc4"), cut: laid(2, 1, "#7d756e", 0.2, 0.04, 0.8) },
  travertine: { cope: C("#f0e2c4"), body: C("#dcc49a"), cut: laid(3, 1, "#94794f", 0.2, 0.06, 0.95) },
  "red-sandstone": { cope: C("#e9b490"), body: C("#b9492f"), cut: laid(3, 1, "#6f2a1e", 0.22, 0.035), bands: [[0.16, C("#f0e4d2")]] },
  "fitted-andesite": { cope: C("#aaa69f"), body: C("#8d8a86"), cut: cut(0.72, 0.55, 0.17, 0.02), foot: 0.4 },
  ishigaki: { cope: C("#8f918f"), body: C("#74787a"), cut: cut(0.6, 0.46, 0.15, 0.01), foot: 0.62 },
  "lime-stucco": { cope: C("#ece1cb"), body: C("#e2d2b6"), cut: {}, foot: 0.5, bands: [[0.24, C("#e8dcc4")], [0.5, C("#a8321f")]] },
  "laterite-block": { cope: C("#b98058"), body: C("#97492c"), cut: laid(3, 2, "#4d2218", 0.4, 0.04, 0.8) },
  "coral-rag": { cope: C("#eae1cd"), body: C("#d6c9ae"), cut: cut(0.36, 0.28, 0.05, 0.05) },
  banco: { cope: C("#d9a066"), body: C("#c07f49"), cut: {}, foot: 0.44, pegs: true },
  "stock-brick": { cope: C("#e2dac8"), body: C("#c4a062"), cut: laid(7, 3, "#d8ccb2", 0.5, 0.022, 0.5) },
  "grey-brick": { cope: C("#b9bdb8"), body: C("#7b8485"), cut: laid(8, 3, "#c9cbc3", 0.3, 0.02, 0.5) },
  brick: { cope: C("#e4d9c2"), body: C("#b4492f"), cut: laid(7, 3, "#dbc9ae", 0.42, 0.022, 0.5) },
  concrete: { cope: C("#dcdad4"), body: C("#b4b2ab"), cut: laid(1, 1, "#86847e", 0.08, 0.02, 0.4) },
  adobe: { cope: C("#e2c092"), body: C("#c58d5b"), cut: {} },
  timber: { cope: C("#c08a52"), body: C("#8a5a34"), cut: cut(0.34, 2.4, 0.07) },
};
/** Rough walls are built of what lies about: they take the colour of the local rock. */
const local = new Map<string, Look>();
function lookOf(c: TopographyCell, o: TopographyCell | undefined, at: WorldSetting | undefined): Look {
  const edge = c.edge ?? o?.edge ?? (c.feature === "paving" ? "ashlar" : "drystone"), kind = at ? masonry(at, edge) : edge, look = LOOKS[kind];
  if (kind !== "drystone" && kind !== "rubble") return look;
  const w = cragOf(c, o), id = `${kind}:${w}`;
  let l = local.get(id);
  if (!l) { const own = C({ chalk: "#e4dcc8", limestone: "#d6c6a2", granite: "#a99a8d", basalt: "#6c6d78", sandstone: "#cf9d5b", redstone: "#bd6540", shale: "#857c72", laterite: "#b3603a" }[w]); local.set(id, (l = { ...look, body: look.body.clone().lerp(own, 0.7), cope: look.cope.clone().lerp(own.clone().lerp(C("#fff4e0"), 0.45), 0.6) })); }
  return l;
}
/** Whether somebody built this step, or the land simply breaks there. */
const built = (c: TopographyCell, o?: TopographyCell) => !!(c.edge ?? o?.edge) || c.feature === "paving";

let skin: THREE.Material | undefined;
const stone = () => (skin ??= clay({ vertex: true, gloss: true, detail: { ...surfaces().plaster, scale: 0.62, bump: 0.42 } }));
const FOAM = new THREE.Color("#ffffff");
let spill: THREE.MeshStandardMaterial | undefined;
/** Water going over a step: streaks running down into white. */
const fall = () => {
  if (spill) return spill;
  waterUniforms.tFroth.value ??= froth();
  spill = new THREE.MeshStandardMaterial({ roughness: 0.2, transparent: true, side: THREE.DoubleSide });
  spill.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: shared.uTime, uShallow: waterUniforms.uShallow, uMid: waterUniforms.uMid, tFroth: waterUniforms.tFroth });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float gloss; varying float vDown; varying vec3 vWorld;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDown = gloss; vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec3 uShallow, uMid; uniform sampler2D tFroth; varying float vDown; varying vec3 vWorld;")
      .replace("#include <color_fragment>", `float across = vWorld.x * 0.8 + vWorld.z * 0.8, run = vWorld.y * 0.16 + uTime * 0.42;
        // Long ropes of white over blue, quickest in the middle, breaking up into spray at the foot.
        float rope = texture2D(tFroth, vec2(across * 0.42, run * 0.5)).b, thread = texture2D(tFroth, vec2(across * 1.25 + 0.3, run * 0.9)).b;
        float white = smoothstep(0.42, 0.72, rope * 0.62 + thread * 0.45 + smoothstep(0.55, 1.0, vDown) * 0.42 + (1.0 - smoothstep(0.0, 0.14, vDown)) * 0.24);
        diffuseColor = vec4(mix(mix(uMid, uShallow, 0.35 + rope * 0.4), vec3(0.97, 1.0, 0.99), white), mix(0.86, 0.98, white));`);
  };
  return spill;
};
export const cliffMats = [stone, fall];
const cuts = new Map<Cut, THREE.Material>();
const carved = (l: Look) => { let m = cuts.get(l.cut); if (!m) cuts.set(l.cut, (m = clay({ vertex: true, gloss: true, detail: { ...surfaces().plaster, scale: 0.9, bump: 0.3 }, ...l.cut }))); return m; };

/** The coping's section, from its foot at the back over the top to the drip under its lip: out, up, brightness. */
const SECTION: [number, number, number][] = [[BACK, -0.08, 0.7], [BACK, COPE - 0.18, 0.86], [BACK + 0.02, COPE - 0.13, 1.06], [BACK + 0.07, COPE - 0.1, 1.05], [-0.11, COPE - 0.09, 1], [LIP - 0.08, COPE - 0.1, 1.04], [LIP - 0.02, COPE - 0.13, 1.12], [LIP + 0.012, COPE - 0.19, 0.98], [LIP + 0.01, COPE - 0.36, 0.74], [LIP - 0.03, COPE - 0.42, 0.5], [LIP - 0.12, COPE - 0.42, 0.34]];

function coping(rock: Rock, line: Spot[], y: (i: number) => number, look: Look, cracks: number[]) {
  const c = new THREE.Color();
  // Extra rings either side of a crack let it cut in as a fine dark line.
  const rings: { s: Spot; y: number; cut: number }[] = [];
  line.forEach((s, i) => {
    if (!cracks.includes(i)) { rings.push({ s, y: y(i), cut: 0 }); return; }
    const o = line[i ? i - 1 : i + 1], toward = (t: number): Spot => ({ x: s.x + (o.x - s.x) * t, z: s.z + (o.z - s.z) * t, nx: s.nx + (o.nx - s.nx) * t, nz: s.nz + (o.nz - s.nz) * t }), l = Math.hypot(o.x - s.x, o.z - s.z) || 1, near = [{ s: toward(0.075 / l), y: y(i), cut: 0 }, { s: toward(0.026 / l), y: y(i), cut: 0.35 }, { s, y: y(i), cut: 1 }];
    if (i) rings.push(...near); else rings.push(...near.reverse());
  });
  rock.strip(SECTION.length, rings.length, (i, j) => {
    const { s, y: base, cut } = rings[i], [out, up, light] = SECTION[j], top = j > 1 && j < 8, wear = (noise(s.x * 2.3 + j, s.z * 2.3, 8) - 0.5) * 0.022, d = out + (j < 4 ? 1 : j > 4 ? -1 : 0) * cut * 0.05 + (j === 2 || j === 6 ? wear : 0), h = base + up - (top ? cut * 0.075 : 0) + (top ? wear * 0.7 : 0);
    c.copy(look.cope).multiplyScalar(light * (0.93 + noise(s.x * 0.55, s.z * 0.55, 6) * 0.16) * (1 - cut * 0.7));
    return [s.x + s.nx * d, h, s.z + s.nz * d, c, 0.12];
  });
}
/** The face under the coping, leaning out to its foot. The material cuts it into blocks or courses. */
function face(rock: Rock, line: Spot[], top: number, foot: number, look: Look, ends: [number, number]) {
  const c = new THREE.Color(), rough = !look.cut?.coursed, rows = Math.max(5, Math.round((top - foot) * 6)) + 1, reach = look.foot ?? (rough ? FOOT : 0.24);
  rock.strip(rows, line.length, (i, j) => {
    const s = line[i], t = j / (rows - 1), y = top - t * (top - foot), swell = rough ? (noise(s.x * 1.5 + 3, s.z * 1.5 + y * 1.8, 5) - 0.5) * 0.1 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.04)) : 0, out = LIP - 0.05 + (reach - LIP) * (0.2 + 0.8 * t) * Math.min(1, t * 5 + 0.15) + swell;
    const body = look.bands?.find(([to]) => t <= to)?.[1] ?? look.body, ground = Math.min(1, Math.max(0, (y - foot - 0.04) / 0.42)), k = (0.42 + 0.58 * ground) * (t < 0.1 ? 0.55 : t < 0.2 ? 0.86 : 1);
    c.copy(body).multiplyScalar(0.24).lerp(SHADE, 0.3).lerp(body, k).lerp(SUN, Math.max(0, 1 - Math.abs(t - 0.36) * 3) * 0.1);
    return [s.x + s.nx * out, y, s.z + s.nz * out, c, 0.14, [i / (line.length - 1), ends[0], ends[1]]];
  });
}
const SHADE = C("#2a1420"), SUN = C("#ffe2b8");

/** Slabs run two tiles or more: joints fall only on every other corner, and not on all of those. */
const split = (x: number, z: number) => (x + z) % 2 === 0 && hash(x, z, 61) < 0.72;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
/** Everything standing where the ground steps in one chunk: walls where people built, rock where they did not. */
export function* buildCliffs(near: TopographySample, cx: number, cz: number, season: string, group: THREE.Group, at?: WorldSetting) {
  const relief = reliefOf(near), rock = new Rock(), faces = new Map<THREE.Material, Rock>(), brinks: Brinks = new Map(), cascade = new Rock(), of = (m: THREE.Material) => { let r = faces.get(m); if (!r) faces.set(m, (r = new Rock())); return r; }, press = new Press(), N = 8, posts = new Set<string>();
  let n = 0;
  for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
    if (relief.level(x, z)) continue;
    const c = near(x, z);
    if (!c) continue;
    if (c.ramp) steps(press, of, near, x, z, c, at);
    for (const [dx, dz] of SIDES) {
      const o = near(x + dx, z + dz);
      if (!o || o.height >= c.height) continue;
      const wall = built(c, o), look = lookOf(c, o, at), up = o.ramp && UP[o.ramp], open = up && up[0] === -dx && up[1] === -dz;
      for (let k = o.height + 1; k <= c.height; k++) {
        if (open && k === o.height + 1) continue;
        // The tile edge, walked with the high ground on the left, then eased onto the step's line.
        const ax = x + 0.5 + dx * 0.5 + dz * 0.5, az = z + 0.5 + dz * 0.5 - dx * 0.5, bx = x + 0.5 + dx * 0.5 - dz * 0.5, bz = z + 0.5 + dz * 0.5 + dx * 0.5, line: Spot[] = [];
        for (let i = 0; i <= N; i++) line.push(relief.onLine(k, ax + ((bx - ax) * i) / N, az + ((bz - az) * i) / N, [dx, dz]));
        if (c.surface === "water") { cascade.strip(5, line.length, (i, j) => { const s = line[i], t = j / 4, out = -0.16 + 0.34 * Math.sqrt(t); return [s.x + s.nx * out, (k - WATERLINE) * TIER - t * TIER * (o.surface === "water" ? 1.02 : 1.2), s.z + s.nz * out, FOAM, t]; }); continue; }
        const top = k * TIER, crown = k === c.height, foot = (k - 1) * TIER - (o.surface === "water" ? 0.7 : 0.06);
        if (wall) face(of(carved(look)), line, crown ? top + COPE - 0.4 : top, foot, look, [hash(ax, az, 5), hash(bx, bz, 5)]);
        else crag(of(cragSkin(cragOf(c, o))), brinks, press, near, line, k, c, o, season);
        if (crown && wall) {
          const cracks: number[] = [];
          if (split(Math.round(ax), Math.round(az))) cracks.push(0);
          if (split(Math.round(bx), Math.round(bz))) cracks.push(N);
          coping(rock, line, () => top, look, cracks);
          if (look.pegs) for (const i of [2, 6]) { const s = line[i]; press.put("peg", () => ({ parts: [part(tube(0.045, 0.045, 7), "#6b4326", [0, 0, 0.1], [Math.PI / 2, 0, 0], [1, 0.22, 1], 0.15, "#8d5e36")], mat: "solid" }), place(s.x + s.nx * LIP, top - 0.42, s.z + s.nz * LIP, Math.atan2(s.nx, s.nz))); }
        }
        if (crown) for (const [end, sx, sz] of [[0, ax, az], [N, bx, bz]] as const) {
          const way = end ? 1 : -1, stops = ends(near, k, x, z, dx, dz, way);
          if (!stops && !(wall && !built(...next(near, c, o, x, z, dx, dz, way, k)))) continue;
          const id = `${sx},${sz},${k}`;
          if (posts.has(id)) continue;
          posts.add(id);
          if (wall) post(press, line[end], top, foot, look); else shoulder(press, line[end], top, c);
        }
        verge(press, near, line, k, crown && wall, c, o, season);
        if (++n % 3 === 0) yield;
      }
    }
  }
  const put = (mesh: THREE.Mesh) => {
    mesh.castShadow = mesh.receiveShadow = true;
    // Freed with its chunk, as the ground is.
    mesh.name = "ground";
    group.add(mesh);
  };
  for (const [r, m] of [[rock, stone()], [cascade, fall()], ...[...faces].map(([l, q]) => [q, l] as const)] as [Rock, THREE.Material][]) if (r.index.length) { yield; put(new THREE.Mesh(r.build(), m)); }
  yield;
  for (const m of brinkMeshes(brinks, countryOf(near, cx, cz, season))) put(m);
  press.flush(group);
}
/** The high and low ground along the next stretch of the same edge. */
function next(near: TopographySample, c: TopographyCell, o: TopographyCell, x: number, z: number, dx: number, dz: number, way: 1 | -1, k: number): [TopographyCell, TopographyCell | undefined] {
  const sx = -dz * way, sz = dx * way, inner = near(x + sx, z + sz), outer = near(x + dx + sx, z + dz + sz);
  return !inner || inner.height < k ? [c, inner] : outer && outer.height >= k ? [outer, o] : [inner, outer];
}
/** Whether a wall stops here, at the head of a ramp, instead of running on. */
function ends(near: TopographySample, k: number, x: number, z: number, dx: number, dz: number, way: 1 | -1) {
  // The next tile along on each side: a wall runs on unless the low one is a ramp up into the high one.
  const sx = -dz * way, sz = dx * way, inner = near(x + sx, z + sz), outer = near(x + dx + sx, z + dz + sz), climbs = (r: TopographyCell | undefined, tx: number, tz: number) => !!r?.ramp && r.height + 1 === k && UP[r.ramp][0] === tx && UP[r.ramp][1] === tz;
  return climbs(outer, -dx, -dz) || climbs(near(x + dx, z + dz), sx, sz) || climbs(inner, -sx, -sz);
}
/** A squared stone finishing the end of a wall. */
function post(press: Press, s: Spot, top: number, foot: number, look: Look) {
  const tall = top - foot + 0.1, id = `post:${look.body.getHexString()}:${tall.toFixed(1)}`;
  press.put(id, () => ({ parts: [part(block(0.54, tall, 0.54, 0.14), look.body.clone().multiplyScalar(0.42), [0, tall / 2 - 0.05, 0], [0, 0, 0], 1, 0.12, look.body.clone().multiplyScalar(0.95)), part(block(0.64, 0.22, 0.64, 0.24), look.cope.clone().multiplyScalar(0.86), [0, tall + 0.03, 0], [0, 0, 0], 1, 0.12, look.cope.clone().multiplyScalar(1.03))], mat: "solid" }), place(s.x + s.nx * -0.1, foot, s.z + s.nz * -0.1));
}
/** Grass against the foot of the rock, and leaning on the back of the coping. */
function verge(press: Press, near: TopographySample, line: Spot[], k: number, crown: boolean, c: TopographyCell, o: TopographyCell, season: string) {
  const green = (q: TopographyCell) => q.surface === "grass" || q.surface === "damp" || q.surface === "dry", tint = (q: TopographyCell, d: number) => { const t = turfColour(q, season); return new THREE.Color(t[0] * d, t[1] * d, t[2] * d); };
  const row = (out: number, y: number | undefined, q: TopographyCell, count: number, tall: number, dim: number, lean: number) => {
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) / count) * (line.length - 1), a = line[Math.floor(t)], b = line[Math.min(line.length - 1, Math.floor(t) + 1)], f = t % 1, r = hash(Math.round(a.x * 40) + i, Math.round(a.z * 40), 77), x = a.x + (b.x - a.x) * f + a.nx * (out + (r - 0.5) * 0.07), z = a.z + (b.z - a.z) * f + a.nz * (out + (r - 0.5) * 0.07), l = layAt(near, x, z);
      if (l[0] + l[1] + l[2] + l[3] > 0.5) continue;
      press.put("verge", () => ({ parts: turfBlades(), mat: "blade", shadow: false }), place(x, y ?? surfaceHeight(near, x, z) - 0.03, z, Math.atan2(a.nx, a.nz) + (lean < 0 ? Math.PI : 0) + (r - 0.5) * 0.9, [1, tall * (0.75 + r * 0.6), 1]), tint(q, dim * (0.92 + r * 0.2)));
    }
  };
  if (green(o) && o.height === k - 1) { row(FOOT + 0.05, undefined, o, 9, 1.5, 0.72, 1); row(FOOT + 0.13, undefined, o, 6, 1, 0.95, 1); }
  if (crown && green(c)) row(BACK - 0.03, k * TIER - 0.03, c, 8, 1.25, 1, 1);
}
/** Treads up a ramp, between a pair of strings where its sides are open. */
function steps(press: Press, of: (m: THREE.Material) => Rock, near: TopographySample, x: number, z: number, c: TopographyCell, at?: WorldSetting) {
  const [ux, uz] = UP[c.ramp!], turn = Math.atan2(-ux, -uz), base = c.height * TIER, head = near(x + ux, z + uz) ?? c, look = lookOf(head, c, at), wood = c.rampStyle !== "steps" && c.rampStyle !== "landing" && !c.edge, id = wood ? "wood" : look.cope.getHexString(), rise = TIER / 4;
  if (c.rampStyle === "sand" || c.rampStyle === "graded") return;
  const same = (s: number) => { const n = near(x - uz * s, z + ux * s); return n?.ramp === c.ramp && n?.height === c.height; }, more = same(1), less = same(-1);
  for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4, y = base + (i + 1) * rise - 0.02;
    // Joints alternate from tread to tread, as anyone would lay them.
    for (const [mid, long] of i % 2 === 0 ? [[0, 1]] : [...(less ? [] : [[-0.25, 0.5]]), more ? [0.5, 1] : [0.25, 0.5]]) {
      const tone = new THREE.Color().setScalar(0.88 + hash(x * 7 + i + mid * 3, z * 5 + i, 41) * 0.22);
      press.put(`tread:${id}:${long}`, () => ({ parts: wood ? [part(block(long - 0.012, 0.1, 0.27, 0.3), "#6b4527", [0, -0.05, 0.02], [0, 0, 0], 1, 0.12, "#a5743f"), part(block(long, rise, 0.1, 0.1), "#2e1b10", [0, -0.05 - rise / 2, 0.07], [0, 0, 0], 1, 0.05, "#4e311c")] : [part(block(long - 0.01, rise + 0.06, 0.3, 0.14), look.cope.clone().multiplyScalar(0.45), [0, -rise / 2, 0.02], [0, 0, 0], 1, 0.12, look.cope)], mat: "solid" }), place(x + 0.5 - uz * mid + ux * (t - 0.5), y, z + 0.5 + ux * mid + uz * (t - 0.5), turn), tone);
    }
  }
  for (const s of [1, -1]) {
    const lx = -uz * s, lz = ux * s, side = near(x + lx, z + lz);
    if (s > 0 ? more : less) continue;
    const tilt = Math.atan(TIER), long = Math.hypot(1, TIER) + 0.12;
    press.put(`string:${id}`, () => ({ parts: wood ? [part(block(0.13, 0.26, long, 0.24), "#4c301b", [0, 0, 0], [0, 0, 0], 1, 0.12, "#8a5c34")] : [part(block(0.2, 0.26, long, 0.24), look.cope.clone().multiplyScalar(0.55), [0, 0, 0], [0, 0, 0], 1, 0.12, look.cope.clone().multiplyScalar(1.04))], mat: "solid" }), new THREE.Matrix4().compose(new THREE.Vector3(x + 0.5 + lx * 0.51, base + TIER / 2 + 0.06, z + 0.5 + lz * 0.51), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, 0, "YXZ")), new THREE.Vector3(1, 1, 1)));
    if (!side || side.height !== c.height || side.ramp) continue;
    const line: Spot[] = [], N = 6, up = (i: number) => (s > 0 ? 1 - i / N : i / N);
    // Walked so that the low side stays on the right, as the walls are.
    for (let i = 0; i <= N; i++) line.push({ x: x + 0.5 + lx * 0.5 + ux * (up(i) - 0.5), z: z + 0.5 + lz * 0.5 + uz * (up(i) - 0.5), nx: lx, nz: lz });
    const wall = built(head, c), body = wall ? look.body : cragBody(cragOf(head, c)), c2 = body.clone().multiplyScalar(0.85), c3 = body.clone().multiplyScalar(0.4);
    of(wall ? carved(look) : cragSkin(cragOf(head, c))).strip(2, line.length, (i, j) => { const q = line[i], out = j ? 0.14 : 0.04; return [q.x + q.nx * out, j ? base - 0.05 : base + up(i) * TIER, q.z + q.nz * out, j ? c3 : c2, 0.1, [i / N, 0.3, 0.7]]; });
  }
}
