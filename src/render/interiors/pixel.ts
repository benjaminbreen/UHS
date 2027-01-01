import type { LightField } from "./voxel";
import { ALTARS } from "./altars";
import { paintFilmScreen } from "./film";
import { paintTv } from "./tv";
import { paintPoster } from "./posters";
import { counterTopFor, wallArtFor } from "../../content/interiors/wall-art";
import { tvInColour, tvShowAt } from "../../content/interiors/television";
import { paintOverlookAltar, paintOverlookClutter, paintOverlookFixture } from "./overlook-art";
import { paintBackroomAltar, paintBackroomFixture, paintQuirkClutter } from "./backroom-art";
import { FIXED, LETTERS, SPRITES } from "./sprites";
import { FITS, type Fit } from "./fits";
import type { RoomPlan } from "./building";
import {
  carpetColor, courtParams, dryingCloth, floorColor, hasNoren, hash, wornTiles, wearAt, workResidue, vatDye, mix, palette, roomMask, scale, shopFixture, sky, sun, wallColor,
  type Finish, type Kind, type Palette, type Prop, type RoomParams,
} from "./room";

export const T = 16;
const WH = 48, S = 10, CAP = 6;
/** Where floor tile (0, 0) starts on the room's canvas. */
export const FLOOR_X = S, FLOOR_Y = CAP + WH;
/** Sprites widened by `stretch`, keyed `name@width`. */
const WIDE = new Map<string, string[]>();
const FIT_GRIDS: Record<string, string[]> = Object.assign({}, ...Object.values(FITS).map((f) => f.grids));
const CHROME = [0x2a2e34, 0x4a5058, 0x7a828c, 0xa8b0b8, 0xd0d6dc, 0xf4f6f8];
const COPPER = [0x3a1a10, 0x7a3a1a, 0xb0602a, 0xd0864a, 0xe8b07a, 0xf8d8b0];
const ENAMEL = [0x7c858c, 0x9ea8ae, 0xc2cacd, 0xdbe1e0, 0xeef1ec, 0xfcfdf8];
const PLASTIC = [0x121418, 0x1e2228, 0x2c3138, 0x40464e, 0x5a626c, 0x808890];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
type Hit = { u: number; v: number; hits: number; seed: number; base: number };
type Debris = { x: number; y: number; vx: number; vy: number; c: number; floor: number; rest: boolean };
type Light = { x: number; y: number; c: number; rad: number; k: number; phase: number };
// Lain on the floor: whoever crosses the room walks over these, never behind them.
/** Statues by the room's votive style: the sprites, how many to a piece, and whether they share a shelf. */
const VOTIVES: Record<string, [string[], number, boolean]> = {
  saints: [["votive-saint"], 2, false],
  icon: [["votive-icon"], 2, false],
  arhat: [["votive-arhat"], 3, true],
  egypt: [["votive-egypt"], 3, true],
  kii: [["votive-kii"], 2, false],
  carved: [["votive-carved"], 3, true],
  gold: [["votive-gold"], 4, true],
  terracotta: [["votive-terracotta"], 5, true],
};
const LOW: Kind[] =["rug", "cat", "clutter", "mat", "cushions", "ladder"];
/** A standing piece's place in the cut-out sheet. */
export type Cutout = { id: number; ax: number; ay: number; w: number; h: number };

export class PixelRoom {
  W = 0;
  H = 0;
  hover = -1;
  dither = false;
  /** How the room is lit without a traced field: smooth light, or light in
   * a few crisp bands with hard-edged sun through the windows. */
  lighting: "smooth" | "stepped" | "layer" = "smooth";
  /** With `layer` lighting: the canvases a scene lays over the room itself,
   * so the people in it are lit too. Without them the room composites its
   * own light. */
  layers?: { light: CanvasRenderingContext2D; add: CanvasRenderingContext2D; glow: CanvasRenderingContext2D };
  private ownLayers?: PixelRoom["layers"];
  props: Prop[] = [];
  private col = new Uint32Array(0);
  private ids = new Int16Array(0);
  private glow = new Uint8Array(0);
  private img?: ImageData;
  private emission?: ImageData;
  private ctx: CanvasRenderingContext2D;
  private p!: RoomParams;
  private P!: Palette;
  /** The letters of the fit being drawn, read before the shared table. */
  private ink?: Record<string, number>;
  private prog = new Map<number, number>();
  private turn = new Map<number, number>();
  private cur = -1;
  private clock = 0;
  private clocked = false;
  /** Reading the time marks the painting as one that moves by itself. */
  private get t() {
    this.clocked = true;
    return this.clock;
  }
  /** Set when something the room draws has changed outside it. */
  stale = true;
  private animated = false;
  private paintedAt = 0;
  private paintedHour = -99;
  private glowBase = new Uint8Array(0);
  private lights: Light[] = [];
  private fires: { x: number; y: number; w: number; h: number; lit: boolean }[] = [];
  /** Dynamic lights, flames, and smoke injected by the live scene. */
  extraLights: { x: number; y: number; c: number; rad: number; k: number; phase: number }[] = [];
  extraFires: { x: number; y: number; w: number; h: number; lit: boolean }[] = [];
  smokeLevel = 0;
  private flames: { x: number; y: number }[] = [];
  private beams: { x0: number; x1: number; top: number; floor: number; len: number; skew: number; k: number; c: number; sill?: number; style?: number }[] = [];
  private mask = new Uint8Array(0);
  /** Each column's back-wall row, -1 for a column with no floor. */
  private top: number[] = [];
  private smoke: { x: number; y: number }[] = [];
  private zz: { x: number; y: number }[] = [];
  private notes: { x: number; y: number }[] = [];
  private birds: { x: number; y: number; seed: number; singing: boolean }[] = [];
  private worn = new Float32Array(0);
  private walls: Hit[] = [];
  private tiles = new Map<number, Hit>();
  private debris: Debris[] = [];

  /** Standing pieces lifted out of each finished frame onto their own sheet,
   * for a scene that has people to pass behind them. */
  cutouts: Cutout[] = [];
  /** People without a bed, asleep on a pallet on the floor, by room tile. */
  floorSleepers: { x: number; y: number }[] = [];
  /** Where the head of a sleeper lies on the room's canvas: the k-th in a
   * piece, front first, or on a floor pallet at a tile. The scene draws the
   * head there; the room draws the rest of them under the covers. */
  pillow(at: { propId: number; k: number } | { x: number; y: number }) {
    if ("x" in at) return { x: S + at.x * T + 2, y: this.oy + at.y * T + 9 };
    const q = this.props[at.propId], X = S + q.x * T, Y = this.oy + q.y * T, PD = q.d * T;
    if (q.kind === "bed" && q.d > 1) return { x: X + (q.w > 2 ? 14 + at.k * 20 : 16), y: Y + 5, upright: true };
    if (q.kind === "bed") return { x: X + 10 + at.k, y: Y + PD - 12 - at.k * 4 };
    if (q.kind === "boxbed") return { x: X + 7, y: Y - 3 };
    return { x: X + 5, y: Y + PD - 8 };
  }
  private sheet?: { ctx: CanvasRenderingContext2D; img: ImageData };

  constructor(canvas: HTMLCanvasElement, sheet?: HTMLCanvasElement) {
    // Written from pixels every repaint and read back as textures: kept off the GPU,
    // where WebKit would copy each one back before the upload.
    this.ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    if (sheet) this.sheet = { ctx: sheet.getContext("2d", { willReadFrequently: true })!, img: new ImageData(1, 1) };
  }
  /** Where a cut-out sits on the room's canvas now. */
  cutoutAt(c: Cutout) {
    const q = this.props[c.id];
    return { x: S + q.x * T - 8, y: this.oy + (q.y + Math.max(1, q.d)) * T + 2 - c.h };
  }
  private layCutouts() {
    if (!this.sheet) return;
    let x = 0, y = 0, row = 0;
    this.cutouts = [];
    for (const q of this.props) {
      if (q.wall || LOW.includes(q.kind)) continue;
      // Stages stay on the room canvas so actors standing up on the deck draw in front of the curtains.
      if (q.kind === "altar" && (this.plan?.rooms[q.room ?? 0] ?? this.p).styles.altar?.startsWith("stage-")) continue;
      const w = q.w * T + 16, h = Math.max(1, q.d) * T + 52;
      if (x + w > 512) (x = 0), (y += row), (row = 0);
      this.cutouts.push({ id: q.id, ax: x, ay: y, w, h });
      x += w;
      row = Math.max(row, h);
    }
    const c = this.sheet.ctx.canvas;
    c.width = 512;
    c.height = Math.max(1, y + row);
    this.sheet.img = this.sheet.ctx.createImageData(c.width, c.height);
  }
  private cut() {
    if (!this.sheet) return;
    const { W, H, ids } = this, src = this.img!.data, out = this.sheet.img, dst = out.data;
    dst.fill(0);
    for (const c of this.cutouts) {
      if (this.props[c.id].wrecked || this.props[c.id].external || this.props[c.id].hidden) continue;
      const at = this.cutoutAt(c);
      for (let j = 0; j < c.h; j++) {
        const y = at.y + j;
        if (y < 0 || y >= H) continue;
        for (let i = 0; i < c.w; i++) {
          const x = at.x + i;
          if (x < 0 || x >= W || ids[y * W + x] !== c.id) continue;
          const o = (y * W + x) * 4, n = ((c.ay + j) * out.width + c.ax + i) * 4;
          dst[n] = src[o];
          dst[n + 1] = src[o + 1];
          dst[n + 2] = src[o + 2];
          dst[n + 3] = 255;
        }
      }
    }
    this.sheet.ctx.putImageData(out, 0, 0);
  }
  private get oy() {
    return CAP + WH;
  }

  /** Rooms laid out on one grid; a single room is a plan of one. */
  private plan!: RoomPlan;
  private palettes: Palette[] = [];
  private main!: { p: RoomParams; P: Palette };
  /** Draw as the room a piece or a cell belongs to: its colours and its finish. */
  private inRoom(i = 0) {
    const r = this.plan.rooms[i] ?? this.main.p;
    r.hour = this.main.p.hour;
    this.p = r;
    this.P = this.palettes[i] ?? this.main.P;
  }
  private outOfRoom() {
    this.p = this.main.p;
    this.P = this.main.P;
  }

  set(p: RoomParams, props: Prop[], plan?: RoomPlan) {
    this.p = p;
    this.P = palette(p);
    this.main = { p, P: this.P };
    if (!plan) {
      const mask = roomMask(p);
      plan = { w: p.w, d: p.d, mask, cells: new Int16Array(p.w * p.d).map((_, i) => (mask[i] ? 0 : -1)), rooms: [p], entrance: [p.entrance ?? -1, p.d - 1], doorways: [] };
    }
    this.plan = plan;
    this.palettes = plan.rooms.map((r) => (r === p ? this.P : palette(r)));
    const keep = this.props.length === props.length && this.props.every((q, i) => q.kind === props[i].kind);
    this.props = props;
    if (!keep) {
      this.prog = new Map(props.map((q) => [q.id, q.on ? 1 : 0]));
      this.repair();
    }
    this.mask = plan.mask;
    this.worn = wornTiles({ ...p, entrance: plan.entrance[0] >= 0 ? plan.entrance[0] : undefined }, props, plan.mask);
    this.top = Array.from({ length: p.w }, (_, x) => {
      for (let y = 0; y < p.d; y++) if (this.mask[y * p.w + x]) return y;
      return -1;
    });
    this.W = p.w * T + 2 * S;
    this.H = CAP + WH + p.d * T + S;
    const n = this.W * this.H;
    this.col = new Uint32Array(n);
    this.ids = new Int16Array(n);
    this.glow = new Uint8Array(n);
    this.glowBase = new Uint8Array(n);
    this.stale = true;
    this.ctx.canvas.width = this.W;
    this.ctx.canvas.height = this.H;
    this.img = this.ctx.createImageData(this.W, this.H);
    this.emission = undefined;
    this.layCutouts();
  }

  pick(x: number, y: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return -1;
    for (let r = 0; r < 3; r++)
      for (const [dx, dy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
        const xx = x + dx, yy = y + dy;
        if (xx < 0 || yy < 0 || xx >= this.W || yy >= this.H) continue;
        const id = this.ids[yy * this.W + xx];
        if (id >= 0 && this.props[id].kind !== "rug") return id;
      }
    return -1;
  }

  repair() {
    this.stale = true;
    this.walls = [];
    this.tiles.clear();
    this.debris = [];
    for (const q of this.props) q.broken = false;
  }

  /** Hammer blow at canvas pixel (x, y). Returns what changed so the caller
   * knows whether the traced light needs rebuilding. */
  hit(x: number, y: number): "prop" | "wall" | "floor" | undefined {
    this.stale = true;
    const { P, oy } = this;
    const hung = ["tapestry", "pegs", "plates", "map"];
    let q: Prop | undefined = this.props[this.pick(x, y)];
    if (q && hung.includes(q.kind)) q = undefined;
    const fw = this.p.w * T, u = Math.floor(x - S);
    if (q) {
      if ((q.kind === "lamp" || q.kind === "lantern" || q.kind === "window") && !q.broken) {
        q.broken = true;
        q.on = q.kind === "window";
        const floor = q.kind === "lamp" ? oy + (q.y + q.d) * T - 4 : oy + 3;
        this.spray(x, y, 26, [0xe4f4ff, 0xb8d8ec, 0x8fb4cc, P.brass[4]], floor, 70);
        return "prop";
      }
      this.spray(x, y, 3, [P.wood[3], P.wood[2]], y + 4, 30);
      return;
    }
    if (u < 0 || u >= fw) return;
    const cx = Math.floor(u / T), ty = this.top[cx], base = oy + ty * T;
    if (ty >= 0 && y >= base - WH && y < base) {
      const v = base - 1 - Math.floor(y);
      const near = this.walls.find((h) => h.base === base && Math.hypot(h.u - u, h.v - v) < 8);
      if (near) near.hits++;
      else this.walls.push({ u, v, hits: 1, seed: (Math.random() * 1e6) | 0, base });
      this.spray(x, y, 10, [P.wall[3], P.wall[4], P.wall[2], P.stone[3]], base + 2 + Math.random() * 6, 45);
      return "wall";
    }
    const cy = Math.floor((y - oy) / T);
    if (y >= oy && cy < this.p.d && this.mask[cy * this.p.w + cx]) {
      const v = Math.floor(y) - oy, key = (u >> 3) + (v >> 3) * 1024;
      const t = this.tiles.get(key) ?? { u, v, hits: 0, seed: (Math.random() * 1e6) | 0, base: 0 };
      t.hits++;
      this.tiles.set(key, t);
      this.spray(x, y, 3 + t.hits * 2, [P.floor[4], P.floor[3], P.floor[2]], y + 1, 22);
      return "floor";
    }
  }

  /** Back-wall voxels the hammer has knocked through, as x + z * 4096. */
  holes() {
    const out = new Set<number>();
    for (const h of this.walls) {
      if (h.hits < 3) continue;
      const r = (h.hits - 2) * 3;
      for (let dv = -r; dv <= r; dv++)
        for (let du = -r; du <= r; du++)
          if (du * du + dv * dv <= r * r) out.add(1 + ((h.u + du) >> 1) + (1 + ((h.v + dv) >> 1)) * 4096);
    }
    return out;
  }

  private spray(x: number, y: number, n: number, cols: number[], floor: number, speed: number) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.1 + Math.random() * 0.8);
      this.debris.push({
        x, y, vx: Math.cos(a) * speed * (0.3 + Math.random()), vy: Math.sin(a) * speed * (0.5 + Math.random()),
        c: cols[i % cols.length], floor: floor + Math.random() * 5, rest: false,
      });
    }
    if (this.debris.length > 900) this.debris.splice(0, this.debris.length - 900);
  }

  frame(dt: number, field?: LightField) {
    if (!this.img) return;
    this.clock += dt;
    // A sleeper's breath, a plant, a cat: what the painting animates moves eight times a second.
    let moved = this.stale || (this.animated && this.clock - this.paintedAt >= 1 / 8) || Math.abs(this.p.hour - this.paintedHour) > 1 / 60;
    for (const q of this.props) {
      const cur = this.prog.get(q.id) ?? 0, to = q.on ? 1 : 0;
      if (cur !== to) moved = true;
      this.prog.set(q.id, cur + Math.sign(to - cur) * Math.min(Math.abs(to - cur), dt * 3.2));
      if (q.on && (q.kind === "spinwheel" || q.kind === "throw")) {
        this.turn.set(q.id, (this.turn.get(q.id) ?? 0) + dt * 5);
        moved = true;
      }
    }
    for (const d of this.debris) {
      if (d.rest) continue;
      moved = true;
      d.vy += 320 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.y >= d.floor) {
        d.y = d.floor;
        if (d.vy > 50) (d.vy *= -0.3), (d.vx *= 0.5);
        else d.rest = true;
      }
    }
    // Flames, motes and light are drawn over the painting each frame. The painting
    // is kept until something in it changes, and the flames' glow marks wiped back.
    if (moved) {
      this.clocked = false;
      this.paint();
      this.animated = this.clocked;
      this.stale = false;
      this.paintedAt = this.clock;
      this.paintedHour = this.p.hour;
      this.glowBase.set(this.glow);
    } else this.glow.set(this.glowBase);
    if (!field && this.lighting === "layer") {
      this.albedo();
      this.outline();
      this.particles(true);
      this.ctx.putImageData(this.img, 0, 0);
      this.cut();
      this.lightLayer();
      return;
    }
    const stepped = !field && this.lighting === "stepped";
    if (stepped) this.stepped();
    else if (field) this.traced(field);
    else this.shade();
    this.outline();
    if (!stepped) this.grade();
    this.particles(!field);
    this.ctx.putImageData(this.img, 0, 0);
    this.cut();
  }

  private s(x: number, y: number, c: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    const i = y * this.W + x;
    this.col[i] = c;
    this.ids[i] = this.cur;
    this.glow[i] = 0;
  }
  private g(x: number, y: number, c: number) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    const i = y * this.W + x;
    this.col[i] = c;
    this.ids[i] = this.cur;
    this.glow[i] = 1;
  }
  private r(x: number, y: number, w: number, h: number, c: number | ((i: number, j: number) => number)) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) this.s(x + i, y + j, typeof c === "number" ? c : c(i, j));
  }
  /** An oval of shade on the floor under a piece: a dark core and a lighter
   * rim, stepped, with a dithered edge between. */
  private contact(cx: number, cy: number, rx: number, ry: number) {
    for (let j = Math.floor(-ry - 1); j <= ry + 1; j++)
      for (let i = Math.floor(-rx - 1); i <= rx + 1; i++) {
        const x = Math.round(cx + i), y = Math.round(cy + j);
        if (x < 0 || y < 0 || x >= this.W || y >= this.H) continue;
        const e = (i * i) / (rx * rx) + (j * j) / (ry * ry), th = BAYER[(y & 3) * 4 + (x & 3)];
        if (e > 1 + th * 0.3) continue;
        const n = y * this.W + x;
        this.col[n] = scale(this.col[n], e < 0.45 + th * 0.2 ? 0.62 : 0.8);
      }
  }
  private dim(x: number, y: number, w: number, h: number, k: number) {
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const xx = (x + i) | 0, yy = (y + j) | 0;
        if (xx < 0 || yy < 0 || xx >= this.W || yy >= this.H) continue;
        const n = yy * this.W + xx;
        this.col[n] = scale(this.col[n], k);
      }
  }
  /** Oblique box: footprint (x, y, w, d) on the floor raised h px. */
  private box(x: number, y: number, w: number, d: number, h: number, top: number[], front: number[]) {
    this.r(x, y - h, w, d, (i, j) => (j === 0 ? top[5] : i === 0 ? top[4] : top[3]));
    this.r(x, y + d - h, w, h, (_i, j) => (j === 0 ? front[3] : j === h - 1 ? front[1] : front[2]));
  }
  private vase(cx: number, base: number, h: number, rad: (t: number) => number, R: number[], mouth = true) {
    for (let j = 0; j < h; j++) {
      const n = Math.max(0, Math.round(rad(j / Math.max(1, h - 1))));
      // Lit from the upper left: a band down the left third, the belly
      // darkening toward the foot, one bright point where the light lands.
      const tj = j / Math.max(1, h - 1);
      for (let i = -n; i <= n; i++) {
        const k = (i + n + 0.5) / (2 * n + 1) + (tj < 0.25 ? 0.12 : 0) - (tj > 0.7 ? 0.1 : 0);
        let c = R[k < 0.22 ? 4 : k < 0.5 ? 3 : k < 0.8 ? 2 : 1];
        if (n > 1 && i === -Math.round(n * 0.45) && Math.abs(tj - 0.6) < 0.08) c = R[5];
        if (n > 1 && i === n && tj > 0.3 && tj < 0.8) c = mix(c, R[3], 0.4);
        this.s(cx + i, base - j, c);
      }
      if (j === h - 1) {
        for (let i = -n; i <= n; i++) this.s(cx + i, base - j, R[5]);
        if (mouth && n > 1) for (let i = -n + 1; i < n; i++) this.s(cx + i, base - j + 1, R[0]);
      }
    }
  }
  /** A sprite widened to `w` px by repeating its middle columns: a long board from a table. */
  private stretch(name: string, w: number, edge = 12) {
    const rows = SPRITES[name] ?? FIT_GRIDS[name], key = `${name}@${w}`;
    if (rows[0].length === w) return name;
    if (WIDE.has(key)) return key;
    const mid = rows[0].length - edge * 2;
    WIDE.set(key, rows.map((row) => {
      let out = row.slice(0, edge);
      for (let i = 0; i < w - edge * 2; i++) out += row[edge + (i % mid)];
      return out + row.slice(-edge);
    }));
    return key;
  }
  /** A barrel lying on the stillage, seen end-on: staves lit from the upper
   * left, an iron hoop, the strength chalked on the head, a brass tap. */
  private caskEnd(cx: number, cy: number, rr: number, seed: number, tap: boolean) {
    const { P } = this, W = P.wood;
    // End grain reads paler than the staves' sides.
    const H = W.map((c, i) => mix(c, P.straw[i], 0.35));
    for (let j = -rr; j <= rr; j++)
      for (let i = -rr; i <= rr; i++) {
        const d = Math.hypot(i, j);
        if (d > rr + 0.35) continue;
        let c: number;
        if (d > rr - 0.65) c = W[0];
        else if (d > rr - 1.8) c = i + j < -rr * 0.9 ? P.iron[3] : P.iron[1];
        else {
          const seam = (i + rr) % 4 === 0;
          const lit = i + j < -rr * 0.4 ? 1 : i + j > rr * 0.5 ? -1 : 0;
          c = seam ? H[1] : H[Math.max(1, Math.min(5, 3 + lit - (((i + rr) >> 2) & 1)))];
        }
        this.s(cx + i, cy + j, c);
      }
    // The strength in chalk: X, XX or XXX.
    const xs = 1 + (seed % 3);
    for (let k = 0; k < xs; k++) {
      const x = cx - (xs * 4 - 1) / 2 + k * 4, y = cy - rr + 3;
      for (const [dx, dy] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) this.s(x + dx, y + dy, P.linen[5]);
    }
    if (!tap) return;
    this.r(cx - 2, cy + 2, 5, 1, (i) => P.brass[i === 0 ? 5 : i === 4 ? 2 : 4]);
    this.r(cx, cy + 3, 2, 3, (i, j) => P.brass[j === 2 ? 2 : i ? 2 : 4]);
  }
  /** A drinking pot standing on its base: 0 pewter, 1 stoneware, 2 a leather jack. */
  private mug(x: number, base: number, kind: number) {
    const { P } = this;
    const R = kind === 0 ? [0x2a2c34, 0x4e535e, 0x7a808a, 0x9ea4ac, 0xc4c8cc, 0xe8eaea] : kind === 1 ? P.pale : P.fur.map((c) => scale(c, 0.55));
    const h = kind === 2 ? 7 : 6, w = kind === 2 ? 5 : 4;
    this.r(x, base - h, w, h, (i, j) => (j === 0 ? R[5] : j === h - 1 ? R[1] : i === 0 ? R[4] : i === w - 1 ? R[1] : i === 1 ? R[3] : R[2]));
    if (kind === 0) this.r(x, base - h - 1, w - 1, 1, R[4]);
    this.r(x + w, base - h + 1, 1, 1, R[2]);
    this.r(x + w + 1, base - h + 2, 1, 2, R[1]);
    this.r(x + w, base - h + 4, 1, 1, R[2]);
  }
  /** A stoneware jug with a handle, mottled brown above as salt glaze fires. */
  private jug(cx: number, base: number) {
    const { P } = this;
    const R = P.clay.map((c, i) => mix(c, 0x5a3a22, 0.35 - i * 0.03));
    this.vase(cx, base, 9, (t) => 3.2 - Math.abs(t - 0.35) * 3 + (t > 0.85 ? 0.6 : 0), R);
    this.r(cx + 3, base - 7, 1, 1, R[2]);
    this.r(cx + 4, base - 6, 1, 3, R[1]);
    this.r(cx + 3, base - 3, 1, 1, R[2]);
  }
  /** A tallow candle in a pricket dish, lit. */
  private candle(x: number, base: number, seed: number) {
    if (this.props[this.cur]?.snuffed) return;
    const { P } = this;
    this.r(x - 2, base, 5, 1, P.brass[3]);
    this.s(x - 2, base, P.brass[5]);
    this.r(x, base - 5, 2, 5, (i, j) => (j === 0 ? P.linen[5] : i ? P.linen[3] : P.linen[4]));
    this.s(x + 1, base - 4, P.linen[5]);
    this.flames.push({ x, y: base - 7 });
    this.lights.push({ x, y: base - 7, c: 0xffb860, rad: 46, k: 1.15, phase: seed % 80 });
  }
  private bolt(x: number, base: number, h: number, dye: number[]) {
    const { wood, straw } = this.P;
    this.r(x, base - h, 4, h, (i, j) => !j ? wood[5] : j === 3 ? straw[i ? 4 : 2] : dye[[2, 4, 3, 1][i]]);
    this.s(x + 1, base - h, wood[1]);
  }
  private hangingCloth(x: number, y: number, w: number, h: number, dye: number[], print: number) {
    const { linen, straw } = this.P;
    for (let i = 0; i < w; i++) {
      const fold = (i + print) % 5, end = h - (fold === 0 ? 1 : 0);
      for (let j = 0; j < end; j++) {
        const hem = end - j, k = fold === 0 || i === w - 1 ? 1 : fold === 1 ? 4 : i === 0 ? 2 : 3;
        const u = (i + ((j >> 2) & 1) * 3) % 6, v = j % 4;
        const resist = print === 1 ? (i % 3 === 1 && v === 1) : print === 2 ? Math.abs(3 - u) + Math.abs(2 - v) === 2 : false;
        const c = hem === 2 ? straw[k + 1] : hem === 3 ? linen[k + 1] : resist && hem > 4 && j > 1 ? linen[k] : dye[k];
        this.s(x + i, y + j, !j ? dye[5] : hem === 1 ? dye[0] : c);
      }
    }
  }
  /** Small wares on a shelf at `base`, `w` px long, in the line a shop deals in. */
  private wares(style: string, x0: number, base: number, w: number, seed: number) {
    const { P } = this, W = P.wood;
    for (let x = x0 + 1; x < x0 + w - 3; ) {
      const k = hash(x, base, seed);
      switch (style) {
        case "bread": {
          const oven = shopFixture(this.p.styles), left = x0 + w - x;
          if (oven === "oven" && left >= SPRITES.loaf[0].length && k < 0.72) {
            this.sprite("loaf", x, base - SPRITES.loaf.length);
            x += SPRITES.loaf[0].length + 1;
          } else {
            const flat = oven === "tannur" || oven === "metate", R = oven === "steamer" ? P.linen : P.straw;
            const bw = Math.min(left, flat ? 7 : 5), h = flat ? 2 : 4;
            for (let j = 0; j < h; j++) {
              const inset = j && j < h - 1 ? 0 : 1;
              this.r(x + inset, base - h + j, bw - inset * 2, 1, (i) => R[j === h - 1 ? 1 : !j || !i ? 5 : i === bw - 1 ? 2 : 3]);
            }
            if (flat && k < 0.6) this.r(x + 1, base - 3, bw - 3, 1, R[4]);
            x += bw + 1 + (k < 0.25 ? 2 : 0);
          }
          break;
        }
        case "pots": {
          const h = 4 + Math.floor(k * 4), R = k < 0.5 ? P.clay : k < 0.75 ? P.pale : P.acc;
          this.vase(x + 2, base - 1, h, (t) => 2 - Math.abs(t - 0.4) * 1.6 + (t > 0.85 ? 0.4 : 0), R);
          x += 5;
          break;
        }
        case "cloth": {
          const R = k < 0.34 ? vatDye(this.p, seed) : k < 0.6 ? P.linen : k < 0.8 ? P.acc : P.dye[1];
          const left = x0 + w - x;
          if (k < 0.25 || left < 6) {
            this.bolt(x, base, 6 + ((x + seed) % 3), R);
            x += 5;
          } else {
            const width = Math.min(8, left), count = k > 0.72 ? 2 : 3;
            for (let n = 0; n < count; n++) {
              const c = n === 1 ? P.dye[(x + seed) % 3] : R;
              const tuck = n === 2 ? 1 : 0;
              this.r(x + tuck, base - 3 - 3 * n, width - tuck, 3, (i, j) =>
                i === width - tuck - 1 ? c[1] : i === 2 && k > 0.42 ? P.straw[5 - j] : c[!j ? 5 : j === 2 ? 1 : i ? 3 : 4]);
            }
            x += width + 1;
          }
          break;
        }
        case "tobacco": {
          if (k < 0.45) {
            // A lidded tin or jar of cut leaf.
            const R = k < 0.2 ? P.brass : P.clay;
            this.r(x, base - 5, 4, 5, (i, j) => (j === 0 ? R[5] : j === 1 ? R[1] : i === 0 ? R[4] : R[3]));
            x += 5;
          } else if (k < 0.8) {
            // A rope of twisted dark leaf.
            this.r(x, base - 2, 6, 2, (i, j) => ((i + j) % 2 ? 0x5a3418 : 0x7a4a22));
            x += 7;
          } else {
            // Clay pipes laid one above another.
            for (let l = 0; l < 3; l++) {
              this.r(x, base - 1 - l * 2, 6, 1, 0xeee8da);
              this.s(x + 5, base - 2 - l * 2, 0xd8d0c0);
            }
            x += 7;
          }
          break;
        }
        case "leather": {
          this.r(x, base - 3, 3, 3, (i, j) => (j === 0 ? 0x8a5a32 : i === 2 ? 0x3a2414 : 0x6a4224));
          this.r(x + 3, base - 2, 2, 2, 0x4a2c18);
          this.r(x + 6, base - 6, 2, 6, (i) => (i ? 0x4a2c18 : 0x7a4e2a));
          x += 9;
          break;
        }
        case "apothecary": {
          const R = k < 0.6 ? [0x1a2a5a, 0x2a4a8a, 0x5a7ab8, 0xc8d4e4, 0xe8eef4, 0xffffff] : P.clay;
          this.r(x, base - 6, 4, 6, (i, j) => (j === 0 ? R[4] : j === 2 || j === 3 ? (k < 0.6 ? 0xe8e0c8 : R[4]) : i === 0 ? R[3] : R[2]));
          this.r(x + 1, base - 7, 2, 1, R[1]);
          x += 5;
          break;
        }
        case "tea": {
          this.r(x, base - 6, 7, 6, (i, j) => (j === 0 ? W[5] : i === 0 || i === 6 ? W[2] : j === 3 && i > 1 && i < 5 ? 0xb8302a : W[3]));
          x += 8;
          break;
        }
        case "books": {
          const n = 2 + Math.floor(k * 3);
          for (let b = 0; b < n; b++) {
            const h = 5 + ((x + b) % 3), c = [0x6a2a1e, 0x2a4a3a, 0x5a3a24, 0x2a2a4a, 0x8a6a3a][Math.floor(hash(x + b, base, seed) * 5)];
            this.r(x + b * 2, base - h, 2, h, (i, j) => (j === 1 ? P.brass[4] : i ? scale(c, 0.8) : c));
          }
          x += n * 2 + 1;
          break;
        }
        case "fine": {
          const R = k < 0.5 ? [0x1a0808, 0x4a1010, 0x8a1c18, 0xb02a20, 0xd04a30, 0xe87050] : [0x060404, 0x141010, 0x22201c, 0x34302a, 0x4a443c, 0x6a6458];
          this.r(x, base - 3, 5, 3, (i, j) => (j === 0 ? R[4] : i === 4 ? R[1] : R[2]));
          this.s(x + 2, base - 2, P.brass[5]);
          x += 6;
          break;
        }
        default: {
          if (k < 0.33) this.r(x, base - 5, 5, 5, (i, j) => (j === 0 ? P.straw[5] : i === 4 ? P.straw[1] : P.straw[3]));
          else if (k < 0.66) this.vase(x + 2, base - 1, 5, (t) => 2.2 - Math.abs(t - 0.4) * 1.5, P.clay);
          else this.r(x, base - 4, 5, 4, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[2]));
          x += 6;
        }
      }
    }
  }
  /** A woven mat on the floor, `h` rows deep, its bottom at `base`. */
  private mat(X: number, base: number, PW: number, h: number, seed: number) {
    const S = this.P.straw;
    this.r(X + 1, base - h, PW - 2, h, (i, j) => (j === 0 || j === h - 1 || i === 0 || i === PW - 3 ? S[1] : (i + j * 2 + seed) % 6 < 3 ? S[3] : S[2]));
  }
  /** Where trade is done off the floor: the stock in jars and baskets against
   * the wall, heaped with the goods, rather than on shelves. */
  private groundStock(style: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this;
    const heap = { bread: [0xe0a860, 0x9a5a28], cloth: [P.dye[0][3], P.dye[1][3]], pots: [P.clay[4], P.clay[2]], tools: [P.iron[4], P.iron[2]] }[style] ?? [0xc8a040, 0x6a8a3a];
    for (let k = 0; k < PW / 11; k++) {
      const cx = X + 6 + k * 11;
      if (hash(k, 5, seed) < 0.5) this.vase(cx, base, 12, (t) => 4.4 - Math.abs(t - 0.45) * 4, P.clay);
      else {
        this.r(cx - 4, base - 8, 9, 8, (i, j) => (j === 0 ? P.straw[5] : (i + j) % 2 ? P.straw[2] : P.straw[3]));
        for (let i = -3; i <= 3; i++) this.s(cx + i, base - 9 - (Math.abs(i) < 2 ? 1 : 0), heap[(i + k) & 1]);
      }
    }
  }
  /** Goods laid out on a mat on the floor, by trade. */
  private groundDisplay(style: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this;
    this.mat(X, base, PW, 7, seed);
    if (style === "bread") return this.wares(style, X + 2, base - 2, PW - 4, seed);
    for (let k = 0; k < Math.floor((PW - 6) / 6); k++) {
      const cx = X + 5 + k * 6, cy = base - 4 + (k % 2);
      if (style === "cloth" || style === "leather") this.r(cx - 2, cy - 2, 5, 3, (_i, j) => (j === 0 ? P.dye[k % 3][4] : P.dye[k % 3][2]));
      else if (style === "pots") this.vase(cx, cy + 2, 5, (t) => 2.4 - Math.abs(t - 0.4) * 2, P.clay);
      else if (style === "tools") this.r(cx - 2, cy - 1, 5, 2, (i) => (i === 0 ? P.iron[2] : P.iron[4]));
      else for (let a = 0; a < 6; a++) this.s(cx - 1 + (a % 3), cy - 1 + (a >> 1) % 2, [0xc8a040, 0x8a3a2a, 0x6a8a3a][(a + k) % 3]);
    }
  }
  /** What stands against a shop's back wall: shelves of its wares, or the rack, rail or casks its trade keeps. */
  private stock(style: string, X: number, base: number, PW: number, seed: number, open = 0) {
    const { P } = this, W = P.wood;
    if (style === "ledgers") {
      // Glazed cases of ledgers, their spines in calf and cloth.
      this.r(X + 1, base - 40, PW - 2, 40, (i, j) => (i === 0 || i === PW - 3 || j === 0 || j === 39 ? W[1] : (j - 1) % 10 === 9 ? W[3] : 0x2a1e18));
      for (let sh = 0; sh < 3; sh++)
        for (let x = X + 2; x < X + PW - 3; x += 2) {
          const h = 7 + ((x + sh + seed) % 3), c = [0x6a2a1e, 0x2a4a3a, 0x5a3a24, 0x2a2a4a, 0x8a6a3a][(x * 7 + sh + seed) % 5];
          this.r(x, base - 30 + sh * 10 - h + 9, 2, h, (i, j) => (j === 1 ? P.brass[4] : i ? scale(c, 0.8) : c));
        }
      for (let j = 1; j < 30; j++) for (let i = 1; i < PW - 3; i++) if ((i + j * 2) % 23 === 0) this.s(X + 1 + i, base - 40 + j, 0xe8f0f4);
      return;
    }
    if (style === "drink") {
      for (let k = 0; k < PW / 16; k++) this.caskEnd(X + 8 + k * 16, base - 8, 7, seed + k, true);
      this.r(X + 1, base - 2, PW - 2, 2, W[2]);
      return;
    }
    if (style === "meat" || style === "candles" || style === "tools") {
      // A rail or pegboard on the wall, hung with the trade's goods.
      const ry = base - 40;
      if (style === "tools") this.r(X + 1, ry - 2, PW - 2, 26, (i, j) => (i === 0 || i === PW - 3 || j === 25 ? W[1] : j === 0 ? W[5] : (i + j) % 5 === 0 ? W[3] : W[4]));
      this.r(X, ry, PW, 2, (_i, j) => (j ? W[1] : W[4]));
      for (let x = X + 3; x < X + PW - 3; x += 6) {
        const k = hash(x, 1, seed);
        this.s(x, ry + 2, P.iron[2]);
        if (style === "meat") {
          if (k < 0.5) this.vase(x, ry + 14, 10, (t) => 3.2 - Math.abs(t - 0.35) * 3.4, [0x3a0e0a, 0x6a1a12, 0x9a3020, 0xb8503a, 0xd8806a, 0xf0c0b0]);
          else for (let j = 0; j < 12; j++) this.r(x - 1 + (j % 4 < 2 ? 0 : 1), ry + 3 + j, 2, 1, j % 4 === 3 ? 0x3a1a10 : 0x8a3020);
          this.r(x - 1, ry + 3, 2, 1, 0xf0e8d8);
        } else if (style === "candles") {
          for (let c = -1; c <= 1; c++) this.g(x + c * 2, ry + 3, P.linen[5]), this.r(x + c * 2, ry + 4, 1, 9 + (c & 1) * 2, P.linen[c === -1 ? 5 : 4]);
          this.r(x - 2, ry + 3, 5, 1, P.straw[2]);
        } else {
          if (k < 0.33) { this.r(x, ry + 3, 1, 12, W[1]); this.r(x - 2, ry + 3, 5, 3, (i, j) => (j === 0 ? P.iron[5] : i === 0 ? P.iron[4] : P.iron[2])); }
          else if (k < 0.66) { for (let a = 0; a < 10; a++) this.s(x + Math.round(Math.cos(a / 1.6) * 2.5), ry + 9 + Math.round(Math.sin(a / 1.6) * 3), a < 5 ? P.iron[5] : P.iron[3]); }
          else { this.r(x - 1, ry + 3, 1, 14, P.iron[4]); this.r(x + 1, ry + 3, 1, 14, P.iron[2]); this.r(x - 1, ry + 3, 3, 1, P.iron[5]); }
        }
      }
      if (style !== "tools") this.r(X + 1, base - 8, PW - 2, 8, (i, j) => (j === 0 ? W[4] : j === 7 || i === 0 || i === PW - 3 ? W[1] : W[2]));
      else for (let k = 0; k < 2; k++) this.vase(X + 8 + k * 16, base, 9, () => 4, W);
      return;
    }
    if (style === "timber") {
      for (let k = 0; k < 6; k++) {
        const x = X + 2 + k * 5;
        for (let j = 0; j < 30; j++) this.r(x + Math.floor(j / 6), base - 1 - j, 3, 1, W[(k % 3) + 2 - (j === 29 ? 1 : 0)]);
      }
      this.r(X + 2, base - 40, 12, 3, (_i, j) => (j === 0 ? P.iron[4] : P.iron[2]));
      this.r(X + 14, base - 40, 3, 3, W[3]);
      return;
    }
    if (style === "fish") {
      for (let x = X + 4; x < X + PW - 4; x += 7) {
        this.r(x, base - 38, 1, 1, W[1]);
        for (let j = 0; j < 8; j++) this.r(x - 1, base - 37 + j, 3 - (j > 5 ? 1 : 0), 1, j === 0 ? 0xc8b88a : 0x9a8a62);
      }
      this.r(X + 1, base - 9, PW - 2, 9, (i, j) => (j === 0 ? W[4] : j === 8 || i === 0 || i === PW - 3 ? W[1] : W[2]));
      for (let x = X + 3; x < X + PW - 6; x += 5) {
        this.r(x, base - 11, 4, 2, (i, j) => (j === 0 ? 0xd8e0e8 : i === 3 ? 0x5a6a7a : 0x9aa8b8));
        this.s(x, base - 11, 0x2a2a30);
      }
      return;
    }
    if (style === "tobacco" || style === "apothecary") {
      // The blends and simples kept in banks of drawers and weighed out by the ounce, jars on top.
      const y = base - SPRITES.drawers.length;
      this.sprite("drawers", X, y);
      // Pulled out: two drawers slid forward, the leaf in them seen from above.
      if (open > 0.5)
        for (const [c, row] of [[seed % 3, 1], [(seed + 1) % 3, 2]]) {
          const dx = X + 3 + c * 9, dy = y + 5 + row * 7;
          this.r(dx, dy, 8, 3, (i, j) => (i === 0 || i === 7 ? W[2] : j === 0 ? W[1] : FIXED.tob[2 + ((i + j + seed) % 3)]));
          this.r(dx, dy + 3, 8, 6, (i, j) => (j === 0 ? W[5] : j === 5 ? W[1] : i === 0 ? W[4] : i === 7 ? W[2] : j === 1 && i > 1 && i < 6 ? P.paper[5] : j === 3 && (i === 3 || i === 4) ? P.brass[5] : W[3]));
        }
      const jars = style === "apothecary" ? ["albarello", "phials", "albarello", "albarello"] : ["leafjar", "crock", "tin", "cigarbox", "leafjar", "crock"];
      for (let x = X + 3, k = seed; ; k++) {
        const name = jars[k % jars.length], w = SPRITES[name][0].length;
        if (x + w > X + 30) break;
        this.sprite(name, x, y + 3 - SPRITES[name].length, name === "crock" ? { clay: k % 2 ? P.stone : P.clay } : {});
        x += w + 1;
      }
      return;
    }
    // Shelves: a frame of posts and three boards, stocked.
    const cabinet = seed % 3 === 0, height = cabinet ? 27 : 38, top = base - height;
    this.r(X + 1, top, 2, height, (i) => W[i ? 2 : 4]);
    this.r(X + PW - 3, top, 2, height, (i) => W[i ? 1 : 3]);
    this.r(X + 3, top, PW - 6, height, (i, j) => mix(W[i % 7 ? 2 : 1], 0x140c08, 0.75 - (j % 12) * 0.04));
    if (cabinet) {
      const half = (PW >> 1) - 3;
      for (const x of [X + 3, X + (PW >> 1)]) {
        this.r(x, base - 13, half - 1, 12, (i, j) => W[j === 0 || !i ? 4 : j === 11 || i === half - 2 ? 1 : j === 2 || i === 2 ? 2 : 3]);
        this.r(x + (half >> 1) - 1, base - 9, 2, 2, (i, j) => P.brass[5 - i - 2 * j]);
      }
      this.jug(X + PW - 6, top - 2);
    }
    for (const sy of cabinet ? [base - 14] : [base - 26, base - 14, base - 2]) {
      this.r(X + 2, sy - 1, PW - 4, 3, (i, j) => W[!j ? 3 : j === 1 ? 5 : i % 9 ? 2 : 1]);
      this.wares(style, X + 3, sy, PW - 6, seed + sy);
    }
    this.r(X, top - 2, PW, 3, (_i, j) => W[[5, 3, 1][j]]);
    this.wares(style, X + 3, top - 2, PW - 10, seed);
  }
  /** A tobacconist's carved and painted figure on its plinth: the cigar-store
   * Indian of North America, holding out cigars and a hand of leaf, or the
   * Highlander taking snuff of British snuff shops. */
  private effigy(kind: string, cx: number, base: number) {
    const { P } = this, W = P.wood;
    this.r(cx - 6, base - 5, 13, 5, (i, j) => (j === 0 ? W[5] : j === 4 ? W[0] : i === 0 ? W[4] : i === 12 ? W[1] : j === 2 && i > 2 && i < 10 ? P.brass[3] : W[3]));
    const f = base - 5, eyes = (y: number) => { this.s(cx - 1, y, 0x1a1210); this.s(cx + 1, y, 0x1a1210); };
    if (kind === "highlander") {
      const skin = 0xe0a882, coat = (i: number) => (i === 0 ? 0xc84030 : i === 8 ? 0x7a1e18 : 0xa83228);
      for (const lx of [cx - 3, cx + 1]) {
        this.r(lx, f - 1, 3, 1, 0x1a1a1e);
        this.r(lx, f - 7, 2, 6, (i, j) => ((j >> 1) + i) % 2 ? 0xb03028 : 0xf0ece0);
      }
      this.r(cx - 4, f - 12, 9, 5, (i, j) => (i % 3 === 1 || j % 3 === 1 ? 0x9a2a24 : (i + j) % 2 ? 0x1e3a28 : 0x2a5a3a));
      this.r(cx - 1, f - 12, 3, 3, (_i, j) => (j === 0 ? 0x3a2a1a : 0xf0ece0));
      this.r(cx - 4, f - 20, 9, 8, coat);
      for (let j = 0; j < 8; j++) this.r(cx - 3 + j, f - 20 + j, 2, 1, j % 2 ? 0x9a2a24 : 0x2a5a3a);
      this.r(cx - 6, f - 19, 2, 7, (i) => coat(i ? 8 : 0));
      this.s(cx - 6, f - 12, skin);
      this.r(cx + 5, f - 19, 2, 4, (i) => coat(i ? 8 : 0));
      this.r(cx + 3, f - 16, 2, 1, skin);
      this.s(cx + 2, f - 16, P.brass[5]);
      this.r(cx - 2, f - 25, 5, 5, (i) => (i === 4 ? 0xc08868 : skin));
      eyes(f - 23);
      this.r(cx - 1, f - 21, 3, 1, 0x6a4024);
      this.r(cx - 2, f - 29, 5, 1, 0x1a1a22);
      this.r(cx - 3, f - 28, 7, 3, (i, j) => (j === 2 ? (i % 2 ? 0xb03028 : 0xf0ece0) : 0x1a1a22));
      this.r(cx + 3, f - 32, 1, 3, 0xf0ece0);
      return;
    }
    const skin = [0x6a3a24, 0x8a4e30, 0xa8643e], buck = [0x8a6438, 0xb08a58, 0xc8a470], red = [0x7a1e18, 0xa83228, 0xc84a36];
    for (const lx of [cx - 3, cx + 1]) {
      this.r(lx, f - 2, 3, 2, 0x6a4a2a);
      this.r(lx, f - 9, 2, 7, (i) => buck[i ? 1 : 2]);
    }
    for (let j = 0; j < 6; j++) { this.s(cx - 4, f - 8 + j, buck[0]); this.s(cx + 3, f - 8 + j, buck[0]); }
    this.r(cx - 4, f - 18, 9, 9, (i, j) => (j === 8 ? 0xd8b040 : j === 4 ? 0x3a2a1a : red[i === 0 ? 2 : i === 8 ? 0 : 1]));
    this.r(cx - 6, f - 17, 2, 6, (i) => skin[i ? 1 : 2]);
    this.r(cx - 7, f - 12, 3, 4, (i, j) => [0x7a4a22, 0x9a6430, 0x5a3416][(i + j) % 3]);
    this.r(cx + 5, f - 23, 2, 7, (i) => skin[i ? 0 : 1]);
    this.r(cx + 4, f - 26, 4, 3, (i, j) => (j === 1 && i === 1 ? 0xf0ece0 : (i + j) % 2 ? 0x5a3418 : 0x8a5228));
    this.r(cx - 2, f - 24, 5, 6, (i) => skin[i === 0 ? 2 : i === 4 ? 0 : 1]);
    eyes(f - 22);
    for (const hx of [cx - 3, cx + 3]) this.r(hx, f - 24, 1, 8, 0x1a1414);
    this.r(cx - 3, f - 25, 7, 1, 0xd8b040);
    for (let i = -3; i <= 3; i++) {
      const h = 5 - Math.floor(Math.abs(i) / 2) * 2;
      this.r(cx + i, f - 25 - h, 1, h, i % 2 ? 0xf0ece0 : 0xb03028);
      this.s(cx + i, f - 26 - h, 0x2a2a3a);
    }
  }
  /** What a trade lays out on its counter, left to right from `x0` to `x1`, standing at `sit`. */
  private counterGoods(style: string, x0: number, x1: number, sit: number, seed: number) {
    const { P } = this, W = P.wood;
    const items: Record<string, ((x: number) => number)[]> = {
      ...Object.fromEntries(Object.entries({ tobacco: ["scales", "board", "cigarbox", "pipecup"], apothecary: ["scales", "mortar", "phials", "albarello"] })
        .map(([trade, names]) => [trade, names.map((name) => (x: number) => {
          this.sprite(name, x, sit - SPRITES[name].length);
          return SPRITES[name][0].length;
        })])),
      books: [
        (x) => {
          [0x6a2a1e, 0x2a4a3a, 0x2a2a4a].forEach((c, k) => this.r(x + k, sit - 2 - k * 2, 8 - k, 2, (i, j) => (j === 0 ? scale(c, 1.3) : i === 0 ? P.paper[4] : c)));
          return 10;
        },
        (x) => {
          this.r(x, sit - 3, 10, 3, (i, j) => (i === 5 ? P.paper[1] : j === 0 ? P.paper[5] : (i % 5 > 0 && i % 5 < 4 && j === 1) ? P.paper[2] : P.paper[4]));
          return 11;
        },
      ],
      fine: [
        // A velvet tray of rings and a watch.
        (x) => {
          this.r(x, sit - 2, 11, 2, (_i, j) => (j === 0 ? 0x8a1c18 : 0x5a1010));
          for (let k = 0; k < 4; k++) this.s(x + 1 + k * 2, sit - 2, k % 2 ? P.brass[5] : 0xd8dce0);
          for (let j = 0; j < 3; j++) this.r(x + 9 - (j === 1 ? 1 : 0), sit - 4 + j, j === 1 ? 3 : 1, 1, P.brass[4]);
          return 12;
        },
      ],
      bread: [(x) => { this.wares(style, x, sit + 1, 14, seed); return 14; }],
      meat: [(x) => { this.r(x, sit - 3, 8, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[2])); this.r(x + 2, sit - 6, 4, 3, (i, j) => (j === 0 ? 0xf0e0d0 : i === 0 ? 0xd06a6a : 0xb0404a)); this.r(x + 6, sit - 5, 3, 2, P.iron[4]); return 10; }],
      cloth: [
        (x) => {
          const dyes = [P.linen, P.dye[1], vatDye(this.p, seed)];
          for (let i = 0; i < 3; i++) this.bolt(x + i * 4, sit, 6 + ((seed + i) % 3), dyes[i]);
          return 14;
        },
        (x) => {
          this.r(x, sit - 4, 9, 4, (i, j) => i === 6 ? P.straw[5 - j] : P.linen[!j ? 5 : j === 3 ? 1 : 3]);
          this.r(x + 10, sit - 2, 3, 1, P.iron[4]);
          this.s(x + 11, sit - 3, P.iron[3]);
          return 14;
        },
      ],
      leather: [(x) => { this.r(x, sit - 3, 6, 3, (i, j) => (j === 0 ? 0x8a5a32 : i === 5 ? 0x3a2414 : 0x6a4224)); this.r(x + 5, sit - 2, 3, 2, 0x4a2c18); return 9; }],
      pots: [(x) => { for (let k = 0; k < 3; k++) this.r(x + k, sit - 2 - k * 2, 8 - k * 2, 2, (i, j) => (j === 0 ? P.clay[5] : i === 0 ? P.clay[4] : P.clay[2])); return 9; }],
      fish: [(x) => { this.r(x, sit - 2, 10, 2, (_i, j) => (j === 0 ? W[5] : W[2])); this.r(x + 2, sit - 4, 6, 2, (_i, j) => (j === 0 ? 0xd8e0e8 : 0x9aa8b8)); this.s(x + 2, sit - 4, 0x2a2a30); return 11; }],
      tea: [(x) => { this.r(x, sit - 6, 5, 6, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : j === 3 ? 0xb8302a : W[3])); for (let k = 0; k < 2; k++) this.r(x + 7 + k * 4, sit - 2, 3, 2, (_i, j) => (j ? P.pale[3] : P.pale[5])); return 15; }],
      candles: [(x) => { for (let k = 0; k < 4; k++) this.r(x + k * 2, sit - 2, 2, 2, (i) => P.linen[i ? 4 : 5]); this.r(x, sit - 4, 8, 2, (i) => P.linen[i % 2 ? 4 : 5]); return 9; }],
      tools: [(x) => { this.r(x, sit - 3, 7, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[2])); for (let k = 0; k < 3; k++) this.s(x + 1 + k * 2, sit - 3, P.iron[4]); this.r(x + 8, sit - 2, 5, 1, W[3]); this.r(x + 12, sit - 4, 2, 3, P.iron[3]); return 15; }],
      timber: [(x) => { this.r(x, sit - 3, 8, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3])); this.r(x + 3, sit - 4, 2, 1, P.iron[4]); for (let k = 0; k < 3; k++) this.s(x + 9 + k, sit - 1 - (k % 2), P.straw[5]); return 13; }],
      drink: [(x) => { this.jug(x + 3, sit); this.mug(x + 7, sit, 1); return 14; }],
      oil: [(x) => { this.vase(x + 3, sit, 8, (t) => 3 - Math.abs(t - 0.4) * 3, P.clay); return 8; }],
      general: [
        (x) => { for (let k = 0; k < 2; k++) { this.r(x + k * 5, sit - 6, 4, 6, (i, j) => (i === 0 ? 0xd8e4e0 : j < 2 ? 0x9ab4b0 : [[0xd04a48, 0xb03a38], [0xe8c040, 0xc8a030]][k][j % 2])); this.r(x + k * 5, sit - 7, 4, 1, P.brass[4]); } return 10; },
        (x) => { for (let k = 0; k < 2; k++) for (let j = 0; j < 4; j++) this.r(x + k * 4 + (j >> 1), sit - 4 + j, 3 - (j >> 1), 1, P.paper[j ? 4 : 5]); return 8; },
      ],
    };
    // A few things, each once, with the board showing between them.
    if (style === "cloth" && x1 - x0 >= 30) {
      const x = (x0 + x1) >> 1, R = vatDye(this.p, seed);
      this.wares(style, x + 8, sit + 2, x1 - x - 8, seed);
      this.hangingCloth(x - 6, sit - 4, 12, 16, R, 2);
      this.r(x - 7, sit - 6, 14, 3, (i, j) => !i || i === 13 ? P.straw[4] : R[5 - j * 2]);
      x1 = x - 9;
    }
    const list = items[style] ?? items.general;
    let x = x0;
    for (let k = 0; k < Math.max(2, list.length) && x + 15 <= x1 + 2; k++) x += list[(k + seed) % list.length](x) + 5;
  }
  /** The counter, in the form the place and date built it. */
  private shopCounter(form: string, style: string, X: number, Y: number, PW: number, PD: number, seed: number) {
    const { P } = this, W = P.wood, top = Y - 10, d = PD - 5;
    switch (form) {
      case "taberna": {
        // Masonry, painted, with the mouths of the storage jars sunk in its top.
        this.r(X, top, PW, d, (i, j) => (j === 0 ? P.stone[5] : i === 0 ? P.stone[4] : P.stone[3]));
        for (let k = 0; k < PW / 16; k++) {
          const cx = X + 8 + k * 16, cy = top + (d >> 1);
          for (let j = -2; j <= 2; j++) for (let i = -4; i <= 4; i++) if ((i * i) / 16 + (j * j) / 4 <= 1) this.s(cx + i, cy + j, (i * i) / 16 + (j * j) / 4 > 0.55 ? P.clay[4] : 0x1a100c);
        }
        this.r(X, top + d, PW, 14, (i, j) => (j === 0 ? 0x8a2a1a : j === 13 ? 0x3a1a10 : i % 16 > 2 && i % 16 < 13 && j > 2 && j < 11 ? (j === 3 || i % 16 === 3 ? 0xd8a840 : 0xb04030) : 0x9a3222));
        break;
      }
      case "ground": {
        // The keeper's own mat, a stool on it and a basket of small change.
        this.mat(X, Y + PD - 4, PW, 6, seed);
        this.r(X + 4, Y + PD - 9, 7, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[2]));
        this.r(X + 5, Y + PD - 6, 1, 3, W[1]);
        this.r(X + 9, Y + PD - 6, 1, 3, W[1]);
        this.r(X + PW - 12, Y + PD - 8, 7, 4, (i, j) => (j === 0 ? P.straw[5] : i % 2 ? P.straw[2] : P.straw[3]));
        break;
      }
      case "platform": {
        // A raised floor the keeper sits on among the goods.
        this.r(X, top + 4, PW, d, (i, j) => j === 0 || j === d - 1 ? W[4] :
          !i || i === PW - 1 ? W[2] : j === 2 || j === d - 3 ? P.straw[3] : P.acc[(i + j) % 4 ? 2 : 3]);
        this.r(X, top + 4 + d, PW, 8, (i, j) => {
          const u = i % 16;
          return j === 0 ? W[4] : j === 7 || !u ? W[0] : j === 1 || u === 15 ? W[1] :
            u === 8 && j === 3 ? P.brass[4] : W[u === 1 || j === 6 ? 3 : 2];
        });
        this.counterGoods(style, X + 3, X + PW - 3, top + 9, seed);
        break;
      }
      case "teller": {
        // A banking counter: a marble top on mahogany, a brass grille with its arched wicket, the scales for coin.
        this.r(X, top, PW, d, (i, j) => (j === 0 ? 0xf4f0e8 : Math.abs(Math.sin(i * 0.3 + j)) < 0.1 ? 0xb0a898 : 0xe0dad0));
        this.r(X, top + d, PW, 14, (i, j) => (j === 0 ? W[4] : j === 13 ? W[0] : i % 16 === 0 ? W[1] : (j > 3 && j < 10 && i % 16 > 3 && i % 16 < 13) ? W[3] : W[2]));
        for (let x = X; x < X + PW; x++) {
          const k = (x - X) % 24, wicket = k > 8 && k < 16;
          const arch = wicket ? Math.round(Math.sqrt(Math.max(0, 12 - (k - 12) ** 2))) : 0;
          for (let y = top - 18; y < top - (wicket ? 6 + arch : 0); y++) if ((x - X) % 3 === 0 || y === top - 18 || y === top - 10) this.s(x, y, (x - X) % 6 === 0 ? P.brass[5] : P.brass[3]);
        }
        this.r(X + 4, top + 1, 6, 2, (_i, j) => (j ? P.brass[2] : P.brass[4]));
        for (let k = 0; k < 3; k++) this.r(X + PW - 10 + k * 3, top + 1 - (k % 2), 2, 2, P.brass[4]);
        break;
      }
      case "glazed": {
        // Chest high: a narrow top crowded with goods over a tall glass case on a mahogany frame, a till at one end.
        const ty = Y - 9, fy = Y - 1, fh = Y + PD - fy, gb = fy + fh - 6;
        this.r(X, ty, PW, 7, (i, j) => (j === 0 ? scale(W[5], 1.15) : i === 0 || i === PW - 1 ? W[4] : (i * 5 + j * 11) % 17 === 0 ? W[3] : W[4]));
        this.r(X - 1, fy - 1, PW + 2, 2, (_i, j) => (j ? W[1] : W[5]));
        this.r(X, fy + 1, PW, fh - 1, (i, j) => {
          const post = i < 2 || i > PW - 3 || i % 16 < 2;
          if (j >= fh - 6) return j === fh - 6 ? W[4] : j === fh - 2 ? W[0] : post ? W[2] : (i % 16 === 2 || j === fh - 5) ? W[3] : W[2];
          if (post) return i % 16 === 1 || i === PW - 2 ? W[1] : W[3];
          if (j >= fh - 9) return j === fh - 9 ? P.paper[5] : P.paper[4];
          return (i - j + 40) % 15 < 2 && j < fh - 10 ? 0xd8e8ec : mix(0x587480, 0x2a2420, j / (fh - 8));
        });
        const shown = ({ tobacco: [0x8a5226, 0xeee8da, 0xa86a34], fine: [P.brass[4], 0xd8dce0, 0x8a1c18], books: [0x6a2a1e, 0x2a4a3a, P.paper[4]],
          apothecary: [0x2a4a8a, P.pale[4], 0x5a7ab8], candles: [P.linen[5], P.linen[4], P.straw[4]] } as Record<string, number[]>)[style] ?? [P.acc[3], P.acc2[3], P.brass[4], P.linen[4]];
        for (let k = 0; ; k++) {
          const gx = X + 3 + (k >> 1) * 16 + (k & 1) * 7;
          if (gx + 6 > X + PW - 3) break;
          if (style === "apothecary") this.sprite("phials", gx - 1, gb - 8, k % 2 ? { liq: FIXED.red } : {});
          else if (style === "tobacco") this.sprite(k % 3 === 1 ? "box" : "pipe", gx - (k % 3 === 1 ? 2 : 0), gb - (k % 3 === 1 ? 4 : 3));
          else { const c = shown[k % shown.length]; this.r(gx, gb - 4, 6, 4, (i, j) => (j === 0 ? scale(c, 1.25) : i === 5 ? scale(c, 0.7) : c)); }
        }
        this.r(X + PW - 13, ty - 7, 11, 10, (i, j) => (j === 0 ? P.brass[5] : j === 3 ? P.brass[1] : j < 3 ? (i % 3 ? P.brass[4] : P.brass[2]) : i === 0 ? P.brass[4] : j > 7 ? P.brass[2] : P.brass[3]));
        this.r(X + PW - 10, ty - 3, 5, 2, 0xeee8da);
        this.counterGoods(style, X + 2, X + PW - 15, ty + 5, seed);
        break;
      }
      default: {
        // A plain board on panels; a balance where goods were sold by weight, and the trade's own wares.
        this.r(X, top, PW, d, (i, j) => {
          const k = hash(i >> 2, j, seed);
          if (style === "bread" && i > PW * 0.66 && j > 3 && hash(i, j, seed) < 0.16) return P.linen[4];
          return W[!j ? 5 : !i || j % 5 === 1 || k < 0.12 ? 4 : j % 5 ? 3 : 2];
        });
        this.r(X, top + d, PW, 14, (i, j) => {
          const u = i % T;
          return W[j === 13 ? 0 : j === 1 || j === 3 || u === 2 ? 1 : j === 11 || u === 13 ? 3 : j === 12 || u === 1 ? 4 : 2];
        });
        this.r(X - 1, top + d - 1, PW + 2, 2, (_i, j) => W[j ? 3 : 5]);
        const weigh = ["general", "apothecary", "tea", "fine", "candles"].includes(style), bx = X + 8;
        if (weigh) {
          this.r(bx, top - 5, 1, 9, P.brass[3]);
          this.r(bx - 5, top - 5, 11, 1, P.brass[4]);
          for (const px of [bx - 5, bx + 5]) { this.r(px - 2, top - 1, 5, 1, P.brass[4]); this.s(px, top - 3, P.brass[2]); }
        }
        this.counterGoods(style, X + (weigh ? 16 : 3), X + PW - 3, top + 4, seed);
      }
    }
  }
  private fixture(style: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this, W = P.wood, cx = X + (PW >> 1);
    if (style === "press") return this.machine("press", X, base, PW, seed);
    if (style === "tannur") {
      // A clay pot oven to the waist, the fire down inside it. Flatbread is
      // slapped onto its hot inner wall and lifted off with the hook.
      const C = P.clay, mx = cx - 3, top = base - 18;
      for (let j = 0; j < 18; j++) {
        const half = Math.round(9 - 3.2 * (j / 17) ** 2);
        for (let i = -half; i <= half; i++) {
          const k = (i + half) / (2 * half);
          // Built up in coils of clay: a shaded seam every few rows.
          this.s(mx + i, base - j, j % 5 === 3 ? C[k < 0.3 ? 3 : 2] : C[k < 0.22 ? 4 : k < 0.7 ? 3 : 2]);
        }
      }
      for (let j = -2; j <= 2; j++)
        for (let i = -6; i <= 6; i++) {
          const e = (i * i) / 36 + (j * j) / 4;
          if (e > 1) continue;
          if (e > 0.5) this.s(mx + i, top + j, j < 0 ? C[1] : C[5]);
          else this.g(mx + i, top + j, j > 0 ? 0xd84a1a : 0x7a2c10);
        }
      this.lights.push({ x: mx, y: top, c: 0xff8a3a, rad: 42, k: 1.1, phase: seed % 100 });
      this.smoke.push({ x: mx, y: top - 3 });
      const bx = cx + 10;
      this.r(bx - 6, base - 2, 13, 2, P.linen[3]);
      for (let k = 0; k < 4; k++)
        for (let i = -5; i <= 5; i++) this.s(bx + i, base - 3 - k, k === 3 ? (Math.abs(i) < 3 ? 0xe8c47a : 0xcc9a52) : k & 1 ? 0xb8803e : 0xa06a32);
      for (let j = 0; j < 22; j++) this.s(X + PW - 2 + (j >> 3), base - 2 - j, P.iron[2]);
      this.s(X + PW - 3, base - 23, P.iron[2]);
      return;
    }
    if (style === "metate") {
      // Maize ground wet on the metate, a sloped stone on three legs with the
      // mano across it; the tortillas cook on the clay comal over three stones.
      const S = P.stone, C = P.clay, mx = cx - 9, kx = cx + 8;
      for (const lx of [mx - 6, mx + 5]) this.r(lx, base - 4, 2, 4, S[1]);
      for (let i = -7; i <= 7; i++) {
        const t = base - 9 + Math.round((i + 7) * 0.22);
        this.s(mx + i, t, S[5]);
        this.r(mx + i, t + 1, 1, 2, i < -4 ? S[4] : S[3]);
        this.s(mx + i, t + 3, S[1]);
      }
      this.r(mx - 4, base - 10, 7, 2, (_i, j) => (j ? S[2] : S[4]));
      for (let i = -2; i <= 2; i++) this.s(mx + 5 + i, base - 8 - (Math.abs(i) < 2 ? 1 : 0), 0xe6d6a0);
      for (const sx of [-7, 0, 7]) this.r(kx + sx - 1, base - 4, 3, 4, (_i, j) => (j === 0 ? S[4] : S[2]));
      for (let i = -5; i <= 5; i++) this.g(kx + i, base - 1 - (Math.abs(i) < 2 ? 1 : 0), i & 1 ? 0xff9a3a : 0xd84a1a);
      for (let j = -2; j <= 1; j++)
        for (let i = -9; i <= 9; i++) if ((i * i) / 81 + (j * j) / 4 <= 1) this.s(kx + i, base - 6 + j, j < 0 ? C[4] : j === 0 ? C[3] : C[1]);
      for (let i = -3; i <= 3; i++) this.s(kx - 2 + i, base - 7, 0xeed890);
      this.s(kx + 4, base - 7, 0xd8b868);
      this.lights.push({ x: kx, y: base - 2, c: 0xff8a3a, rad: 32, k: 0.9, phase: seed % 100 });
      this.smoke.push({ x: kx, y: base - 10 });
      return;
    }
    if (style === "steamer") {
      // A brick stove, the bamboo steamers stacked on its pot: north China
      // steamed its wheat into buns.
      const C = P.clay, B = P.straw, sx = cx - 2;
      this.r(X + 2, base - 12, PW - 6, 12, (i, j) => (j % 4 === 0 || (i + (j >> 2) * 3) % 6 === 0 ? C[1] : C[3]));
      this.r(X + 2, base - 12, PW - 6, 1, C[4]);
      for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) this.g(sx + i, base - 5 + j, j > 1 ? 0xff9a3a : 0x6a2a10);
      for (let t = 0; t < 3; t++) {
        const y = base - 16 - t * 4;
        this.r(sx - 7, y, 15, 4, (i, j) => (j === 0 ? B[5] : j === 3 || i === 14 ? B[1] : i === 0 ? B[4] : B[3]));
      }
      for (let i = -6; i <= 6; i++) {
        const h = Math.round(Math.sqrt(1 - (i / 7) ** 2) * 3);
        this.r(sx + i, base - 25 - h, 1, h + 1, i < -2 ? B[4] : i < 3 ? B[3] : B[2]);
      }
      this.s(sx, base - 29, B[1]);
      this.smoke.push({ x: sx, y: base - 30 });
      this.lights.push({ x: sx, y: base - 4, c: 0xff8a3a, rad: 30, k: 0.9, phase: seed % 100 });
      return;
    }
    if (style === "oven") {
      // A domed bread oven of brick, the fire in its mouth, a peel leaning.
      for (let j = 0; j < 26; j++) {
        const half = j < 10 ? Math.round(Math.sqrt(1 - ((10 - j) / 10) ** 2) * 13) : 13;
        for (let i = -half; i <= half; i++) {
          const row = j >> 2, brick = ((i + (row & 1) * 3 + 20) % 6 === 0) || j % 4 === 0;
          const n = hash(Math.floor((i + (row & 1) * 3 + 20) / 6), row, seed);
          const shade = i < -half + 3 || j < 4 ? 4 : i > half - 4 ? 2 : 3;
          this.s(cx + i, base - 26 + j, brick ? P.clay[1] : scale(P.clay[shade], 0.88 + n * 0.25));
        }
      }
      for (let j = -9; j <= 4; j++) for (let i = -9; i <= 9; i++) {
        const r = Math.hypot(i, Math.min(0, j)), k = hash(i, j, seed);
        if (r > 8.6) continue;
        const x = cx + i, y = base - 9 + j;
        if (r > 5.6) {
          const seam = j === 0 || (j < 0 && Math.abs(Math.cos(7 * Math.atan2(j, i))) > 0.96);
          this.s(x, y, P.stone[seam || r < 6.3 ? 1 : i < -2 || j < -7 ? 4 : 3]);
        } else if (j >= 3 || (j > -2 && k > 0.9)) this.g(x, y, k > 0.66 ? 0xffca60 : 0xef5817);
        else this.g(x, y, mix(0x210d0a, 0xb53514, ((j + 6) / 9) ** 2));
      }
      this.r(cx - 10, base - 4, 21, 3, (i, j) => P.stone[!j && i > 3 && i < 17 ? 5 : j === 2 ? 1 : 3]);
      this.lights.push({ x: cx, y: base - 6, c: 0xff8a3a, rad: 46, k: 1.2, phase: seed % 100 });
      for (let j = 0; j < 21; j++) this.r(cx + 10 + (j >> 3), base - 1 - j, 2, 1, (i) => W[i ? 1 : 4]);
      this.r(cx + 10, base - 26, 5, 6, (i, j) => W[!i || !j ? 5 : i === 4 || j === 5 ? 1 : i === 2 ? 3 : 4]);
      return;
    }
    if (style === "tools") {
      // The forge: a brick hearth, coals alight, a hood to the chimney, bellows at its side.
      this.r(X + 2, base - 12, PW - 8, 12, (i, j) => (j % 4 === 0 || (i + (j >> 2) * 3) % 6 === 0 ? P.clay[1] : P.clay[3]));
      for (let i = 0; i < PW - 10; i++) this.g(X + 3 + i, base - 13, hash(i, 1, seed) < 0.5 ? 0xff7a2a : 0xc83a10);
      for (let j = 0; j < 22; j++) {
        const half = 6 + Math.round((22 - j) * 0.35);
        this.r(cx - 2 - half, base - 36 + j, half * 2, 1, j === 21 ? P.iron[1] : P.stone[j < 2 ? 4 : 2 + (j & 1)]);
      }
      this.r(X + PW - 7, base - 10, 6, 6, (_i, j) => (j === 0 || j === 5 ? W[3] : 0x5a3a22));
      this.lights.push({ x: cx - 2, y: base - 13, c: 0xff6a2a, rad: 44, k: 1.1, phase: seed % 100 });
      this.smoke.push({ x: cx - 2, y: base - 16 });
      return;
    }
    if (style === "meat") {
      // A butcher's block, end grain in rings, the cleaver driven in.
      for (let j = 0; j < 4; j++) for (let i = -6; i <= 6; i++) if ((i * i) / 36 + ((j - 2) * (j - 2)) / 4 <= 1) this.s(cx + i, base - 14 + j, Math.round(Math.hypot(i / 1.5, j - 2)) % 2 ? W[4] : W[3]);
      this.r(cx - 6, base - 12, 13, 12, (i, j) => (i === 0 ? W[3] : i === 12 ? W[1] : (i + j * 2) % 7 === 0 ? W[1] : W[2]));
      this.r(cx - 1, base - 20, 6, 4, (i) => P.iron[i < 2 ? 4 : 3]);
      this.r(cx + 4, base - 22, 1, 4, W[3]);
      this.vase(X + PW - 6, base, 7, () => 3, W);
      return;
    }
    // A workbench: a heavy top, a vise, the trade's tools, a shelf underneath.
    this.r(X + 1, base - 14, PW - 2, 4, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
    this.r(X + 1, base - 10, PW - 2, 1, W[1]);
    for (const lx of [X + 2, X + PW - 5]) this.r(lx, base - 9, 3, 9, (i) => W[i ? 1 : 3]);
    this.r(X + 4, base - 5, PW - 8, 2, W[2]);
    this.r(X + 3, base - 18, 4, 4, P.iron[3]);
    const tools = style === "leather" ? [0x6a4224, P.iron[3], 0x8a5a32]
      : style === "fine" ? [0xb02a20, 0x1a1210, P.brass[4]]
      : style === "apothecary" ? [0x3ea868, 0xd89838, 0x4288c8]
      : [P.iron[3], W[4], P.iron[2]];
    for (let k = 0; k < 3; k++) this.r(X + 10 + k * 6, base - 16, 4 + (k & 1) * 2, 2, tools[k]);
    for (let k = 0; k < 6; k++) this.s(X + 4 + hash(k, 2, seed) * (PW - 8), base - 1, style === "timber" ? P.straw[4] : W[4]);
  }
  /** A machine of the works, with the belt rising from its pulley to the line shaft overhead. */
  /** Office furniture in rows, drawn in place of machines: a clerk's high desk,
   * a typist's desk, a terminal, or a shop's glass showcase. False if `style` is none of these. */
  private desk(style: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this, W = P.wood;
    const chair = (cx: number, swivel: boolean) => {
      if (swivel) {
        this.r(cx - 3, base - 9, 7, 5, (i, j) => (j === 0 ? 0x4a4a4e : i === 0 ? 0x3a3a3e : 0x2a2a2e));
        this.r(cx - 3, base - 4, 7, 2, 0x3a3a3e);
        this.r(cx, base - 2, 1, 2, 0x1a1a1e);
        this.r(cx - 3, base, 7, 1, 0x1a1a1e);
        return;
      }
      this.r(cx - 3, base - 10, 7, 2, (i) => (i === 0 ? W[5] : W[4]));
      for (const dx of [-3, 3]) this.r(cx + dx, base - 8, 1, 9, W[1]);
      this.r(cx - 3, base - 4, 7, 2, (_i, j) => W[j ? 2 : 4]);
    };
    switch (style) {
      case "desk-high": {
        // A clerk's high desk: a sloped lid on long legs, the ledger open on it, a tall stool.
        const top = base - 24;
        this.r(X + 2, top, PW - 4, 6, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : j === 5 ? W[1] : W[3]));
        this.r(X + 2, top + 6, PW - 4, 4, (i, j) => (j === 3 ? W[0] : i % 10 === 0 ? W[1] : W[2]));
        for (const lx of [X + 3, X + PW - 5]) this.r(lx, top + 10, 2, 12, W[1]);
        this.r(X + 8, top - 1, 14, 5, (i, j) => (i === 6 || i === 7 ? 0x8a2a24 : j === 0 ? 0xf8f4ea : j % 2 ? 0xd8d0c0 : 0xece6da));
        this.s(X + PW - 7, top + 1, 0x1a1a24);
        for (const dx of [6, 11]) this.r(X + dx + 4, base - 12, 1, 12, W[1]);
        this.r(X + 9, base - 13, 8, 2, (_i, j) => W[j ? 2 : 4]);
        return true;
      }
      case "typewriter": {
        const top = base - 14;
        this.r(X + 1, top, PW - 2, 4, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
        this.r(X + 1, top + 4, PW - 2, 7, (i, j) => (j === 6 ? W[0] : i < 10 && (j === 2 || j === 5) ? W[1] : i === 10 ? W[1] : W[2]));
        // The typewriter: black, its keys in rows, a sheet in the platen.
        this.r(X + 9, top - 5, 12, 6, (i, j) => (j === 0 ? 0x4a4a52 : j > 2 && (i + j) % 2 ? 0xd8d8d0 : 0x1e1e24));
        this.r(X + 11, top - 9, 8, 4, (i, j) => (j === 0 ? 0xffffff : i % 3 === 1 && j > 1 ? 0x8a8a90 : 0xf2f0e8));
        this.r(X + 3, top - 2, 4, 3, (_i, j) => (j === 0 ? 0xf8f4ea : 0xd8d0c0));
        chair(X + 15, false);
        return true;
      }
      case "terminal": {
        const top = base - 14;
        this.r(X + 1, top, PW - 2, 4, (_i, j) => (j === 0 ? 0xe4e0d8 : 0xc8c4bc));
        this.r(X + 1, top + 4, PW - 2, 1, 0x8a8680);
        for (const lx of [X + 2, X + PW - 4]) this.r(lx, top + 5, 2, 7, 0x6a6a6e);
        // A beige terminal, green characters on its screen, the keyboard before it.
        const year = this.p.era?.year ?? 1985;
        if (year >= 2003) {
          // A flat screen on a stand, a window open on it.
          this.r(X + 7, top - 11, 15, 9, (i, j) => (i === 0 || j === 0 || i === 14 || j === 8 ? 0x1e1e24 : j === 1 ? 0x3a6ad0 : i < 4 ? 0xd8dce8 : 0xf4f4f8));
          this.r(X + 13, top - 2, 3, 2, 0x2a2a30);
          this.r(X + 9, top + 1, 11, 2, (i, j) => (j === 0 ? 0x3a3a40 : i % 2 ? 0x1e1e24 : 0x2a2a30));
        } else {
          this.r(X + 8, top - 11, 13, 11, (i, j) => (j === 0 || i === 0 ? 0xe8e0cc : i === 12 || j === 10 ? 0xa89e88 : 0xd4cab4));
          const [ink, glass] = year >= 1993 ? [0xe8ecf4, 0x2a8a8a] : [0x6ae08a, 0x14281a];
          this.r(X + 10, top - 9, 9, 6, (i, j) => (j % 2 === 1 && i < 3 + ((seed + j) % 6) ? ink : glass));
          this.r(X + 9, top + 1, 11, 2, (i, j) => (j === 0 ? 0xe0d8c4 : i % 2 ? 0xb4aa96 : 0xc8bea8));
        }
        chair(X + 15, true);
        return true;
      }
      case "switchboard": {
        const top = base - 40, tick = Math.floor(this.t * 6);
        // An upright cord board: the jack field, a lamp over each line, cords hanging to the key shelf.
        const wood = 0x5a3420;
        this.r(X + 2, top + 2, 28, 38, (i, j) => (j === 0 ? mix(wood, 0xffffff, 0.3) : i === 0 ? mix(wood, 0xffffff, 0.12) : i === 27 || j === 37 ? mix(wood, 0x000000, 0.4) : wood));
        this.r(X + 4, top + 5, 24, 17, (i, j) => (i === 0 || j === 0 ? 0x14100c : 0x241c16));
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 7; i++) {
            const x = X + 6 + i * 3, y = top + 7 + j * 4;
            if (hash(i * 5 + (tick >> 3), j * 3, seed) > 0.86) this.g(x, y, 0xffd060);
            else this.s(x, y, 0x6a5a3a);
            this.s(x, y + 2, 0x0a0806);
          }
        this.r(X + 3, top + 24, 26, 4, (i, j) => (j === 0 ? mix(wood, 0xffffff, 0.4) : i % 3 === 1 && j === 1 ? 0xd8c890 : mix(wood, 0x000000, 0.1)));
        for (const [i, len, c] of [[3, 9, 0x7a2a22], [9, 6, 0x2a5a3a], [16, 11, 0x7a2a22], [22, 7, 0x2a3a6a]] as const) {
          for (let k = 0; k < len; k++) this.s(X + 5 + i + (k > len - 3 ? 1 : 0), top + 13 + k, c);
          this.s(X + 5 + i, top + 12, 0xd8c890);
        }
        this.lights.push({ x: X + 16, y: top + 12, c: 0xffc860, rad: 14, k: 0.3, phase: seed % 100 });
        chair(X + 16, false);
        return true;
      }
      case "telegraph": {
        const top = base - 40, tick = Math.floor(this.t * 6);
        // A table with the key, the sounder on its board, the tape reel and a battery jar beneath.
        const wood = 0x6a4428;
        this.r(X + 2, top + 22, 28, 3, (i, j) => (j === 0 ? mix(wood, 0xffffff, 0.3) : i === 27 ? mix(wood, 0x000000, 0.3) : wood));
        for (const x of [X + 3, X + 27]) this.r(x, top + 25, 2, 15, (i) => (i ? mix(wood, 0x000000, 0.3) : wood));
        this.r(X + 5, top + 20, 9, 2, 0x3a2a1a);
        const down = tick % 7 < 2 ? 1 : 0;
        this.r(X + 6, top + 18 + down, 7, 1, 0xd8b050);
        this.s(X + 12, top + 17 + down, 0x1a1410);
        this.r(X + 16, top + 16, 5, 6, (i, j) => (j === 0 || i === 0 ? 0xe8c060 : 0xa87a30));
        this.disc(X + 25, top + 15, 4, [0, 0x8a7a5a, 0xc8bc98, 0xe4dcc0, 0xf0ecd8, 0xf8f4e4]);
        this.r(X + 14, top + 19, 10, 1, 0xf0ecd8);
        this.r(X + 9, top + 31, 6, 9, (i, j) => (j === 0 ? 0xc8e0e8 : j < 3 ? 0x88a8b8 : i === 0 || i === 5 ? 0x88a8b8 : 0x4a7a9a));
        this.r(X + 11, top + 28, 2, 3, 0x8a8a90);
        chair(X + 20, false);
        return true;
      }
      case "showcase": {
        // A glass showcase on a mahogany plinth, the stock laid out inside, brass at the corners.
        const top = base - 16;
        this.r(X + 1, top, PW - 2, 5, (i, j) => (j === 0 ? 0xf4fafc : (i - j * 2 + 40) % 11 === 0 ? 0xffffff : mix(0x9ab8c4, W[3], 0.25)));
        this.r(X + 1, top + 5, PW - 2, 7, (i, j) => (i === 0 || i === PW - 3 ? P.brass[3] : j === 6 ? W[1] : (i - j + 40) % 13 === 0 ? 0xe8f4f8 : mix(0x6a8a98, W[1], j / 8)));
        const goods = [P.acc[3], P.acc2[3], P.linen[5], P.brass[4], 0x2a2a2e, P.acc3[3]];
        for (let k = 0; k < (PW - 6) / 5; k++) this.r(X + 3 + k * 5, top + 7 + (k % 2), 3, 2, goods[(k + seed) % goods.length]);
        for (let k = 0; k < (PW - 6) / 7; k++) this.r(X + 4 + k * 7, top + 1, 4, 2, goods[(k + seed + 3) % goods.length]);
        this.r(X + 1, top + 12, PW - 2, 4, (i, j) => (j === 3 ? W[0] : i % 8 === 0 ? W[1] : W[2]));
        return true;
      }
    }
    return false;
  }
  /** A shop's goods set out on the floor, by trade. */
  private display(style: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this, W = P.wood;
    const trestle = (top: number) => {
      this.r(X + 1, top, PW - 2, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
      this.r(X + 1, top + 3, PW - 2, 1, W[1]);
      for (const lx of [X + 3, X + PW - 5]) for (let j = 0; j < base - top - 4; j++) this.s(lx + ((j >> 1) & 1), top + 4 + j, W[1]);
    };
    const barrel = (cx: number, h: number, R = W) => this.vase(cx, base, h, (t) => 4.2 - Math.abs(t - 0.5) * 2, R, false);
    switch (style) {
      case "bread": {
        trestle(base - 8);
        this.r(X + 4, base - 8, PW - 9, 5, (i, j) => P.linen[j === 3 ? 2 : i % 5 === 1 ? 4 : j < 3 ? 5 : 3]);
        this.wares(style, X + 3, base - 6, PW - 6, seed);
        return;
      }
      case "meat": {
        this.r(X + 4, base - 10, 10, 10, (i, j) => (j === 0 ? 0xc8a070 : j < 3 ? ((i * 3 + j) % 4 ? 0xb08a5a : 0x8a6a42) : i === 0 ? W[3] : i === 9 ? W[1] : W[2]));
        this.r(X + 7, base - 13, 1, 4, P.iron[4]);
        this.r(X + 6, base - 14, 4, 2, P.iron[3]);
        trestle(base - 11);
        for (let k = 0; k < 2; k++) this.r(X + 18 + k * 6, base - 14, 5, 3, (i, j) => (j === 0 ? 0xf0e0d0 : i === 0 ? 0xd06a6a : 0xb0404a));
        return;
      }
      case "fish": {
        this.r(X + 1, base - 13, PW - 2, 4, (_i, j) => (j === 0 ? P.stone[5] : P.stone[3]));
        this.r(X + 2, base - 9, PW - 4, 7, (_i, j) => (j === 6 ? P.stone[0] : P.stone[2]));
        for (let k = 0; k < 4; k++) {
          const fx = X + 4 + k * 6, fy = base - 15 + (k % 2);
          this.r(fx, fy, 4, 2, (i, j) => (j === 0 ? 0xd8e4ec : i === 0 ? 0x8aa0b0 : 0xa8bccc));
          this.s(fx + 4, fy, 0x6a8090); this.s(fx + 4, fy + 1, 0x6a8090); this.s(fx, fy, 0x1a1a22);
        }
        return;
      }
      case "tools": {
        barrel(X + 8, 12);
        for (let k = 0; k < 4; k++) this.r(X + 5 + k * 2, base - 22 + (k % 2) * 2, 1, 10, W[2 + (k % 2)]);
        this.r(X + 4, base - 23, 3, 2, P.iron[4]);
        this.r(X + 10, base - 21, 2, 3, P.iron[3]);
        this.r(X + 17, base - 9, 12, 9, (_i, j) => (j === 0 ? W[4] : j === 8 ? W[0] : W[2]));
        for (let k = 0; k < 3; k++) for (let a = 0; a < 6; a++) this.s(X + 19 + k * 4 + Math.round(Math.cos(a) * 1.5), base - 11 + Math.round(Math.sin(a) * 1.5), P.iron[3]);
        return;
      }
      case "timber": {
        for (const bx of [X + 3, X + PW - 6]) this.r(bx, base - 4, 3, 4, W[1]);
        for (let k = 0; k < 4; k++) this.r(X + 1, base - 6 - k * 3, PW - 2 - (k % 2) * 2, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : (i + k * 5) % 11 === 0 ? W[2] : W[3]));
        return;
      }
      case "pots": {
        for (let k = 0; k < 4; k++) {
          const h = 7 + ((seed + k) % 3) * 2;
          this.vase(X + 5 + k * 7, base, h, k % 2 ? (t) => 3 - Math.abs(t - 0.6) * 2.5 : (t) => 2 + Math.sin(t * 3) * 1.4, k % 3 ? P.clay : P.pale);
        }
        return;
      }
      case "cloth":
        trestle(base - 10);
        this.r(X + 3, base - 12, PW - 6, 7, (i, j) =>
          j === 6 ? P.acc[1] : j === 5 || i % 7 === 2 ? P.straw[3] : P.acc[j < 3 ? 3 : 2]);
        this.wares(style, X + 2, base - 10, PW - 4, seed);
        return;
      case "leather": {
        trestle(base - 11);
        const ramps = [P.fur, W, P.clay];
        for (let k = 0; k < 3; k++) {
          const R0 = ramps[(k + seed) % ramps.length], bw = 8;
          this.r(X + 3 + k * (bw + 1), base - 16 + (k % 2), bw, 4, (i, j) => (j === 0 ? R0[5] : i === 0 ? R0[4] : j === 3 ? R0[1] : R0[3]));
        }
        return;
      }
      case "candles": {
        // Candles hung in pairs by their wicks from a rack, a tub of tallow beneath.
        this.r(X + 2, base - 24, PW - 4, 2, (_i, j) => W[j ? 2 : 4]);
        for (const lx of [X + 2, X + PW - 4]) this.r(lx, base - 22, 2, 22, W[1]);
        for (let k = 0; k < 6; k++) this.r(X + 6 + k * 4, base - 21, 2, 7 + (k % 2), (i, j) => (j === 0 ? 0x8a7a5a : i ? 0xe0d4b0 : 0xf4ecd4));
        this.vase(X + PW / 2, base, 6, () => 5, W, false);
        this.r(X + PW / 2 - 4, base - 6, 9, 1, 0xf0e4c0);
        return;
      }
      case "apothecary":
        // A pair of show globes, the apothecary's sign, one green and one red.
        this.sprite("carboy", X + 3, base - 16);
        this.sprite("carboy", X + 17, base - 16, { liq: FIXED.red });
        return;
      case "tea": {
        for (let k = 0; k < 3; k++) {
          const bx = X + 2 + (k % 2) * 13, by = base - 9 - (k === 2 ? 9 : 0) - 1, bxx = k === 2 ? X + 8 : bx;
          this.r(bxx, by, 12, 9, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : i === 11 || j === 8 ? W[1] : (i > 3 && i < 8 && j > 2 && j < 6 && (i + j) % 2) ? 0x1a1414 : W[3]));
        }
        return;
      }
      case "fine":
        this.desk("showcase", X, base, PW, seed);
        return;
      case "tobacco": {
        // A bale of leaf as it came from the warehouse, and a basket or a crate of it opened.
        this.sprite("bale", X, base - 13);
        if (seed % 2) this.sprite("crate", X + 17, base - 13);
        else {
          this.sprite("basket", X + 19, base - 9);
          for (let i = 0; i < 8; i++) this.s(X + 21 + i, base - 9 - (i > 1 && i < 6 ? 1 : 0), FIXED.tob[(i % 3) + 2]);
        }
        return;
      }
      case "books":
        trestle(base - 11);
        for (let k = 0; k < 4; k++) this.r(X + 3 + k * 7, base - 13 - (k % 2), 6, 2 + (k % 2), (i, j) => (j === 0 ? [0x8a3a2a, 0x3a6a4a, 0x6a4a2a, 0x3a3a6a][k] : i === 0 ? P.paper[5] : P.paper[3]));
        return;
      case "drink": case "oil": {
        for (let k = 0; k < 3; k++)
          if (style === "drink") barrel(X + 6 + k * 10, 11);
          else this.vase(X + 6 + k * 10, base, 13, (t) => 4 - Math.abs(t - 0.45) * 4.5, P.clay);
        return;
      }
      default: {
        barrel(X + 6, 11);
        this.r(X + 13, base - 9, 9, 9, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : i === 8 || j === 8 ? W[1] : (i + j) % 4 === 0 ? W[2] : W[3]));
        this.vase(X + 26, base, 9, (t) => 3.6 - (t < 0.2 ? 1.5 : 0), P.straw, false);
      }
    }
  }
  private machine(style: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this, W = P.wood, I = P.iron;
    if (this.desk(style, X, base, PW, seed)) return;
    // Heavy 20th-century plant equipment is direct-driven; Victorian workshops use overhead shafting.
    const sy = base - 46;
    const px = X + PW - 6;
    if (!["turbine", "still", "retort", "kiln", "moulds", "hydroponic", "growbed"].includes(style)) {
      this.r(X - 4, sy, PW + 8, 2, (_i, j) => I[j ? 1 : 3]);
      for (let x = X; x < X + PW + 4; x += 16) this.r(x, sy - 6, 1, 6, I[2]);
      for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= 10) this.s(px + i, sy + 1 + j, i * i + j * j > 5 ? I[1] : (i + j) % 2 ? I[3] : I[4]);
    }
    switch (style) {
      case "turbine": {
        // Giant 4x2 steam-turbine generator: concrete plinth with hazard corners, ribbed teal-steel HP/LP casing, copper stator & steam crossover pipe.
        const top = base - 28;
        // Concrete plinth with subtle yellow safety corner bands.
        this.r(X + 1, base - 7, PW - 2, 7, (i, j) => (j === 0 ? P.stone[4] : j === 6 ? I[0] : (i < 5 || i > PW - 7) && j >= 2 && j <= 4 ? ((i + j) % 2 ? 0xd8a828 : 0x222628) : P.stone[2]));
        // Main ribbed HP/LP steel turbine casing.
        this.r(X + 3, top + 6, PW - 18, 16, (i, j) => {
          const rib = i % 5 === 0 ? 1 : i % 5 === 1 ? -1 : 0;
          const t = j < 3 ? 4 : j < 7 ? 3 : j < 11 ? 2 : 1;
          return j === 0 ? 0x769aa2 : j === 15 ? I[0] : [0x213238, 0x314952, 0x45636c, 0x5c7f88, 0x7aa0a8][Math.max(0, Math.min(4, t + rib))];
        });
        // Bolted central casing flange & pressure gauges.
        this.r(X + (PW >> 1) - 6, top + 5, 4, 18, (i, j) => (j % 3 === 0 ? I[4] : i === 0 ? I[3] : I[1]));
        // Copper-wound exciter / generator end-bell on right.
        this.r(X + PW - 15, top + 8, 12, 13, (i, j) => (j === 0 ? P.brass[5] : j === 12 ? P.brass[0] : i % 3 === 0 ? P.brass[4] : i % 3 === 1 ? P.brass[3] : P.brass[2]));
        // Overhead insulated steam header & valve wheel.
        this.r(X + 6, top, PW - 24, 4, (_i, j) => (j === 0 ? I[5] : j === 3 ? I[1] : I[3]));
        for (const vx of [X + 8, X + PW - 22]) this.r(vx, top + 3, 3, 4, (i) => I[i === 0 ? 4 : 1]);
        this.disc(X + 12, top + 12, 3, [0, 0x1c2226, 0xd8d4c4, 0xf2eee0, 0xffffff, 0xffffff]);
        this.g(X + 12, top + 12, 0x48e880);
        this.disc(X + PW - 24, top + 12, 2, [0, 0x1c2226, 0xd8d4c4, 0xf2eee0, 0xffffff, 0xffffff]);
        this.g(X + PW - 24, top + 12, 0xffc040);
        break;
      }
      case "still": {
        // Heavy 3x2 refinery transfer-pump & heat-exchanger skid with dual vessels, manifold pipes, red handwheel valves & sight glass.
        const top = base - 28;
        this.r(X + 1, base - 6, PW - 2, 6, (i, j) => (j === 0 ? P.stone[4] : i === 0 || i === PW - 3 ? I[0] : P.stone[2]));
        // Twin vertical/horizontal insulated process drums on saddle mounts.
        this.r(X + 3, top + 2, 13, 21, (i, j) => (i === 0 || i === 12 ? I[0] : j % 6 === 0 ? I[4] : i < 4 ? I[4] : i > 9 ? I[1] : I[3]));
        this.r(X + 4, top, 11, 2, (_i, j) => (j === 0 ? I[5] : I[3]));
        // Horizontal heat-exchanger barrel & yellow/steel manifold pipes.
        this.r(X + 16, top + 11, PW - 20, 10, (i, j) => (j === 0 ? I[5] : j === 9 ? I[0] : i % 6 === 0 ? I[4] : j < 4 ? I[4] : I[2]));
        this.r(X + 15, top + 4, PW - 18, 3, (_i, j) => (j === 0 ? 0xe8c448 : j === 2 ? 0x7c6018 : 0xc69e28));
        // Red cast-iron gate valve handwheels + glowing sight-glass telemetry lamp.
        for (const vx of [X + 20, X + 30, X + PW - 8]) {
          if (vx >= X + PW - 4) continue;
          this.disc(vx, top + 5, 3, [0, 0x5c1814, 0x98241c, 0xc8382c, 0xe85848, 0xf47c68]);
          this.s(vx, top + 5, I[4]);
        }
        this.r(X + 8, top + 7, 3, 9, (_i, j) => (j < 4 ? 0x263844 : 0x58a8c8));
        this.g(X + 9, top + 12, 0x60d8ff);
        this.g(X + 9, top + 5, 0xffa838);
        break;
      }
      case "retort": {
        // Heavy 3x2 iron-buckstayed brick coal-gas retort bank with 3 glowing arched charging doors & iron ascension pipes.
        const top = base - 28;
        this.r(X + 1, top + 3, PW - 2, 25, (i, j) => (i === 0 || i === PW - 3 ? I[1] : j % 4 === 0 || (i + (j >> 2) * 3) % 6 === 0 ? P.clay[1] : P.clay[j < 7 ? 4 : 3]));
        for (const bx of [X + 1, X + Math.floor(PW / 3), X + Math.floor((PW * 2) / 3), X + PW - 3]) this.r(bx, top, 2, 28, I[2]);
        for (let k = 0; k < 3; k++) {
          const mx = X + 5 + k * Math.floor((PW - 14) / 2);
          this.r(mx, top + 8, 7, 7, I[1]);
          this.r(mx + 1, top + 9, 5, 5, 0x24120e);
          if ((seed + k) % 3 !== 2) {
            this.g(mx + 2, top + 11, 0xff7818);
            this.g(mx + 3, top + 11, 0xffd048);
            this.g(mx + 4, top + 11, 0xff8a24);
          }
          this.r(mx + 2, top - 7, 3, 15, (i) => I[i === 0 ? 4 : i === 2 ? 1 : 3]);
        }
        this.r(X + 2, top - 8, PW - 4, 3, (_i, j) => I[j === 0 ? 4 : j === 2 ? 1 : 3]);
        this.lights.push({ x: X + (PW >> 1), y: top + 11, c: 0xff8228, rad: 28, k: 0.45, phase: seed % 100 });
        break;
      }
      case "kiln": {
        // Heavy 3x2 rotary tube ball mill on concrete piers with toothed girth gear ring, limestone hopper & bagged cement sacks.
        const top = base - 26;
        for (const px0 of [X + 2, X + PW - 7]) this.r(px0, base - 9, 5, 9, (i) => P.stone[i === 0 ? 4 : 2]);
        this.r(X + 4, top + 6, PW - 8, 14, (i, j) => {
          const gear = i >= 6 && i <= 10 ? 1 : 0;
          const t = j < 3 ? 4 : j < 7 ? 3 : j < 11 ? 2 : 1;
          return gear && j % 2 === 0 ? I[5] : I[Math.min(4, t + (i === PW - 13 ? 1 : 0))];
        });
        this.r(X + (PW >> 1) - 7, top - 2, 14, 9, (i, j) => (j === 0 ? P.stone[5] : i === 0 || i === 13 ? I[1] : P.stone[4]));
        // Pale lime-dusted cement sacks stacked beside the discharge chute.
        for (let k = 0; k < 3; k++)
          this.r(X + 3 + k * 7, base - 5, 6, 5, (i, j) => (j === 0 ? 0xe8e4d8 : i === 0 ? 0xd8d2c4 : 0xbcb6a6));
        break;
      }
      case "frame": {
        // A spinning frame: an iron bed, a long row of white bobbins on their spindles.
        const top = base - 16;
        for (let j = top + 2; j < sy + 3; j++) this.s(px + 2, j, 0x4a3a2a);
        this.r(X + 1, top, PW - 2, 10, (i, j) => (j === 0 ? I[4] : i === 0 || i === PW - 3 ? I[1] : j === 9 ? I[0] : I[2]));
        for (let x = X + 3; x < X + PW - 3; x += 3) {
          this.r(x, top - 6, 2, 6, (i, j) => (j === 0 ? P.linen[5] : i ? P.linen[3] : P.linen[4]));
          this.s(x, top - 7, I[3]);
        }
        for (const lx of [X + 2, X + PW - 4]) this.r(lx, top + 10, 2, 6, I[1]);
        break;
      }
      case "lathe": {
        // A lathe: the bed on its legs, the headstock with its cone pulley, the work turning in the chuck.
        const top = base - 13;
        for (let j = top - 6; j < sy + 3; j++) this.s(X + 6, j, 0x4a3a2a);
        this.r(X + 1, top, PW - 2, 4, (i, j) => (j === 0 ? I[4] : i === 0 ? I[3] : I[2]));
        for (const lx of [X + 3, X + PW - 5]) this.r(lx, top + 4, 3, 9, (i) => I[i ? 1 : 3]);
        this.r(X + 2, top - 9, 9, 9, (i, j) => (j === 0 ? I[4] : i === 0 ? I[3] : j === 8 ? I[0] : I[2]));
        for (let k = 0; k < 3; k++) this.r(X + 4 + k, top - 8 + k * 2, 5 - k, 2, I[4 - (k & 1)]);
        this.r(X + 11, top - 5, PW - 18, 3, (i, j) => (j === 0 ? 0xf0f0f0 : i % 3 === 0 ? I[3] : I[4]));
        this.r(X + PW - 8, top - 7, 5, 7, (i, j) => (j === 0 ? I[4] : i === 4 ? I[1] : I[2]));
        break;
      }
      case "press": {
        // An iron hand press: the arched frame, the platen, the bed and its tympan, the bar.
        const top = base - 30;
        for (const lx of [X + 4, X + PW - 7]) this.r(lx, top, 3, 30, (i) => I[i === 0 ? 4 : i === 2 ? 1 : 2]);
        this.r(X + 4, top - 2, PW - 8, 3, (_i, j) => (j === 0 ? I[4] : I[2]));
        this.r(X + 9, top + 4, PW - 18, 6, (i, j) => (j === 0 ? I[4] : i === 0 ? I[3] : I[1]));
        this.r(X + 1, base - 12, PW - 2, 4, (_i, j) => (j === 0 ? W[4] : W[2]));
        this.r(X + 3, base - 14, 10, 2, P.paper[5]);
        this.r(X + PW - 4, top + 8, 6, 1, I[3]);
        this.disc(X + PW / 2, top - 4, 2, P.brass);
        break;
      }
      case "moulds": {
        // Wide 3x2 foundry sand-mould casting bed with freshly-poured glowing molten ingots and suspended chain ladle.
        const top = base - 16;
        this.r(X + 1, top, PW - 2, 16, (i, j) => (j === 0 ? W[4] : i === 0 || i === PW - 3 || j === 15 ? W[1] : (i + j) % 3 === 0 ? 0x3b312b : 0x2b231f));
        const bays = Math.max(2, Math.floor((PW - 10) / 14));
        for (let k = 0; k < bays; k++) {
          const x = X + 4 + k * 13;
          this.r(x, top + 3, 10, 10, (i, j) => (i === 0 || j === 0 || i === 9 || j === 9 ? W[2] : 0x221b18));
          if ((seed + k) % 3 !== 2) {
            this.r(x + 2, top + 5, 6, 5, (_i, j) => (j === 2 ? 0xffd24c : 0xff7e20));
            this.g(x + 4, top + 7, 0xffe478);
            this.g(x + 5, top + 7, 0xffa030);
          }
        }
        this.r(X + PW - 7, top - 14, 1, 20, I[3]);
        this.vase(X + PW - 7, base - 3, 5, () => 3, I);
        this.lights.push({ x: X + (PW >> 1), y: top + 7, c: 0xff8a2c, rad: 26, k: 0.4, phase: seed % 100 });
        break;
      }
      case "hydroponic": {
        const top = base - 27;
        for (const lx of [X + 2, X + PW - 4]) this.r(lx, top + 2, 2, 25, (i) => (i === 0 ? 0xc8d4d8 : 0x6b7c84));
        this.r(X + 2, top, PW - 4, 3, (_i, j) => (j === 0 ? 0xdde6ea : j === 1 ? 0x8ea0a8 : 0xf4c4ee));
        for (let i = 4; i < PW - 4; i += 3) this.g(X + i, top + 2, (i + seed) % 2 === 0 ? 0xff9ce8 : 0xffeef8);
        for (const ty of [top + 10, base - 9]) {
          this.r(X + 3, ty, PW - 6, 4, (i, j) => (j === 0 ? 0xf2f6f8 : j === 3 ? 0x7a8c94 : i % 6 === 0 ? 0x9ab0b8 : 0xdbe6ea));
          this.r(X + 4, ty - 1, PW - 8, 1, 0x2c6e78);
          for (let px0 = X + 5; px0 < X + PW - 7; px0 += 6) {
            const tall = 4 + ((px0 + ty + seed) % 3);
            const lush = (px0 + seed) % 4 === 0;
            for (let j = 0; j < tall; j++) {
              const span = j === 0 ? 2 : j < tall - 1 ? 4 : 3;
              for (let i = 0; i < span; i++) {
                const c = j < 2 ? (lush ? 0x84d26c : 0x6ac058) : j < tall - 1 ? (i === 0 ? 0x52a648 : 0x3b863c) : 0x286430;
                this.s(px0 + i + (j === 0 ? 1 : 0), ty - tall + j, c);
              }
            }
            if ((px0 + seed) % 9 === 0) this.s(px0 + 2, ty - 2, 0xe84c3c);
          }
        }
        this.r(X + PW - 6, top + 12, 2, 12, (i) => (i === 0 ? 0x6ad0e0 : 0x3894a8));
        this.lights.push({ x: X + (PW >> 1), y: top + 6, c: 0xf4b6ec, rad: 22, k: 0.28, phase: seed % 100 });
        break;
      }
      case "growbed": {
        const top = base - 16;
        for (const bx of [X + 2, X + PW - 6]) this.r(bx, top + 4, 4, 12, (i, j) => (j % 3 === 0 ? P.clay[1] : P.clay[i === 0 ? 4 : 3]));
        this.r(X + 6, base - 5, PW - 12, 2, (_i, j) => W[j ? 2 : 4]);
        this.r(X + 1, top, PW - 2, 4, (i, j) => (j === 0 ? W[5] : i % 4 === 0 ? W[1] : W[j === 3 ? 1 : 3]));
        for (let px0 = X + 3; px0 < X + PW - 8; px0 += 8) {
          if ((px0 + seed) % 16 < 8) {
            this.r(px0, top - 3, 6, 3, (i, j) => (j === 0 ? 0x4c3626 : i === 0 ? W[4] : W[2]));
            for (let i = 0; i < 5; i++) {
              this.s(px0 + 1 + i, top - 4, i % 2 ? 0x62b44e : 0x438e3a);
              if (i % 2 === 0) this.s(px0 + 1 + i, top - 5, 0x82cc64);
            }
          } else {
            this.r(px0 + 1, top - 4, 4, 4, (i, j) => (j === 0 ? P.clay[4] : i === 0 ? P.clay[3] : P.clay[2]));
            this.r(px0, top - 7, 6, 3, (i, j) => (j === 0 && (i === 0 || i === 5) ? 0x2f6c32 : (i + j) % 2 ? 0x5cb048 : 0x3b8438));
            if ((px0 + seed) % 3 === 0) this.s(px0 + 2, top - 8, 0xe8b848);
          }
        }
        this.r(X + (PW >> 1) - 3, base - 9, 5, 4, (i, j) => (j === 0 ? P.brass[5] : i === 0 ? P.brass[4] : P.brass[2]));
        this.r(X + (PW >> 1) + 2, base - 8, 3, 1, P.brass[3]);
        break;
      }
      default: {
        // A power loom: cast-iron sides, the warp running to the reed, the cloth wound on its beam.
        const top = base - 20;
        for (let j = top - 2; j < sy + 3; j++) this.s(px + 2, j, 0x4a3a2a);
        for (const lx of [X + 1, X + PW - 4]) this.r(lx, top, 3, 20, (i, j) => (j % 6 === 0 ? I[4] : I[i === 0 ? 3 : i === 2 ? 0 : 2]));
        for (let j = 0; j < 8; j++) this.r(X + 4, top + 2 + j, PW - 8, 1, j % 2 ? P.linen[3] : P.acc[3 + (j % 4 === 0 ? 1 : 0)]);
        this.r(X + 4, top + 10, PW - 8, 2, W[4]);
        this.r(X + 4, top + 13, PW - 8, 4, (_i, j) => (j === 0 ? P.linen[5] : j === 3 ? P.linen[2] : P.linen[4]));
        this.r(X + 4, top + 17, PW - 8, 1, I[1]);
        this.disc(X + PW - 5, top + 6, 3, I);
      }
    }
  }
  /** A game laid out on a board or cloth `w` px wide whose top is at `ty`. */
  private game(style: string, x: number, ty: number, w: number, seed: number) {
    const { P } = this;
    const die = (dx: number, dy: number) => {
      this.r(dx, dy, 2, 2, 0xf4f0e4);
      this.s(dx + (seed & 1), dy + 1, 0x1a1414);
    };
    const coins = (cx: number, cy: number, n: number) => { for (let j = 0; j < n; j++) this.r(cx, cy - j, 3, 1, j % 2 ? P.brass[4] : P.brass[5]); };
    switch (style) {
      case "cards": {
        this.r(x, ty + 1, w, 5, (i, j) => (j === 0 ? 0x3a7a4a : i === 0 ? 0x2a6a3a : 0x2a5a34));
        for (let k = 0; k < 4; k++) {
          const cx = x + 3 + k * Math.floor((w - 8) / 3);
          this.r(cx, ty + 2 + (k & 1), 3, 4, (i, j) => (j === 0 ? 0xffffff : i === 1 && j === 2 ? (k % 2 ? 0xc02020 : 0x1a1414) : 0xece8dc));
        }
        coins(x + w - 5, ty + 5, 3);
        break;
      }
      case "tabula": {
        // A backgammon board: two rows of points, counters on them, dice between.
        this.r(x, ty + 1, w, 5, (i, j) => (i === 0 || i === w - 1 || j === 0 || j === 4 || i === w >> 1 ? P.wood[1] : (Math.floor(i / 2) % 2 ? 0xd8c8a0 : 0x8a3a2a)));
        for (let k = 0; k < 5; k++) this.s(x + 2 + k * 3, ty + 2 + (k & 1) * 2, k % 2 ? 0xf0ecdc : 0x1a1414);
        die(x + (w >> 1) - 3, ty + 2);
        die(x + (w >> 1) + 2, ty + 3);
        break;
      }
      case "domino": {
        for (let k = 0; k < Math.floor(w / 4); k++) {
          const dx = x + 1 + k * 4;
          this.r(dx, ty + 2, 3, 4, (i, j) => (j === 2 ? 0x2a2420 : (i === 1 && (j === 1 || j === 3) ? 0xc02020 : 0xf0ead8)));
        }
        coins(x + w - 4, ty + 5, 2);
        break;
      }
      case "chohan": {
        // Cho-han: a white cloth, the dealer's cup turned over the dice, stakes on either side.
        this.r(x, ty + 1, w, 5, (_i, j) => (j === 0 ? 0xffffff : 0xece8dc));
        this.vase(x + (w >> 1), ty + 5, 4, (t) => 2.2 - t * 0.6, [0x2a1a10, 0x4a2a18, 0x6a3e22, 0x8a5a32, 0xa87a4a, 0xc89a6a]);
        coins(x + 2, ty + 5, 3);
        coins(x + w - 5, ty + 5, 2);
        break;
      }
      default: {
        die(x + 3, ty + 3);
        die(x + 7, ty + 2);
        this.vase(x + 13, ty + 5, 4, (t) => 2 - t * 0.4, [0x2a1a10, 0x4a2a18, 0x6a3e22, 0x8a5a32, 0xa87a4a, 0xc89a6a]);
        coins(x + w - 5, ty + 5, 3);
      }
    }
  }
  /** A saint or worshipper in a panel or niche: halo, face, robe. */
  /** A tall pointed window of coloured glass in lead, throwing coloured light. */
  private lancet(x0: number, top: number, w: number, h: number, seed: number, sunNow: ReturnType<typeof sun>) {
    const { P } = this;
    const glass = [0xb8202a, 0x2a4ab0, 0xe0b030, 0x2a8a5a, 0x8a3aa0];
    const cx = (w-1)/2, round = this.p.styles.altar === "romanesque";
    const crown = (dx:number) => round ? 8-Math.sqrt(Math.max(0,64-dx*dx)) : Math.max(0, Math.abs(dx)*1.25);
    for (let j=-3;j<h+2;j++) for (let i=-3;i<w+3;i++) {
      const dx=i-cx, edge=Math.min(i,w-1-i,j-crown(dx),h-1-j);
      if (edge < -2.6) continue;
      if (edge < 0) { this.s(x0+i,top+j,P.stone[edge < -1.4 ? (i<cx ? 5 : 3) : 1]); continue; }
      const rose = Math.hypot(dx,j-10);
      const leaf = Math.abs(dx) + Math.abs((j+1)%14-7)*.68;
      const lead = Math.abs(rose-4.2)<.65 || j<15 && (Math.abs(dx)<.55 || Math.abs(j-10)<.55) ||
        j>=15 && (Math.abs(leaf-4)<.54 || j===27 || j===39);
      const pane = rose<3.8 ? glass[(seed+2)%3] : j<15 ? glass[1] : leaf<4 ? glass[0] : glass[1];
      this.g(x0+i,top+j,lead ? 0x3b3243 : scale(pane,(.67+.36*sunNow.strength)*(i<cx ? 1.14 : 1)));
    }
    this.r(x0 - 3, top + h + 2, w + 6, 2, (_i, j) => P.stone[j ? 2 : 4]);
    if (sunNow.strength > 0)
      for (let k = 0; k < 3; k++) {
        const len = 22 + (1 - sunNow.dir[2]) * 40, skew = (sunNow.dir[0] / Math.max(0.2, -sunNow.dir[1])) * len * -0.6;
        this.beams.push({ x0: x0 + k * 3, x1: x0 + k * 3 + 4, top: top + 4, floor: top + h + 8, len, skew, k: sunNow.strength * 0.5, c: glass[(seed + k) % 3] });
      }
  }
  /** A column: base, shaft and capital, in stone, red lacquer or timber. */
  private column(cx: number, base: number, style: string) {
    const { P } = this, W = P.wood;
    const painted = style === "dancheong" || style === "red";
    const h = 63, R = painted ? [0x3a0e0a, 0x6a1a14, 0x9a2a1e, 0xb83a26, 0xd05a3a, 0xe88a5a] : style === "timber" ? W : style === "earth" ? P.clay : P.stone;
    this.r(cx - 5, base - 4, 11, 4, (i, j) => (j === 0 ? P.stone[5] : i === 0 ? P.stone[4] : P.stone[2]));
    this.r(cx - 3, base - h, 7, h - 4, (i, j) => (style === "stone" && i % 2 === 1 && j % 9 !== 0 ? R[i < 3 ? 4 : 2] : R[i === 0 ? 4 : i === 1 ? 5 : i < 4 ? 3 : i === 6 ? 1 : 2]));
    if (style === "red") this.r(cx - 3, base - h + 8, 7, 3, (i) => P.brass[i < 3 ? 5 : 3]);
    this.r(cx - 5, base - h - 4, 11, 4, (i, j) => (j === 0 ? R[5] : j === 3 ? R[1] : i === 0 ? R[4] : R[3]));
    if (painted || style === "timber") {
      const green = style === "dancheong" ? 0x387567 : painted ? 0x385853 : W[2];
      for (let i=0;i<3;i++) {
        const span = 6+i*3, y = base-h-3-i*3;
        this.r(cx-span,y,span*2+1,3,(x,j)=>j===2 ? R[1] : j===0 ? (painted ? 0xc59a60 : W[4]) : x%6<2 ? R[3] : green);
      }
    } else if (style === "papyrus") {
      for (let j = 0; j < 14; j++) {
        const half = Math.round(3 + (1-j/14)**2*7);
        this.r(cx-half,base-h-6+j,2*half+1,1,(i)=>j<2 ? 0xdbc08a : i===half || (i+j)%6===0 ? 0xbb994f : i<half ? 0x587e76 : 0x345859);
      }
      for (const j of [8,12,17]) this.r(cx-3,base-h+j,7,2,j===12 ? 0xa55842 : 0xb99755);
    } else if (style === "stone") {
      this.r(cx-7,base-h-5,15,3,(_x,j)=>P.stone[j===0 ? 5 : j===1 ? 3 : 2]);
      this.r(cx-5,base-9,11,3,(_x,j)=>P.stone[j ? 2 : 4]);
    }
    this.dim(cx + 4, base - h, 2, h - 4, 0.8);
  }
  /** A pulpit raised on a stem, its stair and its sounding board. */
  private pulpit(X: number, base: number, seed: number) {
    const { P } = this, W = P.wood;
    this.r(X + 6, base - 14, 4, 14, (i) => W[i === 0 ? 4 : i === 3 ? 1 : 2]);
    this.r(X + 1, base - 30, 14, 16, (i, j) => (j === 0 ? W[5] : j === 1 ? W[3] : i === 0 || i === 13 ? W[1] : (i - 3) % 5 === 0 ? W[1] : (i - 3) % 5 === 1 ? W[4] : j === 15 ? W[1] : W[2]));
    this.r(X + 4, base - 33, 8, 2, (i) => (i < 4 ? P.acc[3] : P.acc[2]));
    this.r(X + 3, base - 34, 4, 1, P.paper[5]);
    this.r(X - 1, base - 52, 18, 3, (i, j) => (j === 0 ? W[5] : j === 2 ? W[1] : i % 4 === 0 ? W[2] : W[4]));
    this.r(X + 7, base - 49, 2, 15, W[1]);
    for (let s = 0; s < 6; s++) this.r(X + 14 + s, base - 2 - s * 4, 2, 1, W[4 - (s & 1)]);
    void seed;
  }
  /** A minbar: the stair to the preacher's seat, its gate and its little dome. */
  private minbar(X: number, base: number) {
    const { P } = this, W = P.wood;
    this.r(X, base - 30, 16, 30, (i, j) => {
      if (i === 0 || i === 15 || j === 29) return W[1];
      const gate = i > 3 && i < 12 && j > 10;
      if (gate) return j < 13 && Math.abs(i - 7.5) > j - 9 ? W[3] : 0x24181a;
      return ((i + j) % 6 === 0 || (i - j + 60) % 6 === 0) ? W[1] : W[i < 3 ? 4 : 3];
    });
    this.r(X + 3, base - 36, 10, 6, (i, j) => (j === 5 ? W[1] : i === 0 || i === 9 ? W[2] : W[3]));
    for (let j = 0; j < 9; j++) this.r(X + 8 - Math.ceil((9 - j) / 2), base - 45 + j, Math.ceil((9 - j) / 2) * 2, 1, j === 0 ? P.brass[5] : W[j < 3 ? 4 : 3]);
    this.r(X + 7, base - 48, 2, 3, P.brass[4]);
  }
  /** The focus a room of rows faces, in the form of its faith and age. */
  private altar(style: string, q: Prop, X: number, Y: number, PW: number, PD: number, film?: string) {
    if (style.startsWith("overlook-") && paintOverlookAltar({
      s: this.s.bind(this), g: this.g.bind(this), r: this.r.bind(this),
      lights: this.lights, fires: this.fires, notes: this.notes, t: this.t,
    }, style, X, Y, PW, PD, q.seed)) return;
    if (style.startsWith("backroom-") && paintBackroomAltar({
      s: this.s.bind(this), g: this.g.bind(this), r: this.r.bind(this),
      lights: this.lights, fires: this.fires, flames: this.flames, smoke: this.smoke, notes: this.notes, birds: this.birds, t: this.t,
    }, style, X, Y, PW, PD, q.seed)) return;
    const { P } = this, cx = X + (PW >> 1);
    const art = ALTARS[style] ?? ALTARS["dais-plain"];
    const R = P as unknown as Record<string, number[]>, w = art.rows[0].length, x0 = cx - (w >> 1), y0 = Y + PD - 1 - art.rows.length;
    const cinema = style.startsWith("stage-cinema");
    const grand = style === "stage-opera-grand" || style === "stage-broadway";
    const theatrical = grand || style === "stage-playhouse" || style === "stage-opera";
    art.rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = row[i];
        if (ch === ".") continue;
        if (ch === "%") {
          this.g(x0 + i, y0 + j, 0xffdf96);
          continue;
        }
        if (ch === "*") {
          this.flames.push({ x: x0 + i, y: y0 + j });
          this.lights.push({ x: x0 + i, y: y0 + j, c: 0xffc070, rad: 30, k: 0.45, phase: (q.seed + i) % 90 });
          continue;
        }
        const ink = art.ink[ch];
        const c = typeof ink === "number" ? ink : R[ink[0]][ink[1]];
        if ((cinema && "SsBbOoYX".includes(ch)) || (grand && (ch === "Y" || ch === "S"))) {
          this.g(x0 + i, y0 + j, c);
        } else {
          this.s(x0 + i, y0 + j, c);
        }
      }
    });
    if (cinema) {
      const [sx, sy, sw, sh] =
        style === "stage-cinema-silent" ? [x0 + 20, y0 + 10, 72, 27]
        : style === "stage-cinema" ? [x0 + 24, y0 + 12, 96, 27]
        : [x0 + 16, y0 + 9, 112, 30];
      const glow = paintFilmScreen((x, y, c) => this.g(x, y, c), style, film, this.t, sx, sy, sw, sh, q.seed + (q.room ?? 0) * 13);
      const phase = (q.seed % 50) + 1;
      this.lights.push(
        { x: cx - 24, y: y0 + 28, c: glow, rad: 92, k: 0.85, phase },
        { x: cx + 24, y: y0 + 28, c: glow, rad: 92, k: 0.85, phase: phase + 7 },
        { x: cx, y: y0 + 56, c: glow, rad: 108, k: 0.55, phase: phase + 13 },
      );
      if (style !== "stage-cinema-silent") {
        const exitC = style === "stage-cinema-wide" ? 0xf03838 : 0x30e870;
        this.lights.push(
          { x: x0 + 5, y: y0 + 50, c: exitC, rad: 20, k: 0.55, phase: -1 },
          { x: x0 + w - 6, y: y0 + 50, c: exitC, rad: 20, k: 0.55, phase: -1 },
        );
      }
    } else if (grand) {
      const phase = (q.seed % 50) + 1;
      // Sweeping stage & orchestra spotlights plus glowing footlight wash across the full 15-tile stage.
      this.lights.push(
        { x: cx - 72, y: y0 + 36, c: 0xffd288, rad: 96, k: 0.95, phase },
        { x: cx - 24, y: y0 + 42, c: 0xffe0a0, rad: 112, k: 1.05, phase: phase + 5 },
        { x: cx + 24, y: y0 + 42, c: 0xffe0a0, rad: 112, k: 1.05, phase: phase + 11 },
        { x: cx + 72, y: y0 + 36, c: 0xffd288, rad: 96, k: 0.95, phase: phase + 17 },
        { x: cx, y: y0 + 78, c: 0xffc870, rad: 120, k: 0.85, phase: -1 },
        { x: cx - 64, y: y0 + 82, c: 0xffc068, rad: 84, k: 0.7, phase: -1 },
        { x: cx + 64, y: y0 + 82, c: 0xffc068, rad: 84, k: 0.7, phase: -1 },
      );
      this.beams.push(
        { x0: x0 + 18, x1: x0 + 44, top: y0 + 12, floor: y0 + 54, skew: 36, len: 46, c: 0xffe8b8, k: 0.72 },
        { x0: x0 + w - 44, x1: x0 + w - 18, top: y0 + 12, floor: y0 + 54, skew: -36, len: 46, c: 0xffe8b8, k: 0.72 },
      );
    } else if (theatrical) {
      const phase = (q.seed % 50) + 1;
      this.lights.push(
        { x: cx - 32, y: y0 + 40, c: 0xffca78, rad: 78, k: 0.85, phase },
        { x: cx, y: y0 + 42, c: 0xffd690, rad: 92, k: 0.9, phase: phase + 9 },
        { x: cx + 32, y: y0 + 40, c: 0xffca78, rad: 78, k: 0.85, phase: phase + 17 },
      );
    }
  }
  private tokkuri(x: number, base: number, k: number) {
    const R = [0x3a4050, 0x8a909a, 0xb8bcc0, 0xd8dad8, 0xecebe4, 0xffffff];
    this.vase(x, base, 7, (t) => 2.4 - Math.abs(t - 0.3) * 2.6 + (t > 0.85 ? 0.4 : 0), R);
    this.r(x - 1, base - 4, 3, 1, k % 2 ? 0x2f4a8a : 0x4a6aa8);
  }
  /** A thimble of a sake cup. */
  private choko(x: number, base: number) {
    this.r(x, base - 2, 3, 2, (i, j) => (j === 0 ? 0xf2f0e8 : i === 2 ? 0x9aa0a8 : 0xd8dad8));
  }
  /** A calligraphy panel in a gilt frame: gold strokes on dark green. */
  private levha(x: number, y: number, w: number, h: number, seed: number) {
    const { P } = this;
    this.r(x, y, w, h, (i, j) => (i === 0 || j === 0 ? P.brass[4] : i === w - 1 || j === h - 1 ? P.brass[1] : 0x1e3a2e));
    for (let i = 2; i < w - 2; i++) {
      const j = Math.round(h / 2 + Math.sin(i * 0.9 + seed) * (h / 4));
      this.s(x + i, y + j, P.brass[5]);
      if (i % 3 === 0) this.s(x + i, y + j - 2, P.brass[4]);
    }
  }
  /** What stands on a low table where drink is served: flasks and cups, or a tray of coffee. */
  private lowBoard(x0: number, y0: number, seed: number) {
    const { P } = this;
    if (this.p.styles.bar?.startsWith("game")) {
      this.game(this.p.styles.bar.slice(5) || "chohan", x0 + 1, y0, 15, seed);
      return;
    }
    if ((this.p.styles.bar ?? "ale") === "chai" || (this.p.styles.bar ?? "ale") === "tea") {
      this.vase(x0 + 6, y0 + 4, 5, (t) => 2.6 - Math.abs(t - 0.4) * 2, this.p.styles.bar === "chai" ? [0x1a2a5a, 0x2a4a8a, 0x5a7ab8, 0xc8d4e4, 0xe8eef4, 0xffffff] : P.pale);
      for (const dx of [10, 13]) this.r(x0 + dx, y0 + 1, 2, 2, (_i, j) => (j === 0 ? 0xe8b070 : 0xb05a20));
      return;
    }
    if ((this.p.styles.bar ?? "ale") === "coffee") {
      this.r(x0 + 3, y0 + 1, 11, 3, (i, j) => (j === 0 ? P.brass[5] : i === 0 || i === 10 ? P.brass[2] : P.brass[4]));
      for (const dx of [5, 9]) this.r(x0 + dx, y0, 2, 2, (_i, j) => (j === 0 ? P.linen[5] : P.acc[3]));
      if (seed % 2) this.vase(x0 + 13, y0 + 2, 5, (t) => 1.8 - t * 0.6, P.brass);
      return;
    }
    this.tokkuri(x0 + 5, y0 + 4, seed);
    this.choko(x0 + 9, y0 + 3);
    this.r(x0 + 13, y0 - 3, 3, 5, (i, j) => (j === 0 || j === 4 ? P.wood[1] : i === 2 ? P.paper[3] : P.paper[5]));
    this.lights.push({ x: x0 + 14, y: y0 - 2, c: 0xffc070, rad: 34, k: 0.8, phase: seed % 70 });
    if (seed % 2) this.choko(x0 + 12, y0 + 4);
    this.r(x0 + 2, y0 + 3, 2, 1, 0x8a5a3a);
  }
  /** A cup on its saucer, white china. */
  private cup(x: number, base: number) {
    const { P } = this;
    this.r(x - 1, base, 6, 1, (i) => (i === 0 ? P.linen[5] : i === 5 ? P.linen[2] : P.linen[4]));
    this.r(x, base - 3, 4, 3, (i, j) => (j === 0 ? 0x4a2a18 : i === 0 ? P.linen[5] : i === 3 ? P.linen[2] : P.linen[4]));
    this.s(x + 4, base - 2, P.linen[3]);
  }
  /** A pint glass of beer under its head. */
  private pint(x: number, base: number, seed: number) {
    const ale = seed % 3 === 2 ? [0x1a0e08, 0x2a160c, 0x3a2010] : [0x8a4a10, 0xb86a18, 0xd8922a];
    this.r(x, base - 6, 3, 6, (i, j) => (j === 0 ? 0xf0ece0 : j === 5 ? ale[0] : i === 0 ? ale[2] : ale[1]));
    this.s(x, base - 7, 0xf8f4ea);
    this.s(x + 1, base - 7, 0xe8e2d4);
  }
  /** A pastry or cake on the counter or a plate: a croissant's curl, a muffin, a slice. */
  private pastry(x: number, base: number, k: number) {
    const crust = [0x5a2e10, 0x8a4a18, 0xb8702a, 0xd89a48, 0xecc070, 0xf8e0a0];
    if (k % 3 === 0) {
      for (let i = 0; i < 6; i++) this.s(x + i, base - 1 - (i > 0 && i < 5 ? 1 : 0), crust[i % 2 ? 3 : 4]);
      this.r(x + 1, base - 1, 4, 1, crust[2]);
    } else if (k % 3 === 1) {
      this.r(x, base - 2, 4, 2, (i) => (i === 3 ? 0x6a3a1a : 0x9a5a2a));
      this.r(x, base - 4, 4, 2, (i, j) => (j === 0 && i > 0 && i < 3 ? crust[5] : crust[3]));
    } else {
      this.r(x, base - 3, 5, 3, (i, j) => (j === 0 ? 0xf4e8f0 : j === 1 ? 0xd85a7a : i === 4 ? crust[1] : crust[3]));
    }
  }
  /** What a modern serving house keeps against its back wall: the café's
   * cups and coffee, a bar's mirror and bottles, a diner's urn and pies. */
  private backBar(drink: string, X: number, base: number, PW: number, seed: number) {
    const { P } = this, W = P.wood;
    if (drink !== "cafe" && drink !== "beer" && drink !== "diner") return false;
    const steel = drink === "diner";
    // The low back counter.
    this.r(X + 1, base - 11, PW - 2, 2, (_i, j) => (steel ? CHROME[j ? 3 : 5] : W[j ? 3 : 5]));
    this.r(X + 1, base - 9, PW - 2, 9, (i, j) => (i === 0 || i === PW - 3 || j === 8 ? (steel ? CHROME[0] : W[0]) : (i - 1) % 12 === 0 ? (steel ? CHROME[1] : W[1]) : steel ? CHROME[j < 2 ? 4 : 2] : W[j < 2 ? 3 : 2]));
    if (drink === "beer") {
      // A mirror in a frame, two glass shelves of bottles across it.
      const my = base - 34;
      this.r(X + 2, my, PW - 4, 22, (i, j) => (i === 0 || j === 0 || i === PW - 5 || j === 21 ? W[1] : (i + j) % 17 < 2 ? 0xc8d4d8 : 0x7e8e94 - (j > 11 ? 0x0a0a0a : 0)));
      for (const sy of [my + 9, my + 20]) {
        this.r(X + 3, sy, PW - 6, 1, 0xd8e4e8);
        for (let k = 0; k < (PW - 8) / 4; k++) {
          const bx = X + 4 + k * 4, c = [0x2a6a3a, 0x8a4a1a, 0xc8d4cc, 0x5a2a1a, 0x3a5a2a][(k * 3 + seed + sy) % 5], h = 6 + ((k + seed) % 2);
          this.r(bx, sy - h + 2, 2, h - 2, (i) => (i ? scale(c, 0.7) : c));
          this.s(bx, sy - h, c);
          this.s(bx, sy - h + 1, c);
          this.s(bx, sy - h + 3, 0xf0e8d0);
        }
      }
      for (let k = 0; k < 3; k++) this.pint(X + 6 + k * 6, base - 11, k + seed);
      return true;
    }
    if (drink === "diner") {
      // A pie shelf above, plates stacked and the coffee urn below.
      const sy = base - 24;
      this.r(X + 2, sy, PW - 4, 2, (_i, j) => CHROME[j ? 2 : 4]);
      for (let k = 0; k < Math.floor((PW - 6) / 11); k++) {
        const px = X + 4 + k * 11;
        this.r(px, sy - 3, 9, 3, (i, j) => (j === 0 ? (i % 2 ? 0xe8b060 : 0xd89848) : j === 1 ? [0x8a2a3a, 0xc89a3a, 0x5a3a8a][(k + seed) % 3] : 0xb8702a));
      }
      this.vase(X + 8, base - 11, 12, (t) => (t > 0.85 ? 2 : 3.4), CHROME);
      this.r(X + 11, base - 16, 2, 1, CHROME[1]);
      for (let k = 0; k < 4; k++) this.r(X + PW - 14, base - 12 - k, 8, 1, k % 2 ? P.linen[4] : P.linen[5]);
      return true;
    }
    // Café: a shelf of cups and coffee above, the grinder or the urn below.
    const sy = base - 25;
    this.r(X + 2, sy, PW - 4, 2, (_i, j) => W[j ? 1 : 4]);
    for (let k = 0; k < (PW - 8) / 6; k++) {
      const x = X + 4 + k * 6;
      if ((k + seed) % 3 === 0) this.r(x, sy - 7, 4, 7, (i, j) => (j === 0 ? P.acc[2] : j === 3 ? P.linen[5] : i === 3 ? scale(P.acc[3], 0.7) : P.acc[3]));
      else { this.cup(x, sy - 1); this.cup(x, sy - 4); }
    }
    // The grinder: a hopper of beans on a squat body.
    const gx = X + PW - 12;
    this.r(gx, base - 19, 6, 8, (i, j) => (j < 3 ? (i === 0 || i === 5 ? 0x2a1a10 : 0x5a3018) : i === 0 ? CHROME[1] : i === 5 ? CHROME[2] : CHROME[4]));
    for (let k = 0; k < 4; k++) this.cup(X + 5 + k * 6, base - 11);
    return true;
  }
  /** The top of a modern serving counter, and its front where it is not boards. */
  private modernCounter(drink: string, X: number, ty: number, top: number, d: number, fy: number, fh: number, PW: number, seed: number) {
    const { P } = this;
    if (drink === "beer") {
      // Handpumps on the bar, a drip tray, pints drawn.
      for (let k = 0; k < 3; k++) {
        const hx = X + 6 + k * 5;
        this.r(hx, ty - 3, 1, 8, CHROME[3]);
        this.r(hx - 1, ty - 10, 3, 7, (i, j) => (j === 0 ? P.linen[5] : i === 2 ? scale([P.acc[3], P.wood[3], P.acc2[3]][k], 0.7) : [P.acc[3], P.wood[3], P.acc2[3]][k]));
        this.r(hx - 1, ty - 7, 3, 2, P.linen[5]);
      }
      this.r(X + 4, ty + 5, 16, 1, CHROME[2]);
      for (let k = 0; k < Math.floor((PW - 30) / 7); k++) this.pint(X + 26 + k * 7, ty + 6, seed + k);
      return true;
    }
    if (drink === "diner") {
      // A pale laminate top, a chrome band and a coloured panel down the front.
      this.r(X, top, PW, d, (i, j) => (i === 0 || i === PW - 1 ? CHROME[1] : j === 0 ? 0xf4f0e8 : (i * 7 + j * 3) % 11 === 0 ? 0xc8d0d4 : 0xe4e0d8));
      this.r(X, fy, PW, 2, (_i, j) => CHROME[j ? 2 : 5]);
      this.r(X, fy + 2, PW, fh - 6, (i, j) => (i === 0 || i === PW - 1 ? 0x2a1a1a : j % 6 === 5 ? CHROME[3] : P.acc[j < 2 ? 4 : 3]));
      // A pie under a glass dome, the napkins, ketchup and mustard, the till.
      const cx = X + 9;
      this.r(cx - 5, ty + 4, 11, 1, CHROME[4]);
      this.r(cx - 4, ty + 1, 9, 3, (_i, j) => (j === 0 ? 0xe8b060 : j === 1 ? 0x8a2a3a : 0xb8702a));
      for (let j = 0; j < 9; j++) {
        const n = Math.round(Math.sqrt(Math.max(0, 1 - (j / 9) ** 2)) * 5);
        this.s(cx - n, ty + 3 - j, 0xd8e8f0);
        this.s(cx + n, ty + 3 - j, 0xa8b8c0);
      }
      this.s(cx, ty - 7, CHROME[5]);
      this.r(X + 18, ty + 1, 4, 4, (i) => (i === 0 ? CHROME[5] : CHROME[3]));
      this.r(X + 19, ty, 2, 1, 0xf8f8f8);
      this.r(X + 24, ty, 2, 5, (_i, j) => (j === 0 ? 0xf0f0f0 : 0xc82a1a));
      this.r(X + 27, ty, 2, 5, (_i, j) => (j === 0 ? 0xf0f0f0 : 0xe8c020));
      this.till(X + PW - 14, ty + 5);
      return true;
    }
    if (drink !== "cafe") return false;
    // The espresso machine from 1900s Milan; before it, a coffee urn.
    if (this.p.styles.machine !== "urn") {
      const mx = X + 4, my = ty - 9;
      this.r(mx, my, 16, 13, (i, j) => (j === 0 ? CHROME[5] : i === 0 ? CHROME[4] : i === 15 ? CHROME[1] : j === 12 ? CHROME[1] : j < 4 ? CHROME[3] : j === 4 ? P.acc[2] : j === 5 ? P.acc[4] : CHROME[i % 5 === 1 ? 4 : 2]));
      for (const gx of [mx + 3, mx + 10]) {
        this.r(gx, my + 7, 3, 2, 0x2a2a2e);
        this.r(gx - 1, my + 9, 5, 1, CHROME[1]);
        this.cup(gx, ty + 5);
      }
      this.smoke.push({ x: mx + 8, y: my - 2 });
    } else {
      this.vase(X + 10, ty + 5, 15, (t) => (t < 0.1 ? 2 : t < 0.8 ? 4.5 - Math.abs(t - 0.45) * 3 : 1.8), P.brass);
      this.r(X + 14, ty - 2, 3, 1, P.brass[3]);
      this.smoke.push({ x: X + 10, y: ty - 11 });
    }
    // The pastry case: a glass box, the day's baking on two trays.
    const cx = X + PW - 22;
    this.r(cx, ty - 7, 20, 12, (i, j) => (i === 0 || i === 19 || j === 0 ? P.wood[1] : j === 11 ? P.wood[1] : j === 5 ? 0xd8e0e4 : (i + j) % 9 === 0 ? 0xeef4f8 : 0xb8c8d0));
    for (let k = 0; k < 3; k++) {
      this.pastry(cx + 2 + k * 6, ty - 2, k + seed);
      this.pastry(cx + 2 + k * 6, ty + 4, k + seed + 1);
    }
    return true;
  }
  /** A cash register on the counter, from the 1880s. */
  private till(x: number, base: number) {
    this.r(x, base - 7, 10, 7, (i, j) => (j === 0 ? CHROME[5] : i === 0 ? CHROME[4] : i === 9 ? CHROME[1] : j < 3 ? CHROME[3] : (i + j) % 2 ? 0x2a2a2e : CHROME[4]));
    this.r(x + 2, base - 10, 6, 3, (i, j) => (j === 0 ? CHROME[5] : i === 0 ? CHROME[3] : 0x1a3a2a));
  }
  /** What stands on a tavern board: pots, a jug, the candle, a pipe, a spill. */
  private tavernBoard(X: number, ty: number, PW: number, seed: number) {
    const { P } = this;
    const drink = this.p.styles.bar ?? "ale";
    if (drink === "cafe") {
      this.cup(X + 7, ty + 5);
      this.r(X + PW - 14, ty + 5, 8, 1, P.linen[4]);
      this.pastry(X + PW - 13, ty + 5, seed);
      if (seed % 2) this.cup(X + 13, ty + 4);
      return;
    }
    if (drink === "beer") {
      this.r(X + 7, ty + 5, 5, 1, P.acc[4]);
      this.pint(X + 8, ty + 5, seed);
      this.pint(X + PW - 12, ty + 6, seed + 1);
      return;
    }
    if (drink === "diner") {
      this.r(X + 5, ty + 5, 9, 1, P.linen[3]);
      this.r(X + 6, ty + 2, 7, 3, (_i, j) => (j === 0 ? 0xc8803a : j === 1 ? 0x5a8a2a : 0x7a3a1a));
      this.cup(X + PW - 14, ty + 5);
      this.r(X + PW - 7, ty, 2, 5, (_i, j) => (j === 0 ? 0xf0f0f0 : 0xc82a1a));
      return;
    }
    if (drink.startsWith("game")) {
      this.game(drink.slice(5) || "dice", X + 4, ty, PW - 8, seed);
      this.candle(X + PW - 6, ty + 5, seed);
      return;
    }
    if (drink !== "ale") {
      // Gourd cups and clay mugs, wooden keros, or a teapot and its cups.
      for (let k = 0; k < Math.floor((PW - 8) / 8); k++) {
        const x = X + 5 + k * 8, b = ty + 5 + (k & 1);
        if (drink === "tea") {
          if (k % 3 === 0) this.vase(x + 2, b, 4, (t) => 2.4 - Math.abs(t - 0.4) * 1.6, P.pale);
          else this.r(x, b - 2, 3, 2, (_i, j) => (j === 0 ? P.linen[5] : P.linen[3]));
        } else if (drink === "chicha") this.r(x, b - 4, 4, 4, (i, j) => (j === 0 ? P.wood[5] : j === 2 ? P.acc[3] : i === 0 ? P.wood[4] : P.wood[2]));
        else if (k % 2) this.r(x, b - 3, 5, 3, (i, j) => (j === 0 ? 0xc8a050 : i === 4 ? 0x6a4a1a : 0x9a7a3a));
        else this.vase(x + 2, b, 4, () => 2, P.clay);
      }
      if (drink !== "tea") this.candle(X + (PW >> 1), ty + 5, seed);
      return;
    }
    const slots = Math.floor((PW - 8) / 9);
    const lamp = Math.floor(slots / 2);
    for (let k = 0; k < slots; k++) {
      const x = X + 5 + k * 9 + Math.floor(hash(k, 1, seed) * 3), b = ty + 5 + (k & 1);
      const pick = hash(k, 2, seed);
      if (k === lamp) this.candle(x + 2, b, seed + k);
      else if (pick < 0.45) this.mug(x, b, pick < 0.3 ? 0 : 1);
      else if (pick < 0.6) this.jug(x + 3, b + 1);
      else if (pick < 0.75) {
        for (let i = 0; i < 7; i++) this.s(x + i, b - 1 - (i >> 2), P.linen[5]);
        this.s(x + 6, b - 3, P.linen[4]);
      } else if (pick < 0.85) this.dim(x, b - 3, 5, 2, 0.82);
    }
  }
  /** Blit a hand-drawn sprite at (x, y), its letters resolved to this room's ramps. */
  private sprite(name: string, x: number, y: number, over: Record<string, number[]> = {}, swap: Record<string, string> = {}) {
    const P = this.P as unknown as Record<string, number[]>;
    const band = this.p.finish === 0 ? this.P.straw : this.p.finish === 2 ? this.P.brass : this.P.iron;
    const rows = SPRITES[name] ?? FIT_GRIDS[name] ?? WIDE.get(name)!;
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const ch = swap[row[i]] ?? row[i];
        if (ch === ".") continue;
        const own = this.ink?.[ch];
        if (own !== undefined) {
          this.s(x + i, y + j, own);
          continue;
        }
        if (ch === "#") {
          // The line round an older sprite: a deep brown of the room's wood, not black.
          this.s(x + i, y + j, scale(this.P.wood[1], 0.8));
          continue;
        }
        const [ramp, k] = LETTERS[ch];
        this.s(x + i, y + j, (over[ramp] ?? (ramp === "band" ? band : P[ramp] ?? FIXED[ramp]))[k]);
      }
    });
    return rows.length;
  }
  /** A household's dresser: wood and clay for the poor, pewter, then painted plates. */
  private dresser(q: Prop, X: number, oy: number, PW: number) {
    const name = q.w === 1 ? "dresser1" : "dresser", y = oy + 12 - SPRITES[name].length;
    this.sprite(name, X, y);
    const ware = this.p.styles.lamp ? ["plate", "mugm", "can", "jarm", "plate", "cereal"] : [["bowl", "jug", "mug", "loaf"], ["plate-pewter", "jug", "mug", "bowl"], ["plate", "jug", "plate", "candlestick"]][this.p.finish];
    for (const foot of [16, 30]) this.stand(ware, X + 3, X + PW - 4, y + foot, q.seed + foot * 7);
  }
  /** Goods stood along a shelf or board, singly or in pairs of a kind, as a shelf is stacked. */
  private stand(goods: string[], x0: number, x1: number, foot: number, seed: number) {
    for (let x = x0, k = 0; ; k++) {
      const name = goods[(seed + k) % goods.length], g = SPRITES[name] ?? FIT_GRIDS[name], w = g[0].length;
      for (let n = hash(k, seed % 977, 5) < 0.4 ? 2 : 1; n > 0; n--, x += w + 1) {
        if (x + w - 1 > x1) return;
        this.sprite(name, x, foot - g.length);
      }
    }
  }
  /** A piece of a shop fitted from drawn grids (`FITS`): a wall unit, the counter, a floor group or a hung sign. */
  private fitted(fit: Fit, q: Prop, X: number, Y: number, PW: number, oy: number) {
    this.ink = fit.ink;
    const base = Y + T - 2;
    const stand = this.stand.bind(this);
    if (q.kind === "stock" && q.w === 1) {
      const name = fit.narrow![q.x % fit.narrow!.length], g = FIT_GRIDS[name];
      this.sprite(name, X + ((T - g[0].length) >> 1), base - g.length);
    } else if (q.kind === "stock") {
      const u = fit.wall[this.props.filter((o) => o.kind === "stock" && o.w > 1 && o.room === q.room).indexOf(q) % fit.wall.length], y = base - FIT_GRIDS[u.grid].length;
      this.sprite(u.grid, X, y);
      if (u.grid === "concessions-menu" || u.grid === "boxoffice-board" || u.grid === "overlook-keyrack") this.lights.push({ x: X + 16, y: y + 11, c: 0xffe8a4, rad: 40, k: 0.75, phase: -1 });
      for (const [x0, x1, foot] of u.shelves ?? []) stand(u.goods ?? [], X + x0, X + x1, y + foot, q.seed + foot * 7);
    } else if (q.kind === "shopcounter") {
      const c = fit.counter, y = Y + T - FIT_GRIDS[c.grid].length;
      this.sprite(this.stretch(c.grid, PW, 8), X, y);
      // The first piece at one end, the rest spaced along the board while they fit.
      const wide = (name: string) => FIT_GRIDS[name][0].length;
      let n = 0;
      for (let sum = 0; n < c.goods.length && sum + wide(c.goods[n]) + (n + 2) * 3 <= PW - 6; n++) sum += wide(c.goods[n]);
      const [first, ...rest] = c.goods.slice(0, n), order = [...rest.map((_, i) => rest[(i + q.seed) % rest.length]), first];
      const gap = (PW - 6 - order.reduce((a, name) => a + wide(name), 0)) / (order.length + 1);
      let x = X + 3 + gap;
      for (const name of order) {
        this.sprite(name, Math.round(x), y + c.top - FIT_GRIDS[name].length);
        if (name.endsWith("-lamp")) this.lights.push({ x: Math.round(x + wide(name) / 2), y: y + c.top - FIT_GRIDS[name].length + 3, c: 0xffc070, rad: 46, k: 1.1, phase: q.seed % 60 });
        x += wide(name) + gap;
      }
    } else if (q.kind === "display") {
      const name = fit.floor[this.props.filter((o) => o.kind === "display").indexOf(q) % fit.floor.length], g = FIT_GRIDS[name];
      const gx = X + ((PW - g[0].length) >> 1), gy = base - g.length;
      this.sprite(name, gx, gy);
      if (name === "concessions-arcade") this.lights.push({ x: gx + (g[0].length >> 1), y: gy + 10, c: 0x5ad8f0, rad: 28, k: 0.65, phase: (q.seed % 40) + 1 });
    } else {
      const name = fit.hung[this.props.filter((o) => o.kind === "frame").indexOf(q) % fit.hung.length], g = FIT_GRIDS[name];
      const gx = X + 8 - (g[0].length >> 1), gy = oy - 38;
      this.sprite(name, gx, gy);
      if (name.includes("-poster-")) this.lights.push({ x: gx + (g[0].length >> 1), y: gy + (g.length >> 1), c: 0xffe4a8, rad: 30, k: 0.55, phase: -1 });
    }
    this.ink = undefined;
  }
  /** The top of the wall behind a piece: where a flue or a hanging line meets the ceiling. */
  private ceiling(q: Prop) {
    const { w } = this.plan;
    let y = q.y;
    while (y > 0 && this.mask[(y - 1) * w + q.x]) y--;
    return this.oy + y * T - WH;
  }
  /** The shape of someone asleep under the covers, their head (drawn by the
   * scene) on the bolster at (hx, hy): a lit ridge rising and falling as they
   * breathe, a shaded flank, the sheet turned down at the shoulder. */
  private sleeper(hx: number, hy: number, cover: number[], len: number) {
    const { P } = this;
    const breath = Math.sin(this.t * 1.7 + hx * 0.3) > 0.2 ? 1 : 0;
    for (let i = 0; i < len; i++) {
      const x = hx + 7 + i, chest = i < len * 0.45 ? breath : 0, taper = i > len - 3 ? 1 : 0;
      this.s(x, hy - 2 - chest + taper, cover[5]);
      this.s(x, hy - 1 - chest + taper, cover[4]);
      for (let j = hy - chest + taper; j <= hy + 3; j++) this.s(x, j, cover[j > hy + 2 ? 2 : 3]);
      this.s(x, hy + 4, cover[1]);
    }
    for (let j = -3; j <= 4; j++) {
      this.s(hx + 5, hy + j, P.linen[j === -3 ? 5 : 4]);
      this.s(hx + 6, hy + j, P.linen[j === 4 ? 2 : 3]);
    }
    this.zz.push({ x: hx + 3, y: hy - 13 });
  }
  /** The day's offering for a god of another tradition, on its table or tray. */
  private offering(style: string, cx: number, base: number) {
    const { P } = this, W = P.wood;
    const dot = (x: number, y: number, c: number, hi: number) => (this.r(x, y, 2, 2, c), this.s(x, y, hi));
    if (style === "egypt") {
      // A stone offering table heaped with loaves, a trussed duck and lettuces.
      this.r(cx - 7, base - 6, 15, 6, (i, j) => (j === 0 ? P.stone[5] : j === 5 ? P.stone[1] : i === 0 ? P.stone[4] : P.stone[3]));
      this.r(cx - 1, base - 3, 3, 2, P.stone[1]);
      this.sprite("loaf", cx - 7, base - 10);
      this.r(cx - 1, base - 11, 5, 4, (i, j) => (j === 0 ? 0xc8946a : i === 4 ? 0x7a4a2a : 0xa87048));
      this.s(cx + 4, base - 11, 0x6a3a1a);
      for (const [x, y] of [[cx + 5, base - 9], [cx + 3, base - 13]]) this.r(x, y, 3, 3, (i, j) => (i + j < 2 ? 0x6ab04a : 0x3a7a2a));
      return;
    }
    const tray = style === "flowers" || style === "kola";
    if (tray) this.r(cx - 7, base - 3, 15, 3, (i, j) => (j === 0 ? P.brass[5] : i === 0 || i === 14 ? P.brass[2] : P.brass[3]));
    else if (style === "fruit") {
      // A red lacquer table on short legs.
      for (const lx of [cx - 6, cx + 5]) this.r(lx, base - 5, 2, 5, 0x5a1410);
      this.r(cx - 7, base - 7, 15, 2, (_i, j) => (j ? 0x8a2018 : 0xb83a2a));
    } else this.r(cx - 7, base - 5, 15, 5, (i, j) => (j === 0 ? P.stone[5] : j === 4 ? P.stone[1] : i === 0 ? P.stone[4] : P.stone[3]));
    const top = base - (tray ? 3 : style === "fruit" ? 7 : 5);
    switch (style) {
      case "fruit":
        // A stacked pyramid of oranges and peaches on a plate, and a cup of tea.
        this.r(cx - 6, top - 1, 8, 1, 0xe0e0d8);
        for (const [i, j] of [[0, 0], [2, 0], [4, 0], [1, 1], [3, 1], [2, 2]]) dot(cx - 5 + i, top - 3 - j * 2, (i + j) % 3 ? 0xe0801a : 0xe89a6a, 0xf8c060);
        this.r(cx + 3, top - 3, 3, 3, (i) => (i ? 0xd0d0c8 : 0xf0f0e8));
        return;
      case "flowers":
        // Marigold heads and jasmine strung in a garland, a small lamp burning.
        for (let i = 0; i < 12; i++) this.s(cx - 6 + i, top - 1 - (i % 3 === 1 ? 1 : 0), [0xf0a020, 0xe06020, 0xf8f0e0][i % 3]);
        for (const [x, y] of [[-5, -3], [-3, -4], [-1, -3], [1, -4]]) dot(cx + x, top + y, 0xe8901a, 0xf8c040);
        this.r(cx + 4, top - 2, 3, 2, P.brass[4]);
        this.g(cx + 5, top - 3, 0xffd060);
        return;
      case "maize":
        // Ears of maize laid on the stone, husks still green.
        for (let k = 0; k < 3; k++) {
          const x = cx - 6 + k * 4;
          this.r(x, top - 3, 4, 2, (i) => (i === 3 ? 0x5a8a3a : (i + k) % 2 ? 0xe8c040 : 0xd0a020));
          this.s(x + 4, top - 2, 0x7aaa4a);
        }
        this.r(cx - 4, top - 5, 4, 2, (i) => (i === 3 ? 0x5a8a3a : i % 2 ? 0xc84a3a : 0x8a2a3a));
        return;
      case "spondylus":
        // Red thorny-oyster shells, the most precious gift on the Andean coast.
        for (const [x, y] of [[-6, -2], [-2, -3], [2, -2], [-4, -5]]) {
          this.r(cx + x, top + y, 4, 2, (i) => (i === 0 ? 0xf0a080 : 0xd04a2a));
          this.s(cx + x + 1, top + y - 1, 0xe86040);
        }
        return;
      case "libation":
        // A wine jug, a shallow bowl for pouring, and figs and cakes laid by.
        this.vase(cx - 3, top, 9, (t) => 3 - Math.abs(t - 0.35) * 3 + (t > 0.8 ? 0.4 : 0), P.clay);
        this.r(cx + 1, top - 1, 5, 1, P.brass[4]);
        this.r(cx + 2, top - 2, 3, 1, P.brass[5]);
        for (const [x, c] of [[5, 0x5a2a4a], [3, 0xc8a050]] as const) dot(cx + x - 1, top - 4, c, c === 0x5a2a4a ? 0x8a4a6a : 0xe8c880);
        return;
      case "chicha":
        // A jar of maize beer and a cup poured out for the god.
        this.vase(cx - 2, top, 9, (t) => 3.6 - Math.abs(t - 0.4) * 3 + (t > 0.85 ? 0.6 : 0), P.clay);
        this.r(cx + 3, top - 4, 3, 4, (i) => (i ? 0x9a6a2a : 0xc8a050));
        this.r(cx + 3, top - 4, 3, 1, 0xe0c890);
        return;
      case "kola":
        // A carved wooden bowl of kola nuts beside a gourd of palm wine.
        this.vase(cx - 2, top, 4, (t) => 4.5 - t * 1.5 - (t < 0.3 ? (0.3 - t) * 6 : 0), W, true);
        for (const [x, c] of [[-4, 0xc06a5a], [-2, 0xe0c8a0], [0, 0xb05a4a]] as const) this.r(cx + x, top - 5, 2, 1, c);
        this.vase(cx + 5, top, 7, (t) => 2.6 - Math.abs(t - 0.35) * 3.6 + (t > 0.7 ? 0.2 : 0), P.straw);
        return;
    }
  }
  /** A sprite rocked to one side, or lying where it fell. */
  private fallen(name: string, x: number, y: number, q: Prop) {
    const rows = SPRITES[name], h = rows.length, P = this.P as unknown as Record<string, number[]>;
    const side = q.lean ?? (q.seed % 2 ? 1 : -1);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        if (row[i] === ".") continue;
        const [ramp, k] = LETTERS[row[i]];
        // Fallen, the seat faces sideways and the legs point along the floor.
        const [px, py] = q.tipped
          ? [side > 0 ? x + 2 + j : x + row.length - 3 - j, y + h - row.length + i + 1]
          : [x + i + side * Math.round((h - 1 - j) / 4), y + j + (j < 3 ? 1 : 0)];
        this.s(px, py, P[ramp][k]);
      }
    });
  }
  /** What is left of a piece after the axe: boards, shards or a slumped heap. */
  private wreck(q: Prop) {
    const { P } = this, X = S + q.x * T, Y = this.oy + q.y * T, w = q.w * T, d = Math.max(1, q.d) * T;
    const clay = ["jars", "claybin", "plant"].includes(q.kind), soft = ["basket", "sacks", "pack"].includes(q.kind);
    const R = clay ? P.clay : soft ? P.straw : P.wood;
    this.dim(X + 1, Y + d - 9, w - 2, 7, 0.78);
    const n = clay ? 9 * q.w : soft ? 4 * q.w : 5 * q.w + 2;
    for (let k = 0; k < n; k++) {
      const cx = X + 3 + hash(k, 1, q.seed) * (w - 8), cy = Y + d - 10 + hash(k, 2, q.seed) * 7;
      if (clay) {
        // Curved shards, bright on the broken edge.
        const len = 2 + ((hash(k, 3, q.seed) * 3) | 0);
        for (let i = 0; i < len; i++) {
          this.s(cx + i, cy - (i === 0 || i === len - 1 ? 0 : 1), R[i === 0 ? 5 : 3]);
          this.s(cx + i, cy + 1, R[1]);
        }
        continue;
      }
      const a = (hash(k, 3, q.seed) - 0.5) * (soft ? 0.5 : 1.5), len = (soft ? 6 : 5) + hash(k, 4, q.seed) * (soft ? 5 : 7);
      for (let i = 0; i < len; i++) {
        const x = cx + Math.cos(a) * i, y = cy + Math.sin(a) * i * 0.6;
        this.s(x, y - 1, R[i < 1 ? 5 : 4]);
        this.s(x, y, R[soft ? 3 : 2 + (k % 2)]);
        this.s(x, y + 1, R[1]);
      }
      // A split end, paler where the wood tore.
      if (!soft) this.s(cx + Math.cos(a) * len, cy + Math.sin(a) * len * 0.6 - 1, P.linen[4]);
    }
  }
  private disc(cx: number, cy: number, rr: number, R: number[]) {
    for (let j = -rr; j <= rr; j++)
      for (let i = -rr; i <= rr; i++) {
        const q = i * i + j * j;
        if (q > rr * rr + rr * 0.6) continue;
        const k = (i + j) / (2 * rr + 0.01);
        this.s(cx + i, cy + j, R[q > (rr - 1) * (rr - 1) + 1 ? 1 : k < -0.35 ? 5 : k < 0 ? 4 : k < 0.4 ? 3 : 2]);
      }
  }

  private paint() {
    const { p, P, W, H, oy } = this;
    this.col.fill(0x120d16);
    this.ids.fill(-1);
    this.glow.fill(0);
    this.lights = [];
    this.fires = [];
    this.flames = [];
    this.beams = [];
    this.smoke = [];
    this.zz = [];
    this.notes = [];
    this.birds = [];
    this.cur = -1;
    const { mask } = this, w = p.w, d = p.d;
    const inside = (cx: number, cy: number) => cx >= 0 && cy >= 0 && cx < w && cy < d && mask[cy * w + cx] > 0;
    const solid = new Uint8Array(W * H);
    const { cells, rooms } = this.plan;
    for (const r of rooms) r.hour = p.hour;
    for (let cy = 0; cy < d; cy++)
      for (let cx = 0; cx < w; cx++) {
        if (!inside(cx, cy)) continue;
        const rp = rooms[Math.max(0, cells[cy * w + cx])], P = this.palettes[Math.max(0, cells[cy * w + cx])], court = courtParams(rp);
        const soft = rp.floorPattern === "carpet" || rp.floorPattern === "mat" || rp.floorPattern === "paper" || rp.floorPattern === "overlook-hex" || rp.floorPattern === "snow-ground";
        const earthy = rp.floorPattern === "earth" || rp.floorPattern === "sand" || rp.floorPattern === "rushes";
        const n = !inside(cx, cy - 1), so = !inside(cx, cy + 1), we = !inside(cx - 1, cy), ea = !inside(cx + 1, cy);
        for (let j = 0; j < T; j++)
          for (let i = 0; i < T; i++) {
            const u = cx * T + i, v = cy * T + j;
            const open = mask[cy * w + cx] === 2;
            let c = floorColor(open ? court : rp, P, u, v);
            const wv = soft ? 0 : wearAt(this.worn, w, d, u / T, v / T);
            if (wv > 0.04) c = mix(c, P.floor[4], Math.min(0.3, wv * ((earthy ? 0.24 : 0.12) + rp.wear * 0.25)));
            if (open) {
              // A kerb where the court meets the roofed floor, and the eave's shadow on it.
              const rn = cy > 0 && mask[(cy - 1) * w + cx] === 1, rs = cy < d - 1 && mask[(cy + 1) * w + cx] === 1;
              const rw = cx > 0 && mask[cy * w + cx - 1] === 1, re = cx < w - 1 && mask[cy * w + cx + 1] === 1;
              if ((rn && j < 2) || (rs && j > T - 3) || (rw && i < 2) || (re && i > T - 3)) c = mix(c, (rn && j === 0) || (rw && i === 0) ? P.stone[4] : P.stone[2], 0.4);
              else if (rn && j < 6) c = scale(c, 0.82);
            }
            const e = Math.min(n ? j : 9, so ? T - 1 - j : 9, we ? i : 9, ea ? T - 1 - i : 9);
            if (e < 4) c = scale(c, 0.72 + e * 0.07);
            this.s(S + u, oy + v, c);
            solid[(oy + v) * W + S + u] = 1;
          }
      }
    this.decals(inside);
    if (p.finish === 2 && ["tile", "terrazzo", "parquet", "plank", "flag", "herringbone", "terracotta", "checker-marble"].includes(p.floorPattern)) this.inlay(inside);
    const sideDoorCells = new Set<string>();
    for (const dw of this.plan.doorways) if (dw.side) for (const [x, y] of dw.cells) sideDoorCells.add(`${x},${y}`);
    // A back wall stands on every floor cell with nothing behind it (excluding horizontal side-doorway necks,
    // which pass cleanly through a partition wall with a framed wooden archway instead of a floating wall slab).
    const walled = (cx: number, cy: number) => inside(cx, cy) && !inside(cx, cy - 1) && !sideDoorCells.has(`${cx},${cy}`);
    for (let cy = 0; cy < d; cy++)
      for (let cx = 0; cx < w; cx++) {
        if (!walled(cx, cy)) continue;
        const ri = Math.max(0, cells[cy * w + cx]), rp = rooms[ri], P = this.palettes[ri];
        const base = oy + cy * T, lEdge = !walled(cx - 1, cy), rEdge = !walled(cx + 1, cy);
        const beam = rp.windowStyle === "shoji" && rp.shape !== "terrace";
        for (let j = 0; j < (rp.shape === "terrace" ? 7 : WH); j++)
          for (let i = 0; i < T; i++) {
            let c = wallColor(rp, P, cx * T + i, j);
            if (beam) {
              const u = lEdge && i < 5 ? i : rEdge && i >= T - 5 ? i + 4 - T : (cx * T + i + 2) % (3 * T);
              if (u >= 0 && u < 4)
                c = P.wood[j === 0 || j === 40 && u === 2 ? 0 : 4 - u];
              else if (j >= 42 || j === 11 || j === 12)
                c = P.wood[j === 42 || j === 11 ? 1 : j === 46 || j === 12 ? 4 : (i + cx * T) % 19 ? 2 : 3];
              else if (j >= 39 || u === 4 || u === -1) c = scale(c, 0.72);
              else if (j <= 10 && j >= 5) c = P.wood[i % 4 ? 2 : 1];
            }
            if ((lEdge && i < 2) || (rEdge && i > T - 3)) c = scale(c, 0.55 + 0.35 * (j / WH));
            this.s(S + cx * T + i, base - 1 - j, c);
            solid[(base - 1 - j) * W + S + cx * T + i] = 1;
          }
      }
    this.threshold(solid);
    this.caps(solid);
    this.doorways();
    const sunNow = sun(p.hour);
    this.wallDamage(sunNow.strength);
    this.tileDamage();
    for (const q of this.props) if (q.kind === "rug") (this.inRoom(q.room), this.rug(q));
    for (const q of this.props)
      if (q.kind === "clutter" && !q.snuffed && !q.wrecked) {
        this.cur = q.id;
        this.inRoom(q.room);
        this.clutterItem(q, S + q.x * T, oy + q.y * T);
      }
    this.cur = -1;
    this.outOfRoom();
    for (const f of this.floorSleepers) {
      const X = S + f.x * T, Y = oy + f.y * T;
      // A straw tick, longer than the tile: whoever lies on it is taller than one.
      this.dim(X - 3, Y + 13, T + 8, 3, 0.75);
      this.sprite("pallet", X - 4, Y + 6);
      const at = this.pillow(f);
      this.sleeper(at.x, at.y, P.pale, 13);
    }
    for (const q of this.props) if (q.kind === "hearth") (this.inRoom(q.room), this.hearthSlab(q));
    this.outOfRoom();
    for (const q of this.props) {
      if (q.wall || q.wrecked || q.hidden || q.kind === "rug" || q.kind === "cat" || q.kind === "clutter") continue;
      const X = S + q.x * T, Y = oy + (q.y + q.d) * T;
      if (this.lighting !== "smooth") {
        this.contact(X + (q.w * T) / 2, Y - 3, q.w * T * 0.46, 3.2);
        continue;
      }
      this.dim(X, Y - 4, q.w * T, 5, 0.72);
      this.dim(X + 1, Y - 6, q.w * T - 2, 2, 0.86);
    }
    for (const d of this.debris) if (d.rest) this.s(d.x, d.y, d.c);
    const order = this.props
      .filter((q) => q.kind !== "rug" && q.kind !== "clutter")
      .sort((a, b) => (a.wall === b.wall ? a.y + a.d - (b.y + b.d) || (a.kind === "cat" ? 1 : 0) - (b.kind === "cat" ? 1 : 0) : a.wall ? -1 : 1));
    for (const q of order) {
      if (q.external || q.hidden) continue;
      this.cur = q.id;
      this.inRoom(q.room);
      if (q.wrecked) this.wreck(q);
      else this.draw(q, sunNow);
    }
    this.cur = -1;
    this.outOfRoom();
    for (const d of this.debris) if (!d.rest) this.s(d.x, d.y, d.c);
  }

  /** The way in, at the foot of the room as outside: a gap in the wall top
   * with a step down, posts either side, and a mat or a flap by the kind of door. */
  private threshold(solid: Uint8Array) {
    const [ex, ey] = this.plan.entrance;
    if (ex < 0) return;
    const ri = Math.max(0, this.plan.cells[ey * this.plan.w + ex]), rp = this.plan.rooms[ri], P = this.palettes[ri], W = P.wood;
    const X = S + ex * T, Y = this.oy + (ey + 1) * T;
    const step = rp.door === "door" ? P.stone : rp.door === "opening" ? P.floor : W;
    for (let j = 0; j < S; j++)
      for (let i = -1; i < T + 1; i++) {
        const x = X + i, y = Y + j;
        if (x < 0 || y >= this.H) continue;
        const c = i < 1 || i > T - 2 ? P.trim[i < 1 ? 4 : 1] : j === 0 ? step[5] : j < 3 ? step[3] : j < 6 ? step[2] : step[1];
        this.s(x, y, c);
        solid[y * this.W + x] = 1;
      }
    if (rp.door === "flap" || rp.door === "curtain") {
      // Hide or cloth tied back to either side of the opening.
      const C = rp.door === "flap" ? P.pale : P.acc;
      for (let j = 0; j < 9; j++) {
        this.r(X - 3, Y - 6 + j, 4 - (j >> 2), 1, C[j < 2 ? 4 : 3]);
        this.r(X + T - 1 + (j >> 2), Y - 6 + j, 4 - (j >> 2), 1, C[j < 2 ? 3 : 2]);
      }
    } else if (rp.door === "door") {
      // A rush mat inside the door.
      this.r(X + 2, Y - 8, T - 4, 6, (i, j) => (j === 0 || j === 5 || i === 0 || i === T - 5 ? P.straw[2] : (i + j) % 2 ? P.straw[3] : P.straw[4]));
    }
  }
  /** Doorways between rooms: posts and a lintel where one runs through a
   * wall, a curtain where the house hangs one, a door stood open onto a
   * private room. */
  private doorways() {
    for (const dw of this.plan.doorways) {
      const P = this.palettes[dw.to], rp = this.plan.rooms[dw.to], W = P.wood;
      const xs = dw.cells.map((c) => c[0]), ys = dw.cells.map((c) => c[1]);
      const x0 = Math.min(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), wide = (Math.max(...xs) - x0 + 1) * T;
      const X = S + x0 * T, foot = this.oy + (y1 + 1) * T;
      // Through a back wall the frame is a wall's height; through a side wall, the doorway's own.
      if (dw.side) {
        // An interior side-wall archway: crisp wood jambs, a beveled lintel overhead, soft shadow below, and threshold strip.
        const top = this.oy + y0 * T, tall = (y1 - y0 + 1) * T;
        this.r(X, top - 6, wide, 6, (_i, j) => (j === 0 ? P.trim[5] : j === 1 ? P.trim[4] : j === 5 ? P.trim[1] : P.trim[3]));
        this.dim(X, top, wide, 3, 0.78);
        for (const jx of [X, X + wide - 2]) this.r(jx, top - 4, 2, tall + 4, (i, j) => (j < 4 ? P.trim[4] : P.trim[jx === X ? (i ? 3 : 4) : i ? 1 : 2]));
        this.r(X + 2, foot - 2, wide - 4, 2, (_i, j) => P.wood[j ? 1 : 3]);
        if (dw.secret) {
          this.r(X + 1, top - 4, wide - 2, 1, P.brass[4]);
          for (let j = 0; j < Math.min(tall - 3, 18); j++) {
            const pull = Math.round((j / 18) * 3);
            this.r(X + 2, top - 2 + j, Math.min(5 - pull, wide >> 1), 1, P.acc[j % 4 === 0 ? 4 : 2]);
            this.r(X + wide - Math.min(7 - pull, (wide >> 1) + 2), top - 2 + j, Math.min(5 - pull, wide >> 1), 1, P.acc[j % 4 === 0 ? 3 : 1]);
          }
          this.lights.push({ x: X + (wide >> 1), y: top + 6, c: 0xffc668, rad: 34, k: 0.42, phase: 5 });
        } else if (dw.private) {
          this.r(X + 2, top + 1, Math.min(5, wide - 4), tall - 3, (i, j) => (j % 9 === 0 ? W[1] : W[i === 0 ? 4 : i === 4 ? 1 : 3]));
          this.s(X + Math.min(6, wide - 3), top + (tall >> 1), P.iron[4]);
        }
        continue;
      }
      if (dw.stairs) {
        // A flight seen from its foot: each tread a lit nosing over the shadow of the riser above, a stringer
        // and handrail to either side, newel posts at the foot and the head. Below the flight the neck is floor.
        const top = this.oy + y0 * T, rise = Math.min(dw.stairs, y1 - y0 + 1) * T;
        this.r(X, top, wide, rise, (i, j) => {
          if (i < 2 || i > wide - 3) return W[i === 0 || i === wide - 1 ? 1 : 2];
          const step = j % 4, shade = 0.78 + 0.22 * (j / rise);
          return scale(step === 0 ? W[5] : step === 3 ? W[1] : W[i < 5 ? 3 : 4], shade);
        });
        for (const rx of [X + 2, X + wide - 4]) {
          this.r(rx, top, 2, rise, (i, j) => (j % 6 === 5 ? W[1] : W[i ? 2 : 4]));
          for (const py of [top - 2, top + rise - 5]) this.r(rx - 1, py, 4, 6, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : i === 3 || j === 5 ? W[1] : W[3]));
        }
      }
      const tall = dw.side ? (y1 - y0 + 1) * T : WH, head = foot - tall;
      for (const jx of [X, X + wide - 2]) this.r(jx, head, 2, tall, (i) => P.trim[jx === X ? (i ? 3 : 4) : i ? 1 : 2]);
      this.r(X - 1, head - 3, wide + 2, 3, (_i, j) => P.trim[j === 0 ? 5 : j === 2 ? 1 : 3]);
      if (!dw.stairs) this.r(X + 2, foot - 2, wide - 4, 2, (_i, j) => P.stone[j ? 2 : 4]);
      if (dw.secret) {
        // Parted velvet curtain on a brass rod with warm back-room light seeping through.
        this.r(X, head - 2, wide, 2, (_i, j) => P.brass[j ? 2 : 5]);
        for (let j = 0; j < Math.min(tall - 4, 30); j++) {
          const pull = Math.round(Math.sin((j / 30) * Math.PI) * 3);
          const cw = Math.max(3, 8 - pull);
          this.r(X + 2, head + j, cw, 1, (i) => P.acc[(i + (j >> 2)) % 3 === 0 ? 4 : i === cw - 1 ? 1 : 2]);
          this.r(X + wide - 2 - cw, head + j, cw, 1, (i) => P.acc[(i + (j >> 2)) % 3 === 0 ? 3 : i === 0 ? 1 : 2]);
        }
        this.r(X + 2, head + 16, 4, 2, P.brass[4]);
        this.r(X + wide - 6, head + 16, 4, 2, P.brass[4]);
        this.lights.push({ x: X + (wide >> 1), y: head + 18, c: 0xffc468, rad: 38, k: 0.5, phase: 9 });
      } else if (dw.private) {
        // A plank door, swung open against the frame.
        this.r(X + 2, head + 1, 5, tall - 3, (i, j) => (j % 9 === 0 ? W[1] : W[i === 0 ? 4 : i === 4 ? 1 : 3]));
        this.s(X + 6, head + (tall >> 1), P.iron[4]);
      } else if (!dw.stairs && wide >= 24 && hasNoren(this.plan.rooms[dw.from])) {
        const shop = this.plan.rooms[dw.from], dye = vatDye(shop, shop.seed), leaf = (wide >> 1) - 3;
        this.dim(X + 2, head, wide - 4, 19, 0.68);
        this.r(X, head, wide, 2, (_i, j) => P.wood[j ? 1 : 4]);
        for (const x of [X + 2, X + wide - 2 - leaf]) {
          this.hangingCloth(x, head + 1, leaf, 16, dye, 0);
          for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++)
            if (Math.abs(i) + Math.abs(j) === 3 || (!i && !j)) this.s(x + (leaf >> 1) + i, head + 7 + j, P.linen[i < 1 ? 5 : 4]);
        }
      } else if (rp.door === "curtain" || rp.door === "flap" || rp.seating === "floor") {
        const C = rp.door === "flap" ? P.pale : P.acc;
        for (let j = 0; j < Math.min(tall - 4, 20); j++) {
          const pull = Math.round((j / 20) * 4);
          this.r(X + 2, head + j, 6 - pull, 1, C[j % 4 === 0 ? 4 : 3]);
          this.r(X + wide - 8 + pull, head + j, 6 - pull, 1, C[j % 4 === 0 ? 3 : 2]);
        }
      }
    }
  }
  private caps(solid: Uint8Array) {
    const { W, H, P } = this, R = 7;
    const near = new Uint8Array(W * H), row = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let best = 255;
        for (let i = Math.max(0, x - R); i <= Math.min(W - 1, x + R); i++) if (solid[y * W + i]) best = Math.min(best, Math.abs(i - x));
        row[y * W + x] = best;
      }
    // Round, not square: the wall top turns its outer corners in a curve.
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        let hit = 0;
        for (let j = Math.max(0, y - R); j <= Math.min(H - 1, y + R) && !hit; j++) hit = row[j * W + x] ** 2 + (y - j) ** 2 <= R * R + R ? 1 : 0;
        near[y * W + x] = hit;
      }
    // Bridge 1-tile (16px) interior partition walls cleanly between adjacent rooms so no 2px void splits them.
    for (let y = 0; y < H; y++)
      for (let x = 2; x < W - 2; x++) {
        const i = y * W + x;
        if (!near[i] && near[i - 2] && near[i + 2]) near[i] = 1;
      }
    const at = (a: Uint8Array, x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && a[y * W + x] === 1;
    // A thick wall top, as in Stardew: a dark outer line, a bevel lit from the
    // upper left, a flat face, and a shadow where it meets the room.
    const rim = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (near[y * W + x] && !solid[y * W + x] && (!at(near, x - 1, y) || !at(near, x + 1, y) || !at(near, x, y - 1) || !at(near, x, y + 1))) rim[y * W + x] = 1;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (solid[i] || !near[i]) continue;
        const touch = at(solid, x - 1, y) || at(solid, x + 1, y) || at(solid, x, y - 1) || at(solid, x, y + 1);
        let c: number;
        if (rim[i]) c = mix(P.trim[0], 0x0c0810, 0.5);
        else if (touch) c = P.trim[1];
        else if (at(rim, x, y - 1) || at(rim, x - 1, y)) c = P.trim[5];
        else if (at(rim, x, y + 1) || at(rim, x + 1, y)) c = P.trim[2];
        else if (at(solid, x, y + 2) || at(solid, x, y - 2) || at(solid, x + 2, y) || at(solid, x - 2, y)) c = P.trim[2];
        else c = hash(x >> 1, y >> 1, 5) < 0.06 ? P.trim[2] : P.trim[3];
        this.s(x, y, c);
      }
  }
  /** Small deliberate things on natural floors: pebbles, twigs, strewn rush
   * stalks, a sprig of strewing herb. Each has its own lit side and shadow. */
  private decals(inside: (x: number, y: number) => boolean) {
    const { p, oy, plan } = this;
    for (const q of this.props) {
      const mark = workResidue(plan.rooms[q.room ?? 0] ?? p, q);
      if (!mark) continue;
      const cx = Math.round(mark.x * T), cy = Math.round(mark.z * T);
      for (let j = -4; j <= 7; j++) for (let i = -10; i <= 10; i++) {
        const x = cx + i, y = cy + j, tx = Math.floor(x / T), ty = Math.floor(y / T), k = ty * p.w + tx;
        if (!inside(tx, ty) || this.mask[k] !== 1 || plan.cells[k] !== mark.room) continue;
        const d = (i + (j >> 1)) ** 2 / 90 + j * j / 56, h = hash(i, j, q.seed);
        if (d > 1 || h < d * 0.94) continue;
        const n = (oy + y) * this.W + S + x;
        const stain = q.kind === "vat" ? (h > 0.87 ? 0.78 : 0.46) : h > 0.95 ? 0.5 : 0.24;
        this.col[n] = mix(this.col[n], mark.ink, stain * (1 - d * 0.65));
      }
    }
    if (!plan.rooms.some((r) => r.floorPattern === "earth" || r.floorPattern === "rushes" || r.floorPattern === "sand")) return;
    const cell = p.floorPattern === "rushes" ? 8 : 9;
    let room = 0;
    const at = (x: number, y: number, c: number) => {
      const cx = Math.floor(x / T), cy = Math.floor(y / T), k = cy * p.w + cx;
      if (inside(cx, cy) && this.mask[k] === 1 && plan.cells[k] === room) this.s(S + x, oy + y, c);
    };
    for (let gy = 0; gy < (p.d * T) / cell; gy++)
      for (let gx = 0; gx < (p.w * T) / cell; gx++) {
        const h = hash(gx, gy, p.seed + 21), x = gx * cell + Math.floor(hash(gx, gy, p.seed + 22) * cell), y = gy * cell + Math.floor(hash(gx, gy, p.seed + 23) * cell);
        room = plan.cells[Math.floor(y / T) * p.w + Math.floor(x / T)];
        const fp = plan.rooms[room]?.floorPattern;
        if (fp !== "earth" && fp !== "rushes" && fp !== "sand") continue;
        const P = this.palettes[room], F = P.floor;
        if (fp === "earth" && h < 0.15) {
          const clay = mix(F[2], h < 0.07 ? F[1] : F[4], 0.32);
          const len = 2 + (gx + gy) % 4;
          for (let i = 0; i < len; i++) at(x + i, y + (i >> 2), clay);
          if (h < 0.09) {
            at(x + len + 1, y - 1, clay);
            at(x + 1, y + 2, F[3]);
          }
        } else if (fp === "rushes" && h < 0.09) {
          // Rushes lie mostly one way, as if swept, with a few across them.
          const a = (hash(gx, gy, p.seed + 24) - 0.5) * 0.7 + (h < 0.08 ? Math.PI / 2.2 : 0.35), len = 4 + Math.floor(hash(gx, gy, p.seed + 25) * 4);
          for (let k = 0; k < len; k++) {
            const px = Math.round(x + Math.cos(a) * k), py = Math.round(y + Math.sin(a) * k * 0.7);
            at(px, py + 1, mix(F[1], F[2], 0.5));
            at(px, py, mix(k < len / 2 ? P.straw[4] : P.straw[3], F[3], 0.35));
          }
          if (h < 0.04) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, -1]]) at(x + dx, y + dy, P.linen[5]);
        } else if (h > 0.16 && h < 0.172) {
          at(x, y, P.stone[4]);
          at(x + 1, y, P.stone[3]);
          at(x, y + 1, P.stone[2]);
          at(x + 1, y + 1, P.stone[2]);
          at(x + 1, y + 2, F[1]);
          at(x + 2, y + 1, F[1]);
        } else if (h > 0.2 && h < 0.205) {
          for (let k = 0; k < 5; k++) {
            at(x + k, y + (k >> 1), P.wood[k === 0 ? 4 : 2]);
            at(x + k, y + (k >> 1) + 1, F[1]);
          }
        } else if (h > 0.3 && h < 0.308 && fp !== "sand") {
          at(x, y, P.straw[4]);
          at(x + 1, y + 1, P.straw[4]);
          at(x + 2, y + 1, P.straw[3]);
        }
      }
  }
  /** Elite floors: a border inlaid a tile in from the walls. */
  private inlay(inside: (x: number, y: number) => boolean) {
    const { P, p, oy } = this;
    for (let cy = 0; cy < p.d; cy++)
      for (let cx = 0; cx < p.w; cx++) {
        if (!inside(cx, cy) || this.mask[cy * p.w + cx] === 2) continue;
        const ring = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([a, b]) => !inside(cx + a, cy + b));
        if (ring) continue;
        const nearWall = [[0, -2], [0, 2], [-2, 0], [2, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => !inside(cx + a, cy + b));
        if (!nearWall) continue;
        for (let j = 0; j < T; j++)
          for (let i = 0; i < T; i++) {
            const e = (i + j) % 8;
            if ((j === 7 || i === 7) && e < 4) {
              const at = (oy + cy * T + j) * this.W + S + cx * T + i;
              this.s(S + cx * T + i, oy + cy * T + j, mix(this.col[at], e < 2 ? P.acc[3] : P.trim[4], 0.45));
            }
          }
      }
  }

  private wallDamage(day: number) {
    const { p } = this;
    const fw = p.w * T;
    for (const h of this.walls) {
      const chip = 2.5 + h.hits * 2.2, hole = h.hits >= 3 ? (h.hits - 2) * 3 : 0;
      for (let k = 0; k < 2 + h.hits * 2; k++) {
        let a = hash(k, 0, h.seed) * Math.PI * 2, x = h.u, y = h.v;
        const len = chip * (1.3 + hash(k, 1, h.seed) * 1.6);
        for (let s = 0; s < len; s++) {
          a += (hash(k, s, h.seed) - 0.5) * 0.9;
          x += Math.cos(a);
          y += Math.sin(a);
          if (x >= 0 && x < fw && y >= 0 && y < WH) this.dim(S + x, h.base - 1 - y, 1, 1, 0.55);
        }
      }
      const R = Math.ceil(chip + 2);
      for (let dv = -R; dv <= R; dv++)
        for (let du = -R; du <= R; du++) {
          const u = h.u + du, v = h.v + dv;
          if (u < 0 || u >= fw || v < 0 || v >= WH) continue;
          const d = Math.hypot(du, dv) + (hash(u, v, h.seed) - 0.5) * 2.2;
          const sx = S + u, sy = h.base - 1 - v;
          if (d < hole) this.g(sx, sy, v < 9 ? mix(0x1e2a1a, 0x6f9a4a, day) : sky(p.hour, 1 - v / WH));
          else if (hole && d < hole + 1.3) this.s(sx, sy, 0x241814);
          else if (d < chip) this.s(sx, sy, this.core(u, v, h.seed));
          else if (d < chip + 1) this.dim(sx, sy, 1, 1, 0.72);
        }
    }
  }
  /** What a wall is made of under its face: lath behind plaster, the brick
   * core behind brick, wattle behind a timber frame's infill. */
  private core(u: number, v: number, seed: number) {
    const { P, p } = this;
    if (p.wallPattern === "brick") {
      const row = v >> 2, bu = (u + (row & 1) * 4) & 7;
      return (v & 3) === 0 || bu === 0 ? P.stone[2] : P.clay[1 + (hash((u + (row & 1) * 4) >> 3, row, seed) < 0.5 ? 0 : 1)];
    }
    if (p.wallPattern === "timber") return ((u >> 1) + (v >> 1)) & 1 ? P.straw[2] : P.wood[1];
    return v % 3 === 0 ? 0x22160f : P.wood[2 + (hash(u >> 3, v, seed) < 0.4 ? 1 : 0)];
  }
  private tileDamage() {
    const { p, P, oy } = this;
    const bed = (u: number, v: number) =>
      p.floorPattern === "plank" ? (hash(u, v, 2) < 0.5 ? 0x1e140e : 0x2e2016)
        : p.floorPattern === "earth" ? scale(P.floor[1], 0.7)
          : p.floorPattern === "mat" ? P.straw[2 + (hash(u, v, 2) < 0.4 ? 1 : 0)]
            : hash(u, v, 2) < 0.25 ? P.stone[2] : P.pale[1];
    for (const h of this.tiles.values()) {
      const cu = h.u & ~7, cv = h.v & ~7;
      const inCell = (u: number, v: number) => u > cu && u < cu + 8 && v > cv && v < cv + 8;
      if (h.hits >= 3) {
        for (let v = cv + 1; v < cv + 8; v++)
          for (let u = cu + 1; u < cu + 8; u++) {
            const e = Math.min(u - cu, v - cv, cu + 8 - u, cv + 8 - v);
            // A pit: shadowed under its top and left rims, the far lip catching light.
            const shard = e === 1 && hash(u, v, h.seed) < 0.3;
            let c = shard ? P.floor[4] : hash(u, v, h.seed + 1) < 0.1 ? P.stone[4] : scale(bed(u, v), 0.62);
            if (!shard && (v <= cv + 2 || u <= cu + 1)) c = scale(c, 0.55);
            if (!shard && v === cv + 7) c = mix(c, 0xffffff, 0.18);
            this.s(S + u, oy + v, c);
          }
        continue;
      }
      for (let k = 0; k < h.hits * 2; k++) {
        let a = hash(k, 0, h.seed) * Math.PI * 2, x = h.u, y = h.v;
        for (let s = 0; s < 9; s++) {
          if (!inCell(Math.round(x), Math.round(y))) break;
          this.s(S + x, oy + y, 0x2a1810);
          if (inCell(Math.round(x), Math.round(y) + 1)) this.s(S + x, oy + y + 1, P.floor[5]);
          a += (hash(k, s, h.seed) - 0.5) * 0.8;
          x += Math.cos(a);
          y += Math.sin(a);
        }
      }
      if (h.hits >= 2) {
        const a = hash(0, 0, h.seed) * Math.PI * 2;
        for (let v = cv + 1; v < cv + 8; v++)
          for (let u = cu + 1; u < cu + 8; u++) {
            if ((u - h.u) * Math.cos(a) + (v - h.v) * Math.sin(a) > 0) this.dim(S + u, oy + v, 1, 1, 0.84);
            if (Math.hypot(u - h.u, v - h.v) < 1.6) this.s(S + u, oy + v, bed(u, v));
          }
      }
    }
  }

  private rug(q: Prop) {
    this.cur = q.id;
    const { P } = this, X = S + q.x * T + 2, Y = this.oy + q.y * T + 2, w = q.w * T - 4, h = q.d * T - 4;
    const runner = Math.max(w, h) / Math.max(1, Math.min(w, h)) > 2.2;
    const style = Math.abs(q.seed) % 3;
    if (this.p.styles.rug === "reed") {
      const binding = P.acc, rush = P.straw;
      this.dim(X + 1, Y + h, w, 1, 0.74);
      this.r(X, Y, w, h, (i, j) => {
        const edge = Math.min(i, w - 1 - i, j, h - 1 - j);
        if (edge < 3) {
          const k = Math.min(i, w - 1 - i) < 3 ? j : i;
          if (Math.abs(k % 6 - 3) + Math.abs(edge - 1) === 1) return rush[3];
          return binding[!edge ? 1 : edge === 1 ? 3 : 2];
        }
        if (edge === 4 || j % 16 === 0) return rush[2];
        if (j % 16 === 1 || edge === 3) return rush[5];
        const k = (i + ((j >> 1) & 1)) % 4, stripe = (j >> 3) & 1;
        return mix(rush[3], rush[4], (k ? 0.44 : 0.19) + stripe * 0.31);
      });
      return;
    }
    if (this.p.styles.rug === "kente") {
      // West African strip-woven cloth mat in gold, crimson, emerald & indigo.
      this.dim(X + 1, Y + h, w, 1, 0.85);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const strip = Math.floor(j / 4) % 4, seg = Math.floor((i + strip * 3) / 5) % 4;
          const col = i === 0 || i === w - 1 || j === 0 || j === h - 1 ? 0x241818 : [0xdca830, 0xae2c24, 0x2c6c42, 0x243a6c][(strip + seg) % 4];
          this.s(X + i, Y + j, (i + j) % 5 === 0 ? scale(col, 0.88) : col);
        }
      return;
    }
    if (this.p.styles.rug === "hide" && !runner) {
      // Tanned fur pelt hearth rug with organic pinched waist and warm banded coat.
      const cx = (w - 1) / 2, cy = (h - 1) / 2, rx = w / 2, ry = h / 2;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const nx = (i - cx) / rx, ny = (j - cy) / ry;
          const pinch = 0.88 + 0.18 * Math.cos(ny * Math.PI * 2);
          const d = Math.hypot(nx / pinch, ny);
          if (d > 1) continue;
          const col = d > 0.86 ? P.fur[1] : d < 0.35 ? P.fur[4] : P.fur[2 + ((i + j) & 1)];
          this.s(X + i, Y + j, col);
        }
      return;
    }
    if (style === 1 && !runner) {
      // Braided oval hearth rug in warm home-dyed concentric bands.
      const cx = (w - 1) / 2, cy = (h - 1) / 2, rx = w / 2, ry = h / 2;
      const bands = [P.acc[2], P.linen[4], P.acc2[3], P.wood[4], P.acc[3], P.straw[4]];
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const d = Math.hypot((i - cx) / rx, (j - cy) / ry);
          if (d > 1) continue;
          const ring = Math.floor(d * 6.5);
          const col = d > 0.9 ? P.wood[1] : bands[ring % bands.length];
          this.s(X + i, Y + j, ((i + j) & 1) && d < 0.9 ? scale(col, 0.9) : col);
        }
      return;
    }
    if (style === 2) {
      // Woven geometric striped kilim with diamond medallions and end fringes.
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          if ((i === 0 || i === w - 1) && j % 2) continue;
          if (i === 0 || i === w - 1) {
            this.s(X + i, Y + j, P.linen[4]);
            continue;
          }
          const e = Math.min(i - 1, w - 2 - i, j, h - 1 - j);
          if (e === 0) { this.s(X + i, Y + j, P.acc[1]); continue; }
          if (e === 2) { this.s(X + i, Y + j, P.straw[4]); continue; }
          const stripe = Math.floor(j / 4) % 3;
          const diamond = Math.abs(((i + j) % 8) - 4) + Math.abs(((i - j + 64) % 8) - 4) <= 2;
          const base = stripe === 0 ? P.acc[3] : stripe === 1 ? P.acc2[2] : P.wood[3];
          this.s(X + i, Y + j, diamond ? P.linen[5] : base);
        }
      return;
    }
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        if ((j === 0 || j === h - 1) && i % 2) continue;
        this.s(X + i, Y + j, carpetColor(i, j, w, h, q.seed));
      }
  }

  private hearthSlab(q: Prop) {
    const { P } = this, oy = this.oy + q.y * T;
    this.cur = q.id;
    const X = S + q.x * T - 3, w = q.w * T + 6;
    this.r(X, oy + 10, w, 11, (i, j) => {
      const sx = (i + (j >> 2) * 5) % 9, crack = sx === 0 || j % 4 === 0;
      return crack ? P.stone[1] : j === 0 ? P.stone[4] : P.stone[hash((i + (j >> 2) * 5) / 9 | 0, j >> 2, 3) < 0.5 ? 3 : 2];
    });
    for (let i = 0; i < 5; i++) this.s(X + 5 + hash(i, 1, q.seed) * (w - 10), oy + 12 + hash(i, 2, q.seed) * 7, P.stone[0]);
  }

  private draw(q: Prop, sunNow: ReturnType<typeof sun>) {
    const { P, p } = this;
    // Wall pieces sit on their own column's wall line.
    const oy = this.oy + (q.wall ? q.y * T : 0);
    const X = S + q.x * T, Y = this.oy + q.y * T, PW = q.w * T, PD = q.d * T;
    const pr = this.prog.get(q.id) ?? 0;
    const W = P.wood;
    const fit = FITS[p.styles.stock ?? ""];
    switch (q.kind) {
      case "door": {
        if (p.door !== "door") {
          this.doorway(q, X + 1, oy, p.door === "opening" ? 1 : pr, sunNow);
          break;
        }
        const x0 = X + 1, top = oy - 33;
        this.r(x0 - 2, top - 3, 18, 36, (i, j) => (j < 3 ? P.trim[j === 0 ? 4 : 2] : i < 2 || i > 15 ? P.trim[i === 0 || i === 17 ? 1 : 3] : P.trim[1]));
        const day = sunNow.strength;
        for (let j = 0; j < 33; j++)
          for (let i = 0; i < 14; i++) {
            const v = j / 33, horizon = 18 + Math.round(2 * Math.sin((i + q.seed) * 0.7));
            let c = j < horizon ? sky(p.hour, v * 1.6) : mix(mix(0x20301c, 0x7fa150, day), 0xb89a6a, Math.abs(i - 7) < 3 - (j - horizon) * -0.2 ? 0.7 : 0);
            if (j < horizon && (p.hour > 20 || p.hour < 5) && hash(i, j, 77) < 0.03) c = 0xfff4d0;
            this.g(x0 + i, top + j, c);
          }
        const lw = Math.round(14 * (1 - pr));
        for (let j = 0; j < 33; j++)
          for (let i = 0; i < lw; i++) {
            const plank = ((i * 14) / Math.max(1, lw)) | 0;
            let c = plank % 4 === 3 ? W[1] : W[2 + (hash(plank, 0, q.seed) < 0.5 ? 0 : 1)];
            if (j === 6 || j === 26) c = i < lw - 2 ? P.iron[2] : c;
            if (hash(plank, j >> 2, q.seed) < 0.08) c = W[1];
            this.s(x0 + i, top + j, scale(c, 1 - pr * 0.4));
          }
        if (lw > 4) {
          this.s(x0 + lw - 3, top + 17, P.iron[4]);
          this.s(x0 + lw - 3, top + 18, P.iron[1]);
        }
        this.r(x0 - 1, oy - 1, 16, 2, P.stone[4]);
        if (pr > 0.02) {
          this.beams.push({ x0: x0, x1: x0 + 14, top: oy - 2, floor: oy, len: 38, skew: 0, k: pr * (0.25 + day * 0.9), c: mix(0x8aa0d8, sunNow.color, day) });
          this.lights.push({ x: x0 + 7, y: oy - 10, c: mix(0x5a6ab0, 0xfff0dc, day), rad: 40, k: pr * (0.15 + day * 0.5), phase: -1 });
        }
        break;
      }
      case "window": {
        if (p.windowStyle === "stained") {
          this.lancet(X + 1, oy - 46, 14, 38, q.seed, sunNow);
          break;
        }
        if (p.styles.window === "factory") {
          // Tall cast-iron multi-pane industrial factory clerestory window (no shutters or curtains).
          const x0 = X + 1, top = oy - 42, w0 = 14, h0 = 30;
          this.r(x0 - 1, top - 2, w0 + 2, h0 + 4, P.trim[1]);
          this.r(x0 - 2, top - 3, w0 + 4, 2, P.stone[4]);
          for (let j = 0; j < h0; j++)
            for (let i = 0; i < w0; i++) {
              const mullion = i === 0 || i === w0 - 1 || j === 0 || j === h0 - 1 || i === 4 || i === 9 || j === 9 || j === 19;
              if (mullion) { this.s(x0 + i, top + j, P.iron[2]); continue; }
              let c = sky(p.hour, j / h0);
              if ((i - j + 40) % 11 === 0) c = mix(c, 0xffffff, 0.25);
              this.g(x0 + i, top + j, c);
            }
          this.r(x0 - 2, top + h0 + 1, w0 + 4, 3, (_i, j) => P.stone[[5, 3, 2][j]]);
          break;
        }
        const style = p.windowStyle === "lattice" ? 1 : p.windowStyle === "shoji" ? 2 : p.windowStyle === "glazed" ? 3 : 0, open = style ? 1 : pr;
        const x0 = X + 3, top = oy - 38, h = style === 2 ? 25 : 22;
        if (style === 2) {
          this.r(X + 1, top - 1, 14, h + 2, i => W[i < 2 ? 4 : 2]);
          this.dim(X + 2, top + h + 4, 14, 2, 0.78);
        }
        this.r(x0 - 1, top - 1, 12, h + 2, P.trim[1]);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < 10; i++) {
            const hill = 14 + Math.round(3 * Math.sin((i + q.seed % 7) * 0.5) + 2 * Math.sin(i * 1.3));
            let c = sky(p.hour, j / h);
            if (p.storey !== undefined) {
              // Rooftops and towers fall away down the pane the higher the storey; haze takes the far ones.
              const k = Math.min(1, p.storey / 45), b = (i + q.seed) >> 1;
              const roof = Math.round(3 + k * 14 + hash(b, 3, q.seed) * (7 - k * 5)) - (hash(b, 5, q.seed) < 0.3 * (1 - k) ? 7 : 0);
              if (j >= roof) {
                c = mix(mix(0x1c2232, 0x7a7c88, sunNow.strength), c, 0.15 + k * 0.45 - (j - roof) * 0.02);
                if ((p.hour > 19 || p.hour < 6) && hash(i, j, q.seed) < 0.12) c = 0xffe0a0;
              }
            } else if (p.styles.window === "snow") {
              // Winter mountain snowstorm outside the Overlook Lodge windows: snowy pines & drifting flakes.
              c = mix(0x283a56, 0x9ab4d2, sunNow.strength);
              const peak = 11 + Math.round(3 * Math.sin((i + q.seed) * 0.65));
              if (j >= peak) c = j <= peak + 2 ? mix(0xd8e8f8, 0xffffff, sunNow.strength * 0.6) : mix(0x182b24, 0x2c4c3e, sunNow.strength);
              if (hash(i, (j - Math.floor(this.t * 4) + 64) & 31, q.seed + 7) < 0.09) c = 0xf2f8ff;
            } else {
              if (j > hill) c = mix(mix(0x1a2436, 0x6c8f5a, sunNow.strength), c, 0.25);
              if ((p.hour > 20 || p.hour < 5) && hash(i, j, q.seed) < 0.05 && j < hill) c = 0xfff2c8;
            }
            if (!q.broken && (i - j + 40) % 9 < 1) c = mix(c, 0xffffff, 0.3);
            if (q.broken) {
              // Shards left in the corners of each pane, jagged toward the middle.
              const pi = i < 5 ? i : 9 - i, pj = j < 11 ? j : h - 1 - j;
              if (pi + pj < 2 + hash(i, j, q.seed) * 3) c = mix(c, 0xd8ecf4, 0.55);
            }
            if (style === 1 && ((i + j) % 3 === 0 || (i - j + 30) % 3 === 0)) this.s(x0 + i, top + j, W[(i + j) % 2 ? 2 : 3]);
            else if (style === 2) {
              if (i === 5 || j % 5 === 0) this.s(x0 + i, top + j, P.trim[i === 5 ? 2 : 3]);
              else {
                const paper = mix(P.paper[5], c, 0.16 + 0.025 * (j % 5));
                const pane = mix(mix(0x8299c8, 0x555e88, j / h), paper, sunNow.strength);
                this.g(x0 + i, top + j, j % 5 === 1 ? scale(pane, 0.85) : pane);
              }
            } else if (i === 4 || i === 5 || j === 10) this.s(x0 + i, top + j, P.trim[j === 10 || i === 4 ? 4 : 2]);
            else this.g(x0 + i, top + j, c);
          }
        // The reveal shades the glass along its top and left; the sill stands out from the wall below.
        this.r(x0, top, 10, 1, P.trim[1]);
        this.r(x0, top + 1, 1, h - 1, P.trim[1]);
        this.r(x0 - 3, top + h + 1, 16, 3, (_i, j) => P.trim[[5, 3, 1][j]]);
        this.r(x0 - 2, top - 2, 14, 1, P.trim[3]);
        if (style === 3) {
          // Curtains drawn back to either side on a brass rod, gathered by a tie.
          const C = P.acc;
          this.r(x0 - 8, top - 5, 26, 1, P.brass[4]);
          for (const fx of [x0 - 8, x0 + 17]) this.r(fx, top - 6, 2, 3, P.brass[5]);
          for (const [lx, dir] of [[x0 - 7, 1], [x0 + 11, -1]] as const)
            for (let j = 0; j < h + 4; j++) {
              const tie = Math.abs(j - h * 0.6) < 1.5, wd = tie ? 4 : j < h * 0.6 ? 6 - Math.round((j / (h * 0.6)) * 2) : 4 + Math.min(2, Math.round((j - h * 0.6) / 3));
              for (let i = 0; i < wd; i++) {
                const x = dir > 0 ? lx + i : lx + 5 - i;
                this.s(x, top - 4 + j, tie ? P.brass[i % 2 ? 3 : 4] : C[[4, 3, 2, 3, 2, 1][(i + (dir < 0 ? 1 : 0)) % 6]]);
              }
            }
          if (q.seed % 3 === 0) {
            // Cozy sill terracotta herb pot or flickering candle in some glazed homes.
            if (q.seed % 2 === 0) {
              this.r(x0 + 3, top + h - 2, 4, 3, (i, j) => (j === 0 ? 0xd4784a : i === 3 ? 0x7c3620 : 0xb45634));
              this.r(x0 + 2, top + h - 5, 6, 3, (i, j) => ((i + j) & 1 ? P.leaf[3] : P.leaf[2]));
              this.s(x0 + 5, top + h - 5, P.acc[4]);
            } else if (!q.snuffed) {
              this.r(x0 + 4, top + h - 3, 2, 4, 0xf2ead0);
              this.flames.push({ x: x0 + 4, y: top + h - 4 });
              this.lights.push({ x: x0 + 5, y: top + h - 3, c: 0xffc464, rad: 28, k: 0.42, phase: q.seed % 40 });
            }
          }
        }
        if (style !== 3 && q.seed % 3 === 0) {
          this.r(x0, top + h - 2, 10, 3, W[2]);
          for (let i = 0; i < 10; i++) {
            const f = hash(i, 0, q.seed);
            this.s(x0 + i, top + h - 3 - (f * 3 | 0), P.leaf[2 + (i & 1)]);
            if (f > 0.6) this.s(x0 + i, top + h - 5 - (f * 2 | 0), [P.acc[4], 0xf4e6f0, P.acc3[4]][i % 3]);
          }
        }
        // A chemist's show globe stands in the window, the light coming through it.
        if (style !== 2 && this.plan.rooms[q.room ?? 0]?.styles.stock === "apothecary")
          this.sprite("carboy", x0 - 1, top + h + 1 - SPRITES.carboy.length, q.seed % 2 ? { liq: FIXED.red } : {});
        const leaf = (lx: number) =>
          this.r(lx, top, 5, h, (i, j) => (i === 0 || i === 4 ? W[1] : j % 3 === 0 ? W[2] : W[3 + (hash(i, j, q.seed) < 0.1 ? 1 : 0)]));
        if (q.broken)
          for (const lx of [x0 - 7, x0 + 12])
            for (let j = 0; j < h; j++) if (hash(lx, j >> 2, q.seed) < 0.55) this.r(lx + (j % 3), top + j, 5 - (j % 3) - ((hash(j, 1, q.seed) * 3) | 0), 1, W[(j & 1) + 2]);
        if (q.broken) this.r(x0 - 1, top + h, 12, 1, 0xcfe4ee);
        if (!q.broken && style === 0) {
          leaf(Math.round(x0 - 7 * pr));
          leaf(Math.round(x0 + 5 + 7 * pr));
        }
        const moon = p.hour >= 20 || p.hour < 4.5;
        if (this.plan && open > 0.02 && (sunNow.strength > 0 || moon)) {
          const reach = moon ? 44 : (style === 2 ? 48 : 20) + (1 - sunNow.dir[2]) * 46;
          const slope = moon ? ((p.hour + 12) % 24 - 12) * -2.5 / reach : -0.6 * sunNow.dir[0] / Math.max(0.2, -sunNow.dir[1]);
          const k = open * (moon ? 0.35 : sunNow.strength * [1.1, 0.55, 0.72, 0.9][style]);
          // Low morning and evening sun can hit a side wall well before its patch ends.
          let len = 0;
          for (; len < reach; len++) {
            const tx = q.x + Math.floor(((slope < 0 ? 3 : 12) + slope * len) / T), ty = q.y + Math.floor(len / T);
            if (tx < 0 || tx >= this.plan.w || this.plan.cells[ty * this.plan.w + tx] !== (q.room ?? 0)) break;
          }
          if (len > 4) this.beams.push({ x0, x1: x0 + 10, top, floor: oy, len, skew: slope * len, k, c: moon ? 0x9fb4f0 : sunNow.color, sill: top + h, style });
        }
        this.lights.push({ x: x0 + 5, y: top + 11, c: mix(0x6279c0, 0xbcd8ff, sunNow.strength), rad: 44, k: open * (moon ? 0.36 : 0.1 + sunNow.strength * 0.35), phase: -1 });
        break;
      }
      case "hearth": {
        if (p.styles.hearth === "kamado") {
          // Sculpted East Asian clay stove (kamado): limewashed earthen masonry, twin domed fireboxes, two steaming iron hagama rice pots.
          const C = P.clay, L = P.linen, top = oy - 22, x0 = X + 1, w = PW - 2;
          this.r(x0, top, w, 22, (i, j) => {
            if (i === 0 || i === w - 1 || j === 0 || j === 21) return C[1];
            if (j === 1) return L[5];
            if (j === 2) return L[4];
            if (j >= 19) return C[2];
            return hash(i >> 2, j >> 2, q.seed) < 0.2 ? L[3] : L[4];
          });
          // Dark tiled hearth top lip + wooden ladle resting at the edge.
          this.r(x0 + 1, top + 1, w - 2, 3, (_i, j) => (j === 0 ? C[4] : j === 2 ? C[1] : C[3]));
          this.r(x0 + w - 7, top - 1, 5, 1, W[4]);
          this.r(x0 + w - 4, top - 2, 2, 2, W[3]);
          const pots = w >= 40 ? [0.24, 0.52, 0.78] : [0.3, 0.72];
          for (const k of pots) {
            const px = Math.round(x0 + w * k);
            // Iron hagama cauldron topped with a round cedar lid & knob handle.
            this.vase(px, top + 1, 7, (t) => 3.8 - Math.abs(t - 0.5) * 1.8, P.iron);
            this.r(px - 3, top - 7, 7, 2, (_i, j) => (j === 0 ? W[5] : W[3]));
            this.r(px - 1, top - 9, 3, 2, W[4]);
            // Arched firebox mouth below each pot with glowing split embers.
            for (let j = 0; j < 7; j++)
              for (let i = -3; i <= 3; i++) {
                if (j < 2 && Math.abs(i) > 1 + j) continue;
                const edge = Math.abs(i) === 3 || (j < 2 && Math.abs(i) === 1 + j);
                this.s(px + i, oy - 8 + j, edge ? C[1] : j >= 4 ? (q.on ? [0xff9a3a, 0xd8582a, 0xffc058][(i + j + 9) % 3] : 0x2c1610) : 0x120a08);
              }
            if (q.on) this.smoke.push({ x: px, y: top - 10 });
          }
          if (q.on) this.lights.push({ x: x0 + w / 2, y: oy - 4, c: 0xff7a34, rad: w >= 40 ? 58 : 48, k: 1.25, phase: q.seed % 100 });
          break;
        }
        if (p.styles.hearth === "firebox") {
          // A firebox fed from outside: a low arched mouth in a patch of blackened stone, embers within.
          const fx = X + 6, fy = oy - 14, fw = PW - 12, fh = 13;
          this.r(X + 2, oy - 20, PW - 4, 20, (i, j) => (hash(i >> 2, j >> 2, q.seed) < 0.5 ? P.stone[1] : P.stone[2]));
          for (let j = 0; j < fh; j++)
            for (let i = 0; i < fw; i++)
              if (!(j < 3 && Math.abs(i - fw / 2 + 0.5) > fw / 2 - (3 - j) * 1.5)) this.s(fx + i, fy + j, j > fh - 4 ? (hash(i, j, q.seed) < 0.5 ? 0xd8582a : 0x8a2a1a) : 0x120a08);
          if (q.on) this.lights.push({ x: fx + fw / 2, y: fy + fh - 3, c: 0xff6a2a, rad: 50, k: 1.3, phase: q.seed % 100 });
          break;
        }
        const bodyTop = oy - 30;
        const stone = (i: number, j: number) => {
          const row = j >> 2, sx = (i + (row & 1) * 3) % 6;
          if (sx === 0 || (j & 3) === 0) return P.stone[1];
          return P.stone[2 + (hash((i + (row & 1) * 3) / 6 | 0, row, q.seed) < 0.55 ? 1 : 0) + ((j & 3) === 1 ? 1 : 0)];
        };
        const flue = this.ceiling(q);
        if (q.w >= 3) {
          // Full-scale 3x1 inglenook hearth: broad dressed stone/brick breast, timber mantel with plates & candle, poker & bread peel, crane cauldron.
          const delft = p.dado === "zellige", brick = p.wallPattern === "brick";
          const breast = (i: number, j: number) => {
            if (delft && j > 16 && j < 34 && (i < 10 || i >= PW - 10)) {
              return (i % 5 === 0 || j % 5 === 0) ? P.linen[3] : (i % 5 === 2 && j % 5 === 2) ? 0x2f5a9a : P.linen[5];
            }
            if (brick) {
              const r0 = j >> 2, bx = (i + (r0 & 1) * 4) % 8;
              return bx === 0 || (j & 3) === 0 ? P.stone[3] : hash((i + (r0 & 1) * 4) >> 3, r0, q.seed) < 0.4 ? 0x8c4230 : 0xa4523c;
            }
            return stone(i, j);
          };
          this.r(X + 6, flue, PW - 12, bodyTop - flue, (i, j) => (i === 0 || i === PW - 13 ? P.stone[1] : scale(breast(i, j), 0.94)));
          // Broad stone/brick fireplace body + stepped hearthstone apron.
          this.r(X + 1, bodyTop, PW - 2, 36, (i, j) => (i === 0 || i === PW - 3 || j === 35 ? P.stone[0] : i === 1 || j === 0 ? P.stone[4] : breast(i, j)));
          this.r(X, oy + 4, PW, 4, (i, j) => (j === 0 ? P.stone[5] : j === 3 ? P.stone[1] : i % 8 === 0 ? P.stone[2] : P.stone[3]));
          // Heavy carved oak mantel beam dressed with pewter/Delft plates, crock, candle, and herb sprig.
          this.r(X - 1, bodyTop - 4, PW + 2, 5, (i, j) => (i === 0 || i === PW + 1 || j === 0 || j === 4 ? W[0] : j === 1 ? W[5] : j === 2 ? W[4] : W[2]));
          this.sprite("plate", X + 4, bodyTop - 12);
          this.sprite("plate", X + (PW >> 1) - 4, bodyTop - 12);
          this.vase(X + 14, bodyTop - 4, 5, (t) => 1.8 - t * 0.4, P.clay);
          this.r(X + PW - 9, bodyTop - 10, 2, 6, P.linen[5]);
          this.r(X + PW - 10, bodyTop - 5, 4, 1, P.brass[4]);
          this.flames.push({ x: X + PW - 8, y: bodyTop - 12 });
          this.vase(X + PW - 16, bodyTop - 4, 4, () => 1.5, P.brass);
          // Leaning iron poker on the left jamb & wooden baker's bread peel on the right jamb.
          this.r(X + 4, oy - 16, 1, 18, P.iron[2]);
          this.r(X + 3, oy - 17, 3, 2, P.iron[4]);
          this.r(X + PW - 6, oy - 20, 1, 20, W[4]);
          this.r(X + PW - 8, oy - 2, 5, 4, (i, j) => (j === 0 ? W[5] : i === 0 || i === 4 ? W[2] : W[3]));
          const fx = X + 9, fy = oy - 15, fwid = PW - 18, fh = 21;
          for (let j = 0; j < fh; j++)
            for (let i = 0; i < fwid; i++) {
              const arch = j < 5 && Math.abs(i - fwid / 2 + 0.5) > fwid / 2 - (5 - j) * 1.5;
              if (arch) continue;
              this.s(fx + i, fy + j, mix(0x0d0808, 0x2a1a14, j / fh));
            }
          const lit = q.on;
          for (let i = 0; i < fwid - 2; i++) {
            this.s(fx + 1 + i, fy + fh - 3, W[i % 5 === 0 ? 4 : 2]);
            this.s(fx + 1 + i, fy + fh - 2, W[1]);
            if (i > 3 && i < fwid - 6) this.s(fx + 2 + i, fy + fh - 5, W[i % 4 === 0 ? 4 : 3]);
          }
          // Wrought-iron chimney crane suspending a big steaming cauldron over the fire.
          this.r(fx + 2, fy + 3, (fwid >> 1) - 1, 1, P.iron[2]);
          this.r(fx + (fwid >> 1), fy + 3, 1, 6, P.iron[2]);
          this.vase(fx + (fwid >> 1), fy + 14, 6, (t) => 3.8 - Math.abs(t - 0.4) * 2.2, P.iron, true);
          this.fires.push({ x: fx + 1, y: fy + fh - 4, w: fwid - 2, h: 13, lit });
          if (lit) {
            this.lights.push({ x: fx + fwid / 2, y: fy + fh - 8, c: 0xff8a3a, rad: 68, k: 1.7, phase: q.seed % 100 });
            this.smoke.push({ x: fx + fwid / 2, y: fy + 6 });
          }
          break;
        }
        this.r(X + 5, flue, 22, bodyTop - flue, (i, j) => (i === 0 || i === 21 ? P.stone[1] : scale(stone(i, j), 0.95)));
        for (let j = 0; j < bodyTop - flue; j++) if (p.wear > 0.2) this.s(X + 14 + Math.round(Math.sin(j * 0.3) * 2), flue + j, scale(P.stone[1], 0.8));
        this.sprite("fireplace", X - 2, bodyTop - 4);
        this.vase(X + 5, bodyTop - 4, 5, (t) => 1.6 - t * 0.4, P.clay);
        this.r(X + PW - 8, bodyTop - 9, 2, 5, P.linen[5]);
        this.flames.push({ x: X + PW - 7, y: bodyTop - 11 });
        this.vase(X + PW - 13, bodyTop - 4, 4, () => 1.2, P.iron);
        const fx = X + 7, fy = oy - 14, fwid = PW - 14, fh = 22;
        for (let j = 0; j < fh; j++)
          for (let i = 0; i < fwid; i++) {
            const arch = j < 4 && Math.abs(i - fwid / 2 + 0.5) > fwid / 2 - (4 - j) * 1.4;
            if (arch) continue;
            this.s(fx + i, fy + j, mix(0x0d0808, 0x2a1a14, j / fh));
          }
        const lit = q.on;
        for (let i = 0; i < fwid - 2; i++) {
          this.s(fx + 1 + i, fy + fh - 3, W[i % 5 === 0 ? 4 : 2]);
          this.s(fx + 1 + i, fy + fh - 2, W[1]);
          if (i > 2 && i < fwid - 5) this.s(fx + 2 + i, fy + fh - 5, W[i % 4 === 0 ? 4 : 3]);
        }
        this.r(fx + fwid / 2, fy + 2, 1, 7, P.iron[1]);
        this.vase(fx + fwid / 2, fy + 13, 5, (t) => 3 - Math.abs(t - 0.4) * 2, P.iron, true);
        this.fires.push({ x: fx + 1, y: fy + fh - 4, w: fwid - 2, h: 12, lit });
        if (lit) {
          this.lights.push({ x: fx + fwid / 2, y: fy + fh - 8, c: 0xff8a3a, rad: 58, k: 1.6, phase: q.seed % 100 });
          this.smoke.push({ x: fx + fwid / 2, y: fy + 6 });
        }
        break;
      }
      case "shelf": {
        if (q.side) {
          const name = `${p.role === "sleep" ? "press" : "cupboard"}-${q.side}`;
          this.sprite(name, X, Y + PD - SPRITES[name].length);
          break;
        }
        const x0 = X + 1, w = PW - 2, style = p.styles.shelf ?? "bookcase", dens = [0.45, 0.75, 1][p.finish];
        if (style === "niche") {
          // An arched recess in the wall itself, tile-framed in finer houses.
          const top = oy - 40, nw = w - 4, nx = x0 + 2, nh = 30;
          for (let j = -2; j < nh + 2; j++)
            for (let i = -2; i < nw + 2; i++) {
              const archY = j - Math.max(0, 6 - Math.round(Math.sqrt(Math.max(0, 36 - (i - nw / 2 + 0.5) ** 2 * (36 / (nw * nw / 4))))));
              const inside = i >= 0 && i < nw && j >= 0 && j < nh && archY >= 0;
              const rim = !inside && i >= -2 && i < nw + 2 && j < nh + 2 && archY >= -2;
              if (inside) this.s(nx + i, top + j, mix(0x2a1c16, P.wall[1], 0.4 + (j / nh) * 0.3));
              else if (rim) this.s(nx + i, top + j, p.finish === 2 ? ((i + j) & 1 ? P.acc[3] : P.linen[4]) : P.trim[(i + j) % 3 === 0 ? 2 : 3]);
            }
          for (const bj of [14, 29]) this.r(nx, top + bj, nw, 2, (_i, j) => W[j === 0 ? 4 : 2]);
          this.goods(nx + 1, top + 13, nw - 2, q.seed, dens);
          this.goods(nx + 1, top + 28, nw - 2, q.seed + 5, dens);
          break;
        }
        if (style === "tansu") {
          const h = 28;
          this.box(x0, oy, w, 6, h, W, W);
          const fy = oy + 6 - h + 2, rows = 3, cols = Math.max(1, Math.round(w / 12));
          for (let rr = 0; rr < rows; rr++)
            for (let cc = 0; cc < cols; cc++) {
              const dx = x0 + 1 + Math.round((cc * (w - 2)) / cols), dw = Math.round((w - 2) / cols) - 1, dyy = fy + rr * 8;
              this.r(dx, dyy, dw, 7, (i, j) => (i === 0 || j === 0 ? W[4] : i === dw - 1 || j === 6 ? W[1] : W[3]));
              this.r(dx + (dw >> 1) - 1, dyy + 3, 3, 1, P.iron[1]);
            }
          for (const cx of [x0, x0 + w - 2]) this.r(cx, oy + 6 - h, 2, 3, P.iron[2]);
          if (p.finish > 0) this.vase(x0 + 5, oy + 6 - h - 1, 5, (t) => 2 - t * 0.6, P.clay);
          break;
        }
        if (style === "open" || style === "linen") {
          if (style === "open" && q.w <= 2) {
            // A kitchen's rack: crocks, bowls and mugs stood along each board.
            const name = q.w === 1 ? "rack1" : "rack", y = oy + 6 - SPRITES[name].length;
            this.sprite(name, X, y);
            for (const foot of [12, 26, 40]) this.stand(p.styles.lamp ? ["can", "cereal", "mugm", "jarm", "bottlem", "mugm"] : ["jug", "bowl", "mug", "bowl", "loaf"], X + 3, X + PW - 4, y + foot, q.seed + foot * 7);
            break;
          }
          const h = 40;
          for (const lx of [x0, x0 + w - 2]) this.r(lx, oy + 5 - h, 2, h, (i) => W[i ? 1 : 3]);
          const boards = [oy + 3, oy - 9, oy - 21, oy - 33];
          for (const bb of boards) this.r(x0, bb, w, 2, (_i, j) => W[j === 0 ? 4 : 2]);
          if (style === "linen") {
            for (const bb of boards.slice(0,3)) for (let dx = 3; dx < w-5; dx += 12) {
              const layers = 2 + Math.floor(hash(bb, dx, q.seed)*3);
              this.r(x0+dx, bb-layers*2, Math.min(10,w-dx-2), layers*2, (i,j) => j%2 ? P.linen[3] : i===1 ? P.acc[4] : P.linen[5]);
            }
          } else boards.slice(1).forEach((bb, row) => this.goods(x0 + 2, bb, w - 4, q.seed + row * 17, Math.min(1, dens + 0.2)));
          break;
        }
        if (q.w <= 2 && (style === "hutch" || (!p.styles.shelf && p.trade !== "scholar" && p.trade !== "merchant"))) {
          if (p.role === "sleep") {
            // In a bedroom, a press for clothes and linen.
            const press = q.w === 1 ? "wardrobe1" : "wardrobe";
            this.sprite(press, X, oy + 12 - SPRITES[press].length);
            break;
          }
          this.dresser(q, X, oy, PW);
          break;
        }
        if (q.w <= 2) {
          this.sprite(q.w === 1 ? "bookcase1" : "bookcase2", X, oy + 5 - 46);
          break;
        }
        const h = 42;
        this.box(x0, oy, w, 5, h, W, W);
        this.r(x0 + 2, oy + 5 - h + 2, w - 4, h - 4, W[0]);
        const boards = [oy + 3, oy - 8, oy - 19, oy - 30];
        for (const bb of boards) this.r(x0 + 1, bb, w - 2, 2, (_i, j) => W[j === 0 ? 4 : 2]);
        this.r(x0, oy + 5 - h, 2, h, W[2]);
        this.r(x0 + w - 2, oy + 5 - h, 2, h, W[1]);
        boards.slice(1).forEach((bb, row) => this.goods(x0 + 3, bb, w - 6, q.seed + row * 17, dens));
        if (p.finish === 2) this.r(x0 - 1, oy + 5 - h - 2, w + 2, 2, (_i, j) => W[j === 0 ? 5 : 3]);
        this.vase(x0 + w / 2, oy - h + 4, 5, (t) => 3 - t, P.straw, false);
        break;
      }
      case "tapestry": {
        const x0 = X + 1, top = oy - 44, w = 14, h = 28, motif = Math.abs(q.seed) % 4;
        this.dim(x0 + 1, top + 1, w, h + 1, 0.82);
        this.r(x0 - 1, top - 2, w + 2, 2, W[3]);
        this.s(x0 - 2, top - 2, P.brass[4]);
        this.s(x0 + w + 1, top - 2, P.brass[4]);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const fold = i % 5 === 4 ? 0.9 : 1;
            let c: number;
            if (i === 0 || i === w - 1) c = P.acc[1];
            else if (j === 0 || j === h - 1) c = P.brass[4];
            else if (motif === 1) {
              // Stepped Anatolian/Persian medallion kilim hanging.
              const dx = Math.abs(i - 6.5), dy = Math.abs(j - 13.5), dm = dx + dy;
              c = dm < 3 ? P.brass[4] : dm < 5 ? P.linen[5] : dm < 8 ? P.acc2[2] : (j % 6 === 0 ? P.trim[4] : P.acc[2]);
            } else if (motif === 2) {
              // Pictorial millefleurs / heraldic banner with golden crest and deep foliage field.
              const crest = Math.hypot((i - 6.5) / 3.8, (j - 11) / 5.5);
              c = crest < 0.55 ? P.brass[4] : crest < 1 ? P.acc[3] : ((i * 3 + j * 5) % 11 === 0 ? P.linen[4] : (j > 20 ? P.leaf[2] : P.acc2[1]));
            } else if (motif === 3) {
              // Andean / African geometric stepped strip cloth.
              const band = Math.floor(j / 5) % 3;
              const step = Math.abs(((i + j) % 6) - 3) <= 1;
              c = step ? (band === 0 ? P.brass[4] : P.linen[5]) : band === 0 ? P.acc[2] : band === 1 ? P.acc2[2] : P.acc3[2];
            } else {
              const dm = Math.abs(i - 6.5) + Math.abs((j % 12) - 6);
              c = j % 12 === 0 ? P.trim[4] : dm < 3 ? P.acc3[4] : dm < 5 ? P.acc2[2] : dm === 6 ? P.trim[4] : P.acc[2 + ((i + j) & 1)];
            }
            this.s(x0 + i, top + j, fold < 1 ? scale(c, fold) : c);
          }
        for (let i = 0; i < w; i += 2) this.r(x0 + i, top + h, 1, 2 + (i % 4 === 0 ? 1 : 0), P.brass[3]);
        break;
      }
      case "plates": {
        this.r(X, oy - 36, PW, 2, W[3]);
        this.r(X, oy - 24, PW, 2, W[3]);
        for (let k = 0; k < 2; k++) this.plate(X + 4 + k * 8, oy - 31, q.seed + k);
        this.vase(X + 5, oy - 26, 5, (t) => 2 - t, P.clay);
        this.vase(X + 11, oy - 26, 6, (t) => 2.2 - Math.abs(t - 0.5) * 1.5, P.acc);
        break;
      }
      case "map": {
        const x0 = X + 1, top = oy - 40, w = 14, h = 14;
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const land = hash(i >> 1, j >> 1, q.seed) + Math.sin(i * 0.5 + j * 0.3) * 0.3 > 0.55;
            this.s(x0 + i, top + j, i === 0 || j === 0 || i === w - 1 || j === h - 1 ? P.paper[2] : land ? P.paper[3] : mix(P.paper[4], 0x6aa0c0, 0.35));
          }
        for (let i = 2; i < 12; i += 2) this.s(x0 + i, top + 4 + Math.round(Math.sin(i) * 2 + i * 0.4), 0xa8302a);
        this.s(x0, top, P.brass[4]);
        this.s(x0 + w - 1, top, P.brass[4]);
        break;
      }
      case "pegs": {
        const arms = p.styles.pegs;
        if (arms === "wampum") {
          // A wampum belt of white and purple shell beads; the Hiawatha belt's four squares and the tree between.
          const by = oy - 34;
          this.r(X + 1, by, PW - 2, 7, (i, j) => {
            const k = Math.floor((i - 1) / 3.5);
            const sq = (i % 4 < 3 && j >= 2 && j <= 4 && k % 1 === 0) && (i < 6 || i > 9);
            const tree = (i === 7 || i === 8) && j >= 1 || (j === 3 && i >= 6 && i <= 9);
            return j === 0 || j === 6 ? 0x3a2448 : sq || tree ? 0xf0ece0 : (i + j) & 1 ? 0x4a2a5a : 0x5a3468;
          });
          for (let i = 1; i < PW - 1; i += 3) this.s(X + i, by + 7 + (i & 1), 0x8a6a4a);
          break;
        }
        if (arms === "maasai" || arms === "aztec") {
          const cx = X + 8, top = oy - 42;
          for (const [dx, lean] of [[-5, 1], [5, -1]] as const)
            for (let j = 0; j < 30; j++) {
              const x = cx + dx + Math.round((j - 15) * lean * -0.15);
              this.s(x, top + j, j < 5 ? (arms === "aztec" ? 0x1a1a22 : P.iron[4]) : W[2 + (j & 1)]);
            }
          if (arms === "maasai") {
            // An oval shield of buffalo hide, painted in the age-set's red, black and white.
            for (let j = 0; j < 22; j++)
              for (let i = -5; i <= 5; i++) {
                const e = Math.hypot(i / 5.5, (j - 10.5) / 11);
                if (e > 1) continue;
                const band = Math.abs(i) < 1 ? 0x1a1412 : Math.abs(j - 10.5) < 2 ? 0xe8e0d0 : (j < 10) === (i < 0) ? 0xa82a1e : 0xe8e0d0;
                this.s(cx + i, top + 5 + j, e > 0.86 ? 0x5a3a22 : band);
              }
          } else {
            // A chimalli: a round shield of feathers on cane, a fringe hanging below; a macuahuitl edged with obsidian.
            for (let j = -7; j <= 7; j++)
              for (let i = -7; i <= 7; i++) {
                const e = Math.hypot(i, j);
                if (e > 7.4) continue;
                this.s(cx + i, top + 14 + j, e > 6.4 ? 0xd8a838 : e > 4.5 ? (Math.atan2(j, i) * 3 + 10 | 0) % 2 ? 0x2a7aa8 : 0xe8e0d0 : e > 2 ? 0x2a7aa8 : 0xd8a838);
              }
            for (let i = -5; i <= 5; i += 2) for (let j = 0; j < 4; j++) this.s(cx + i, top + 22 + j, j < 2 ? 0x3a8a4a : 0xc83a2a);
          }
          break;
        }
        this.r(X, oy - 38, PW, 2, (_i, j) => W[j === 0 ? 4 : 2]);
        const pantryRack = !p.styles.lamp && (p.role === "kitchen" || p.role === "store");
        const kinds = this.p.trade === "weaver" ? [P.acc, P.acc2, P.acc3] : pantryRack ? [P.leaf, P.linen, P.clay] : [P.leaf, P.straw, P.pale];
        for (let k = 0; k < 3; k++) {
          const bx = X + 3 + k * 5, len = 7 + (hash(k, 0, q.seed) * 5 | 0), R = kinds[(k + q.seed) % 3];
          this.s(bx, oy - 37, P.iron[3]);
          if (pantryRack && k === 1) {
            // Braided garlic / onion rope hanging from the kitchen rail.
            for (let j = 0; j < 9; j += 3) {
              this.r(bx - 1, oy - 35 + j, 3, 2, (i) => (i === 0 ? P.linen[5] : P.linen[3]));
              this.s(bx, oy - 36 + j, P.straw[3]);
            }
            continue;
          }
          for (let j = 0; j < len; j++) {
            const wd = Math.round(Math.min(j + 1, len - j) * 0.6);
            for (let i = -wd; i <= wd; i++) this.s(bx + i, oy - 36 + j, R[(i + j) % 3 === 0 ? 4 : i > 0 ? 2 : 3]);
          }
        }
        break;
      }
      case "loom": {
        const bx0 = X + 3, bx1 = X + PW - 4, back = Y + 6, top = back - 44;
        const post = (x: number, y: number, h: number) => this.r(x, y - h, 4, h, (i, j) => (j === 0 ? W[5] : W[i === 0 ? 4 : i === 1 ? 3 : i === 2 ? 2 : 1]));
        post(bx0 - 2, back, 46);
        post(bx1 - 1, back, 46);
        // The cloth beam: a round roll with the finished cloth wound on it.
        this.r(bx0 - 3, top - 3, bx1 - bx0 + 7, 5, (i, j) => (i < 2 || i > bx1 - bx0 + 4 ? W[j === 0 ? 5 : j === 4 ? 1 : 3] : [P.acc[4], P.acc[3], P.acc2[3], P.acc[2], P.acc[1]][j]));
        const cloth = 17, weights = back - 6;
        for (let i = bx0 + 2; i < bx1 - 1; i++) {
          const u = i - bx0;
          for (let y = top + 2; y < top + 2 + cloth; y++) {
            const v = y - top, dm = Math.abs((u % 10) - 5) + Math.abs((v % 10) - 5);
            this.s(i, y, v === cloth - 1 ? P.linen[2] : dm === 4 ? P.acc3[4] : dm < 2 ? P.acc2[3] : v % 10 < 2 ? P.trim[3] : P.acc[(u + v) % 2 ? 3 : 2]);
          }
          if (u % 2 === 0) for (let y = top + 2 + cloth; y < weights; y++) this.s(i, y, P.linen[u % 4 === 0 ? 4 : 3]);
        }
        // Heddle bar and shed rod across the warp.
        this.r(bx0 - 1, top + 2 + cloth + 5, bx1 - bx0 + 3, 2, (_i, j) => W[j === 0 ? 4 : 2]);
        this.r(bx0 + 1, top + 2 + cloth + 10, bx1 - bx0 - 1, 1, W[3]);
        for (let i = bx0 + 2; i < bx1 - 2; i += 4) this.vase(i + 1, weights + 3, 4, (t) => 1.4 - t * 0.3, P.clay, false);
        this.r(bx0 + 4, top + 2 + cloth - 2, 6, 2, (_i, j) => (j === 0 ? W[5] : W[3]));
        this.box(X + PW / 2 - 9, Y + PD - 8, 18, 5, 8, W, W);
        this.r(X + PW / 2 - 7, Y + PD - 3, 2, 3, W[1]);
        this.r(X + PW / 2 + 5, Y + PD - 3, 2, 3, W[1]);
        break;
      }
      case "spinwheel": {
        // A Saxony wheel: a bench on three splayed legs, a rimmed wheel of eight
        // spokes turning when in use, the flyer and bobbin, and the distaff of fibre.
        const cx = X + 10, cy = Y + PD - 17, rr = 7, a = this.turn.get(q.id) ?? 0;
        this.r(X + 2, Y + PD - 9, 14, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : j === 2 ? W[1] : W[3]));
        for (const [lx, sk] of [[X + 3, -1], [X + 14, 1], [X + 9, 0]] as const)
          for (let j = 0; j < 5; j++) this.r(lx + Math.round(sk * j * 0.4), Y + PD - 6 + j, 2, 1, W[j < 2 ? 3 : 2]);
        this.r(X + 5, Y + PD - 2, 9, 1, W[2]);
        for (const px of [cx - 1, cx + 1]) this.r(px, cy, 1, Y + PD - 9 - cy, W[px < cx ? 4 : 2]);
        for (let k = 0; k < 64; k++) {
          const t = (k / 64) * Math.PI * 2, top = Math.sin(t) < 0;
          this.s(cx + Math.cos(t) * rr, cy + Math.sin(t) * rr, W[top ? 5 : 2]);
          this.s(cx + Math.cos(t) * (rr - 1), cy + Math.sin(t) * (rr - 1), W[top ? 3 : 1]);
        }
        for (let k = 0; k < 8; k++) {
          const t = a + (k / 8) * Math.PI * 2;
          for (let s2 = 1; s2 < rr - 1; s2++) this.s(cx + Math.cos(t) * s2, cy + Math.sin(t) * s2, W[s2 < 3 ? 4 : 3]);
        }
        this.disc(cx, cy, 1, P.brass);
        // Flyer and bobbin on the left, the drive band running to it.
        this.r(X + 2, cy - 3, 5, 3, (i, j) => (j === 1 ? P.linen[i % 2 ? 4 : 5] : W[j === 0 ? 4 : 2]));
        this.r(X + 4, cy - 2, cx - X - 4, 1, P.linen[3]);
        this.r(X + 4, cy - 1 + rr, cx - X - 4, 1, P.linen[2]);
        this.r(X + 4, cy - 1, 1, rr + 1, P.linen[3]);
        // The distaff, a cloud of fibre on a stick.
        this.r(X + 15, Y + PD - 26, 1, 17, W[2]);
        this.disc(X + 15, Y + PD - 27, 3, P.linen);
        this.s(X + 14, Y + PD - 29, P.linen[5]);
        break;
      }
      case "basket": {
        const cx = X + 8, base = Y + PD - 3;
        this.sprite("basket", cx - 6, base - 8);
        const balls = [P.acc, P.acc2, P.linen, P.acc3];
        this.disc(cx - 3, base - 11, 3, balls[q.seed % 4]);
        this.disc(cx + 2, base - 12, 3, balls[(q.seed + 1) % 4]);
        this.disc(cx, base - 10, 2, balls[(q.seed + 2) % 4]);
        break;
      }
      case "bolts": {
        const R = [P.acc, P.linen, P.acc2, P.dye[1], vatDye(p, q.seed)], base = Y + PD - 3;
        for (let k = 0; k < 5; k++)
          this.bolt(X + (k < 3 ? 2 : 4) + k % 3 * 4, base - 4, (k < 3 ? 13 : 9) + (q.seed + k) % 3, R[(q.seed + k) % 5]);
        this.sprite("basket", X + 2, base - 8);
        break;
      }
      case "vat": {
        const cx = X + 8, base = Y + PD - 2;
        if (p.styles.vat === "boiler") {
          this.vase(cx, base, 27, (t) => t < 0.12 ? 6 : t < 0.85 ? 7 : 7 * Math.sqrt((1 - t) / 0.15), COPPER, false);
          for (const dy of [4, 14, 22]) this.r(cx - 7, base - dy, 15, 2, (i, j) => P.brass[j ? 1 : i < 6 ? 5 : 3]);
          this.r(cx - 1, base - 32, 3, 7, (i) => COPPER[4 - i]);
          this.r(cx - 2, base - 33, 5, 2, (_i, j) => COPPER[j ? 2 : 5]);
          break;
        }
        const dyed = p.styles.vat === "dyevat", dye = dyed ? vatDye(p, q.seed) : P.clay;
        if (dyed && q.w > 1) {
          const jar = X + PW - 7, glaze = P.acc;
          this.r(X + 12, base - 9, PW - 14, 10, (i, j) =>
            j === 0 || j === 6 ? W[4] : j >= 7 ? W[j === 9 ? 0 : 2] : i < 7 && hash(i, j, q.seed) < 0.35 ? dye[2] : W[3]);
          this.vase(jar, base - 3, 10, t => 3 + 2 * Math.sin(t * Math.PI), glaze);
          this.r(jar - 4, base - 11, 9, 2, (_i, j) => glaze[j ? 2 : 5]);
          this.r(jar - 3, base - 11, 7, 1, dye[0]);
          this.r(jar - 2, base - 10, 5, 1, dye[3]);
          this.s(jar - 2, base - 10, dye[5]);
          for (let j = 0; j < 10; j++) this.r(jar + (j >> 1), base - 10 - j, 2, 1, i => j < 3 ? dye[1] : W[i ? 2 : 5]);
          this.r(jar - 4, base - 6, 9, 1, i => P.straw[i < 3 ? 5 : 3]);
        }
        if (dyed) {
          const rod = base - 26;
          for (const x of [X + 1, X + 13]) this.r(x, rod - 1, 2, 17, i => W[i ? 1 : 4]);
          this.r(X, rod, 16, 2, (_i, j) => W[j ? 2 : 5]);
          this.hangingCloth(X + 4, rod, 8, 17, dye, 1);
        }
        for (let i = -7; i <= 7; i++) {
          const bow = Math.round(i * i / 24);
          for (let j = 0; j < 11; j++) {
            const shade = i < -5 || i > 4 ? 2 : i < -1 ? 4 : 3;
            const hoop = dyed ? P.brass : P.iron;
            const c = j === 2 || j === 8 ? hoop[shade + (i === -4 ? 1 : 0)] :
              !j || (i + 7) % 3 === 0 ? W[1] : dyed && j > 5 ? mix(W[shade], dye[1], 0.35) : W[shade];
            this.s(cx + i, base - j - bow, c);
          }
          for (let j = -3; j <= 3; j++) {
            const r = i * i / 52 + j * j / 11;
            if (r < 1) this.s(cx + i, base - 12 + j, r > 0.55 ? W[j < 0 ? 2 : 5] : dye[j < 0 ? 1 : 3]);
          }
        }
        if (dyed) {
          this.r(cx - 4, base - 14, 7, 3, (i, j) => dye[j === 2 ? 1 : [2, 4, 2, 3, 1, 3, 2][i]]);
          this.r(cx - 6, base - 11, 4, 1, dye[4]);
          this.r(cx + 1, base - 10, 3, 1, dye[5]);
          this.s(cx - 4, base - 12, P.linen[5]);
          this.s(cx + 5, base - 12, P.linen[5]);
          this.s(cx + 2, base - 8, dye[2]);
          this.s(cx + 2, base - 7, dye[1]);
        } else this.r(cx - 3, base - 12, 3, 1, dye[5]);
        if (!dyed || q.w === 1)
          for (let j = 0; j < 9; j++) this.r(cx + 3 + (j >> 2), base - 12 - j, 2, 1, (i) => W[i ? 2 : 5]);
        break;
      }
      case "counter": {
        const cs = p.styles.counter;
        if (cs === "utility") {
          this.box(X+1, Y+3, PW-2, PD-5, 14, P.linen, P.iron);
          for (let dx = 4; dx+8 < PW; dx += 14) {
            this.r(X+dx, Y+PD-17, 10, 9, (i,j) => i===9 || j===8 ? P.iron[2] : P.linen[3]);
            this.r(X+dx+3, Y+PD-16, 4, 1, P.iron[2]);
          }
          this.r(X+4,Y-11,14,2,P.linen[5]);
          this.r(X+PW-12,Y-14,5,6,(i,j) => i===0 || j===0 ? P.linen[5] : P.pale[3]);
          break;
        }
        if (cs === "graincontrol") {
          const base = Y + PD - 2, top = base - 22;
          this.r(X + 1, top, PW - 2, 22, (i, j) => (j === 0 ? 0x9aa8b0 : i === 0 ? 0x809098 : i === PW - 3 || j === 21 ? 0x2c363c : j > 14 ? 0x48565e : 0x62727a));
          for (let k = 0; k < 3; k++) {
            this.disc(X + 8 + k * 12, top + 6, 3, [0, 0x1c2428, 0xd8d6c8, 0xf2f0e4, 0xffffff, 0xffffff]);
            this.s(X + 8 + k * 12 + (k % 2 ? 1 : -1), top + 5, 0x1a1e22);
          }
          this.g(X + PW - 9, top + 5, 0x4ce878);
          this.g(X + PW - 5, top + 5, 0xffc040);
          this.r(X + 4, top + 12, PW - 8, 4, (i, j) => (j === 0 ? 0x242c30 : i % 4 === 1 ? 0xd8c894 : 0x38444a));
          break;
        }
        if (cs === "dairy") {
          const base = Y + PD - 2, top = base - 14;
          this.box(X + 1, Y + 3, PW - 2, PD - 5, 14, P.pale, W);
          for (const mx of [X + 7, X + 18]) {
            this.r(mx, top - 10, 7, 10, (i, j) => (j === 0 ? 0xf2f6f8 : i === 0 ? 0xd4dce2 : i === 6 ? 0x6e7c84 : 0xaebbc4));
            this.r(mx + 1, top - 12, 5, 2, 0xc8d4dc);
          }
          this.vase(X + PW - 10, top, 8, () => 4.2, P.brass, false);
          this.r(X + PW - 11, top - 11, 2, 5, W[4]);
          break;
        }
        if (cs === "thresh") {
          const base = Y + PD - 2, top = base - 13;
          this.r(X + 1, top, PW - 2, 4, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
          for (const lx of [X + 3, X + PW - 6]) this.r(lx, top + 4, 3, 9, W[1]);
          for (let k = 0; k < 3; k++) this.r(X + 4 + k * 13, top - 5, 11, 5, (i, j) => (i === 5 ? W[1] : P.straw[j === 0 ? 5 : (i + j) % 2 ? 4 : 3]));
          this.r(X + 6, base - 4, PW - 12, 2, (i) => P.straw[i % 2 ? 4 : 3]);
          break;
        }
        if (cs === "sluice") {
          const base = Y + PD - 2, top = base - 18;
          this.r(X + 1, top + 4, PW - 2, 14, (i, j) => (j === 0 ? P.stone[5] : i === 0 ? P.stone[4] : j > 11 ? P.stone[1] : P.stone[3]));
          this.r(X + 5, top + 8, PW - 10, 7, (i, j) => ((i + j) % 3 === 0 ? 0x5aa4c0 : 0x367a98));
          this.r(X + (PW >> 1) - 5, top, 10, 12, (i, j) => (i === 0 || i === 9 ? W[1] : j % 3 === 0 ? P.iron[2] : W[3]));
          this.disc(X + (PW >> 1), top - 2, 3, P.iron);
          break;
        }
        if (cs === "oilpress" || cs === "sugarpress") {
          const base = Y + PD - 2, top = base - 26;
          for (const px0 of [X + 3, X + PW - 6]) this.r(px0, top, 3, 26, (i) => W[i === 0 ? 4 : i === 2 ? 1 : 3]);
          this.r(X + 2, top, PW - 4, 4, (_i, j) => W[j === 0 ? 5 : j === 3 ? 1 : 3]);
          this.r(X + (PW >> 1) - 2, top + 4, 4, 10, (_i, j) => W[j % 2 ? 4 : 2]);
          this.r(X + 7, base - 12, PW - 14, 7, (_i, j) => (j % 2 === 0 ? P.straw[4] : P.straw[2]));
          this.r(X + 4, base - 5, PW - 8, 5, (_i, j) => (j === 0 ? P.stone[4] : P.stone[2]));
          break;
        }
        if (cs === "papermill") {
          const base = Y + PD - 2, top = base - 15;
          this.r(X + 1, top, PW - 2, 15, (i, j) => (j === 0 ? W[5] : i === 0 || i === PW - 3 ? W[1] : j % 5 === 0 ? P.iron[2] : W[3]));
          this.r(X + 4, top + 2, PW - 16, 6, (i, j) => ((i + j) % 4 === 0 ? 0xf6f2e4 : 0xe4dec8));
          this.r(X + PW - 11, top - 2, 8, 5, (_i, j) => (j === 0 ? 0xfaf6ec : j % 2 ? 0xdad4c4 : 0xeee8d8));
          break;
        }
        if (cs === "minehoist") {
          const base = Y + PD - 2, top = base - 22;
          for (const px0 of [X + 3, X + PW - 6]) this.r(px0, top + 4, 3, 18, W[2]);
          this.r(X + 6, top + 6, PW - 12, 8, (i, j) => (i % 2 === 0 ? P.straw[3] : P.straw[2] + (j === 0 ? 0x101010 : 0)));
          this.r(X + PW - 3, top + 8, 3, 2, P.iron[3]);
          this.r(X + PW - 1, top + 8, 1, 6, P.iron[4]);
          this.r(X + 5, base - 5, PW - 10, 5, (i, j) => P.stone[(i + j) % 3 === 0 ? 4 : 2]);
          break;
        }
        if (cs === "joinery" || cs === "shipyard" || cs === "mason") {
          const base = Y + PD - 2, top = base - 15;
          this.r(X + 1, top, PW - 2, 5, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : j === 4 ? W[1] : W[3]));
          for (const lx of [X + 3, X + PW - 6]) this.r(lx, top + 5, 3, 10, W[1]);
          this.r(X + 5, top + 10, PW - 10, 2, W[2]);
          if (cs === "mason") {
            this.r(X + 8, top - 6, 14, 6, (i, j) => (j === 0 ? P.stone[5] : i === 0 ? P.stone[4] : P.stone[3]));
            this.r(X + 26, top - 2, 6, 2, P.iron[4]);
          } else {
            this.r(X + 5, top - 2, PW - 14, 2, (_i, j) => W[j ? 3 : 5]);
            this.r(X + PW - 9, top + 1, 4, 5, P.iron[2]);
            for (let k = 0; k < 5; k++) this.s(X + 6 + k * 6, base - 1, P.straw[4]);
          }
          break;
        }
        if (cs === "deco") {
          const h = 18, y0 = Y + 3, d = PD - 5;
          this.box(X + 1, y0, PW - 2, d, h, P.stone, P.trim);
          for (let i = 3; i < PW - 4; i++) {
            const k = (i % 12) - 6;
            for (let j = 3; j < h - 3; j++) if (Math.abs(k) === ((j - 3) % 7)) this.s(X + 1 + i, y0 + d - h + j, P.brass[4]);
          }
          this.r(X + 1, y0 + d - h + 1, PW - 2, 1, P.brass[5]);
          this.disc(X + 10, y0 - h + 4, 2, P.brass);
          this.r(X + PW - 16, y0 - h + 3, 10, 5, (i, j) => (i === 5 ? P.paper[1] : j === 0 ? P.paper[5] : P.paper[4]));
          break;
        }
        const h = 18, y0 = Y + 3, d = PD - 5;
        this.box(X + 1, y0, PW - 2, d, h, W, W);
        for (let i = 6; i < PW - 6; i += 12) this.r(X + i, y0 + d - h + 4, 8, h - 7, (a, b) => (a === 0 || b === 0 ? W[1] : a === 7 || b === h - 8 ? W[4] : W[2]));
        const top = y0 - h + 2;
        this.r(X + 6, top + 1, 1, 7, P.brass[3]);
        this.r(X + 2, top, 9, 1, P.brass[4]);
        this.r(X + 1, top + 4, 3, 1, P.brass[2]);
        this.r(X + 8, top + 3, 3, 1, P.brass[2]);
        this.s(X + 2, top + 1, P.brass[3]);
        this.s(X + 9, top + 1, P.brass[3]);
        for (let k = 0; k < 3; k++) for (let j = 0; j <= k + 1; j++) this.r(X + 14 + k * 3, top + 6 - j, 2, 1, P.brass[j % 2 ? 5 : 3]);
        this.r(X + PW - 16, top + 3, 10, 5, (i, j) => (i === 5 ? P.paper[1] : j === 0 ? P.paper[5] : (j & 1) && i % 5 > 0 && i % 5 < 4 ? P.paper[2] : P.paper[4]));
        this.r(X + PW - 16, top + 8, 10, 1, P.acc[1]);
        break;
      }
      case "jars": {
        const n = q.w * 2, R = [P.clay, P.pale, P.clay, P.acc];
        if (p.styles.vat === "dyevat") {
          this.r(X, Y + PD - 9, PW, 10, (i, j) => P.wood[!i || i === PW - 1 || j === 9 ? 0 : j % 4 === 0 ? 4 : 2]);
          this.r(X + 1, Y + PD, PW - 2, 1, P.wood[3]);
        }
        for (let k = 0; k < n; k++) {
          const tall = hash(k, 1, q.seed) < 0.55, x = X + 1 + k * Math.floor((PW - 9) / Math.max(1, n - 1));
          const body = R[(k + q.seed) % 4];
          if (p.styles.vat === "dyevat") {
            const cx = x + 4, base = Y + PD - ((k & 1) ? 5 : 2), h = (k & 1 ? 10 : 6) + (tall ? 2 : 0);
            this.vase(cx, base, h, t => 2 + 2 * Math.sin(t * Math.PI), body);
            this.r(cx - 3, base - h + 3, 7, 1, i => P.straw[i < 3 ? 5 : 3]);
            if (k % 2 === 0) this.r(cx - 1, base - h + 2, 3, 1, vatDye(p, q.seed)[3]);
          } else this.sprite(tall ? "amphora" : "pot", x, Y + PD - (tall ? 17 : 11) - (k & 1) * 2, { clay: body });
        }
        break;
      }
      case "crate": {
        this.sprite("crate", X, Y + PD - 15);
        if (q.seed % 2 === 0) this.sprite("barrel", X + 2, Y + PD - 26);
        break;
      }
      case "nestbox": {
        const base = Y + PD - 2;
        this.r(X + 2, base - 13, 28, 13, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : i === 27 ? W[1] : W[2]));
        for (let k = 0; k < 3; k++) {
          const bx = X + 4 + k * 9;
          this.r(bx, base - 10, 7, 8, 0x241612);
          this.r(bx, base - 5, 7, 3, (i, j) => P.straw[(i + j + k) % 3 === 0 ? 5 : 3]);
          if ((q.seed >> k) & 1) (this.s(bx + 2, base - 6, 0xf6eedc), this.s(bx + 3, base - 6, 0xe2d6bc));
        }
        this.r(X + 2, base, 28, 1, W[1]);
        break;
      }
      case "roost": {
        const base = Y + PD - 1;
        for (const px of [X + 3, X + 27]) this.r(px, base - 20, 2, 20, (i) => W[i ? 2 : 4]);
        this.r(X + 1, base - 15, 30, 2, (_i, j) => W[j ? 2 : 5]);
        this.r(X + 1, base - 8, 30, 2, (_i, j) => W[j ? 1 : 4]);
        // The flock is on the perch from dusk to dawn.
        if (p.hour >= 18.5 || p.hour < 5.5)
          for (let k = 0; k < 3; k++) {
            const hx = X + 5 + k * 9, hy = base - 22, body = [0xf2ead6, 0xc07a40, 0x5a4a4a][(q.seed + k) % 3];
            this.r(hx, hy + 2, 6, 5, body);
            this.r(hx + 1, hy, 3, 3, body);
            this.s(hx + 1, hy - 1, 0xd8442c);
            this.s(hx, hy + 1, 0xe89a2c);
            this.s(hx + 2, hy + 1, 0x241612);
          }
        for (let i = 0; i < 5; i++) this.s(X + 4 + hash(i, 3, q.seed) * 24, base - hash(i, 4, q.seed) * 2, P.straw[4]);
        break;
      }
      case "stall": {
        const base = Y + PD - 1;
        for (let i = 0; i < 26; i++) this.s(X + 3 + i, base - (hash(i, 5, q.seed) < 0.5 ? 0 : 1), P.straw[i % 3 === 0 ? 5 : 3]);
        // The cow stands here from dusk until she has been milked.
        if (p.hour >= 19 || p.hour < 8) {
          const hide = [0x8a5a34, 0x3a2e2a, 0xb8763c][q.seed % 3], dark = [0x5e3a20, 0x221a18, 0x7e4a22][q.seed % 3];
          this.r(X + 6, base - 13, 19, 9, (i, j) => (j > 6 || i > 16 ? dark : hide));
          this.r(X + 8, base - 11, 5, 4, 0xf2ead6);
          for (const lx of [X + 7, X + 11, X + 19, X + 23]) this.r(lx, base - 4, 2, 4, dark);
          this.r(X + 1, base - 16, 7, 6, hide);
          this.r(X + 1, base - 11, 5, 2, 0xe6c8b0);
          this.s(X + 3, base - 14, 0x1a1210);
          this.s(X + 1, base - 17, 0xe8e0cc), this.s(X + 7, base - 17, 0xe8e0cc);
          this.r(X + 25, base - 12, 1, 7, dark);
        }
        for (const px of [X, X + 30]) this.r(px, base - 18, 2, 18, (i) => W[i ? 2 : 4]);
        this.r(X, base - 10, 32, 2, (_i, j) => W[j ? 1 : 4]);
        break;
      }
      case "manger": {
        const base = Y + PD - 1;
        this.r(X + 2, base - 9, 28, 9, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : i === 27 ? W[1] : j > 6 ? W[1] : W[2]));
        this.r(X + 4, base - 13, 24, 5, (i, j) => P.straw[(i * 3 + j * 5 + (q.seed % 7)) % 4 === 0 ? 5 : j < 2 ? 4 : 3]);
        for (let i = 0; i < 6; i++) this.s(X + 5 + hash(i, 6, q.seed) * 22, base - 14, P.straw[5]);
        for (const px of [X + 4, X + 26]) this.r(px, base, 2, 1, W[1]);
        break;
      }
      case "sacks": {
        this.sprite("sack", X, Y + PD - 16);
        this.sprite("sack", X + 7, Y + PD - 14, { straw: P.linen });
        for (let i = 0; i < 6; i++) this.s(X + 3 + hash(i, 1, q.seed) * 10, Y + PD - 1 - hash(i, 2, q.seed) * 2, P.straw[5]);
        break;
      }
      case "throw": {
        const cx = X + 8, base = Y + PD - 4, a = this.turn.get(q.id) ?? 0;
        if (p.styles.throw === "coil") {
          // No wheel: a pot built up coil on coil on a board on the floor,
          // its rim still unjoined, the next coil rolled out beside it.
          this.r(X + 1, base - 2, 14, 2, (_i, j) => (j === 0 ? W[4] : W[2]));
          this.vase(cx - 1, base - 3, 9, (t) => 4.6 - t * t * 1.6, P.clay, false);
          for (const j of [2, 4, 6]) for (let i = -3; i <= 3; i++) this.s(cx - 1 + i, base - 3 - j, P.clay[i < -1 ? 3 : 2]);
          for (let i = -3; i <= 3; i++) this.s(cx - 1 + i, base - 12, P.pale[i < 0 ? 4 : 3]);
          for (let i = 0; i < 6; i++) this.s(cx + 6 + i, base - 3, P.pale[i & 1 ? 3 : 4]);
          this.r(cx + 7, base - 7, 4, 2, (_i, j) => (j === 0 ? W[4] : W[2]));
          break;
        }
        this.box(X + 2, base - 4, 12, 4, 5, P.stone, P.stone);
        this.r(X + 3, base - 13, 10, 3, (i, j) => (j === 0 ? W[5] : W[(i + Math.floor(a * 3)) % 4 === 0 ? 4 : 2]));
        this.vase(cx, base - 13, 7, (t) => 2 + Math.sin(t * 3) * 1.4, P.pale);
        if (q.on) this.s(cx - 2 + (Math.floor(a * 4) % 5), base - 16, P.pale[5]);
        break;
      }
      case "claybin": {
        const cx = X + 8, base = Y + PD - 3;
        this.vase(cx, base, 7, () => 6, W, false);
        this.r(cx - 6, base - 3, 13, 1, P.iron[2]);
        for (let i = -5; i <= 5; i++) this.s(cx + i, base - 7 - Math.round(2 - Math.abs(i) * 0.4), P.pale[i < 0 ? 3 : 2]);
        this.r(cx - 5, base - 8, 11, 1, P.pale[1]);
        break;
      }
      case "potrack": {
        for (const x of [X + 2, X + PW - 4]) {
          this.r(x - 1, Y + PD - 4, 4, 2, (_i, j) => W[j ? 1 : 4]);
          this.r(x, Y + PD - 30, 2, 28, i => W[i ? 1 : 3]);
        }
        if (p.styles.vat === "dyevat") {
          const top = Y + PD - 29;
          this.r(X, top, PW, 2, (_i, j) => W[j ? 2 : 5]);
          for (const x of [X + 2, X + PW - 4]) this.r(x, top, 2, 4, (i, j) => P.straw[(i + j) % 2 ? 2 : 4]);
          for (let k = 0; k < 3; k++) {
            const { colors, length } = dryingCloth(p, q.seed, k);
            this.hangingCloth(X + 4 + k * 8, top, 7, length, colors, k);
          }
          break;
        }
        for (const [by, R] of [[Y + PD - 6, P.clay], [Y + PD - 18, P.pale]] as const) {
          this.r(X + 1, by, PW - 2, 2, (_i, j) => W[j === 0 ? 4 : 2]);
          for (let k = 0; k < 4; k++) this.vase(X + 6 + k * 7, by - 1, 5 + (k % 2) * 3, (t) => 2.4 - t * 0.8 + (k % 2) * Math.sin(t * 3), R);
        }
        break;
      }
      case "desk": {
        const writing = p.styles.desk === "brush" || p.styles.desk === "reed";
        const top = Y + 2, h = writing && p.seating === "floor" ? 6 : 13;
        if (q.w === 2 && (p.styles.desk === "lamp" || p.styles.desk === "computer")) {
          this.sprite("writingdesk", X + 1, top - h - 1);
          const y = top - h;
          // An anglepoise lamp at the left end, its head turned over the work.
          this.r(X + 3, y + 5, 4, 1, PLASTIC[2]);
          for (let i = 0; i < 6; i++) this.s(X + 5 - (i > 2 ? i - 3 : 0), y + 4 - i, CHROME[3]);
          for (let i = 0; i < 4; i++) this.s(X + 3 + i, y - 2 - (i >> 1), CHROME[3]);
          this.r(X + 6, y - 4, 4, 2, (i, j) => (j === 0 ? P.acc[4] : P.acc[i === 3 ? 1 : 2]));
          if (q.on) {
            this.r(X + 7, y - 2, 3, 1, 0xfff2c0);
            this.g(X + 8, y - 2, 0xfffbe6);
            this.lights.push({ x: X + 9, y: y + 2, c: 0xffe8c0, rad: 30, k: 1, phase: -1 });
          }
          if (p.styles.desk === "computer") {
            const flat = p.styles.tv === "flat", mx = X + 11, C = flat ? PLASTIC : [0x8a8068, 0xa89e88, 0xc0b6a0, 0xd4cab4, 0xe2dac6, 0xf0ead8];
            if (flat) {
              this.r(mx, y - 8, 13, 9, (i, j) => (i === 0 || j === 0 || i === 12 || j === 8 ? C[1] : C[0]));
              this.r(mx + 5, y + 1, 3, 2, C[2]);
              this.r(mx + 3, y + 3, 7, 1, C[3]);
            } else {
              this.r(mx, y - 8, 13, 11, (i, j) => (j === 0 || i === 0 ? C[5] : i === 12 || j === 10 ? C[1] : C[3]));
              this.r(mx + 2, y - 6, 9, 7, 0x16201c);
            }
            const sx = mx + (flat ? 1 : 2), sy = y - (flat ? 7 : 6), sw = flat ? 11 : 9, sh = 7;
            if (q.on) {
              for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) this.g(sx + i, sy + j, j === 0 ? 0x4a78c8 : j % 2 === 0 && i > 0 && i < 2 + ((q.seed + j * 5) % (sw - 3)) ? 0x2a3440 : 0xe8eef4);
              this.lights.push({ x: mx + 6, y: y, c: 0xb8d0ff, rad: 26, k: 0.8, phase: -1 });
            } else this.r(sx + 1, sy + 1, 3, 1, flat ? C[2] : 0x2c3a34);
            this.r(X + 13, y + 5, 10, 3, (i, j) => (j === 0 ? C[flat ? 4 : 5] : (i + j) % 2 ? C[flat ? 2 : 3] : C[flat ? 3 : 4]));
            this.r(X + 25, y + 6, 2, 2, C[flat ? 3 : 4]);
          } else {
            this.r(X + 13, y + 3, 9, 7, (i, j) => (j === 0 ? P.paper[5] : j % 2 === 1 && i > 0 && i < 7 ? P.paper[2] : P.paper[4]));
            for (let k = 0; k < 3; k++) this.r(X + 24, y + 6 - k * 2, 5, 2, [P.acc, P.acc2, P.acc3][k][3]);
          }
          break;
        }
        if (!writing && q.w === 2) this.sprite("writingdesk", X + 1, top - h - 1);
        else {
          this.r(X + 1, top - h, PW - 2, PD - 4, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
          this.r(X + 1, top + PD - 4 - h, PW - 2, 3, W[2]);
          for (const lx of [X + 2, X + PW - 4]) this.r(lx, top + PD - 1 - h, 2, h - 2, W[1]);
        }
        if (writing) {
          const y = top - h;
          this.r(X + 5, y + 2, 13, 8, P.paper[4]);
          for (let i = 0; i < 4; i++)
            if (p.styles.desk === "brush") this.r(X + 15 - i * 3, y + 3, 1, 3 + i % 3, P.iron[2]);
            else this.r(X + 7, y + 3 + i * 2, 7 - i % 3, 1, P.iron[2]);
          this.r(X + 20, y + 2, 5, 3, P.stone[1]);
          for (let i = 0; i < 8; i++) this.s(X + 19 + i, y + 8 - (i >> 1), W[5]);
          this.r(X + 18, y + 8, 2, 1, P.iron[1]);
          this.r(X + 24, y + 9, 3, 2, P.acc[2]);
          this.r(X + 2, y + 1, 4, 2, P.brass[3]);
          if (q.on && !q.snuffed) {
            this.flames.push({x:X + 3, y:y - 1});
            this.lights.push({x:X + 3, y:y - 1, c:0xffc070, rad:24, k:.8, phase:q.seed % 50});
          }
          break;
        }
        this.r(X + 9, top - h + 3, 13, 7, (i, j) => (i === 6 ? P.paper[1] : j === 0 ? P.paper[5] : j % 2 === 1 && i % 6 > 0 && i % 6 < 5 ? P.paper[2] : P.paper[4]));
        this.r(X + 4, top - h + 4, 3, 3, P.iron[1]);
        this.s(X + 5, top - h + 4, P.iron[4]);
        this.r(X + 7, top - h - 2, 1, 5, P.linen[5]);
        this.r(X + PW - 7, top - h - 3, 2, 6, P.linen[5]);
        this.r(X + PW - 8, top - h + 2, 4, 1, P.brass[3]);
        if (q.on && !q.snuffed) {
          this.flames.push({ x: X + PW - 7, y: top - h - 5 });
          this.lights.push({ x: X + PW - 6, y: top - h - 5, c: 0xffc070, rad: 28, k: 0.9, phase: q.seed % 50 });
        }
        for (let k = 0; k < 3; k++) this.r(X + PW - 20, top - h + 2 - k * 2, 7, 2, [P.acc, P.acc2, P.acc3][k][k === 1 ? 2 : 3]);
        break;
      }
      case "scrolls": {
        const cx = X + 8, base = Y + PD - 3;
        if (p.styles.scrolls === "tablets") {
          // Clay tablets filed on edge in a reed basket, a few lying flat on top.
          for (let k = 0; k < 6; k++) {
            const tx = cx - 6 + k * 2, h = 7 + (hash(k, 0, q.seed) * 3 | 0);
            this.r(tx, base - 4 - h, 2, h, (i, j) => (j === 0 ? P.clay[5] : j % 2 && i ? P.clay[2] : P.clay[i ? 3 : 4]));
          }
          this.r(cx - 7, base - 6, 15, 6, (i, j) => P.straw[j === 0 ? 5 : (i + j) % 3 === 0 ? 2 : i < 4 ? 4 : 3]);
          this.r(cx - 3, base - 14, 6, 2, (_i, j) => P.clay[j ? 3 : 5]);
          break;
        }
        for (let k = 0; k < 5; k++) {
          const sx = cx - 4 + k * 2, h = 12 + (hash(k, 0, q.seed) * 5 | 0);
          this.r(sx, base - h, 2, h, (i, j) => (j === 0 ? P.paper[5] : P.paper[i ? 2 : 4]));
          this.s(sx, base - h + 3, [0xa8302a, P.acc[3], P.brass[3]][k % 3]);
        }
        this.vase(cx, base, 8, () => 6, P.straw, false);
        break;
      }
      case "bed": {
        const y0 = Y + 2, d = PD - 4, messy = pr, fin = p.finish;
        if (p.styles.bed === "clinical") {
          const base = Y + PD - 3, top = base - 15;
          for (const lx of [X + 3, X + PW - 5]) {
            this.r(lx, base - 6, 2, 5, P.iron[3]);
            this.r(lx - 1, base - 2, 4, 3, P.iron[1]);
          }
          this.r(X + 1, top, PW - 2, 10, (i,j) => j === 9 ? P.iron[3] : j > 6 ? P.linen[2] : i > 10 ? P.acc[j === 0 || j === 6 ? 4 : 3] : P.linen[4]);
          this.r(X + 3, top + 1, 7, 4, (_i,j) => j === 3 ? P.linen[3] : P.linen[5]);
          for (const lx of [X, X + PW - 3]) {
            this.r(lx, top - 3, 3, 13, (i,j) => i === 0 ? P.iron[4] : j < 2 ? P.linen[5] : P.linen[3]);
          }
          if (q.sleepers) { const at = this.pillow({ propId: q.id, k: 0 }); this.sleeper(at.x, at.y, P.acc, 12); }
          break;
        }
        if (p.styles.bed === "charpai") {
          // A string cot: a wooden frame on turned legs, the webbing showing.
          for (const [lx, ly] of [[X + 2, y0 + d - 2], [X + PW - 4, y0 + d - 2]]) this.r(lx, ly - 8, 2, 8, W[1]);
          this.r(X + 1, y0 - 8, PW - 2, d, (i, j) => (i < 2 || j < 2 || i > PW - 5 || j > d - 3 ? W[i < 2 || j < 2 ? 4 : 2] : (i + j) % 3 === 0 || (i - j + 99) % 3 === 0 ? P.straw[2] : P.straw[4]));
          if (fin > 0) this.r(X + 12 + Math.round(messy * 4), y0 - 7, PW - 16, d - 3, (i, j) => (j === 0 ? P.acc[5] : (i >> 2) % 2 ? P.acc[3] : P.acc3[3]));
          this.r(X + 4, y0 - 7, 7, 5, (i, j) => (j === 0 ? P.linen[5] : i === 6 ? P.linen[2] : P.linen[4]));
          break;
        }
        if (q.d > 1) {
          // Head to the wall. Children's single beds get a brighter patchwork; humble beds keep a simpler quilt.
          const name = q.w > 2 ? "bed-double" : "bed-single";
          const quiltSwap: Record<string, string> = p.childSleepsHere && q.w <= 2
            ? (q.seed % 2 === 0 ? { f: "b", g: "n", d: "v" } : { v: "g", b: "h", x: "f" })
            : fin === 0
              ? { f: "v", g: "b", d: "x" }
              : {};
          const by0 = Y + PD - SPRITES[name].length;
          this.sprite(name, X, by0, {}, quiltSwap);
          // Four-poster draped canopy on fine pre-modern double beds.
          if (q.w >= 3 && fin === 2 && !p.styles.lamp) {
            for (const px of [X + 1, X + PW - 4]) {
              this.r(px, by0 - 16, 3, 18, (i, j) => (j === 0 ? P.brass[5] : j === 1 ? P.brass[3] : i === 0 ? W[4] : i === 2 ? W[1] : W[3]));
            }
            this.r(X + 1, by0 - 14, PW - 2, 4, (i, j) => (j === 0 ? P.acc[4] : j === 3 ? P.brass[3] : i % 6 === 0 ? P.acc[1] : P.acc[3]));
            for (const cx of [X + 2, X + PW - 7]) {
              this.r(cx, by0 - 10, 5, 16, (i, j) => (i === 0 ? P.acc[4] : i === 4 ? P.acc[1] : (i + (j >> 2)) % 2 ? P.acc[3] : P.acc[2]));
            }
          }
          // Unmade morning quilt corner (06:00-10:00) until someone makes the bed (q.on) or sleeps in it.
          if (!q.sleepers && !q.on && p.hour >= 6 && p.hour < 10) {
            const ux = X + (q.w > 2 ? 12 : 7), uy = by0 + 16;
            for (let j = 0; j < 8; j++) for (let i = 0; i < 8 - j; i++) {
              this.s(ux + i, uy + j, i === 7 - j ? P.linen[3] : j === 0 || i === 0 ? P.linen[5] : P.linen[4]);
            }
          }
          for (let k = 0; k < Math.min(q.w > 2 ? 2 : 1, q.sleepers ?? 0); k++) {
            const at = this.pillow({ propId: q.id, k });
            const breath = Math.sin(this.t * 1.7 + at.x * 0.3) > 0.2 ? 1 : 0;
            for (let j = 0; j < 32; j++) for (let i = -3; i <= 3; i++) if (Math.abs(i) < 3 || (j > 1 && j < 30)) this.s(at.x + i, at.y + 6 + j, P.acc[Math.abs(i) === 3 ? 2 : i < 0 || (j < 10 && breath) ? 5 : 4]);
            this.zz.push({ x: at.x, y: at.y - 14 });
          }
          break;
        }
        // Humble: one plain wool blanket; elite: brass on the headboard.
        const plain: Record<string, string> = p.styles.bed === "linen" ? { s:"l",d:"k",f:"j",g:"J",z:"l",x:"k",c:"j",v:"j",b:"k",n:"l" } : fin === 0 ? { f: "v", d: "x", g: "b", s: "z" } : {};
        this.sprite("bed", X, Y + PD - 26, {}, plain);
        if (fin === 2) {
          this.s(X + 1, Y + PD - 24, P.brass[5]);
          this.s(X + 4, Y + PD - 24, P.brass[4]);
        }
        if (messy > 0.5 && !q.sleepers) for (let i = 0; i < 12; i++) this.s(X + 16 + i, Y + PD - 16 + Math.round(Math.sin(i * 0.9) * 2), P.acc[1]);
        // Two in a bed lie one behind the other on the bolster.
        for (let k = Math.min(2, q.sleepers ?? 0) - 1; k >= 0; k--) {
          const at = this.pillow({ propId: q.id, k });
          this.sleeper(at.x, at.y, P.acc, 12);
        }
        void d;
        break;
      }
      case "chest": {
        const fin = p.finish, painted = p.styles.chest === "painted";
        const swap: Record<string, string> = painted ? { y: "h", t: "g", r: "f", e: "d", w: "s", q: "a" } : {};
        if (fin === 0) Object.assign(swap, { m: "e", M: "r" });
        const x0 = X, y0 = Y + PD - SPRITES.chest.length;
        if (pr > 0.5) this.sprite("chest-open", x0, y0 + SPRITES.chest.length - SPRITES["chest-open"].length, {}, swap);
        else this.sprite("chest", x0, y0, {}, swap);
        if (painted) for (let i = 4; i < 12; i += 3) this.s(x0 + i, y0 + 7, P.acc2[4]);
        break;
      }
      case "table": {
        const top = Y + 3, h = 12, d = PD - 6, fin = p.finish;
        const style = p.styles.table ?? (fin === 0 ? "trestle" : "plain");
        if (style === "round") {
          const cx = X + PW / 2, cy = top - h + d / 2;
          this.r(cx - 1, cy + 2, 3, h, W[1]);
          this.r(cx - 5, top + d - 3, 11, 2, W[1]);
          for (let j = -5; j <= 5; j++)
            for (let i = -13; i <= 13; i++)
              if ((i * i) / 169 + (j * j) / 25 <= 1) this.s(cx + i, cy + j, (i * i) / 169 + (j * j) / 25 > 0.8 ? W[j < 0 ? 5 : 2] : W[3]);
          for (let i = -12; i <= 12; i++) this.s(cx + i, cy + 6, W[1]);
        } else if (q.d >= 2 && q.w >= 3) {
          // Full-depth family dining table (3x2 or 4x2): bevelled hardwood top, woven cloth runner, ceramic place settings, sturdy legs.
          const tw = PW - 2, topY = Y - 6, topH = PD - 6, x0 = X + 1;
          // Recessed rear legs + solid front tapered legs grounding the table.
          for (const lx of [x0 + 3, x0 + tw - 6]) this.r(lx, topY + topH + 3, 3, 8, (i, j) => (j === 7 ? W[0] : i === 0 ? W[4] : i === 2 ? W[1] : W[2]));
          for (const lx of [x0 + 6, x0 + tw - 8]) this.r(lx, topY + topH + 3, 2, 5, W[1]);
          // Dark outline around the hardwood tabletop & front apron.
          this.r(x0, topY, tw, topH + 4, (i, j) => {
            if (i === 0 || i === tw - 1 || j === 0 || j === topH + 3) return W[0];
            if (j >= topH) return j === topH ? W[2] : j === topH + 1 ? W[1] : W[0];
            if (j === 1) return W[5];
            if (i === 1) return W[4];
            if (j === topH - 1 || i === tw - 2) return W[2];
            const seam = j % 6 === 0 && style !== "trestle" ? W[2] : style === "trestle" && j % 5 === 4 ? W[2] : undefined;
            if (seam) return seam;
            return hash(i >> 3, j >> 2, q.seed) < 0.22 ? W[4] : W[3];
          });
          // Woven cloth table runner down the middle of the dining table.
          const ry = topY + Math.floor(topH / 2) - 4, rh = 8;
          this.r(x0 + 3, ry, tw - 6, rh, (i, j) => {
            if (j === 0 || j === rh - 1) return P.acc[3];
            if (j === 1 || j === rh - 2) return P.linen[5];
            if (i === 0 || i === tw - 7) return P.acc[2];
            return (i + j) % 4 === 0 ? P.linen[5] : P.linen[4];
          });
          // Ceramic dinner plates set neatly along both long edges; hot steaming dishes appear during mealtimes.
          const mealTime = q.on || (p.hour >= 6.2 && p.hour < 8.2) || (p.hour >= 12 && p.hour < 13.5) || (p.hour >= 18.2 && p.hour < 20.0);
          const seatsN = Math.min(q.w, 4);
          for (let s = 0; s < seatsN; s++) {
            const px = x0 + Math.round(((s + 0.5) * tw) / seatsN) - 3;
            for (const py of [topY + 2, topY + topH - 6]) {
              this.r(px, py, 6, 4, (i, j) => ((i === 0 || i === 5) && (j === 0 || j === 3) ? W[3] : j === 0 || i === 0 ? P.linen[5] : j === 3 || i === 5 ? P.linen[2] : P.linen[4]));
              this.r(px + 1, py + 1, 4, 2, mealTime ? (s % 2 === 0 ? 0xd88842 : 0xb85c34) : P.linen[5]);
            }
          }
          // Family centerpiece laid along the runner: steaming pot/dishes at mealtime, tidy fruit bowl/jug/candle otherwise.
          const midY = ry + 6, cx = X + (PW >> 1) - 3;
          const set = (name: string, sx: number) => this.sprite(name, sx, midY - SPRITES[name].length);
          if (mealTime) {
            set("bowl", cx - 10);
            set(p.styles.lamp ? "mugm" : "loaf", x0 + 6);
            set(p.styles.lamp ? "bottlem" : "jug", x0 + tw - 14);
            this.smoke.push({ x: cx - 7, y: midY - 10 });
            if (!p.styles.lamp) {
              set("candlestick", cx + 2);
              if (!q.snuffed && (p.hour >= 17 || p.hour < 7)) {
                this.flames.push({ x: cx + 5, y: midY - 14 });
                this.lights.push({ x: cx + 5, y: midY - 14, c: 0xffc070, rad: 40, k: 0.95, phase: q.seed % 50 });
              }
            } else set("fruitbowl", cx + 2);
          } else if (p.styles.lamp) {
            set("fruitbowl", cx - 5);
            if (q.w >= 4) set("jarm", x0 + tw - 12);
          } else {
            set("jug", x0 + tw - 14);
            set("candlestick", cx);
            if (!q.snuffed && (p.hour >= 17 || p.hour < 7)) {
              this.flames.push({ x: cx + 3, y: midY - 14 });
              this.lights.push({ x: cx + 3, y: midY - 14, c: 0xffc070, rad: 38, k: 0.9, phase: q.seed % 50 });
            }
          }
          break;
        } else if (q.w >= 2) {
          const name = style === "trestle" ? "trestle" : "table";
          this.sprite(this.stretch(name, PW), X, Y + PD - SPRITES[name].length);
        } else {
          this.r(X + 1, top - h, PW - 2, d, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : style === "trestle" && j % 5 === 4 ? W[2] : W[3]));
          this.r(X + 1, top + d - h, PW - 2, 3, (_i, j) => W[j === 0 ? 3 : 1]);
          if (style === "trestle")
            for (const lx of [X + 4, X + PW - 7])
              for (let j = 0; j < h - 3; j++) {
                this.s(lx + Math.round(j * 0.35), top + d - h + 3 + j, W[1]);
                this.s(lx + 3 - Math.round(j * 0.35), top + d - h + 3 + j, W[2]);
              }
          else for (const lx of [X + 2, X + PW - 4]) this.r(lx, top + d - h + 3, 2, h - 3, (i) => W[i ? 1 : 2]);
          if (fin === 2) this.r(X + 4, top - h + 1, PW - 8, d - 2, (i, j) => (j === 0 || j === d - 3 ? P.trim[5] : (i + j) % 6 === 0 ? P.acc[4] : P.linen[4]));
        }
        const ty = top - h + 2;
        if (p.program === "serve") {
          this.tavernBoard(X, ty, PW, q.seed);
          break;
        }
        // The table laid: bread and a jug, a bowl, and a candle that burns after dark.
        const foot = ty + 8, cx = X + (PW >> 1) - 3;
        const set = (name: string, x: number) => this.sprite(name, x, foot - SPRITES[name].length);
        if (p.styles.lamp) {
          set("fruitbowl", X + 3);
          if (fin > 0) set("mugm", X + PW - 21);
          set("bottlem", X + PW - 10);
          break;
        }
        set("loaf", X + 3);
        if (fin > 0) set("bowl", X + PW - 23);
        set("jug", X + PW - 12);
        set("candlestick", cx);
        if (!q.snuffed && (p.hour >= 17 || p.hour < 7)) {
          this.flames.push({ x: cx + 3, y: foot - 14 });
          this.lights.push({ x: cx + 3, y: foot - 14, c: 0xffc070, rad: 34, k: 0.9, phase: q.seed % 50 });
        }
        break;
      }
      case "stool": {
        const x0 = X + 1, base = Y + PD - 3, name = p.styles.stool === "chair" ? "chair" : "stool", top = base - SPRITES[name].length;
        if (q.tipped || q.lean) this.fallen(name, x0, top, q);
        else {
          this.sprite(name, x0, top);
          // A cushion on the good chairs.
          if (name === "chair" && p.finish === 2) this.r(x0 + 3, top + 12, 8, 2, (_i, j) => P.acc[j ? 3 : 5]);
        }
        break;
      }
      case "plant": {
        const cx = X + 8, base = Y + PD - 3;
        this.vase(cx, base, 7, (t) => 3.8 - t * 1.2 + (t > 0.85 ? 0.8 : 0), P.clay);
        // Fronds: a stem arching out and down, leaflets either side, the
        // upper side lit, the ones behind drawn first and darker.
        for (let f = 0; f < 9; f++) {
          const back = f % 2 === 0, a0 = -Math.PI / 2 + ((f / 8) - 0.5) * 2.8 + (hash(f, 0, q.seed) - 0.5) * 0.3;
          const len = 8 + hash(f, 1, q.seed) * 5, sway = Math.sin(this.t * 1.2 + f) * 0.04;
          for (let k = 0; k < len; k++) {
            const a = a0 + sway * k, x = cx + Math.cos(a) * k, y = base - 8 + Math.sin(a) * k + k * k * 0.05;
            const dim = back ? 1 : 0;
            this.s(x, y, P.leaf[2 - dim]);
            if (k > 1 && k % 2 === 0) {
              const nx = -Math.sin(a), ny = Math.cos(a);
              this.s(x + nx * 1.4, y + ny * 1.4, P.leaf[3 - dim]);
              this.s(x - nx * 1.4, y - ny * 1.4, P.leaf[(Math.cos(a) < 0 ? 5 : 4) - dim]);
            }
          }
        }
        break;
      }
      case "dresser": {
        // Stone slabs on stone posts where the house itself is drystone, as at Skara Brae; a wooden dresser elsewhere.
        if (q.w <= 2 && !(p.wallPattern === "stone" && p.seating === "floor")) {
          this.dresser(q, X, oy, PW);
          break;
        }
        const x0 = X + 1, w = PW - 2;
        for (const lx of [x0, x0 + w - 3]) this.r(lx, oy - 34, 3, 38, (i) => P.stone[i === 0 ? 4 : 2]);
        for (const [h, k] of [[4, 0], [16, 1], [28, 2]] as const) {
          this.r(x0 - 1, oy - h - 2, w + 2, 4, (i, j) => (j === 0 ? P.stone[5] : j === 3 ? P.stone[1] : P.stone[3 + ((i >> 2) % 2)]));
          for (let i = 3; i < w - 4; i += 5 + k) this.vase(x0 + i + 2, oy - h - 3, 4 + ((hash(i, k, q.seed) * 3) | 0), (t) => 2 - t * 0.5 + (t > 0.8 ? 0.5 : 0), [P.clay, P.pale][k % 2]);
        }
        break;
      }
      case "shrine": {
        const x0 = X + 2, top = oy - 40;
        this.r(x0 - 1, top - 3, 14, 26, (i, j) => (j < 3 ? P.trim[j === 0 ? 5 : 3] : i === 0 || i === 13 ? P.trim[2] : P.trim[1]));
        this.r(x0 + 1, top, 10, 18, (_i, j) => mix(0x1a1010, 0x3a2418, j / 18));
        this.r(x0 - 2, top + 18, 16, 3, (_i, j) => W[j === 0 ? 5 : 2]);
        this.r(x0 + 5, top + 8, 2, 10, (i) => P.brass[i ? 3 : 5]);
        this.disc(x0 + 6, top + 7, 1, P.brass);
        this.vase(x0 + 2, top + 17, 3, () => 1.2, P.clay);
        for (let i = 0; i < 3; i++) this.s(x0 + 9 + (i % 2), top + 15 - i, [P.acc[4], 0xf2d24a, P.acc3[4]][i]);
        if (q.on && !q.snuffed) {
          this.r(x0 + 9, top + 13, 1, 4, P.linen[5]);
          this.flames.push({ x: x0 + 9, y: top + 11 });
          this.lights.push({ x: x0 + 9, y: top + 11, c: 0xffc070, rad: 30, k: 0.8, phase: q.seed % 40 });
        }
        break;
      }
      case "horns": {
        const cx = X + 8, top = oy - 36;
        this.r(X + 1, top + 12, 14, 16, (i, j) => ((i + j) % 6 < 2 ? P.acc[3] : (i + j + 3) % 6 < 1 ? P.acc[1] : P.wall[4]));
        this.r(cx - 3, top + 2, 6, 9, (i, j) => (j > 6 ? P.linen[3] : i === 0 ? P.linen[5] : P.linen[4]));
        this.s(cx - 2, top + 5, P.linen[1]);
        this.s(cx + 1, top + 5, P.linen[1]);
        for (let j = 0; j < 7; j++) {
          this.s(cx - 4 - (j >> 1), top + 3 - j + (j > 4 ? 2 : 0), P.pale[j < 3 ? 2 : 1]);
          this.s(cx + 3 + (j >> 1), top + 3 - j + (j > 4 ? 2 : 0), P.pale[j < 3 ? 2 : 1]);
        }
        break;
      }
      case "mat": {
        const plain: Record<string, string> = p.finish === 0 ? { f: "v", d: "x", g: "b", s: "z" } : {};
        // East Asian tatami/futon rooms fold their bedding neatly into a stacked bundle by day (08:00-20:00).
        const foldByDay = !q.sleepers && p.hour >= 8 && p.hour < 20 && (p.floorPattern === "mat" || p.styles.hearth === "kamado" || p.styles.frame === "scroll");
        if (foldByDay) {
          const x0 = X + 3, base = Y + PD - 3, A = p.finish === 0 ? P.acc2 : P.acc;
          // Woven tatami reed border underneath + neatly folded triple-layered quilt & white pillow on top.
          this.r(X + 1, base - 7, PW - 2, 7, (i, j) => (i === 0 || i === PW - 3 || j === 0 || j === 6 ? P.straw[2] : (i + j) % 2 ? P.straw[4] : P.straw[3]));
          this.r(x0, base - 14, 18, 9, (i, j) => (i === 0 || i === 17 || j === 0 || j === 8 ? A[0] : j === 3 || j === 6 ? A[1] : j === 1 || j === 4 ? A[4] : A[3]));
          this.r(x0 + 3, base - 18, 12, 4, (i, j) => (i === 0 || i === 11 || j === 0 || j === 3 ? P.linen[2] : j === 1 ? P.linen[5] : P.linen[4]));
          break;
        }
        this.sprite(pr > 0.5 || q.sleepers ? "futon" : "bedroll", X, Y + PD - 15, {}, plain);
        if (q.sleepers) {
          const at = this.pillow({ propId: q.id, k: 0 });
          this.sleeper(at.x, at.y, P.acc, 13);
        }
        break;
      }
      case "boxbed": {
        const x0 = X + 1, y0 = Y + 2, w = PW - 2, d = PD - 4;
        if (p.wallPattern !== "stone") {
          // Carved oak cupboard box-bed (Dutch/Flemish bedstede): timber frame, parted bed-curtains, striped featherbed & pillows.
          const top = Y - 18;
          this.r(x0, top, w, PD + 16, (i, j) => {
            if (i === 0 || i === w - 1 || j === 0 || j === PD + 15) return W[0];
            if (j < 4) return j === 1 ? W[5] : j === 2 ? W[4] : W[2];
            if (i < 3 || i >= w - 3) return i === 1 || i === w - 2 ? W[3] : W[2];
            if (j >= PD + 10) return j === PD + 10 ? W[4] : W[2];
            return W[0];
          });
          // Recessed alcove interior with plump featherbed & bolster pillows.
          this.r(x0 + 3, top + 12, w - 6, PD - 2, (i, j) => (j < 5 ? (i < 10 ? P.linen[5 - (j >> 1)] : P.linen[4]) : (i % 4 === 0 ? P.acc[4] : P.acc[3])));
          // Parted linen/accent bed-curtains framing both sides of the opening.
          for (const cx of [x0 + 3, x0 + w - 8]) {
            this.r(cx, top + 4, 5, PD + 6, (i, j) => (i === 0 ? P.acc2[4] : i === 4 ? P.acc2[1] : (i + (j >> 2)) % 2 ? P.acc2[3] : P.acc2[2]));
          }
          if (q.sleepers) {
            const at = this.pillow({ propId: q.id, k: 0 });
            this.sleeper(at.x, at.y, P.acc, 11);
          }
          break;
        }
        this.box(x0, y0, w, d, 10, P.stone, P.stone);
        this.r(x0 + 3, y0 - 8, w - 6, d - 4, (i, j) => (hash(i, j, q.seed) < 0.3 ? P.straw[4] : P.straw[3 - (j & 1)]));
        this.r(x0 + 12, y0 - 8, w - 15, d - 4, (i, j) => P.fur[j === 0 ? 5 : (i + j) % 5 === 0 ? 2 : 3]);
        if (q.sleepers) {
          const at = this.pillow({ propId: q.id, k: 0 });
          this.sleeper(at.x, at.y, P.fur, 7);
        }
        for (const bx of [x0 + 9, x0 + w - 4]) this.r(bx, y0 - 10, 2, 11 + d - 10, P.stone[1]);
        break;
      }
      case "lowtable": {
        if (q.w >= 2 && (p.styles.sofa === "modern" || p.styles.tv)) {
          // Modern 2x1 wooden coffee table with lower magazine shelf, ceramic mug, open magazine, and TV remote.
          const x0 = X + 1, tw = PW - 2, base = Y + PD - 2;
          for (const lx of [x0 + 2, x0 + tw - 4]) this.r(lx, base - 6, 2, 6, (i, j) => (j === 5 ? W[0] : i === 0 ? W[4] : W[1]));
          this.r(x0 + 4, base - 4, tw - 8, 2, (_i, j) => (j === 0 ? W[2] : W[1]));
          this.r(x0, base - 15, tw, 10, (i, j) => {
            if (i === 0 || i === tw - 1 || j === 0 || j === 9) return W[0];
            if (j >= 7) return j === 7 ? W[2] : W[1];
            if (j === 1) return W[5];
            if (i === 1) return W[4];
            return j === 4 ? W[2] : W[3];
          });
          this.r(x0 + 4, base - 13, 9, 5, (i, j) => (i === 4 ? P.paper[2] : j === 0 ? P.paper[5] : j === 2 && i > 0 && i < 8 && i !== 4 ? P.acc[3] : P.paper[4]));
          this.r(x0 + 16, base - 12, 5, 2, (i) => (i === 1 ? 0xd84030 : PLASTIC[1]));
          this.r(x0 + tw - 8, base - 14, 4, 4, (i, j) => (j === 0 ? P.linen[5] : i === 3 ? P.acc2[2] : P.acc2[4]));
          this.s(x0 + tw - 4, base - 13, P.acc2[3]);
          break;
        }
        if (q.w >= 2) {
          // Full-scale historical floor-seating banquet / tea table (2x1 or 3x2): lacquered/carved wood, tea service, steaming bowls at mealtimes.
          const x0 = X + 1, tw = PW - 2, topY = Y - 2, topH = PD - 4;
          const mealTime = q.on || (p.hour >= 6.2 && p.hour < 8.2) || (p.hour >= 12 && p.hour < 13.5) || (p.hour >= 18.2 && p.hour < 20.0);
          for (const lx of [x0 + 2, x0 + tw - 5]) this.r(lx, topY + topH + 2, 3, 5, (i, j) => (j === 4 ? W[0] : i === 0 ? W[4] : W[1]));
          this.r(x0, topY, tw, topH + 3, (i, j) => {
            if (i === 0 || i === tw - 1 || j === 0 || j === topH + 2) return W[0];
            if (j >= topH) return j === topH ? W[2] : W[1];
            if (j === 1 || i === 1) return W[5];
            if (j === topH - 1 || i === tw - 2) return W[2];
            return W[3];
          });
          // Center woven mat / brass tray + teapot + cups + steaming meal bowls at mealtimes.
          const cx = x0 + (tw >> 1), cy = topY + (topH >> 1);
          this.r(x0 + 4, cy - 3, tw - 8, 6, (i, j) => (j === 0 || j === 5 ? P.acc[3] : i === 0 || i === tw - 9 ? P.acc[2] : P.linen[4]));
          this.vase(cx, cy + 2, 5, (t) => 2.5 - Math.abs(t - 0.45) * 1.8, p.styles.frame === "scroll" ? P.iron : P.brass);
          this.s(cx + 3, cy, p.styles.frame === "scroll" ? P.iron[4] : P.brass[4]);
          for (const dx of [-8, -5, 6, 9]) if (cx + dx > x0 + 2 && cx + dx < x0 + tw - 3) this.r(cx + dx, cy, 2, 2, P.linen[5]);
          if (mealTime) {
            for (const bx of [x0 + 6, x0 + tw - 11]) {
              this.r(bx, topY + 2, 5, 3, (i, j) => (j === 0 ? P.linen[5] : i === 0 || i === 4 ? P.clay[2] : 0xd88842));
              if (q.d >= 2) this.r(bx, topY + topH - 5, 5, 3, (i, j) => (j === 0 ? P.linen[5] : i === 0 || i === 4 ? P.clay[2] : 0xc06a34));
            }
            this.smoke.push({ x: cx, y: cy - 5 });
          }
          break;
        }
        const x0 = X - 1, y0 = Y + PD - 13;
        this.sprite("lowtable", x0, y0);
        if (p.program === "serve") {
          this.lowBoard(x0, y0, q.seed);
          break;
        }
        this.vase(x0 + 7, y0 + 3, 5, (t) => 2.2 - Math.abs(t - 0.4) * 2, P.brass);
        this.s(x0 + 10, y0 + 1, P.brass[4]);
        this.r(x0 + 12, y0 + 2, 2, 2, P.linen[5]);
        this.r(x0 + 3, y0 + 3, 2, 2, P.linen[5]);
        break;
      }
      case "cushions": {
        if (p.styles.cushions === "durrie") {
          const dye = P.acc, seam = (q.x & 1) === 0;
          this.r(X,Y+2,16,13,(i,j)=>j===0 || j===12 ? P.linen[3] : j===2 || j===10 ? dye[2] :
            (j===4 || j===8) ? 0xbe8952 : (i+(seam ? 4 : 0))%10 === 5 && j===6 ? P.linen[4] : dye[3]);
          break;
        }
        if (p.program && !p.styles.cushions) {
          // A flat kneeling cushion, piped at the edge.
          const A = P.acc, y0 = Y + PD - 11;
          this.r(X + 2, y0, 12, 8, (i, j) => {
            const d = 5 - Math.min(i, 11 - i);
            if (p.styles.rug === "reed" && (d + Math.abs(j - 3) === 2 || !d && j === 3)) return P.straw[5];
            return A[!j ? 4 : j === 7 ? 1 : !i || i === 11 || j === 6 ? 2 : j === 3 && !d ? 1 : 3];
          });
          break;
        }
        if (p.styles.cushions === "petate") {
          // A palm mat to lie on.
          this.r(X + 1, Y + PD - 9, 14, 6, (i, j) => (i === 0 || j === 0 || i === 13 || j === 5 ? P.straw[1] : (i + j) % 2 ? P.straw[3] : P.straw[4]));
          break;
        }
        if (p.styles.cushions === "hide") {
          // A cowhide to sit on, the hair left on: white, patched black or red-brown.
          const patch = q.seed % 2 ? 0x1a1412 : 0x7a3a1e;
          for (let j = 0; j < 8; j++)
            for (let i = j === 0 || j === 7 ? 1 : 0; i < (j === 0 || j === 7 ? 13 : 14); i++)
              this.s(X + 1 + i, Y + PD - 11 + j, j === 7 ? 0x6a5a48 : hash(i >> 2, j >> 1, q.seed) < 0.4 ? patch : j === 0 ? 0xffffff : 0xe8e0d0);
          break;
        }
        if (p.styles.cushions === "boughs") {
          // Sage and spruce strewn to sit on.
          for (let k = 0; k < 22; k++) {
            const a = hash(k, 1, q.seed) * 6.28, r0 = hash(k, 2, q.seed) * 6;
            const x = X + 8 + Math.cos(a) * r0, y = Y + PD - 7 + Math.sin(a) * r0 * 0.5;
            this.r(x, y, 3, 1, P.leaf[2 + ((k + q.seed) % 4)]);
            if (k % 5 === 0) this.s(x + 1, y - 1, mix(P.leaf[4], P.linen[5], 0.4));
          }
          break;
        }
        this.sprite("cushion", X, Y + PD - 16);
        this.sprite("cushion", X + 2, Y + PD - 10, { acc: P.acc2 });
        break;
      }
      case "divan": {
        // A full-scale sedir / majlis / Roman triclinium: carved wood base, knotted kilim skirt, deep plush mattress,
        // patterned yastık back cushions, gold-tasseled cylindrical end bolsters, and a small brass tray at the corner.
        const x0 = X + 1, w = PW - 2, A = P.acc, deep = q.d >= 2;
        const base = Y + PD - 2, seatH = deep ? 15 : 10, backH = deep ? 11 : 8;
        const seatTop = base - 9 - seatH, backTop = seatTop - backH;
        // Carved cedar plinth & front arched apron beneath the kilim drop.
        this.r(x0, base - 3, w, 3, (i, j) => (j === 2 ? W[0] : i % 8 === 0 ? W[1] : W[2]));
        this.r(x0, base - 9, w, 6, (i, j) => (j === 0 ? A[4] : j === 5 ? W[0] : carpetColor(i, j - 1, w, 4, q.seed + 3, "gul")));
        // Deep plush woven seat mattress with piped top-front bevel & crease shadow against the back cushions.
        this.r(x0, seatTop, w, seatH, (i, j) => {
          if (i === 0 || i === w - 1 || j === seatH - 1) return A[0];
          if (j === 0) return A[1];
          if (j === 1) return A[2];
          if (j === seatH - 3) return A[5];
          if (j === seatH - 2) return A[4];
          return (i % 6 === 0 && j > 2 && j < seatH - 3) ? A[4] : A[3];
        });
        // Row of knotted carpet-faced yastık back cushions.
        const nCush = Math.max(3, Math.floor((w - 8) / 13));
        const cw = Math.floor((w - 8) / nCush);
        for (let k = 0; k < nCush; k++) {
          const cx = x0 + 4 + k * cw;
          this.r(cx, backTop, cw - 1, backH, (i, j) => {
            if (i === 0 || i === cw - 2 || j === 0 || j === backH - 1) return A[0];
            if (j === 1) return A[5];
            return carpetColor(i, j, cw - 1, backH, q.seed + k * 7);
          });
        }
        // Cylindrical bolsters with gold brass tassels at both ends.
        for (const bx of [x0 + 3, x0 + w - 4]) {
          this.r(bx - 2, seatTop + 1, 5, seatH - 3, (i, j) => (j === 0 ? A[5] : i === 0 ? A[4] : i === 4 ? A[1] : A[3]));
          this.r(bx - 1, seatTop + seatH - 3, 3, 2, P.brass[4]);
          this.s(bx, seatTop + seatH - 1, P.brass[5]);
        }
        // Small hammered brass tea tray resting on the far corner of a deep divan.
        if (deep) {
          this.r(x0 + w - 12, seatTop + seatH - 6, 7, 4, (i, j) => (j === 0 || i === 0 ? P.brass[5] : j === 3 || i === 6 ? P.brass[2] : P.brass[4]));
          this.s(x0 + w - 9, seatTop + seatH - 5, P.linen[5]);
        }
        break;
      }
      case "lantern": {
        const cx = X + 8, base = Y + PD - 4;
        if (q.broken) {
          this.r(cx - 3, base - 2, 7, 2, P.iron[2]);
          this.r(cx + 2, base - 3, 4, 1, P.iron[3]);
          break;
        }
        this.r(cx - 4, base - 1, 9, 2, (i, j) => P.iron[j ? 0 : i < 4 ? 4 : 2]);
        this.r(cx - 1, base - 9, 3, 8, i => W[i ? 1 : 4]);
        this.r(cx - 2, base - 3, 5, 1, P.brass[3]);
        for (const dy of [9, 19]) this.r(cx - 5, base - dy, 11, 2, (i, j) => W[j ? 0 : i < 4 ? 4 : 2]);
        for (const dx of [-1, 1]) {
          this.r(cx + dx * 4, base - 17, 1, 8, W[dx < 0 ? 3 : 1]);
          this.r(cx + dx * 2, base - 21, 1, 2, P.brass[3]);
        }
        this.r(cx - 1, base - 22, 3, 1, P.brass[4]);
        for (let j = 0; j < 8; j++) for (let i = -3; i <= 3; i++) {
          const x = cx + i, y = base - 17 + j;
          if (i === 1 || j === 4) this.s(x, y, W[q.on ? 3 : 1]);
          else if (q.on) this.g(x, y, mix(0xfff4cb, 0xffa448, (Math.abs(i) + Math.abs(j - 5)) / 8));
          else this.s(x, y, P.linen[!j || i > 1 ? 2 : i < -1 ? 4 : 3]);
        }
        if (q.on) this.lights.push({ x: cx, y: base - 13, c: 0xffc070, rad: 42, k: 1, phase: q.seed % 60 });
        break;
      }
      case "firepit":
      case "irori": {
        const cx = X + PW / 2, cy = Y + PD / 2, rr = PW / 2 - 3;
        if (q.kind === "irori") {
          // Japanese sunken floor hearth: mitred cypress kerb, raked pale ash, iron trivet, hanging jizaikagi fish hook & tetsubin kettle.
          this.r(X + 1, Y + 1, PW - 2, PD - 2, (i, j) => {
            const border = i < 4 || j < 4 || i >= PW - 6 || j >= PD - 6;
            if (border) return i === 0 || j === 0 || i === PW - 3 || j === PD - 3 ? W[0] : (i === 1 || j === 1 ? W[5] : i < 4 || j < 4 ? W[4] : W[2]);
            // Raked ash grooves with warm ember bed in center.
            return (i + j) % 3 === 0 ? P.stone[3] : P.stone[4];
          });
          // Hanging jizaikagi bamboo rod + carved wooden fish counterweight (yokogi) + cast-iron tetsubin kettle.
          this.r(cx, Y - 42, 2, 42 + PD / 2 - 8, (i) => (i === 0 ? W[4] : W[1]));
          this.r(cx - 5, Y - 14, 11, 4, (i, j) => ((i === 0 || i === 10) && (j === 0 || j === 3) ? W[2] : j === 0 ? W[5] : i === 2 ? W[0] : W[3]));
          this.s(cx + 5, Y - 15, W[4]);
          this.s(cx + 5, Y - 10, W[2]);
          this.r(cx - 4, cy + 2, 9, 1, P.iron[1]);
          this.vase(cx, cy - 2, 7, (t) => 4.0 - t * 1.1, P.iron, true);
          this.r(cx + 3, cy - 6, 3, 1, P.iron[3]);
          if (q.on) this.smoke.push({ x: cx, y: cy - 10 });
        } else {
          for (let j = -rr; j <= rr; j++)
            for (let i = -rr; i <= rr; i++) {
              const r0 = Math.hypot(i, j * 1.15);
              if (r0 > rr) continue;
              this.s(cx + i, cy + j, r0 < rr - 3 ? (hash(i, j, q.seed) < 0.15 ? 0x5a3a28 : mix(0x3a3432, 0x6a625c, hash(i >> 1, j >> 1, q.seed))) : P.stone[1]);
            }
          for (let a = 0; a < 14; a++) {
            const t = (a / 14) * Math.PI * 2;
            this.disc(Math.round(cx + Math.cos(t) * (rr - 1)), Math.round(cy + Math.sin(t) * (rr - 1) / 1.15), 2, P.stone);
          }
          if (p.styles.firepit === "stones") {
            // Stones heated outside and carried in, glowing; water on them is steam, not flame.
            for (let k = 0; k < 7; k++) {
              const a = (k / 7) * 6.28 + q.seed, r0 = k === 6 ? 0 : rr * 0.45;
              const hot = q.on ? [0x2a0e0a, 0x6a1e12, 0xa8341a, 0xd8582a, 0xf08a3a, 0xffc070] : P.stone;
              this.disc(Math.round(cx + Math.cos(a) * r0), Math.round(cy + Math.sin(a) * r0 * 0.8) - 1, 2, hot);
            }
            if (q.on) {
              this.lights.push({ x: cx, y: cy - 2, c: 0xff5a2a, rad: 46, k: 1.2, phase: q.seed % 100 });
              this.smoke.push({ x: cx, y: cy - 4 });
            }
            break;
          }
          this.r(cx - 5, cy - 1, 10, 2, W[2]);
          this.r(cx - 1, cy - 4, 2, 7, W[3]);
        }
        this.fire(cx, cy + 1, q.kind === "irori" ? 8 : Math.max(8, rr), q.on, q.seed, q.kind === "irori" ? 1.2 : 1.8);
        if (p.styles.firepit === "cooking-pot") {
          this.vase(cx,cy-3,12,t=>6+6*Math.sin(Math.PI*t*.86),P.iron);
          this.r(cx-10,cy-15,21,2,(_i,j)=>j ? P.iron[3] : P.iron[5]);
          this.r(cx+5,cy-21,2,9,W[3]);
          if (q.on) this.smoke.push({x:cx-3,y:cy-17});
        }
        break;
      }
      case "brazier": {
        const cx = X + 8, base = Y + PD - 4;
        if (p.styles.brazier === "stand") {
          // A tall clay stand for burning incense, cut through with triangular windows.
          this.vase(cx, base, 18, (t) => 3.2 - t * 0.8 + (t > 0.9 ? 1.2 : 0), P.clay, false);
          for (const wy of [base - 6, base - 12]) for (const wx of [cx - 2, cx + 1]) (this.s(wx, wy, 0x24140c), this.s(wx, wy - 1, 0x24140c), this.s(wx + (wx < cx ? 1 : -1), wy, 0x24140c));
          this.r(cx - 4, base - 19, 9, 2, (_i, j) => (j ? P.clay[2] : q.on ? 0xffb040 : P.clay[1]));
          if (q.on) {
            this.smoke.push({ x: cx, y: base - 21 });
            this.lights.push({ x: cx, y: base - 20, c: 0xffa050, rad: 26, k: 0.7, phase: q.seed % 80 });
          }
          break;
        }
        if (p.styles.brazier === "censer") {
          // A bronze cauldron on three legs, a sheaf of incense sticks in its ash.
          const B = P.brass;
          for (const lx of [cx - 5, cx - 1, cx + 4]) this.r(lx, base - 3, 2, 3, (i) => B[i ? 1 : 3]);
          this.vase(cx, base - 3, 8, (t) => 6 - t * 1.2 - (t < 0.25 ? (0.25 - t) * 8 : 0), B, false);
          this.r(cx - 6, base - 12, 13, 2, (i, j) => (j ? B[2] : i === 0 || i === 12 ? B[3] : B[5]));
          for (const ex of [cx - 7, cx + 7]) this.r(ex, base - 15, 1, 4, B[4]);
          this.r(cx - 4, base - 12, 9, 1, 0x6a6058);
          for (let k = 0; k < 5; k++) {
            const sx = cx - 3 + k * 2 - (k > 2 ? 1 : 0), top = base - 19 - (k % 2) * 2;
            this.r(sx, top, 1, base - 12 - top, 0x8a3a22);
            if (q.on) this.g(sx, top, k % 2 ? 0xffa040 : 0xff7030);
          }
          if (q.on) this.smoke.push({ x: cx, y: base - 22 });
          break;
        }
        if (p.styles.brazier === "effigy") {
          // A Maya clay censer: a god's face on a tall hourglass stand, copal burning in its bowl.
          const C = P.clay;
          this.vase(cx, base, 20, (t) => 3.6 - Math.sin(t * Math.PI) * 1.4 + (t > 0.85 ? 1.4 : 0), C, false);
          this.r(cx - 3, base - 15, 7, 7, (i, j) => (j === 0 ? C[5] : i === 0 || i === 6 ? C[2] : C[3]));
          for (const ex of [cx - 2, cx + 2]) (this.s(ex, base - 13, 0xe8e0c8), this.s(ex, base - 12, 0x1a1008));
          this.r(cx - 1, base - 10, 3, 1, 0xa83a22);
          for (const ex of [cx - 5, cx + 5]) this.r(ex, base - 14, 1, 5, C[4]);
          this.r(cx - 4, base - 21, 9, 2, (_i, j) => (j ? C[2] : q.on ? 0xffb040 : C[1]));
          if (q.on) {
            this.smoke.push({ x: cx, y: base - 23 });
            this.lights.push({ x: cx, y: base - 22, c: 0xffa050, rad: 24, k: 0.6, phase: q.seed % 80 });
          }
          break;
        }
        if (p.styles.brazier === "tripod") {
          // A tall bronze tripod with a fire bowl, as before a Greek or Roman altar.
          const B = P.brass;
          for (let j = 0; j < 18; j++) {
            const spread = Math.round(j / 4);
            this.s(cx - 1 - spread, base - j, B[3]);
            this.s(cx + 1 + spread, base - j, B[2]);
            this.s(cx, base - j, B[j % 6 === 0 ? 5 : 4]);
          }
          this.vase(cx, base - 18, 4, (t) => 3 + t * 3, B, true);
          this.fire(cx, base - 22, 5, q.on, q.seed, 1);
          break;
        }
        for (const lx of [cx - 4, cx + 3]) this.r(lx, base - 8, 1, 8, P.brass[2]);
        this.vase(cx, base - 7, 5, (t) => 5 - (1 - t) * 1.5, P.brass, true);
        for (let i = -3; i <= 3; i++) (q.on ? this.g.bind(this) : this.s.bind(this))(cx + i, base - 11, q.on ? [0xffb040, 0xff6a20, 0xffd060][(i + 9) % 3] : P.iron[1]);
        this.fire(cx, base - 11, 6, q.on, q.seed, 1.2);
        break;
      }
      case "stove": {
        // A pot-bellied iron stove on three short legs, its grate glowing when lit.
        const cx = X + 8, base = Y + PD - 3, I = P.iron;
        for (const lx of [cx - 5, cx, cx + 4]) this.r(lx, base - 3, 2, 3, (i) => I[i ? 1 : 3]);
        this.vase(cx, base - 3, 15, (t) => 3.5 + Math.sin(t * Math.PI) * 2.6, I, false);
        this.r(cx - 6, base - 18, 13, 2, (i, j) => (j === 0 ? I[5] : i === 0 || i === 12 ? I[1] : I[3]));
        this.r(cx - 5, base - 20, 11, 2, (_i, j) => (j === 0 ? I[4] : I[2]));
        this.r(cx - 5, base - 12, 11, 1, P.brass[p.finish ? 3 : 1]);
        const on = q.on, glow = on ? this.g.bind(this) : this.s.bind(this);
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 6; i++) glow(cx - 3 + i, base - 10 + j, on ? (i % 2 ? [0xffb040, 0xff8a30, 0xff6a20, 0xd84818][j] : I[0]) : i % 2 ? I[1] : I[0]);
        this.s(cx + 3, base - 8, P.brass[4]);
        // The flue: up to the top of the room's wall, banded where the joints are.
        const flue = this.ceiling(q);
        this.r(cx - 1, flue, 3, base - 20 - flue, (i, j) => ((base - 20 - flue - j) % 14 === 0 ? I[4] : I[i === 0 ? 4 : i === 1 ? 2 : 1]));
        if (p.finish > 0) this.vase(cx + 2, base - 20, 4, (t) => 2.4 - t * 0.6, p.finish === 2 ? P.brass : I);
        if (on) this.lights.push({ x: cx, y: base - 8, c: 0xff8a3a, rad: 42, k: 1.3, phase: q.seed % 80 });
        break;
      }
      case "pole":
        if (p.styles.pole) {
          this.column(X + 8, Y + PD - 4, p.styles.pole);
          break;
        }
        this.r(X + 7, Y + PD - 8 - 86, 3, 86, (i) => W[i === 0 ? 4 : i === 1 ? 3 : 1]);
        this.r(X + 5, Y + PD - 40, 7, 6, P.fur[2]);
        break;
      case "ladder":
        for (let j = 0; j < 44; j++) {
          const lx = X + 3 + Math.round(j / 12);
          this.s(lx, Y + PD - 4 - j, W[3]);
          this.s(lx + 8, Y + PD - 4 - j, W[2]);
          if (j % 6 === 3) this.r(lx + 1, Y + PD - 4 - j, 7, 1, W[4]);
        }
        break;
      case "quern":
        this.sprite("quern", X, Y + PD - 12);
        break;
      case "hides": {
        const x0 = X + 1, base = Y + PD - 3;
        for (let k = 0; k < 4; k++) {
          const R = [P.fur, P.pale, P.fur, P.straw][(k + q.seed) % 4];
          this.r(x0 + (k & 1), base - 4 - k * 3, 14 - (k & 1) * 2, 4, (i, j) => (j === 0 ? R[4] : i % 4 === 0 && j === 3 ? R[1] : R[3 - (j >> 1)]));
        }
        break;
      }
      case "coolamon": {
        const cx = X + 8, cy = Y + PD - 7;
        for (let j = -2; j <= 2; j++)
          for (let i = -7; i <= 7; i++) {
            if ((i * i) / 49 + (j * j) / 6 > 1) continue;
            const rim = (i * i) / 49 + (j * j) / 6 > 0.6;
            this.s(cx + i, cy + j, rim ? W[j < 0 ? 4 : 2] : hash(i, j, q.seed) < 0.4 ? [0xa8302a, 0x3a2a4a, P.straw[4]][(i + 9) % 3] : W[1]);
          }
        for (let i = 0; i < 16; i++) this.s(X + i, Y + PD - 3 - (i >> 2), W[3]);
        break;
      }
      case "screen": {
        if (p.styles.screen === "privacy") {
          const base = Y + PD - 3;
          for (let k = 0; k < 3; k++) {
            const x0 = X+1+k*10, y0 = base - 26 - (k % 2)*2;
            this.r(x0, y0, 10, 25, (i,j) => j === 0 || i === 0 ? P.iron[3] : j > 21 ? P.iron[2] : P.acc[i % 4 === 1 ? 4 : k % 2 ? 2 : 3]);
            this.r(x0, y0+25, 2, 4, P.iron[1]);
          }
          break;
        }
        for (let k = 0; k < 4; k++) {
          const x0 = X + 1 + k * 8, back = k % 2 === 0;
          this.r(x0, Y + PD - 32 - (back ? 2 : 0), 8, 28, (i, j) => {
            if (i === 0 || j === 0 || j === 27) return P.trim[2];
            const hill = 18 - Math.round(4 * Math.sin((x0 + i) * 0.25) + 2 * Math.sin((x0 + i) * 0.7));
            const c = j > hill ? P.acc2[2 + ((i + j) & 1)] : j < 5 ? P.paper[5] : P.paper[4];
            return back ? scale(c, 0.86) : c;
          });
        }
        break;
      }
      case "fountain": {
        const cx = X + PW / 2 - 0.5, cy = Y + PD / 2 - 0.5, rr = PW / 2 - 2;
        const oct = (i: number, j: number) => Math.max(Math.abs(i), Math.abs(j), (Math.abs(i) + Math.abs(j)) * 0.72);
        const water = mix(0x2a5a78, sky(p.hour, 0.3), 0.25);
        for (let j = -rr; j <= rr; j++)
          for (let i = -rr; i <= rr; i++) {
            const r0 = oct(i, j);
            if (r0 > rr) continue;
            let c: number;
            if (r0 > rr - 4) {
              // Rim: lit on its upper-left faces, a carved groove along the middle.
              const lit = i + j < 0;
              c = r0 > rr - 1 ? P.stone[lit ? 2 : 1] : r0 > rr - 2 ? P.stone[lit ? 5 : 3] : r0 > rr - 3 ? (p.finish === 2 ? ((i + j) & 1 ? P.acc[3] : P.linen[5]) : P.stone[2]) : P.stone[lit ? 4 : 3];
            } else {
              const depth = r0 / (rr - 4), ring = Math.sin(r0 * 1.1 - this.t * 3.2);
              c = mix(water, 0x10243a, depth * 0.45);
              if (ring > 0.86) c = mix(c, 0xcfeefa, 0.55);
              if (i + j < -rr * 0.6 && r0 > rr - 6) c = mix(c, 0x0e1c2c, 0.4);
            }
            this.s(cx + i, cy + j, c);
          }
        this.vase(Math.round(cx), Math.round(cy) + 3, 5, (t) => 1.3 + (t > 0.7 ? 1.5 : 0), P.stone, true);
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2 + 0.4, ph = (this.t * 1.4 + k * 0.25) % 1;
          for (let s2 = 0; s2 < 7; s2++) {
            const tt = s2 / 7, x = cx + Math.cos(a) * tt * 7, y = cy - 2 + Math.sin(a) * tt * 5 - Math.sin(tt * Math.PI) * 5;
            if (Math.abs(tt - ph) < 0.2) this.g(x, y, s2 % 2 ? 0xffffff : 0xcfefff);
          }
        }
        this.g(Math.round(cx), Math.round(cy) - 3, 0xffffff);
        break;
      }
      case "pack": {
        const x0 = X + 3, base = Y + PD - 3;
        this.r(x0, base - 14, 10, 14, (i, j) => (j === 0 || i === 0 ? P.acc[4] : i === 9 || j === 13 ? P.acc[1] : j > 7 && i > 2 && i < 7 ? P.acc[2] : P.acc[3]));
        this.r(x0 - 1, base - 18, 12, 4, (i, j) => P.acc2[j === 0 ? 5 : i % 4 === 0 ? 2 : 3]);
        this.r(x0 + 2, base - 12, 1, 10, P.iron[3]);
        this.r(x0 + 7, base - 12, 1, 10, P.iron[3]);
        break;
      }
      case "armchair": {
        const U = p.finish === 0 ? P.acc2 : P.acc;
        const name = p.styles.armchair === "modern" ? "armchair-modern" : "armchair";
        const ax = name === "armchair-modern" ? X - 4 : X - 2;
        this.sprite(name, ax, Y + PD - SPRITES[name].length, { acc: U });
        break;
      }
      case "sofa": {
        const U = p.finish === 0 ? P.acc2 : P.acc;
        const name = p.styles.sofa === "modern" ? (q.w >= 4 && q.d >= 2 ? "sofa-large" : "sofa-modern") : "sofa";
        this.sprite(name, X, Y + PD - SPRITES[name].length, { acc: U });
        break;
      }
      case "radio": {
        const x0 = X + 3, base = Y + PD - 3;
        this.box(x0 - 1, base - 6, 12, 5, 8, W, W);
        for (let j = 0; j < 14; j++)
          for (let i = 0; i < 10; i++) {
            const arch = j < 4 && Math.abs(i - 4.5) > 1 + j * 1.2;
            if (arch) continue;
            const edge = i === 0 || i === 9 || j === 0 || (j < 4 && Math.abs(i - 4.5) > j * 1.2 - 0.5);
            this.s(x0 + i, base - 22 + j, edge ? W[4] : j > 9 ? W[2] : (i + j) % 2 ? P.linen[2] : P.linen[3]);
          }
        (q.on ? this.g.bind(this) : this.s.bind(this))(x0 + 4, base - 11, q.on ? 0xffd070 : P.brass[2]);
        (q.on ? this.g.bind(this) : this.s.bind(this))(x0 + 5, base - 11, q.on ? 0xffe8a0 : P.brass[3]);
        if (q.on) this.notes.push({ x: x0 + 5, y: base - 24 });
        break;
      }
      case "range": {
        const x0 = X + 1, base = Y + PD - 3, w = PW - 2, E = P.linen;
        this.box(x0, base - 6, w, 6, 14, P.iron, P.iron);
        this.r(x0 + 2, base - 12, w - 4, 8, (i, j) => (i === 0 || j === 0 ? E[5] : j === 7 || i === w - 5 ? E[2] : E[4]));
        this.r(x0 + 4, base - 9, 8, 1, P.iron[4]);
        this.r(x0 + w - 12, base - 9, 8, 1, P.iron[4]);
        this.vase(x0 + 7, base - 21, 5, (t) => 3 - t * 0.8, P.iron);
        this.r(x0 + 10, base - 21, 3, 1, P.iron[3]);
        this.vase(x0 + w - 8, base - 21, 4, () => 3.4, P.iron);
        const flue = this.ceiling(q);
        this.r(x0 + w - 5, flue, 3, base - 20 - flue, (i) => P.iron[i === 0 ? 4 : 2]);
        for (let i = 0; i < 6; i++) (q.on ? this.g.bind(this) : this.s.bind(this))(x0 + w / 2 - 3 + i, base - 5, q.on ? [0xff8a30, 0xffb040][i % 2] : P.iron[0]);
        if (q.on) {
          this.lights.push({ x: x0 + w / 2, y: base - 5, c: 0xff8a3a, rad: 38, k: 1.1, phase: q.seed % 80 });
          this.smoke.push({ x: x0 + 7, y: base - 26 });
        }
        break;
      }
      case "icebox": {
        const x0 = X + 2, base = Y + PD - 3;
        this.box(x0, base - 6, 12, 6, 26, W, W);
        for (const [dy2, dh] of [[-28, 10], [-16, 12]]) this.r(x0 + 1, base + dy2, 10, dh, (i, j) => (i === 0 || j === 0 ? W[4] : i === 9 || j === dh - 1 ? W[1] : W[3]));
        for (const yy of [base - 24, base - 11]) this.r(x0 + 8, yy, 2, 3, P.brass[4]);
        break;
      }
      case "tv": {
        const x0 = X + 2, base = Y + PD - 3, on = q.on, kind = p.styles.tv ?? "crt", wide = q.w >= 3;
        const era = p.era ?? { lon: 0, lat: 45, year: kind === "flat" ? 2015 : kind === "crt" ? 1990 : 1965 };
        // The picture: whatever is on there and then, on this set's channel.
        const show = (sx: number, sy: number, sw: number, sh: number) => {
          if (!on) {
            this.r(sx, sy, sw, sh, kind === "flat" ? PLASTIC[0] : 0x28322e);
            for (let i = 0; i < 4; i++) this.s(sx + 1 + i, sy + 4 - i, kind === "flat" ? PLASTIC[2] : 0x48564e);
            return;
          }
          const glow = paintTv((x, y, c) => this.g(x, y, c), tvShowAt(era, p.hour, q.channel ?? q.seed % 5).visual, this.t, sx, sy, sw, sh, q.seed, tvInColour(era));
          this.lights.push({ x: sx + sw / 2, y: sy + sh, c: glow, rad: wide ? 64 : 54, k: 0.95, phase: q.seed % 40 });
        };
        if (wide) {
          const cw = PW - 4;
          if (kind === "flat") {
            // Wide modern oak/walnut media credenza with slatted doors, set-top box, trailing plant, and widescreen TV.
            for (const lx of [x0 + 2, x0 + cw - 4]) this.r(lx, base - 3, 2, 3, W[1]);
            this.box(x0, base - 7, cw, 5, 8, W, W);
            this.r(x0 + 1, base - 10, cw - 2, 7, (i, j) => (i === 14 || i === cw - 17 ? W[0] : i > 14 && i < cw - 17 ? (j === 3 ? W[2] : W[0]) : j === 0 ? W[4] : i % 3 === 0 ? W[2] : W[3]));
            // Set-top box / game console in center bay & small potted succulent on left.
            this.r(x0 + 17, base - 6, 10, 2, (i) => (i === 8 ? (on ? 0x58e078 : 0xd83030) : PLASTIC[2]));
            this.r(x0 + 3, base - 15, 4, 3, P.clay[3]);
            this.r(x0 + 2, base - 18, 6, 3, (i, j) => ((i + j) % 2 ? P.leaf[4] : P.leaf[3]));
            // Stand + crisp 40x22 widescreen TV.
            this.r(x0 + (cw >> 1) - 3, base - 15, 6, 3, PLASTIC[2]);
            this.r(x0 + (cw >> 1) - 7, base - 13, 14, 1, PLASTIC[3]);
            const tw = 40, tx = x0 + ((cw - tw) >> 1);
            this.r(tx, base - 37, tw, 22, (i, j) => (j === 0 || i === 0 ? PLASTIC[3] : i === tw - 1 || j === 21 ? PLASTIC[0] : PLASTIC[1]));
            show(tx + 1, base - 36, tw - 2, 19);
            this.s(tx + tw - 2, base - 16, on ? 0x58e078 : 0xd83030);
            break;
          }
          if (kind === "crt") {
            // 1980s-90s wide wood entertainment cabinet with VHS shelf, VCR + hi-fi amp, twin speakers, and big CRT TV.
            for (const lx of [x0 + 2, x0 + cw - 4]) this.r(lx, base - 2, 2, 2, W[0]);
            this.box(x0, base - 6, cw, 5, 10, W, W);
            this.r(x0 + 1, base - 11, cw - 2, 9, (i, j) => (i === 13 || i === cw - 15 ? W[0] : j === 0 ? W[4] : W[0]));
            // Left cubby: colorful VHS tape spines; right cubby: records/books.
            for (let k = 0; k < 5; k++) this.r(x0 + 3 + k * 2, base - 10, 1, 7, [P.acc[4], P.acc2[4], P.paper[4], P.brass[4], P.acc[3]][k]);
            for (let k = 0; k < 5; k++) this.r(x0 + cw - 13 + k * 2, base - 10, 1, 7, [P.acc2[3], P.linen[4], P.acc[4], P.clay[4], P.acc2[4]][k]);
            // Center bay: VCR deck with blinking green clock + silver stereo receiver.
            this.r(x0 + 15, base - 10, 14, 3, (i, j) => (j === 0 ? PLASTIC[4] : i === 0 || i === 13 ? PLASTIC[1] : PLASTIC[2]));
            this.r(x0 + 17, base - 9, 5, 1, PLASTIC[0]);
            if (era.year >= 1982 && Math.floor(this.t * 1.2) % 2) for (const i of [0, 1, 3]) this.g(x0 + 24 + i, base - 9, 0x58f0a0);
            this.r(x0 + 15, base - 6, 14, 3, (i, j) => (j === 0 ? CHROME[4] : i % 3 === 1 ? PLASTIC[1] : CHROME[3]));
            // Twin black bookshelf speakers flanking the big CRT TV.
            for (const sx of [x0 + 1, x0 + cw - 8]) {
              this.r(sx, base - 28, 7, 13, (i, j) => (i === 0 || j === 0 ? PLASTIC[3] : i === 6 || j === 12 ? PLASTIC[0] : PLASTIC[1]));
              this.r(sx + 2, base - 26, 3, 3, PLASTIC[2]);
              this.r(sx + 2, base - 21, 3, 4, PLASTIC[2]);
            }
            // Big 26x19 CRT TV centered on top.
            const tw = 26, tx = x0 + ((cw - tw) >> 1);
            this.r(tx, base - 34, tw, 19, (i, j) => (j === 0 ? PLASTIC[5] : i === 0 ? PLASTIC[4] : i === tw - 1 || j === 18 ? PLASTIC[1] : PLASTIC[3]));
            this.r(tx + 2, base - 32, 20, 14, PLASTIC[0]);
            show(tx + 3, base - 31, 18, 12);
            for (let k = 0; k < 4; k++) this.r(tx + 23, base - 31 + k * 3, 2, 1, PLASTIC[k === 0 ? 5 : 2]);
            (on ? this.g.bind(this) : this.s.bind(this))(tx + 23, base - 18, on ? 0xff4030 : PLASTIC[1]);
            break;
          }
          // 1950s-70s wide mid-century walnut radiogram/TV console on splayed brass-tipped legs.
          for (const [lx, dl] of [[x0 + 4, -1], [x0 + cw - 6, 1]] as const) for (let j = 0; j < 6; j++) this.s(lx + (j > 2 ? dl : 0), base - 5 + j, j === 5 ? P.brass[4] : W[j < 2 ? 3 : 2]);
          this.r(x0, base - 27, cw, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[5] : W[4]));
          this.r(x0, base - 24, cw, 19, (i, j) => (i === 0 || j === 0 ? W[4] : i === cw - 1 || j === 18 ? W[1] : W[3]));
          // Left vinyl cubby, large centered curved screen, right woven speaker grille + chrome knobs.
          this.r(x0 + 2, base - 22, 8, 14, W[0]);
          for (let k = 0; k < 3; k++) this.r(x0 + 3 + k * 2, base - 20, 1, 11, [P.acc[4], P.linen[4], P.acc2[4]][k]);
          this.r(x0 + 12, base - 22, 22, 15, (i, j) => ((i === 0 || i === 21) && (j === 0 || j === 14) ? W[2] : 0x28322e));
          show(x0 + 13, base - 21, 20, 13);
          this.r(x0 + 36, base - 22, 6, 9, (i, j) => ((i + j) % 2 ? P.linen[2] : P.linen[4]));
          for (const ky of [base - 11, base - 8]) (this.s(x0 + 37, ky, P.brass[5]), this.s(x0 + 40, ky, P.brass[3]));
          // Rabbit-ear aerial + tiny plant on the cabinet top.
          for (let i = 0; i < 6; i++) (this.s(x0 + 22 - i, base - 28 - i, CHROME[3]), this.s(x0 + 23 + i, base - 28 - i, CHROME[3]));
          this.r(x0 + 21, base - 28, 4, 1, PLASTIC[2]);
          this.r(x0 + 4, base - 30, 4, 3, P.clay[3]);
          this.r(x0 + 3, base - 33, 6, 3, (i, j) => ((i + j) % 2 ? P.leaf[4] : P.leaf[3]));
          break;
        }
        if (kind === "flat") {
          // A low unit with a flat screen stood on it.
          this.box(x0, base - 5, 28, 5, 6, W, W);
          this.r(x0 + 1, base - 4, 26, 3, (i, j) => (i === 13 ? W[1] : j === 0 ? W[4] : W[3]));
          for (const hx of [x0 + 6, x0 + 20]) this.r(hx, base - 3, 2, 1, CHROME[3]);
          this.r(x0 + 12, base - 12, 4, 2, PLASTIC[2]);
          this.r(x0 + 9, base - 11, 10, 1, PLASTIC[3]);
          this.r(x0, base - 29, 28, 17, (i, j) => (j === 0 || i === 0 ? PLASTIC[3] : PLASTIC[1]));
          show(x0 + 1, base - 28, 26, 15);
          this.s(x0 + 26, base - 13, on ? 0x58e078 : 0xd83030);
          break;
        }
        if (kind === "crt") {
          // A plastic set on a low stand, a video recorder on the shelf under it, its clock never set.
          this.box(x0 + 1, base - 5, 26, 5, 8, W, W);
          this.r(x0 + 3, base - 7, 22, 5, W[0]);
          this.r(x0 + 6, base - 6, 16, 3, (i, j) => (j === 0 ? PLASTIC[4] : i === 0 || i === 15 ? PLASTIC[1] : PLASTIC[2]));
          this.r(x0 + 8, base - 5, 6, 1, PLASTIC[0]);
          if (era.year >= 1982 && Math.floor(this.t * 1.2) % 2) for (const i of [0, 1, 3, 4]) this.g(x0 + 16 + i, base - 5, 0x58f0a0);
          this.r(x0 + 3, base - 26, 22, 15, (i, j) => (j === 0 ? PLASTIC[5] : i === 0 ? PLASTIC[4] : i === 21 || j === 14 ? PLASTIC[1] : PLASTIC[3]));
          this.r(x0 + 4, base - 25, 16, 12, PLASTIC[0]);
          show(x0 + 5, base - 24, 14, 10);
          for (let k = 0; k < 4; k++) this.r(x0 + 21, base - 24 + k * 2, 3, 1, PLASTIC[k === 0 ? 5 : 2]);
          (on ? this.g.bind(this) : this.s.bind(this))(x0 + 22, base - 14, on ? 0xff4030 : PLASTIC[1]);
          break;
        }
        // A wooden console on splayed legs: the screen, a cloth speaker and two knobs beside it, an aerial on top.
        for (const [lx, d] of [[x0 + 3, -1], [x0 + 24, 1]] as const) for (let j = 0; j < 5; j++) this.s(lx + (j > 2 ? d : 0), base - 4 + j, W[j < 2 ? 3 : 2]);
        this.r(x0, base - 22, 28, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[5] : W[4]));
        this.r(x0, base - 19, 28, 15, (i, j) => (i === 0 || j === 0 ? W[4] : i === 27 || j === 14 ? W[1] : W[3]));
        this.r(x0 + 2, base - 18, 18, 12, (i, j) => ((i === 0 || i === 17) && (j === 0 || j === 11) ? W[2] : 0x28322e));
        show(x0 + 3, base - 17, 16, 10);
        this.r(x0 + 21, base - 18, 5, 7, (i, j) => ((i + j) % 2 ? P.linen[2] : P.linen[4]));
        for (const ky of [base - 9, base - 7]) (this.s(x0 + 22, ky, P.brass[5]), this.s(x0 + 24, ky, P.brass[3]));
        for (let i = 0; i < 6; i++) (this.s(x0 + 13 - i, base - 23 - i, CHROME[3]), this.s(x0 + 14 + i, base - 23 - i, CHROME[3]));
        this.r(x0 + 12, base - 23, 4, 1, PLASTIC[2]);
        break;
      }
      case "fridge": {
        const tall = p.styles.fridge !== "round", x0 = X + (tall ? 1 : 2), fw = tall ? 14 : 12, base = Y + PD - 3, E = tall && p.finish === 2 ? CHROME : ENAMEL, h = tall ? 33 : 26;
        this.box(x0, base - 6, fw, 6, h, E, E);
        this.r(x0, base - h, fw, h - 2, (i, j) => (i === 0 || j === 0 ? E[5] : i === fw - 1 ? E[2] : E[4]));
        this.r(x0, base - 2, fw, 2, PLASTIC[2]);
        if (tall) {
          // A freezer over a fridge, a long handle on each door, magnets, a child's drawing, and a cereal box on top.
          this.r(x0, base - h + 11, fw, 1, E[2]);
          this.r(x0 + fw - 3, base - h + 3, 1, 6, E[1]);
          this.r(x0 + fw - 3, base - h + 14, 1, 12, E[1]);
          for (let k = 0; k < 3; k++) this.s(x0 + 2 + ((hash(q.seed, k, 4) * 7) | 0), base - h + 3 + ((hash(q.seed, k, 5) * 6) | 0), [0xe84a3a, 0xf8c830, 0x3a8ae0][k]);
          if (q.seed % 3) (this.r(x0 + 3, base - h + 15, 5, 5, P.paper[5]), this.s(x0 + 5, base - h + 15, 0xe84a3a), this.r(x0 + 4, base - h + 17, 3, 2, [0x4a9a4a, 0x3a8ae0, 0xf08a30][q.seed % 3]));
          this.sprite("cereal", x0 + 2, base - h - 10);
        } else {
          // One door with rounded shoulders, a chrome pull and the maker's badge.
          for (const cx of [x0, x0 + fw - 1]) (this.s(cx, base - h - 6, W[0]), this.s(cx, base - h, E[2]));
          this.r(x0 + 9, base - h + 8, 2, 5, (i) => CHROME[i ? 2 : 5]);
          this.r(x0 + 2, base - h + 3, 4, 1, P.brass[4]);
          this.r(x0 + 1, base - 5, 10, 1, E[2]);
        }
        break;
      }
      case "cooker": {
        const x0 = X + 1, base = Y + PD - 3, cw = PW - 2, hob = p.styles.cooker === "hob", E = hob && p.finish === 2 ? CHROME : ENAMEL, on = q.on;
        if (q.w >= 2) {
          // Full-size 2x1 family kitchen range: 4 burners, tiled backsplash + utensil rail, wide oven window, simmering Dutch oven & kettle.
          this.box(x0, base - 7, cw, 7, 16, hob ? PLASTIC : E, E);
          this.r(x0, base - 16, cw, 14, (i, j) => (i === 0 || j === 0 ? E[5] : i === cw - 1 ? E[2] : E[4]));
          this.r(x0, base - 2, cw, 2, PLASTIC[2]);
          // Upstand & tiled splashback with hanging wooden spoon and copper ladle.
          this.r(x0, base - 28, cw, 5, (i, j) => (j === 0 ? E[5] : j === 4 ? E[2] : ((i >> 2) + (j >> 1)) % 2 ? E[4] : E[3]));
          this.r(x0 + 3, base - 26, cw - 6, 1, CHROME[3]);
          this.r(x0 + 6, base - 25, 1, 3, W[4]);
          this.r(x0 + 11, base - 25, 2, 3, P.brass[4]);
          this.r(x0 + cw - 9, base - 25, 1, 3, CHROME[4]);
          // Four spacious burners on the hob.
          const burners: [number, number, boolean][] = [
            [x0 + 3, base - 21, false], [x0 + cw - 9, base - 21, false],
            [x0 + 3, base - 18, on], [x0 + cw - 9, base - 18, on],
          ];
          for (const [rx, ry, lit] of burners)
            for (let i = 0; i < 6; i++) (lit ? this.g.bind(this) : this.s.bind(this))(rx + i, ry, lit ? (hob ? [0xd84028, 0xff7848][i % 2] : [0x6ab0ff, 0xb8dcff][i % 2]) : hob ? PLASTIC[i === 0 || i === 5 ? 2 : 3] : PLASTIC[i % 2]);
          // Five control knobs, chrome oven bar, wide glowing oven door & bottom drawer.
          for (let k = 0; k < 5; k++) this.s(x0 + 4 + k * 5, base - 14, hob ? PLASTIC[3] : PLASTIC[1]);
          this.r(x0 + 4, base - 12, cw - 8, 1, CHROME[5]);
          this.r(x0 + 4, base - 10, cw - 8, 6, (i, j) => {
            if (i === 0 || j === 0 || i === cw - 9 || j === 5) return PLASTIC[1];
            if (on) return j >= 3 ? 0xff9a44 : 0xd86c28;
            return i + j === 5 || i + j === 6 ? PLASTIC[4] : PLASTIC[2];
          });
          this.r(x0 + 2, base - 4, cw - 4, 2, (_i, j) => (j === 0 ? E[3] : E[2]));
          // Simmering red enamel Dutch oven on front-left burner & whistling kettle on back-right.
          if (on) {
            this.r(x0 + 2, base - 23, 8, 4, (i, j) => (j === 0 ? P.acc[5] : i === 0 || i === 7 ? P.acc[2] : P.acc[4]));
            this.r(x0 + 4, base - 24, 4, 1, CHROME[5]);
            this.vase(x0 + cw - 6, base - 20, 5, (t) => 2.5 + t * 0.9, CHROME, false);
            this.smoke.push({ x: x0 + 6, y: base - 25 });
            this.lights.push({ x: x0 + cw / 2, y: base - 14, c: hob ? 0xff9458 : 0xffb878, rad: 28, k: 0.75, phase: q.seed % 60 });
          } else {
            this.vase(x0 + cw - 6, base - 20, 5, (t) => 2.4 + t * 0.8, ENAMEL, false);
          }
          break;
        }
        this.box(x0, base - 6, 14, 6, 14, hob ? PLASTIC : E, E);
        this.r(x0, base - 14, 14, 12, (i, j) => (i === 0 || j === 0 ? E[5] : i === 13 ? E[2] : E[4]));
        this.r(x0, base - 2, 14, 2, PLASTIC[2]);
        // The upstand behind the rings, then four rings seen from above.
        this.r(x0, base - 23, 14, 3, (i, j) => (j === 0 ? E[5] : i % 4 === 2 && j === 1 && !hob ? PLASTIC[1] : E[3]));
        for (const [rx, ry, lit] of [[x0 + 2, base - 19, false], [x0 + 8, base - 19, false], [x0 + 2, base - 16, on], [x0 + 8, base - 16, false]] as const)
          for (let i = 0; i < 4; i++) (lit ? this.g.bind(this) : this.s.bind(this))(rx + i, ry, lit ? (hob ? [0xd84028, 0xff7848][i % 2] : [0x6ab0ff, 0xb8dcff][i % 2]) : hob ? PLASTIC[i === 0 || i === 3 ? 2 : 3] : PLASTIC[i % 2]);
        // Knobs, the oven door with its window, a rail to pull it by.
        for (let k = 0; k < 4; k++) this.s(x0 + 2 + k * 3, base - 12, hob ? PLASTIC[3] : PLASTIC[1]);
        this.r(x0 + 2, base - 10, 10, 1, CHROME[4]);
        this.r(x0 + 2, base - 8, 10, 5, (i, j) => (i === 0 || j === 0 ? PLASTIC[1] : i + j === 4 || i + j === 5 ? PLASTIC[4] : PLASTIC[2]));
        if (on) {
          // A pan on the lit ring.
          this.r(x0 + 1, base - 19, 6, 2, (i, j) => CHROME[j === 0 ? 4 : i === 0 ? 3 : 2]);
          this.r(x0 + 7, base - 19, 3, 1, PLASTIC[1]);
          this.smoke.push({ x: x0 + 4, y: base - 21 });
          this.lights.push({ x: x0 + 4, y: base - 16, c: hob ? 0xff9060 : 0x9cc4ff, rad: 16, k: 0.6, phase: q.seed % 60 });
        }
        break;
      }
      case "sink": {
        // Fitted cupboards under a worktop: a steel sink and drainer at one end, a kettle at the other.
        const x0 = X + 1, base = Y + PD - 3, w = PW - 2, old = p.styles.cooker !== "hob", D = old ? P.acc2 : ENAMEL, T2 = old ? ENAMEL : W;
        this.box(x0, base - 6, w, 6, 14, T2, D);
        this.r(x0, base - 14, w, 12, (i, j) => (j === 0 ? T2[2] : i % 10 === 0 ? D[1] : i % 10 === 1 || j === 1 ? D[5] : D[old ? 3 : 4]));
        for (let i = 7; i < w; i += 10) this.r(x0 + i, base - 11, 1, 3, old ? CHROME[5] : CHROME[2]);
        this.r(x0, base - 2, w, 2, PLASTIC[2]);
        this.r(x0 + 2, base - 19, 14, 5, (i, j) => (j === 0 || i === 0 ? CHROME[5] : i > 8 ? (i % 2 ? CHROME[3] : CHROME[4]) : j === 4 || i === 8 ? CHROME[4] : CHROME[1]));
        this.r(x0 + 4, base - 17, 5, 1, 0x6a98b8);
        // The tap: up from the back edge and over the bowl.
        this.r(x0 + 6, base - 24, 1, 5, CHROME[4]);
        this.r(x0 + 6, base - 25, 4, 1, CHROME[5]);
        this.s(x0 + 9, base - 24, CHROME[3]);
        this.r(x0 + 4, base - 20, 2, 1, old ? 0xc04838 : CHROME[3]);
        this.r(x0 + 8, base - 20, 2, 1, old ? 0x3868b0 : CHROME[3]);
        const kx = x0 + w - 9;
        if (p.era && counterTopFor(p.era) === "rice-cooker") {
          // A rice cooker: a white drum, a lid with a knob, its light on.
          this.r(kx, base - 21, 7, 6, (i, j) => (j === 0 ? ENAMEL[5] : i === 0 ? ENAMEL[5] : i === 6 || j === 5 ? ENAMEL[1] : ENAMEL[4]));
          this.r(kx + 1, base - 22, 5, 1, ENAMEL[3]);
          this.s(kx + 3, base - 23, PLASTIC[1]);
          this.g(kx + 3, base - 18, 0xff8a30);
          if (Math.floor(this.t / 3) % 2) this.smoke.push({ x: kx + 3, y: base - 24 });
        } else {
          this.vase(kx + 3, base - 16, 6, (t) => 2.2 + t * 1.2, old ? CHROME : ENAMEL, false);
          this.r(kx + 6, base - 21, 2, 1, PLASTIC[2]);
          this.s(kx - 1, base - 20, old ? CHROME[4] : ENAMEL[3]);
          this.r(kx + 2, base - 23, 3, 1, PLASTIC[1]);
        }
        break;
      }
      case "clock": {
        const cx = X + 8, top = oy - 44;
        if (p.styles.clock === "wall") this.disc(cx, top+7, 6, P.iron);
        else this.r(cx - 5, top, 11, 30, (i, j) => (i === 0 || i === 10 ? W[1] : j < 2 ? W[5] : W[3]));
        for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (i * i + j * j <= 17) this.s(cx + i, top + 7 + j, i * i + j * j > 12 ? P.brass[4] : P.linen[5]);
        // The hands tell the room's hour.
        const ha = ((p.hour % 12) / 12) * Math.PI * 2, ma = ((p.hour % 1) * Math.PI * 2);
        for (let k = 1; k <= 2; k++) this.s(cx + Math.round(Math.sin(ha) * k), top + 7 - Math.round(Math.cos(ha) * k), P.iron[0]);
        for (let k = 1; k <= 3; k++) this.s(cx + Math.round(Math.sin(ma) * k), top + 7 - Math.round(Math.cos(ma) * k), P.iron[1]);
        if (p.styles.clock === "wall") break;
        const sw = Math.round(Math.sin(this.t * 3.1) * 2.5);
        for (let j = 13; j < 24; j++) this.s(cx + Math.round((sw * (j - 13)) / 11), top + j, P.brass[3]);
        this.disc(cx + sw, top + 25, 1, P.brass);
        break;
      }
      case "elevator": {
        const x0 = X + 1, top = oy - 38;
        if (p.styles.elevator === "stair") {
          // The stairwell door: treads climbing away to the right in the dark, a rail over them.
          this.r(x0 - 1, top - 2, 16, 40, (i, j) => (i < 2 || i > 13 || j < 2 ? P.trim[i < 2 || j < 2 ? 1 : 2] : P.iron[0]));
          for (let k = 0; k < 6; k++) {
            const y = top + 32 - k * 6, x = x0 + 1 + k * 2;
            this.r(x, y, 13 - k * 2, 2, (_, j) => (j ? P.wood[3] : P.wood[1]));
          }
          for (let k = 0; k < 12; k++) this.s(x0 + 2 + k, top + 22 - k * 3, P.wood[2]);
          break;
        }
        this.r(x0 - 1, top - 8, 16, 46, (i, j) => (j < 8 ? (Math.abs(i - 7.5) < 8 - j * 0.9 ? P.brass[j % 2 ? 3 : 4] : P.trim[2]) : i < 2 || i > 13 ? P.brass[i % 13 === 0 ? 2 : 4] : P.trim[1]));
        for (let j = 0; j < 36; j++)
          for (let i = 2; i < 14; i++) {
            const k = Math.abs(((i - 2) % 6) - 3);
            this.s(x0 - 1 + i, top + j, i === 7 || i === 8 ? P.iron[0] : k === j % 7 ? P.brass[4] : P.iron[2 + ((i + j) & 1)]);
          }
        const a = Math.sin(this.t * 0.4) * 1.2;
        for (let k = 0; k < 5; k++) this.s(x0 + 7 + Math.round(Math.sin(a) * k), top - 3 - Math.round(Math.cos(a) * k * 0.6), P.iron[0]);
        this.g(x0 + 17, top + 18, 0xffd070);
        break;
      }
      case "frame": {
        if (fit?.hung.length) {
          this.fitted(fit, q, X, Y, PW, oy);
          break;
        }
        const style = p.styles.frame ?? "painting", fin = p.finish;
        if (style === "levha") {
          this.levha(X + 1, oy - 42, 14, 12, q.seed);
          break;
        }
        if (style === "scroll") {
          // A hanging scroll: silk mount, a paper panel with an ink landscape, rollers.
          const x0 = X + 4, top = oy - 44, w = 8, h = 26;
          this.r(x0 - 1, top, w + 2, 2, W[2]);
          this.r(x0, top + 2, w, h, (i, j) => (i === 0 || i === w - 1 || j < 3 || j > h - 4 ? P.acc2[3] : P.paper[5]));
          for (let i = 1; i < w - 1; i++) {
            const m = 12 + Math.round(3 * Math.sin((i + q.seed) * 1.3));
            for (let j = m; j < h - 5; j++) this.s(x0 + i, top + 2 + j, mix(P.paper[4], P.iron[1], j === m ? 0.7 : 0.25));
          }
          this.s(x0 + 5, top + 8, 0xa8302a);
          this.r(x0 - 1, top + h + 2, w + 2, 2, W[2]);
          this.s(x0 - 2, top + h + 2, W[4]);
          this.s(x0 + w + 1, top + h + 2, W[4]);
          break;
        }
        // Regional & historical prints/posters matched to place and era (before and after 1946).
        const art = style === "painting" && !p.program && p.era && hash(q.seed, 7, 3) >= (p.era.year >= 1946 ? (fin === 2 ? 0.45 : 0.2) : 0.42) ? wallArtFor(p.era) : [];
        if (art.length) {
          this.dim(X + 3, oy - 42, 12, 13, 0.85);
          paintPoster((x, y, c) => this.s(x, y, c), art[Math.floor(hash(q.seed, 3, 7) * art.length)], X + 8, oy - 43);
          break;
        }
        const x0 = X + 1, top = oy - 40, w = 14, h = 12, F = fin === 2 || style === "miniature" ? P.brass : W;
        const subject = Math.floor(hash(q.seed, 5, 1) * 5);
        this.dim(x0 + 1, top + 1, w, h, 0.84);
        if (subject === 4 && fin >= 1 && style !== "miniature") {
          // Gilt oval wall mirror with cool diagonal glass reflection.
          for (let j = 0; j < h; j++)
            for (let i = 0; i < w; i++) {
              const d = Math.hypot((i - 6.5) / 5.5, (j - 5.5) / 5.2);
              if (d > 1.05) continue;
              if (d > 0.78) this.s(x0 + i, top + j, i + j < 11 ? P.brass[5] : P.brass[2]);
              else this.s(x0 + i, top + j, (i - j === 1 || i - j === 2) ? 0xe6f2fa : i + j < 10 ? 0xaec8dc : 0x7a96ae);
            }
          break;
        }
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const e = Math.min(i, j, w - 1 - i, h - 1 - j);
            let c: number;
            if (e < 2) c = e === 0 ? F[1] : i < w / 2 && j < h / 2 ? F[4] : F[2];
            else if (subject === 0) {
              // Classical bust portrait with dark drape, linen collar, and hair.
              const dx = (i - 6.5) / 2.2, dy = (j - 4.8) / 2.2;
              if (dx * dx + dy * dy < 1) c = j < 4 ? P.wood[1] : P.pale[3];
              else if (j === 7 && Math.abs(i - 6.5) < 2) c = P.linen[5];
              else if (j > 7 && Math.abs(i - 6.5) < 4) c = P.acc[2];
              else c = mix(P.acc2[1], P.wood[1], 0.5);
            } else if (subject === 1) {
              // Floral still-life vase on a dark tabletop.
              if (j >= 8) c = P.wood[2];
              else if (j >= 6 && Math.abs(i - 6.5) < 2) c = P.clay[3];
              else if (j >= 3 && j <= 5 && Math.abs(i - 6.5) < 3) c = ((i + j) & 1) ? P.acc[4] : P.leaf[3];
              else c = mix(P.wood[1], P.acc2[2], 0.35);
            } else if (subject === 2) {
              // Golden sunset seascape with sail silhouette.
              c = j < 6 ? mix(0xe8a45c, 0x6c8cb8, (5 - j) / 5) : (j === 6 && (i === 5 || i === 8) ? 0xf6e6b8 : 0x2c4e72);
              if (i === 6 && j >= 3 && j <= 6) c = P.linen[5];
              if (i === 7 && j >= 4 && j <= 6) c = P.linen[4];
            } else {
              const hill = 6 + Math.round(1.5 * Math.sin((i + q.seed) * 0.7));
              c = j < hill ? mix(P.acc2[4], P.linen[5], (j - 2) / 6) : j === hill ? P.leaf[3] : P.leaf[2 - (j > hill + 2 ? 1 : 0)];
              if (i === 9 && j >= hill - 2 && j <= hill) c = P.wood[1];
              if (Math.abs(i - 9) <= 1 && j === hill - 3) c = P.leaf[3];
            }
            if (style === "miniature" && e === 2) c = P.acc[3];
            this.s(x0 + i, top + j, c);
          }
        break;
      }
      case "clutter": {
        this.clutterItem(q, X, Y);
        break;
      }
      case "lamp": {
        const cx = X + 8, base = Y + PD - 4;
        this.r(cx - 3, base - 2, 7, 2, P.iron[2]);
        if (q.broken) {
          this.r(cx, base - 16, 1, 15, P.iron[3]);
          for (let j = 0; j < 7; j++) this.s(cx + 1 + (j >> 1), base - 16 - j, P.iron[3]);
          this.r(cx + 4, base - 1, 5, 2, (i) => P.brass[i < 2 ? 4 : 2]);
          this.s(cx + 9, base - 1, P.iron[1]);
          break;
        }
        if (p.styles.lamp) {
          const modern = p.styles.lamp === "modern";
          this.sprite(modern ? "floorlamp-modern" : "floorlamp", cx - 5, base - 21);
          if (q.on) {
            // The shade itself shines.
            for (let j = 0; j < (modern ? 7 : 4); j++)
              for (let i = modern ? -3 : -3 + (j < 2 ? 1 : 0); i <= (modern ? 3 : 3 - (j < 2 ? 1 : 0)); i++) this.g(cx + i, base - 20 + j, j === 0 || Math.abs(i) === 3 ? 0xffe6a8 : 0xfff6d8);
            this.lights.push({ x: cx, y: base - 16, c: modern ? 0xffe8c0 : 0xffd890, rad: modern ? 110 : 70, k: modern ? 1.35 : 1.25, phase: -1 });
          }
          break;
        }
        this.sprite("candlestand", cx - 4, base - 21);
        if (q.on) {
          this.flames.push({ x: cx, y: base - 23 });
          this.lights.push({ x: cx, y: base - 23, c: 0xffb45a, rad: 44, k: 1.1, phase: q.seed % 70 });
        }
        break;
      }
      case "firewood": {
        this.sprite("logs", X, Y + PD - 3 - SPRITES.logs.length);
        break;
      }
      case "broom": {
        this.sprite("besom", X + 5, Y + PD - 2 - SPRITES.besom.length);
        break;
      }
      case "casks": {
        const base = Y + PD - 2, drink = p.styles.bar ?? "ale";
        if (this.backBar(drink, X, base, PW, q.seed)) break;
        if (drink === "tea" || drink === "chai") {
          this.stock(drink === "tea" ? "tea" : "pots", X, base, PW, q.seed);
          break;
        }
        if (drink === "pulque") {
          // Tinacales: tall wooden vats, hooped, each painted with its name.
          for (let k = 0; k < q.w; k++) {
            const x = X + 2 + k * 16;
            this.r(x, base - 22, 12, 22, (i, j) => (i === 0 || i === 11 ? W[0] : j % 7 === 3 ? P.iron[2] : j === 0 ? W[5] : i < 3 ? W[4] : i > 8 ? W[2] : W[3]));
            this.r(x + 2, base - 15, 8, 4, [P.acc[3], P.acc2[3], P.acc3[3]][(k + q.seed) % 3]);
            this.r(x + 3, base - 14, 6, 1, P.linen[5]);
          }
          break;
        }
        if (drink === "chicha") {
          // Great clay jars with pointed feet and painted bands, as the Inka aryballos.
          for (let k = 0; k < q.w; k++) {
            const cx = X + 8 + k * 16;
            this.vase(cx, base - 1, 22, (t) => (t < 0.15 ? 2 + t * 20 : t < 0.75 ? 5.5 - Math.abs(t - 0.45) * 4 : 2.6 - (t - 0.75) * 4), P.clay);
            for (let i = -4; i <= 4; i++) { this.s(cx + i, base - 12, i % 2 ? 0x1a1410 : P.linen[5]); this.s(cx + i, base - 14, 0x8a2a1a); }
          }
          break;
        }
        if (drink === "sake") {
          // Komodaru: casks wrapped in straw matting, roped, the brewer's mark on the front.
          const cask = (x: number, b: number, k: number) => {
            this.r(x, b - 14, 13, 14, (i, j) => (i === 0 || i === 12 || j === 0 || j === 13 ? W[0] : j === 1 ? P.straw[5] : j === 4 || j === 11 ? P.wood[1] : i < 3 ? P.straw[4] : i > 9 ? P.straw[2] : P.straw[3]));
            this.r(x + 3, b - 10, 7, 6, (i, j) => (i === 0 || j === 0 || i === 6 || j === 5 ? P.acc[1] : P.linen[5]));
            const mark = (q.seed + k) % 3;
            if (mark === 0) this.disc(x + 6, b - 7, 1, [0, 0xa8302a, 0xa8302a, 0xc8402a, 0xc8402a, 0xd85a3a]);
            else this.r(x + 5 + (mark - 1), b - 9, 2, 4, P.iron[0]);
          };
          for (let k = 0; k < q.w; k++) cask(X + 2 + k * 15, base, k);
          for (let k = 0; k < q.w - 1; k++) cask(X + 9 + k * 15, base - 14, k + 5);
          break;
        }
        if (drink === "coffee") {
          // Shelves of small cups and the long-handled pots, sacks of beans below.
          for (const [j, row] of [[base - 26, 0], [base - 14, 1]] as const) {
            this.r(X + 1, j, PW - 2, 2, (_i, jj) => W[jj ? 1 : 4]);
            for (let k = 0; k < (PW - 6) / 5; k++) {
              const cx = X + 3 + k * 5;
              if ((k + row + q.seed) % 4 === 3) this.vase(cx + 1, j - 1, 6, (t) => 1.6 - t * 0.6, P.brass);
              else this.r(cx, j - 3, 3, 3, (i, jj) => (jj === 0 ? P.linen[5] : i === 2 ? P.acc[2] : (k + row) % 2 ? P.acc[4] : P.linen[4]));
            }
          }
          this.sprite("sack", X + 2, base - 12);
          this.sprite("sack", X + PW - 16, base - 12, { straw: P.linen });
          break;
        }
        // The stillage: two lit beams on squat legs.
        for (const lx of [X + 2, X + PW - 6]) this.r(lx, base - 3, 4, 3, (i) => W[i === 0 ? 0 : i === 1 ? 3 : i === 3 ? 0 : 2]);
        this.r(X + 1, base - 6, PW - 2, 3, (i, j) => (i === 0 || i === PW - 3 ? W[0] : j === 0 ? W[4] : j === 1 ? W[3] : W[1]));
        const n = q.w, r0 = 7;
        for (let k = 0; k < n; k++) this.caskEnd(X + 8 + k * 16, base - 6 - r0, r0, q.seed + k, true);
        for (let k = 0; k < n - 1; k++) this.caskEnd(X + 16 + k * 16, base - 6 - r0 * 2 - 5, 6, q.seed + 9 + k, false);
        // A pail under the taps catches the drip.
        const px = X + 8 + (q.seed % n) * 16;
        this.r(px - 3, base - 1, 7, 1, W[0]);
        this.r(px - 3, base - 5, 7, 4, (i, j) => (i === 0 || i === 6 ? W[0] : j === 0 ? W[5] : j === 2 ? P.iron[2] : W[2 + (i < 3 ? 1 : 0)]));
        break;
      }
      case "bar": {
        const h = 21, y0 = Y + 3, d = PD - 6, top = y0 - h;
        // The serving board: a lit edge, planks with seams, a thick lip.
        this.r(X, top - 1, PW, 1, W[0]);
        this.r(X, top, PW, d, (i, j) => (i === 0 || i === PW - 1 ? W[0] : j === 0 ? W[5] : i % 16 === 15 ? W[2] : i === 1 ? W[5] : hash(i >> 4, j, q.seed) < 0.06 ? W[3] : W[4]));
        this.r(X, top + d, PW, 2, (i, j) => (i === 0 || i === PW - 1 ? W[0] : j === 0 ? W[3] : W[1]));
        // Upright boards down the front, a rail under the lip, a dark kick at the foot.
        const fy = top + d + 2, fh = y0 + d - fy;
        this.r(X, fy, PW, fh, (i, j) => {
          if (i === 0 || i === PW - 1 || j === fh - 1) return W[0];
          if (j < 2) return W[j === 0 ? 1 : 3];
          if (j >= fh - 4) return W[j === fh - 4 ? 3 : 1];
          const b = (i - 1) % 5;
          return b === 0 ? W[1] : b === 1 ? W[3] : hash((i - 1) / 5 | 0, j >> 3, q.seed) < 0.2 ? W[1] : W[2];
        });
        // The flap at the room end, where the keeper comes through.
        const fx = q.seed % 2 ? X + PW - 13 : X + 12;
        this.r(fx, top, 1, d + 2, W[1]);
        this.r(fx, fy, 1, fh - 1, W[0]);
        const ty = top + 2, drink = p.styles.bar ?? "ale";
        if (this.modernCounter(drink, X, ty, top, d, fy, fh, PW, q.seed)) break;
        if (drink.startsWith("game")) {
          // The bank: stacks of coin, an iron-bound strongbox, the keeper's lamp.
          for (let k = 0; k < 4; k++) {
            const x = X + 5 + k * 5, h = 2 + ((q.seed + k) % 4);
            for (let j = 0; j < h; j++) this.r(x, ty + 5 - j, 3, 1, k % 2 ? (j % 2 ? P.iron[4] : P.iron[5]) : (j % 2 ? P.brass[4] : P.brass[5]));
          }
          this.r(X + PW - 18, ty - 1, 12, 7, (i, j) => (j === 0 ? W[4] : i === 3 || i === 8 || j === 3 ? P.iron[2] : W[2]));
          this.s(X + PW - 12, ty + 3, P.brass[5]);
          this.candle(X + PW / 2, ty + 5, q.seed);
          break;
        }
        if (drink === "tea") {
          // A brick stove let into the counter, copper kettles steaming on it, teapots at the end.
          this.r(X + 4, top + 1, 26, d - 3, (i, j) => (j === 0 ? P.clay[1] : (i + j) % 4 === 0 ? P.clay[2] : P.clay[3]));
          for (const kx of [X + 9, X + 22]) {
            this.vase(kx, ty + 4, 6, (t) => 3.2 - Math.abs(t - 0.4) * 2.5, COPPER);
            this.r(kx + 3, ty, 3, 1, 0xb0602a);
            this.smoke.push({ x: kx, y: ty - 4 });
          }
          for (let k = 0; k < 3; k++) this.vase(X + 36 + k * 7, ty + 4, 4, (t) => 2.2 - Math.abs(t - 0.4) * 1.5, k % 2 ? P.pale : [0x1a2a5a, 0x2a4a8a, 0x5a7ab8, 0xc8d4e4, 0xe8eef4, 0xffffff]);
          this.lights.push({ x: X + 16, y: ty, c: 0xff8a3a, rad: 34, k: 0.7, phase: q.seed % 90 });
          break;
        }
        if (drink === "chai") {
          // The samovar: a tall brass urn, its tap, its chimney, the teapot warming on its crown.
          const sx = X + PW / 2;
          this.vase(sx, ty + 6, 16, (t) => (t < 0.15 ? 3 : t < 0.8 ? 5 - Math.abs(t - 0.45) * 3 : 2.4), P.brass);
          this.r(sx + 5, ty - 4, 3, 1, P.brass[4]);
          this.r(sx + 7, ty - 3, 1, 2, P.brass[2]);
          this.vase(sx, ty - 10, 5, (t) => 2.6 - Math.abs(t - 0.4) * 2, [0x1a2a5a, 0x2a4a8a, 0x5a7ab8, 0xc8d4e4, 0xe8eef4, 0xffffff]);
          this.smoke.push({ x: sx, y: ty - 16 });
          for (let k = 0; k < 4; k++) this.r(X + 5 + k * 5, ty + 2, 2, 3, (_i, j) => (j === 0 ? 0xe8b070 : 0xb05a20));
          break;
        }
        if (drink === "pulque") {
          for (let k = 0; k < Math.floor((PW - 6) / 7); k++) {
            const x = X + 4 + k * 7;
            if (k % 2) this.r(x, ty + 2, 5, 3, (i, j) => (j === 0 ? 0xc8a050 : i === 4 ? 0x6a4a1a : 0x9a7a3a));
            else this.vase(x + 2, ty + 5, 4, () => 2, P.clay);
          }
          break;
        }
        if (drink === "chicha") {
          for (let k = 0; k < Math.floor((PW - 6) / 7); k++) {
            const x = X + 4 + k * 7;
            this.r(x, ty + 1, 4, 4, (i, j) => (j === 0 ? W[5] : j === 2 ? P.acc[3] : i === 0 ? W[4] : W[2]));
          }
          this.vase(X + PW - 8, ty + 6, 8, (t) => 3.4 - Math.abs(t - 0.45) * 3, P.clay);
          break;
        }
        if (drink === "coffee") {
          // The ocak: the coffee maker's hearth, charcoal glowing in a tiled box, the pots in the embers.
          this.r(X + 4, top + 1, PW - 8, d - 3, (i, j) => (j === 0 ? P.stone[1] : hash(i, j, q.seed) < 0.5 ? 0xd0542a : 0x8a2a1a));
          for (let k = 0; k < Math.floor((PW - 12) / 9); k++) {
            const cx = X + 9 + k * 9;
            this.vase(cx, ty + 4, 5, (t) => 2.4 - t * 0.8, P.brass);
            this.r(cx + 3, ty + 1, 4, 1, P.brass[2]);
          }
          this.r(X + 1, fy + 2, PW - 2, fh - 6, (i, j) => (i % 8 === 0 || j % 8 === 0 ? P.linen[4] : ((i >> 3) + (j >> 3)) % 2 ? P.acc[3] : P.linen[5]));
          this.lights.push({ x: X + PW / 2, y: ty + 2, c: 0xff8a3a, rad: 40, k: 0.9, phase: q.seed % 90 });
          break;
        }
        if (drink === "sake") {
          for (let k = 0; k < Math.floor((PW - 6) / 8); k++) {
            const x = X + 5 + k * 8;
            if (k % 2) this.choko(x, ty + 6);
            else this.tokkuri(x + 1, ty + 6, k);
          }
          this.r(X + PW - 14, ty + 2, 10, 4, (i, j) => (j === 0 ? 0x5a1a1a : i === 0 || i === 9 ? 0x2a0e0e : 0x8a2420));
          break;
        }
        this.mug(X + 5, ty + 5, 0);
        this.mug(X + 11, ty + 6, 1);
        if (PW > 48) this.mug(X + PW - 22, ty + 5, 0);
        this.jug(X + PW - 10, ty + 7);
        this.r(X + 19, ty + 3, 9, 3, (i, j) => (j === 0 ? P.linen[5] : i === 8 ? P.linen[2] : P.linen[4]));
        this.candle(X + PW / 2 + 4, ty + 4, q.seed);
        break;
      }
      case "bench": {
        const base = Y + PD - 3, top = base - 12;
        this.r(X + 1, top, PW - 2, 1, W[0]);
        this.r(X + 1, top + 1, PW - 2, 6, (i, j) =>
          i === 0 || i === PW - 3 ? W[0] : j === 0 ? W[5] : j < 3 ? (i === 1 ? W[5] : hash(i >> 3, j, q.seed) < 0.12 ? W[3] : W[4]) : j === 3 ? W[3] : j === 4 ? W[2] : W[1]);
        this.r(X + 1, top + 7, PW - 2, 1, W[0]);
        for (const lx of [X + 5, X + PW - 9]) {
          this.r(lx, top + 8, 4, 4, (i) => W[i === 0 || i === 3 ? 0 : i === 1 ? 3 : 2]);
          this.r(lx - 1, base - 1, 6, 1, W[0]);
        }
        this.r(X + 9, top + 9, PW - 18, 2, (_i, j) => W[j ? 1 : 2]);
        break;
      }
      case "settle": {
        const base = Y + PD - 3, top = base - 37, sy = base - 13, x1 = X + PW;
        // A hood over a back of raised panels, wings down either side, a box seat.
        this.r(X, top, PW, 5, (i, j) => (i === 0 || i === PW - 1 || j === 4 ? W[0] : j === 0 ? W[0] : j === 1 ? W[5] : j === 2 ? W[4] : W[2]));
        this.dim(X + 3, top + 5, PW - 6, 2, 0.7);
        for (const cx of [X, x1 - 4])
          this.r(cx, top + 5, 4, base - top - 5, (i, j) => (i === 0 || i === 3 ? W[0] : j > sy - top - 9 && j < sy - top - 5 ? W[i === 1 ? 5 : 4] : i === 1 && cx === X ? W[4] : i === 1 ? W[3] : W[2]));
        const bx = X + 4, bw = PW - 8, by = top + 5, bh = sy - by;
        this.r(bx, by, bw, bh, W[3]);
        const n = 2, gap = 2, pw = Math.floor((bw - gap * (n + 1)) / n);
        for (let k = 0; k < n; k++) {
          const px = bx + gap + k * (pw + gap), py = by + 3, ph = bh - 6;
          this.r(px, py, pw, ph, (i, j) => {
            if (j === 0 || i === 0) return W[1];
            if (j === ph - 1 || i === pw - 1) return W[5];
            const e = Math.min(i - 1, j - 1, pw - 2 - i, ph - 2 - j);
            if (e === 0) return i - 1 === 0 || j - 1 === 0 ? W[4] : W[2];
            return hash(i >> 1, j >> 2, q.seed) < 0.12 ? W[2] : W[3];
          });
        }
        this.r(X + 4, sy - 1, PW - 8, 1, W[0]);
        if (p.finish > 0) this.r(X + 4, sy - 3, PW - 8, 3, (i, j) => (j === 0 ? P.acc[4] : j === 2 ? P.acc[1] : i % 7 === 3 ? P.acc[2] : P.acc[3]));
        this.r(X + 4, sy, PW - 8, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[5] : W[4]));
        this.r(X + 4, sy + 3, PW - 8, 1, W[0]);
        const fh = base - sy - 4;
        this.r(X + 4, sy + 4, PW - 8, fh, (i, j) => (j === fh - 1 ? W[0] : j === 0 ? W[3] : i === 2 || j === 2 ? W[1] : i === PW - 11 || j === fh - 3 ? W[4] : W[2]));
        break;
      }
      case "pool": {
        // A sunk basin: a marble kerb (or a cedar rim), the far wall's drop, steps down
        // one end, the floor seen through the water and the light netting over it.
        const tub = p.styles.pool === "tub", hot = p.styles.pool !== "cold";
        const shallow = tub ? 0x8ac0a8 : hot ? 0x7ad8d8 : 0x6ac8e8, deep = tub ? 0x3a6a5a : hot ? 0x2a8a9a : 0x2a6aa8;
        const vein = (i: number, j: number) => Math.abs(Math.sin(i * 0.3 + j * 0.7 + Math.sin(j * 0.4 + q.seed) * 2)) < 0.12;
        this.r(X, Y, PW, PD, (i, j) => {
          const e = Math.min(i, j, PW - 1 - i, PD - 1 - j);
          if (tub) {
            if (e < 3) return j < 2 && e === j ? W[5 - j] : e === 0 ? W[1] : (i + (e === j ? 0 : j)) % 9 === 0 ? W[2] : W[e === 1 ? 4 : 3];
          } else if (e < 3) {
            const m = vein(i, j) ? 0xb4aca0 : e === 0 ? 0x8a8478 : j < 3 || i < 3 ? 0xf6f2ea : 0xe0dad0;
            return e === 2 && j > 2 ? mix(m, 0x8a8478, 0.35) : m;
          }
          // The far wall of the basin, seen dropping to the water.
          if (j < 6) return j < 5 ? (tub ? W[1 + (j > 2 ? 1 : 0)] : j < 4 ? 0xb8b0a4 : 0x8a8478) : mix(shallow, 0xffffff, 0.4);
          // Steps down at the left end.
          if (!tub && i < 9 && j < PD - 3) {
            const st = Math.floor((i - 3) / 2);
            if (st < 3) return mix(st % 2 ? 0xf0ece4 : 0xd0cac0, shallow, 0.2 + st * 0.2);
          }
          const d = Math.min(1, (j - 6) / Math.max(4, PD - 12));
          let c = mix(shallow, deep, d * 0.8);
          if (!tub && ((i >> 2) + (j >> 2)) % 2 === 0) c = mix(c, 0xffffff, 0.06);
          if (!tub && Math.abs(i - PW / 2) < 4 && Math.abs(j - PD / 2) < 3 && (i + j) % 2) c = mix(c, 0x1a2a3a, 0.25);
          const caustic = Math.abs(Math.sin(i * 0.5 + this.t * 1.3 + q.seed) + Math.sin(j * 0.7 - i * 0.2 + this.t * 1.7)) < 0.18;
          if (caustic) c = mix(c, 0xffffff, 0.3);
          if (Math.sin(i * 0.45 + j * 0.9 + q.seed + this.t * 2) > 0.96) c = mix(c, 0xffffff, 0.5);
          return c;
        });
        if (hot) for (let k = 0; k < 3; k++) this.smoke.push({ x: X + 6 + k * Math.floor((PW - 12) / 2), y: Y + 6 });
        break;
      }
      case "slab": {
        // The göbek taşı: an octagon of marble heated from beneath, veined, a star of coloured marble let into it.
        const h = 7, top = Y + 2 - h, w = PW - 2, d = PD - 3, cut = Math.min(4, Math.floor(Math.min(w, d) / 4));
        const cx = (w - 1) / 2, cy = (d - 1) / 2;
        for (let j = 0; j < d; j++)
          for (let i = 0; i < w; i++) {
            const c0 = Math.min(i, w - 1 - i) + Math.min(j, d - 1 - j);
            if (c0 < cut) continue;
            const dx = Math.abs(i - cx), dy = Math.abs(j - cy) * (w / d), r = Math.hypot(dx, dy);
            const star = Math.max(dx, dy) < 5 && (Math.min(dx, dy) < 1.5 || Math.abs(dx - dy) < 1.2);
            let c = c0 === cut || j === 0 ? P.linen[5] : Math.abs(Math.sin(i * 0.25 + j * 0.6 + Math.sin(i * 0.15 + q.seed) * 2.5)) < 0.1 ? P.stone[3] : P.linen[4];
            if (r < 7 && r > 6) c = 0x3a5a4a;
            if (star) c = r < 2 ? 0xa83a2a : 0x3a6a5a;
            this.s(X + 1 + i, top + j, c);
          }
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const inset = Math.max(0, cut - Math.min(i, w - 1 - i));
            if (inset > 0 && j < 1) continue;
            if (Math.min(i, w - 1 - i) < Math.max(0, cut - 1) && j < cut - Math.min(i, w - 1 - i)) continue;
            this.s(X + 1 + i, top + d + j - 1, j === 0 ? P.stone[4] : j === h - 1 ? P.stone[1] : i % 10 === 0 ? P.stone[2] : P.stone[3]);
          }
        this.smoke.push({ x: X + PW / 2, y: top });
        break;
      }
      case "basin": {
        const base = Y + PD - 3, bath = p.program === "gather";
        const R = bath ? P.stone : p.finish ? P.pale : COPPER;
        if (bath) {
          this.r(X + 7, base - 21, 2, 6, i => P.brass[i ? 2 : 4]);
          this.s(X + 7, base - 15, 0x9ad0e0);
          this.r(X + 4, base - 8, 8, 8, i => R[i < 2 ? 4 : i < 6 ? 3 : 2]);
        } else {
          for (const x of [X + 3, X + 12]) this.r(x, base - 7, 2, 8, i => W[i ? 1 : 3]);
          this.r(X + 1, base - 9, 14, 3, (_i, j) => W[4 - j]);
          this.r(X + 9, base - 8, 4, 6, (i, j) => P.linen[j === 4 ? 2 : !i ? 5 : 3]);
        }
        this.vase(X + 8, base - 9, 6, t => 3 + t * 3, R);
        this.r(X + 4, base - 13, 9, 2, (i, j) => j === 0 ? 0x447380 : i === 2 ? 0xdaf4ef : 0x76b3b7);
        break;
      }
      case "altar":
        this.altar(p.styles.altar ?? "gothic", q, X, Y, PW, PD, p.film);
        if (p.styles.altar === "mesopotamian" && p.styles.standard) {
          // The god's emblem in the dark of the niche, over the image.
          const e = `emblem-${p.styles.standard}`, rows = SPRITES[e];
          if (rows) this.sprite(e, X + (PW >> 1) - (rows[0].length >> 1), Y + PD - 1 - ALTARS.mesopotamian.rows.length + 12 + ((9 - rows.length) >> 1));
        }
        break;
      case "pew": {
        const base = Y + PD - 2;
        if (p.styles.pew === "classroom") {
          for (let dx = 0; dx < PW; dx += 16) {
            const left = X + dx;
            for (const lx of [left+2,left+12]) this.r(lx, base-11, 1, 11, P.iron[2]);
            this.r(left, base-14, 15, 4, (_i,j) => j === 3 ? W[2] : W[4]);
            this.r(left+3, base-14, 7, 2, P.paper[5]);
            this.r(left+3, base-5, 9, 3, P.acc[3]);
          }
          break;
        }
        if (p.styles.pew === "desk") {
          // A school form: the sloped desk the pupils face, inkwells sunk in it, and the bench before it.
          this.r(X + 1, base - 15, PW - 2, 4, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
          this.r(X + 1, base - 11, PW - 2, 5, (i, j) => (j === 4 || i === 0 || i === PW - 3 ? W[1] : W[2]));
          for (let k = 6; k < PW - 4; k += 12) {
            this.s(X + k, base - 14, 0x1a1a24);
            this.r(X + k + 3, base - 15, 5, 2, (_i, j) => (j ? P.paper[3] : P.paper[5]));
          }
          this.r(X + 1, base - 4, PW - 2, 2, (_i, j) => W[j ? 2 : 4]);
          for (const lx of [X + 2, X + PW - 4]) this.r(lx, base - 2, 2, 2, W[1]);
          break;
        }
        if (p.styles.pew === "chairs") {
          // Bentwood chairs seen from behind, set out in rows for the meeting.
          for (let x = X + 1; x < X + PW - 6; x += 8) {
            this.r(x + 1, base - 6, 6, 2, (i, j) => (j === 0 ? W[4] : i === 0 ? W[3] : W[2]));
            this.r(x + 1, base - 15, 6, 2, (i) => (i === 0 ? W[5] : W[4]));
            for (const dx of [1, 6]) this.r(x + dx, base - 13, 1, 13, (_i, j) => (j < 7 ? W[3] : W[1]));
            this.r(x + 3, base - 13, 2, 6, (i) => (i === 0 ? W[3] : W[2]));
          }
          break;
        }
        if (p.styles.pew === "seat") {
          // Plush theatre armchairs, one per 16px tile so seated patrons align cleanly inside each seat.
          const modern = p.styles.altar === "stage-cinema-wide";
          const hi = modern ? P.acc[4] : 0xc84040, lt = modern ? P.acc[3] : 0xb03030, mid = modern ? P.acc[2] : 0x8a1e24, sh = modern ? P.acc[1] : 0x5a1018, lo = modern ? P.acc[0] : 0x4a0e14;
          const rail = modern ? P.iron[2] : P.brass[3];
          for (let x = X; x < X + PW - 14; x += 16) {
            // Curved velvet backrest with padded side bolsters and brass/wood top rail.
            this.r(x + 2, base - 15, 12, 1, rail);
            this.r(x + 1, base - 14, 14, 10, (i, j) => {
              if (i === 0 || i === 13) return j < 2 ? rail : j > 7 ? W[1] : W[2];
              if (j === 0) return hi;
              if (i === 1) return lt;
              if (i === 12) return sh;
              if (j === 9) return lo;
              return (j === 4 && (i === 5 || i === 8)) ? sh : mid;
            });
            this.r(x + 2, base - 4, 12, 3, (i, j) => (j === 2 || i === 0 || i === 11 ? W[0] : W[1]));
          }
          if (p.styles.altar?.startsWith("stage-cinema") || p.styles.altar === "stage-opera-grand" || p.styles.altar === "stage-broadway") {
            const scr = this.props.find((o) => o.kind === "altar" && o.room === q.room);
            if (scr && (q.y - scr.y) % 4 === 3) {
              const aisleX = q.x + q.w <= scr.x + (scr.w >> 1) ? X + PW - 2 : X + 1;
              this.g(aisleX, base - 2, 0xffd078);
              this.lights.push({ x: aisleX, y: base - 2, c: 0xffb858, rad: 18, k: 0.35, phase: -1 });
            }
          }
          break;
        }
        if (p.styles.pew === "lowdesk") {
          // A long low writing desk; the pupils kneel behind it on the mats.
          this.r(X + 1, base - 10, PW - 2, 3, (i, j) => (j === 0 ? W[5] : i === 0 ? W[4] : W[3]));
          this.r(X + 1, base - 7, PW - 2, 1, W[1]);
          for (const lx of [X + 2, X + PW - 4]) this.r(lx, base - 6, 2, 5, W[2]);
          for (let k = 3; k < PW - 6; k += 10) {
            this.r(X + k, base - 10, 6, 2, (_i, j) => (j ? P.paper[4] : P.paper[5]));
            this.r(X + k + 7, base - 11, 1, 3, 0x2a2420);
          }
          break;
        }
        // Seen from behind, as the congregation faces away: the back board, its rail, the ends.
        const box = p.styles.pew === "box";
        const h = box ? 20 : 15;
        this.r(X + 1, base - 9, PW - 2, 3, (i, j) => (j === 0 ? W[4] : W[3 - (i === 0 ? 1 : 0)]));
        this.r(X + 1, base - h, PW - 2, h - 2, (i, j) => {
          if (j === 0) return W[5];
          if (j === 1) return W[3];
          if (i === 0 || i === PW - 3) return W[1];
          if (box) return (i - 2) % 14 === 0 || j === 4 || j === h - 5 ? W[1] : (i - 2) % 14 === 1 || j === 5 ? W[4] : W[2];
          return j === h - 3 ? W[1] : j > 2 && j < 5 ? W[3] : W[2];
        });
        for (const ex of [X + 1, X + PW - 3]) this.r(ex, base - h - 1, 2, h + 1, (i, j) => (j === 0 ? W[5] : i ? W[1] : W[3]));
        if (box) this.s(X + PW - 6, base - 9, P.brass[4]);
        break;
      }
      case "prayer": {
        this.r(X,Y+1,16,14,(i,j) => p.styles.prayer === "reed"
          ? P.straw[j === 0 || j === 13 ? 1 : (i+(j>>2))%4 === 0 ? 4 : 3]
          : carpetColor(i,j,16,14,p.seed,"prayer"));
        break;
      }
      case "font": {
        // An octagonal stone bowl on a stem, a carved band round it, a lid.
        const cx = X + 8, base = Y + PD - 3;
        this.r(cx - 5, base - 3, 11, 3, (i, j) => (j === 0 ? P.stone[4] : i === 0 ? P.stone[3] : P.stone[1 + (j > 1 ? 0 : 1)]));
        this.r(cx - 2, base - 11, 5, 8, (i) => P.stone[i === 0 ? 4 : i === 4 ? 1 : 3]);
        this.r(cx - 6, base - 20, 13, 9, (i, j) => (j === 0 ? P.stone[5] : i === 0 || i === 12 ? P.stone[1] : j === 4 ? P.stone[2] : (i % 4 === 1 && j > 1 && j < 8) ? P.stone[2] : P.stone[i < 4 ? 4 : 3]));
        this.r(cx - 5, base - 22, 11, 2, (_i, j) => (j ? W[2] : W[4]));
        this.r(cx, base - 25, 1, 3, P.brass[4]);
        break;
      }
      case "pulpit":
        if (p.styles.pulpit === "minbar") this.minbar(X, Y + PD - 3);
        else this.pulpit(X, Y + PD - 3, q.seed);
        break;
      case "stock":
        if (fit) this.fitted(fit, q, X, Y, PW, oy);
        else if (p.styles.shopcounter === "ground") this.groundStock(p.styles.stock ?? "general", X, Y + PD - 2, PW, q.seed);
        else this.stock(p.styles.stock ?? "general", X, Y + PD - 2, PW, q.seed, pr);
        break;
      case "display":
        if (fit) this.fitted(fit, q, X, Y, PW, oy);
        else if (p.styles.shopcounter === "ground") this.groundDisplay(p.styles.stock ?? "general", X, Y + PD - 2, PW, q.seed);
        else this.display(p.styles.stock ?? "general", X, Y + PD - 2, PW, q.seed);
        break;
      case "shopcounter":
        if (fit) this.fitted(fit, q, X, Y, PW, oy);
        else this.shopCounter(p.styles.shopcounter ?? "counter", p.styles.stock ?? "general", X, Y, PW, PD, q.seed);
        break;
      case "fixture":
        if (q.item?.startsWith("overlook:") && paintOverlookFixture({
          s: this.s.bind(this), g: this.g.bind(this), r: this.r.bind(this),
          lights: this.lights, fires: this.fires, notes: this.notes, t: this.t,
        }, q.item, X, Y, PW, PD, q.seed)) break;
        if ((q.item?.startsWith("backroom:") || q.item?.startsWith("quirk:")) && paintBackroomFixture({
          s: this.s.bind(this), g: this.g.bind(this), r: this.r.bind(this),
          lights: this.lights, fires: this.fires, flames: this.flames, smoke: this.smoke, notes: this.notes, birds: this.birds, t: this.t,
        }, q.item, X, Y, PW, PD, q.seed, q.on)) break;
        this.fixture(shopFixture(p.styles, q.item), X, Y + PD - 2, PW, q.seed);
        break;
      case "machine":
        this.machine(p.styles.machine ?? "loom", X, Y + PD - 2, PW, q.seed);
        break;
      case "mainframe": {
        const base = Y + PD - 2, top = base - 40, tick = Math.floor(this.t * 6);
        if (p.styles.mainframe === "climate") {
          // Greenhouse fertigation & LED climate telemetry panel: dosing reservoirs, pH/EC display, manifold pipes & status LEDs.
          this.r(X + 1, top, PW - 2, 40, (i, j) => (j === 0 ? 0xdbe4e6 : i === 0 ? 0xc2d0d4 : i === PW - 3 || j === 39 ? 0x3b4c52 : j > 30 ? 0x5a6e74 : 0x9ab0b6));
          this.r(X + 4, top + 4, Math.min(20, PW - 22), 14, (i, j) => (i === 0 || j === 0 ? 0x162426 : 0x1e383c));
          for (let j = 0; j < 4; j++) this.r(X + 6, top + 6 + j * 3, Math.min(14, PW - 26) - (j % 2) * 4, 1, j === 0 ? 0x5cf0a8 : 0x62d8f0);
          // Translucent blue/green nutrient dosing cylinders on the right half.
          const tanks = Math.max(2, Math.floor((PW - 26) / 10));
          for (let k = 0; k < tanks; k++) {
            const tx = X + Math.min(26, PW - tanks * 10 - 2) + k * 10;
            this.r(tx, top + 6, 7, 20, (i, j) => (i === 0 || i === 6 ? 0x42565c : j < 6 ? 0xcce0e4 : k % 2 === 0 ? 0x3ea8b8 : 0x4cb878));
            this.r(tx + 1, top + 4, 5, 2, 0xdfe8ea);
          }
          this.r(X + 3, top + 28, PW - 6, 2, 0xe8f0f2);
          for (let i = 0; i < 4; i++) {
            const on = hash(i + (tick >> 2), 3, q.seed) > 0.25;
            if (on) this.g(X + 6 + i * 5, top + 22, i === 0 ? 0xf290e0 : 0x58e888);
            else this.s(X + 6 + i * 5, top + 22, 0x243034);
          }
          this.lights.push({ x: X + (PW >> 1), y: top + 14, c: 0x9ef0d4, rad: 34, k: 0.3, phase: q.seed % 100 });
          break;
        }
        if (p.styles.mainframe === "switchgear") {
          // Panoramic industrial control & mimic-diagram wall spanning PW pixels: slate cabinets, flow mimic lines, analog dials & telemetry lamps.
          const count = Math.max(3, Math.floor((PW - 2) / 22));
          const cw = Math.floor((PW - 2 - (count - 1)) / count);
          for (let k = 0; k < count; k++) {
            const cx = X + 1 + k * (cw + 1);
            this.r(cx, top, cw, 40, (i, j) => (j === 0 ? 0x6a7c82 : i === 0 ? 0x52646a : i === cw - 1 || j === 39 ? 0x1a2226 : j > 30 ? 0x263034 : 0x38484e));
            // Colored horizontal mimic-diagram bus/pipe schematic across top half.
            this.r(cx + 2, top + 14, cw - 4, 2, k % 2 === 0 ? 0x3c9e8a : 0xd4a438);
            // Twin analog circular frequency/pressure dials with live moving needles.
            for (const dx of [Math.floor(cw * 0.28), Math.floor(cw * 0.72)]) {
              this.disc(cx + dx, top + 7, 3, [0, 0x1a2024, 0xd8d4c4, 0xf0ece0, 0xffffff, 0xffffff]);
              this.s(cx + dx + ((tick + k) % 3) - 1, top + 6, 0x181c20);
            }
            // Blinking telemetry indicator lamps.
            for (let i = 0; i < 4; i++) {
              const lx = cx + 3 + i * Math.max(3, Math.floor((cw - 6) / 4));
              const on = hash(i + k * 5 + (tick >> 1), k, q.seed) > 0.3;
              const col = i === 0 ? 0xff4838 : i === 3 ? 0xffc040 : 0x48e878;
              if (on) this.g(lx, top + 20, col);
              else this.s(lx, top + 20, 0x22282a);
            }
            // Sloped operator control desk with knife switches & chart recorder.
            this.r(cx + 2, top + 25, cw - 4, 6, (i, j) => (j === 0 ? 0x1c2226 : i % 3 === 1 ? 0xd8c8a0 : 0x2c363a));
          }
          this.lights.push({ x: X + (PW >> 1), y: top + 16, c: 0x8ef0b4, rad: Math.min(54, Math.floor(PW * 0.6)), k: 0.45, phase: q.seed % 100 });
          break;
        }
        if (p.styles.mainframe !== "tape") { this.desk(p.styles.mainframe!, X, base, PW, q.seed); break; }
        // Tape drive, processor and operator's console in a row: reels turn, lamps count.
        const cab = (x: number, w: number, c: number) => this.r(x, top, w, 40, (i, j) => (j === 0 ? mix(c, 0xffffff, 0.35) : i === 0 ? mix(c, 0xffffff, 0.15) : i === w - 1 || j === 39 ? mix(c, 0x000000, 0.35) : j > 35 ? mix(c, 0x000000, 0.2) : c));
        for (const dx of [0, 21]) {
          cab(X + 1 + dx, 20, 0x5a7a9a);
          this.r(X + 4 + dx, top + 3, 14, 20, (i, j) => (i === 0 || j === 0 ? 0x1a2028 : 0x2a3440));
          for (const [k, cy] of [[0, top + 8], [1, top + 18]] as const) {
            const cx = X + 11 + dx, spin = (tick + k * 2 + dx) % 4;
            this.disc(cx, cy, 4, [0, 0x5a3a24, 0x7a4e30, 0x8a5a3a, 0x9a6a46, 0xb07e56]);
            this.disc(cx, cy, 2, [0, 0xa8a498, 0xc0bcb0, 0xd8d4c8, 0xe4e0d4, 0xf0ecdc]);
            const [sx, sy] = [[0, -3], [3, 0], [0, 3], [-3, 0]][spin];
            this.s(cx + sx, cy + sy, 0xf0ecdc);
            this.s(cx - sx, cy - sy, 0xf0ecdc);
          }
          this.r(X + 4 + dx, top + 26, 14, 3, (i) => (i % 3 === 0 ? 0xc8c4b8 : 0x3a4450));
        }
        cab(X + 43, 20, 0xc8402a);
        this.r(X + 45, top + 3, 16, 12, 0x1a1c20);
        for (let j = 0; j < 5; j++)
          for (let i = 0; i < 7; i++) {
            const lit = hash(i + tick * 3, j + (tick >> 1), q.seed) > 0.55;
            if (lit) this.g(X + 46 + i * 2, top + 4 + j * 2, j === 0 ? 0xff5a3a : 0xffc850);
            else this.s(X + 46 + i * 2, top + 4 + j * 2, 0x5a3a1a);
          }
        // The console desk: switches, and fan-fold paper coming out of the printer.
        this.r(X + 45, top + 18, 16, 3, (i, j) => (j === 0 ? 0xe4e0d4 : i % 2 ? 0x3a3a40 : 0xc8c4b8));
        this.r(X + 47, top + 23, 12, 9, (_i, j) => (j % 4 < 2 ? 0xf4f2e8 : 0xd4e8d0));
        this.r(X + 46, top + 22, 14, 1, 0x2a2a30);
        this.lights.push({ x: X + 53, y: top + 8, c: 0xffb050, rad: 26, k: 0.5, phase: q.seed % 100 });
        break;
      }
      case "furnace": {
        // A cupola: a brick shaft banded with iron, the tap glowing, the runner below.
        const cx = X + (PW >> 1), base = Y + PD - 2;
        for (let j = 0; j < 46; j++) {
          const half = j < 4 ? 6 : 10;
          for (let i = -half; i <= half; i++) {
            const band = j % 10 === 6;
            this.s(cx + i, base - 46 + j, band ? P.iron[i < 0 ? 3 : 1] : (i + (j >> 2) * 3 + 30) % 6 === 0 || j % 4 === 0 ? P.clay[1] : P.clay[i < -5 ? 4 : i > 5 ? 2 : 3]);
          }
        }
        for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) this.g(cx + i, base - 10 + j, j > 1 ? 0xffd040 : 0xff7a1a);
        this.r(cx + 2, base - 7, 12, 2, (i) => (i % 3 ? 0xff9a2a : 0xd04a10));
        for (let i = 0; i < 12; i++) this.g(cx + 2 + i, base - 7, i % 3 ? 0xffb040 : 0xff7a1a);
        this.lights.push({ x: cx, y: base - 8, c: 0xff7a2a, rad: 60, k: 1.4, phase: q.seed % 100 });
        for (let k = 0; k < 3; k++) this.smoke.push({ x: cx - 2 + k * 2, y: base - 48 });
        break;
      }
      case "tapers": {
        // A brass stand of sand bristling with thin candles, as before an icon.
        const cx = X + 8, base = Y + PD - 3;
        this.r(cx - 1, base - 14, 3, 14, (i) => P.brass[i ? 2 : 4]);
        this.r(cx - 6, base - 15, 13, 2, (_i, j) => (j === 0 ? P.brass[5] : P.brass[2]));
        for (let k = 0; k < 7; k++) {
          const tx = cx - 5 + k * 2 - (k & 1), h = 4 + ((q.seed + k) % 4);
          this.r(tx, base - 15 - h, 1, h, 0xf0dca0);
          if (q.on) this.flames.push({ x: tx, y: base - 17 - h });
        }
        if (q.on) this.lights.push({ x: cx, y: base - 22, c: 0xffc070, rad: 40, k: 1, phase: q.seed % 80 });
        break;
      }
      case "effigy":
        this.effigy(p.styles.effigy ?? "", X + 8, Y + PD - 2);
        break;
      case "votive": {
        const base = Y + PD - 3, Wl = P.wall, kit = VOTIVES[p.styles.votive ?? ""];
        if (kit) {
          // Statues on their own plinths, or a row of small figures along a shelf.
          const [names, n, shelf] = kit, step = Math.floor((PW - 2) / n), lift = shelf ? 4 : 0;
          if (shelf) this.r(X + 1, base - 4, PW - 2, 4, (i, j) => (j === 0 ? P.stone[4] : j === 3 ? P.stone[1] : i === 0 ? P.stone[3] : P.stone[2]));
          for (let k = 0; k < n; k++) {
            if (n > 2 && hash(k, 2, q.seed) < 0.1) continue;
            const name = names[Math.floor(hash(k, 4, q.seed) * names.length)], rows = SPRITES[name];
            this.sprite(name, X + 1 + k * step + ((step - rows[0].length) >> 1), base - lift - rows.length);
          }
          break;
        }
        this.r(X + 1, base - 6, PW - 2, 6, (i, j) => (j === 0 ? Wl[5] : j === 5 ? Wl[1] : i === 0 ? Wl[4] : i === PW - 3 ? Wl[2] : Wl[3]));
        for (let k = 0; k < 4; k++) {
          const h = hash(k, 2, q.seed);
          if (h < 0.12) continue;
          const name = h < 0.55 ? "votive-man" : "votive-woman", tall = SPRITES[name].length + (hash(k, 3, q.seed) < 0.3 ? 3 : 0);
          this.sprite(name, X + 1 + k * 7 + (k > 1 ? 1 : 0), base - 6 - tall);
          if (tall > SPRITES[name].length) this.r(X + 2 + k * 7 + (k > 1 ? 1 : 0), base - 9, 5, 3, (_i, j) => P.linen[j ? 2 : 4]);
        }
        break;
      }
      case "standard": {
        const cx = X + 8, base = Y + PD - 3, top = base - 46, emblem = SPRITES[`emblem-${p.styles.standard ?? "star"}`] ?? SPRITES["emblem-star"];
        this.vase(cx, base, 7, (t) => 3.5 - t * 1.5, P.clay);
        this.r(cx - 1, top, 2, base - 6 - top, (i, j) => (j % 12 === 6 ? P.brass[i ? 3 : 5] : W[i ? 1 : 3]));
        this.r(cx + 1, top + 4, 3, 8 + (q.seed % 3), (i, j) => (i === 2 && j % 2 ? P.acc[2] : P.acc[j === 0 ? 4 : i ? 2 : 3]));
        this.sprite(`emblem-${p.styles.standard ?? "star"}`, cx - (emblem[0].length >> 1), top - emblem.length);
        break;
      }
      case "offering": {
        const cx = X + 8, base = Y + PD - 3, Wl = P.wall, style = p.styles.offering;
        if (style) {
          this.offering(style, cx, base);
          break;
        }
        // Bread, dates and a jar of beer with its drinking straws, on a mudbrick table.
        this.r(cx - 6, base - 7, 13, 7, (i, j) => (j === 0 ? Wl[5] : j === 6 ? Wl[1] : i === 0 ? Wl[4] : i === 12 ? Wl[2] : Wl[3]));
        this.sprite("loaf", cx - 6, base - 11);
        for (const [dx, dy] of [[3, -8], [4, -9], [5, -8], [4, -8]]) this.s(cx + dx, base + dy, dx === 4 && dy === -9 ? 0x8a3a22 : 0x5a2216);
        this.vase(cx + 1, base - 7, 6, (t) => 2.2 - Math.abs(t - 0.45) * 1.6, P.clay);
        for (let k = 0; k < 6; k++) (this.s(cx + 1 - (k >> 1), base - 13 - k, P.straw[4]), this.s(cx + 2 + (k >> 2), base - 13 - k, P.straw[3]));
        break;
      }
      case "guardian": {
        const g = p.styles.guardian, name = g === "dvarapala" ? "guardian-dvarapala" : "guardian-lion";
        this.sprite(name, X + 8 - (SPRITES[name][0].length >> 1), Y + PD - 3 - SPRITES[name].length, {}, g === "stone" || g === "shishi" ? { 6: "1", 7: "2", 8: "3", 9: "4", "+": "5" } : {});
        break;
      }
      case "well": {
        // A round well-head of baked brick, its bucket on the rim.
        const cx = X + 8, base = Y + PD - 2, C = P.clay;
        this.r(cx - 7, base - 8, 15, 8, (i, j) => (j % 3 === 0 || (i + (j / 3 | 0) * 2) % 4 === 0 ? C[1] : i < 4 ? C[4] : i > 11 ? C[2] : C[3]));
        this.r(cx - 7, base - 11, 15, 3, (i, j) => (j === 0 ? C[5] : i === 0 || i === 14 ? C[3] : j === 1 && i > 1 && i < 13 ? 0x14100c : C[4]));
        this.s(cx - 3, base - 10, 0x3a5a6a);
        this.vase(cx + 4, base - 11, 5, (t) => 2 - t * 0.5, P.clay);
        for (let j = 0; j < 4; j++) this.s(cx + 4 - (j >> 1), base - 16 - j, P.straw[3]);
        break;
      }
      case "anvil": {
        const cx = X + 8, base = Y + PD - 3;
        this.r(cx - 4, base - 8, 9, 8, (i, j) => (j === 0 ? W[4] : i === 0 ? W[3] : i === 8 ? W[1] : (j % 3 === 1 ? W[1] : W[2])));
        this.r(cx - 3, base - 11, 6, 3, (i) => P.iron[i < 2 ? 3 : 2]);
        this.r(cx - 6, base - 14, 13, 3, (i, j) => (j === 0 ? P.iron[4] : i === 0 ? P.iron[3] : P.iron[2]));
        for (let i = 0; i < 4; i++) this.s(cx - 7 - i, base - 13 + (i >> 1), P.iron[3 - (i >> 1)]);
        this.r(cx + 4, base - 22, 1, 8, W[3]);
        this.r(cx + 3, base - 23, 3, 2, P.iron[3]);
        break;
      }
      case "lectern": {
        if (p.styles.lectern === "bimah" || p.styles.lectern === "reader") {
          const cx=X+PW/2, base=Y+PD-2, raised=p.styles.lectern === "bimah";
          if (raised) {
            this.box(cx-22,base-11,44,11,7,W,W);
            for (let k=0;k<3;k++) this.r(cx-8-k,base-5+k*2,16+k*2,2,(_i,j)=>W[j ? 2 : 4]);
            for (const dx of [-20,19]) {
              this.r(cx+dx,base-38,3,25,(i)=>W[i===0 ? 4 : i===1 ? 3 : 1]);
              this.r(cx+dx-1,base-39,5,2,P.brass[3]);
            }
            for (let dx=-18;dx<=18;dx+=4) this.r(cx+dx,base-26,1,10,W[3]);
            this.r(cx-18,base-27,37,2,(_i,j)=>W[j ? 2 : 4]);
            for (const dx of [-11,10]) {
              this.r(cx+dx,base-26,2,19,W[2]);
              this.r(cx+dx,base-27,2,2,P.brass[4]);
            }
            this.r(cx-10,base-19,21,2,W[3]);
          }
          this.r(cx-5,base-19,2,12,W[3]); this.r(cx+4,base-19,2,12,W[2]);
          this.r(cx-7,base-22,15,6,(_i,j)=>j===5 ? W[2] : P.linen[4]);
          for (const dx of [-5,5]) {
            this.r(cx+dx,base-24,2,8,(_i,j)=>j===0 || j===7 ? P.brass[3] : P.paper[3]);
          }
          break;
        }
        // A rahle: a folding stand of two crossed boards holding the book open.
        const cx = X + 8, base = Y + PD - 3;
        for (let j = 0; j < 9; j++) {
          this.s(cx - 4 + j, base - j, W[3]);
          this.s(cx + 4 - j, base - j, W[2]);
        }
        this.r(cx - 5, base - 13, 5, 4, (i, j) => (j === 0 ? P.paper[5] : i === 4 ? P.paper[2] : j % 2 ? 0x2a2420 : P.paper[4]));
        this.r(cx + 1, base - 13, 5, 4, (i, j) => (j === 0 ? P.paper[5] : i === 0 ? P.paper[2] : j % 2 ? 0x2a2420 : P.paper[4]));
        this.r(cx - 6, base - 9, 13, 1, P.acc[2]);
        break;
      }
      case "ledge": {
        if (p.styles.ledge === "bench") {
          this.box(X+1,Y+3,PW-2,PD-5,6,W,W);
          for (const sx of [X+3,X+PW-5]) this.r(sx,Y+PD-5,2,4,W[2]);
          break;
        }
        if (p.styles.ledge === "mattress") {
          // A mattress on the floor, the pillow to the wall, a blanket over it: a wharenui sleeps where it meets.
          const blanket = q.seed % 3 === 0 ? P.acc : q.seed % 3 === 1 ? P.acc2 : P.linen;
          this.r(X + 1, Y + 2, PW - 2, PD - 3, (i, j) => (j === PD - 4 ? 0x3a3028 : i === 0 || i === PW - 3 ? P.linen[2] : P.linen[4]));
          this.r(X + 2, Y + 3, PW - 4, 3, (i, j) => (j === 0 ? 0xffffff : i === 0 ? P.linen[3] : P.linen[5]));
          this.r(X + 1, Y + 7, PW - 2, PD - 9, (i, j) => (j === 0 ? blanket[4] : (i + j * 2) % 7 === 0 ? blanket[2] : i === 0 ? blanket[2] : blanket[3]));
          break;
        }
        if (p.styles.ledge === "platform") {
          // A raised sleeping platform of poles, bark laid over it, a fur thrown on top.
          const top = Y + 1;
          this.r(X, top, PW, PD - 7, (i, j) => (j === 0 ? P.wall[5] : (i + (q.seed & 3) * 3) % 6 === 0 ? P.wall[2] : P.wall[4 - (j > 6 ? 1 : 0)]));
          this.r(X, top + PD - 7, PW, 2, (_i, j) => W[j ? 1 : 3]);
          this.r(X, top + PD - 5, PW, 3, (i) => (i === 1 || i === PW - 2 ? W[2] : 0x1a1412));
          // A bearskin or a deer hide thrown over it.
          const fur = q.seed % 3 === 0 ? [0x1a1412, 0x2a2018, 0x3a2e24] : q.seed % 3 === 1 ? [0x5a3a20, 0x7a5432, 0x9a7048] : undefined;
          if (fur)
            for (let j = 0; j < 7; j++)
              for (let i = 0; i < 12; i++) {
                if (Math.hypot((i - 5.5) / 6.2, (j - 3) / 3.8) > 1) continue;
                this.s(X + 2 + i, top + 2 + j, fur[j === 0 ? 2 : (i + j * 3 + (hash(i, j, q.seed) * 3 | 0)) % 4 === 0 ? 0 : 1]);
              }
          break;
        }
        // A plastered bench built against the wall, one tile of it, or a marble one in a bath.
        const top = Y + PD - 12, B = p.styles.ledge === "marble" ? [0x6a645a, 0x8a8478, 0xb4aca0, 0xd0cac0, 0xe4dfd6, 0xf6f2ea] : P.wall;
        this.r(X, top, PW, 4, (i, j) => (j === 0 ? B[5] : i === 0 ? B[4] : B[4 - (j >> 1)]));
        this.r(X, top + 4, PW, 7, (_i, j) => (j === 0 ? B[2] : j === 6 ? B[0] : B[2 - (j > 3 ? 1 : 0)]));
        break;
      }
      case "sipapu": {
        const cx = X + 8, cy = Y + 8;
        for (let j = -3; j <= 3; j++)
          for (let i = -4; i <= 4; i++) {
            const e = Math.hypot(i, j * 1.3);
            if (e <= 2.2) this.s(cx + i, cy + j, j < 0 ? 0x0e0a0a : 0x1e1612);
            else if (e <= 3.4) this.s(cx + i, cy + j, j < 0 ? P.floor[1] : P.floor[4]);
          }
        break;
      }
      case "tankards": {
        const ry = oy - 33;
        this.r(X, ry, 16, 2, (_i, j) => W[j ? 1 : 4]);
        this.s(X, ry + 2, W[0]);
        this.s(X + 15, ry + 2, W[0]);
        for (let k = 0; k < 3; k++) {
          const hx = X + 2 + k * 5;
          this.s(hx + 1, ry + 2, W[0]);
          this.mug(hx, ry + 10 + (k & 1), (q.seed + k) % 3 === 2 ? 2 : (q.seed + k) % 2);
        }
        break;
      }
      case "tally": {
        const x0 = X + 2, y0 = oy - 36, drink = p.styles.bar ?? "ale";
        if (drink === "beer") {
          // A dartboard: black and cream wedges, red and green doubles, the bull.
          const cx = X + 8, cy = oy - 31;
          for (let j = -6; j <= 6; j++)
            for (let i = -6; i <= 6; i++) {
              const r2 = Math.hypot(i, j);
              if (r2 > 6.4) continue;
              const wedge = Math.floor(((Math.atan2(j, i) + Math.PI) / (Math.PI * 2)) * 10) % 2;
              this.s(cx + i, cy + j, r2 > 5.4 ? 0x1a1a1a : r2 < 1 ? 0xc82a1a : r2 > 4.5 || (r2 > 2.5 && r2 < 3.3) ? (wedge ? 0xc82a1a : 0x2a7a3a) : wedge ? 0x1a1a1a : 0xe8dcb8);
            }
          break;
        }
        if (drink === "cafe" || drink === "diner") {
          // The menu: chalk on slate in a café, black letters on a white board in a diner.
          const chalk = drink === "cafe", bw = 14, bh = 16, bx = X + 1, by = oy - 40;
          this.r(bx, by, bw, bh, (i, j) => (i === 0 || j === 0 || i === bw - 1 || j === bh - 1 ? W[1] : chalk ? (hash(i, j, q.seed) < 0.08 ? 0x3a4040 : 0x2a3030) : j < 3 ? P.acc[3] : 0xf0ece4));
          for (let j = 4; j < bh - 2; j += 2) {
            const len = 4 + Math.floor(hash(j, 1, q.seed) * 5);
            this.r(bx + 2, by + j, len, 1, chalk ? P.linen[4] : 0x2a2a2a);
            this.r(bx + bw - 4, by + j, 2, 1, chalk ? P.linen[5] : 0xa8302a);
          }
          if (chalk) this.r(bx + 3, by + 2, bw - 6, 1, P.linen[5]);
          break;
        }
        if (drink === "sake") {
          // Menu slips: the day's dishes brushed on paper and pinned up in a row.
          for (let k = 0; k < 3; k++) {
            const sx = X + 2 + k * 5, sy = oy - 40 + (k % 2);
            this.r(sx, sy, 4, 14, (i, j) => (j === 0 ? P.paper[3] : i === 3 ? P.paper[3] : P.paper[5]));
            for (let j = 2; j < 12; j += 2 + ((q.seed + k + j) % 2)) this.r(sx + 1, sy + j, 2, 1, P.iron[0]);
          }
          break;
        }
        if (drink === "coffee") {
          this.levha(X + 2, oy - 36, 12, 9, q.seed);
          break;
        }
        this.s(x0 + 6, y0 - 3, P.iron[2]);
        this.s(x0 + 4, y0 - 2, W[1]);
        this.s(x0 + 8, y0 - 2, W[1]);
        this.r(x0, y0, 12, 10, (i, j) => (i === 0 || j === 0 ? W[4] : i === 11 || j === 9 ? W[1] : i === 1 || j === 1 || i === 10 || j === 8 ? W[2] : hash(i, j, q.seed) < 0.1 ? 0x3a4046 : 0x2c3036));
        // Chalked reckonings: fives struck through, one score half-rubbed.
        const marks = 4 + (q.seed % 9);
        for (let m = 0; m < marks; m++) {
          const g = (m / 5) | 0, k = m % 5, mx = x0 + 3 + (g % 2) * 4 + (k < 4 ? k : 0), my = y0 + 2 + ((g / 2) | 0) * 3;
          const c = g === 1 ? P.linen[3] : P.linen[5];
          if (my > y0 + 7) break;
          if (k < 4) this.r(mx, my, 1, 2, c);
          else for (let t = 0; t < 4; t++) this.s(mx + t, my + 1 - (t >> 1), c);
        }
        break;
      }
      case "cat": {
        const perch = this.props.find((o) => o !== q && !o.wall && o.kind !== "rug" && o.kind !== "cat" && q.x >= o.x && q.x < o.x + o.w && q.y >= o.y && q.y < o.y + o.d);
        const lift = perch ? (perch.kind === "counter" ? 16 : 11) : 0;
        const cx = X + 8, base = Y + 10 - lift, F = P.fur;
        if (pr < 0.5) {
          for (let j = 0; j < 6; j++)
            for (let i = -5; i <= 5; i++) {
              if ((j === 0 && Math.abs(i) > 3) || (j === 1 && Math.abs(i) > 4)) continue;
              this.s(cx + i, base - j, (i + 9) % 4 === 0 && j > 1 ? F[2] : F[j > 3 ? 4 : 3]);
            }
          const breathe = Math.sin(this.t * 2) > 0 ? 1 : 0;
          this.s(cx - 5, base - 6 - breathe, F[3]);
          this.s(cx - 3, base - 6 - breathe, F[3]);
          this.r(cx - 5, base - 5, 3, 3, F[4]);
          for (let i = -4; i <= 5; i++) this.s(cx + i, base + 1, F[2]);
          this.zz.push({ x: cx - 4, y: base - 8 });
        } else {
          for (let j = 0; j < 8; j++) for (let i = -3; i <= 3; i++) if (!(j > 5 && Math.abs(i) > 2)) this.s(cx + i, base - j, F[j < 2 ? 2 : i < 0 ? 4 : 3]);
          this.r(cx - 2, base - 12, 5, 4, F[4]);
          this.s(cx - 2, base - 13, F[3]);
          this.s(cx + 2, base - 13, F[3]);
          const blink = (this.t % 3.2) < 0.15;
          this.s(cx - 1, base - 10, blink ? F[2] : 0x2a3a18);
          this.s(cx + 1, base - 10, blink ? F[2] : 0x2a3a18);
          const tail = Math.round(Math.sin(this.t * 3) * 2);
          for (let j = 0; j < 5; j++) this.s(cx + 4 + (j > 2 ? tail : 0), base - j, F[2]);
        }
        // A small pet food bowl beside the floor cat (filled with food/milk when awake or recently fed).
        if (!perch) {
          const bx = cx - 7, by = base + 2;
          this.r(bx, by, 6, 3, (i, j) => (j === 2 || i === 0 || i === 5 ? P.clay[1] : j === 0 ? (pr >= 0.5 ? P.linen[5] : P.clay[4]) : P.clay[3]));
          if (pr >= 0.5) this.r(bx + 1, by, 4, 1, P.linen[5]);
        }
        break;
      }
    }
  }

  /** Doorways without a hinged door: a hide flap, a hung curtain, a plain opening. */
  private doorway(q: Prop, x0: number, oy: number, open: number, sunNow: ReturnType<typeof sun>) {
    const { P, p } = this, top = oy - 33, day = sunNow.strength, flap = p.door === "flap";
    const half = (j: number) => (flap ? Math.max(1, Math.round((7 * (j + 2)) / 35)) : 7);
    for (let j = 0; j < 33; j++)
      for (let i = 7 - half(j); i < 7 + half(j); i++) {
        const v = j / 33, c = v < 0.55 ? sky(p.hour, v * 1.6) : mix(0x20301c, 0x7fa150, day);
        this.g(x0 + i, top + j, c);
      }
    for (let j = 0; j < 33; j++) {
      this.s(x0 + 6 - half(j), top + j, P.wall[0]);
      this.s(x0 + 7 + half(j), top + j, P.wall[0]);
    }
    if (p.door === "curtain") {
      const cw = Math.round(14 * (1 - open));
      for (let j = 0; j < 33; j++)
        for (let i = 0; i < cw; i++) this.s(x0 + i, top + j, (i + (j >> 3)) % 4 < 2 ? P.acc[3] : P.acc[2 - (i % 4 === 3 ? 1 : 0)]);
      if (open > 0.3) this.r(x0 - 1, top, 3, 33, (i, j) => P.acc[j % 5 === 0 ? 1 : 3 - i]);
      this.r(x0 - 2, top - 2, 18, 2, P.wood[3]);
    } else if (flap) {
      const shut = 1 - open;
      for (let j = 0; j < 33; j++) {
        const hw = half(j), reach = Math.round(hw * 2 * shut);
        for (let i = 0; i < reach; i++) this.s(x0 + 7 - hw + i, top + j, P.wall[(i + j) % 7 === 0 ? 2 : 3]);
        if (shut > 0.5) this.s(x0 + 7, top + j, j % 3 === 0 ? P.trim[1] : P.wall[2]);
        if (open > 0.3 && j > 10) this.r(x0 - 3 - Math.round((33 - j) / 8), top + j, 3, 1, P.wall[2]);
      }
    }
    if (open > 0.02) {
      this.beams.push({ x0: x0 + 2, x1: x0 + 12, top: oy - 2, floor: oy, len: 32, skew: 0, k: open * (0.2 + day * 0.8), c: mix(0x8aa0d8, sunNow.color, day) });
      this.lights.push({ x: x0 + 7, y: oy - 10, c: mix(0x5a6ab0, 0xfff0dc, day), rad: 40, k: open * (0.15 + day * 0.5), phase: -1 });
    }
    void q;
  }
  private fire(cx: number, base: number, w: number, lit: boolean, seed: number, k: number) {
    this.fires.push({ x: cx - (w >> 1), y: base, w, h: Math.round(w * 0.9), lit });
    if (!lit) return;
    this.lights.push({ x: cx, y: base - 4, c: 0xff8a3a, rad: 30 + w * 2.4, k, phase: seed % 100 });
    this.smoke.push({ x: cx, y: base - w });
    if (this.p.smokehole) {
      const day = sun(this.p.hour).strength;
      if (day > 0) this.lights.push({ x: cx, y: base - 6, c: sky(this.p.hour, 0.2), rad: 34, k: day * 0.55, phase: -1 });
    }
  }

  private clutterItem(q: Prop, X: number, Y: number) {
    if (q.item?.startsWith("overlook:") && paintOverlookClutter({ s: this.s.bind(this), r: this.r.bind(this) }, q.item, X, Y, q.seed)) return;
    if (q.item && paintQuirkClutter({ s: this.s.bind(this), r: this.r.bind(this), flames: this.flames, lights: this.lights }, q.item, X, Y, q.seed)) return;
    const { P } = this, W = P.wood;
    const ox = X + 3 + Math.floor(hash(q.seed, 1, 3) * 8), oy = Y + 5 + Math.floor(hash(q.seed, 2, 3) * 7);
    switch (q.item) {
      case "shoes":
        for (const dx of [0, 4]) this.r(ox + dx, oy, 3, 5, (i, j) => (j === 0 ? P.fur[3] : i === 1 && j < 3 ? P.fur[0] : P.fur[1 + (j === 4 ? 0 : 1)]));
        break;
      case "grain":
        for (let k = 0; k < 14; k++) this.s(ox + hash(k, 0, q.seed) * 8, oy + hash(k, 1, q.seed) * 4 + (k % 3), P.straw[k % 3 ? 4 : 5]);
        break;
      case "bowl": {
        const B = this.p.styles.lamp ? ENAMEL : P.clay;
        this.r(ox, oy + 1, 6, 2, (i, j) => (j === 0 ? B[4] : B[i === 0 ? 3 : 2]));
        this.r(ox + 1, oy, 4, 1, B[1]);
        this.s(ox + 2, oy, P.straw[4]);
        break;
      }
      case "pot":
        if (this.p.styles.lamp) {
          // A steel saucepan with its lid on and a black handle.
          this.r(ox, oy + 1, 6, 4, (i, j) => (j === 0 ? CHROME[5] : i === 0 ? CHROME[4] : i === 5 || j === 3 ? CHROME[1] : CHROME[3]));
          this.s(ox + 2, oy, PLASTIC[1]), this.s(ox + 3, oy, PLASTIC[1]);
          this.r(ox + 6, oy + 2, 3, 1, PLASTIC[1]);
        } else this.vase(ox + 2, oy + 4, 5, (t) => 2.2 - Math.abs(t - 0.4) * 1.5, P.clay);
        break;
      case "cloth":
        this.r(ox, oy, 7, 4, (i, j) => (j === 0 ? P.acc2[5] : j === 3 ? P.acc2[1] : i % 3 === 0 ? P.acc2[4] : P.acc2[3]));
        break;
      case "cup":
        this.r(ox, oy, 3, 3, (i, j) => (j === 0 ? P.linen[5] : i === 2 ? P.linen[2] : P.linen[4]));
        this.s(ox + 3, oy + 1, P.linen[3]);
        break;
      case "toy":
        this.r(ox - 1, oy, 6, 3, (_,j) => j === 0 ? P.straw[4] : W[4]);
        this.r(ox + 3, oy - 3, 2, 4, P.straw[4]);
        this.r(ox + 4, oy - 2, 3, 2, P.straw[5]);
        this.s(ox + 4, oy - 2, W[1]);
        this.r(ox - 1, oy + 3, 1, 2, W[4]);
        this.r(ox + 3, oy + 3, 1, 2, W[4]);
        this.r(ox - 3, oy - 1, 2, 2, W[4]);
        break;
      case "blocks": {
        // Painted wooden children's building blocks scattered on the play floor.
        const cols = [0xd84c3c, 0x4a82c4, 0xe8b83a, 0x529c52];
        for (const [dx, dy, ci] of [[0, 1, 0], [4, 2, 1], [2, -2, 2], [-3, 3, 3]] as const) {
          const base = cols[(ci + q.seed) % cols.length];
          this.r(ox + dx, oy + dy, 3, 3, (i, j) => (j === 0 ? mix(base, 0xffffff, 0.35) : i === 2 || j === 2 ? scale(base, 0.65) : base));
        }
        break;
      }
      case "yarn":
        this.disc(ox + 2, oy + 2, 2, P.acc);
        for (let i = 0; i < 6; i++) this.s(ox + 4 + i, oy + 3 + Math.round(Math.sin(i) * 1), P.acc[3]);
        break;
      case "book":
        this.r(ox, oy, 6, 4, (i, j) => (j === 3 ? P.paper[3] : i === 0 ? P.acc[1] : P.acc[3]));
        break;
      case "shards":
        for (let k = 0; k < 5; k++) this.r(ox + hash(k, 0, q.seed) * 7, oy + hash(k, 1, q.seed) * 4, 2, 1, P.clay[2 + (k % 3)]);
        break;
      case "flowers":
        this.vase(ox + 2, oy + 4, 4, () => 1.3, P.clay);
        for (const [dx, dy, c] of [[0, -2, P.acc[4]], [2, -3, 0xf4e6f0], [4, -2, P.acc3[4]]] as const) {
          this.s(ox + dx, oy + dy + 1, P.leaf[3]);
          this.s(ox + dx, oy + dy, c);
        }
        break;
      case "pipe":
        for (let i = 0; i < 8; i++) this.s(ox + i, oy + 2 - (i >> 2), P.linen[i < 2 ? 4 : 5]);
        this.r(ox + 7, oy - 1, 2, 2, (i) => P.linen[i ? 3 : 5]);
        this.s(ox + 7, oy - 1, 0x3a2a22);
        break;
      case "paper":
        this.r(ox, oy, 5, 4, (i, j) => (j === 1 && i > 0 && i < 4 ? P.paper[2] : P.paper[5]));
        this.r(ox + 3, oy + 2, 5, 3, P.paper[4]);
        break;
      default:
        this.disc(ox + 2, oy + 2, 2, P.straw);
    }
  }

  private plate(cx: number, cy: number, seed: number) {
    const { P } = this;
    for (let j = -4; j <= 4; j++)
      for (let i = -4; i <= 4; i++) {
        const q = i * i + j * j;
        if (q > 18) continue;
        this.s(cx + i, cy + j, q > 12 ? P.clay[2] : q > 6 ? (seed % 2 ? P.acc[3] : P.acc2[3]) : q < 2 ? P.acc[4] : P.paper[4]);
      }
  }
  private goods(x: number, base: number, w: number, seed: number, dens = 1) {
    const { P } = this;
    let i = 0;
    const R = [P.acc, P.acc2, P.acc3, P.linen, P.clay, P.leaf];
    while (i < w - 1) {
      const k = hash(i, 0, seed);
      if (hash(i, 9, seed) > dens) {
        i += 4;
        continue;
      }
      switch (this.p.trade) {
        case "scholar": {
          const bw = 1 + (k * 2 | 0), h = 6 + (hash(i, 1, seed) * 4 | 0), c = R[(k * 6) | 0];
          if (k > 0.85) {
            this.r(x + i, base - 3, 5, 3, (a, b) => (a === 0 ? P.paper[5] : b === 0 ? P.paper[4] : P.paper[2]));
            i += 6;
          } else {
            this.r(x + i, base - h, bw, h, (a, b) => (b === 1 ? P.brass[4] : a === 0 ? c[4] : c[2]));
            i += bw + (k > 0.7 ? 1 : 0);
          }
          break;
        }
        case "potter": {
          const h = 4 + (k * 5 | 0), R0 = k > 0.5 ? P.clay : k > 0.25 ? P.acc : P.pale;
          this.vase(x + i + 2, base - 1, h, (t) => 2 - Math.abs(t - 0.4) * 1.5 + (t > 0.85 ? 0.5 : 0), R0);
          i += 5;
          break;
        }
        case "weaver": {
          if (k > 0.5) {
            const R0 = R[(k * 3) | 0];
            for (let l = 0; l < 3; l++) this.r(x + i, base - 2 - l * 2, 6, 2, (_a, b) => R0[b === 0 ? 5 - l : 2]);
            i += 7;
          } else {
            this.disc(x + i + 2, base - 3, 2, R[((k * 8) | 0) % 6]);
            i += 5;
          }
          break;
        }
        default: {
          if (k > 0.6) {
            this.r(x + i, base - 5, 5, 5, (a, b) => (b === 0 ? P.wood[5] : a === 0 ? P.wood[4] : P.wood[2]));
            i += 6;
          } else {
            const R0 = [P.pale, P.clay, P.leaf, P.acc2][(k * 4) | 0];
            this.vase(x + i + 1, base - 1, 5 + (k * 4 | 0), (t) => (t > 0.7 ? 0.6 : 1.6), R0);
            i += 4;
          }
        }
      }
    }
  }

  private shade() {
    const { W, H, col, glow, p } = this;
    const data = this.img!.data;
    const sunNow = sun(p.hour);
    const day = sunNow.strength;
    const amb = [0.2 + day * 0.32, 0.22 + day * 0.3, 0.34 + day * 0.24];
    const lights = this.lights.map((l) => {
      const f = l.phase < 0 ? 1 : 0.84 + 0.1 * Math.sin(this.t * 9 + l.phase) + 0.06 * Math.sin(this.t * 23 + l.phase * 2);
      return { ...l, f: l.k * f, r: ((l.c >> 16) & 255) / 255, g: ((l.c >> 8) & 255) / 255, b: (l.c & 255) / 255 };
    });
    const beams = this.beams.map((b) => ({ ...b, r: ((b.c >> 16) & 255) / 255, g: ((b.c >> 8) & 255) / 255, bl: (b.c & 255) / 255 }));
    const oy = this.oy;
    const sr = ((sunNow.color >> 16) & 255) / 255, sg = ((sunNow.color >> 8) & 255) / 255, sb = (sunNow.color & 255) / 255;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x, c = col[i], o = i * 4;
        if (glow[i]) {
          data[o] = (c >> 16) & 255;
          data[o + 1] = (c >> 8) & 255;
          data[o + 2] = c & 255;
          data[o + 3] = 255;
          continue;
        }
        let lr = amb[0], lg = amb[1], lb = amb[2];
        for (const l of lights) {
          const dx = x - l.x, dy = (y - l.y) * 1.2, d2 = dx * dx + dy * dy;
          const k = (l.f / (1 + d2 / (l.rad * l.rad * 0.35))) * Math.max(0, 1 - Math.sqrt(d2) / (l.rad * 2.4));
          lr += k * l.r;
          lg += k * l.g;
          lb += k * l.b;
        }
        const cx = (x - S) >> 4, cy = (y - oy) >> 4;
        if (y >= oy && x >= S && cx < p.w && cy < p.d && this.mask[cy * p.w + cx] === 2) {
          lr += day * 1.1 * sr;
          lg += day * 1.1 * sg;
          lb += day * 1.1 * sb;
        }
        for (const b of beams) {
          if (y >= b.floor && y < b.floor + b.len) {
            const t = (y - b.floor) / b.len, off = b.skew * t;
            const edge = Math.min(x - (b.x0 + off), b.x1 + off - x);
            if (edge > -1) {
              const k = b.k * Math.min(1, (edge + 1) / 2) * (1 - t * 0.35);
              lr += k * b.r;
              lg += k * b.g;
              lb += k * b.bl;
            }
          }
          if (y >= b.top && y < b.floor + b.len) {
            const t = (y - b.top) / (b.floor + b.len - b.top), off = b.skew * t;
            if (x >= b.x0 + off && x < b.x1 + off) {
              const k = b.k * 0.14 * (1 - t) * (0.8 + 0.2 * Math.sin(this.t * 0.7 + y * 0.2));
              lr += k * b.r;
              lg += k * b.g;
              lb += k * b.bl;
            }
          }
        }
        const th = BAYER[(y & 3) * 4 + (x & 3)];
        const q = (v: number) => Math.floor(Math.min(1.7, v) * 7 + th) / 7;
        data[o] = Math.min(255, ((c >> 16) & 255) * q(lr));
        data[o + 1] = Math.min(255, ((c >> 8) & 255) * q(lg));
        data[o + 2] = Math.min(255, (c & 255) * q(lb));
        data[o + 3] = 255;
      }
  }

  /** The drawn colours as they are, for a light layer to be laid over. */
  private albedo() {
    const { col } = this, data = this.img!.data;
    for (let i = 0, n = col.length; i < n; i++) {
      const c = col[i], o = i * 4;
      data[o] = (c >> 16) & 255;
      data[o + 1] = (c >> 8) & 255;
      data[o + 2] = c & 255;
      data[o + 3] = 255;
    }
  }
  /** Light as its own layer, the way Stardew lights a room: an ambient colour
   * for the hour, soft pools from fires and lamps, the sun's patch on the
   * floor, all multiplied over the crisp drawing; then a shaft of lit air
   * from each window and a small warm core at each flame, added on top; and
   * whatever gives its own light (flames, the sky in a window) drawn back
   * over at full strength. Nothing is blurred into the drawing itself. */
  private lightLayer() {
    const { W, H, p, ctx } = this;
    const make = () => document.createElement("canvas").getContext("2d")!;
    const own = !this.layers;
    const { light: L, add: A, glow: G } = this.layers ?? (this.ownLayers ??= { light: make(), add: make(), glow: make() });
    for (const c of [L, A, G]) if (c.canvas.width !== W || c.canvas.height !== H) (c.canvas.width = W), (c.canvas.height = H);
    const sunNow = sun(p.hour), day = sunNow.strength;
    let windows = 0;
    for (const q of this.props)
      if (q.kind === "window" && !q.hidden && !q.wrecked && (q.on || this.plan.rooms[q.room ?? 0]?.windowStyle !== "shutter")) windows++;
    const dusk = Math.max(0, 1 - Math.abs(p.hour - 18.6) / 1.8) + Math.max(0, 1 - Math.abs(p.hour - 6.2) / 1.4);
    // Night is a deep blue-violet; dusk and dawn amber; day near white, dimmer with fewer windows.
    const bright = 0.74 + Math.min(3, windows) * 0.08;
    const dayCol = mix(0x595e89, mix(0x77708a, 0xe6e6ef, bright), Math.min(1, day * 1.4));
    const amb = mix(dayCol, 0xe8a070, Math.min(0.55, dusk * 0.45) * (0.4 + day));
    const hex = (c: number, a = 1) => `rgba(${(c >> 16) & 255},${(c >> 8) & 255},${c & 255},${a})`;
    L.globalCompositeOperation = "source-over";
    L.filter = "none";
    L.fillStyle = hex(amb);
    L.fillRect(0, 0, W, H);
    // An open court or snowy terrace has the sky over it: drawn before lamps so garden lanterns still glow over night snow.
    const snowCourt = this.plan.rooms.some((r) => r.floorPattern === "snow-ground");
    L.filter = "blur(3px)";
    L.fillStyle = hex(day > 0.05 ? mix(snowCourt ? 0xe8f4ff : 0xfff0dc, sunNow.color, snowCourt ? 0.22 : 0.3) : snowCourt ? 0x586ea2 : 0x4a5690);
    for (let cy = 0; cy < p.d; cy++)
      for (let cx = 0; cx < p.w; cx++) if (this.mask[cy * p.w + cx] === 2) L.fillRect(S + cx * T, this.oy + cy * T, T, T);
    L.filter = "none";
    L.globalCompositeOperation = "lighter";
    const t = this.t;
    const allLights = this.extraLights.length ? [...this.lights, ...this.extraLights] : this.lights;
    for (const l of allLights) {
      const flick = l.phase < 0 ? 1 : 0.96 + 0.028 * Math.sin(t * 7 + l.phase) + 0.012 * Math.sin(t * 19 + l.phase * 2);
      const r = l.rad * 2 * flick, a = Math.min(1, l.k * (0.88 - day * 0.36));
      const bounce = l.phase < 0 ? l.c : mix(l.c, 0xffdcaa, 0.4);
      const g = L.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
      g.addColorStop(0, hex(l.c, a));
      g.addColorStop(0.3, hex(bounce, a * 0.66));
      g.addColorStop(0.65, hex(bounce, a * 0.16));
      g.addColorStop(1, hex(bounce, 0));
      L.fillStyle = g;
      L.save();
      // Pools lie on the floor: squashed a little, as the view looks down at an angle.
      L.translate(l.x, l.y);
      L.scale(1, 0.8);
      L.translate(-l.x, -l.y);
      L.fillRect(l.x - r, l.y - r, r * 2, r * 2);
      L.restore();
    }
    A.clearRect(0, 0, W, H);
    A.globalCompositeOperation = "lighter";
    L.filter = "blur(0.5px)";
    for (const b of this.beams) {
      if (b.len <= 0) continue;
      // Paper diffuses the beam, leaving only a soft trace of its frame.
      const n = b.style === 1 || b.style === 2 ? 3 : b.style === undefined ? 1 : 2;
      const gap = n === 3 ? 1 : 1.75;
      const dx = (b.x1 - b.x0 + gap) / n, dy = (b.len * 0.8 + gap) / n;
      for (const layer of [L, A]) {
        if (layer === A && b.style === undefined) continue;
        layer.save();
        layer.transform(1, 0, b.skew / b.len, 1, b.x0 + b.skew * 0.2, b.floor + b.len * 0.2);
        layer.fillStyle = hex(b.c, Math.min(1, b.k * (layer === L ? 0.68 : b.style === 2 ? 0.16 : 0.085)));
        layer.beginPath();
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) layer.rect(dx * x, dy * y, dx - gap, dy - gap);
        layer.fill();
        layer.restore();
      }
    }
    L.filter = "none";
    // Added over the multiplied room: shafts of lit air and warm cores.
    for (const b of this.beams) {
      const far = b.floor + b.len;
      const g = A.createLinearGradient(0, b.top, 0, far);
      g.addColorStop(0, hex(b.c, 0.3 * Math.min(1, b.k)));
      g.addColorStop(0.6, hex(b.c, 0.12 * Math.min(1, b.k)));
      g.addColorStop(1, hex(b.c, 0));
      A.fillStyle = g;
      A.beginPath();
      A.moveTo(b.x0, b.top);
      A.lineTo(b.x1, b.top);
      A.lineTo(b.x1 + b.skew, far);
      A.lineTo(b.x0 + b.skew, far);
      A.closePath();
      A.fill();
    }
    for (const l of allLights) {
      if (l.phase < 0) continue;
      const r = l.rad * 0.45, g = A.createRadialGradient(l.x, l.y, 0, l.x, l.y, r);
      g.addColorStop(0, hex(l.c, 0.21 * (1 - day * 0.6)));
      g.addColorStop(1, hex(l.c, 0));
      A.fillStyle = g;
      A.fillRect(l.x - r, l.y - r, r * 2, r * 2);
    }
    // What gives its own light keeps its colour: flames, embers, the sky in a window.
    const lit = this.emission ??= G.createImageData(W, H), src = this.img!.data, dst = lit.data;
    dst.fill(0);
    for (let i = 0; i < this.glow.length; i++)
      if (this.glow[i]) {
        const o = i * 4;
        dst[o] = src[o];
        dst[o + 1] = src[o + 1];
        dst[o + 2] = src[o + 2];
        dst[o + 3] = 255;
      }
    G.putImageData(lit, 0, 0);
    if (this.smokeLevel > 0.02) {
      const s = Math.min(1, this.smokeLevel);
      G.save();
      G.beginPath();
      for (let cx = 0; cx < p.w; cx++) {
        const topRow = this.top[cx];
        if (topRow < 0) continue;
        let botRow = topRow;
        for (let cy = topRow; cy < p.d; cy++) if (this.mask[cy * p.w + cx] === 1) botRow = cy;
        const y0 = Math.max(2, this.oy + topRow * T - 38);
        const y1 = this.oy + (botRow + 1) * T + 4;
        G.rect(S + cx * T, y0, T, y1 - y0);
      }
      G.clip();
      // Draw main smoke haze behind self-lit flames so fires still blaze cleanly through it.
      G.globalCompositeOperation = "destination-over";
      const roomY0 = Math.max(2, this.oy - 36);
      const roomY1 = this.oy + p.d * T;
      const veil = G.createLinearGradient(0, roomY0, 0, roomY1);
      veil.addColorStop(0, `rgba(48,44,42,${(0.62 * s).toFixed(3)})`);
      veil.addColorStop(0.55, `rgba(68,62,58,${(0.42 * s).toFixed(3)})`);
      veil.addColorStop(1, `rgba(82,76,72,${(0.2 * s).toFixed(3)})`);
      G.fillStyle = veil;
      G.fillRect(S, roomY0, p.w * T, roomY1 - roomY0);
      for (let k = 0; k < 12; k++) {
        const drift = (t * (8 + (k % 4) * 3) + k * 47) % (p.w * T + 64);
        const cx = S - 32 + drift;
        const cy = roomY0 + 12 + ((k * 29) % Math.max(24, roomY1 - roomY0 - 20)) + Math.sin(t * 0.9 + k * 1.7) * 5;
        const r = (20 + (k % 3) * 11) * (0.75 + 0.35 * s);
        const cg = G.createRadialGradient(cx, cy, 2, cx, cy, r);
        cg.addColorStop(0, `rgba(116,110,104,${(0.32 * s).toFixed(3)})`);
        cg.addColorStop(0.6, `rgba(88,82,78,${(0.16 * s).toFixed(3)})`);
        cg.addColorStop(1, "rgba(88,82,78,0)");
        G.fillStyle = cg;
        G.fillRect(cx - r, cy - r, r * 2, r * 2);
      }
      // Pale drifting wisps over the whole room; if shutters are open, pull plumes toward each window.
      G.globalCompositeOperation = "source-over";
      const openWins = this.props.filter((q) => q.kind === "window" && (q.on || this.plan.rooms[q.room ?? 0]?.windowStyle !== "shutter"));
      for (const w of openWins) {
        const wx = S + (w.x + w.w * 0.5) * T;
        const wy = this.oy + w.y * T - 14;
        for (let k = 0; k < 6; k++) {
          const life = (t * 0.45 + k / 6) % 1;
          const px = wx + (1 - life) * (Math.sin(k * 2.3 + t) * 14 + (k % 2 ? -18 : 18));
          const py = wy + (1 - life) * 38;
          const r = 7 + life * 11;
          const wg = G.createRadialGradient(px, py, 1, px, py, r);
          wg.addColorStop(0, `rgba(210,204,196,${(0.38 * s * (1 - life * 0.65)).toFixed(3)})`);
          wg.addColorStop(1, "rgba(210,204,196,0)");
          G.fillStyle = wg;
          G.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }
      G.restore();
    }
    if (!own) return;
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(L.canvas, 0, 0);
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(A.canvas, 0, 0);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(G.canvas, 0, 0);
  }

  /** Light in a few crisp bands. Brightness is summed from the day, the
   * fires and lamps and the sun on the floor, then snapped to a band, with a
   * Bayer dither only where two bands meet; the light's colour is kept, and
   * the darkest bands lean toward a cool plum. The sun through a window is a
   * hard-edged patch on the floor under a shaft of lit air. */
  private stepped() {
    const { W, H, col, glow, p, oy } = this;
    const data = this.img!.data;
    const sunNow = sun(p.hour), day = sunNow.strength;
    const windows = this.props.filter((q) => q.kind === "window" && (q.on || this.plan.rooms[q.room ?? 0]?.windowStyle !== "shutter")).length;
    const base = 0.22 + day * (0.3 + Math.min(3, windows) * 0.08), cool = 1 - day;
    const amb = [base * (1 - cool * 0.22), base * (1 - cool * 0.12), base];
    const lights = this.lights.map((l) => {
      const f = l.phase < 0 ? 1 : 0.86 + 0.1 * Math.sin(this.t * 7 + l.phase) + 0.04 * Math.sin(this.t * 19 + l.phase * 2);
      return { ...l, f: l.k * f, r: ((l.c >> 16) & 255) / 255, g: ((l.c >> 8) & 255) / 255, b: (l.c & 255) / 255 };
    });
    const sr = ((sunNow.color >> 16) & 255) / 255, sg = ((sunNow.color >> 8) & 255) / 255, sb = (sunNow.color & 255) / 255;
    // Where the sun falls: from a little out from the wall to the patch's far edge.
    const patches = this.beams.map((b) => ({ ...b, near: b.floor + Math.round(b.len * 0.2), far: b.floor + b.len }));
    const FACT = [0.3, 0.44, 0.58, 0.72, 0.86, 1, 1.12, 1.22];
    const shadow = [0.3, 0.2, 0.1, 0.04];
    const air = new Float32Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x, c = col[i], o = i * 4;
        if (glow[i]) {
          data[o] = (c >> 16) & 255;
          data[o + 1] = (c >> 8) & 255;
          data[o + 2] = c & 255;
          data[o + 3] = 255;
          continue;
        }
        let lr = amb[0], lg = amb[1], lb = amb[2];
        for (const l of lights) {
          const dx = x - l.x, dy = (y - l.y) * 1.25, d2 = dx * dx + dy * dy;
          const k = (l.f / (1 + d2 / (l.rad * l.rad * 0.3))) * Math.max(0, 1 - Math.sqrt(d2) / (l.rad * 2.2));
          lr += k * l.r;
          lg += k * l.g;
          lb += k * l.b;
        }
        const cx = (x - S) >> 4, cy = (y - oy) >> 4;
        const court = y >= oy && x >= S && cx < p.w && cy < p.d && this.mask[cy * p.w + cx] === 2;
        if (court) (lr += day * sr), (lg += day * sg), (lb += day * sb);
        for (const b of patches) {
          if (y >= b.near && y < b.far) {
            const t = (y - b.floor) / b.len, off = b.skew * t;
            if (x >= b.x0 + off - 1 && x < b.x1 + off + 1) {
              // Lattice and shoji throw their pattern; glazed panes their mullions.
              const u = x - b.x0 - off, v = y - b.near;
              const bar = b.style === 1 ? (Math.round(u + v * 0.5) % 4 === 0) : b.style === 2 ? false : Math.abs(u - 5) < 0.6 || v === Math.round((b.far - b.near) * 0.45);
              const k = b.k * (bar ? 0.35 : 1) * (1 - t * 0.25);
              lr += k * sr;
              lg += k * sg;
              lb += k * sb;
            }
          }
          // The shaft: every row between the window and the far edge of its patch.
          if (y >= b.top && y < b.far) {
            const t = (y - b.top) / (b.far - b.top), off = b.skew * t;
            if (x >= b.x0 + off && x < b.x1 + off) air[i] = Math.max(air[i], b.k * (1 - t) * (y < (b.sill ?? b.top) ? 0.5 : 1));
          }
        }
        const lum = lr * 0.3 + lg * 0.5 + lb * 0.2;
        const th = BAYER[(y & 3) * 4 + (x & 3)];
        // Night's ambient lands on the second band, a two-window noon on the sixth (the drawn colour).
        const band = Math.max(0, Math.min(FACT.length - 1, Math.floor((lum - 0.3) * 9 + 2 + (th - 0.5) * 0.14)));
        // The light's own colour, softened so a fire tints rather than floods.
        const k = FACT[band], hue = (v: number) => k * (1 + (v / Math.max(0.05, lum) - 1) * 0.7);
        let r = ((c >> 16) & 255) * hue(lr), g = ((c >> 8) & 255) * hue(lg), bl = (c & 255) * hue(lb);
        const sh = shadow[band] ?? 0;
        if (sh) (r += (40 - r) * sh), (g += (26 - g) * sh), (bl += (58 - bl) * sh);
        data[o] = Math.min(255, r);
        data[o + 1] = Math.min(255, g);
        data[o + 2] = Math.min(255, bl);
        data[o + 3] = 255;
      }
    // Lit air over everything, in three steps of strength, so the shaft fades
    // from the window without a smear.
    for (let i = 0, n = W * H; i < n; i++) {
      const a = air[i];
      if (a < 0.08) continue;
      const k = a > 0.6 ? 0.2 : a > 0.3 ? 0.13 : 0.07, o = i * 4;
      data[o] = Math.min(255, data[o] + (255 * sr - data[o] * 0.4) * k);
      data[o + 1] = Math.min(255, data[o + 1] + (255 * sg - data[o + 1] * 0.4) * k);
      data[o + 2] = Math.min(255, data[o + 2] + (255 * sb - data[o + 2] * 0.4) * k);
    }
  }

  /** Hand-drawn albedo lit by the voxel scene's traced light. The top-down
   * voxel view shares this oblique, so pixel (x, y) sees the k×k voxel-screen
   * pixels at the offsets below. */
  private traced(F: LightField) {
    const { W, H, col, glow } = this;
    const data = this.img!.data, oy = this.oy, k = F.k;
    const sr = ((F.sun >> 16) & 255) / 255, sg = ((F.sun >> 8) & 255) / 255, sb = (F.sun & 255) / 255;
    const bloom = new Float32Array(W * H * 3);
    const light = new Float32Array(W * H * 3), haze = new Float32Array(W * H);
    let lr = 0.5, lg = 0.48, lb = 0.5;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const vx = k * (x - S) + 2 * k + F.offX, vy = k * (y - oy) + F.offY;
        let n = 0, ar = 0, ag = 0, ab = 0, hz = 0;
        for (let j = 0; j < k; j++)
          for (let m = 0; m < k; m++) {
            const px = vx + m, py = vy + j;
            if (px < 0 || py < 0 || px >= F.W || py >= F.H) continue;
            const q = py * F.W + px;
            hz += F.haze[q];
            if (F.light[q * 3] < 0) continue;
            ar += F.light[q * 3];
            ag += F.light[q * 3 + 1];
            ab += F.light[q * 3 + 2];
            n++;
          }
        if (x < S || x >= W - S || y < CAP || y >= H - S) (lr = 0.5), (lg = 0.48), (lb = 0.5);
        else if (n) (lr = ar / n), (lg = ag / n), (lb = ab / n);
        light[i * 3] = lr;
        light[i * 3 + 1] = lg;
        light[i * 3 + 2] = lb;
        haze[i] = hz / (k * k);
      }
    // Light varies voxel by voxel; a 3-px blur grades it across the drawing
    // instead of stamping each voxel's block onto the pixels.
    if (!this.dither) {
      boxBlur(light, W, H, 2, true);
      boxBlur(light, W, H, 2, false);
    }
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x, c = col[i], o = i * 4;
        const cr = (c >> 16) & 255, cg = (c >> 8) & 255, cb = c & 255;
        if (glow[i]) {
          data[o] = cr;
          data[o + 1] = cg;
          data[o + 2] = cb;
          data[o + 3] = 255;
          bloom[i * 3] = cr;
          bloom[i * 3 + 1] = cg;
          bloom[i * 3 + 2] = cb;
          continue;
        }
        const th = BAYER[(y & 3) * 4 + (x & 3)];
        const q = (v: number) => (this.dither ? Math.floor(v * 12 + th) / 10 : v * 1.2);
        // Open courts take several times a window's light; compress it before
        // it meets the albedo, then roll off so sunlit stone keeps its colour.
        const tm = (v: number, a: number) => {
          const lc = (q(v) / (1 + q(v) * 0.5)) * 1.5;
          return (1 - Math.exp(-(a / 255) * lc * 1.6)) * 262;
        };
        const hz = haze[i] / (1 + haze[i] * 6);
        const r = tm(light[i * 3], cr) + hz * 255 * sr, g = tm(light[i * 3 + 1], cg) + hz * 255 * sg, b = tm(light[i * 3 + 2], cb) + hz * 255 * sb;
        data[o] = Math.min(255, r);
        data[o + 1] = Math.min(255, g);
        data[o + 2] = Math.min(255, b);
        data[o + 3] = 255;
        if (r + g + b > 650) {
          bloom[i * 3] = r * 0.5;
          bloom[i * 3 + 1] = g * 0.5;
          bloom[i * 3 + 2] = b * 0.5;
        }
      }
    for (let pass = 0; pass < 2; pass++) {
      boxBlur(bloom, W, H, 4, true);
      boxBlur(bloom, W, H, 4, false);
    }
    for (let i = 0, n = W * H; i < n; i++) {
      if (glow[i]) continue;
      const o = i * 4;
      data[o] = Math.min(255, data[o] + bloom[i * 3] * 0.32);
      data[o + 1] = Math.min(255, data[o + 1] + bloom[i * 3 + 1] * 0.3);
      data[o + 2] = Math.min(255, data[o + 2] + bloom[i * 3 + 2] * 0.26);
    }
  }

  /** Colour grading after the light: shadows sink toward plum instead of
   * grey, bright surfaces warm a little, and the room darkens and cools
   * toward its edges like a lit stage. */
  private grade() {
    const { W, H, glow } = this, d = this.img!.data;
    const cx = W / 2, cy = (this.oy + H) / 2 - T;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x, o = i * 4;
        let r = d[o], g = d[o + 1], b = d[o + 2];
        if (!glow[i]) {
          const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
          const sh = (1 - lum) * (1 - lum) * 0.14;
          r += (46 - r) * sh;
          g += (24 - g) * sh;
          b += (60 - b) * sh;
          const hi = Math.max(0, lum - 0.55) * 0.3;
          r += (255 - r) * hi * 0.35;
          g += (216 - g) * hi * 0.3;
          b += (170 - b) * hi * 0.15;
        }
        const e = Math.hypot((x - cx) / (W * 0.55), (y - cy) / (H * 0.6));
        const v = 1 - 0.14 * Math.min(1, Math.max(0, (e - 0.45) / 0.75)) ** 1.5;
        d[o] = r * v;
        d[o + 1] = g * v;
        d[o + 2] = b * (v + (1 - v) * 0.35);
      }
  }

  private put(x: number, y: number, c: number, a = 1, emit = false) {
    x |= 0;
    y |= 0;
    if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
    const i = y * this.W + x, o = i * 4, d = this.img!.data;
    d[o] = d[o] * (1 - a) + ((c >> 16) & 255) * a;
    d[o + 1] = d[o + 1] * (1 - a) + ((c >> 8) & 255) * a;
    d[o + 2] = d[o + 2] * (1 - a) + (c & 255) * a;
    if (emit) this.glow[i] = 1;
  }

  private particles(beamMotes: boolean) {
    const t = this.t;
    const allFires = this.extraFires.length ? [...this.fires, ...this.extraFires] : this.fires;
    for (const f of allFires) {
      if (!f.lit) {
        for (let i = 0; i < f.w; i += 3) if (Math.sin(t * 2 + i) > 0.2) this.put(f.x + i, f.y + 1, 0xc0401c, 1, true);
        continue;
      }
      for (let i = 0; i < f.w; i++) {
        const u = i / f.w, env = Math.sin(u * Math.PI);
        const h = f.h * env * (0.55 + 0.3 * Math.sin(t * 11 + i * 1.7) + 0.15 * Math.sin(t * 17 - i * 0.9));
        for (let j = 0; j < h; j++) {
          const v = j / Math.max(1, h);
          const c = v < 0.25 ? 0xfff2b0 : v < 0.55 ? 0xffc040 : v < 0.8 ? 0xf06a1c : 0xa82a14;
          if (v > 0.8 && hash(i, j, (t * 12) | 0) < 0.5) continue;
          this.put(f.x + i, f.y - j, c, 1, true);
        }
      }
      for (let k = 0; k < 6; k++) {
        const life = (t * 0.7 + k * 0.37) % 1;
        const x = f.x + f.w / 2 + Math.sin(k * 3.1 + t * 2) * 4 * life + (hash(k, 0, 1) - 0.5) * f.w * 0.6;
        this.put(x, f.y - f.h * 0.6 - life * 18, life < 0.6 ? 0xffd070 : 0xe0501c, 1 - life, life < 0.65);
      }
    }
    for (const f of this.extraFires) {
      if (!f.lit) continue;
      for (let k = 0; k < 7; k++) {
        const life = (t * 0.45 + k / 7) % 1;
        const sx = f.x + f.w / 2 + Math.sin(life * 5 + k * 2.1) * (2 + life * 4);
        const sy = f.y - f.h * 0.7 - life * 32;
        this.put(sx, sy, 0x5c544e, 0.55 * (1 - life));
        this.put(sx + 1, sy, 0x7c746c, 0.38 * (1 - life));
      }
    }
    for (const f of this.flames) {
      const fl = Math.sin(t * 13 + f.x) > 0.3 ? 1 : 0;
      this.put(f.x, f.y, 0xfff4c0);
      this.put(f.x, f.y - 1, 0xffc850);
      if (fl) this.put(f.x, f.y - 2, 0xff8a30);
      this.put(f.x + 1, f.y, 0xffb040, 0.6);
    }
    for (const s of this.smoke)
      for (let k = 0; k < 5; k++) {
        const life = (t * 0.35 + k / 5) % 1;
        this.put(s.x + Math.sin(life * 6 + k) * 2, s.y - life * 26, 0xd8d0c8, 0.35 * (1 - life));
      }
    for (const b of beamMotes ? this.beams : [])
      for (let k = 0; k < 14; k++) {
        const a = hash(k, 1, 7), v = (a + t * 0.02 * (1 + hash(k, 3, 7))) % 1;
        const y = b.top + v * (b.floor + b.len - b.top) * 0.9;
        const tt = (y - b.top) / (b.floor + b.len - b.top);
        const x = b.x0 + b.skew * tt + ((hash(k, 2, 7) + Math.sin(t * 0.5 + k) * 0.08 + 1) % 1) * (b.x1 - b.x0);
        this.put(x, y, 0xfff6dc, Math.min(1, b.k) * (0.4 + 0.4 * Math.sin(t * 2 + k)));
      }
    for (const [k, n] of this.notes.entries()) {
      const life = (t * 0.5 + k * 0.5) % 1;
      const x = n.x + Math.sin(life * 6) * 3 + life * 4, y = n.y - life * 16;
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, -1], [2, 0], [2, -2], [2, -3], [3, -3]]) this.put(x + dx, y + dy, 0xfff0c0, 1 - life);
    }
    for (const b of this.birds) {
      // Live caged songbird hopping along its perch, bobbing, and fluttering wings while singing.
      const palette = [
        [0xffe048, 0xf0aa24, 0xfff49a], // golden canary
        [0xe46238, 0xa8381e, 0xf6a678], // robin redbreast
        [0x58a8e8, 0x2e6ca8, 0xb4dcfa], // bluebird
      ][Math.abs(b.seed) % 3];
      const hopPhase = Math.sin(t * 1.7 + b.seed);
      const dir = hopPhase >= 0 ? 1 : -1;
      const ox = Math.round(hopPhase * 1.6);
      const chirping = b.singing || Math.sin(t * 0.85 + b.seed * 1.3) > 0.72;
      const bob = chirping ? (Math.sin(t * 14 + b.seed) > 0 ? -1 : 0) : (Math.sin(t * 5.2 + b.seed) > 0.85 ? -1 : 0);
      const bx = b.x + ox, by = b.y + bob;
      // Plump little body + head + tail + dark eye + beak
      this.put(bx - dir, by, palette[1], 1);
      this.put(bx, by, palette[0], 1);
      this.put(bx + dir, by, palette[0], 1);
      this.put(bx + dir, by - 1, palette[2], 1);
      this.put(bx, by - 1, palette[0], 1);
      this.put(bx - dir * 2, by + 1, palette[1], 0.95); // tail
      this.put(bx + dir * 2, by - 1, 0xf28c28, 1); // beak
      this.put(bx + dir, by - 1, 0x1c1412, 0.7); // tiny eye glint
      if (chirping && Math.sin(t * 18 + b.seed) > 0) {
        // Raised fluttering wing!
        this.put(bx - dir, by - 2, palette[2], 1);
        this.put(bx, by - 2, palette[0], 0.9);
      }
    }
    const Z = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [3, 1], [2, 2], [1, 3], [0, 4], [1, 4], [2, 4], [3, 4], [4, 4]];
    for (const [k, z] of this.zz.entries())
      for (const n of [0, 1]) {
        const life = (t * 0.35 + n * 0.5 + k * 0.23) % 1;
        const x = Math.round(z.x + life * 4 + Math.sin(life * 5) * 1.5), y = Math.round(z.y - life * 12);
        for (const [dx, dy] of Z) this.put(x + dx, y + dy, 0xf4f0ff, Math.min(1, (1 - life) * 1.4));
      }
    // Gentle falling alpine snow over open-air snowy grounds & hedge mazes.
    if (this.plan.rooms.some((r) => r.floorPattern === "snow-ground")) {
      const { p, oy } = this;
      for (let k = 0; k < 140; k++) {
        const sx = ((hash(k, 1, 77) * this.W - t * (10 + (k % 7) * 2) + Math.sin(t * 1.4 + k) * 6) % this.W + this.W) % this.W;
        const sy = ((hash(k, 2, 77) * this.H + t * (18 + (k % 5) * 3)) % this.H + this.H) % this.H;
        const cx = Math.floor((sx - S) / T), cy = Math.floor((sy - oy) / T);
        if (cx < 0 || cy < 0 || cx >= p.w || cy >= p.d || this.mask[cy * p.w + cx] !== 2) continue;
        this.put(sx, sy, 0xf8fcff, 0.85);
        if (k % 3 === 0) this.put(sx + 1, sy, 0xd8ecfc, 0.55);
      }
    }
  }

  private outline() {
    const { W, H, ids, img } = this;
    const d = img!.data;
    const rug = this.props.find((q) => q.kind === "rug")?.id ?? -9;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x, id = ids[i];
        if (id < 0 || id === rug || this.glow[i]) continue;
        const o = i * 4;
        // An edge in a deeper, warmer tone of the piece's own colour, never black: heaviest
        // underneath, light along the top where the light falls, and a lit pixel just inside it.
        const below = ids[i + W] !== id, side = ids[i - 1] !== id || ids[i + 1] !== id, above = ids[i - W] !== id;
        const t = below ? 0.5 : side ? 0.32 : above ? 0.14 : 0;
        if (t) for (let c = 0; c < 3; c++) d[o + c] *= 1 - t + t * [0.5, 0.34, 0.3][c];
        else if (ids[i - 2 * W] !== id && y > 1) for (let c = 0; c < 3; c++) d[o + c] *= 1.1;
      }
    if (this.hover < 0) return;
    const h = this.hover, pulse = 0.65 + 0.35 * Math.sin(this.t * 6);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        if (ids[i] === h) continue;
        if (ids[i - 1] === h || ids[i + 1] === h || ids[i - W] === h || ids[i + W] === h) this.put(x, y, 0xfff0a0, pulse);
      }
  }
  /** Paints one room piece onto a tight transparent canvas for carrying or setting down outside. */
  renderSolo(p: RoomParams, q: Prop): HTMLCanvasElement | undefined {
    const W = 64, H = CAP + WH + T + 16;
    this.p = p;
    this.P = palette(p);
    this.main = { p, P: this.P };
    this.W = W;
    this.H = H;
    if (this.col.length !== W * H) {
      this.col = new Uint32Array(W * H);
      this.ids = new Int16Array(W * H);
      this.glow = new Uint8Array(W * H);
    }
    this.col.fill(0);
    this.ids.fill(-1);
    this.glow.fill(0);
    this.lights = [];
    this.notes = [];
    this.birds = [];
    this.smoke = [];
    this.zz = [];
    this.fires = [];
    this.flames = [];
    this.cur = q.id;
    this.draw(q, sun(12));
    this.cur = -1;
    let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++)
        if (this.ids[y * W + x] === q.id) {
          if (x < x0) x0 = x;
          if (y < y0) y0 = y;
          if (x > x1) x1 = x;
          if (y > y1) y1 = y;
        }
    if (x1 < x0) return undefined;
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
    const out = document.createElement("canvas");
    out.width = cw;
    out.height = ch;
    const ctx = out.getContext("2d")!;
    const img = ctx.createImageData(cw, ch);
    for (let j = 0; j < ch; j++)
      for (let i = 0; i < cw; i++) {
        const idx = (y0 + j) * W + (x0 + i);
        if (this.ids[idx] !== q.id) continue;
        const c = this.col[idx], o = (j * cw + i) * 4;
        img.data[o] = (c >> 16) & 255;
        img.data[o + 1] = (c >> 8) & 255;
        img.data[o + 2] = c & 255;
        img.data[o + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    return out;
  }
}

const roomPropCache = new Map<string, HTMLCanvasElement>();
let soloRoom: PixelRoom | undefined;
/** Cached pixel-art canvas for a `made:room:...` indoor prop carried or set down outside. */
export function roomPropCanvas(frame: string): HTMLCanvasElement | undefined {
  const hit = roomPropCache.get(frame);
  if (hit) return hit;
  if (typeof document === "undefined" || !frame.startsWith("made:room:")) return undefined;
  const [, , kind, style, fin, wood, accent, seed] = frame.split(":");
  if (!kind) return undefined;
  const p: RoomParams = {
    seed: Number(seed) || 0,
    w: 3,
    d: 3,
    shape: "rect",
    finish: (Math.min(2, Math.max(0, Number(fin) || 1)) as Finish),
    wall: "#c8bca8",
    trim: "#887860",
    floor: "#a89880",
    wood: `#${wood || "7a5030"}`,
    accent: `#${accent || "9a3832"}`,
    wallPattern: "plaster",
    floorPattern: "plank",
    door: "door",
    windows: 0,
    windowStyle: "none",
    fire: "none",
    smokehole: false,
    seating: "chair",
    sleep: "none",
    pole: false,
    furnish: [],
    styles: style ? { [kind as Kind]: style } : {},
    clutter: [],
    trade: "household",
    hour: 12,
    wear: 0,
    soot: 0,
  };
  const q: Prop = { id: 0, kind: kind as Kind, x: 1, y: 0, w: 1, d: 1, wall: false, on: false, seed: Number(seed) || 0 };
  soloRoom ??= new PixelRoom(document.createElement("canvas"));
  const canvas = soloRoom.renderSolo(p, q);
  if (canvas) roomPropCache.set(frame, canvas);
  return canvas;
}

function boxBlur(a: Float32Array, W: number, H: number, r: number, horizontal: boolean) {
  const line = new Float32Array((horizontal ? W : H) * 3);
  const n = horizontal ? W : H, lines = horizontal ? H : W;
  for (let l = 0; l < lines; l++) {
    const at = (i: number) => (horizontal ? l * W + i : i * W + l) * 3;
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) line[i * 3 + c] = a[at(i) + c];
    let sr = 0, sg = 0, sb = 0;
    for (let i = -r; i <= r; i++) {
      const j = Math.max(0, Math.min(n - 1, i));
      sr += line[j * 3];
      sg += line[j * 3 + 1];
      sb += line[j * 3 + 2];
    }
    for (let i = 0; i < n; i++) {
      const o = at(i), w = 2 * r + 1;
      a[o] = sr / w;
      a[o + 1] = sg / w;
      a[o + 2] = sb / w;
      const add = Math.min(n - 1, i + r + 1), sub = Math.max(0, i - r);
      sr += line[add * 3] - line[sub * 3];
      sg += line[add * 3 + 1] - line[sub * 3 + 1];
      sb += line[add * 3 + 2] - line[sub * 3 + 2];
    }
  }
}
