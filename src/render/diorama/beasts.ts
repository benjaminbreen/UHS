import * as THREE from "three";
import { ball, clay, cone, join, part, tube } from "./clay";
import { bounds, lum, palette, toy, type Pixels } from "./pixels";

type Plan = { /** Nose to tail, height at the shoulder. */ l: number; h: number; fat?: number; neck?: number; head?: number; snout?: number; ear?: "up" | "flop" | "round"; tail?: "tuft" | "bush" | "curl" | "horse" | "stub"; horn?: "cow" | "goat" | "ram" | "antler" | "tusk" | "rhino"; mane?: boolean; wool?: boolean; hump?: number; trunk?: boolean; bird?: boolean; hop?: boolean };
const plans: [RegExp, Plan][] = [
  [/mammoth|mastodon|elephant/, { l: 2.7, h: 2.3, fat: 1.35, neck: 0.25, head: 1.25, ear: "flop", tail: "tuft", horn: "tusk", trunk: true }], [/rhino/, { l: 2.4, h: 1.5, fat: 1.3, neck: 0.3, snout: 1.2, ear: "up", tail: "tuft", horn: "rhino" }], [/hippo/, { l: 2.4, h: 1.2, fat: 1.5, neck: 0.2, head: 1.3, snout: 1.3, ear: "round", tail: "stub" }],
  [/camel|dromedary/, { l: 1.9, h: 1.75, neck: 1.2, ear: "round", tail: "tuft", hump: 0.4 }], [/llama|alpaca/, { l: 1.2, h: 1.1, neck: 1.1, ear: "up", tail: "stub", wool: true }], [/horse|pony|foal|zebra|donkey|mule/, { l: 1.75, h: 1.35, neck: 0.75, snout: 1.15, ear: "up", tail: "horse", mane: true }],
  [/bison|wisent|yak|musk|buffalo|cattle|ox|aurochs|cow|wildebeest|bull/, { l: 1.85, h: 1.2, fat: 1.22, neck: 0.35, snout: 1.1, ear: "flop", tail: "tuft", horn: "cow" }], [/moose|elk|wapiti|deer|reindeer|chital|caribou/, { l: 1.4, h: 1.2, fat: 0.8, neck: 0.75, ear: "up", tail: "stub", horn: "antler" }], [/gazelle|springbok|antelope|ibex/, { l: 1.15, h: 0.95, fat: 0.75, neck: 0.65, ear: "up", tail: "stub", horn: "goat" }],
  [/goat/, { l: 1.05, h: 0.78, neck: 0.5, ear: "flop", tail: "stub", horn: "goat" }], [/sheep|ram|lamb/, { l: 1.05, h: 0.74, fat: 1.2, neck: 0.32, ear: "flop", tail: "stub", wool: true }], [/pig|boar|hog/, { l: 1.15, h: 0.66, fat: 1.25, neck: 0.18, snout: 1.15, ear: "flop", tail: "curl" }],
  [/bear/, { l: 1.7, h: 1.15, fat: 1.35, neck: 0.3, ear: "round", tail: "stub" }], [/lion|tiger|leopard|jaguar|cougar|smilodon/, { l: 1.5, h: 0.9, neck: 0.3, ear: "round", tail: "tuft" }], [/cat/, { l: 0.55, h: 0.34, neck: 0.2, head: 1.35, ear: "up", tail: "bush" }], [/fox|fennec/, { l: 0.8, h: 0.46, neck: 0.3, head: 1.1, ear: "up", tail: "bush" }],
  [/dog|wolf|coyote|jackal|dhole|dingo|hyena/, { l: 0.92, h: 0.6, neck: 0.34, head: 1.15, ear: "up", tail: "bush" }], [/rabbit|hare/, { l: 0.42, h: 0.26, neck: 0.12, head: 1.3, ear: "up", tail: "stub", hop: true }], [/kangaroo/, { l: 1, h: 1.1, neck: 0.4, ear: "up", tail: "tuft", hop: true }], [/mouse|rat|guinea/, { l: 0.24, h: 0.12, fat: 1.2, neck: 0.05, head: 1.3, ear: "round", tail: "tuft" }],
  [/ostrich|emu|rhea/, { l: 0.8, h: 1.7, bird: true, neck: 1.1 }], [/heron|egret|crane|stork/, { l: 0.5, h: 0.95, bird: true, neck: 0.75 }], [/goose|swan|turkey/, { l: 0.6, h: 0.52, bird: true, neck: 0.5 }], [/duck|mallard/, { l: 0.44, h: 0.3, bird: true, neck: 0.22 }], [/chicken|rooster|hen/, { l: 0.42, h: 0.4, bird: true, neck: 0.2 }], [/dove|pigeon|sparrow|crow|gull|bird/, { l: 0.27, h: 0.2, bird: true, neck: 0.06 }],
];
const HIDE: [RegExp, string][] = [[/black/, "#3a3340"], [/white|sheep|goose|swan|egret|polar|llama/, "#f3ebdd"], [/grey|gray|elephant|rhino|hippo|donkey|dove|pigeon|wolf|heron/, "#9c97a0"], [/red|bay|fox|chestnut/, "#b5562b"], [/pig/, "#f0a99a"], [/chicken/, "#e09a4c"], [/buffalo|bison|yak|musk|mammoth/, "#5f4636"], [/lion|camel|gazelle|dingo/, "#d9a45c"], [/duck|mallard/, "#8d7a62"], [/boar|bear|mouse/, "#6b4d39"]];
const planFor = (s: string): Plan => plans.find(([r]) => r.test(s))?.[1] ?? { l: 1, h: 0.7, neck: 0.3, ear: "up", tail: "bush" };
let fur: THREE.Material | undefined;
const coat = () => (fur ??= clay({ vertex: true, gloss: true, snow: false, rim: true }));
const moulds = new Map<string, { body: THREE.BufferGeometry; head: THREE.BufferGeometry; leg: THREE.BufferGeometry; tail?: THREE.BufferGeometry; plan: Plan }>();

