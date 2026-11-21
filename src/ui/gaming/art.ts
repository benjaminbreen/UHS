import type { Side } from "../../core/games/knucklebones";
import { cellOf, type UrSide } from "../../core/games/ur";

const INK = "#2a1d14";
const BONE = { hi: "#fbf2dc", base: "#e6d5b0", shade: "#bb9f74", dark: "#7e6040" };

export const BONE_W = 18;
export const BONE_H = 12;
const bones = new Map<Side, HTMLCanvasElement>();

/** A sheep's astragalus seen lying on one of its four sides. */
export function boneCanvas(side: Side): HTMLCanvasElement {
  const hit = bones.get(side);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = BONE_W;
  c.height = BONE_H;
  const ctx = c.getContext("2d")!;
  const broad = side === 3 || side === 4;
  const rx = 8.4;
  const half = (dx: number) => (broad ? 5.2 : 3.4) * (1 - (broad ? 0.22 : 0.14) * Math.exp(-(dx * dx) / 8));
  const inside = (x: number, y: number) => {
    const dx = x - (BONE_W - 1) / 2;
    const dy = y - (BONE_H - 1) / 2;
    return (dx / rx) ** 2 + (dy / half(dx)) ** 2 <= 1;
  };
  for (let y = 0; y < BONE_H; y++)
    for (let x = 0; x < BONE_W; x++) {
      if (!inside(x, y)) continue;
      const dx = x - (BONE_W - 1) / 2;
      const dy = y - (BONE_H - 1) / 2;
      const ry = half(dx);
      let color = dy < -ry * 0.4 && dx < 3 ? BONE.hi : dy > ry * 0.35 ? BONE.shade : BONE.base;
      if (side === 3 && Math.abs(dx) < 1.5 && Math.abs(dy + 0.5) < 1.2) color = BONE.hi;
      if (side === 4 && (dx / 3.4) ** 2 + (dy / 1.8) ** 2 <= 1) color = (dx / 2) ** 2 + (dy / 1) ** 2 <= 1 ? BONE.dark : BONE.shade;
      if (side === 6 && Math.abs(dx) < 5 && Math.abs(dy - dx * 0.4) < 0.7) color = BONE.dark;
      if (side === 1 && dx > 4.5 && Math.abs(dy) < 0.8) color = INK;
      if (side === 1 && dx < -2 && dx > -5 && Math.abs(dy) < 0.6) color = BONE.shade;
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) color = INK;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  bones.set(side, c);
  return c;
}

const C = 16;
const F = 3;
export const BOARD_W = 8 * C + F * 2;
export const BOARD_H = 3 * C + F * 2;
const SHELL = "#e8dec4";
const SHELL_SHADE = "#c9bc9b";
const LAPIS = "#2d4f9a";
const LAPIS_HI = "#5677c4";
const RED = "#b0452f";
const BITUMEN = "#1d1612";

type Pattern = "rosette" | "eyes" | "five" | "grid";
// After the British Museum board from the Royal Cemetery: rosettes at the outer corners, the
// middle of the shared row and the near end of the bridge.
const OUTER: (Pattern | undefined)[] = ["rosette", "eyes", "five", "eyes", undefined, undefined, "rosette", "five"];
const MIDDLE: Pattern[] = ["five", "grid", "eyes", "rosette", "five", "grid", "eyes", "five"];
export const exists = (row: number, col: number) => row === 1 || (col !== 4 && col !== 5);

function dot(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++)
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) {
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
}

