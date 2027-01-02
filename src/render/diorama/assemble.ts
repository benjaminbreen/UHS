import * as THREE from "three";
import { ball, cone, part, ring, tube } from "./clay";
import { block, C, dim, Face, v, walling, type Finish, type Works } from "./kit";
import { boulders, dooryard, flowerbox } from "./dooryard";
import { awning, chimney, door3, framing, window3, type DoorStyle, type Joinery, type WindowStyle } from "./openings";
import { Maker } from "./maker";
import { sheet } from "./cloth";
import { dome, roof, type RoofStyle } from "./roofs";

/** The ground a building has, its front toward +z and the middle of the plot at the origin. */
export type Site = { year?: number; lat?: number; lon?: number; W: number; D: number; /** Where along the front the way in is. */ door: number; storeys: number; /** row, shop, tall, hall and so on, where the town asked for one. */ role: string; use?: string; wares?: "bread" | "meat" | "cloth" | "tools" | "books" | "fish" | "grocery" | "vessels"; wealth?: number; family: string; wall: string; roofing: string; label: string };
export type Flat = { edge: "plain" | "crenel" | "stepped" | "cornice" | "balustrade" | "rounded"; tone?: string; beams?: string; tall?: number; clutter?: ("hatch" | "windcatcher" | "awning" | "shade" | "water" | "pots" | "dome" | "tank" | "ladder" | "room" | "plant" | "vent")[] };
export type Style = {
  wall: Finish; tone: string; /** A different ground floor, or a different upper one. */ lower?: [Finish, string]; upper?: [Finish, string];
  stone: string; wood: string; plinth?: string | false; corner?: "quoin" | "post" | "pilaster"; cornice?: string; string?: string;
  frame?: { brace?: "corner" | "cross" | "herring" | "none"; bay?: number; mid?: boolean; hewn?: boolean };
  /** A country house: field stones along its foot, and what its people keep against the walls. */
  homely?: boolean;
  roof: RoofStyle | Flat; /** How high thatch is cut over the door, and half as high over windows. */ brow?: number; storey?: number; loft?: number; jetty?: number; batter?: boolean;
  win: WindowStyle; low?: WindowStyle; winW?: number; winH?: number; gap?: number; joint: Joinery; box?: string;
  door: DoorStyle; doorW?: number; doorH?: number; cloth?: string; lamp?: boolean;
  walkway?: "timber" | "stucco" | "deco";
  porch?: "gable" | "canopy" | "portico" | "arcade"; veranda?: number; balcony?: "iron" | "wood" | "stone"; dormers?: number; stack?: ["brick" | "stone" | "plaster" | "mud", number]; wings?: boolean; stilts?: number; shop?: [string, string]; gable?: "step" | "bell" | "neck"; /** Mud buttresses with rounded heads, and the poles left in the wall to climb by. */ pins?: boolean; /** A stepped crown over the door, ribbed in this colour. */ fin?: string; paint?: string[];
};
const flat = (r: RoofStyle | Flat): r is Flat => "edge" in r;
type Box = { x0: number; x1: number; z0: number; z1: number };
const faces = (b: Box, y0: number, y1: number) => ({ front: new Face(v(b.x0, 0, b.z1), v(b.x1, 0, b.z1), y0, y1), right: new Face(v(b.x1, 0, b.z1), v(b.x1, 0, b.z0), y0, y1), back: new Face(v(b.x1, 0, b.z0), v(b.x0, 0, b.z0), y0, y1), left: new Face(v(b.x0, 0, b.z0), v(b.x0, 0, b.z1), y0, y1) });
const grow = (b: Box, k: number): Box => ({ x0: b.x0 - k, x1: b.x1 + k, z0: b.z0 - k, z1: b.z1 + k });
/** Squared stones up the corners, long and short. */
export function quoins(w: Works, b: Box, y0: number, y1: number, c: string) {
  const n = Math.max(2, Math.round((y1 - y0) / 0.34));
  for (const [x, z, sx, sz] of [[b.x0, b.z1, 1, -1], [b.x1, b.z1, -1, -1], [b.x0, b.z0, 1, 1], [b.x1, b.z0, -1, 1]]) for (let i = 0; i < n; i++) { const l = i % 2 ? 0.44 : 0.28, d = i % 2 ? 0.28 : 0.44, h = (y1 - y0) / n; w.box(l, h * 0.94, d, x + sx * (l / 2 - 0.05), y0 + (i + 0.5) * h, z + sz * (d / 2 - 0.05), dim(c, 0.8 + w.r(i * 5 + x, 31) * 0.16), { top: c }); }
}
const band = (w: Works, b: Box, y: number, h: number, out: number, c: string) => { const g = grow(b, out / 2); w.box(g.x1 - g.x0 + out, h, out + 0.06, (b.x0 + b.x1) / 2, y, b.z1 + out / 2, dim(c, 0.84), { top: c }); w.box(g.x1 - g.x0 + out, h, out + 0.06, (b.x0 + b.x1) / 2, y, b.z0 - out / 2, dim(c, 0.84), { top: c }); for (const x of [b.x0 - out / 2, b.x1 + out / 2]) w.box(out + 0.06, h, b.z1 - b.z0, x, y, (b.z0 + b.z1) / 2, dim(c, 0.84), { top: c }); };
/** A flat roof you could walk on, with its edge and whatever is kept up there. */
export function terrace(w: Works, b: Box, y: number, r: Flat, wall: [Finish, string], wood: string) {
  const tone = r.tone ?? wall[1], s = w.sheet(wall[0] === "ashlar" || wall[0] === "brick" || wall[0] === "rubble" ? "plaster" : wall[0]), H = r.tall ?? 0.34, W = b.x1 - b.x0, D = b.z1 - b.z0, xm = (b.x0 + b.x1) / 2, zm = (b.z0 + b.z1) / 2, T = 0.2;
  s.quad([v(b.x0, y, b.z1), v(b.x1, y, b.z1), v(b.x1, y, b.z0), v(b.x0, y, b.z0)], dim(tone, 0.94), [[0, 0], [W, 0], [W, D], [0, D]]);
  const rail = (x: number, z: number, l: number, along: boolean) => {
    const seg = r.edge === "rounded" ? 0.34 : 0.1;
    if (r.edge === "balustrade") { w.box(along ? l : T, 0.1, along ? T : l, x, y + H, z, dim(tone, 0.9), { top: tone }); w.box(along ? l : T, 0.1, along ? T : l, x, y + 0.05, z, tone); for (let i = 0, n = Math.round(l / 0.24); i < n; i++) { const o = -l / 2 + ((i + 0.5) / n) * l; w.rod(v(along ? x + o : x, y + 0.08, along ? z : z + o), v(along ? x + o : x, y + H, along ? z : z + o), 0.05, tone, { sides: 7 }); } return; }
    w.box(along ? l : T, H, along ? T : l, x, y + H / 2 - 0.02, z, dim(tone, 0.82), { top: C(tone).lerp(C("#fff6e2"), 0.18), round: seg });
    if (r.edge === "crenel" || r.edge === "stepped") for (let i = 0, n = Math.max(2, Math.round(l / (r.edge === "stepped" ? 0.62 : 0.52))); i < n; i++) { const o = -l / 2 + ((i + 0.5) / n) * l, m = (l / n) * 0.56; w.box(along ? m : T, 0.24, along ? T : m, along ? x + o : x, y + H + 0.1, along ? z : z + o, dim(tone, 0.86), { top: C(tone).lerp(C("#fff6e2"), 0.2) }); if (r.edge === "stepped") w.box(along ? m * 0.45 : T, 0.18, along ? T : m * 0.45, along ? x + o : x, y + H + 0.3, along ? z : z + o, tone); }
    if (r.edge === "cornice") { const out = 0.16, dx = along ? 0 : Math.sign(x - xm) * out, dz = along ? Math.sign(z - zm) * out : 0; w.box(along ? l + out * 2 : 0.4, 0.14, along ? 0.4 : l + out * 2, x + dx * 0.7, y + H * 0.42, z + dz * 0.7, dim(tone, 0.84), { top: C(tone).lerp(C("#ffffff"), 0.14) }); for (let i = 0, n = Math.round(l / 0.44); i <= n; i++) { const o = -l / 2 + (i / n) * l; w.box(0.11, 0.2, 0.11, along ? x + o : x + dx * 1.1, y + H * 0.42 - 0.17, along ? z + dz * 1.1 : z + o, dim(tone, 0.78)); } }
  };
  rail(xm, b.z1 - T / 2 + 0.02, W + 0.04, true); rail(xm, b.z0 + T / 2 - 0.02, W + 0.04, true); rail(b.x0 + T / 2 - 0.02, zm, D - T, false); rail(b.x1 - T / 2 + 0.02, zm, D - T, false);
  if (r.beams) for (let i = 0, n = Math.max(3, Math.round(W / 0.62)); i < n; i++) { const x = b.x0 + ((i + 0.5) / n) * W; w.rod(v(x, y - 0.16, b.z1 - 0.1), v(x, y - 0.17, b.z1 + 0.3), 0.062, r.beams, { sides: 8, top: dim(r.beams, 1.3) }); }
  if (!r.clutter?.length) return;
  const room = { x0: b.x0 + W * 0.12, x1: b.x0 + W * 0.52, z0: b.z0 + 0.1, z1: b.z0 + D * 0.62 };
  const occupied: Box[] = [];
  const reserve = (x: number, z: number, a: number, d: number) => occupied.push({ x0: x - a, x1: x + a, z0: z - d, z1: z + d });
  for (const k of r.clutter) {
    if (k === "room") occupied.push({ ...room, z1: room.z1 + 0.45 });
    if (k === "hatch") reserve(b.x0 + 0.8, b.z0 + 0.8, 0.5, 0.48);
    if (k === "dome") reserve(xm, zm - D * 0.1, Math.min(W, D) * 0.28, Math.min(W, D) * 0.28);
    if (k === "tank" || k === "windcatcher") reserve(b.x1 - 0.9, b.z0 + 0.9, 0.62, 0.62);
  }
  const spot = (a: number, d: number, n: number) => {
    const dx = W / 2 - a - 0.24, dz = D / 2 - d - 0.24;
    if (dx < 0 || dz < 0) return;
    for (let i = 0; i < 10; i++) {
      const corner = (i + Math.floor(w.r(n, 83) * 4)) % 4;
      const x = xm + dx * (i < 4 ? (corner % 2 ? -1 : 1) : w.r(n + i, 81) * 2 - 1);
      const z = zm + dz * (i < 4 ? (corner < 2 ? -1 : 1) : w.r(n + i, 82) * 2 - 1);
      if (occupied.some(q => x + a > q.x0 && x - a < q.x1 && z + d > q.z0 && z - d < q.z1)) continue;
      reserve(x, z, a, d);
      return { x, z };
    }
  };
  const sw = Math.min(2.1, W * 0.34), sd = Math.min(1.6, D * 0.5);
  const line = w.washing && spot(1.05, 0.22, 15);
  if (line) {
    const { x, z } = line, sag = (t: number) => y + 1.47 - 0.16 * Math.sin(t * Math.PI);
    for (const u of [-1, 1]) w.rod(v(x + u, y, z), v(x + u, y + 1.54, z), 0.034, wood, { sides: 6 });
    for (let i = 0; i < 6; i++) w.rod(v(x - 1 + i / 3, sag(i / 6), z), v(x - 1 + (i + 1) / 3, sag((i + 1) / 6), z), 0.014, "#a67e50", { sides: 4 });
    for (const [i, dye] of ["#be4933", "#f6deae", "#386e8a"].entries()) {
      const h = [0.77, 0.53, 0.86][i], dyeAt = (u: number, t: number) => dim(t === 0.875 ? "#f9d294" : dye, 0.89 + 0.11 * Math.cos(u * 13));
      const cloth = sheet(7, 8, (u, t, p) => {
        const k = (i + 0.08 + u * 0.84) / 3;
        p.set(x - 1 + 2 * k, sag(k) - t * h, z + t * (0.06 + 0.04 * Math.cos(13 * u)));
      }, dyeAt).deleteAttribute("weave").deleteAttribute("ink");
      w.cloth(cloth, (px, py) => (sag((px + 1 - x) / 2) - py) / h);
    }
  }
  const shade = !line && (r.clutter.includes("awning") || r.clutter.includes("shade")) && spot(sw / 2 + 0.07, sd / 2 + 0.09, 25);
  for (const [n, k] of r.clutter.entries()) {
    const at = k === "awning" || k === "shade" ? shade : k === "pots" || k === "water" ? spot(0.47, 0.43, 35) : k === "plant" ? spot(0.78, 0.28, 45) : k === "vent" ? spot(0.37, 0.31, 55) : { x: xm + (w.r(n, 81) - 0.5) * (W - 1.5), z: zm };
    if (!at) continue;
    const { x, z } = at;
    if (k === "hatch") { w.box(0.9, 0.5, 0.8, b.x0 + 0.8, y + 0.24, b.z0 + 0.8, dim(tone, 0.8), { top: tone }); w.box(0.62, 0.06, 0.52, b.x0 + 0.8, y + 0.52, b.z0 + 0.8, wood); }
    else if (k === "ladder") {
      // Lean against the parapet from ground level, clear of the centre doorway.
      const u = xm + (w.r(79) < 0.5 ? -1 : 1) * Math.max(0, W / 2 - 0.67);
      const point = (e: number, h: number) => v(u + e * 0.21, h, b.z1 + 0.78 - 0.69 * h / Math.max(y, 0.3));
      for (const e of [-1, 1]) w.rod(point(e, 0), point(e, y + 0.87), 0.044, wood, { sides: 7 });
      for (let h = 0.25; h < y + 0.56; h += 0.28) w.rod(point(-1, h), point(1, h), 0.031, wood, { sides: 6 });
    }
    else if (k === "pots") {
      const m = new Maker(w.seed);
      m.jar(0.22, "#b65d37", [x - 0.21, y, z - 0.16]).jar(0.17, "#db9257", [x + 0.19, y, z - 0.1], "jug");
      m.jar(0.16, w.pick(["#447578", "#74432c", "#be683e"], 76), [x - 0.04, y, z + 0.22], "pot");
      w.add(...m.out);
    }
    else if (k === "water") {
      const m = new Maker(w.seed);
      m.jar(0.205, "#d2985d", [x - 0.21, y, z - 0.12], "jar", 0.12, "zir");
      m.jar(0.141, w.pick(["#af5438", "#358084", "#b76c39"], 76), [x + 0.2, y, z - 0.17], "jug");
      m.basket(0.18, 0.136, "#ca9d5a", [x + 0.11, y, z + 0.19]);
      w.add(...m.out);
    }
    else if (k === "shade") {
      const post = (e: number, q: number) => v(x + e * sw / 2, y + 1.14 - 0.14 * q, z + q * sd / 2);
      for (const e of [-1, 1]) {
        for (const q of [-1, 1]) w.rod(post(e, q).setY(y), post(e, q), 0.047, wood, { sides: 7 });
        w.rod(post(e, -1.09), post(e, 1.09), 0.039, wood, { sides: 6 });
        w.rod(post(-1.08, e), post(1.08, e), 0.041, wood, { sides: 6 });
      }
      const rush = w.pick(["#e5be73", "#daad6b", "#d7b17f"], 63);
      for (let i = 0; i < 15; i++) {
        const t = (i - 7) / 7;
        w.rod(post(t, -1.08).add(v(0, 0.065, 0)), post(t, 1.04 + w.r(71, i) * 0.1).add(v(0, 0.065, 0)),
          sw / 26, dim(rush, 0.74 + w.r(72, i) * 0.26), { sides: 6 });
      }
      for (const q of [-0.82, 0.82]) w.rod(post(-1.08, q).add(v(0, 0.135, 0)), post(1.08, q).add(v(0, 0.135, 0)), 0.021, wood);
    }
    else if (k === "awning") {
      const cs = w.pick([["#c9503a", "#f2e2c0"], ["#3f7f9a", "#f1e6cc"], ["#d8a13c", "#f5ead0"]], 78);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) w.rod(v(x + sx * sw / 2, y, z + sz * sd / 2), v(x + sx * sw / 2, y + (sz > 0 ? 1.1 : 1.4), z + sz * sd / 2), 0.03, wood, { sides: 6 });
      for (let i = 0; i < 7; i++) {
        const g = sheet(2, 4, (u, t, p) => {
          const k = (i + u) / 7;
          p.set(x + (k - 0.5) * sw, y + 1.4 - 0.3 * t - 0.13 * Math.sin(k * Math.PI) - 0.06 * Math.sin(t * Math.PI), z + (t - 0.5) * sd);
        }, C(cs[i % 2])).deleteAttribute("weave").deleteAttribute("ink");
        w.add(g);
      }
    }
    else if (k === "windcatcher") { const tx = b.x1 - 0.8, tz = b.z0 + 0.8; w.box(0.95, 2.3, 0.95, tx, y + 1.1, tz, dim(wall[1], 0.88), { top: wall[1], round: 0.06 }); for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { w.box(0.15, 0.95, 0.05, tx + i * 0.25, y + 1.65, tz + s * 0.475, "#2a2024"); w.box(0.05, 0.95, 0.15, tx + s * 0.475, y + 1.65, tz + i * 0.25, "#2a2024"); } w.box(1.12, 0.12, 1.12, tx, y + 2.3, tz, C(wall[1]).lerp(C("#fff"), 0.15)); w.rod(v(tx - 0.7, y + 1.4, tz), v(tx + 0.7, y + 1.4, tz), 0.035, wood, { sides: 6 }); }
    else if (k === "dome") dome(w, xm, y - 0.05, zm - D * 0.1, Math.min(W, D) * 0.27, Math.min(W, D) * 0.27, { finish: "plaster", tones: [tone, C(tone).lerp(C("#ffffff"), 0.2).getStyle()], line: (t) => Math.sqrt(Math.max(0, 1 - t * t)) });
    else if (k === "tank") { const tx = b.x1 - 0.9, tz = b.z0 + 0.9; for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) w.rod(v(tx + sx * 0.34, y, tz + sz * 0.34), v(tx + sx * 0.3, y + 0.7, tz + sz * 0.3), 0.04, "#4a4442", { sides: 6 }); w.add(part(tube(0.94, 1, 16), "#7a5236", [tx, y + 1.15, tz], [0, 0, 0], [0.5, 0.95, 0.5], 0.2, "#a5764e"), part(cone(16), "#5a4a42", [tx, y + 1.8, tz], [0, 0, 0], [0.58, 0.4, 0.58], 0.2)); for (const q of [0.85, 1.15, 1.45]) w.add(part(ring(0.05, 18), "#3a3432", [tx, y + q, tz], [Math.PI / 2, 0, 0], 0.51, 0.4)); }
    else if (k === "room") { const g = room, f = faces(g, y, y + 1.6); for (const q of Object.values(f)) walling(w, q, wall[0], wall[1], { foot: false }); door3(w, f.front, f.front.long / 2, y + 0.02, "open", { frame: wood }, { W: 0.7, H: 1.3 }); terrace(w, g, y + 1.6, { edge: r.edge === "cornice" ? "plain" : r.edge, tone: r.tone, tall: 0.24 }, wall, wood); }
    else if (k === "plant") {
      const m = new Maker(w.seed);
      for (let i = 0; i < 3; i++) {
        const u = x + (i - 1) * 0.52;
        m.jar(0.178, ["#a6593b", "#507676", "#b17140"][i], [u, y, z], "pot")
          .bush([u, y + 0.41, z], [0.24, 0.22 + w.r(i, 34) * 0.16, 0.23], "#3b743e", "#9cb84a", 17);
      }
      w.add(...m.out);
    }
    else { w.box(0.66, 0.42, 0.5, x, y + 0.22, z, "#a9aeb2", { top: "#d6dadd" }); w.add(part(ring(0.12, 14), "#5a6066", [x, y + 0.22, z + 0.26], [0, 0, 0], 0.16, 0.4)); }
  }
}
/** One block of building: walls, floors, openings and roof. */
export function mass(w: Works, s: Style, b0: Box, o: { storeys: number; door?: number; y?: number; roof?: RoofStyle | Flat | false; blind?: ("front" | "back" | "left" | "right")[]; role?: string; wares?: Site["wares"]; quiet?: boolean }) {
  const setback = s.walkway && o.door !== undefined ? Math.min(1, (b0.z1 - b0.z0) * 0.29) : 0;
  if (setback) walkway(w, s, b0.x1 - b0.x0, o.door!, b0.z1, setback);
  let b = setback ? { ...b0, z1: b0.z1 - setback } : b0, y = o.y ?? 0; const n = o.storeys, r = o.roof === undefined ? s.roof : o.roof, H = s.storey ?? (n === 1 ? 2.5 : 2.2), gabled = r && !flat(r) && (r.form ?? "gable") !== "hip" && r.form !== "irimoya" && r.form !== "shed" ? r : undefined, W = b.x1 - b.x0, start = y;
  if (s.homely && !o.quiet && y < 0.4) { const q = faces(grow(b, 0.02), y, y + 0.3), du = o.door === undefined ? undefined : Math.min(W - 0.75, Math.max(0.75, o.door - b.x0)); for (const [side, f] of Object.entries(q)) if (side !== "back") w.later(() => boulders(w, f, start, s.plinth || s.stone, side === "front" && du !== undefined ? [du - 0.66, du + 0.7] : undefined)); }
  else if (s.plinth !== false && !o.quiet && y < 0.4) { const p = grow(b, 0.09), c = s.plinth ?? s.stone, h = 0.3; for (const f of Object.values(faces(p, y - 0.1, y + h))) walling(w, f, "rubble", c, { eave: false }); w.box(p.x1 - p.x0 + 0.04, 0.08, p.z1 - p.z0 + 0.04, (p.x0 + p.x1) / 2, y + h, (p.z0 + p.z1) / 2, dim(c, 0.9), { top: c }); }
  const use = o.role ?? "";
  const shop = o.door !== undefined && (o.wares || /\b(shop|stall|inn|merchant-house|weaving-workshop|market-pavilion)\b/.test(use)) && s.shop;
  for (let i = 0; i < n; i++) {
    const top = i === n - 1, h = !i ? H : top && s.loft ? s.loft : H * 0.9;
    const [fin, tone] = i === 0 && s.lower ? s.lower : top && i && s.upper ? s.upper : [s.wall, s.tone];
    if (i && s.jetty) { const was = b; b = { ...b, z1: b.z1 + s.jetty, z0: b.z0, x0: b.x0 - s.jetty * 0.4, x1: b.x1 + s.jetty * 0.4 }; w.box(b.x1 - b.x0 + 0.06, 0.2, 0.2, (b.x0 + b.x1) / 2, y + 0.02, b.z1 - 0.04, dim(s.wood, 0.9), { top: s.wood }); for (let k = 0, m = Math.round(W / 0.62); k <= m; k++) w.box(0.12, 0.14, s.jetty + 0.24, was.x0 + (k / m) * W, y - 0.1, was.z1 + s.jetty / 2, dim(s.wood, 0.8)); }
    const at = y, bay = b, f = faces(b, y, y + h), head = (side: string) => { if (!top || !gabled) return undefined; const along = gabled.form === "front" ? "front back" : "left right"; if (!along.includes(side)) return undefined; const half = (gabled.form === "front" ? bay.x1 - bay.x0 : bay.z1 - bay.z0) / 2; return (u: number) => at + h + (gabled.pitch * half + (gabled.bow ?? 0) * 0.85) * (1 - Math.abs(u / half - 1)); };
    for (const [side, q] of Object.entries(f)) w.later(() => {
      const y = at, b = bay, up = head(side), wide = q.long, front = side === "front", hasDoor = front && i === 0 && o.door !== undefined, du = hasDoor ? Math.min(wide - 0.75, Math.max(0.75, o.door! - b.x0)) : -9;
      walling(w, q, fin, tone, { head: up, foot: i === 0, eave: true });
      const framed = s.frame && !(i === 0 && s.lower);
      const gap = s.gap ?? 1.5, win = s.winW ?? 0.72, wh = Math.min(h - 0.8, s.winH ?? 0.95), style = i === 0 && s.low ? s.low : s.win;
      const jamb = (s.doorW ?? 0.96) / 2 + (s.door === "portal" || s.porch === "gable" ? 0.44 : 0.22);
      const spans: [number, number][] = hasDoor ? [[du - jamb, du + jamb]] : [];
      const open = !o.blind?.includes(side as "front");
      if (hasDoor && s.door === "paper" && (s.cloth || s.low === "koshi")) {
        // Timber kickboards protect the plaster; the floor of the projecting bays ends in a narrow deck.
        const x = (b.x0 + b.x1) / 2, back = b.z1, trim = dim(s.wood, 1.26);
        w.box(wide, 0.113, 0.15, x, y + h - 0.24, back + 0.07, s.wood, { top: trim });
        for (const [l, r] of [[0.11, du - (s.doorW ?? 1.2) / 2 - 0.09], [du + (s.doorW ?? 1.2) / 2 + 0.09, wide - 0.11]]) {
          const length = r - l, centre = b.x0 + (l + r) / 2;
          if (length < 0.26) continue;
          for (let j = 0; j < 3; j++) w.box(length, 0.095, 0.078, centre, y + 0.386 + j * 0.102, back + 0.044, dim(s.wood, 1.05 + w.r(j, 27) * 0.59), { top: trim });
          if (length < 0.9 || w.r(48) < 0.28 || shop) continue;
          const count = Math.round(length / 0.24);
          for (let j = 0; j < count; j++) w.box(length / count - 0.009, 0.072, 0.49, b.x0 + l + (j + 0.5) * length / count, y + 0.301, back + 0.26, dim(s.wood, 0.91 + w.r(j, 82) * 0.27), { top: trim });
          w.box(length, 0.09, 0.08, centre, y + 0.225, back + 0.42, s.wood);
          for (const x of [l + 0.12, r - 0.12]) w.box(0.098, 0.21, 0.095, b.x0 + x, y + 0.105, back + 0.4, s.wood);
        }
      }
      if (front && i === 0 && shop && wide > 2.4) {
        // A shop: a wide counter under a cloth, beside the door.
        const left = du > wide / 2, a = left ? 0.3 : du + jamb, z = left ? du - jamb : wide - 0.3, sw = Math.min(3.2, z - a), su = left ? z - sw / 2 : a + sw / 2;
        if (sw > 0.9) {
          spans.push([su - sw / 2, su + sw / 2]);
          const goods = new Maker(w.seed);
          const stock = o.wares ?? (/weaving/.test(use) || !/inn/.test(use) && w.r(83) < 0.48 ? "cloth" : "vessels");
          const [colour, cream] = shop;
          goods.box(sw, 1.05, 0.06, "#2a2024", [0, 1.28, 0])
            .box(sw, 0.72, 0.1, dim(s.wood, 0.72), [0, 0.4, 0.08], { top: s.wood })
            .box(sw + 0.16, 0.12, 0.46, dim(s.wood, 0.88), [0, 0.82, 0.18], { top: s.wood })
            .box(sw, 0.07, 0.3, s.wood, [0, 1.34, 0.14]);
          for (const e of [-1, 1]) goods.box(0.12, h - 0.25, 0.14, s.wood, [e * sw / 2, (h - 0.25) / 2, 0.05]);
          const goodsTones = [colour, "#bb6e38", cream, "#376777", "#935175"];
          for (let c = 0, m = Math.max(1, Math.floor(sw / 0.44)); c < m; c++) {
            const x = sw * ((c + 0.5) / m - 0.5), tint = w.pick(goodsTones, 85 + c);
            if (stock === "bread") {
              goods.loaf([x, 0.88, 0.21], 1.4, "#c57b31", "#fbd898", c % 2 === 0);
              goods.loaf([x, 1.375, 0.14], 1.17);
            } else if (stock === "grocery") {
              const fruit = [["#8caa40", "#e3c543"], ["#b7462d", "#d97633"], ["#75516f", "#9f5775"]];
              goods.basket(0.185, 0.146, "#cea062", [x, 0.88, 0.22], fruit[c % 3]);
              goods.jar(0.12, tint, [x, 1.38, 0.14], "pot");
            } else if (stock === "meat") {
              goods.box(0.389, 0.07, 0.317, "#c18449", [x, 0.91, 0.203], { top: "#daaa6b" });
              goods.ball([0.154, 0.077, 0.128], "#f2cfad", [x, 1.003, 0.207]);
              goods.ball([0.13, 0.073, 0.11], "#a84638", [x + 0.016, 1.026, 0.228]);
            } else if (stock === "fish") {
              goods.box(0.4, 0.045, 0.32, "#bf925d", [x, 0.9, 0.2]);
              for (const dz of [-0.07, 0.07]) {
                goods.ball([0.138, 0.063, 0.061], "#96b4c2", [x - 0.035, 0.98, 0.21 + dz], 0.74);
                goods.box(0.09, 0.092, 0.026, "#638593", [x + 0.114, 0.983, 0.21 + dz], { rot: [0, 0, 0.78] });
              }
            } else if (stock === "tools") {
              goods.rod([x - 0.08, 0.89, 0.22], [x + 0.025, 1.27, 0.14], 0.033, "#c28247");
              goods.box(0.257, 0.11, 0.13, "#596272", [x + 0.026, 1.245, 0.14], { gloss: 0.73, top: "#b8c3cc", rot: [0, 0, -0.27] });
            } else if (stock === "books") {
              for (let j = 0; j < 3; j++) {
                const by = 0.938 + 0.111 * j;
                goods.box(0.37, 0.108, 0.282, goodsTones[(c + j) % 5], [x, by, 0.195]);
                goods.box(0.337, 0.066, 0.027, "#ead4aa", [x, by, 0.331]);
              }
            } else if (stock === "cloth") {
              for (let j = 0, k = c % 2 ? 3 : 2; j < k; j++)
                goods.box(0.391, 0.094, 0.31, goodsTones[(c + w.seed + j) % goodsTones.length], [x, 0.93 + j * 0.094, 0.21], { round: 0.4 });
              goods.drum(0.117, 0.35, tint, [x, 1.5, 0.14], { rot: [0, 0, 1.57], sides: 9 });
            } else {
              goods.jar(0.16, w.pick(["#944a31", "#be773d", "#714939"], 72 + c), [x, 0.88, 0.208], c % 2 ? "jar" : "bowl");
              goods.jar(0.115, tint, [x, 1.38, 0.14], c % 2 ? "pot" : "bottle");
            }
          }
          for (const g of goods.out) w.add(q.pin(g, su, y));
          if (s.door === "paper") {
            // A low pent roof shelters the open counter beneath the timber upper floor.
            const canopy = sw + 0.27;
            for (let j = 0, n = Math.ceil(canopy / 0.24); j < n; j++) {
              const u = su + ((j + 0.5) / n - 0.5) * canopy;
              w.add(q.pin(part(block(canopy / n - 0.007, 0.078, 0.87), dim(s.wood, 0.83 + 0.33 * w.r(j, 89)),
                [0, 0, 0.39], [0.3, 0, 0]), u, y + h - 0.32));
            }
            for (const e of [-1, 1]) {
              const u = su + e * (sw / 2 - 0.09);
              w.beam(q.at(u, y + h - 0.75, 0.04), q.at(u, y + h - 0.41, 0.61), 0.075, 0.095, s.wood, v(1, 0, 0));
            }
          } else if (!s.walkway && s.porch !== "arcade") {
            awning(w, q, su, y + h - 0.14, sw + 0.3, 0.95, colour, cream);
          }
        }
      }
      // Fit each run of windows beside the opening. A centred grid discarded both bays on narrow houses.
      const panes: { u: number; ww: number }[] = [];
      if (open && style !== "none" && wide > 1.3) {
        const edge = s.corner === "quoin" ? 0.34 : 0.16;
        const bay = (a: number, b: number) => {
          const run = b - a, folded = style === "cottage" || style === "shutter";
          const count = Math.max(1, Math.floor((run + 0.15) / gap));
          const ww = Math.min(win, (run / count - 0.29) / (folded ? 2 : 1));
          if (ww < Math.min(win * 0.62, 0.48)) return;
          for (let j = 0; j < count; j++) panes.push({ u: a + (j + 0.5) * run / count, ww });
        };
        if (hasDoor) {
          let start = edge;
          for (const [a, b] of spans.sort((a, b) => a[0] - b[0])) { bay(start, a); start = Math.max(start, b); }
          bay(start, wide - edge);
        } else {
          const count = Math.max(front ? 1 : 0, Math.floor((wide - 0.55) / gap));
          for (let j = 0; j < count; j++) if (side !== "back" || !(j % 2)) panes.push({ u: (j + 0.5) * wide / count, ww: win });
        }
      }
      if (framed) framing(w, q, s.wood, { ...s.frame, head: up, skip: spans, glazed: panes.map(({ u, ww }) => [u - ww / 2 - 0.12, u + ww / 2 + 0.12]) });
      if (hasDoor) door3(w, q, du, y + 0.02, s.door, s.joint, { W: s.doorW, H: Math.min(h - 0.2, s.doorH ?? 1.72), step: s.stone, lamp: s.lamp, cloth: s.cloth });
      for (const [c, { u, ww }] of panes.entries()) {
        window3(w, q, u, y + (i ? 0.52 : 0.62) * (h / 2.2), ww, wh, style, s.joint, c + i * 9 + side.length * 31);
        if (s.box && front && (c + i + w.seed) % 2 === 0) flowerbox(w, q, u, y + (i ? 0.52 : 0.62) * (h / 2.2), ww, s.box, c + i * 7);
        if (s.balcony && front && i && c % 2 === (w.seed & 1)) { const by = y + 0.3, bw = ww + 0.62; w.add(q.pin(part(block(bw, 0.1, 0.5, 0.16), s.balcony === "wood" ? s.wood : s.stone, [0, 0, 0.27]), u, by)); for (let e = 0; e <= 7; e++) w.add(q.pin(part(tube(1, 1, 6), s.balcony === "iron" ? "#25262b" : s.balcony === "wood" ? s.wood : s.stone, [-bw / 2 + 0.04 + (e / 7) * (bw - 0.08), 0.25, 0.49], [0, 0, 0], [s.balcony === "stone" ? 0.04 : 0.017, 0.46, s.balcony === "stone" ? 0.04 : 0.017], 0.4), u, by)); w.add(q.pin(part(block(bw, 0.05, 0.06, 0.2), s.balcony === "iron" ? "#25262b" : s.balcony === "wood" ? s.wood : s.stone, [0, 0.49, 0.49]), u, by)); }
      }
      if (up && up(wide / 2) - y - h > 1.5 && open && style !== "none") window3(w, q, wide / 2, y + h + 0.32, Math.min(0.6, win), 0.66, style === "paper" || style === "slats" || style === "slit" || style === "trapezoid" || style === "mullion" ? style : style === "koshi" ? "slats" : s.win === "lancet" ? "lancet" : "casement", s.joint, 77);
    });
    if (s.corner === "quoin") quoins(w, b, y + (i ? 0 : 0.3), y + h, s.stone); else if (s.corner) for (const x of [b.x0, b.x1]) for (const z of [b.z0, b.z1]) w.box(0.24, h, 0.24, x, y + h / 2, z, dim(s.corner === "post" ? s.wood : s.stone, 0.86), { top: s.corner === "post" ? s.wood : s.stone, round: 0.1 });
    y += h;
    if (!i && setback) b = b0;
    if (!top && s.string) band(w, b, y, 0.12, 0.07, s.string);
  }
  if (s.cornice) band(w, b, y - 0.08, 0.17, 0.13, s.cornice);
  if (r === false) return { b, y, start };
  if (flat(r)) terrace(w, b, y, r, s.lower && n === 1 ? s.lower : s.upper && n > 1 ? s.upper : [s.wall, s.tone], s.wood);
  else {
    const du = o.door === undefined ? undefined : Math.min(W - 0.75, Math.max(0.75, o.door - b0.x0)), gap = s.gap ?? 1.5, k = Math.max(1, Math.floor((W - 0.55) / gap)), brows = !s.brow || (r.cover !== "thatch" && r.cover !== "turf") || r.form === "front" ? undefined : [...(n === 1 && du !== undefined ? [{ at: du, wide: 0.78, rise: s.brow }] : []), ...Array.from({ length: k }, (_, c) => ((c + 0.5) / k) * W).filter((u) => n > 1 || du === undefined || Math.abs(u - du) > 1.05).map((at) => ({ at, wide: 0.5, rise: s.brow! * 0.45 }))];
    const ridge = roof(w, { ...b, y }, { ...r, brows, wood: r.wood ?? s.wood }, { finish: s.wall, tone: s.tone }); return { b, y, start, ridge }; }
  return { b, y, start, ridge: y };
}
/** A gable raised in steps or curves above the roof, as in the Low Countries and the Baltic. */
function show(w: Works, s: Style, b: Box, y: number, rise: number) {
  const W = b.x1 - b.x0, xm = (b.x0 + b.x1) / 2, z = b.z1 - 0.06, n = 5;
  if (s.gable === "step") for (let i = 0; i < n; i++) { const wide = W * (1 - i / n) + 0.1, h = (rise + 0.5) / n; const f = new Face(v(xm - wide / 2, 0, z + 0.14), v(xm + wide / 2, 0, z + 0.14), y + i * h, y + (i + 1) * h); walling(w, f, s.wall, s.tone, { foot: false, eave: false }); w.box(wide, h, 0.26, xm, y + (i + 0.5) * h, z, dim(s.tone, 0.7), { round: 0.03 }); for (const e of [-1, 1]) w.box(W / n / 2 + 0.16, 0.12, 0.36, xm + e * (wide / 2 - W / n / 4), y + (i + 1) * h + 0.03, z + 0.03, dim(s.stone, 0.88), { top: s.stone }); if (i < n - 1 && i % 2 === 0) window3(w, f, wide / 2, y + i * h + 0.14, 0.5, Math.min(0.66, h * 1.5), s.win, s.joint, i + 40); }
  else {
    const neck = s.gable === "neck", H = rise + 0.75, shape = new THREE.Shape(); shape.moveTo(-W / 2 - 0.04, 0); shape.lineTo(W / 2 + 0.04, 0);
    if (neck) { shape.lineTo(W / 2, 0.24); shape.bezierCurveTo(W * 0.3, 0.3, W * 0.24, H * 0.34, W * 0.22, H * 0.5); shape.lineTo(W * 0.22, H * 0.84); shape.lineTo(0, H); shape.lineTo(-W * 0.22, H * 0.84); shape.lineTo(-W * 0.22, H * 0.5); shape.bezierCurveTo(-W * 0.24, H * 0.34, -W * 0.3, 0.3, -W / 2, 0.24); }
    else { shape.lineTo(W / 2, 0.2); shape.bezierCurveTo(W * 0.36, 0.26, W * 0.42, H * 0.52, W * 0.2, H * 0.72); shape.bezierCurveTo(W * 0.16, H, -W * 0.16, H, -W * 0.2, H * 0.72); shape.bezierCurveTo(-W * 0.42, H * 0.52, -W * 0.36, 0.26, -W / 2, 0.2); }
    shape.closePath(); const line = shape.getPoints(12), sheet = w.sheet(s.wall), g = new THREE.ShapeGeometry(shape, 12), q = g.attributes.position, ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const p = [0, 1, 2].map((k) => v(xm + q.getX(ix.getX(i + k)), y + q.getY(ix.getX(i + k)), z + 0.15)); sheet.quad(p, C(s.tone), p.map((m) => [m.x, m.y] as [number, number]), [1, 1, 1], v(0, 0, 1)); }
    for (let i = 1; i < line.length - 1; i++) { const a = v(xm + line[i].x, y + line[i].y, z), e = v(xm + line[i + 1].x, y + line[i + 1].y, z); if (a.distanceTo(e) > 0.02) w.beam(a, e, 0.34, 0.13, s.stone, v(0, 0, 1)); }
    const f = new Face(v(xm - W / 2, 0, z + 0.15), v(xm + W / 2, 0, z + 0.15), y, y + H); window3(w, f, W / 2, y + 0.34, 0.62, 0.8, s.win, s.joint, 44); w.add(part(ball(10, 8), s.stone, [xm, y + H + 0.16, z], [0, 0, 0], 0.16, 0.2)); w.beam(v(xm, y + H * 0.66, z), v(xm, y + H * 0.66, z + 0.62), 0.1, 0.12, "#5a4030", v(0, 1, 0));
  }
}
/** The covered street is under the upper storey. Keep the way in clear even on an asymmetric lot. */
function walkway(w: Works, s: Style, width: number, door: number, z: number, depth: number) {
  const timber = s.walkway === "timber", late = s.walkway === "stucco", h = s.storey ?? 2.34;
  const stone = s.stone, paint = s.wood, trim = timber ? paint : stone, tile = w.pick(["#a85638", "#407671", "#ad6a3b"], 37);
  w.box(width, 0.14, depth + 0.26, 0, 0.03, z - depth / 2, dim(tile, 0.6), { top: tile });
  w.box(width, 0.035, 0.24, 0, 0.106, z - 0.25, stone);
  w.box(width, 0.19, depth + 0.24, 0, h - 0.04, z - depth / 2, dim(trim, 0.7), { top: stone });
  w.box(width + 0.04, 0.085, 0.22, 0, h + 0.054, z + 0.045, timber ? stone : paint);
  for (let i = 0, n = Math.ceil(width / 0.38); i < n; i++) {
    const x = ((i + 0.5) / n - 0.5) * width;
    w.box(0.148, 0.018, 0.148, x, 0.128, z - 0.25, i % 2 ? paint : tile, { rot: [0, Math.PI / 4, 0] });
    if (late) w.box(0.13, 0.112, 0.14, x, h - 0.15, z + 0.03, stone);
  }
  const bays = Math.max(1, Math.round(width / 2.04));
  for (let i = 0; i <= bays; i++) {
    const x = (i / bays - 0.5) * (width - 0.32);
    if (i && i < bays && Math.abs(x - door) < 0.75) continue;
    w.box(0.34, 0.46, 0.34, x, 0.33, z, dim(paint, 0.79), { top: paint });
    w.box(0.37, 0.09, 0.37, x, 0.59, z, stone);
    const a = timber ? 0.164 : 0.24;
    w.box(a, h - 0.76, a, x, h / 2 + 0.23, z, trim, { round: 0.06 });
    w.box(0.36, 0.155, 0.36, x, h - 0.21, z, trim, { top: paint });
    if (!timber) w.box(0.12, h - 1.06, 0.026, x, h / 2 + 0.235, z + 0.12, late ? s.tone : paint);
    for (const e of [-1, 1]) {
      if (e < 0 && !i || e > 0 && i === bays) continue;
      if (timber) w.beam(v(x, h - 0.63, z), v(x + e * 0.51, h - 0.11, z), 0.093, 0.13, paint, v(0, 0, 1));
      if (late) w.box(0.28, 0.16, 0.23, x + e * 0.2, h - 0.23, z, stone, { rot: [0, 0, e * 0.49] });
    }
  }
}