function mould(species: string, art: Pixels | undefined, key: string) {
  let m = moulds.get(key);
  if (m) return m;
  const p = planFor(species), all = art ? palette(art, bounds(art), 34).filter((o) => lum(o.c) > 0.12) : [], main = all[0] ? toy(all[0].c, 1.18, 1.1) : new THREE.Color((HIDE.find(([r]) => r.test(key)) ?? HIDE.find(([r]) => r.test(species)))?.[1] ?? "#b98552"), second = all[1] && all[1].n > all[0].n * 0.3 ? toy(all[1].c, 1.12, 1.12) : main.clone().lerp(new THREE.Color("#fff3dc"), 0.35), dark = main.clone().multiplyScalar(0.55), { l, h } = p, r = l * 0.24 * (p.fat ?? 1), ground = h * (p.bird ? 0.42 : 0.46), body: THREE.BufferGeometry[] = [], head: THREE.BufferGeometry[] = [], G = p.wool ? 0.05 : 0.35;
  const black = "#15101a", eye = (x: number, y: number, z: number, s: number) => [part(ball(9, 7), black, [x, y, z], [0, 0, 0], s, 1), part(ball(6, 5), "#ffffff", [x * 1.06, y + s * 0.4, z + s * 0.62], [0, 0, 0], s * 0.32, 1)];
  if (p.bird) {
    const water = /duck|mallard|goose|swan/.test(species), beak = water ? "#f2962e" : "#f0b93a";
    body.push(part(ball(16, 12), main, [0, ground + r * 1.1, 0], [-0.24, 0, 0], [r * 1.05, r * 1.02, l * 0.46], 0.3, main.clone().lerp(second, 0.2)), part(ball(12, 8), second, [0, ground + r * 0.8, l * 0.12], [0, 0, 0], [r * 0.86, r * 0.8, l * 0.32], 0.2), part(cone(8), dark.clone().lerp(main, 0.3), [0, ground + r * 1.7, -l * 0.5], [-1.05, 0, 0], [r * 0.62, l * 0.42, r * 0.2], 0.35));
    for (const s of [-1, 1]) body.push(part(ball(12, 8), main.clone().multiplyScalar(0.84), [s * r * 0.92, ground + r * 1.2, -l * 0.06], [-0.24, 0, s * 0.18], [r * 0.24, r * 0.62, l * 0.34], 0.35));
    const n = (p.neck ?? 0.2) * h, k = Math.max(0.055, r * (h > 1.2 ? 0.42 : 0.6));
    head.push(part(tube(0.72, 1, 10), /ostrich|emu/.test(species) ? second : main, [0, n * 0.5, 0], [0.14, 0, 0], [k * 0.66, n + k, k * 0.66], 0.3), part(ball(12, 10), /mallard/.test(species) ? "#1f7a4d" : main, [0, n + k * 0.5, k * 0.2], [0, 0, 0], k, 0.4), part(cone(8), beak, [0, n + k * 0.42, k * 1.5], [Math.PI / 2, 0, 0], [k * (water ? 0.55 : 0.32), k * 1.2, k * (water ? 0.22 : 0.32)], 0.6), ...eye(k * 0.7, n + k * 0.72, k * 0.66, k * 0.2), ...eye(-k * 0.7, n + k * 0.72, k * 0.66, k * 0.2));
    if (/chicken|rooster|hen|turkey/.test(species)) { for (let i = 0; i < 3; i++) head.push(part(ball(8, 6), "#e2372f", [0, n + k * 1.5 - i * k * 0.12, k * (0.55 - i * 0.5)], [0, 0, 0], [k * 0.2, k * 0.42, k * 0.3], 0.5)); head.push(part(ball(8, 6), "#e2372f", [0, n - k * 0.2, k * 1.05], [0, 0, 0], [k * 0.2, k * 0.36, k * 0.2], 0.5)); }
    m = { body: join(body), head: join(head), leg: join([part(tube(1, 1, 6), beak, [0, -ground / 2, 0], [0, 0, 0], [0.022 + l * 0.012, ground, 0.022 + l * 0.012], 0.4), part(ball(8, 5), beak, [0, -ground + 0.015, 0.05], [0, 0, 0], [0.05 + l * 0.02, 0.018, 0.08 + l * 0.03], 0.4)]), plan: p };
  } else {
    body.push(part(new THREE.CapsuleGeometry(r, l * 0.5, 8, 18), main.clone().multiplyScalar(0.86), [0, ground + r, 0], [Math.PI / 2, 0, 0], [1, 1, 1.04], G, main), part(ball(14, 10), second, [0, ground + r * 0.62, 0], [0, 0, 0], [r * 0.8, r * 0.62, l * 0.4], G));
    if (p.wool) for (let i = 0; i < 46; i++) { const y = 1 - ((i + 0.5) / 46) * 1.6, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; body.push(part(ball(8, 6), main.clone().multiplyScalar(0.96 + (i % 3) * 0.05), [Math.cos(a) * q * r * 0.98, ground + r + y * r * 0.95, Math.sin(a) * q * l * 0.46], [0, 0, 0], r * 0.34, 0.03)); }
    if (p.hump) body.push(part(ball(14, 10), main, [0, ground + r * 2, 0], [0, 0, 0], [r * 0.6, p.hump, l * 0.2], 0.15));
    if (/bison|yak|wisent|musk/.test(species)) body.push(part(ball(14, 10), dark, [0, ground + r * 1.35, l * 0.24], [0, 0, 0], [r * 1.08, r * 1.12, l * 0.27], 0.05));
    const spots = all[1] && all[1].n > all[0].n * 0.22 && /cattle|cow|dog|cat|goat|pig|pony|horse|leopard|jaguar|chital/.test(species);
    if (spots) for (let i = 0; i < 6; i++) { const a = i * 1.7 + 0.4; body.push(part(ball(10, 7), second, [Math.cos(a) * r * 0.52, ground + r + Math.abs(Math.sin(a)) * r * 0.52, (i / 5 - 0.5) * l * 0.7], [0, 0, 0], [r * 0.56, r * 0.5, r * 0.5], G)); }
    const k = (p.head ?? 1) * Math.max(0.07, Math.min(0.34, h * 0.2)), n = (p.neck ?? 0.3) * h * 0.62, z = n * 0.55, y = n * 0.8;
    head.push(part(new THREE.CapsuleGeometry(k * 0.74, Math.max(0.02, Math.hypot(y, z)), 6, 12), main, [0, y * 0.42, z * 0.4], [Math.atan2(z, y), 0, 0], [0.86, 1, 1.06], G), part(ball(16, 12), main, [0, y + k * 0.3, z + k * 0.35], [0, 0, 0], [k * 0.94, k, k * 1.06], G), part(ball(14, 10), second, [0, y + k * 0.02, z + k * (0.35 + 0.85 * (p.snout ?? 0.9))], [0.2, 0, 0], [k * 0.6, k * 0.52, k * 0.72 * (p.snout ?? 0.9)], 0.3), part(ball(9, 7), /pig|boar/.test(species) ? "#e58a8a" : black, [0, y + k * 0.12, z + k * (0.4 + 1.48 * (p.snout ?? 0.9))], [0, 0, 0], [k * (/pig|boar/.test(species) ? 0.4 : 0.22), k * (/pig|boar/.test(species) ? 0.34 : 0.16), k * 0.12], 0.9), ...eye(k * 0.68, y + k * 0.5, z + k * 0.98, k * 0.17), ...eye(-k * 0.68, y + k * 0.5, z + k * 0.98, k * 0.17));
    for (const s of [-1, 1]) {
      const rabbit = /rabbit|hare/.test(species), long = rabbit ? 1.5 : p.ear === "up" ? 0.72 : 0.6;
      if (p.trunk) head.push(part(ball(12, 8), main.clone().multiplyScalar(0.92), [s * k * 1.25, y + k * 0.35, z - k * 0.1], [0, s * 0.5, 0], [k * 0.75, k * 0.95, k * 0.1], G));
      else head.push(part(ball(10, 7), p.ear === "flop" ? dark.clone().lerp(main, 0.55) : main, [s * k * (p.ear === "flop" ? 1 : 0.55), y + k * (p.ear === "up" ? 1.05 + (rabbit ? 0.7 : 0) : p.ear === "round" ? 1.05 : 0.68), z + k * 0.1], [0, 0, p.ear === "flop" ? s * -1.15 : s * -0.26], [k * 0.27, k * long, k * 0.13], 0.2));
      if (p.horn === "cow") for (let i = 0; i < 4; i++) head.push(part(ball(9, 7), "#f1e6cd", [s * k * (0.68 + i * 0.27), y + k * (1.02 + i * i * 0.07), z + k * 0.2], [0, 0, 0], k * (0.2 - i * 0.034), 0.7));
      if (p.horn === "goat") for (let i = 0; i < 5; i++) head.push(part(ball(8, 6), "#8d7a62", [s * k * (0.36 + i * 0.05), y + k * (1.1 + i * 0.27 - i * i * 0.025), z + k * (0.2 - i * 0.2)], [0, 0, 0], k * (0.19 - i * 0.026), 0.5));
      if (p.horn === "antler") for (let i = 0; i < 6; i++) head.push(part(tube(0.8, 1, 6), "#c9a673", [s * k * (0.5 + i * 0.26), y + k * (1.4 + i * 0.36), z - k * 0.1], [i % 2 ? 0.7 : -0.1, 0, s * -0.6], [k * 0.1, k * 0.85, k * 0.1], 0.4));
      if (p.horn === "tusk") for (let i = 0; i < 6; i++) head.push(part(ball(8, 6), "#fbf3df", [s * k * (0.5 + i * 0.05), y - k * (0.5 + i * 0.14 - i * i * 0.05), z + k * (0.95 + i * 0.26)], [0, 0, 0], k * (0.19 - i * 0.02), 0.8));
      if (p.horn === "rhino" && s > 0) head.push(part(cone(10), "#d9ccb2", [0, y + k * 0.8, z + k * 1.75], [0.4, 0, 0], [k * 0.26, k * 1.1, k * 0.26], 0.6));
    }
    if (p.trunk) for (let i = 0; i < 8; i++) head.push(part(ball(10, 7), main.clone().multiplyScalar(0.95), [0, y - k * (0.1 + i * 0.34), z + k * (1.35 + Math.sin(i * 0.5) * 0.24)], [0, 0, 0], k * (0.4 - i * 0.024), G));
    if (p.mane) for (let i = 0; i < 6; i++) head.push(part(ball(9, 7), dark, [0, y * (i / 5) + k * (0.2 + i * 0.15), z * (i / 5) - k * (0.66 - i * 0.04)], [0, 0, 0], [k * 0.22, k * 0.44, k * 0.36], 0.3));
    if (species === "lion") for (let i = 0; i < 12; i++) head.push(part(ball(9, 7), dark, [Math.cos(i * 0.52) * k * 1.05, y + k * 0.3 + Math.sin(i * 0.52) * k * 1.05, z - k * 0.05], [0, 0, 0], k * 0.44, 0.1));
    const thick = Math.max(0.035, r * (p.trunk ? 0.42 : 0.3)), tail = p.tail === "horse" ? [part(new THREE.CapsuleGeometry(r * 0.2, h * 0.42, 5, 9), dark, [0, -h * 0.24, -0.05], [0.24, 0, 0], 1, 0.35)] : p.tail === "bush" ? [part(ball(12, 9), main, [0, h * 0.2, -l * 0.15], [0.85, 0, 0], [r * 0.34, h * 0.36, r * 0.34], 0.15, second)] : p.tail === "tuft" ? [part(tube(0.7, 1, 7), main, [0, -h * 0.18, -0.04], [0.2, 0, 0], [r * 0.09, h * 0.42, r * 0.09], G), part(ball(8, 6), dark, [0, -h * 0.4, -0.1], [0, 0, 0], [r * 0.16, r * 0.3, r * 0.16], 0.1)] : p.tail === "curl" ? [part(new THREE.TorusGeometry(r * 0.24, r * 0.07, 6, 12, 5), main, [0, r * 0.16, -0.03], [0, Math.PI / 2, 0], 1, G)] : [part(ball(9, 7), second, [0, 0.02, -0.02], [0, 0, 0], r * 0.34, 0.05)];
    m = { body: join(body), head: join(head), leg: join([part(new THREE.CapsuleGeometry(thick, Math.max(0.02, ground - thick), 5, 10), main.clone().multiplyScalar(0.9), [0, -ground / 2 + thick * 0.4, 0], [0, 0, 0], 1, G), part(tube(0.9, 1.1, 10), /cat|dog|fox|wolf|bear|lion|rabbit/.test(species) ? second : "#3a2b28", [0, -ground + thick * 0.55, thick * 0.15], [0, 0, 0], [thick * 1.02, thick * 1.1, thick * 1.12], 0.5)]), tail: join(tail), plan: p };
  }
  moulds.set(key, m);
  return m;
}
const YAW: Record<string, number> = { north: Math.PI, south: 0, east: Math.PI / 2, west: -Math.PI / 2, northeast: Math.PI * 0.75, southeast: Math.PI * 0.25, southwest: -Math.PI * 0.25, northwest: -Math.PI * 0.75 };

