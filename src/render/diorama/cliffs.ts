import * as THREE from "three";
import type { TopographyCell, TopographySample } from "../../core/topography";
import { block, clay, part, shared } from "./clay";
import { CHUNK, layAt, turfColour, WATERLINE, waterUniforms } from "./ground";
import { hash, noise } from "./pixels";
import { Press, turfBlades, place } from "./plants";
import { reliefOf, TIER, UP } from "./relief";
import { surfaces } from "./swatch";

/** Distances from the step's line, downhill positive. The band is set back so both sides keep room to walk. */
const BACK = -0.35, LIP = 0.13, FOOT = 0.36, COPE = 0.27;
type Look = { cope: THREE.Color; body: THREE.Color; /** Size of the carved blocks, and how deeply they are cut. */ grain: [number, number, number]; carve: number };
const C = (c: string) => new THREE.Color(c), WARM = C("#b8653a"), CREAM = C("#cdb482");
const natural = (cope: string, body: string): Look => ({ cope: C(cope).lerp(CREAM, 0.6).multiplyScalar(0.92), body: C(body).lerp(WARM, 0.5), grain: [1.12, 0.84, 1.12], carve: 0.24 });
const LOOKS: Record<string, Look> = {
  sandstone: natural("#dccb9f", "#b4643a"), redstone: natural("#dba67c", "#a2432c"), granite: natural("#d3cdc0", "#a07a62"), limestone: natural("#e8dfc4", "#b99a6c"), chalk: natural("#f4eede", "#cdbb95"),
  basalt: natural("#9a95a0", "#5b5162"), shale: natural("#b7ae9f", "#76675c"), laterite: natural("#dc9c62", "#a64c26"),
  drystone: { cope: C("#ddd3bc"), body: C("#a58d70"), grain: [0.5, 0.3, 0.5], carve: 0.075 }, rubble: { cope: C("#ddd1b4"), body: C("#a98a66"), grain: [0.56, 0.4, 0.56], carve: 0.095 },
  ashlar: { cope: C("#e6dcc4"), body: C("#c0a67e"), grain: [0.8, 0.44, 0.8], carve: 0.055 }, brick: { cope: C("#dfd3bb"), body: C("#a8523a"), grain: [0.42, 0.2, 0.42], carve: 0.04 },
  concrete: { cope: C("#d5d3cc"), body: C("#a9a69e"), grain: [2.2, 2, 2.2], carve: 0.015 }, adobe: { cope: C("#e2c092"), body: C("#bd8656"), grain: [2, 1.4, 2], carve: 0.05 }, timber: { cope: C("#c08a52"), body: C("#8a5a34"), grain: [0.34, 2.4, 0.34], carve: 0.07 },
};
const lookOf = (c: TopographyCell, n?: TopographyCell) => LOOKS[c.edge ?? n?.edge ?? (c.feature === "paving" ? "ashlar" : (n?.rock ?? c.rock ?? "sandstone"))] ?? LOOKS.sandstone;

let skin: THREE.Material | undefined;
const stone = () => (skin ??= clay({ vertex: true, gloss: true, detail: { ...surfaces().plaster, scale: 0.62, bump: 0.42 } }));
const FOAM = new THREE.Color("#ffffff");
let spill: THREE.MeshStandardMaterial | undefined;
/** Water going over a step: streaks running down into white. */
const fall = () => {
  if (spill) return spill;
  spill = new THREE.MeshStandardMaterial({ roughness: 0.2, transparent: true, side: THREE.DoubleSide });
  spill.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: shared.uTime, uShallow: waterUniforms.uShallow });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float gloss; varying float vDown; varying vec3 vWorld;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvDown = gloss; vWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uTime; uniform vec3 uShallow; varying float vDown; varying vec3 vWorld;")
      .replace("#include <color_fragment>", `float across = vWorld.x * 0.8 + vWorld.z * 0.8, run = vWorld.y * 1.6 + uTime * 3.4;
        float streak = sin(across * 19.0 + sin(run * 1.3) * 0.5) * 0.5 + sin(across * 43.0 + run * 2.0) * 0.3 + sin(across * 11.0 - run * 2.6) * 0.35;
        float white = smoothstep(0.1, 0.75, streak * 0.5 + 0.28 + smoothstep(0.62, 1.0, vDown) * 0.8 + smoothstep(0.16, 0.0, vDown) * 0.35);
        diffuseColor = vec4(mix(uShallow * 0.9, vec3(1.0), white), mix(0.82, 0.96, white));`);
  };
  return spill;
};
const cuts = new Map<Look, THREE.Material>();
const carved = (l: Look) => { let m = cuts.get(l); if (!m) cuts.set(l, (m = clay({ vertex: true, gloss: true, detail: { ...surfaces().plaster, scale: 0.9, bump: 0.3 }, carved: { grain: l.grain, depth: l.carve } }))); return m; };

