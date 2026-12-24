import { box, drum } from "../ship/things";
import { Raster } from "../ship/raster";
import type { FairSprite } from "./things";

const BRASS = ["#fff4b8", "#f0c860", "#c48e30", "#8a5c22", "#563818"];
const BRONZE = ["#e8c890", "#c49a58", "#96703a", "#6a4c28", "#44301c"];
const OAK = ["#d0a070", "#a87a4c", "#805a38", "#5c3e28", "#3c2a1e"];
const IRON = ["#8a96a4", "#5e6874", "#3e4650", "#2a3038", "#1a1e24"];
const STONE = ["#f4ead4", "#dccfb4", "#bdae92", "#948670", "#685e50"];
const ENAMEL = ["#ffffff", "#e4eaee", "#c0cad2", "#909ca8", "#606c78"];
const WATER = ["#b8e8ee", "#5aa8c0", "#2e6e90"];

/** A ring seen at a slant: an ellipse `rx` by `ry`, turned by `turn`, its far half drawn a tone darker. */
function ring(r: Raster, cx: number, cy: number, rx: number, ry: number, turn: number, ramp: readonly string[], half?: "far" | "near") {
  const n = Math.ceil(rx * 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, near = Math.sin(a) >= 0;
    if (half && (half === "near") !== near) continue;
    const x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    const px = cx + x * Math.cos(turn) - y * Math.sin(turn), py = cy + x * Math.sin(turn) + y * Math.cos(turn);
    const lit = -Math.cos(a + turn) * 0.7 - Math.sin(a + turn) * (near ? 0.5 : 1);
    r.fill(px, py, 2, 2, ramp[half === "far" ? 3 : lit > 0.45 ? 0 : lit > -0.2 ? 1 : 2]);
  }
}

/** A straight round tube from one point to another, lit along its upper side. */
function tube(r: Raster, x0: number, y0: number, x1: number, y1: number, t0: number, t1: number, ramp: readonly string[]) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5), nx = -(y1 - y0) / Math.hypot(x1 - x0, y1 - y0), ny = (x1 - x0) / Math.hypot(x1 - x0, y1 - y0);
  for (let i = 0; i <= n; i++) {
    const k = i / n, half = (t0 + (t1 - t0) * k) / 2;
    for (let d = -half; d <= half; d += 0.5) r.set(x0 + (x1 - x0) * k + nx * d, y0 + (y1 - y0) * k + ny * d, ramp[d < -half * 0.55 ? 0 : d < half * 0.05 ? 1 : d < half * 0.6 ? 2 : 3]);
  }
}

const line = (r: Raster, x0: number, y0: number, x1: number, y1: number, c: string) => {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) r.set(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
};