export class Beast {
  readonly group = new THREE.Group();
  private body = new THREE.Group();
  private head: THREE.Mesh;
  private tail?: THREE.Mesh;
  private legs: THREE.Mesh[] = [];
  private plan: Plan;
  private stride = 0; private yaw = NaN; private speed = 0; private at = new THREE.Vector3(NaN, 0, 0); private nod = 0; private drop = 0;
  seen = 0;
  constructor(readonly species: string, art: Pixels | undefined, key: string, private seed: number) {
    const m = mould(species, art, key), p = (this.plan = m.plan), mat = coat(), add = (g: THREE.BufferGeometry, to: THREE.Object3D) => { const q = new THREE.Mesh(g, mat); q.castShadow = q.receiveShadow = true; to.add(q); return q; }, r = p.l * 0.24 * (p.fat ?? 1), ground = p.h * (p.bird ? 0.42 : 0.46);
    add(m.body, this.body);
    this.head = add(m.head, this.body);
    this.head.position.set(0, ground + r * (p.bird ? 1.6 : 1.25), p.l * (p.bird ? 0.34 : 0.33));
    if (m.tail) { this.tail = add(m.tail, this.body); this.tail.position.set(0, ground + r * 1.5, -p.l * 0.44); }
    for (const [x, z] of p.bird ? [[0.5, 0], [-0.5, 0]] : [[0.62, 0.3], [-0.62, 0.3], [0.62, -0.3], [-0.62, -0.3]]) { const leg = add(m.leg, this.group); leg.position.set(x * r, ground + 0.02, z * p.l); this.legs.push(leg); }
    this.group.add(this.body);
  }
  update(x: number, y: number, z: number, facing: string, state: string, scale: number, t: number, dt: number) {
    if (Number.isNaN(this.at.x)) this.at.set(x, y, z);
    const dx = x - this.at.x, dz = z - this.at.z, step = Math.hypot(dx, dz), v = dt > 0 && step < 2 ? step / dt : 0;
    this.speed += (v - this.speed) * (1 - Math.exp(-dt * 10));
    this.at.set(x, y, z);
    const goal = step > 0.004 && this.speed > 0.3 ? Math.atan2(dx, dz) : (YAW[facing] ?? 0);
    if (Number.isNaN(this.yaw)) this.yaw = goal;
    this.yaw += Math.atan2(Math.sin(goal - this.yaw), Math.cos(goal - this.yaw)) * (1 - Math.exp(-dt * 7));
    const go = Math.min(1, this.speed / 1.2), p = this.plan, run = Math.min(1, this.speed / 7);
    this.stride += (step * 3.4) / Math.max(0.35, p.h);
    const a = Math.sin(this.stride), swing = go * (0.5 + run * 0.35), resting = /rest|sleep|lie/.test(state), low = /graze|forage|drink|feed|peck/.test(state) && go < 0.3;
    this.drop += ((resting ? p.h * (p.bird ? 0.36 : 0.44) : 0) - this.drop) * (1 - Math.exp(-dt * 4));
    if (p.bird) { this.legs[0].rotation.x = a * swing; this.legs[1].rotation.x = -a * swing; } else [a, -a, -a, a].forEach((q, i) => { this.legs[i].rotation.x = resting ? (i < 2 ? -1.35 : 1.35) : q * swing; });
    for (const leg of this.legs) leg.visible = !resting;
    const peck = low ? (p.bird ? Math.max(0, Math.sin(t * 5 + this.seed)) * 1.5 : 1.02 + Math.sin(t * 2.2 + this.seed) * 0.08) : 0;
    this.nod += (peck - this.nod) * (1 - Math.exp(-dt * (p.bird ? 14 : 4)));
    this.head.rotation.set(this.nod + (p.bird ? Math.sin(this.stride * 2) * 0.14 * go : 0), low || go > 0.3 ? 0 : Math.sin(t * 0.6 + this.seed) * 0.35, 0);
    if (this.tail) this.tail.rotation.set(0, Math.sin(t * (/dog/.test(this.species) ? 11 : 2.4) + this.seed) * 0.4, 0);
    this.body.position.y = -this.drop + Math.abs(Math.cos(this.stride)) * 0.03 * go + (p.hop ? Math.abs(Math.sin(this.stride * 0.7)) * 0.22 * go : 0);
    this.body.rotation.x = run * a * 0.07;
    this.body.rotation.z = Math.sin(this.stride) * 0.035 * go;
    // Breathing, and a give in the back at every stride.
    const breath = Math.sin(t * (resting ? 1.5 : 2.4) + this.seed) * 0.014, give = Math.abs(Math.sin(this.stride)) * 0.035 * go;
    this.body.scale.set(1 + breath + give * 0.5, 1 + breath * 1.4 - give, 1 - breath * 0.4 + give * 0.4);
    this.group.position.set(x, y, z);
    this.group.rotation.y = this.yaw;
    this.group.scale.setScalar(scale);
  }
}