/** Buffers that share vertices by place, so light runs smoothly from one piece into the next. */
class Rock {
  pos: number[] = []; colour: number[] = []; gloss: number[] = []; index: number[] = [];
  strip(rows: number, cols: number, at: (i: number, j: number) => [number, number, number, THREE.Color, number]) {
    const base = this.pos.length / 3;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const [x, y, z, c, g] = at(i, j); this.pos.push(x, y, z); this.colour.push(c.r, c.g, c.b); this.gloss.push(g); }
    for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = base + j * cols + i, b = a + 1, c = a + cols, d = c + 1; this.index.push(a, b, c, b, d, c); }
  }
  build(crease = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3));
    g.setAttribute("gloss", new THREE.Float32BufferAttribute(this.gloss, 1));
    g.setIndex(this.index);
    g.computeVertexNormals();
    if (crease) {
      const n = g.attributes.normal, sums = new Map<string, number[]>();
      for (let i = 0; i < n.count; i++) { const k = `${Math.round(this.pos[i * 3] * 500)},${Math.round(this.pos[i * 3 + 1] * 500)},${Math.round(this.pos[i * 3 + 2] * 500)}`, s = sums.get(k); if (s) { s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); s.push(i); } else sums.set(k, [n.getX(i), n.getY(i), n.getZ(i), i]); }
      for (const s of sums.values()) if (s.length > 4) { const l = Math.hypot(s[0], s[1], s[2]) || 1; for (let q = 3; q < s.length; q++) n.setXYZ(s[q], s[0] / l, s[1] / l, s[2] / l); }
    }
    return g;
  }
}
type Spot = { x: number; z: number; nx: number; nz: number };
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
/** The rock under the coping, leaning out to its foot. The material cuts it into blocks. */
function face(rock: Rock, line: Spot[], top: number, foot: number, look: Look) {
  const c = new THREE.Color(), deep = look.body.clone().multiplyScalar(0.24).lerp(new THREE.Color("#2a1420"), 0.3), lit = look.body.clone().lerp(new THREE.Color("#ffd09a"), 0.22), rows = Math.max(5, Math.round((top - foot) * 6)) + 1;
  rock.strip(rows, line.length, (i, j) => {
    const s = line[i], t = j / (rows - 1), y = top - t * (top - foot), swell = (noise(s.x * 1.5 + 3, s.z * 1.5 + y * 1.8, 5) - 0.5) * 0.13 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.04)), out = LIP - 0.05 + (FOOT - LIP) * (0.2 + 0.8 * t) * Math.min(1, t * 5 + 0.15) + swell;
    // Shade under the lip, sun on the shoulder, and dark where it goes into the ground.
    const ground = Math.min(1, Math.max(0, (y - foot - 0.04) / 0.42)), k = (0.36 + 0.64 * ground) * (t < 0.1 ? 0.55 : t < 0.2 ? 0.86 : 1);
    c.copy(deep).lerp(look.body, k).lerp(lit, Math.max(0, 1 - Math.abs(t - 0.36) * 3) * 0.6);
    return [s.x + s.nx * out, y, s.z + s.nz * out, c, 0.14];
  });
}