function cell(ctx: CanvasRenderingContext2D, x0: number, y0: number, pattern: Pattern) {
  ctx.fillStyle = BITUMEN;
  ctx.fillRect(x0, y0, C, C);
  ctx.fillStyle = SHELL;
  ctx.fillRect(x0 + 1, y0 + 1, C - 2, C - 2);
  ctx.fillStyle = SHELL_SHADE;
  ctx.fillRect(x0 + 1, y0 + C - 2, C - 2, 1);
  ctx.fillRect(x0 + C - 2, y0 + 1, 1, C - 2);
  const cx = x0 + C / 2;
  const cy = y0 + C / 2;
  if (pattern === "rosette") {
    for (let y = y0 + 1; y < y0 + C - 1; y++)
      for (let x = x0 + 1; x < x0 + C - 1; x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const r = Math.hypot(dx, dy);
        const petal = Math.cos(8 * Math.atan2(dy, dx)) > 0.2;
        const color = r < 1.8 ? RED : r < 5.6 && petal ? (r < 3.4 ? LAPIS_HI : LAPIS) : r > 6.2 && r < 7 ? RED : undefined;
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
  } else if (pattern === "eyes") {
    for (const [ox, oy] of [[-3.5, -3.5], [3.5, -3.5], [-3.5, 3.5], [3.5, 3.5]]) {
      dot(ctx, cx + ox, cy + oy, 2.6, LAPIS);
      dot(ctx, cx + ox, cy + oy, 1.6, SHELL);
      dot(ctx, cx + ox, cy + oy, 0.8, RED);
    }
  } else if (pattern === "five") {
    for (const [ox, oy] of [[-4, -4], [4, -4], [0, 0], [-4, 4], [4, 4]]) {
      dot(ctx, cx + ox, cy + oy, 2, LAPIS);
      dot(ctx, cx + ox, cy + oy, 0.8, RED);
    }
  } else {
    for (const oy of [-4, 0, 4]) for (const ox of [-4, 0, 4]) dot(ctx, cx + ox, cy + oy, 1.2, (ox + oy) % 8 ? LAPIS : RED);
  }
}

let board: HTMLCanvasElement | undefined;
export function boardCanvas(): HTMLCanvasElement {
  if (board) return board;
  board = document.createElement("canvas");
  board.width = BOARD_W;
  board.height = BOARD_H;
  const ctx = board.getContext("2d")!;
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 8; col++) {
      if (!exists(row, col)) continue;
      ctx.fillStyle = BITUMEN;
      ctx.fillRect(col * C, row * C, C + F * 2, C + F * 2);
    }
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 8; col++) {
      const pattern = row === 1 ? MIDDLE[col] : OUTER[col];
      if (pattern) cell(ctx, F + col * C, F + row * C, pattern);
    }
  return board;
}

export const PIECE = 13;
const pieces = new Map<UrSide, HTMLCanvasElement>();
/** White shell inlaid with lapis for the near side, black shale with shell dots for the far. */
export function pieceCanvas(side: UrSide): HTMLCanvasElement {
  const hit = pieces.get(side);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = PIECE;
  const ctx = c.getContext("2d")!;
  const m = PIECE / 2;
  dot(ctx, m, m + 0.5, 6.3, INK);
  dot(ctx, m, m, 5.4, side === 0 ? "#f3ecda" : "#3a302a");
  dot(ctx, m - 1, m - 1, 3, side === 0 ? "#fffaf0" : "#4b3f37");
  const pip = side === 0 ? LAPIS : "#e0d4b4";
  for (const [ox, oy] of [[-2.5, -2.5], [2.5, -2.5], [0, 0], [-2.5, 2.5], [2.5, 2.5]]) dot(ctx, m + ox, m + oy, 0.9, pip);
  pieces.set(side, c);
  return c;
}

export function cellBox(side: UrSide, pos: number) {
  const at = cellOf(side, pos);
  return at && { x: F + at.col * C, y: F + at.row * C, size: C };
}
export function cellAt(px: number, py: number) {
  const col = Math.floor((px - F) / C);
  const row = Math.floor((py - F) / C);
  return row >= 0 && row < 3 && col >= 0 && col < 8 && exists(row, col) ? { row, col } : undefined;
}

export const DIE = 12;
const dice = new Map<boolean, HTMLCanvasElement>();
/** A tetrahedral die seen from above, its tip marked or plain. */
export function dieCanvas(marked: boolean): HTMLCanvasElement {
  const hit = dice.get(marked);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = DIE;
  const ctx = c.getContext("2d")!;
  for (let y = 1; y < DIE; y++) {
    const half = (y / (DIE - 1)) * (DIE / 2 - 0.5);
    for (let x = 0; x < DIE; x++) {
      const dx = Math.abs(x + 0.5 - DIE / 2);
      if (dx > half) continue;
      const edge = dx > half - 1 || y === DIE - 1;
      ctx.fillStyle = edge ? INK : x + 0.5 < DIE / 2 ? "#4a3a2e" : "#33281f";
      ctx.fillRect(x, y, 1, 1);
    }
  }
  if (marked) dot(ctx, DIE / 2, 4.5, 1.4, "#f3ecda");
  dice.set(marked, c);
  return c;
}

