import { Studio, inStudio } from "../render/diorama/bust";
import { Person } from "../render/diorama/people";
import { carry, heldFor } from "../render/diorama/held";
import type { PosedFigure } from "../render/characters/world";
import type { CarriedArt } from "../render/characters/props";

/** Character Lab uses the game rig, with its position reset after each step. */
export class CharacterStudio {
  private room = new Studio();
  private who?: Person;
  private last?: PosedFigure;
  private art?: CarriedArt;
  private clock = 0;
  private x = 0;
  private z = 0;
  private lastPaint = 0;

  constructor(parent: HTMLElement) {
    const canvas = this.room.renderer.domElement;
    canvas.setAttribute("aria-label", "3D character preview");
    this.room.renderer.setSize(800, 640, false);
    this.room.camera.aspect = 800 / 640;
    parent.append(canvas);
  }

  draw(p: PosedFigure, art: CarriedArt | undefined, zoom: number, now: number, playing: boolean) {
    const last = this.last, camera = this.room.camera;
    const fresh = !this.who || last?.appearance !== p.appearance || last?.age !== p.age;
    if (fresh) {
      this.unseat();
      this.who = new Person(p.appearance, p.age, "lab");
      this.who.portrait = "moving";
      this.room.scene.add(this.who.group);
      this.room.aim(this.who, "full");
    }
    const who = this.who!;
    const recast = fresh || last?.prop !== p.prop || this.art !== art;
    if (recast) {
      this.art = art;
      const item = p.prop ? heldFor(p.prop, () => {
        if (!art) return;
        const { image, width, height } = art;
        return { w: width, h: height, data: image.getContext("2d")!.getImageData(0, 0, width, height).data };
      }) : undefined;
      carry(who, p.prop, item);
    }
    const changed = recast || last?.pose !== p.pose || last?.facing !== p.facing;
    if (!playing && !changed && last?.frame === p.frame && camera.zoom === zoom / 5) return;
    this.last = p;
    camera.zoom = zoom / 5;
    camera.updateProjectionMatrix();
    const dt = Math.min(0.05, (now - this.lastPaint) / 1000);
    this.lastPaint = now;
    const speed = p.pose === "run" ? 6 : /^(walk|carry|bear|wade|push|pull)$/.test(p.pose) ? 2.3 : 0;
    const yaw = (4 - p.facing) * Math.PI / 4;
    const step = (delta: number) => {
      this.clock += delta;
      this.x += Math.sin(yaw) * speed * delta;
      this.z += Math.cos(yaw) * speed * delta;
      who.update(p, this.x, 0, this.z,
        0, this.clock, delta, who.held?.bearing === "arms");
      who.group.position.x = who.group.position.z = 0;
    };
    inStudio(() => {
      if (changed) for (let i = 0; i < 20; i++) step(1 / 60);
      else if (playing) step(dt);
      else for (let i = 0; i < 8; i++) step(1 / 60);
      this.room.draw();
    }, this.clock);
  }

  private unseat() {
    this.who?.group.removeFromParent();
    this.who?.dispose();
  }

  dispose() {
    this.unseat();
    this.room.renderer.domElement.remove();
    this.room.dispose();
  }
}