/** Slabs run two tiles or more: joints fall only on every other corner, and not on all of those. */
const split = (x: number, z: number) => (x + z) % 2 === 0 && hash(x, z, 61) < 0.72;
const SIDES = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
/** Everything standing where the ground steps in one chunk. */
export function* buildCliffs(near: TopographySample, cx: number, cz: number, season: string, group: THREE.Group) {
  const relief = reliefOf(near), rock = new Rock(), faces = new Map<Look, Rock>(), cascade = new Rock(), sheer = (l: Look) => { let r = faces.get(l); if (!r) faces.set(l, (r = new Rock())); return r; }, press = new Press(), N = 8, posts = new Set<string>();
  let n = 0;
  for (let z = cz * CHUNK; z < (cz + 1) * CHUNK; z++) for (let x = cx * CHUNK; x < (cx + 1) * CHUNK; x++) {
    if (relief.level(x, z)) continue;
    const c = near(x, z);
    if (!c) continue;
    if (c.ramp) steps(press, rock, sheer, near, x, z, c);
    for (const [dx, dz] of SIDES) {
      const o = near(x + dx, z + dz);
      if (!o || o.height >= c.height) continue;
      const look = lookOf(c, o), up = o.ramp && UP[o.ramp], open = up && up[0] === -dx && up[1] === -dz;
      for (let k = o.height + 1; k <= c.height; k++) {
        if (open && k === o.height + 1) continue;
        // The tile edge, walked with the high ground on the left, then eased onto the step's line.
        const ax = x + 0.5 + dx * 0.5 + dz * 0.5, az = z + 0.5 + dz * 0.5 - dx * 0.5, bx = x + 0.5 + dx * 0.5 - dz * 0.5, bz = z + 0.5 + dz * 0.5 + dx * 0.5, line: Spot[] = [];
        for (let i = 0; i <= N; i++) line.push(relief.onLine(k, ax + ((bx - ax) * i) / N, az + ((bz - az) * i) / N, [dx, dz]));
        if (c.surface === "water") { cascade.strip(5, line.length, (i, j) => { const s = line[i], t = j / 4, out = -0.16 + 0.34 * Math.sqrt(t); return [s.x + s.nx * out, (k - WATERLINE) * TIER - t * TIER * (o.surface === "water" ? 1.02 : 1.2), s.z + s.nz * out, FOAM, t]; }); continue; }
        const top = k * TIER, crown = k === c.height, foot = (k - 1) * TIER - (o.surface === "water" ? 0.5 : 0.06);
        face(sheer(look), line, crown ? top + COPE - 0.4 : top, foot, look);
        if (crown) {
          const cracks: number[] = [];
          if (split(Math.round(ax), Math.round(az))) cracks.push(0);
          if (split(Math.round(bx), Math.round(bz))) cracks.push(N);
          coping(rock, line, () => top, look, cracks);
          for (const [end, sx, sz] of [[0, ax, az], [N, bx, bz]] as const) if (ends(near, k, x, z, dx, dz, end ? 1 : -1)) { const id = `${sx},${sz},${k}`; if (!posts.has(id)) { posts.add(id); post(press, line[end], top, foot, look); } }
        }
        verge(press, near, line, k, crown, c, o, season);
        if (++n % 3 === 0) yield;
      }
    }
  }
  for (const [r, m] of [[rock, stone()], [cascade, fall()], ...[...faces].map(([l, q]) => [q, carved(l)] as const)] as [Rock, THREE.Material][]) if (r.index.length) {
    yield;
    const mesh = new THREE.Mesh(r.build(), m);
    mesh.castShadow = mesh.receiveShadow = true;
    // Freed with its chunk, as the ground is.
    mesh.name = "ground";
    group.add(mesh);
  }
  press.flush(group);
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
  const row = (out: number, y: number, q: TopographyCell, count: number, tall: number, dim: number, lean: number) => {
    for (let i = 0; i < count; i++) {
      const t = ((i + 0.5) / count) * (line.length - 1), a = line[Math.floor(t)], b = line[Math.min(line.length - 1, Math.floor(t) + 1)], f = t % 1, r = hash(Math.round(a.x * 40) + i, Math.round(a.z * 40), 77), x = a.x + (b.x - a.x) * f + a.nx * (out + (r - 0.5) * 0.07), z = a.z + (b.z - a.z) * f + a.nz * (out + (r - 0.5) * 0.07), l = layAt(near, x, z);
      if (l[0] + l[1] + l[2] + l[3] > 0.5) continue;
      press.put("verge", () => ({ parts: turfBlades(), mat: "blade", shadow: false }), place(x, y, z, Math.atan2(a.nx, a.nz) + (lean < 0 ? Math.PI : 0) + (r - 0.5) * 0.9, [1, tall * (0.75 + r * 0.6), 1]), tint(q, dim * (0.92 + r * 0.2)));
    }
  };
  if (green(o) && o.height === k - 1) { row(FOOT + 0.05, (k - 1) * TIER - 0.03, o, 9, 1.5, 0.72, 1); row(FOOT + 0.13, (k - 1) * TIER - 0.03, o, 6, 1, 0.95, 1); }
  if (crown && green(c)) row(BACK - 0.03, k * TIER - 0.03, c, 8, 1.25, 1, 1);
}
/** Treads up a ramp, and a sloping coping where its side is open. */
function steps(press: Press, rock: Rock, sheer: (l: Look) => Rock, near: TopographySample, x: number, z: number, c: TopographyCell) {
  const [ux, uz] = UP[c.ramp!], turn = Math.atan2(-ux, -uz), base = c.height * TIER, look = lookOf(near(x + ux, z + uz) ?? c, c), wood = c.rampStyle !== "steps" && c.rampStyle !== "landing" && !c.edge, bare = c.rampStyle === "sand" || c.rampStyle === "graded";
  if (!bare) for (let i = 0; i < 4; i++) {
    const t = (i + 0.5) / 4, tone = new THREE.Color().setScalar(0.9 + hash(x * 7 + i, z, 41) * 0.18), y = base + ((i + 1) / 4) * TIER - 0.02;
    press.put(wood ? "tread:wood" : `tread:${look.cope.getHexString()}`, () => ({ parts: wood ? [part(block(1.0, 0.13, 0.36, 0.3), "#6f4a28", [0, -0.065, 0.03], [0, 0, 0], 1, 0.15, "#a87a48"), part(block(0.98, 0.3, 0.1, 0.2), "#3f2718", [0, -0.24, 0.03], [0, 0, 0], 1, 0.05, "#6b4426")] : [part(block(1.0, 0.34, 0.36, 0.16), look.cope.clone().multiplyScalar(0.62), [0, -0.17, 0.03], [0, 0, 0], 1, 0.15, look.cope)], mat: "solid" }), place(x + 0.5 + ux * (t - 0.5), y, z + 0.5 + uz * (t - 0.5), turn), tone);
  }
  for (const s of [1, -1]) {
    const lx = -uz * s, lz = ux * s, side = near(x + lx, z + lz);
    if (!side || side.height !== c.height || side.ramp === c.ramp) continue;
    const line: Spot[] = [], N = 6;
    // Walked so that the low side stays on the right, as the walls are.
    for (let i = 0; i <= N; i++) { const t = (s > 0 ? 1 - i / N : i / N) - 0.5; line.push({ x: x + 0.5 + lx * 0.5 + ux * t, z: z + 0.5 + lz * 0.5 + uz * t, nx: lx, nz: lz }); }
    const y = (i: number) => base + (s > 0 ? 1 - i / N : i / N) * TIER;
    coping(rock, line, (i) => y(i) - 0.04, look, []);
    const c2 = look.body.clone().multiplyScalar(0.8), c3 = look.body.clone().multiplyScalar(0.35);
    sheer(look).strip(2, line.length, (i, j) => { const q = line[i], out = j ? FOOT - 0.1 : LIP - 0.03; return [q.x + q.nx * out, j ? base - 0.05 : y(i) + COPE - 0.44, q.z + q.nz * out, j ? c3 : c2, 0.1]; });
  }
}