const IVORY = { hi: "#fffaf0", base: "#efe6cf", shade: "#c9bc9b" };
export const PIP_DIE = 13;
const PIP_SPOTS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
const pipDice = new Map<number, HTMLCanvasElement>();
/** A bone die from above; the ace is red, as on Japanese and many European dice. */
export function pipDieCanvas(n: number): HTMLCanvasElement {
  const hit = pipDice.get(n);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = PIP_DIE;
  const ctx = c.getContext("2d")!;
  const S = PIP_DIE;
  ctx.fillStyle = INK;
  ctx.fillRect(1, 0, S - 2, S);
  ctx.fillRect(0, 1, S, S - 2);
  ctx.fillStyle = IVORY.base;
  ctx.fillRect(1, 1, S - 2, S - 2);
  ctx.fillStyle = IVORY.hi;
  ctx.fillRect(1, 1, S - 3, 1);
  ctx.fillRect(1, 1, 1, S - 3);
  ctx.fillStyle = IVORY.shade;
  ctx.fillRect(2, S - 2, S - 3, 1);
  ctx.fillRect(S - 2, 2, 1, S - 3);
  for (const [dx, dy] of PIP_SPOTS[n]) {
    const x = Math.round(S / 2 - 1 + dx * 3.2), y = Math.round(S / 2 - 1 + dy * 3.2);
    ctx.fillStyle = n === 1 ? RED : INK;
    ctx.fillRect(x, y, 2, 2);
    if (n === 1) ctx.fillRect(x - 1, y, 4, 2), ctx.fillRect(x, y - 1, 2, 4);
  }
  pipDice.set(n, c);
  return c;
}

let cup: HTMLCanvasElement | undefined;
/** The chō-han dealer's cup, woven cane, turned down over the dice. */
export function cupCanvas(): HTMLCanvasElement {
  if (cup) return cup;
  cup = document.createElement("canvas");
  cup.width = 22;
  cup.height = 18;
  const ctx = cup.getContext("2d")!;
  for (let y = 0; y < 18; y++)
    for (let x = 0; x < 22; x++) {
      const dx = (x + 0.5 - 11) / 10.5, dy = (y + 0.5 - 17) / 16.5;
      if (dx * dx + dy * dy > 1 || y > 16) continue;
      const edge = (Math.abs(dx) + 0.1) ** 2 + (dy - 0.06) ** 2 > 1 || y === 16;
      const weave = (x + (y >> 1) * 2) % 4 < 2;
      ctx.fillStyle = edge ? INK : y < 4 ? "#c99a5a" : x > 15 ? (weave ? "#7a5228" : "#6a4520") : weave ? "#a8763e" : "#8e6130";
      ctx.fillRect(x, y, 1, 1);
    }
  ctx.fillStyle = "#4a2f16";
  ctx.fillRect(2, 14, 18, 1);
  return cup;
}

export const MAN = 9;
const men = new Map<number, HTMLCanvasElement>();
/** A tables man: pale boxwood for the near side, dark for the far. */
export function manCanvas(side: number): HTMLCanvasElement {
  const hit = men.get(side);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = MAN;
  const ctx = c.getContext("2d")!;
  const m = MAN / 2;
  dot(ctx, m, m, 4.6, INK);
  dot(ctx, m, m, 3.7, side === 0 ? "#e9d9b4" : "#4a2a22");
  dot(ctx, m - 0.6, m - 0.6, 2.2, side === 0 ? "#fbf0d6" : "#6b3c2e");
  dot(ctx, m, m, 0.9, side === 0 ? "#c9b48a" : "#2e1a15");
  men.set(side, c);
  return c;
}

