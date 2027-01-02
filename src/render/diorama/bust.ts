import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import type { PosedFigure } from "../characters/world";
import { lampUniforms, shared, studio } from "./clay";
import { Person } from "./people";

type View = "bust" | "full";

/** The world's hour, weather, walls and camera live in uniforms every material reads. The studio borrows them for one drawing. */
export function inStudio(draw: () => void, elapsed = 0) {
  const { uDay, uSnow, uWet, uRoom, uView, uTime } = shared, { uLamps } = lampUniforms;
  const was = [uDay.value, uSnow.value, uWet.value, uLamps.value, uTime.value], room = uRoom.value.clone(), view = uView.value.clone();
  [uDay.value, uSnow.value, uWet.value, uLamps.value, uTime.value] = [1, 0, 0, 0, elapsed];
  uRoom.value.set(-1e5, -1e5, 1e5, 1e5);
  uView.value.set(0, 1);
  try { draw(); } finally {
    [uDay.value, uSnow.value, uWet.value, uLamps.value, uTime.value] = was;
    uRoom.value.copy(room);
    uView.value.copy(view);
  }
}

/** A plain lit room for one person at a time, for the interface. */
export class Studio {
  readonly renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  readonly camera = new THREE.PerspectiveCamera(20, 1, 0.1, 30);
  readonly scene = new THREE.Scene();
  private environment = studio(this.renderer);
  constructor() {
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    const sun = new THREE.DirectionalLight("#fff0d8", 2.5), back = new THREE.DirectionalLight("#9cc4ff", 1.6);
    sun.position.set(-3.3, 5.4, 3.7);
    sun.target.position.y = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, { left: -1.5, right: 1.5, top: 1.5, bottom: -1.5, near: 3, far: 10 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.006;
    sun.shadow.radius = 3;
    sun.shadow.intensity = 0.65;
    back.position.set(3, 3, -4);
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = 0.55;
    this.scene.add(sun, sun.target, back, new THREE.HemisphereLight("#fff6e6", "#7a5a4a", 0.7));
  }
  aim(who: Person, view: View) {
    const top = who.dressedHeight, tall = who.tall, hat = top - tall;
    const centre = view === "bust" ? tall * 0.72 + hat * 0.44 : top * 0.51;
    const span = view === "bust" ? tall * 0.74 + hat * 1.12 : top * 1.13;
    this.camera.position.set(0, centre + tall * (view === "bust" ? 0.055 : 0.19), span / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))));
    this.camera.lookAt(0, centre, 0);
  }
  draw() { this.renderer.render(this.scene, this.camera); }
  dispose() {
    for (const child of this.scene.children) if (child instanceof THREE.DirectionalLight) child.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    // Browsers allow only so many live contexts, and the game holds several.
    this.renderer.forceContextLoss();
  }
}

/** Six is toward the viewer and five a little to their right, on a clock seen from above. */
const facingAt = (hour: number) => 4 - ((6 - hour) * 2) / 3;

const KEPT = 40;
const made = new Map<string, Promise<HTMLCanvasElement>>();
let room: Studio | undefined, closing = 0, line: Promise<unknown> = Promise.resolve();

/** A person's head and shoulders as the 3D view models them. Drawn once for each look, and one at a time so a household does not hold up a frame. */
export function bust(appearance: CharacterAppearance, age: number | undefined, id: string, size = 320) {
  const key = `${id}:${age}:${size}:${JSON.stringify(appearance)}`, have = made.get(key);
  if (have) return have;
  const job = line.then(() => new Promise<HTMLCanvasElement>((done, fail) => requestAnimationFrame(() => {
    try {
      window.clearTimeout(closing);
      room ??= new Studio();
      const s = room, who = new Person(appearance, age, id), canvas = document.createElement("canvas");
      who.portrait = "still";
      s.renderer.setSize(size, size, false);
      inStudio(() => {
        // Half a second of standing still settles the hair and cloth.
        for (let i = 0; i < 30; i++) who.update({ appearance, pose: "idle", frame: 0, facing: facingAt(5.45), age, mood: "neutral" }, 0, 0, 0, 0, i / 60, 1 / 60, false);
        s.scene.add(who.group);
        s.aim(who, "bust");
        s.draw();
      });
      canvas.width = canvas.height = size;
      canvas.getContext("2d")!.drawImage(s.renderer.domElement, 0, 0);
      s.scene.remove(who.group);
      who.dispose();
      closing = window.setTimeout(() => { room?.dispose(); room = undefined; }, 6000);
      done(canvas);
    } catch (error) { made.delete(key); fail(error); }
  })));
  line = job.catch(() => {});
  made.set(key, job);
  if (made.size > KEPT) made.delete(made.keys().next().value!);
  return job;
}

/** Someone standing before you: they breathe, look back at you, and turn when asked. */
export class Sitter {
  readonly canvas: HTMLCanvasElement;
  private studio = new Studio();
  private who?: Person;
  private look?: Pick<PosedFigure, "appearance" | "age">;
  private hour: number; private speed = 0;
  private frame = 0; private last = 0; private t = 0;
  private still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  constructor(width: number, height: number, private goal: number) {
    this.hour = goal;
    const { renderer, camera } = this.studio;
    this.canvas = renderer.domElement;
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    if (!this.still) this.frame = requestAnimationFrame(this.tick);
  }
  /** Changes who is standing there. They turn into place. */
  seat(look: Pick<PosedFigure, "appearance" | "age">, id: string) {
    this.leave();
    this.look = look;
    this.who = new Person(look.appearance, look.age, id);
    this.who.portrait = this.still ? "still" : "moving";
    this.studio.scene.add(this.who.group);
    this.studio.aim(this.who, "full");
    if (!this.still) this.hour = this.goal + 1;
    this.settle();
  }
  face(hour: number) {
    this.goal = hour;
    if (this.still) { this.hour = hour; this.settle(); }
  }
  /** Runs on until the hair and cloth hang still. */
  private settle() {
    inStudio(() => { for (let i = 0; i < 30; i++) this.pose(1 / 30); this.studio.draw(); });
  }
  private pose(dt: number) {
    this.t += dt;
    this.who?.update({ ...this.look!, pose: "idle", frame: 0, facing: facingAt(this.hour), mood: "neutral" }, 0, 0, 0, 0, this.t, dt, false, this.studio.camera.position);
  }
  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick);
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 1 / 60);
    this.last = now;
    // A spring just loose enough to swing past and come back.
    this.speed += ((this.goal - this.hour) * 44 - this.speed * 9.2) * dt;
    this.hour += this.speed * dt;
    inStudio(() => { this.pose(dt); this.studio.draw(); }, this.t);
  };
  private leave() {
    if (!this.who) return;
    this.studio.scene.remove(this.who.group);
    this.who.dispose();
    this.who = undefined;
  }
  dispose() {
    cancelAnimationFrame(this.frame);
    this.leave();
    this.studio.dispose();
  }
}
