import * as THREE from "three";
import type { CueGlyph } from "../cue-marks";
import { ball, clay, cone, join, part, ring, tube } from "./clay";

type Glyph = CueGlyph | "sleep";
const plump = (draw: (s: THREE.Shape) => void, c: string, depth = 0.05) => { const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 14 }); return part(g, c, [0, 0, -depth / 2], [0, 0, 0], 1, 0.75); };
/** Feelings as small toys over a head. Each is about a third of a unit high and stands on its middle. */
const GLYPHS: Record<Glyph, () => THREE.BufferGeometry[]> = {
  bang: () => [part(tube(1.5, 0.75, 14), "#e8402c", [0, 0.07, 0], [0, 0, 0], [0.055, 0.24, 0.055], 0.8, "#ff7a55"), part(ball(12, 9), "#ff7a55", [0, 0.19, 0], [0, 0, 0], [0.083, 0.05, 0.083], 0.8), part(ball(12, 9), "#e8402c", [0, -0.13, 0], [0, 0, 0], 0.052, 0.8)],
  query: () => [part(new THREE.TorusGeometry(0.085, 0.036, 9, 18, 4.3), "#3f86d9", [0, 0.1, 0], [0, 0, -1.4], 1, 0.8), part(new THREE.CapsuleGeometry(0.036, 0.05, 4, 9), "#3f86d9", [0, -0.025, 0], [0, 0, 0], 1, 0.8), part(ball(12, 9), "#3f86d9", [0, -0.14, 0], [0, 0, 0], 0.045, 0.8)],
  heart: () => [plump((s) => { s.moveTo(0, -0.13); s.bezierCurveTo(-0.2, 0.02, -0.15, 0.15, -0.07, 0.15); s.bezierCurveTo(-0.02, 0.15, 0, 0.11, 0, 0.09); s.bezierCurveTo(0, 0.11, 0.02, 0.15, 0.07, 0.15); s.bezierCurveTo(0.15, 0.15, 0.2, 0.02, 0, -0.13); }, "#ff5a86")],
  vein: () => [0, 1, 2, 3].map((i) => part(new THREE.TorusGeometry(0.075, 0.026, 7, 10, 1.57), "#e0342a", [(i % 3 ? 1 : -1) * 0.105, (i < 2 ? 1 : -1) * 0.105, 0], [0, 0, [-1.57, 3.14, 1.57, 0][i]], 1, 0.8)),
  dots: () => [-1, 0, 1].map((i) => part(ball(12, 9), "#fbf6ea", [i * 0.12, 0, 0], [0, 0, 0], 0.045, 0.7)),
  clang: () => [plump((s) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 0.075 : 0.18; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(r, 0); } }, "#ffd24a", 0.03)],
  sweat: () => [part(ball(14, 10), "#4fb0ee", [0, -0.04, 0], [0, 0, 0], [0.075, 0.08, 0.07], 1), part(cone(14), "#7accf8", [0, 0.07, 0], [0, 0, 0], [0.066, 0.16, 0.062], 1)],
  star: () => [plump((s) => { for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.075 : 0.165; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(0, r); } }, "#ffd13a")],
  note: () => [part(ball(12, 9), "#f0a52c", [-0.05, -0.11, 0], [0, 0, 0.4], [0.065, 0.048, 0.05], 0.8), part(tube(1, 1, 8), "#f0a52c", [0.008, 0.02, 0], [0, 0, 0], [0.015, 0.26, 0.015], 0.8), part(ball(10, 7), "#ffc45a", [0.06, 0.11, 0], [0, 0, -0.7], [0.075, 0.026, 0.022], 0.8)],
  gloom: () => [part(ball(12, 9), "#6a6a96", [-0.08, 0.06, 0], [0, 0, 0], [0.09, 0.07, 0.07], 0.3), part(ball(12, 9), "#7c7ca8", [0.06, 0.08, 0], [0, 0, 0], [0.11, 0.09, 0.08], 0.3), ...[-1, 0, 1].map((i) => part(tube(1, 1, 5), "#8fb4e0", [i * 0.07, -0.08, 0], [0, 0, 0.12], [0.011, 0.11, 0.011], 0.6))],
  spiral: () => [part(new THREE.TorusGeometry(0.11, 0.028, 7, 20, 4.8), "#b57ad9", [0, 0, 0], [0, 0, 0], 1, 0.8), part(new THREE.TorusGeometry(0.052, 0.025, 7, 14, 4.4), "#d09af0", [0, 0, 0], [0, 0, 2.4], 1, 0.8)],
  sleep: () => [part(new THREE.CapsuleGeometry(0.022, 0.13, 4, 8), "#fbf6ea", [0, 0.09, 0], [0, 0, Math.PI / 2], 1, 0.5), part(new THREE.CapsuleGeometry(0.022, 0.19, 4, 8), "#fbf6ea", [0, 0, 0], [0, 0, -0.72], 1, 0.5), part(new THREE.CapsuleGeometry(0.022, 0.13, 4, 8), "#fbf6ea", [0, -0.09, 0], [0, 0, Math.PI / 2], 1, 0.5)],
};
const forms = new Map<Glyph, THREE.BufferGeometry>(), form = (g: Glyph) => { let f = forms.get(g); if (!f) forms.set(g, (f = join(GLYPHS[g]()))); return f; };

