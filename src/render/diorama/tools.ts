import * as THREE from "three";
import { ball, block, dressed, join, part, ring, tube, turned } from "./clay";
import { plain, sheet } from "./cloth";
import { ARM_L, ARM_R, HAND_L, HAND_R, PALM_L, PALM_R } from "./figure";
import { Maker } from "./maker";

// Coordinates in the chest frame. Retain the pose's elbow plane but solve the
// bend and the shoulder aim for the actual grip, including the wrist offset.
const goal = new THREE.Vector3(), lower = new THREE.Vector3(), aim = new THREE.Quaternion();
export function reachFor(bones: THREE.Bone[], side: -1 | 1, target: THREE.Vector3) {
  const arm = bones[side > 0 ? ARM_L : ARM_R], elbow = bones[side > 0 ? HAND_L : HAND_R], wrist = bones[side > 0 ? PALM_L : PALM_R];
  goal.subVectors(target, arm.position);
  lower.set(side * 0.006, -0.05, 0.03).applyQuaternion(wrist.quaternion).add(wrist.position);
  const upper = elbow.position, a = -upper.y, b = Math.hypot(lower.y, lower.z);
  const cos = (goal.lengthSq() - (upper.x + lower.x) ** 2 - a * a - b * b) / (2 * a * b);
  elbow.rotation.x = Math.atan2(lower.z, -lower.y) - Math.acos(THREE.MathUtils.clamp(cos, -0.94, 0.997));
  lower.applyQuaternion(elbow.quaternion).add(upper);
  arm.scale.y = 1;
  if (goal.lengthSq() > lower.lengthSq() && Math.abs(lower.y) > 0.12) {
    arm.scale.y = Math.min(1.18, Math.sqrt(goal.lengthSq() - lower.x ** 2 - lower.z ** 2) / Math.abs(lower.y));
    lower.y *= arm.scale.y;
  }
  lower.applyQuaternion(arm.quaternion).normalize();
  arm.quaternion.premultiply(aim.setFromUnitVectors(lower, goal.normalize()));
}

const WOOD = "#8d6038", DARK = "#5c3b24", STEEL = "#a4a9b0";
type P = [number, number, number];
const stick = (r: number, l: number, at: P, rot: P = [0, 0, 0], c = WOOD) => part(tube(0.9, 1, 8), c, at, rot, [r, l, r], 0.35, "#a97a4b");
/** How a tool sits: in one hand along the grip; reaching from the right hand through the left; hung between them; upright between them; or worn on the chest. */
type Sit = "right" | "left" | "through" | "between" | "upright" | "playing" | "hung" | "page" | "quill" | "hammer" | "tongs";
type Tool = { sit: Sit; make: () => THREE.BufferGeometry[] };
/** In a hand, a tool runs down -y and forward +z; reaching, it runs along +z from the right hand. */
const brass = "#d39d51", bone = "#eee0b7", cord = "#c29862", iron = "#485263";
const shaped = (sit: Sit, make: (m: Maker) => void): Tool => ({ sit, make: () => {
  const m = new Maker(); make(m); return m.out;
} });
const wrap = (m: Maker, y: number, r: number, c: string) => {
  for (const d of [-0.008, 0, 0.008]) m.ring(r, 0.22, c, [0, y + d, 0], [1.57, 0, d * 8], 0.24);
};
function hammer(m: Maker, mallet = false) {
  const y = mallet ? -0.212 : -0.271;
  m.rod([0, 0.088, 0], [0, y - 0.032, 0], 0.022, DARK, 0.28, 0.8);
  wrap(m, 0.068, 0.023, cord); wrap(m, y + 0.069, 0.019, DARK);
  if (mallet) {
    m.drum(0.057, 0.168, WOOD, [0, y, 0], { rot: [1.57, 0, 0], top: "#d1a36a" });
    for (const z of [-0.055, 0.055]) m.ring(0.056, 0.085, DARK, [0, y, z], [0, 0, 0]);
  } else {
    m.box(0.088, 0.089, 0.133, iron, [0, y, 0], { round: 0.28, gloss: 0.86, top: STEEL })
      .box(0.096, 0.094, 0.031, STEEL, [0, y, 0.074], { round: 0.23, gloss: 0.96 })
      .drum(0.041, 0.066, iron, [0, y, -0.084], { rot: [-1.57, 0, 0], taper: 0.52, gloss: 0.85 });
  }
}
function broom(m: Maker) {
  m.rod([0, 0, -0.135], [0, 0, 0.747], 0.017, WOOD, 0.23, 0.91);
  for (let i = 0; i < 30; i++) {
    const x = (i % 10 - 4.5) * 0.021, y = (Math.floor(i / 10) - 1) * 0.017;
    m.rod([x * 0.38, y, 0.65], [x * 1.2, y * 1.75, 0.876 + m.r(i) * 0.015], 0.012, ["#b78449", "#e2c581", "#d3a462"][i % 3], 0.12, 0.76);
  }
  for (const z of [0.659, 0.678, 0.73]) m.out.push(part(ring(0.13, 16), z === 0.678 ? cord : "#8d442b", [0, 0, z], [0, 0, 0], [z < 0.7 ? 0.054 : 0.073, 0.034, 0.067], 0.16));
}
function saw(m: Maker) {
  m.box(0.02, 0.43, 0.103, "#798698", [0, -0.273, -0.006], { round: 0.06, top: "#c4c3b9", gloss: 0.9 });
  for (let i = 0; i < 14; i++) m.box(0.015, 0.022, 0.022, STEEL, [0, -0.078 - i * 0.03, 0.045], { rot: [0.65, 0, 0], gloss: 0.92 });
  m.box(0.046, 0.16, 0.05, DARK, [0, 0, 0], { round: 0.45 })
    .box(0.034, 0.061, 0.12, WOOD, [0, -0.068, 0], { round: 0.35 })
    .drum(0.011, 0.041, brass, [0, -0.068, 0], { rot: [0, 0, 1.57], gloss: 0.92 });
}
const writingItems = ["clay-tablet", "wax-tablet", "ink-brush", "pen", "pen-and-ink"] as const;
type WritingTool = typeof writingItems[number] | "reed";
export function writingTool(bag?: Partial<Record<string, number>>, year = 1500, culture?: string): WritingTool {
  const owned = writingItems.find(item => (bag?.[item] ?? 0) > 0);
  if (owned) return owned;
  if (year >= 1930) return "pen";
  if (culture === "east-asian") return "ink-brush";
  return year >= 600 && culture === "european" ? "pen-and-ink" : "reed";
}