/** What an observatory measures the sky with, by the look of the station's model for its place and date. Four cells wide, two deep. */
export function paintSkyInstrument(look: string): FairSprite {
  const X = 8, Y = 58, W = 64, H = 32, cx = X + W / 2, foot = Y + H - 6;
  const r = new Raster(W + 16, Y + H + 10);
  const glow: { x: number; y: number }[] = [];
  r.shadow(cx, foot + 2, W / 2 - 3, 8, 0.28);
  if (look === "parliament") {
    // A brass refractor on a masonry pier, its setting circle at the pivot, an observer's steps beside it.
    box(r, cx - 11, foot - 20, 22, 8, 14, STONE, STONE);
    r.fill(cx - 11, foot - 6, 22, 1, STONE[4]);
    drum(r, cx, foot - 18, 4, 2, 14, IRON);
    tube(r, cx + 3, foot - 32, cx - 9, foot - 22, 3, 3, IRON);
    drum(r, cx - 11, foot - 18, 4, 2, 6, IRON);
    tube(r, cx - 20, foot - 24, cx + 25, foot - 71, 7, 10, BRASS);
    tube(r, cx + 24, foot - 70, cx + 28, foot - 74, 13, 13, BRASS);
    tube(r, cx - 24, foot - 20, cx - 20, foot - 24, 4, 4, IRON);
    line(r, cx - 14, foot - 36, cx + 6, foot - 57, BRASS[3]); line(r, cx - 14, foot - 37, cx + 6, foot - 58, BRASS[1]);
    ring(r, cx + 1, foot - 34, 9, 9, 0, BRASS); r.fill(cx, foot - 35, 3, 3, BRASS[3]);
    for (let k = 0; k < 3; k++) box(r, X + 2 + k * 5, foot - 6 - k * 5, 15 - k * 5, 4, 3 + k * 0, OAK, OAK);
    r.fill(X + 2, foot + 1, 15, 2, OAK[3]);
  } else if (look === "digital") {
    // A white reflector in a fork mount, and the desk that drives it.
    drum(r, cx + 6, foot - 1, 19, 6, 7, ENAMEL);
    box(r, cx - 9, foot - 34, 5, 3, 24, ENAMEL, ENAMEL); box(r, cx + 17, foot - 34, 5, 3, 24, ENAMEL, ENAMEL);
    tube(r, cx + 1, foot - 14, cx + 13, foot - 66, 22, 22, ENAMEL);
    tube(r, cx + 12, foot - 64, cx + 13.5, foot - 69, 24, 24, IRON);
    line(r, cx - 5, foot - 41, cx + 17, foot - 36, "#3a6ea8"); line(r, cx - 5, foot - 40, cx + 17, foot - 35, "#3a6ea8");
    box(r, X, foot - 8, 20, 5, 9, IRON, IRON);
    r.fill(X + 3, foot - 20, 13, 10, IRON[3]); r.fill(X + 4, foot - 19, 11, 7, "#12324a");
    for (const [x, y] of [[6, 17], [10, 15], [12, 18], [8, 14]]) r.set(X + x, foot - y, "#d8f4ff");
    glow.push({ x: X + 9, y: foot - 16 });
  } else if (look === "chancery") {
    // A great wooden quadrant faced with a graduated brass limb, its plumb line hanging true.
    box(r, cx - 26, foot - 5, 52, 5, 5, OAK, OAK);
    r.fill(cx - 3, foot - 24, 6, 20, OAK[2]); r.fill(cx - 3, foot - 24, 1, 20, OAK[1]); r.fill(cx + 2, foot - 24, 1, 20, OAK[3]);
    const ax = cx - 22, ay = foot - 62, R = 46;
    for (let y = 0; y <= R; y++) for (let x = 0; x <= R; x++) {
      const d = Math.hypot(x, y);
      if (d > R) continue;
      const edge = x < 4 || y < 4, limb = d > R - 7;
      if (!edge && !limb && Math.abs(x - y) > 2.5) continue;
      const deg = (Math.atan2(y, x) * 180) / Math.PI;
      r.set(ax + x, ay + y, limb ? (d > R - 3 && Math.round(deg) % 6 < 1 ? BRASS[4] : d < R - 5.5 ? BRASS[3] : x + y < R * 1.25 ? BRASS[1] : BRASS[2]) : x < 1 || y < 1 ? OAK[0] : (x < 4 ? x : y) > 2 && edge ? OAK[3] : OAK[1]);
    }
    // The sighting bar along the upper edge, a pinhole vane at each end.
    for (const x of [2, R - 6]) { r.fill(ax + x, ay - 5, 4, 5, BRASS[1]); r.set(ax + x + 1, ay - 3, BRASS[4]); }
    line(r, ax + 1, ay + 2, ax + 15, ay + 52, "#f4ead4"); drum(r, ax + 15, ay + 56, 2, 1, 4, BRASS);
  } else if (look === "papyrus") {
    // A water clock with its marked inner face, and a plumb line hung from a sighting bar over a stone slab.
    box(r, X + 2, foot - 10, W - 4, 9, 6, STONE, STONE);
    line(r, X + 6, foot - 6, X + W - 6, foot - 6, STONE[3]);
    for (let y = 0; y < 26; y++) {
      const half = Math.round(8 + y * -0.16 + (25 - y) * 0.16);
      for (let x = -half; x <= half; x++) r.set(X + 17 + x, foot - 33 + y, STONE[x < -half * 0.5 ? 0 : x < half * 0.2 ? 1 : x < half * 0.7 ? 2 : 3]);
    }
    for (let y = -3; y <= 3; y++) for (let x = -11; x <= 11; x++) { const d = (x / 11) ** 2 + (y / 3.4) ** 2; if (d <= 1) r.set(X + 17 + x, foot - 33 + y, d > 0.68 ? STONE[y < 0 ? 0 : 1] : WATER[y < 0 ? 2 : 1]); }
    r.fill(X + 13, foot - 34, 3, 1, WATER[0]);
    r.fill(X + 16, foot - 10, 2, 2, STONE[4]); for (let k = 0; k < 4; k += 2) r.set(X + 16, foot - 8 + k, WATER[0]);
    for (let k = 0; k < 5; k++) r.fill(X + 10 + (k % 2), foot - 26 + k * 3, 4, 1, "#3c6a8a");
    for (const x of [cx + 6, cx + 24]) { r.fill(x, foot - 46, 3, 42, OAK[2]); r.fill(x, foot - 46, 1, 42, OAK[1]); }
    r.fill(cx + 2, foot - 49, 30, 4, OAK[1]); r.fill(cx + 2, foot - 49, 30, 1, OAK[0]); r.fill(cx + 2, foot - 46, 30, 1, OAK[3]);
    line(r, cx + 16, foot - 45, cx + 16, foot - 14, "#fff6dc"); drum(r, cx + 16, foot - 10, 2, 1, 5, BRONZE);
  } else if (look === "sticks") {
    // Crossed staves on a carved block, and a bowl of dark water to watch a star in.
    box(r, cx - 24, foot - 14, 48, 10, 12, STONE, STONE);
    for (let x = cx - 21; x < cx + 20; x += 8) { r.fill(x, foot, 5, 1, "#a8483a"); r.fill(x, foot, 1, 5, "#a8483a"); r.fill(x + 2, foot + 2, 3, 3, "#a8483a"); }
    tube(r, cx - 14, foot - 10, cx + 9, foot - 60, 4, 3, OAK); tube(r, cx + 14, foot - 10, cx - 9, foot - 60, 4, 3, OAK);
    r.fill(cx - 3, foot - 38, 7, 4, "#c8a868"); r.fill(cx - 3, foot - 37, 7, 1, "#8a6a3c");
    for (let y = -4; y <= 4; y++) for (let x = -9; x <= 9; x++) { const d = (x / 9) ** 2 + (y / 4) ** 2; if (d <= 1) r.set(cx + 20 + x * 0.8, foot - 10 + y, d > 0.62 ? "#b0583e" : "#1c2434"); }
    r.set(cx + 19, foot - 11, "#eef4ff");
  } else {
    // An armillary sphere: meridian, horizon, equator and the slanted path of the Sun about a pole axis.
    const cy = foot - 42, R = 25, axis = -0.62;
    box(r, cx - 20, foot - 7, 40, 7, 6, BRONZE, BRONZE);
    for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const k = i / 21; r.fill(cx + s * (17 + Math.sin(k * Math.PI) * 7) - 1, foot - 8 - i * 1.3, 3, 2, BRONZE[s < 0 ? 1 : 2]); }
    r.fill(cx - 2, foot - 16, 4, 10, BRONZE[2]);
    ring(r, cx, cy, R + 1, 7, 0, BRONZE, "far");
    ring(r, cx, cy, R - 3, 8, axis + Math.PI / 2, BRASS, "far"); ring(r, cx, cy, R - 4, 9, axis + Math.PI / 2 - 0.41, BRASS, "far");
    line(r, cx - Math.cos(axis) * (R + 5), cy - Math.sin(axis) * (R + 5), cx + Math.cos(axis) * (R + 5), cy + Math.sin(axis) * (R + 5), BRONZE[3]);
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 18) r.set(cx + x, cy + y, x + y < -2 ? "#9ec8b0" : x + y < 3 ? "#5c9484" : "#386458");
    ring(r, cx, cy, R - 3, 8, axis + Math.PI / 2, BRASS, "near"); ring(r, cx, cy, R - 4, 9, axis + Math.PI / 2 - 0.41, BRASS, "near");
    ring(r, cx, cy, R, R, 0, BRONZE);
    ring(r, cx, cy, R + 1, 7, 0, BRONZE, "near");
  }
  r.finish();
  return { r, ox: X, oy: Y, ...(glow.length && { glow }) };
}
