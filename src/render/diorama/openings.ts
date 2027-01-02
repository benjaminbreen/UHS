import * as THREE from "three";
import { ball, cone, part, ring, tube, turned, type Paint } from "./clay";
import { block, C, dim, v, type Face, type Works } from "./kit";
import { canopy } from "./maker";
import { sheet } from "./cloth";

export type WindowStyle = "casement" | "cottage" | "sash" | "shutter" | "arch" | "lancet" | "rose" | "paper" | "slats" | "mashrabiya" | "jali" | "slit" | "plate" | "ribbon" | "round" | "koshi" | "mullion" | "trapezoid" | "none";
export type DoorStyle = "plank" | "cottage" | "arched" | "panel" | "double" | "paper" | "curtain" | "hide" | "portal" | "bronze" | "glass" | "horseshoe" | "ogee" | "trapezoid" | "mat" | "open";
export type Joinery = { frame: Paint; leaf?: Paint; stone?: Paint; glass?: THREE.ColorRepresentation; transom?: "timber" | "carved"; band?: Paint; hood?: boolean };
const GLASS = "#34464c", NIGHT = "#1c1a22";
/** An arch's outline above its springing, as points round from left to right. */
export function crown(W: number, kind: "round" | "point" | "horseshoe" | "ogee" | "flat", n = 10): [number, number][] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, a = Math.PI * (1 - t), x = (Math.cos(a) * W) / 2, k = Math.abs(2 * t - 1);
    if (kind === "round") return [x, (Math.sin(a) * W) / 2];
    if (kind === "horseshoe") { const b = Math.PI * (1.12 - 1.24 * t); return [Math.cos(b) * W * 0.54, Math.sin(b) * W * 0.54 + 0.12 * W]; }
    if (kind === "flat") return [(t - 0.5) * W, 0.12 * W * (1 - k * k)];
    const px = (t - 0.5) * W, y = Math.sqrt(Math.max(0, W * W - (Math.abs(px) + W / 2) ** 2));
    return [px, kind === "ogee" ? y * 0.92 + 0.16 * W * Math.max(0, 1 - k * 5) : y];
  });
}
/** A flat plate with an arched head, facing south. */
export function plate(W: number, H: number, head: [number, number][], thick: number, c: Paint, gloss: number, top?: Paint) {
  const s = new THREE.Shape(); s.moveTo(-W / 2, 0); s.lineTo(W / 2, 0); for (const [x, y] of [...head].reverse()) s.lineTo(x, H + y); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }); g.deleteAttribute("uv");
  return part(g, c, [0, 0, 0], [0, 0, 0], 1, gloss, top);
}
/** Stones set round an arch, and up its sides. */
export function surround(w: Works, f: Face, u: number, y: number, W: number, H: number, head: [number, number][], c: Paint, size: number, out: number, jambs = true, /** Every other stone, in a banded arch. */ band = c) {
  for (let i = 0; i < head.length - 1; i++) { const [x0, y0] = head[i], [x1, y1] = head[i + 1], a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0); w.add(f.pin(part(block(l * 1.14, size, out * 2, 0.2), dim((i % 2 ? band : c) as THREE.ColorRepresentation, 0.78 + w.r(i, 61) * 0.2), [(x0 + x1) / 2 - Math.sin(a) * size * 0.42, H + (y0 + y1) / 2 + Math.cos(a) * size * 0.42, 0], [0, 0, a], 1, 0.16, c), u, y)); }
  if (jambs) for (const s of [-1, 1]) for (let i = 0, n = Math.max(2, Math.round(H / 0.3)); i < n; i++) w.add(f.pin(part(block(size * (i % 2 ? 1.45 : 1.05), (H / n) * 0.95, out * 2, 0.2), dim((i % 2 ? band : c) as THREE.ColorRepresentation, 0.78 + w.r(i, 62 + s) * 0.2), [s * (W / 2 + size * (i % 2 ? 0.6 : 0.42)), ((i + 0.5) / n) * H, 0], [0, 0, 0], 1, 0.16, c), u, y));
}
/** Paired inward-leaning jambs frame both niches and entrances. */
function tapered(w: Works, f: Face, u: number, y: number, W: number, H: number, stone: Paint, lit: boolean) {
  const dx = W * 0.12, T = W * 0.16;
  w.glass(f.pin(plate(W, H, [[dx - W / 2, 0], [W / 2 - dx, 0]], 0.035, NIGHT, 0.05), u, y, 0.006), lit);
  for (const e of [-1, 1]) {
    const x = (W + T) / 2;
    w.beam(f.at(u + e * x, y), f.at(u + e * (x - dx), y + H), T, 0.23, stone, f.n);
  }
  w.add(f.pin(part(block(W + 2 * T, T, 0.28, 0.14), stone, [0, H + 0.45 * T, 0.045]), u, y));
}