/** Board geometry for tables: two quarters either side of the bar, a tray for men borne off at the right. */
export const T = { F: 4, PW: 11, BAR: 10, TRAY: 14, H: 56, GAP: 8 };
export const TABLES_W = T.F * 2 + T.PW * 12 + T.BAR + T.TRAY;
export const TABLES_H = T.F * 2 + T.H * 2 + T.GAP;
/** Board index 0–11 runs along the bottom from the right; 12–23 along the top from the left. */
export function pointX(i: number) {
  const c = i < 12 ? 11 - i : i - 12;
  return T.F + c * T.PW + (c >= 6 ? T.BAR : 0);
}
export const barX = T.F + 6 * T.PW;
export const trayX = T.F + 12 * T.PW + T.BAR + 2;

let tablesBoard: HTMLCanvasElement | undefined;
export function tablesCanvas(): HTMLCanvasElement {
  if (tablesBoard) return tablesBoard;
  const c = (tablesBoard = document.createElement("canvas"));
  c.width = TABLES_W;
  c.height = TABLES_H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3a2414";
  ctx.fillRect(0, 0, TABLES_W, TABLES_H);
  ctx.fillStyle = "#6b4427";
  ctx.fillRect(1, 1, TABLES_W - 2, TABLES_H - 2);
  ctx.fillStyle = "#d9c49a";
  ctx.fillRect(T.F, T.F, 12 * T.PW + T.BAR, TABLES_H - T.F * 2);
  ctx.fillStyle = "#6b4427";
  ctx.fillRect(barX, 1, T.BAR, TABLES_H - 2);
  ctx.fillStyle = "#4e301a";
  ctx.fillRect(barX + T.BAR / 2 - 1, 1, 2, TABLES_H - 2);
  ctx.fillStyle = "#2a1a0e";
  ctx.fillRect(trayX, T.F, T.TRAY - 4, TABLES_H - T.F * 2);
  for (let i = 0; i < 24; i++) {
    const x0 = pointX(i), top = i >= 12;
    const color = i % 2 ? "#7c2f22" : "#2f4a3a";
    for (let r = 0; r < T.H - 6; r++) {
      const half = ((T.PW - 1) / 2) * (1 - r / (T.H - 6));
      if (half < 0.9) break;
      const y = top ? T.F + r : TABLES_H - T.F - 1 - r;
      for (let x = 0; x < T.PW; x++) {
        const d = Math.abs(x - (T.PW - 1) / 2);
        if (d > half) continue;
        ctx.fillStyle = d > half - 1 ? INK : color;
        ctx.fillRect(x0 + x, y, 1, 1);
      }
    }
  }
  return c;
}

const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001001001001", "111101111101111", "111101111001111"];
/** A number in a 3×5 pixel hand, cream on ink. */
export function digits(ctx: CanvasRenderingContext2D, n: number, x: number, y: number) {
  const s = String(n);
  ctx.fillStyle = INK;
  ctx.fillRect(x - 1, y - 1, s.length * 4 + 1, 7);
  ctx.fillStyle = "#fbf2dc";
  [...s].forEach((d, k) => [...DIGITS[+d]].forEach((on, i) => on === "1" && ctx.fillRect(x + k * 4 + (i % 3), y + Math.floor(i / 3), 1, 1)));
}

const seedPiles = new Map<number, HTMLCanvasElement>();
/** Grey nicker seeds heaped in a pit; past twenty the heap stops growing. */
export function seedsCanvas(n: number, size = 22): HTMLCanvasElement {
  const key = Math.min(n, 20) * 100 + size;
  const hit = seedPiles.get(key);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  for (let k = 0; k < Math.min(n, 20); k++) {
    // A sunflower spiral keeps the heap round and the seeds apart.
    const r = 2.1 * Math.sqrt(k + 0.5), a = k * 2.39996;
    const x = Math.round(size / 2 - 2 + r * Math.cos(a)), y = Math.round(size / 2 - 1 + r * Math.sin(a) * 0.85);
    ctx.fillStyle = INK;
    ctx.fillRect(x, y, 4, 3);
    ctx.fillStyle = k % 3 ? "#8d8a7c" : "#a5a291";
    ctx.fillRect(x, y, 3, 2);
    ctx.fillStyle = "#c9c6b4";
    ctx.fillRect(x, y, 1, 1);
  }
  seedPiles.set(key, c);
  return c;
}