/** A house or shop of the ordinary kind, from its style. */
export function raise(w: Works, s: Style, t: Site) {
  const m = 0.16, r = s.roof, W = t.W - m * 2, D = t.D - m * 2, deep = !flat(r) && D > 4.9 ? Math.min(4.6, D * 0.68) : D, y0 = s.stilts ?? 0, main: Box = { x0: -W / 2, x1: W / 2, z1: t.D / 2 - m - (s.veranda ?? 0), z0: t.D / 2 - m - Math.max(1.7, deep) }, n = t.storeys;
  if (s.stilts) { for (let i = 0, k = Math.max(2, Math.round(W / 1.5)); i <= k; i++) for (const z of [main.z0 + 0.16, (main.z0 + main.z1) / 2, t.D / 2 - m - 0.12]) { const x = -W / 2 + 0.16 + (i / k) * (W - 0.32); w.box(0.42, 0.14, 0.42, x, 0.05, z, "#9d968a", { top: "#c4bcae" }); w.rod(v(x, 0, z), v(x, y0, z), 0.1, dim(s.wood, 0.92), { top: s.wood }); } w.box(W + 0.24, 0.16, D + 0.06, 0, y0 - 0.06, t.D / 2 - m - D / 2, dim(s.wood, 0.72), { top: dim(s.wood, 1.12) }); const f = new Face(v(-W / 2, 0, t.D / 2 - m), v(W / 2, 0, t.D / 2 - m), 0, 1); for (let i = 0, k = Math.ceil(y0 / 0.26); i < k; i++) w.add(f.pin(part(block(1.05, 0.09, 0.3, 0.2), dim(s.wood, 0.95), [0, y0 - (i + 1) * (y0 / k) + 0.05, 0.14 + i * 0.26], [0, 0, 0], 1, 0.2, dim(s.wood, 1.25)), t.door + W / 2, 0)); }
  const wide = s.wings && W > 8.4, frontForm = !flat(r) && r.form !== "hip" && r.form !== "irimoya" && ((/row|tall/.test(t.role) && t.W < 6.4 && !!s.gable) || (s.gable && t.W < 7.5));
  const roofs: RoofStyle | Flat = frontForm && !flat(r) ? { ...r, form: "front", verge: -0.05, pitch: Math.min(r.pitch, 3 / (W / 2)) } : r;
  const top = mass(w, s, main, { storeys: n, door: t.door, y: y0, roof: roofs, wares: t.wares, role: `${t.role} ${t.use ?? ""}` });
  if (frontForm && !flat(r)) show(w, s, main, top.y, Math.min(r.pitch, 3 / (W / 2)) * (W / 2));
  if (wide && !flat(r)) {
    // Cross wings, gable to the street, break a long front.
    const bw = Math.min(3.8, W * 0.27), ends = W > 13 ? [-1, 1] : [w.seed & 1 ? 1 : -1];
    for (const e of ends) { const x0 = e > 0 ? W / 2 - bw : -W / 2; if (t.door > x0 - 0.7 && t.door < x0 + bw + 0.7) continue; mass(w, s, { x0, x1: x0 + bw, z1: main.z1 + 0.32, z0: main.z1 - 1.6 }, { storeys: n, y: y0, roof: { ...r, form: "front", pitch: r.pitch * 1.06 }, blind: ["back"] }); }
  }
  if (!flat(r) && D - deep > 1.3) mass(w, s, { x0: -W * 0.3, x1: W * 0.3, z1: main.z0 + 0.4, z0: t.D / 2 - m - D }, { storeys: Math.max(1, n - 1), y: y0, roof: { ...r, form: r.form === "hip" ? "hip" : "front" }, blind: ["front"] });
  const zf = main.z1, dx = Math.min(W / 2 - 0.8, Math.max(-W / 2 + 0.8, t.door));
  if (s.porch === "gable" && !flat(r) && !/row|stall/.test(t.role)) {
    const pw = 1.75, ph = 1.95, d = 0.72;
    for (const e of [-1, 1]) { w.box(0.26, ph, d + 0.1, dx + (e * (pw - 0.26)) / 2, ph / 2, zf + d / 2, dim(s.stone, 0.76), { top: dim(s.stone, 0.95), round: 0.08 }); for (let i = 0; i < 5; i++) w.box(0.32, ph / 5 - 0.03, 0.2, dx + (e * (pw - 0.26)) / 2, ((i + 0.5) / 5) * ph, zf + d + 0.02, dim(s.stone, 0.84 + (i % 2) * 0.1), { top: s.stone }); }
    roof(w, { x0: dx - pw / 2, x1: dx + pw / 2, z0: zf - 0.2, z1: zf + d, y: ph }, { ...r, form: "front", over: 0.24, verge: 0.22, pitch: Math.max(0.9, r.pitch), ornament: undefined, rafters: false, thick: (r.thick ?? 0.3) * 0.7, sag: 0 }); w.box(pw * 0.66, 0.62, 0.1, dx, ph + 0.24, zf + d - 0.02, dim(s.tone, 0.8), { top: s.tone, round: 0.05 });
  } else if (s.porch === "canopy") { w.box(1.7, 0.1, 0.9, dx, y0 + 2.02, zf + 0.42, dim(s.wood, 0.86), { top: s.wood, rot: [0.16, 0, 0] }); for (const e of [-1, 1]) w.beam(v(dx + e * 0.7, y0 + 1.5, zf), v(dx + e * 0.7, y0 + 1.96, zf + 0.62), 0.08, 0.08, s.wood, v(1, 0, 0)); }
  else if (s.porch === "portico" || s.porch === "arcade") { const pw = s.porch === "arcade" ? W : Math.min(3.4, W * 0.6), k = Math.max(2, Math.round(pw / 1.25)), h = (s.storey ?? 2.12) - 0.1, d = 0.75, x0 = s.porch === "arcade" ? -W / 2 : dx - pw / 2; for (let i = 0; i <= k; i++) { const x = x0 + (i / k) * pw; if (i && i < k && Math.abs(x - dx) < (s.doorW ?? 0.96) / 2 + 0.16) continue; w.rod(v(x, 0.1, zf + d), v(x, h, zf + d), 0.13, dim(s.stone, 0.94), { end: 0.11, sides: 14, top: s.stone }); w.box(0.36, 0.13, 0.36, x, h + 0.03, zf + d, s.stone); w.box(0.36, 0.14, 0.36, x, 0.09, zf + d, s.stone); } w.box(pw + 0.5, 0.26, d + 0.36, x0 + pw / 2, h + 0.2, zf + d / 2, dim(s.stone, 0.86), { top: s.stone }); if (s.porch === "portico") { const sh = new THREE.Shape(); sh.moveTo(-pw / 2 - 0.25, 0); sh.lineTo(pw / 2 + 0.25, 0); sh.lineTo(0, pw * 0.24); const g = new THREE.ExtrudeGeometry(sh, { depth: d + 0.3, bevelEnabled: false }); g.deleteAttribute("uv"); w.add(part(g, dim(s.stone, 0.88), [x0 + pw / 2, h + 0.33, zf - 0.04], [0, 0, 0], 1, 0.15, s.stone)); } }
  if (s.veranda) { const y = y0 + (s.stilts ? 0.02 : 0.24), z1 = t.D / 2 - m + 0.05, h = (s.storey ?? 2.12) * 0.82; w.box(W + 0.1, 0.13, s.veranda + 0.1, 0, y - 0.02, zf + s.veranda / 2, dim(s.wood, 0.86), { top: dim(s.wood, 1.2) }); for (let i = 0, k = Math.max(2, Math.round(W / 1.55)); i <= k; i++) { const x = -W / 2 + 0.1 + (i / k) * (W - 0.2); if (i && i < k && Math.abs(x - dx) < (s.doorW ?? 0.96) / 2 + 0.12) continue; w.rod(v(x, y - 0.24, z1 - 0.1), v(x, y0 + h, z1 - 0.1), 0.085, dim(s.wood, 0.95), { top: s.wood }); } if (!flat(r)) roof(w, { x0: -W / 2, x1: W / 2, z0: zf, z1: z1 - 0.12, y: y0 + h }, { ...r, form: "shed", pitch: 0.42, over: 0.3, ornament: undefined, flick: 0, sag: 0, thick: (r.thick ?? 0.3) * 0.6 }); }
  if (s.stack && !flat(r) && top.ridge) {
    const count = Math.min(s.stack[1], W > 5 ? 2 : 1), z = (main.z0 + main.z1) / 2;
    const deepRoof = r.cover === "thatch" ? (r.thick ?? 0.3) * 1.5 + 0.12 : 0;
    // At a hip the slate falls away below the ridge. Carry the stack down to
    // the wall plate there and put paired flues on opposite ends of the roof.
    const base = r.form === "hip" || r.form === "irimoya" || r.form === "shed" ? top.y : top.ridge - 1;
    for (let i = 0; i < count; i++) {
      const e = (w.seed + i) & 1 ? 1 : -1;
      if (frontForm) chimney(w, e * (W / 2 - 0.5), top.y, z - 0.4, top.ridge - top.y + 0.45, s.stack[0]);
      else chimney(w, e * (W / 2 - (s.homely ? 0.95 : 0.72)), base, z, top.ridge - base + 0.55 + deepRoof, s.stack[0], { pots: s.stack[0] === "brick" ? 2 : 1 });
    }
  }
  if (s.dormers && !flat(r) && r.form !== "front" && !frontForm) { const k = Math.max(1, Math.floor(W / 3)), run = (main.z1 - main.z0) / 2; for (let i = 0; i < k; i++) { const x = -W / 2 + ((i + 0.5) / k) * W, q = 0.34, y = top.y + r.pitch * run * q, z = main.z1 - run * q * (r.detail === "mansard" ? 1 / 1.8 : 1) + 0.12, dw = 0.95, dh = 0.8; const f = new Face(v(x - dw / 2, 0, z), v(x + dw / 2, 0, z), y - 0.12, y + dh); walling(w, f, s.wall === "brick" || s.wall === "ashlar" ? "plaster" : s.wall, s.tone, { foot: false }); for (const e of [-1, 1]) walling(w, e > 0 ? new Face(v(x + dw / 2, 0, z), v(x + dw / 2, 0, z - 1), y - 0.12, y + dh) : new Face(v(x - dw / 2, 0, z - 1), v(x - dw / 2, 0, z), y - 0.12, y + dh), "plaster", s.tone, { foot: false }); window3(w, f, dw / 2, y + 0.08, 0.6, 0.62, s.win === "sash" ? "sash" : "casement", s.joint, i + 60); roof(w, { x0: x - dw / 2, x1: x + dw / 2, z0: z - 1.1, z1: z, y: y + dh }, { ...r, form: "front", over: 0.14, verge: 0.16, pitch: 0.8, thick: (r.thick ?? 0.3) * 0.5, ornament: undefined, rafters: false, sag: 0, flick: 0 }); } }
  if (s.fin) { const x = Math.min(W / 2 - 1.2, Math.max(1.2 - W / 2, dx)), y = top.y; for (const [i, k] of [2.3, 1.6, 0.9].entries()) w.box(k, 0.36, 0.3, x, y + 0.6 + i * 0.34, zf - 0.02, dim(s.tone, 0.88), { top: "#fbf6ea", round: 0.08 }); for (const i of [-1, 0, 1]) w.box(0.12, i ? 1.1 : 1.8, 0.14, x + i * 0.32, y - 0.1 + (i ? 0.55 : 0.9), zf + 0.14, s.fin, { round: 0.2 }); }
  if (s.pins) { const f = new Face(v(main.x0, 0, main.z1), v(main.x1, 0, main.z1), 0, top.y), k = Math.max(3, Math.round(W / 1.5)); for (let i = 0; i <= k; i++) { const u = (i / k) * W; if (Math.abs(u - (t.door + W / 2)) < 0.72) continue; w.add(f.pin(part(tube(0.52, 1, 10), dim(s.tone, 0.84), [0, (top.y + 0.55) / 2, 0.02], [0, 0, 0], [0.25, top.y + 0.55, 0.2], 0.08, s.tone), u, 0), f.pin(part(ball(9, 7), s.tone, [0, top.y + 0.6, 0.02], [0, 0, 0], [0.14, 0.2, 0.14], 0.08), u, 0)); } for (let j = 0; j < 2; j++) for (let i = 0; i < k; i++) { const u = ((i + 0.5) / k) * W; w.rod(f.at(u - 0.3, top.y - 0.34 - j * 0.5, 0), f.at(u - 0.3, top.y - 0.34 - j * 0.5, 0.34), 0.035, s.wood, { sides: 6 }); } }
  if (s.homely && !s.stilts) { const f = new Face(v(main.x0, 0, main.z1), v(main.x1, 0, main.z1), 0, 2); dooryard(w, f, dx - main.x0, y0 + (s.storey ?? 2.5) - (n > 1 ? 0.3 : 0.16)); }
}
export type { Box };
export { faces, flat, grow, band };