function ledger(m: Maker, tool?: WritingTool) {
  const clay = tool === "clay-tablet", wax = tool === "wax-tablet";

  m.box(0.244, 0.018, 0.182, clay ? "#a66243" : DARK, [-0.057, -0.038, 0.02], { round: 0.14 })
    .box(0.221, 0.012, 0.166, clay ? "#c98964" : wax ? "#8a482f" : bone, [-0.056, -0.026, 0.02], { round: 0.04, gloss: 0.15 });
  for (let i = 0; i < 7; i++) {
    const z = -0.04 + 0.02 * i;
    m.box(0.06 + m.r(i) * 0.04, 0.002, 0.005, "#735245", [-0.094, -0.019, z]).box(0.032, 0.002, 0.005, "#996548", [0.018, -0.019, z]);
  }
  for (const g of m.out) g.translate(0, 0.038, 0).rotateX(-0.38);
}
function quill(m: Maker, tool: WritingTool) {
  const brush = tool === "ink-brush", pen = tool === "pen";
  m.rod([0, brush ? -0.17 : -0.12, 0], [0, 0.124, 0], brush ? 0.012 : 0.008, pen ? "#1b3651" : brush ? WOOD : bone, 0.2, 0.75)
    .rod([0, 0.124, 0], [0, 0.154, 0], brush ? 0.013 : 0.006, brush ? "#1e1515" : iron, 0.52, 0.05);
  if (pen || brush) m.ring(0.009, 0.28, brass, [0, 0.104, 0]);
  if (tool === "pen-and-ink") for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    const t = i / 10, w = Math.sin(Math.PI * (t * 0.84 + 0.1));
    m.rod([0, -0.044 - t * 0.12, 0], [0.023 * side * w, -0.085 - t * 0.12, 0.015 * w], 0.008, i % 3 ? "#fff5df" : "#c4bfa4", 0.12, 0.61);
  }
  for (const g of m.out) g.rotateZ(-2.58).rotateX(-0.24);
}
/** The same pegs, strings and rosette whether the instrument is being played or carried. */
export function makeLute(m: Maker) {
  m.ball([0.17, 0.125, 0.081], "#814427", [0, 0, 0], 0.46)
    .ball([0.162, 0.119, 0.022], "#eab46d", [0, 0, 0.054], 0.32)
    .box(0.354, 0.049, 0.038, DARK, [0.282, 0, 0.05], { round: 0.32 })
    .box(0.018, 0.08, 0.017, DARK, [-0.098, 0, 0.078])
    .box(0.092, 0.069, 0.036, "#814427", [0.478, 0, 0.02], { rot: [0, 0.68, 0] })
    .drum(0.031, 0.007, "#361f24", [0.038, 0, 0.076], { rot: [1.57, 0, 0] })
    .ring(0.038, 0.11, "#973e24", [0.038, 0, 0.078], [0, 0, 0]);
  for (let i = 0; i < 12; i++) m.ball(0.0046, bone, [0.038 + 0.046 * Math.cos(i * Math.PI / 6), 0.046 * Math.sin(i * Math.PI / 6), 0.075]);
  for (let i = 0; i < 5; i++) {
    const y = (i - 2) * 0.008;
    m.rod([-0.098, y, 0.085], [0.442, y, 0.07], 0.0018, bone, 0.68)
      .ball([0.011, 0.015, 0.011], brass, [0.45 + i * 0.013, (i % 2 ? -1 : 1) * 0.04, 0.042 - i * 0.01], 0.78);
  }
}
export function makeFlute(m: Maker) {
  m.rod([0, 0, -0.132], [0, 0, 0.361], 0.019, "#c69052", 0.32, 0.84);
  for (const z of [-0.108, 0.297, 0.317]) m.ring(0.018, 0.23, "#943e24", [0, 0, z], [0, 0, 0], 0.25);
  for (let i = 0; i < 6; i++) m.ball(0.006, DARK, [0, 0.015, 0.016 + i * 0.044], 0.14);
}
export function makeDrum(m: Maker) {
  m.lathe([[0.115, 0], [0.142, 0.1], [0.12, 0.18]], "#8c382a", [0, 0, 0], 1, 0.3, "#ce7949")
    .drum(0.13, 0.018, bone, [0, 0.174, 0], { gloss: 0.18 });
  for (const y of [0.014, 0.166]) m.ring(0.126, 0.073, DARK, [0, y, 0]);
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    for (const side of [-1, 1]) m.rod([Math.cos(a) * 0.144, 0.09, Math.sin(a) * 0.144], [Math.cos(a + 0.18) * 0.13, 0.09 + side * 0.076, Math.sin(a + 0.18) * 0.13], 0.005, cord, 0.15);
  }
}
const TOOLS: Record<string, Tool[]> = {
  "work-hammer": [shaped("hammer", (m) => hammer(m)), shaped("tongs", (m) => {
    for (const x of [-1, 1]) m.rod([x * 0.025, 0.07, 0], [-x * 0.022, -0.184, 0], 0.009, iron, 0.75);
    m.box(0.056, 0.09, 0.04, "#c34118", [0, -0.215, 0], { top: "#ffc56c", gloss: 0.65 });
  })],
  "work-chisel": [shaped("right", (m) => hammer(m, true)), shaped("left", (m) => {
    m.rod([0, 0.082, 0], [0, -0.073, 0], 0.023, WOOD, 0.23).box(0.038, 0.122, 0.017, STEEL, [0, -0.124, 0], { gloss: 0.88 });
    wrap(m, -0.048, 0.025, brass);
  })],
  "work-saw": [shaped("right", saw)],
  "work-stir": [{ sit: "through", make: () => [stick(0.018, 0.74, [0, 0, 0.27], [Math.PI / 2, 0, 0]), part(ball(10, 7), "#c08a52", [0, 0, 0.68], [0, 0, 0], [0.06, 0.02, 0.1], 0.3)] }],
  "work-sweep": [shaped("through", broom)],
  "work-pound": [{ sit: "upright", make: () => [stick(0.03, 0.8, [0, -0.14, 0]), part(ball(12, 9), DARK, [0, -0.52, 0], [0, 0, 0], [0.055, 0.09, 0.055], 0.3), part(ball(12, 9), DARK, [0, 0.24, 0], [0, 0, 0], [0.05, 0.08, 0.05], 0.3)] }],
  "work-scrape": [{ sit: "between", make: () => [part(block(0.52, 0.05, 0.02, 0.2), STEEL, [0, -0.03, 0.02], [0.4, 0, 0], 1, 0.95), stick(0.024, 0.11, [-0.29, 0, 0], [0, 0, Math.PI / 2], DARK), stick(0.024, 0.11, [0.29, 0, 0], [0, 0, Math.PI / 2], DARK)] }],

  "work-pour": [{ sit: "right", make: () => [part(turned([[0, 0], [0.055, 0.01], [0.085, 0.08], [0.07, 0.15], [0.036, 0.19], [0.05, 0.22]], 16), "#a4623f", [0, -0.16, 0.06], [0, 0, 0], 1, 0.6), part(ring(0.22, 12), "#8d5030", [0, -0.05, 0.13], [0, Math.PI / 2, 0], 0.045, 0.5)] }, { sit: "left", make: () => [part(turned([[0, 0], [0.045, 0.01], [0.055, 0.08], [0.05, 0.08], [0.04, 0.02], [0, 0.015]], 14), "#8a5a34", [0, -0.09, 0.03], [0, 0, 0], 1, 0.4)] }],
  "work-throw": [{ sit: "upright", make: () => [part(turned([[0, -0.1], [0.09, -0.09], [0.12, 0], [0.08, 0.08], [0.1, 0.12], [0.085, 0.12], [0.065, 0.07], [0, 0]], 18), "#b5764c", [0, -0.03, 0.02], [0, 0, 0], 1, 0.75), part(tube(1, 1, 20), "#8f8578", [0, -0.16, 0.02], [0, 0, 0], [0.17, 0.03, 0.17], 0.3)] }],
  "work-rinse": [{ sit: "between", make: () => cloth("#d6ccb6") }], "work-hang": [{ sit: "between", make: () => cloth("#96493c") }], "work-scrub": [{ sit: "between", make: () => cloth("#6b87a0") }],
  "work-weave": [{ sit: "right", make: () => [part(ball(10, 7), "#a8713f", [0, -0.07, 0.04], [0, 0, 0], [0.028, 0.02, 0.1], 0.5), part(ball(8, 6), "#96402f", [0, -0.06, 0.04], [0, 0, 0], [0.018, 0.02, 0.055], 0.1)] }],
  "work-crank": [{ sit: "right", make: () => [stick(0.022, 0.13, [0, -0.05, 0], [0, 0, Math.PI / 2]), stick(0.018, 0.22, [0.08, -0.05, 0.1], [Math.PI / 2, 0, 0], "#5a626c")] }],
  "work-fish": [{ sit: "right", make: () => [part(tube(0.25, 1, 7), "#b98a4e", [0, -0.35, 0.62], [-1.05, 0, 0], [0.018, 1.5, 0.018], 0.4, "#e2bd7c"), part(tube(1, 1, 4), "#f3f0e4", [0, -1.0, 1.27], [0, 0, 0], [0.003, 0.6, 0.003], 0.2), part(ball(8, 6), "#a43c2b", [0, -1.3, 1.27], [0, 0, 0], [0.025, 0.035, 0.025], 0.7)] }],
  "play-strum": [shaped("playing", makeLute)],
  "play-drum": [shaped("playing", makeDrum)],
  "play-flute": [shaped("through", makeFlute)],
  cense: [{ sit: "hung", make: () => [...[0, 1, 2].map((i) => stick(0.004, 0.42, [Math.cos(i * 2.1) * 0.03, -0.22, Math.sin(i * 2.1) * 0.03], [0, 0, 0], "#b48c3e")), part(turned([[0, 0], [0.05, 0.01], [0.075, 0.06], [0.06, 0.11], [0.035, 0.15], [0, 0.17]], 14), "#b48c3e", [0, -0.56, 0], [0, 0, 0], 1, 0.95)] }],
};
/** A length of wet cloth, slack in the middle. */
function cloth(c: string) {
  return [sheet(26, 8, (u, v, p) => {
    const x = u * 2 - 1;
    p.set(x * (0.235 + v * 0.02), -v * 0.27 - (1 - x * x) * 0.067, Math.sin(u * 25) * (0.006 + v * 0.014));
  }, (_u, v) => new THREE.Color(c).multiplyScalar(v > 0.8 ? 0.55 : 1.04 - v * 0.18), { gloss: 0.14, weave: { kind: "chevron", u: 7, v: 4, ink: new THREE.Color(bone) } })];
}
const made = new Map<string, { sit: Sit; geo: THREE.BufferGeometry }[]>();
const stuffed = (parts: THREE.BufferGeometry[]) => { plain(parts); return join(parts); };
/** What a job needs in hand, where whoever does it is not already holding it. */
export function toolsFor(pose: string, writing?: WritingTool, held?: string) {
  // Checking a piece of pottery does not call for a ledger.
  const read = pose === "work-check" && /^icon:(book|ledger|papers|scroll|papyrus)$/.test(held ?? "");
  const write = pose === "work-write", key = write ? pose + ":" + (writing ?? "reed") : pose;
  if (!write && !read && !TOOLS[pose]) return undefined;
  let m = made.get(key);
  if (!m) {
    const list = write ? [shaped("page", m => ledger(m, writing)), shaped("quill", m => quill(m, writing ?? "reed"))]
      : read ? [shaped("page", ledger)] : TOOLS[pose];
    made.set(key, (m = list.map((t) => ({ sit: t.sit, geo: stuffed(t.make()) }))));
  }
  return m.map((t) => { const mesh = new THREE.Mesh(t.geo, dressed()); mesh.name = `tool:${pose}:${t.sit}`; mesh.castShadow = true; return { sit: t.sit, mesh }; });
}