/** Clip before dividing by depth so an arrow never reverses behind the camera. */
export function guideEdge(at: THREE.Vector3, camera: THREE.Camera, w: number, h: number) {
  const p = new THREE.Vector4(at.x, at.y, at.z, 1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
  const x = p.x * w / 2, y = -p.y * h / 2, pad = 24;
  const reach = Math.max(Math.abs(x) / (w / 2 - pad), Math.abs(y) / (h / 2 - pad));
  if (!reach || (reach <= p.w && Math.abs(p.z) <= p.w)) return;
  return { x: w / 2 + x / reach, y: h / 2 + y / reach, angle: Math.atan2(y, x) };
}

/** Signs laid over the model: names, coins over traders, where a click will take you. */
export class Marks {
  readonly layer = document.createElement("div");
  private arrow = document.createElement("i");
  private reticle = document.createElement("i");
  private sight = document.createElement("i");
  private tags = new Map<string, { el: HTMLElement; text: string }>();
  private target: THREE.Mesh; private aim: THREE.Mesh; private coins: THREE.Mesh[] = []; private picked: THREE.Mesh;
  private coin = join([part(tube(1, 1, 22), "#ffc93c", [0, 0, 0], [Math.PI / 2, 0, 0], [0.2, 0.07, 0.2], 0.95), part(tube(1, 1, 22), "#ffe58f", [0, 0, 0], [Math.PI / 2, 0, 0], [0.13, 0.085, 0.13], 0.95)]);
  private gold = clay({ vertex: true, gloss: true, snow: false });
  constructor(private world: THREE.Scene, holder: HTMLElement) {
    this.layer.className = "diorama-tags";
    this.layer.setAttribute("aria-hidden", "true");
    this.arrow.className = "diorama-arrow";
    this.reticle.className = "diorama-reticle";
    this.sight.className = "diorama-sight";
    this.arrow.hidden = this.reticle.hidden = this.sight.hidden = true;
    this.layer.append(this.arrow, this.reticle, this.sight);
    const flat = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
    this.target = new THREE.Mesh(ring(0.07, 32), flat("#fff6c8", 0.5));
    this.picked = new THREE.Mesh(ring(0.1, 40), flat("#ffd75e", 0.95));
    this.aim = new THREE.Mesh(join([part(cone(4), "#ffcf3d", [0, 0, 0], [Math.PI, Math.PI / 4, 0], [0.2, 0.34, 0.2], 0.9), part(ball(8, 6), "#fff0b0", [0, 0.2, 0], [0, 0, 0], 0.06, 0.9)]), this.gold);
    for (const m of [this.target, this.picked]) m.rotation.x = Math.PI / 2;
    for (const m of [this.target, this.picked, this.aim]) { m.visible = false; m.renderOrder = 3; world.add(m); }
    holder.append(this.layer);
  }
  ground(which: "target" | "picked", at: THREE.Vector3 | undefined, size: number, t: number) {
    const m = this[which];
    m.visible = !!at;
    if (!at) return;
    m.position.copy(at).setY(at.y + 0.05);
    m.scale.set(size * (1 + Math.sin(t * 6) * 0.05), size * (1 + Math.sin(t * 6) * 0.05), 0.24);
  }
  private signs = new Map<string, THREE.Mesh>(); private loose: { mesh: THREE.Mesh; age: number; life: number; seed: number }[] = [];
  private toy = clay({ vertex: true, gloss: true, snow: false, rim: true, double: true });
  /** What people feel, popping up over them, bobbing and shrinking away. Times are in seconds. */
  feelings(list: { id: string; glyph: Glyph; at: THREE.Vector3; age: number; left: number }[], t: number, tilt: number, yaw: number) {
    const keep = new Set<string>();
    for (const f of list) {
      const id = `${f.id}:${f.glyph}`; keep.add(id); let m = this.signs.get(id);
      if (!m) { this.signs.set(id, (m = new THREE.Mesh(form(f.glyph), this.toy))); m.castShadow = true; m.rotation.order = "YXZ"; this.world.add(m); }
      const u = Math.min(1, f.age / 0.32), pop = u < 1 ? 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2 : 1, beat = f.glyph === "heart" ? 1 + Math.max(0, Math.sin(t * 9)) * 0.14 : f.glyph === "vein" ? 1 + Math.sin(t * 22) * 0.1 : 1, k = Math.max(0.001, pop * beat * Math.min(1, f.left / 0.16)) * 1.25;
      m.position.copy(f.at); m.position.y += 0.26 + Math.sin(t * 5) * 0.025 + (f.glyph === "bang" ? Math.max(0, Math.sin(Math.min(1, f.age / 0.4) * Math.PI)) * 0.16 : 0); if (f.glyph === "sweat") { m.position.x += 0.26; m.position.y -= 0.12 + ((f.age * 1.2) % 1) * 0.14; }
      m.scale.setScalar(k); m.rotation.set(-tilt, yaw, f.glyph === "note" ? Math.sin(t * 7) * 0.24 : f.glyph === "bang" || f.glyph === "vein" ? Math.sin(t * 24) * 0.09 : f.glyph === "query" ? Math.sin(t * 3) * 0.16 : f.glyph === "spiral" ? t * -5 : 0);
      if (f.glyph === "star") m.rotation.y = t * 4;
    }
    for (const [id, m] of this.signs) if (!keep.has(id)) { this.world.remove(m); this.signs.delete(id); }
  }
  /** Lets one go to drift up and away: a note from a lute, a breath of sleep. */
  float(glyph: Glyph, at: THREE.Vector3, seed: number, life = 1.7) { if (this.loose.length > 24) return; const mesh = new THREE.Mesh(form(glyph), this.toy); mesh.position.copy(at); mesh.rotation.order = "YXZ"; this.world.add(mesh); this.loose.push({ mesh, age: 0, life, seed }); }
  drift(dt: number, tilt: number, yaw: number) { this.loose = this.loose.filter((o) => { o.age += dt; const u = o.age / o.life; if (u >= 1) { this.world.remove(o.mesh); return false; } o.mesh.position.y += dt * 0.55; o.mesh.position.x += Math.sin(o.age * 4 + o.seed) * dt * 0.35; o.mesh.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.5 * 0.95)); o.mesh.rotation.set(-tilt, yaw, Math.sin(o.age * 5 + o.seed) * 0.3); return true; }); }
  guide(at: THREE.Vector3 | undefined, t: number, camera: THREE.Camera, w: number, h: number) {
    if (!at && !this.aim.visible && this.arrow.hidden) return;
    if (at) {
      this.aim.position.copy(at).setY(at.y + 1.85 + Math.abs(Math.sin(t * 3)) * 0.18);
      this.aim.rotation.y = t * 1.6;
    }
    const edge = at && guideEdge(this.aim.position, camera, w, h);
    this.aim.visible = !!at && !edge;
    if (this.arrow.hidden === !!edge) this.arrow.hidden = !edge;
    if (edge) this.arrow.style.transform = `translate(${edge.x}px,${edge.y}px) rotate(${edge.angle}rad)`;
  }
  action(at: THREE.Vector3 | undefined, kind: "walk" | "miss" | "aim" | "creature", hand: THREE.Vector3, camera: THREE.Camera, w: number, h: number) {
    const { reticle, sight } = this;
    if (!at && reticle.hidden) return;
    const p = at?.project(camera);
    if (!p || Math.abs(p.z) > 1) { reticle.hidden = sight.hidden = true; return; }
    const x = (1 + p.x) * w / 2, y = (1 - p.y) * h / 2;
    if (reticle.hidden) reticle.hidden = false;
    if (reticle.dataset.kind !== kind) reticle.dataset.kind = kind;
    reticle.style.transform = `translate(${x}px,${y}px)`;
    const aiming = kind === "aim" || kind === "creature";
    if (sight.hidden === aiming) sight.hidden = !aiming;
    if (!aiming) return;
    const from = hand.clone().setY(hand.y + 1).project(camera);
    const dx = (from.x - p.x) * w / 2, dy = (p.y - from.y) * h / 2;
    sight.style.transform = `translate(${x}px,${y}px) rotate(${Math.atan2(dy, dx)}rad) scaleX(${Math.max(0, Math.hypot(dx, dy) - 12)})`;
  }
  traders(at: THREE.Vector3[], t: number) {
    while (this.coins.length < at.length) { const m = new THREE.Mesh(this.coin, this.gold); this.world.add(m); this.coins.push(m); }
    this.coins.forEach((m, i) => { m.visible = i < at.length; if (at[i]) { m.position.copy(at[i]); m.position.y += Math.sin(t * 2.4 + i) * 0.05; m.rotation.y = t * 1.8 + i; } });
  }
  labels(list: { id: string; text: string; tone: string; at: THREE.Vector3 }[], camera: THREE.Camera, w: number, h: number) {
    const keep = new Set<string>();
    for (const l of list) {
      const p = l.at.clone().project(camera);
      if (Math.abs(p.x) > 1.05 || Math.abs(p.y) > 1.05) continue;
      keep.add(l.id);
      let tag = this.tags.get(l.id);
      if (!tag) { const el = document.createElement("span"); el.className = "diorama-tag"; this.layer.append(el); this.tags.set(l.id, (tag = { el, text: "" })); }
      if (tag.text !== l.text) { tag.text = tag.el.textContent = l.text; tag.el.dataset.tone = l.tone; }
      tag.el.style.transform = `translate(-50%, -100%) translate(${((p.x * 0.5 + 0.5) * w).toFixed(1)}px, ${((-p.y * 0.5 + 0.5) * h).toFixed(1)}px)`;
    }
    for (const [id, t] of this.tags) if (!keep.has(id)) { t.el.remove(); this.tags.delete(id); }
  }
  dispose() {
    this.layer.remove();
    this.world.remove(this.target, this.picked, this.aim, ...this.coins, ...this.signs.values(), ...this.loose.map((o) => o.mesh));
    this.coin.dispose();
    this.aim.geometry.dispose();
    this.gold.dispose();
    this.toy.dispose();
    for (const m of [this.target, this.picked]) (m.material as THREE.Material).dispose();
  }
}
