import * as THREE from "three";
import { ball, clay, cone, join, part, ring, tube } from "./clay";

/** Signs laid over the model: names, coins over traders, where a click will take you. */
export class Marks {
  readonly layer = document.createElement("div");
  private tags = new Map<string, { el: HTMLElement; text: string }>();
  private target: THREE.Mesh; private aim: THREE.Mesh; private coins: THREE.Mesh[] = []; private picked: THREE.Mesh;
  private coin = join([part(tube(1, 1, 22), "#ffc93c", [0, 0, 0], [Math.PI / 2, 0, 0], [0.2, 0.07, 0.2], 0.95), part(tube(1, 1, 22), "#ffe58f", [0, 0, 0], [Math.PI / 2, 0, 0], [0.13, 0.085, 0.13], 0.95)]);
  private gold = clay({ vertex: true, gloss: true, snow: false });
  constructor(private world: THREE.Scene, holder: HTMLElement) {
    this.layer.className = "diorama-tags";
    this.layer.setAttribute("aria-hidden", "true");
    holder.append(this.layer);
    const flat = (c: string, o: number) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
    this.target = new THREE.Mesh(ring(0.07, 32), flat("#fff6c8", 0.5));
    this.picked = new THREE.Mesh(ring(0.1, 40), flat("#ffd75e", 0.95));
    this.aim = new THREE.Mesh(join([part(cone(4), "#ffcf3d", [0, 0, 0], [Math.PI, Math.PI / 4, 0], [0.2, 0.34, 0.2], 0.9), part(ball(8, 6), "#fff0b0", [0, 0.2, 0], [0, 0, 0], 0.06, 0.9)]), this.gold);
    for (const m of [this.target, this.picked]) m.rotation.x = Math.PI / 2;
    for (const m of [this.target, this.picked, this.aim]) { m.visible = false; m.renderOrder = 3; world.add(m); }
  }
  ground(which: "target" | "picked", at: THREE.Vector3 | undefined, size: number, t: number) {
    const m = this[which];
    m.visible = !!at;
    if (!at) return;
    m.position.copy(at).setY(at.y + 0.05);
    m.scale.set(size * (1 + Math.sin(t * 6) * 0.05), size * (1 + Math.sin(t * 6) * 0.05), 0.24);
  }
  guide(at: THREE.Vector3 | undefined, t: number) { this.aim.visible = !!at; if (at) { this.aim.position.copy(at).setY(at.y + 0.25 + Math.abs(Math.sin(t * 3)) * 0.18); this.aim.rotation.y = t * 1.6; } }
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
  dispose() { this.layer.remove(); this.world.remove(this.target, this.picked, this.aim, ...this.coins); }
}
