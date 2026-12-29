import * as THREE from "three";
import { ball, block, cone, part, tube, turned } from "./clay";
import { hash } from "./pixels";
import { fenceParts, place, Press } from "./plants";

export type WallPart = { x: number; y: number; frame: string };
const STONE = ["#c9b793", "#e9dabb"], MUD = ["#b98a58", "#deb27d"], EARTH = ["#8c7a4e", "#a9a05e"], TIMBER = ["#7d5230", "#b98048"];
const coloursOf = (m: string) => (/mud|adobe|brick|pise|rammed/.test(m) ? MUD : /earth|turf|bank/.test(m) ? EARTH : /pal|timber|wood|stock|log/.test(m) ? TIMBER : STONE);

/** Town walls, towers and gates, a tile at a time. */
export function wallPiece(press: Press, p: WallPart, y: number) {
  const x = p.x + 0.5, z = p.y + 0.5, kind = p.frame.split("-")[1] ?? "", [low, high] = coloursOf(kind), tint = new THREE.Color().setScalar(0.93 + hash(p.x, p.y, 3) * 0.1);
  if (p.frame === "wall-none") return;
  if (p.frame === "fence") return void press.put("fence", fenceParts, place(x, y, z));
  if (/^(hedge|wattle|hurdle)/.test(p.frame)) return void press.put("fence", fenceParts, place(x, y, z));
  if (p.frame.startsWith("wall-")) {
    const mask = Number(/-(\d+)/.exec(p.frame)?.[1] ?? 10);
    if (low === TIMBER[0]) { const vert = !!(mask & 5) && !(mask & 10); for (let i = 0; i < 3; i++) press.put("stake", () => ({ parts: [part(tube(0.94, 1, 10), TIMBER[0], [0, 1.05, 0], [0, 0, 0], [0.17, 2.1, 0.17], 0.2, TIMBER[1]), part(cone(10), "#e2b57c", [0, 2.24, 0], [0, 0, 0], [0.165, 0.32, 0.165], 0.2)], mat: "solid" }), place(x + (vert ? 0 : (i - 1) / 3), y - 0.05, z + (vert ? (i - 1) / 3 : 0), hash(p.x, i, 5) * 6, [1, 0.94 + hash(p.x, p.y, i) * 0.12, 1]), tint); return; }
    const arms: [number, number][] = [];
    if (mask & 1) arms.push([0, -1]); if (mask & 2) arms.push([1, 0]); if (mask & 4) arms.push([0, 1]); if (mask & 8) arms.push([-1, 0]);
    press.put(`wall:${low}`, () => ({ parts: [part(block(0.94, 2.3, 0.94, 0.08), low, [0, 1.12, 0], [0, 0, 0], 1, 0.12, high), part(block(1.06, 0.18, 1.06, 0.3), high, [0, 2.3, 0], [0, 0, 0], 1, 0.2), part(block(1.02, 0.34, 1.02, 0.2), low, [0, 0.14, 0], [0, 0, 0], 1, 0.12)], mat: "solid" }), place(x, y - 0.06, z), tint);
    for (const [dx, dz] of arms) press.put(`arm:${low}`, () => ({ parts: [part(block(0.62, 2.28, 0.9, 0.06), low, [0, 1.12, 0], [0, 0, 0], 1, 0.12, high), part(block(0.62, 0.17, 1.02, 0.2), high, [0, 2.3, 0], [0, 0, 0], 1, 0.2)], mat: "solid" }), place(x + dx * 0.27, y - 0.06, z + dz * 0.27, dx ? 0 : Math.PI / 2), tint);
    if ((p.x + p.y) % 2 === 0) press.put(`merlon:${low}`, () => ({ parts: [part(block(0.52, 0.46, 0.34, 0.2), high, [0, 2.6, 0.32], [0, 0, 0], 1, 0.2, "#fff4dc")], mat: "solid" }), place(x, y - 0.06, z, arms.some(([dx]) => dx) ? 0 : Math.PI / 2), tint);
    return;
  }
  if (p.frame.startsWith("tower-")) return void press.put(`tower:${low}`, () => ({ parts: [part(turned([[1.05, 0], [0.98, 0.4], [0.94, 3.1], [1.1, 3.3], [1.1, 3.62], [0, 3.62]], 24), low, [0, 0, 0], [0, 0, 0], 1, 0.12, high), ...Array.from({ length: 9 }, (_, i) => part(block(0.4, 0.42, 0.26, 0.22), high, [Math.cos(i * 0.698) * 0.98, 3.8, Math.sin(i * 0.698) * 0.98], [0, -i * 0.698 + Math.PI / 2, 0], 1, 0.2, "#fff4dc")), part(ball(8, 6), "#231c26", [0, 2.1, 0.93], [0, 0, 0], [0.09, 0.26, 0.06], 0.1)], mat: "solid" }), place(x, y - 0.08, z), tint);
  if (p.frame.startsWith("gate-")) {
    if (/pier|side/.test(p.frame)) return void press.put(`pier:${low}`, () => ({ parts: [part(block(1.1, 3, 1.1, 0.08), low, [0, 1.5, 0], [0, 0, 0], 1, 0.12, high), part(block(1.28, 0.24, 1.28, 0.3), high, [0, 3.05, 0], [0, 0, 0], 1, 0.2)], mat: "solid" }), place(x, y - 0.06, z), tint);
    const n = Number(/-(\d+)$/.exec(p.frame)?.[1] ?? 4) || 4;
    press.put(`gatehouse:${low}:${n}`, () => ({ parts: [...[-1, 1].map((s) => part(block(1.2, 3.4, 1.5, 0.08), low, [s * (n / 2 + 0.55), 1.7, 0], [0, 0, 0], 1, 0.12, high)), part(block(n + 2.3, 1.1, 1.5, 0.12), low, [0, 3.2, 0], [0, 0, 0], 1, 0.12, high), ...Array.from({ length: n + 2 }, (_, i) => part(block(0.5, 0.44, 0.4, 0.2), high, [-n / 2 - 0.6 + i * 1.02, 3.94, 0.5], [0, 0, 0], 1, 0.2, "#fff4dc"))], mat: "solid" }), place(x, y - 0.06, z), tint);
  }
}
