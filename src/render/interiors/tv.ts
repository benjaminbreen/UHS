import type { TvVisual } from "../../content/interiors/television";
import { hash, mix, scale } from "./room";

type Put = (x: number, y: number, c: number) => void;
const SKIN = 0xf0c8a0, HAIR = 0x2a1e18, WHITE = 0xf4f4f0;

/** One frame of a television programme in `(sx, sy, sw, sh)`, a dozen pixels
 * high: each is a few moving shapes that read at that size. Returns the colour
 * the screen throws into the room. */
export function paintTv(put: Put, visual: TvVisual, t: number, sx: number, sy: number, sw: number, sh: number, seed: number, colour: boolean): number {
  const W = sw, H = sh, mono = !colour || visual === "moon";
  const grey = (c: number) => {
    const l = (((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) | 0;
    return (Math.min(255, l * 0.96) << 16) | (l << 8) | Math.min(255, (l * 1.04) | 0);
  };
  const px = (x: number, y: number, c: number) => {
    x = Math.floor(x), y = Math.floor(y);
    if (x >= 0 && y >= 0 && x < W && y < H) put(sx + x, sy + y, mono ? grey(c) : c);
  };
  const rect = (x: number, y: number, w: number, h: number, c: number) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, c);
  };
  const disc = (cx: number, cy: number, r: number, c: number) => {
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r) px(cx + i, cy + j, c);
  };
  const sky = (top: number, bot: number, rows = H) => {
    for (let j = 0; j < rows; j++) rect(0, j, W, 1, mix(top, bot, j / Math.max(1, rows - 1)));
  };
  // Someone seen small: a head, a body, legs.
  const small = (x: number, foot: number, body: number, legs = body, head = SKIN) => (px(x, foot - 2, head), px(x, foot - 1, body), px(x, foot, legs));
  // Someone seen closer: hair, a face two wide, a body, two legs that step when `step` is set.
  const person = (x: number, foot: number, body: number, hair = HAIR, legs = body, step = false) => {
    rect(x, foot - 5, 2, 1, hair);
    rect(x, foot - 4, 2, 1, SKIN);
    rect(x, foot - 3, 2, 2, body);
    px(x - (step ? 1 : 0), foot - 1, legs), px(x + 1, foot - 1, legs);
    px(x, foot, legs), px(x + 1 + (step ? 1 : 0), foot, legs);
  };
  const beat = (hz: number) => Math.floor(t * hz) % 2 === 0;
  const floorY = H - 2;

  switch (visual) {
    case "news": {
      sky(0x1c3468, 0x2e5ca4);
      for (let k = 0; k < 6; k++) rect(W * 0.5 + hash(k, 1, 9) * W * 0.45, 1 + hash(k, 2, 9) * H * 0.4, 2, 1, 0x4a7cc0);
      // The picture beside the newsreader changes with the story.
      const story = [0xd8a048, 0x58a868, 0xc85848, 0x8890c8][Math.floor(t / 3) % 4];
      rect(W - 6, 1, 5, 4, WHITE), rect(W - 5, 2, 3, 2, story);
      const x = Math.floor(W * 0.3);
      rect(x, 2, 3, 1, HAIR), rect(x, 3, 3, 2, SKIN);
      if (beat(5)) px(x + 1, 4, 0xb06050);
      rect(x - 2, 5, 7, H - 7, 0x30343c), rect(x + 1, 5, 1, 2, WHITE), px(x + 1, 6, 0xc82a2a);
      rect(0, H - 3, W, 1, 0x8a5a34);
      rect(0, H - 2, W, 2, 0xb82424);
      for (let i = 0; i < W; i++) if ((i + Math.floor(t * 5)) % 5 < 3) px(i, H - 1, WHITE);
      return 0x8aa8e0;
    }
    case "weather": {
      rect(0, 0, W, H, 0x2a68b0);
      for (let j = 1; j < H - 1; j++)
        for (let i = 4; i < W - 1; i++) {
          const dx = (i - W * 0.58) / (W * 0.36), dy = (j - H * 0.5) / (H * 0.42);
          if (dx * dx + dy * dy + hash(i >> 1, j >> 1, 5) * 0.5 < 1) px(i, j, (i + j) % 5 ? 0x4a9a4a : 0x6ab45a);
        }
      const sun = 5 + ((t * 0.6) % (W - 6));
      disc(sun, 2, 1, 0xffe050);
      const cloud = W - 3 - ((t * 0.9) % (W - 5));
      rect(cloud, H - 5, 4, 1, WHITE), rect(cloud + 1, H - 6, 2, 1, WHITE);
      if (beat(2)) px(cloud + 1, H - 3, 0xa8d8ff);
      person(1, floorY, 0x8a3a5a);
      px(3, floorY - (beat(1) ? 3 : 2), SKIN);
      return 0x8ab8e8;
    }
    case "football": {
      for (let i = 0; i < W; i++) rect(i, 0, 1, H, Math.floor(i / 3) % 2 ? 0x3a8a3a : 0x449a44);
      rect(W >> 1, 0, 1, H, 0xd8f0d8);
      for (const [dx, dy] of [[-2, 0], [2, 0], [-1, -2], [1, -2], [-1, 2], [1, 2]]) px((W >> 1) + dx, (H >> 1) + dy, 0xd8f0d8);
      const bx = W / 2 + Math.sin(t * 0.9) * W * 0.4, by = H / 2 + Math.sin(t * 1.7) * H * 0.3;
      for (let k = 0; k < 6; k++) {
        const hx = W * (0.15 + 0.14 * k), hy = H * (0.3 + 0.4 * hash(k, 3, 2));
        small(hx + (bx - hx) * 0.25 + Math.sin(t * 2 + k), hy + (by - hy) * 0.3 + 1, k % 2 ? 0xd83030 : 0x3050d8, WHITE);
      }
      px(bx, by, WHITE);
      rect(1, 1, 5, 2, 0x18181c), px(2, 1, WHITE), px(4, 1, WHITE);
      return 0x8ad08a;
    }
    case "cricket": {
      // Side on: the bowler runs in from the left, the batsman stands at the stumps on the right.
      rect(0, 0, W, H, 0x4a9a48), rect(0, 0, W, 2, 0x2a3a4a);
      for (let i = 0; i < W; i += 2) px(i, 1, [0xc8a890, 0xe8e0d0, 0x8a7068][(i >> 1) % 3]);
      rect(0, 2, W, 1, WHITE);
      rect(2, H - 2, W - 4, 1, 0xd8c088);
      const ph = (t * 0.45) % 1, bat = W - 5, from = W * 0.3;
      rect(W - 3, H - 4, 1, 2, WHITE);
      person(Math.min(from, ph * 3 * from) - 1, H - 2, WHITE, HAIR, WHITE, ph < 0.33 && beat(8));
      person(bat, H - 2, WHITE, 0x2848a8);
      const hit = ph > 0.58;
      px(bat - 1, H - (hit ? 6 : 3), 0xc8a060), px(bat - (hit ? 1 : 2), H - (hit ? 5 : 2), 0xc8a060);
      if (ph > 0.33 && !hit) px(from + ((ph - 0.33) / 0.25) * (bat - 2 - from), H - 4, 0xc82828);
      if (hit) px(bat - 2 - (ph - 0.58) * W * 1.6, H - 5 - Math.sin(((ph - 0.58) / 0.42) * Math.PI) * (H - 6), 0xc82828);
      return 0x9ad890;
    }
    case "sumo": {
      rect(0, 0, W, H, 0x2a2030);
      for (let i = 0; i < W; i += 2) px(i + (hash(i, 1, 3) > 0.5 ? 1 : 0), 1 + hash(i, 2, 3) * 2, [0x8a7a70, 0xc8a890, 0x5a4a50][i % 3]);
      for (let j = Math.floor(H * 0.4); j < H; j++)
        for (let i = 0; i < W; i++) {
          const dx = (i - W / 2) / (W * 0.48), dy = (j - H * 0.75) / (H * 0.36), q = dx * dx + dy * dy;
          if (q < 1) px(i, j, q > 0.8 ? 0xa88848 : 0xdcc088);
        }
      const push = Math.sin(t * 1.3) * 2 + Math.sin(t * 5) * 0.4, cx = W / 2 + push, foot = Math.floor(H * 0.8);
      small(W / 2, Math.floor(H * 0.48), 0x7a3a9a, 0xe8e0d0);
      for (const side of [-1, 1]) {
        const x = Math.floor(cx + side * 2 - (side < 0 ? 2 : 0));
        rect(x, foot - 3, 3, 3, SKIN), rect(x, foot - 1, 3, 1, side < 0 ? 0x2a2a6a : 0x1a1a1a);
        rect(x + (side < 0 ? 1 : 0), foot - 5, 2, 2, SKIN), px(x + 1, foot - 6, HAIR);
        px(x, foot, SKIN), px(x + 2, foot, SKIN);
      }
      return 0xd8c0a0;
    }
    case "robot": {
      const fire = t % 4 > 3.2;
      rect(0, 0, W, H, fire ? 0x283878 : 0x101838);
      for (let k = 0; k < 7; k++) {
        const y = Math.floor(hash(k, 1, 6) * H), x = W - (((t * (14 + k * 3) + k * 9) % (W + 6)) | 0);
        rect(x, y, 3, 1, k % 2 ? 0x5a78d8 : 0xd8e4ff);
      }
      const cx = Math.floor(W * 0.38), top = Math.max(0, (H >> 1) - 5);
      px(cx - 2, top, 0xffd830), px(cx - 1, top + 1, 0xffd830), px(cx + 2, top, 0xffd830), px(cx + 1, top + 1, 0xffd830);
      rect(cx - 1, top + 2, 3, 3, 0x3858c8);
      const eye = beat(5) || fire ? 0xfffbe0 : 0xffd830;
      px(cx - 1, top + 3, eye), px(cx + 1, top + 3, eye);
      rect(cx - 3, top + 5, 7, 1, 0xb8c0cc);
      rect(cx - 2, top + 6, 5, 3, 0xd03028), px(cx, top + 7, 0xffd830);
      rect(cx - 4, top + 6, 2, 3, 0x3858c8), rect(cx + 3, top + 6, 2, 3, 0x3858c8);
      rect(cx - 2, top + 9, 2, 2, 0x3858c8), rect(cx + 1, top + 9, 2, 2, 0x3858c8);
      if (fire) (rect(cx + 1, top + 7, W - cx, 1, 0xfffbe0), rect(cx + 3, top + 6, W - cx, 1, 0xffd830), rect(cx + 3, top + 8, W - cx, 1, 0xffd830));
      return fire ? 0xfff0a0 : 0x8098e8;
    }
    case "song-dance": {
      sky(0x7cc0f0, 0xd8ecf8, Math.floor(H * 0.6));
      for (let i = 0; i < W; i++) {
        const hill = Math.floor(H * 0.5 - Math.sin((i / W) * Math.PI * 2 + 1) * 1.5);
        rect(i, hill, 1, H - hill, i % 4 === 1 && hill < H - 3 ? 0x58a850 : 0x4a9848);
      }
      for (let k = 0; k < 5; k++) px(1 + hash(k, 1, 7) * (W - 2), H - 1 - hash(k, 2, 7) * 2, [0xf8d040, 0xf06890, WHITE][k % 3]);
      const tx = W >> 1, a = t * 1.5, hop = Math.abs(Math.sin(t * 3)) > 0.6 ? 1 : 0;
      const her = () => person(tx - 1 + Math.cos(a) * W * 0.28, floorY - hop, 0xe03a6a, HAIR, 0xf0a030, beat(3));
      const him = () => person(tx - 1 - Math.cos(a) * W * 0.28, floorY - (1 - hop), 0xf0ece0, HAIR, 0x3a4a8a, !beat(3));
      // Whoever is on the far side of the circle passes behind the trunk.
      if (Math.sin(a) < 0) her(); else him();
      rect(tx, Math.floor(H * 0.35), 2, floorY - Math.floor(H * 0.35) + 1, 0x7a4a28);
      disc(tx + 0.5, H * 0.28, Math.max(2, H * 0.2), 0x2e7a38), px(tx - 1, H * 0.2, 0x58a850), px(tx + 2, H * 0.3, 0xf06890);
      if (Math.sin(a) < 0) him(); else her();
      return 0xb8e0c8;
    }
    case "drama": {
      const cut = Math.floor(t / 2.6), b = cut % 2 === 1, close = cut % 3 === 2 ? 1 : 0, lt = t % 2.6;
      rect(0, 0, W, H, b ? 0x3a4a5e : 0x6e4a3a);
      if (b) rect(W - 4, 1, 3, 4, 0x8ab0d0); else disc(W - 3, 2, 1, 0xffd890);
      const fw = 5 + close * 2, fh = 5 + close * 2, x = Math.floor(W * (b ? 0.5 : 0.22)) - close, y = Math.floor((H - fh) / 2);
      rect(x - 1, y - 1, fw + 2, 2, b ? 0x8a5a2a : HAIR);
      if (b) rect(x - 1, y, 1, fh + 1, 0x8a5a2a), rect(x + fw, y, 1, fh + 1, 0x8a5a2a);
      rect(x, y + 1, fw, fh - 1, b ? 0xf4d0b0 : 0xe0b088);
      const ey = y + 2 + close, blink = lt % 1.7 < 0.12;
      if (!blink) (px(x + 1, ey, 0x201818), px(x + fw - 2, ey, 0x201818));
      px(x + (fw >> 1), y + fh - 2, beat(4) && cut % 2 === Math.floor(t / 1.3) % 2 ? 0x8a3030 : 0xb86058);
      // A tear, once the camera has closed in.
      if (b && close) px(x + 1, ey + 1 + Math.floor(lt * 1.5) % 3, 0x9ad8ff);
      rect(x - 1, y + fh, fw + 2, H - y - fh, b ? 0xc04060 : 0x30405a);
      return b ? 0xa8b8d8 : 0xe0b890;
    }
    case "gameshow": {
      rect(0, 0, W, H, 0x4a2480);
      for (let i = 0; i < W; i += 2) (px(i, 0, (i / 2 + Math.floor(t * 4)) % 2 ? 0xffe050 : 0x7a5a20), px(i + 1, H - 1, (i / 2 + Math.floor(t * 4)) % 2 ? 0x7a5a20 : 0xffe050));
      const cx = W * 0.62, cy = H * 0.52, r = Math.max(3, H * 0.34), spin = t * (1.5 + Math.sin(t * 0.4));
      for (let j = -Math.ceil(r); j <= r; j++)
        for (let i = -Math.ceil(r); i <= r; i++)
          if (i * i + j * j <= r * r) px(cx + i, cy + j, [0xe83838, 0xf8d030, 0x38a8e8, 0x48c058, 0xf08030, WHITE][Math.floor(((Math.atan2(j, i) + spin) / (Math.PI * 2) + 10) * 6) % 6]);
      px(cx, cy, 0x202020), px(cx, cy - r - 1, WHITE);
      person(2, floorY, 0x3068d8);
      px(4, floorY - (beat(2) ? 4 : 3), SKIN);
      return 0xd8a8f0;
    }
    case "cartoon": {
      rect(0, 0, W, H, 0xf8d858), rect(0, H - 3, W, 3, 0xd88838), rect(0, H - 3, W, 1, 0xa85a20);
      rect(W - 3, H - 5, 2, 2, 0x2a1a10), px(W - 3, H - 6, 0x2a1a10);
      rect(2, 1, 4, 3, 0x8ad0f0), rect(3, 1, 1, 3, WHITE);
      const run = (t * 9) % (W + 12), mx = run - 2, cx = run - 9, y = H - 4, step = beat(8);
      rect(mx, y, 2, 1, 0x9a9aa2), px(mx + 1, y - 1, 0xf0a0b0), px(mx - 1, y, 0xf0a0b0);
      rect(cx, y - 1, 4, 2, 0xe87a28), rect(cx + 3, y - 2, 2, 2, 0xe87a28), px(cx + 3, y - 3, 0xe87a28), px(cx + 4, y - 3, 0xe87a28);
      px(cx + 4, y - 2, WHITE), px(cx - 1, y - (step ? 2 : 1), 0xe87a28);
      px(cx + (step ? 0 : 1), y + 1, 0xb85a18), px(cx + (step ? 3 : 2), y + 1, 0xb85a18);
      return 0xf8e088;
    }
    case "testcard": {
      const bars = [0xc8c8c8, 0xc8c828, 0x28c8c8, 0x28c828, 0xc828c8, 0xc82828, 0x2828c8];
      for (let i = 0; i < W; i++) (rect(i, 0, 1, H - 3, bars[Math.floor((i / W) * 7)]), rect(i, H - 3, 1, 3, scale(0xffffff, Math.floor((i / W) * 5) / 4)));
      const r = Math.min(W, H) * 0.32;
      for (let a = 0; a < 24; a++) px(W / 2 + Math.cos((a / 24) * Math.PI * 2) * r, (H - 3) / 2 + Math.sin((a / 24) * Math.PI * 2) * r, WHITE);
      return 0xb0b0b0;
    }
    case "cooking": {
      rect(0, 0, W, H, 0x4a9890);
      for (let i = 0; i < W; i += 3) rect(i, 0, 1, H - 3, 0x3e8a82);
      rect(0, H - 3, W, 3, 0xb8c0c8), rect(0, H - 3, W, 1, 0xe0e6ea);
      const x = Math.floor(W * 0.3);
      rect(x, 1, 2, 2, WHITE), rect(x - 1, 2, 4, 1, WHITE);
      rect(x, 3, 2, 2, SKIN), rect(x - 1, 5, 4, H - 8, WHITE);
      const toss = Math.abs(Math.sin(t * 3)), px0 = x + 4, py = H - 5 - Math.round(toss);
      rect(px0, py, 4, 1, 0x30343c), px(px0 + 4, py, 0x6a4a2a), px(x + 3, py, SKIN);
      px(px0 + 1 + (beat(3) ? 1 : 0), py - 1 - Math.round(toss * 2), 0xf0c030), px(px0 + 2, py - 1 - Math.round(toss), 0x58a848);
      for (let i = 0; i < 3; i++) px(px0 + i + 1, H - 4, [0xff8a30, 0xffd040][(i + Math.floor(t * 8)) % 2]);
      return 0xf0e0c0;
    }
    case "kungfu": {
      sky(0xb8cce0, 0xe0e4e0, H - 3);
      rect(0, 0, W, 2, 0x4a3a34), rect(2, 2, 2, H - 5, 0xa02820), rect(W - 4, 2, 2, H - 5, 0xa02820);
      rect(0, H - 3, W, 3, 0x8a8478);
      const ph = (t * 0.9) % 2, kick = ph < 0.35, punch = ph > 1 && ph < 1.3, ax = Math.floor(W * 0.36), bx = Math.floor(W * 0.6);
      person(ax + (kick ? 1 : 0), floorY, WHITE, HAIR, 0x1c1c22);
      person(bx + (kick ? 1 : punch ? -1 : 0), floorY, 0x1c1c22, HAIR, 0x1c1c22);
      if (kick) rect(ax + 3, floorY - 2, bx - ax - 2, 1, 0x1c1c22);
      if (punch) rect(ax + 2, floorY - 3, bx - ax - 3, 1, SKIN);
      if (kick || punch) px(kick ? bx : ax + 2, floorY - (kick ? 3 : 4), 0xffe050);
      return 0xd0d8e0;
    }
    case "monkey-king": {
      sky(0x3a80d0, 0xf4d0a0);
      for (let k = 0; k < 4; k++) {
        const x = W - (((t * (3 + k) + k * 11) % (W + 8)) | 0), y = 1 + Math.floor(hash(k, 1, 8) * (H - 4));
        rect(x, y, 5, 1, WHITE), rect(x + 1, y - 1, 3, 1, WHITE);
      }
      const cx = W >> 1, y = Math.floor(H * 0.55 + Math.sin(t * 2) * 1.2);
      rect(cx - 3, y + 2, 7, 2, WHITE), rect(cx - 2, y + 1, 5, 1, WHITE), px(cx - 4, y + 3, 0xd8e0f0), px(cx + 4, y + 3, 0xd8e0f0);
      rect(cx - 1, y - 1, 2, 2, 0xe8b020), px(cx - 1, y + 1, 0xc82828), px(cx, y + 1, 0xc82828);
      rect(cx - 1, y - 3, 2, 2, 0xd87850), rect(cx - 1, y - 4, 2, 1, 0xf8d040), px(cx - 2, y - 3, 0x8a4a28), px(cx + 1, y - 3, 0x8a4a28);
      // The staff swings from one shoulder to the other.
      const swing = beat(1.5) ? 1 : -1;
      for (let i = -3; i <= 3; i++) px(cx + i * swing + (swing > 0 ? 0 : -1), y - 1 - i, Math.abs(i) === 3 ? 0xf8d040 : 0xc82828);
      return 0xb8d0f0;
    }
    case "ballet": {
      rect(0, 0, W, H, 0x101018);
      const cx = W >> 1;
      for (let j = 0; j < H - 2; j++) rect(cx - 1 - (j >> 1), j, 3 + (j >> 1) * 2, 1, 0x26263c);
      for (let i = -5; i <= 5; i++) (px(cx + i, H - 2, 0x5a5a78), Math.abs(i) < 4 && px(cx + i, H - 1, 0x5a5a78));
      const turn = Math.floor(t * 2) % 4, x = cx + (turn === 1 ? 1 : turn === 3 ? -1 : 0), foot = H - 2;
      px(x, foot - 5, HAIR), px(x, foot - 4, SKIN), px(x, foot - 3, WHITE);
      rect(x - 2, foot - 2, 5, 1, WHITE);
      px(x, foot - 1, 0xf0b8c0), px(x + (turn % 2 ? 1 : 0), foot, 0xf0b8c0);
      if (turn % 2) (px(x - 1, foot - 5, SKIN), px(x + 1, foot - 5, SKIN)); else (px(x - 2, foot - 3, SKIN), px(x + 2, foot - 3, SKIN));
      return 0x8888b0;
    }
    case "parade": {
      sky(0xb0c4d8, 0xd8e0e8, 3);
      rect(0, 3, W, Math.max(2, Math.floor(H * 0.3)), 0x8a2a22);
      for (let i = 1; i < W; i += 3) px(i, 3, 0x5a1a16);
      const g = 3 + Math.max(2, Math.floor(H * 0.3));
      rect(0, g, W, H - g, 0x9a9488);
      const march = (t * 3) % 3;
      for (let row = 0; row < 2; row++)
        for (let k = -1; k < W / 3 + 1; k++) {
          const x = k * 3 + march + row, foot = H - 1 - row * 3;
          small(x, foot, 0x4a5a3a, beat(4) === (k % 2 === 0) ? 0x2a3020 : 0x4a5a3a);
          if (row === 1 && ((k % 3) + 3) % 3 === 0) (rect(x + 1, foot - 6, 1, 4, 0x5a4a30), rect(x + 2, foot - 6 + (beat(3) ? 0 : 1), 3, 2, 0xd82020));
        }
      return 0xd8a8a0;
    }
    case "western": {
      sky(0xf09850, 0xf8dca0, H - 3);
      disc(W * 0.25, H * 0.3, 1.5, 0xfff0b0);
      rect(W - 7, H - 7, 6, 4, 0xa85838), rect(W - 6, H - 8, 3, 1, 0xa85838);
      rect(0, H - 3, W, 3, 0xc88848);
      rect(3, H - 5, 1, 3, 0x3a7a3a), px(2, H - 4, 0x3a7a3a), px(4, H - 5, 0x3a7a3a);
      const x = Math.floor((t * 2.5) % (W + 8)) - 5, y = H - 3, gallop = beat(6);
      rect(x, y - 2, 4, 2, 0x6a3a1c), rect(x + 3, y - 3, 2, 1, 0x6a3a1c), px(x - 1, y - 2, 0x3a2010);
      px(x + (gallop ? 0 : 1), y, 0x4a2814), px(x + (gallop ? 3 : 2), y, 0x4a2814);
      rect(x + 1, y - 4, 1, 2, 0x30405a), px(x + 1, y - 5, SKIN), rect(x, y - 6, 3, 1, 0x3a2a1c);
      if (gallop) px(x - 2, y, 0xe0b880);
      return 0xf8c888;
    }
    case "pop": {
      rect(0, 0, W, H, 0x1c1030);
      const hues = [0xf040a0, 0x40d8f0, 0xf8e040, 0x60f080], k0 = Math.floor(t * 3);
      for (let b = 0; b < 3; b++) {
        const x0 = (W * (b + 0.5)) / 3, lean = Math.sin(t * 1.5 + b * 2) * 0.5;
        for (let j = 0; j < H - 2; j++) (px(x0 + j * lean, j, scale(hues[(b + k0) % 4], 0.75)), j > 2 && px(x0 + j * lean + 1, j, scale(hues[(b + k0) % 4], 0.4)));
      }
      rect(0, H - 2, W, 2, 0x3a2850);
      const x = (W >> 1) - 1, up = beat(2.5);
      person(x, floorY, hues[k0 % 4], 0x3a1a10, WHITE, beat(5));
      px(x + 2, floorY - 4, 0x18181c), px(x + 2, floorY - 3, SKIN);
      px(x - 1, floorY - (up ? 5 : 3), SKIN);
      for (let s = 0; s < 3; s++) if ((k0 + s) % 3 === 0) px(1 + hash(s, k0, seed) * (W - 2), 1 + hash(s, k0 + 9, seed) * (H - 5), WHITE);
      return hues[k0 % 4];
    }
    case "wrestling": {
      rect(0, 0, W, H, 0x241c28);
      for (let i = 0; i < W; i++) px(i, 1 + (i % 2) + ((hash(i, 2, 11) * 2) | 0), [0xc8a890, 0x8a7068, 0x584858, 0xd8b8a0][(i * 7) % 4]);
      rect(0, H - 3, W, 3, 0x4a88c8), rect(0, H - 3, W, 1, 0x8ab8e8);
      for (const y of [H - 8, H - 6]) rect(1, y, W - 2, 1, WHITE);
      rect(0, H - 9, 1, 7, 0xc82828), rect(W - 1, H - 9, 1, 7, 0xc82828);
      const sway = Math.round(Math.sin(t * 2.2) * 1.5), cx = (W >> 1) + sway, lift = t % 3 > 2.4 ? 1 : 0;
      for (const [dx, mask, trunks, up] of [[-2, 0xd82828, 0x2848c8, 0], [1, 0xf0c030, 0x28a048, lift]] as const) {
        const x = cx + dx, foot = floorY - up;
        rect(x, foot - 5, 2, 2, mask), px(x + (dx < 0 ? 1 : 0), foot - 4, WHITE);
        rect(x, foot - 3, 2, 2, SKIN), rect(x, foot - 1, 2, 1, trunks), px(x, foot, SKIN), px(x + 1, foot, SKIN);
      }
      px(cx, floorY - 3, SKIN);
      return 0xa8c0e8;
    }
    case "moon": {
      rect(0, 0, W, H, 0x08080c);
      const g = Math.floor(H * 0.62);
      rect(0, g, W, H - g, 0x9a9a9a);
      for (let k = 0; k < 4; k++) rect(1 + hash(k, 1, 12) * (W - 4), g + 1 + hash(k, 2, 12) * (H - g - 2), 2, 1, 0x6a6a6a);
      const lx = Math.floor(W * 0.55);
      rect(lx, g - 5, 5, 3, 0xc8c8c8), rect(lx + 1, g - 7, 3, 2, 0xa8a8a8), px(lx - 1, g - 1, 0xc8c8c8), px(lx + 5, g - 1, 0xc8c8c8), px(lx, g - 2, 0xc8c8c8), px(lx + 4, g - 2, 0xc8c8c8);
      for (let j = 0; j < 4; j++) px(lx - 1, g - 4 + j, 0x8a8a8a);
      const step = Math.min(3, Math.floor((t % 8) / 1.6)), ax = lx - 3, ay = g - 3 + step;
      for (const ghost of [1, 0]) (rect(ax + ghost, ay - 2, 2, 2, ghost ? 0x5a5a5a : WHITE), px(ax + ghost, ay, ghost ? 0x5a5a5a : WHITE), px(ax + 1 + ghost, ay, ghost ? 0x5a5a5a : WHITE));
      // Snow and a rolling bar, as the picture came down.
      for (let k = 0; k < Math.max(4, W / 3); k++) px(hash(k, Math.floor(t * 12), seed) * W, hash(k + 31, Math.floor(t * 12), seed) * H, 0xd8d8d8);
      rect(0, Math.floor((t * 3) % (H + 4)) - 2, W, 1, 0x3a3a3a);
      return 0xb8b8c0;
    }
  }
}