/** A window with its frame, bars, sill and whatever shuts it. `u` is its middle and `y` its foot. */
export function window3(w: Works, f: Face, u: number, y: number, W: number, H: number, style: WindowStyle, j: Joinery, n = 0) {
  if (style === "none") return;
  const put = (g: THREE.BufferGeometry) => w.add(f.pin(g, u, y)), bar = (bw: number, bh: number, x: number, h: number, z = 0.045, d = 0.05, c: Paint = j.frame) => put(part(block(bw, bh, d, 0.24), c, [x, h, z], [0, 0, 0], 1, 0.22)), lit = w.r(n, 91) < 0.66, pane = (gw: number, gh: number, x: number, h: number, c: THREE.ColorRepresentation = j.glass ?? GLASS, z = 0.012) => w.glass(f.pin(part(block(gw, gh, 0.03, 0.05), c, [x, h, z], [0, 0, 0], 1, 0.85, C(c).lerp(C("#9cc4dc"), 0.35)), u, y), lit), sill = (c: Paint, over = 0.16) => put(part(block(W + over * 2, 0.09, 0.2, 0.24), c, [0, -0.05, 0.08], [0, 0, 0], 1, 0.18));
  const casing = (t: number) => { bar(t, H + t * 2, -W / 2 - t / 2, H / 2); bar(t, H + t * 2, W / 2 + t / 2, H / 2); bar(W + t * 2, t, 0, H + t / 2); bar(W, t * 0.8, 0, t * 0.2); };
  if (style === "trapezoid") {
    tapered(w, f, u, y, W, H, j.stone ?? j.frame, lit);
    sill(j.stone ?? j.frame, 0.12);
  } else if (style === "koshi" || style === "mullion") {
    const lattice = style === "koshi", d = lattice ? 0.24 : 0.075, oak = j.frame as THREE.ColorRepresentation;
    const k = lattice ? Math.max(4, Math.round(W / 0.129)) : Math.max(2, Math.round(W / 0.28));
    bar(W + 0.12, H, 0, H / 2, d / 2, d, dim(oak, 0.72));
    w.glass(f.pin(part(block(W, H, 0.026, 0.04), NIGHT, [0, H / 2, d], [0, 0, 0], 1, 0.1, lattice ? "#b78859" : "#6d4f35"), u, y), lit);
    for (let i = 0; i <= k; i++) {
      const short = lattice && i % 3 !== 0 && i < k && w.r(90) < 0.5;
      bar(i === 0 || i === k || !lattice ? 0.075 : 0.043, H * (short ? 0.76 : 1), W * (i / k - 0.5), H * (short ? 0.38 : 0.5), d + 0.04, 0.061);
    }
    if (lattice) bar(W, 0.062, 0, H * 0.73, d + 0.06, 0.065);
    for (const e of [0, 1]) bar(W + 0.24, 0.098, 0, H * e, d / 2 + 0.046, d + 0.19);
    if (!lattice && j.leaf) {
      const a = -1.12;
      put(part(block(W + 0.09, H * 0.85, 0.074, 0.1), j.leaf, [0, H - Math.cos(a) * H * 0.42, d - Math.sin(a) * H * 0.42], [a, 0, 0], 1, 0.18));
    }
  } else if (style === "casement" || style === "shutter") {
    pane(W, H, 0, H / 2); casing(0.075);
    bar(0.045, H, 0, H / 2); for (let i = 1, k = Math.max(2, Math.round(H / 0.3)); i < k; i++) bar(W, 0.026, 0, (i / k) * H, 0.036, 0.03);
    if (style === "casement") for (const s of [-1, 1]) bar(0.022, H, s * W * 0.25, H / 2, 0.036, 0.03);
    sill(j.stone ?? j.frame);
    if (j.stone) put(part(block(W + 0.34, 0.15, 0.12, 0.2), j.stone, [0, H + 0.14, 0.04], [0, 0, 0], 1, 0.16));
    if (style === "shutter") for (const s of [-1, 1]) { const c = j.leaf ?? "#4f7d5a", sw = W * 0.5, x = s * (W / 2 + 0.1 + sw / 2); put(part(block(sw, H + 0.06, 0.06, 0.14), dim(c as THREE.ColorRepresentation, 0.72), [x, H / 2, 0.05], [0, s * 0.12, 0], 1, 0.2, c)); for (let i = 0, k = Math.round(H / 0.11); i < k; i++) put(part(block(sw * 0.78, 0.05, 0.04, 0.2), c, [x, 0.09 + (i / k) * (H - 0.1), 0.085], [0.5, s * 0.12, 0], 1, 0.22)); }
  } else if (style === "cottage") {
    // Small leaded panes that catch the sky at the top, in a frame cut from the same oak as the house.
    const oak = j.frame as THREE.ColorRepresentation, T = 0.1; w.glass(f.pin(part(block(W, H, 0.03, 0.05), "#3f4f4c", [0, H / 2, 0.012], [0, 0, 0], 1, 0.8, "#a9b9a6"), u, y), lit);
    for (const s of [-1, 1]) { put(part(block(W * 0.17, H * 0.92, 0.02, 0.3), "#c9b48e", [s * W * 0.4, H * 0.52, 0.026], [0, 0, s * 0.05], 1, 0.05, "#e0cfac")); put(part(block(T, H + T * 1.6, 0.15, 0.32), dim(oak, 0.78), [s * (W / 2 + T * 0.4), H / 2, 0.05], [0, 0, s * (w.r(n, 95) - 0.5) * 0.03], 1, 0.18, dim(oak, 1.12))); }
    for (const s of [-1, 1]) for (let i = -2; i < 4; i++) { const x0 = -W / 2 + (i / 4) * W + (s > 0 ? 0 : W / 4), run = Math.min(W, H) * 0.9, a = Math.max(-W / 2, Math.min(W / 2, x0)), b = Math.max(-W / 2, Math.min(W / 2, x0 + run * (H / W) * 0.62)); if (b - a < 0.06) continue; const l = Math.hypot(b - a, H * ((b - a) / (run * (H / W) * 0.62))), mid = (b - a) / 2, up = ((a - x0) / (run * (H / W) * 0.62)) * H + (H * ((b - a) / (run * (H / W) * 0.62))) / 2; put(part(block(0.016, l, 0.016, 0.1), "#4a4640", [s * (a + mid), up, 0.034], [0, 0, -s * Math.atan2(b - a, l > b - a ? Math.sqrt(l * l - (b - a) ** 2) : 0.01)], 1, 0.3)); }
    bar(0.07, H, 0, H / 2, 0.055, 0.09);
    put(part(block(W + 0.44, 0.17, 0.2, 0.36), dim(oak, 0.8), [0, H + 0.09, 0.07], [0, 0, (w.r(n, 96) - 0.5) * 0.05], 1, 0.16, dim(oak, 1.15))); put(part(block(W + 0.36, 0.12, 0.25, 0.36), dim((j.stone ?? oak) as THREE.ColorRepresentation, 0.8), [0, -0.06, 0.1], [0, 0, 0], 1, 0.16, j.stone ?? oak));
    if (j.leaf) for (const s of [-1, 1]) { const sw = W * 0.5, x = s * (W / 2 + T + sw / 2 + 0.02), c = j.leaf as THREE.ColorRepresentation; for (let i = 0; i < 3; i++) put(part(block(sw / 3 - 0.008, H + 0.02 - (i === 1 ? 0 : 0.03), 0.05, 0.2), dim(c, 0.72 + w.r(i + n, 97) * 0.12), [x + (i - 1) * (sw / 3), H / 2, 0.06], [0, 0, 0], 1, 0.18, dim(c, 1.04))); for (const q of [0.2, 0.8]) put(part(block(sw * 0.94, 0.07, 0.035, 0.25), dim(c, 0.9), [x, H * q, 0.098], [0, 0, 0], 1, 0.18, c)); for (const e of [-1, 1]) put(part(ball(6, 5), "#2a211c", [x + e * 0.022, H * 0.53, 0.088], [0, 0, 0], [0.028, 0.03, 0.008], 0.05)); put(part(cone(3), "#2a211c", [x, H * 0.485, 0.088], [0, 0, Math.PI], [0.046, 0.06, 0.008], 0.05)); }
  } else if (style === "sash") {
    pane(W, H, 0, H / 2); casing(0.07);
    bar(W, 0.06, 0, H / 2, 0.055); for (const s of [-1, 1]) bar(0.026, H, s * W * 0.167, H / 2, 0.036, 0.03); for (const q of [0.25, 0.75]) bar(W, 0.026, 0, H * q, 0.036, 0.03);
    sill(j.stone ?? j.frame); put(part(block(W + 0.3, 0.17, 0.12, 0.14), j.stone ?? j.frame, [0, H + 0.13, 0.03], [0, 0, 0], 1, 0.16)); if (j.stone) put(part(block(0.13, 0.21, 0.15, 0.2), j.stone, [0, H + 0.14, 0.05], [0, 0, 0], 1, 0.16));
  } else if (style === "arch" || style === "lancet") {
    const head = crown(W, style === "lancet" ? "point" : "round"), body = H - (style === "lancet" ? W * 0.62 : W * 0.4), stained = style === "lancet";
    w.glass(f.pin(plate(W, body, head, 0.03, stained ? "#2f5fa8" : j.glass ?? GLASS, 0.85, stained ? "#d9853a" : "#6f9ab4"), u, y, 0.005), true);
    if (stained) for (let i = 0, k = Math.round(body / 0.24); i < k; i++) for (const s of [-1, 1]) w.glass(f.pin(part(block(W * 0.36, 0.15, 0.03, 0.1), ["#c93b34", "#e6b13b", "#3f8f5a", "#5a4fae"][(i + (s > 0 ? 2 : 0) + n) % 4], [s * W * 0.22, 0.16 + (i / k) * body, 0.03], [0, 0, 0], 1, 0.8), u, y), true);
    surround(w, f, u, y, W, body, head, j.stone ?? j.frame, 0.13, 0.05);
    bar(0.045, body + W * 0.35, 0, body / 2 + W * 0.16); if (!stained) for (let i = 1; i < 3; i++) bar(W, 0.03, 0, (i / 3) * body, 0.036, 0.03);
    sill(j.stone ?? j.frame);
  } else if (style === "rose") {
    const R = W / 2, c = j.stone ?? "#d8cdb6"; w.glass(f.pin(part(tube(1, 1, 28), "#3a4fa8", [0, R, 0.02], [Math.PI / 2, 0, 0], [R, 0.03, R], 0.8), u, y), true); put(part(ring(0.13, 30), c, [0, R, 0.04], [0, 0, 0], R, 0.18));
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; put(part(block(0.045, R * 0.62, 0.06, 0.2), c, [Math.cos(a) * R * 0.62, R + Math.sin(a) * R * 0.62, 0.05], [0, 0, a - Math.PI / 2], 1, 0.16)); w.glass(f.pin(part(ball(9, 5), ["#d9473c", "#eab83e", "#4a9d66"][i % 3], [Math.cos(a + 0.31) * R * 0.68, R + Math.sin(a + 0.31) * R * 0.68, 0.035], [0, 0, 0], [R * 0.14, R * 0.14, 0.02], 0.8), u, y), true); }
    put(part(ring(0.22, 18), c, [0, R, 0.05], [0, 0, 0], R * 0.3, 0.18));
  } else if (style === "paper" || style === "slats") {
    w.glass(f.pin(part(block(W, H, 0.03, 0.05), style === "paper" ? "#f3e8cf" : "#3a2c24", [0, H / 2, 0.012], [0, 0, 0], 1, 0.12, style === "paper" ? "#fff8e6" : "#4a382c"), u, y), lit || style === "paper"); casing(0.07);
    if (style === "paper") { const nx = Math.max(3, Math.round(W / 0.19)), ny = Math.max(3, Math.round(H / 0.22)); for (let i = 1; i < nx; i++) bar(i * 2 === nx ? 0.05 : 0.02, H, -W / 2 + (i / nx) * W, H / 2, 0.036, 0.03); for (let i = 1; i < ny; i++) bar(W, 0.02, 0, (i / ny) * H, 0.036, 0.03); }
    else { const nx = Math.round(W / 0.1); for (let i = 0; i <= nx; i++) bar(0.038, H, -W / 2 + (i / nx) * W, H / 2, 0.06, 0.05); bar(W + 0.1, 0.05, 0, H * 0.5, 0.075, 0.04); }
  } else if (style === "mashrabiya") {
    const d = 0.42, c = j.frame, cc = dim(c as THREE.ColorRepresentation, 0.6); put(part(block(W + 0.2, H, d, 0.06), cc, [0, H / 2, d / 2], [0, 0, 0], 1, 0.15));
    w.glass(f.pin(part(block(W * 0.94, H * 0.62, 0.03, 0.05), "#7a4a22", [0, H * 0.54, d + 0.004], [0, 0, 0], 1, 0.2), u, y), lit);
    const nx = Math.round((W + 0.1) / 0.12), ny = Math.round(H * 0.66 / 0.12); for (let i = 0; i <= nx; i++) bar(0.03, H * 0.66, -W / 2 - 0.05 + (i / nx) * (W + 0.1), H * 0.54, d + 0.03, 0.03); for (let i = 0; i <= ny; i++) bar(W + 0.14, 0.026, 0, H * 0.21 + (i / ny) * H * 0.66, d + 0.032, 0.03);
    put(part(block(W + 0.34, 0.1, d + 0.16, 0.2), c, [0, H + 0.04, d / 2], [0, 0, 0], 1, 0.2)); put(part(block(W + 0.3, 0.12, d + 0.1, 0.2), c, [0, 0.02, d / 2], [0, 0, 0], 1, 0.2)); for (const s of [-1, 1]) put(part(cone(4), c, [s * W * 0.36, -0.2, d * 0.4], [Math.PI, 0.78, 0], [0.1, 0.36, 0.2], 0.2));
  } else if (style === "jali") {
    const c = j.stone ?? "#cf8a5c", d = j.hood && f.n.z > 0.9 ? 0.19 : 0.04;
    bar(W + 0.15, H, 0, H / 2, d / 2, d, c);
    w.glass(f.pin(part(block(W, H, 0.03, 0.04), NIGHT, [0, H / 2, d], [0, 0, 0], 1, 0.08), u, y), lit);
    // Crossing strips clipped to the four edges of one stone screen.
    const count = Math.max(2, Math.round((W + H) / 0.23));
    for (let i = 1; i < count; i++) {
      const a = i * (H + W) / count, left = Math.max(0, a - H), right = Math.min(W, a), x = (left + right) / 2;
      for (const e of [-1, 1]) put(part(block((right - left) * Math.SQRT2, 0.046, 0.047, 0), c,
        [e * (x - W / 2), a - x, d + 0.035], [0, 0, -e * Math.PI / 4], 1, 0.1));
    }
    for (const e of [-1, 1]) {
      bar(0.085, H + 0.12, e * (W / 2 + 0.017), H / 2, d + 0.046, 0.112, c);
      if (d > 0.1) w.beam(f.at(u + e * W * 0.38, y - 0.26), f.at(u + e * W * 0.38, y, d + 0.1), 0.094, 0.101, c, f.t);
    }
    bar(W + 0.29, 0.12, 0, -0.05, d / 2, d + 0.29, c);
    bar(W + 0.33, 0.11, 0, H + 0.048, d / 2 + 0.06, d + 0.32, c);
  } else if (style === "slit") {
    w.glass(f.pin(part(block(W * 0.62, H * 0.62, 0.05, 0.12), NIGHT, [0, H * 0.4, 0], [0, 0, 0], 1, 0.1), u, y), lit); bar(W * 0.62 + 0.2, 0.08, 0, H * 0.74, 0.02, 0.09); for (const s of [-1, 0, 1]) bar(0.03, H * 0.6, s * W * 0.18, H * 0.4, 0.03, 0.03);
  } else if (style === "round") {
    const R = W / 2; w.glass(f.pin(part(tube(1, 1, 22), GLASS, [0, R, 0.015], [Math.PI / 2, 0, 0], [R, 0.03, R], 0.8), u, y), lit); put(part(ring(0.16, 24), j.frame, [0, R, 0.03], [0, 0, 0], R, 0.2)); bar(0.03, W, 0, R, 0.04, 0.03); bar(W, 0.03, 0, R, 0.04, 0.03);
  } else {
    pane(W, H, 0, H / 2, j.glass ?? "#4f86a6"); casing(0.045);
    const nx = Math.max(1, Math.round(W / (style === "ribbon" ? 0.62 : 0.95))); for (let i = 1; i < nx; i++) bar(0.04, H, -W / 2 + (i / nx) * W, H / 2); if (style === "plate" && H > 1) bar(W, 0.04, 0, H * 0.78); sill(j.stone ?? j.frame, 0.05);
  }
}
/** Split curtains suspended on a bamboo rod. The resist-dyed marks and hem are part of the moving cloth. */
function noren(w: Works, f: Face, u: number, y: number, W: number, dye: string) {
  const n = w.pick([2, 3, 3, 4], 64), width = (W + 0.08) / n, fall = w.pick([0.44, 0.58, 0.74], 65), motif = w.r(66);
  const dark = C(dye), cream = C("#ffe6a9"), on = (g: THREE.BufferGeometry) => {
    g.deleteAttribute("weave").deleteAttribute("ink");
    w.cloth(f.pin(g, u, y, 0.19), (_, py) => Math.max(0, (y - py) / fall));
  };
  w.rod(f.at(u - W / 2 - 0.2, y, 0.19), f.at(u + W / 2 + 0.2, y, 0.19), 0.032, "#a66a38", { sides: 7 });
  for (let i = 0; i < n; i++) {
    const h = fall * (0.97 + w.r(67, i) * 0.06), tilt = (w.r(68, i) - 0.5) * 0.08;
    const drape = (a: number, b: number, p: THREE.Vector3) => {
      const wave = Math.sin(a * 6.28 + i * 1.4);
      p.set((i + 0.5 - n / 2 + (a - 0.5) * 0.96) * width + tilt * b, -h * b + b * 0.02 * wave, 0.03 * wave + b * b * 0.065);
    };
    on(sheet(8, 12, drape, (a, b) => (b === 11 / 12 ? cream : dark).clone().multiplyScalar(0.76 + 0.28 * b + 0.21 * Math.cos(a * 6.28 + i * 1.4)), { gloss: 0.1 }));
    const size = Math.min(0.13, width * 0.35, fall * 0.25);
    on(sheet(24, 1, (a, b, p) => {
      const angle = a * Math.PI * 2, x = Math.cos(angle), z = Math.sin(angle);
      const r = size * (b ? motif > 0.65 ? 0.53 : 0.15 : 1) * (motif < 0.33 ? 1 / (Math.abs(x) + Math.abs(z)) : motif < 0.65 ? 0.78 + 0.22 * Math.cos(6 * angle) : 0.88);
      drape(0.5 + r * x / width, 0.46 + r * z / h, p);
      p.z += 0.012;
    }, cream));
  }
}
/** A way in, with its step. */
export function door3(w: Works, f: Face, u: number, y: number, style: DoorStyle, j: Joinery, o: { W?: number; H?: number; step?: Paint; lamp?: boolean; cloth?: string } = {}) {
  const W = o.W ?? 0.96, H = o.H ?? 1.78, put = (g: THREE.BufferGeometry, out = 0) => w.add(f.pin(g, u, y, out)), leaf = j.leaf ?? "#7a4b2b", bar = (bw: number, bh: number, x: number, h: number, z = 0.05, d = 0.07, c: Paint = j.frame, rot = 0) => put(part(block(bw, bh, d, 0.2), c, [x, h, z], [0, 0, rot], 1, 0.22)), iron = "#2f2b2c";
  const boards = (bw: number, bh: (x: number) => number, x0 = 0, z = 0.03) => { const n = Math.max(3, Math.round(bw / 0.19)); for (let i = 0; i < n; i++) { const x = x0 - bw / 2 + ((i + 0.5) / n) * bw, h = bh(x); put(part(block((bw / n) * 0.94, h, 0.07, 0.12), dim(leaf as THREE.ColorRepresentation, 0.66 + w.r(i, 41) * 0.2), [x, h / 2, z], [0, 0, 0], 1, 0.18, dim(leaf as THREE.ColorRepresentation, 1 + w.r(i, 42) * 0.12))); } };
  const step = o.step ?? j.stone; if (step) put(part(block(W + 0.36, 0.13, 0.36, 0.24), dim(step as THREE.ColorRepresentation, 0.6), [0, 0.0, 0.2], [0, 0, 0], 1, 0.12, dim(step as THREE.ColorRepresentation, 0.86)));
  if (style === "trapezoid") tapered(w, f, u, y, W, H, j.stone ?? j.frame, true);
  else if (style === "mat") {
    const drop = H * (0.24 + w.r(18) * 0.33), len = W * 0.94;
    const straw = w.pick(["#d0a66c", "#d8af62", "#c18b47"], 14), tie = o.cloth ?? "#733821";
    put(part(block(W, H, 0.05, 0), "#24171a", [0, H / 2, 0], [0, 0, 0], 1, 0.03, "#503932"));
    for (const e of [-1, 1]) bar(0.12, H + 0.1, e * (W / 2 + 0.05), H / 2, 0.064, 0.15);
    bar(W + 0.46, 0.15, 0, H + 0.06, 0.095, 0.19);
    const a = u - len / 2, b = a + len;
    w.sheet("reed").quad([f.at(a, y + H - drop, 0.11), f.at(b, y + H - drop, 0.11), f.at(b, y + H, 0.086), f.at(a, y + H, 0.086)],
      C(straw), [[0, 0], [len, 0], [len, drop], [0, drop]], [1, 1, 0.71, 0.71]);
    w.rod(f.at(a, y + H - drop, 0.13), f.at(b, y + H - drop, 0.13), 0.088, straw);
    for (const e of [-1, 1]) {
      const x = e * W * 0.28;
      bar(0.045, drop, x, H - drop / 2, 0.123, 0.025, tie);
      put(part(tube(1, 1, 9), tie, [x, H - drop, 0.13], [0, 0, Math.PI / 2], [0.094, 0.058, 0.094]));
    }
  } else if (style === "plank" || style === "hide" || style === "curtain") {
    if (style === "plank") {
      boards(W, () => H);
      const hand = w.r(43) > 0.5 ? 1 : -1;
      for (const q of [0.24, 0.77]) {
        bar(W * 0.72, 0.074, -hand * W * 0.145, H * q, 0.076, 0.03, iron);
        for (const d of [-0.41, -0.07, 0.17]) put(part(tube(1, 1, 7), "#ba9860", [hand * W * d, H * q, 0.094], [Math.PI / 2, 0, 0], [0.02, 0.014, 0.02], 0.6));
      }
      const x = hand * W * 0.32;
      bar(0.095, 0.095, x, H * 0.532, 0.082, 0.026, iron, Math.PI / 4);
      put(part(ring(0.24, 12), "#9b7750", [x, H * 0.5, 0.114], [0.1, 0, 0], 0.062, 0.56));
    }
    else {
      put(part(block(W, H, 0.05, 0.05), NIGHT, [0, H / 2, 0.0]));
      const hide = style === "hide", c = C(o.cloth ?? "#a8462f"), hem = C(w.pick(["#f6dfab", "#e6ac49", "#f4d8b6"], 17));
      const fall = H * (hide ? 0.92 : 0.56 + 0.21 * w.r(19));
      for (const side of [-1, 1]) {
        const cloth = sheet(7, 10, (a, b, p) => {
          const fold = Math.cos(a * Math.PI * 4);
          p.set(side * W * (0.015 + a * 0.48 + (1 - a) * b * b * 0.16), -b * fall + b * 0.027 * fold, 0.095 + 0.036 * fold + 0.07 * b * b);
        }, (a, b) => (hide || b !== 0.8 && b !== 0.2 ? c : hem).clone().multiplyScalar(0.77 + 0.19 * Math.cos(a * Math.PI * 4) + 0.16 * b), { gloss: 0.08 });
        cloth.deleteAttribute("weave").deleteAttribute("ink");
        w.cloth(f.pin(cloth, u, y + H), (_, py) => (y + H - py) / fall * (hide ? 0.25 : 0.95));
      }
    }
    bar(0.13, H + 0.12, -W / 2 - 0.065, H / 2 + 0.04); bar(0.13, H + 0.12, W / 2 + 0.065, H / 2 + 0.04); bar(W + 0.42, 0.16, 0, H + 0.1, 0.06, 0.12);
  } else if (style === "cottage") {
    // A low round-headed door of thick boards on long iron straps, with a pane to see who it is.
    const oak = j.frame as THREE.ColorRepresentation, head = crown(W, "round"), body = H - W * 0.42, top = (x: number) => body + Math.sqrt(Math.max(0, (W / 2) ** 2 - x * x)) * 0.98; put(plate(W, body, head, 0.03, NIGHT, 0.1)); const n = 5; for (let i = 0; i < n; i++) { const x = -W / 2 + ((i + 0.5) / n) * W, h = top(Math.abs(x) + W / n / 2.4), c = dim(leaf as THREE.ColorRepresentation, 0.7 + w.r(i, 43) * 0.16); put(part(block((W / n) * 0.93, h, 0.09, 0.3), c, [x, h / 2, 0.04], [0, 0, 0], 1, 0.2, dim(leaf as THREE.ColorRepresentation, 1.06))); }
    for (const q of [0.2, 0.66]) { put(part(block(W * 0.8, 0.06, 0.03, 0.3), iron, [-W * 0.08, H * q, 0.098], [0, 0, 0], 1, 0.45)); for (const s of [-1, 1]) put(part(ring(0.3, 10), iron, [W * 0.34, H * q + s * 0.04, 0.098], [0, 0, 0], 0.036, 0.45)); }
    put(part(ring(0.22, 12), "#8a7a5c", [W * 0.3, H * 0.44, 0.13], [0.25, 0, 0], 0.06, 0.6)); w.glass(f.pin(part(tube(1, 1, 12), "#c9a45a", [0, H * 0.83, 0.088], [Math.PI / 2, 0, 0], [0.09, 0.02, 0.09], 0.7), u, y), true); put(part(ring(0.24, 14), iron, [0, H * 0.83, 0.098], [0, 0, 0], 0.095, 0.4));
    if (j.stone) surround(w, f, u, y, W + 0.04, body, crown(W + 0.04, "round", 9), j.stone, 0.24, 0.11); else { for (const s of [-1, 1]) put(part(block(0.19, body + 0.2, 0.2, 0.36), dim(oak, 0.78), [s * (W / 2 + 0.09), body / 2 + 0.06, 0.06], [0, 0, s * -0.02], 1, 0.16, dim(oak, 1.1))); const arch = crown(W + 0.2, "round", 8); for (let i = 0; i < 8; i++) { const [x0, y0] = arch[i], [x1, y1] = arch[i + 1]; put(part(block(Math.hypot(x1 - x0, y1 - y0) * 1.22, 0.2, 0.22, 0.36), dim(oak, 0.8), [(x0 + x1) / 2, body + (y0 + y1) / 2, 0.06], [0, 0, Math.atan2(y1 - y0, x1 - x0)], 1, 0.16, dim(oak, 1.12))); } }
  } else if (style === "arched" || style === "portal" || style === "horseshoe" || style === "ogee") {
    const kind = style === "arched" ? "round" : style === "portal" ? "point" : style === "ogee" ? "ogee" : "horseshoe", head = crown(W, kind), body = H - Math.max(...head.map(p => p[1])) * 0.8, h = (x: number) => body + Math.max(0, ...head.slice(0, -1).map((p, i) => (x >= Math.min(p[0], head[i + 1][0]) && x <= Math.max(p[0], head[i + 1][0]) ? Math.min(p[1], head[i + 1][1]) : 0)));
    put(plate(W, body, head, 0.03, NIGHT, 0.1)); boards(W * 0.98, h, 0, 0.045); for (const q of [0.2, 0.62]) for (const s of [-1, 1]) bar(W * 0.4, 0.055, s * W * 0.27, H * q, 0.095, 0.03, iron); bar(0.03, body, 0, body / 2, 0.09, 0.03, iron);
    const stone = j.stone ?? j.frame, rings = style === "portal" ? 3 : 1; for (let i = 0; i < rings; i++) { const k = 1 + i * 0.22; surround(w, f, u, y, W * k, body, crown(W * k, kind), i % 2 ? dim(stone as THREE.ColorRepresentation, 0.88) : stone, 0.15, 0.09 + i * 0.07, true, j.band); }
  } else if (style === "panel" || style === "double") {
    const n = style === "double" ? 2 : 1, lw = W / n; for (let i = 0; i < n; i++) { const x = -W / 2 + (i + 0.5) * lw; put(part(block(lw * 0.97, H, 0.07, 0.06), dim(leaf as THREE.ColorRepresentation, 0.8), [x, H / 2, 0.03], [0, 0, 0], 1, 0.4, leaf)); for (const [q, ph] of [[0.17, 0.42], [0.52, 0.56], [0.84, 0.3]]) for (const s of n > 1 ? [0] : [-1, 1]) { put(part(block(n > 1 ? lw * 0.7 : lw * 0.36, ph, 0.04, 0.12), dim(leaf as THREE.ColorRepresentation, 0.62), [x + s * lw * 0.22, H * q, 0.065], [0, 0, 0], 1, 0.35, dim(leaf as THREE.ColorRepresentation, 0.95))); } put(part(ball(8, 6), "#e0b04a", [x + (n > 1 && i ? -1 : 1) * lw * 0.38, H * 0.46, 0.1], [0, 0, 0], 0.035, 0.8)); }
    if (j.transom) {
      bar(W + 0.1, 0.3, 0, H + 0.15, 0.057, 0.104, j.frame);
      if (j.transom === "carved") {
        for (let k = -2; k <= 2; k++) {
          const x = k * W * 0.19;
          bar(0.135, 0.135, x, H + 0.15, 0.112, 0.042, "#bc8553", Math.PI / 4);
          bar(0.07, 0.07, x, H + 0.15, 0.134, 0.027, j.frame, Math.PI / 4);
        }
        for (const e of [-1, 1]) {
          bar(0.045, H + 0.25, e * (W / 2 + 0.098), H / 2 + 0.125, 0.15, 0.03, "#c58b56");
          for (const row of [0.21, 0.53, 0.84]) for (const x of [0.13, 0.37])
            put(part(tube(0.5, 1, 7), "#c68c45", [e * x * W, H * row, 0.11], [Math.PI / 2, 0, 0], [0.038, 0.047, 0.038], 0.65));
        }
      } else bar(W + 0.15, 0.057, 0, H + 0.16, 0.115, 0.068, leaf);
    } else {
      w.glass(f.pin(part(block(W, 0.26, 0.03, 0.05), GLASS, [0, H + 0.17, 0.03], [0, 0, 0], 1, 0.8), u, y), true);
      for (let i = -2; i <= 2; i++) bar(0.024, 0.26, i * W * 0.2, H + 0.17, 0.05, 0.03);
    }
    const s = j.stone ?? j.frame; for (const k of [-1, 1]) put(part(block(0.17, H + 0.34, 0.16, 0.1), s, [k * (W / 2 + 0.1), H / 2 + 0.17, 0.06], [0, 0, 0], 1, 0.18)); put(part(block(W + 0.56, 0.15, 0.3, 0.16), s, [0, H + 0.4, 0.1], [0, 0, 0], 1, 0.18)); put(part(block(W + 0.4, 0.08, 0.2, 0.16), s, [0, H + 0.29, 0.07], [0, 0, 0], 1, 0.18));
  } else if (style === "paper") {
    const slats = w.r(39) < 0.29, nx = slats ? 12 : w.r(40) > 0.5 ? 6 : 8, ny = slats ? 3 : 7, base = slats ? 0.31 : 0.21;
    w.glass(f.pin(part(block(W, H, 0.03, 0.04), slats ? "#47322c" : "#ddbf89", [0, H / 2, 0.01], [0, 0, 0], 1, 0.12, slats ? "#98684b" : "#fff4d9"), u, y), true);
    for (let i = 0; i <= nx; i++) bar(i * 2 === nx ? 0.067 : slats ? 0.034 : 0.021, H, -W / 2 + (i / nx) * W, H / 2, 0.042, 0.03);
    for (let i = 1; i < ny; i++) bar(W, 0.024, 0, i * H / ny, 0.042, 0.03);
    for (const e of [-1, 1]) {
      const x = e * (W / 2 + 0.055);
      bar(0.11, H + 0.1, x, H / 2);
      bar(W * 0.48, H * base, e * W * 0.25, H * base / 2, 0.058, 0.03, leaf);
      bar(0.054, 0.16, e * 0.078, H * 0.44, 0.065, 0.035, iron);
      bar(0.019, 0.1, e * 0.078, H * 0.44, 0.086, 0.01, "#be8d50");
    }
    bar(W, 0.057, 0, H * base, 0.067);
    bar(W + 0.38, 0.14, 0, H + 0.06, 0.07, 0.16);
    bar(W + 0.46, 0.047, 0, H + 0.14, 0.09, 0.21, leaf);
    if (o.cloth) noren(w, f, u, y + H, W, o.cloth);
  } else if (style === "bronze") { put(part(block(W, H, 0.08, 0.05), "#6d5a34", [0, H / 2, 0.03], [0, 0, 0], 1, 0.6, "#a58a4c")); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) put(part(block(W * 0.36, H * 0.17, 0.05, 0.12), "#8a7340", [s * W * 0.23, H * (0.15 + i * 0.235), 0.075], [0, 0, 0], 1, 0.6)); for (const s of [-1, 1]) put(part(block(0.2, H + 0.1, 0.2, 0.1), j.stone ?? j.frame, [s * (W / 2 + 0.12), H / 2, 0.06], [0, 0, 0], 1, 0.18)); put(part(block(W + 0.7, 0.2, 0.3, 0.12), j.stone ?? j.frame, [0, H + 0.13, 0.08], [0, 0, 0], 1, 0.18)); }
  else if (style === "glass") { w.glass(f.pin(part(block(W, H, 0.03, 0.03), "#5f93ae", [0, H / 2, 0.02], [0, 0, 0], 1, 0.9, "#a9d3e4"), u, y), true); for (const x of [-W / 2, 0, W / 2]) bar(0.05, H, x, H / 2); bar(W + 0.06, 0.06, 0, H); bar(0.03, 0.3, 0.09, H * 0.48, 0.09, 0.03, "#e6e6e2"); }
  else { put(part(block(W, H, 0.05, 0.04), NIGHT, [0, H / 2, -0.01])); bar(0.14, H + 0.1, -W / 2 - 0.05, H / 2); bar(0.14, H + 0.1, W / 2 + 0.05, H / 2); bar(W + 0.5, 0.16, 0, H + 0.08, 0.06, 0.13); }
  if (o.lamp && style === "paper") {
    const side = u < f.long / 2 ? 1 : -1, x = side * (W / 2 + 0.35), h = H - 0.31, z = 0.33;
    w.lamps.push(f.at(u + x, y + h, z));
    bar(0.065, 0.07, x, h + 0.33, 0.215, 0.43);
    bar(0.02, 0.16, x, h + 0.25, z, 0.02, iron);
    const red = w.r(63) > 0.5;
    const g = turned([[0.085, -0.215], [0.134, -0.16], [0.147, -0.09], [0.15, 0], [0.147, 0.09], [0.134, 0.16], [0.085, 0.215]], 14);
    w.glass(f.pin(part(g, red ? "#bb321f" : "#e9a645", [x, h, z], [0, 0, 0], 1, 0.13, red ? "#ff7944" : "#ffebad"), u, y), true);
    for (const e of [-1, 1]) {
      put(part(tube(1, 1, 12), iron, [x, h + e * 0.216, z], [0, 0, 0], [0.096, 0.043, 0.096]));
      put(part(tube(1, 1, 14), "#884027", [x, h + e * 0.124, z], [0, 0, 0], [0.145, 0.018, 0.145]));
    }
  } else if (o.lamp) {
    const x = W / 2 + 0.42, h = H * 0.86;
    w.lamps.push(f.at(u + x, y + h + 0.04, 0.32));
    put(part(block(0.04, 0.04, 0.24, 0.2), iron, [x, h + 0.2, 0.12])); put(part(block(0.15, 0.05, 0.15, 0.2), iron, [x, h + 0.16, 0.22])); put(part(cone(4), iron, [x, h + 0.23, 0.22], [0, 0.78, 0], [0.12, 0.12, 0.12], 0.4)); w.glass(f.pin(part(block(0.12, 0.17, 0.12, 0.1), "#ffcf7a", [x, h + 0.04, 0.22], [0, 0, 0], 1, 0.6), u, y), true);
  }
}
/** A stack with its cap and pots. */
export function chimney(w: Works, x: number, y: number, z: number, H: number, kind: "brick" | "stone" | "plaster" | "mud", o: { W?: number; tone?: string; pots?: number } = {}) {
  const W = o.W ?? 0.56, D = W * 0.86, c = o.tone ?? { brick: "#a94b34", stone: "#a89a86", plaster: "#efe4cf", mud: "#b98a5e" }[kind], rows = Math.round(H / (kind === "brick" ? 0.15 : 0.24));
  if (kind === "plaster" || kind === "mud") w.box(W, H, D, x, y + H / 2, z, dim(c, 0.86), { top: c, round: kind === "mud" ? 0.4 : 0.1 });
  else if (kind === "stone") {
    // Field stone, wider at the foot and never quite plumb, with a lid on props to keep the rain out.
    const lean = (w.r(7, 52) - 0.5) * 0.09; w.box(W * 0.86, H, D * 0.86, x, y + H / 2, z, dim(c, 0.4));
    for (let i = 0; i < rows; i++) { const t = (i + 0.5) / rows, k = 1.2 - t * 0.26, cx = x + lean * t; for (let e = 0; e < 8; e++) { const a = ((e + (i % 2) * 0.5) / 8) * Math.PI * 2, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), q = 0.84 + w.r(i * 9 + e, 53) * 0.3; w.add(part(ball(6, 5), dim(c, (0.62 + w.r(i * 9 + e, 54) * 0.36) * 0.8), [cx + Math.cos(a) * sq * W * 0.42 * k, y + t * H, z + Math.sin(a) * sq * D * 0.42 * k], [0, a, 0], [0.145 * q, (H / rows) * 0.6, 0.15 * q], 0.16, dim(c, 0.9 + w.r(i * 9 + e, 55) * 0.24))); } }
    w.box(W * 1.3, 0.11, D * 1.34, x + lean, y + H + 0.03, z, dim(c, 0.8), { top: dim(c, 1.1), round: 0.4, rot: [0, 0.05, lean] }); for (const s of [-1, 1]) for (const k of [-1, 1]) w.box(0.13, 0.2, 0.13, x + lean + s * W * 0.36, y + H + 0.17, z + k * D * 0.36, dim(c, 0.76), { round: 0.4 }); w.box(W * 1.14, 0.1, D * 1.18, x + lean, y + H + 0.31, z, dim(c, 0.84), { top: dim(c, 1.14), round: 0.4, rot: [0.03, -0.06, 0.04] }); w.vent(x + lean, y + H + 0.42, z, H > 4.4); return;
  } else for (let i = 0; i < rows; i++) for (const s of [-1, 1]) for (const k of [-1, 1]) { const b = i % 2 ? 0.58 : 0.42, l = s > 0 ? b : 1 - b; w.box(W * l * 0.98, (H / rows) * 0.95, D * 0.49, x + (s > 0 ? W / 2 - (W * l) / 2 : -W / 2 + (W * l) / 2), y + ((i + 0.5) / rows) * H, z + k * D * 0.25, dim(c, 0.74 + w.r(i * 4 + s + k, 51) * 0.34), { round: 0.14 }); }
  w.box(W * 1.26, 0.12, D * 1.3, x, y + H + 0.03, z, dim(kind === "brick" ? "#d8c9ae" : c, 0.86), { top: kind === "brick" ? "#e6d9c0" : c }); w.box(W * 1.1, 0.08, D * 1.12, x, y + H + 0.12, z, c);
  for (let i = 0, n = o.pots ?? 2; i < n; i++) { const px = x + (n > 1 ? (i / (n - 1) - 0.5) * W * 0.52 : 0); w.rod(v(px, y + H + 0.14, z), v(px, y + H + 0.44, z), 0.105, "#c4683f", { end: 0.085, sides: 12, top: "#e08f5e" }); w.add(part(ring(0.26, 12), "#d8794c", [px, y + H + 0.43, z], [Math.PI / 2, 0, 0], 0.085, 0.3)); }
  w.vent(x, y + H + 0.5, z, H > 4.4);
}
/** Cloth stretched over a shop front, striped, with a scalloped hem. */
export function awning(w: Works, f: Face, u: number, y: number, W: number, D: number, a: string, b: string) {
  const fall = 0.42;
  for (const g of canopy(W, D, fall, a, b)) w.cloth(f.pin(g, u, y), (_, py) => Math.max(0, y - fall - py) * 3);
  w.rod(f.at(u - W / 2 - 0.04, y - fall - 0.03, D - 0.04), f.at(u + W / 2 + 0.04, y - fall - 0.03, D - 0.04), 0.035, "#68412d", { sides: 7 });
  for (const s of [-1, 1]) w.rod(f.at(u + (s * W) / 2, y - 0.75, 0.02), f.at(u + (s * W) / 2, y - fall, D), 0.022, "#5a4636", { sides: 6 });
}
/** Oak framing pegged over a panel wall. */
export function framing(w: Works, f: Face, wood: string, o: { bay?: number; brace?: "corner" | "cross" | "herring" | "none"; mid?: boolean; T?: number; head?: (u: number) => number; skip?: [number, number][]; /** Windows, which rails stop at and braces and posts keep clear of. */ glazed?: [number, number][]; /** Hewn from whole trees: thick, rounded, out of true, its braces grown to the curve. */ hewn?: boolean } = {}) {
  const T = o.T ?? (o.hewn ? 0.21 : 0.16), off = (k: number) => (o.hewn ? (w.r(k, 72) - 0.5) * 0.07 : 0),
    // Thick timber has to stop short of the slope of the roof.
    cap = o.hewn && !o.head ? 0.15 : 0, H = f.y1 - f.y0, n = Math.max(1, Math.round(f.long / (o.bay ?? 1.15))), post = (u0: number, y0: number, u1: number, y1: number, k = T) => w.beam(f.at(u0, y0, o.hewn ? 0.05 : 0.03), f.at(u1, y1, o.hewn ? 0.05 : 0.03), k, o.hewn ? 0.17 : 0.12, dim(wood, 0.86 + w.r(Math.round(u0 * 7 + y0 * 3), 71) * 0.26), f.n, { round: o.hewn ? 0.36 : 0.2 }), open = (u: number) => o.skip?.some(([a, b]) => u > a && u < b);
  const glass = (a: number, b: number) => o.glazed?.find(([c, d]) => a < d && b > c);
  post(0, f.y0 + T / 2, f.long, f.y0 + T / 2); post(0, f.y1 - T / 2 - cap, f.long, f.y1 - T / 2 - cap, T * 1.15);
  for (let i = 0; i <= n; i++) { const at = Math.min(f.long - T / 2, Math.max(T / 2, (i / n) * f.long)), g = i && i < n ? glass(at - T / 2, at + T / 2) : undefined, u = g ? (at - g[0] < g[1] - at ? g[0] - T / 2 : g[1] + T / 2) : at; if (!open(u)) post(u + off(i), f.y0, u - off(i + 20), f.y1 - cap); }
  // Door posts, for the rails to end on.
  if (o.hewn) for (const [a, b] of o.skip ?? []) for (const u of [a - T / 2, b + T / 2]) if (u > T && u < f.long - T) post(u, f.y0, u, f.y1 - cap);
  if (o.mid) for (let i = 0; i < n; i++) if (!open(((i + 0.5) / n) * f.long)) { const a = (i / n) * f.long, b = ((i + 1) / n) * f.long, g = glass(a, b), y = f.y0 + H * 0.5; if (!g) post(a, y, b, y, T * 0.8); else { const held = (u: number) => !open(u) && !glass(u - T / 2, u + T / 2); if (g[0] - a > 0.12 && held(a)) post(a, y, g[0], y, T * 0.8); if (b - g[1] > 0.12 && held(b)) post(g[1], y, b, y, T * 0.8); } }
  const bays = o.brace === "none" ? [] : o.brace === "herring" ? Array.from({ length: n }, (_, i) => i) : [0, n - 1];
  for (const i of bays) { const a = (i / n) * f.long + T, b = ((i + 1) / n) * f.long - T; if (open((a + b) / 2) || b - a < 0.4 || glass(a, b)) continue; if (o.brace === "cross") { post(a, f.y0 + T, b, f.y1 - T, T * 0.75); post(b, f.y0 + T, a, f.y1 - T, T * 0.75); } else if (o.brace === "herring") for (let k = 0; k < 3; k++) { const y = f.y0 + T + (k / 3) * (H - T * 2); post(a, y, b, y + H * 0.24, T * 0.6); } else if (o.hewn) { const n2 = 5, at = (t: number) => [i ? b - (b - a) * 0.86 * Math.sin(t * 1.45) ** 1.5 : a + (b - a) * 0.86 * Math.sin(t * 1.45) ** 1.5, f.y1 - T - t * (H - T * 2)]; for (let k = 0; k < n2; k++) { const p = at(k / n2), q = at((k + 1.12) / n2); post(p[0], p[1], q[0], q[1], T * 0.8); } } else post(i ? b : a, f.y1 - T, i ? a + (b - a) * 0.3 : b - (b - a) * 0.3, f.y0 + T, T * 0.75); }
  if (o.head) { const top = o.head(f.long / 2) - f.y1; if (top > 0.8) { const m = Math.max(2, Math.round(f.long / 1)); for (let i = 1; i < m; i++) { const u = (i / m) * f.long, h = o.head(u); if (h - f.y1 > 0.25) post(u, f.y1, u, h - 0.1, T * 0.85); } const q = 0.5, inset = (f.long / 2) * q; if (top > 1.3) post(inset + 0.1, f.y1 + top * q, f.long - inset - 0.1, f.y1 + top * q, T * 0.85); } }
}
