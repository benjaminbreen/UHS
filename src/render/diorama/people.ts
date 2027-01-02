import * as THREE from "three";
import type { CharacterAppearance } from "../../core/character";
import type { PosedFigure } from "../characters/world";
import { frameCount, poseTiming } from "../characters/poses";
import { drapeOf } from "./cloth";
import { coarser, dressed, shared, skinned } from "./clay";
import { ARM_L, ARM_R, BROW_L, BROW_R, CAPE, CAPE_END, CAPE_MID, CHEST, EYES, figure, FOOT_L, FOOT_R, FULL, GLEE, HAIR, HAND_L, HAND_R, HAT, HEAD, HEM, HIPS, LEG_L, LEG_R, MAW, MOUTH, PALM_L, PALM_R, REST, SHIN_L, SHIN_R } from "./figure";
import { ail, aidFor, SITS, type Aid } from "./aids";
import type { Glide } from "./glide";
import type { Bearing } from "./held";
import { Infant } from "./infant";
import { walkOf, cadence, chooseLeap, chooseTouch, fidget, keys, LEAPS, posed, sitLegs, still, TOUCHES, type Key, type Leap, type Moment, type Touch } from "./moves";
import { seedOf } from "./pixels";
import { reachFor, toolsFor, type writingTool } from "./tools";

const THIGH = 0.175, SHIN = 0.15;
/** Heads are modelled large and worn at this: about two and a half to the height. */
const BIG = 0.79;

const STRIKE = /^(swing|chop|slash|axe-chop|pick-strike|stick-swing|sickle-cut|scythe-sweep|spear-thrust|knife-thrust|thrust|pitchfork-jab|dig|shovel-dig|till|rake-pull|reap|spear-throw|cast)$/, REST_POSE = /^(idle|breathe|listen|fold-arms)$/, ON_FOOT = /^(idle|breathe|walk|run|setoff|halt|land|skid|pivot)$/;
/** Hats with a brim to be blown back, and to hold on to. */
const BRIMMED = /^(brimmed|conical|top-hat|bowler|tricorne|kettle)$/;
/** The scene holds the four frames of a blow for these shares of its beat. */
const HELD = [1.4, 0.6, 1.2, 0.8], FACE = new Set<Key>(["brow", "cross", "smile", "maw", "lids", "glee", "gaze"]), FEET = new Set<Key>(["flx", "fly", "flz", "flp", "frx", "fry", "frz", "frp"]), SPRUNG = keys.filter((k) => !FACE.has(k) && k !== "turn" && k !== "pitch");
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Something loose: an angle on a spring. */
type Loose = { at: number; go: number };
const loose = (): Loose => ({ at: 0, go: 0 });
const swing = (o: Loose, to: number, stiff: number, drag: number, h: number) => { o.go += ((to - o.at) * stiff - o.go * drag) * h; o.at += o.go * h; };
const _q = new THREE.Quaternion(), _hip = new THREE.Quaternion(), _w = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), AHEAD = new THREE.Vector3(0, 0, 1), SIDE = new THREE.Vector3(1, 0, 0);

export class Person {
  readonly group = new THREE.Group();
  portrait?: "still" | "moving";
  private bones: THREE.Bone[] = [];
  private mesh: THREE.SkinnedMesh;
  private now = still(); private rate = still(); private want = still();
  private yaw = 0;
  private stride = 0;
  private readonly walk: ReturnType<typeof walkOf>;
  private readonly shoulder: number;
  private readonly stance: number;
  private readonly drape: number;
  /** Counts footfalls; even is the left foot. */
  foot = 0;
  heading = 0;
  private at = new THREE.Vector3(NaN, 0, 0);
  private speed = 0; private high = 0; private climb = 0; private push = 0;
  /** Heels in: since when, for how long, facing which way, and about to turn which. */
  private slide?: { at: number; long: number; yaw: number; veer: number };
  private leap?: Leap; private leaps = 0; private peak = 0; private touch?: { how: Touch; at: number };
  private slidAt = -9; private dash = 0; private lastLeap?: Leap;
  private seed: number; private size: number; private robed: boolean;
  private pose = ""; private begun = 0; private frame = 0; private frameAt = 0; private goes = 0;
  /** Squash (below nothing) and stretch, on a spring of its own. */
  private give = 0; private giveRate = 0; private aloft = false; private bank = 0; private was = 0;
  private hat = loose(); private brim = loose(); private hair = loose(); private lock = loose(); private hem = loose(); private hemSide = loose(); private cape = loose(); private capeMid = loose(); private capeEnd = loose(); private capeSide = loose(); private pot = loose(); private flap = 0;
  /** The whole body tipped over its feet: forward to run, back to stop. */
  private rake = loose();
  readonly hand = new THREE.Object3D();
  private readonly height: number;
  /** Indoors people stand a little smaller, to suit the furniture. */
  fit = 1;
  get tall() { return this.height * this.fit; }
  /** Room for the hair or headdress in a portrait. Geometry is in the unscaled bind pose. */
  get dressedHeight() {
    const g = this.mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    return Math.max(this.tall, this.fit * this.size * (0.89 + (g.boundingBox!.max.y - REST[HEAD][1]) * this.bones[HEAD].scale.y));
  }
  /** How fast they are going, units a second. */
  get pace() { return this.speed; }
  /** How well their feet hold: under 1 they slide on the way they were going. */
  get grip() { return this.slide ? 0.42 : 1; }
  get sliding() { return !!this.slide; }
  /** The pose whose stroke has just come down, for whoever is watching to take. */
  landed = "";
  writing?: ReturnType<typeof writingTool>;
  private tools: { sit: string; mesh: THREE.Mesh }[] = [];
  seen = 0;
  held?: { key: string; mesh: THREE.Object3D; bearing: Bearing };
  /** The baby they carry, and the crutch or chair they go about with. */
  readonly infant?: Infant; private readonly aid?: Aid;
  /** `grain` under 1 makes a plainer model, for someone in the street and not in a portrait. */
  constructor(readonly look: CharacterAppearance, private age: number | undefined, id: string, grain = 1) {
    const { geo, scale, skin, hair, offset, stance } = coarser(grain, () => figure(look, age, id));
    this.seed = (seedOf(look.faceSeed ?? id) % 628) / 100;
    this.walk = walkOf(look, age ?? 30);
    this.stance = stance;
    this.drape = drapeOf(look.wearing.material);
    this.shoulder = REST[ARM_L][0] + offset;
    this.size = scale;
    this.robed = FULL.has(look.wearing.garment);
    this.bones = REST.map(() => new THREE.Bone());
    REST.forEach(([x, y, z, p], i) => {
      const from = p < 0 ? [0, 0, 0] : REST[p];
      let dx = x - from[0];
      if (i === ARM_L || i === ARM_R) dx = Math.sign(dx) * this.shoulder;
      if (i === LEG_L || i === LEG_R || i === SHIN_L || i === SHIN_R || i === FOOT_L || i === FOOT_R) dx *= stance;
      this.bones[i].position.set(dx, y - from[1], z - from[2]);
      if (p >= 0) this.bones[p].add(this.bones[i]);
    });
    this.mesh = skinned(geo, dressed(), this.bones);
    const head = BIG * (look.headSize === "large" ? 1.056 : look.headSize === "small" ? 0.946 : 1);
    const width = look.head === "broad" ? 1.087 : look.head === "long" ? 0.889 : look.head === "oval" ? 0.935 : 1;
    const height = look.head === "long" ? 1.068 : look.head === "round" || look.head === "broad" ? 0.956 : 1;
    this.bones[HEAD].scale.set(width * head, height * head, head); this.bones[HEAD].position.y += 0.03;
    this.mesh.scale.setScalar(scale);
    this.group.add(this.mesh);
    this.hand.position.set(-0.006, -0.05, 0.03);
    this.bones[PALM_R].add(this.hand);
    this.height = (0.89 + 0.665 * height * head) * scale;
    if (look.wearing.infant) { this.infant = new Infant(look, skin, hair, this.seed * 7); (this.infant.rolls ? this.mesh : this.bones[CHEST]).add(this.infant.group); }
    this.aid = aidFor(look.hurt);
    if (this.aid) this.mesh.add(this.aid.mesh);
  }
  /** Where they are in the pose, kept in step with the scene's frames so a hammer falls on its own sound. */
  private moment(p: PosedFigure, t: number, lift: number, laden: boolean, flight: number): Moment {
    if (p.pose !== this.pose) { this.pose = p.pose; this.begun = this.frameAt = t; this.frame = p.frame; this.goes = 0; this.equip(p.pose); }
    else if (p.frame !== this.frame) { if (p.frame < this.frame) this.goes++; this.frame = p.frame; this.frameAt = t; if (p.frame === 2) this.landed = p.pose; }
    const beat = (poseTiming(p.pose) / 1000) * (STRIKE.test(p.pose) ? HELD[Math.min(3, p.frame)] : 1);
    return { t, u: Math.min(1, (p.frame + Math.min(1, (t - this.frameAt) / beat)) / frameCount(p.pose)), n: this.goes, since: t - this.begun, stride: this.stride, walk: this.walk, speed: this.speed, seed: this.seed, climb: this.climb, lift, push: this.push, slide: this.slide ? Math.min(1, (t - this.slide.at) / 0.05, (this.slide.at + this.slide.long - t) / 0.07) : 0, veer: this.slide?.veer ?? 0, flight, old: (this.age ?? 30) > 62, robed: this.robed, child: (this.age ?? 30) < 13, mood: p.mood, laden };
  }
  private equip(pose: string) {
    for (const o of this.tools) o.mesh.removeFromParent();
    // Switch from the carried version to the open book, working broom or
    // instrument in use. Put a personal accessory away while using both hands.
    // A physical world object in the player's arms still takes priority.
    const key = this.held?.key;
    const working = key?.startsWith("icon:") && (pose.startsWith("work-") || pose.startsWith("play-") || pose === "cense");
    this.tools = ((!key || working) && toolsFor(pose, this.writing, key)) || [];
    if (this.held) this.held.mesh.visible = !this.tools.length;
    for (const { sit, mesh } of this.tools) {
      if (sit === "right" || sit === "left" || sit === "hung") {
        mesh.position.set(sit === "left" ? 0.006 : -0.006, -0.05, 0.03);
        this.bones[sit === "left" ? PALM_L : PALM_R].add(mesh);
      } else {
        this.bones[CHEST].add(mesh);
      }
    }
  }
  /** Gives them a thing to carry, or with nothing named, empties their hands. */
  take(key?: string, mesh?: THREE.Object3D, bearing: Bearing = "fist") {
    this.held?.mesh.removeFromParent(); this.held = undefined;
    if (!key || !mesh) { this.equip(this.pose); return; }
    const from = new THREE.Group(), on = bearing === "head" ? HEAD : bearing === "arms" || bearing === "back" || bearing === "yoke" ? CHEST : -1;
    from.add(mesh);
    if (bearing === "arms" || bearing === "back" || bearing === "head") {
      // World props have different pivots. Rest the bottom on the support and centre the load.
      const box = new THREE.Box3().setFromObject(mesh), size = box.getSize(_a), centre = box.getCenter(_b);
      if (!box.isEmpty()) mesh.position.sub(centre.setY(box.min.y));
      if (bearing === "arms") {
        from.position.set(0, 0.59 - REST[CHEST][1], 0.22 + Math.min(0.15, size.z * 0.44));
        from.userData.grip = new THREE.Vector3(Math.min(0.174, size.x * 0.41), Math.min(0.048, size.y * 0.17), -Math.min(0.09, size.z * 0.27));
      } else if (bearing === "head") from.position.set(0, 0.72, -0.02);
      else if (/basket/.test(key)) {
        // The shoulder straps extend in front of the basket. Centre only its body.
        mesh.position.z = 0;
        from.position.set(0, 0.49 - REST[CHEST][1], -0.306);
      } else from.position.set(0, 0.49 - REST[CHEST][1], -0.165 - size.z * 0.44);
    } else if (bearing === "yoke") from.position.set(0, 0.845 - REST[CHEST][1], 0.042);
    else if (bearing === "palm") mesh.position.set(0, 0.046, 0.012);
    (on < 0 ? this.hand : this.bones[on]).add(from);
    this.held = { key, mesh: from, bearing };
    this.equip(this.pose);
  }
  /** Arms for a baby that is not tied on. */
  private nurse(want: Record<Key, number>) {
    const how = this.look.wearing.infantCarry;
    if (how === "hip") { want.alx = -0.5; want.alz = 0.36; want.aly = -0.5; want.el = -1.35; want.tilt -= 0.05; }
    if (how === "arms") { want.alx = want.arx = -0.62; want.el = want.er = -1.2; want.aly = -0.62; want.ary = 0.62; want.nod += 0.12; }
    if (how === "pram") { want.alx = want.arx = -0.62; want.el = want.er = -0.62; want.alz = -0.04; want.arz = 0.04; want.lean += 0.05; }
  }
  /** Arms for what they carry. */
  private bear(want: Record<Key, number>) {
    const how = this.held!.bearing;
    if (how === "yoke") { want.alx = want.arx = -1.0; want.el = want.er = -1.75; want.alz = 0.34; want.arz = -0.34; return; }
    if (how === "head") { want.arx = -2.75; want.er = -0.5; want.arz = -0.3; want.nod *= 0.3; want.cock *= 0.3; return; }
    if (how === "palm") { want.arx = -0.41 + want.arx * 0.08; want.er = -1.03; want.arz = 0.055; want.ary = 0.28; want.twist *= 0.68; }
    else if (how === "fist") { want.arx = -0.55 + want.arx * 0.12; want.er = -0.85; want.arz = -0.14; want.ary = -0.1; }
    else if (how === "hang") {
      want.arx = want.arx * 0.23 - 0.13; want.er = -0.34; want.arz = -0.25; want.ary = -0.08;
      want.tilt -= 0.044; want.hx += 0.014;
    }
    else if (how === "tool") { want.arx = want.arx * 0.4 - 0.25; want.er = -0.7; want.arz = -0.1; }
    want.wr = 0;
  }
  /** Keeps what they carry upright however the arm swings, but for a blow, which it follows. */
  private level(striking: boolean) {
    const { mesh, bearing } = this.held!, b = this.bones;
    if (!mesh.visible) return;
    if (bearing === "arms" || bearing === "yoke") {
      // Let a load settle a little behind a footfall. Move the hands with it.
      const sway = Math.min(1, this.speed / 3), weight = bearing === "arms" ? 1 : 0.54;
      mesh.rotation.z = Math.sin(this.stride - 0.4) * 0.048 * sway * weight;
      mesh.rotation.x = -this.now.lean * 0.6 + Math.sin(this.stride * 2 - 0.7) * 0.025 * sway;
      for (const side of [-1, 1] as const) {
        if (side > 0 && this.look.hurt === "empty-sleeve") continue;
        if (bearing === "arms") _a.copy(mesh.userData.grip);
        else _a.set(0.45, 0.006, 0);
        _a.x *= side;
        reachFor(b, side, _a.applyQuaternion(mesh.quaternion).add(mesh.position));
      }
      return;
    }
    if (bearing === "tool" || (striking && bearing === "fist")) { mesh.rotation.set(2.36, 0, 0); return; }
    if (bearing !== "fist" && bearing !== "palm" && bearing !== "hang") return;
    _q.copy(b[HIPS].quaternion).multiply(b[CHEST].quaternion).multiply(b[ARM_R].quaternion).multiply(b[HAND_R].quaternion).multiply(b[PALM_R].quaternion);
    mesh.quaternion.copy(_q.invert());
    // A blind man's cane feels the ground ahead of him.
    if (this.look.hurt === "blind") mesh.quaternion.multiply(_q.setFromEuler(_e.set(-0.7, 0, 0)));
    if (bearing === "hang") {
      const step = Math.sin(this.stride - 0.45) * Math.min(0.19, this.speed * 0.043);
      mesh.quaternion.multiply(_q.setFromEuler(_e.set(step + this.hem.at * 0.52, 0, -this.bank * 0.56 + this.hemSide.at * 0.64)));
    }
  }
  /** `gaze` is someone worth turning the head to; `way` how they are carried there; `flight` 0 to 1 through a jump. */
  update(p: PosedFigure, x: number, y: number, z: number, lift: number, t: number, dt: number, laden: boolean, gaze?: THREE.Vector3, way?: Glide, flight = 0) {
    if (Number.isNaN(this.at.x)) { this.at.set(x, y, z); this.yaw = ((4 - p.facing) * Math.PI) / 4; this.high = lift; }
    const step = Math.hypot(x - this.at.x, z - this.at.z), before = this.speed, facing = ((4 - p.facing) * Math.PI) / 4, plain = this.robed || laden || (this.age ?? 30) > 62;
    const vx = way?.vx ?? (dt > 0 ? (x - this.at.x) / dt : 0), vz = way?.vz ?? (dt > 0 ? (z - this.at.z) / dt : 0);
    const v = step < 3 ? Math.hypot(vx, vz) : 0, up = flight > 0 || lift > 0.12;
    this.speed += (v - this.speed) * (1 - Math.exp(-dt * (way ? 40 : 12)));
    this.push += ((dt > 0 ? (this.speed - before) / dt : 0) - this.push) * (1 - Math.exp(-dt * 16));
    if (way && !up && ON_FOOT.test(p.pose)) this.heels(way, facing, t);
    if (this.slide && (up || t > this.slide.at + this.slide.long)) this.slide = undefined;
    if (!up && !this.aloft && step < 3) {
      // A load or a long skirt shortens a step. Settle into a common rhythm at a sprint.
      const carrying = laden || this.held?.bearing === "arms" || this.held?.bearing === "head";
      const strideRate = this.walk.tempo * (carrying ? 1.06 : 1) * (this.robed ? 1.05 : 1);
      const mix = this.look.hurt ? 0 : Math.max(0.25, Math.min(1, (14 - this.speed) / 6));
      this.stride += (cadence(this.speed) * (1 + (strideRate - 1) * mix) * Math.PI * 2 * step) / (Math.max(0.6, this.speed) * Math.sqrt(this.size));
    }
    this.at.set(x, y, z);
    this.foot = Math.floor(this.stride / Math.PI);
    this.heading = this.yaw;
    const rise = dt > 0 ? (lift - this.high) / dt : 0; this.high = lift; this.climb += (rise - this.climb) * (1 - Math.exp(-dt * 25));
    const m = this.moment(p, t, lift, laden, flight), free = ON_FOOT.test(p.pose) || REST_POSE.test(p.pose), hurt = this.look.hurt, want = posed((free && hurt && SITS[hurt]) || p.pose, m, this.want), n = this.now, rate = this.rate, calm = !/walk|run/.test(p.pose) && this.speed < 0.4, going = (ON_FOOT.test(p.pose) || /^(wade|push|pull|guide-plough|carry|bear)$/.test(p.pose)) && this.speed > 0.3;
    if (p.pose === "jump" && up) { this.leap ??= chooseLeap(this.speed, ++this.leaps, this.seed, this.lastLeap, plain); this.lastLeap = this.leap; for (const k of keys) if (!FACE.has(k)) want[k] = 0; LEAPS[this.leap](want, m); this.peak = Math.max(this.peak, lift); }
    if (this.touch) { const { long, act } = TOUCHES[this.touch.how], u = (t - this.touch.at) / long; if (u >= 1 || up || !ON_FOOT.test(p.pose) || (this.touch.how !== "skip" && v > 0.5)) this.touch = undefined; else act(want, u, t); }
    if (p.seatedPlaying) sitLegs(want, p.seatedPlaying);
    this.clutch(want, laden, t, dt);
    if (calm && !laden && (p.pose === "idle" || p.pose === "breathe") && !hurt && !this.infant && !this.held) {
      switch (this.look.posture) {
        case "stooped": want.lean = Math.max(want.lean, 0.23); want.nod += 0.055; break;
        case "relaxed": want.hx += 0.024; want.tilt -= 0.085; want.flz += 0.07; break;
        case "attentive": want.lean += 0.095; want.cock += 0.065; want.brow += 0.23; break;
        case "upright": want.lean = -0.024; want.nod = 0.005; break;
        case "hand-on-hip": want.arx = 0.75; want.arz = -0.75; want.ary = 0.77; want.er = -1.3; want.tilt += 0.065; break;
        case "hands-together": want.alx = want.arx = -0.57; want.alz = -0.12; want.arz = 0.12; want.aly = -0.97; want.ary = 0.97; want.el = want.er = -1.1; break;
      }
    }
    if (calm && REST_POSE.test(p.pose) && !laden && !this.portrait) fidget(want, m);
    if (laden && this.held?.mesh.visible !== false && !STRIKE.test(p.pose) && !want.pitch) { want.alx = want.arx = -1.05; want.alz = -0.08; want.arz = 0.08; want.el = want.er = -0.75; want.aly = -0.12; want.ary = 0.12; want.lean -= 0.06; }
    if (free && this.infant && !laden) this.nurse(want);
    if (this.held && !laden && free) this.bear(want);
    if (free && hurt && !up) ail(want, hurt, m);
    if (gaze && calm && !want.pitch) { const to = Math.atan2(gaze.x - x, gaze.z - z) - this.yaw, off = Math.atan2(Math.sin(to), Math.cos(to)); if (Math.abs(off) < 1.9) { want.look = Math.max(-0.95, Math.min(0.95, off)); want.twist += want.look * 0.16; want.brow += 0.25; want.smile = Math.max(want.smile, p.mood === "concerned" || p.mood === "serious" ? -0.1 : 0.55); } }
    // Stiff enough to keep time, loose enough to swing past and settle.
    const strike = STRIKE.test(p.pose) || p.pose === "kick", stiff = strike ? 1500 : going || up || this.touch ? 1900 : 240, damp = 2 * Math.sqrt(stiff) * (strike ? 0.85 : going || up || this.touch ? 0.86 : 0.58), beats = Math.max(1, Math.ceil(dt / 0.01)), h = dt / beats;
    for (const k of SPRUNG) {
      const f = FEET.has(k) ? 2.2 : 1, aim = want[k];
      let at = n[k], v = rate[k];
      for (let i = 0; i < beats; i++) { v += ((aim - at) * stiff * f - v * damp * Math.sqrt(f) * (f > 1 ? 1.5 : 1)) * h; at += v * h; }
      n[k] = at; rate[k] = v;
    }
    for (let i = 0; i < beats; i++) { this.giveRate += (-this.give * 320 - this.giveRate * 17) * h; this.give += this.giveRate * h; }
    // A sprung foot must not go through the floor.
    n.fly = Math.max(-0.004, n.fly); n.fry = Math.max(-0.004, n.fry);
    const quick = 1 - Math.exp(-dt * 20); for (const k of FACE) n[k] += (want[k] - n[k]) * quick;
    n.turn = want.turn; n.pitch = p.pose === "roll" ? want.pitch : n.pitch + (want.pitch - n.pitch) * (1 - Math.exp(-dt * 14));
    if (this.aloft !== up) {
      this.aloft = up; this.giveRate += up ? 2.6 : -4.4;
      if (up) this.peak = lift; else {
        // Down on a footfall, so a run goes on from it.
        this.stride = Math.ceil(this.stride / Math.PI) * Math.PI; this.foot = this.was = Math.floor(this.stride / Math.PI);
        if (this.leap) this.touch = { how: chooseTouch(this.peak, Math.hypot(way?.wx ?? 0, way?.wz ?? 0), this.leaps, this.seed, plain, p.mood !== "serious" && p.mood !== "concerned"), at: t };
        this.leap = undefined; this.hat.go += 0.5; this.brim.go += 2.6;
      }
    }
    if (this.foot !== this.was) { this.was = this.foot; if (going) { this.giveRate -= this.speed > 5 ? 0.55 : 0.3; this.hat.go += Math.min(0.42, this.speed * 0.035); this.brim.go += (this.foot % 2 ? 1 : 0.7) * Math.min(1.1, this.speed * 0.1); this.hair.go -= Math.min(0.9, this.speed * 0.07); } }
    // They face the way they are really going, round the curve of it, unless they are looking elsewhere on purpose.
    let goal = facing; const off = wrap(Math.atan2(vx, vz) - facing), sure = Math.min(1, Math.max(0, (this.speed - 0.8) / 1.5));
    if (this.slide) goal = this.slide.yaw; else if (sure > 0 && !up && Math.abs(off) < 1.25) goal = facing + off * sure;
    const turn = wrap(goal - this.yaw), spun = turn * (1 - Math.exp(-dt * (this.speed > 5 ? 17 : 11)));
    this.yaw += spun;
    // Leans into a turn, as anyone does at a run.
    this.bank += (Math.max(-0.34, Math.min(0.34, (dt > 0 ? spun / dt : 0) * this.speed * 0.0075)) - this.bank) * (1 - Math.exp(-dt * 10));
    this.group.position.set(x, y + lift + n.hop * this.size * this.fit, z);
    for (let i = 0; i < beats; i++) swing(this.rake, up ? (this.leap === "dive" ? 0.72 : this.leap === "hurdle" ? 0.16 : 0) * Math.sin(Math.PI * Math.min(1, flight * 1.12)) : this.slide ? -0.34 : Math.max(-0.16, Math.min(0.17, this.push * 0.0034)) + Math.min(0.13, Math.max(0, this.speed - 5) * 0.014), 420, 27, h);
    this.group.rotation.set(this.rake.at, this.yaw + n.turn, -this.bank, "YXZ");
    // Lying down turns about the hips, which come to rest just off the ground.
    const down = Math.abs(Math.sin(n.pitch)), hub = p.pose === "roll" ? 0.3 : 0.42 - 0.26 * down;
    this.mesh.rotation.x = n.pitch;
    this.mesh.position.set(0, (hub - 0.42 * Math.cos(n.pitch)) * this.size, -0.42 * Math.sin(n.pitch) * this.size);
    this.pose3d(want.pitch !== 0);
    // Ease into contact as the elbows fold. A fixed arm angle leaves the
    // hands hanging apart on a broad chest and crossing on a narrow one.
    if (this.look.posture === "hands-together" && !laden && !hurt && !this.infant && !this.held && free) {
      const close = Math.min(1, (Math.min(-n.aly, n.ary) - 0.58) / 0.36);
      if (close > 0) for (const side of [-1, 1] as const) {
        const arm = this.bones[side > 0 ? ARM_L : ARM_R], elbow = this.bones[side > 0 ? HAND_L : HAND_R];
        _q.copy(arm.quaternion); _w.copy(elbow.quaternion);
        const length = arm.scale.y;
        reachFor(this.bones, side, _a.set(side * 0.049, 0.10 + 0.009 * side, 0.26 + (this.shoulder - 0.2) * 0.8));
        arm.quaternion.slerp(_q, 1 - close);
        elbow.quaternion.slerp(_w, 1 - close);
        arm.scale.y = length + (arm.scale.y - length) * close;
      }
    }
    if (this.held) this.level(strike);
    if (this.infant) { this.infant.group.visible = true; this.infant.update(t, dt, this.speed); }
    if (this.aid) { this.aid.mesh.visible = free; for (const w of this.aid.wheels) w.rotation.x += (this.speed * dt) / (w.userData.r * this.size); if (hurt === "crutch") this.aid.mesh.rotation.set(-0.06 - Math.sin(this.stride) * 0.34 * Math.min(1, this.speed / 2.5), 0, -0.07); }
    this.dangle(dt, dt > 0 ? (this.speed - before) / dt : 0, spun / Math.max(dt, 0.001), t);
    for (const o of this.tools) if (o.sit !== "right" && o.sit !== "left" && o.sit !== "chest") this.span(o, t, dt);
    const b = this.bones, blink = (t * 0.27 + this.seed) % 1 < 0.035 || (t * 0.27 + this.seed * 1.7) % 4 < 0.03 ? 1 : 0, glee = n.glee > 0.5 ? 1 : 0, shut = this.portrait === "still" ? 0 : Math.max(blink, Math.min(1, n.lids));
    b[EYES].scale.set(1, glee ? 0.001 : Math.max(0.14, 1 - shut * 0.86) * (1 + Math.max(0, n.brow - 0.6) * 0.18), 1); b[EYES].position.x = REST[EYES][0] + n.gaze * 0.016;
    b[GLEE].scale.setScalar(glee || 0.001);
    for (const [i, s] of [[BROW_L, 1], [BROW_R, -1]]) { b[i].position.y = REST[i][1] - REST[HEAD][1] + n.brow * 0.026 - Math.max(0, n.cross) * 0.02; b[i].rotation.z = s * n.cross * 0.42; }
    const open = Math.max(0, Math.min(1.2, n.maw)), grin = n.smile;
    b[MAW].scale.set(open > 0.06 ? 0.75 + open * 0.3 + Math.max(0, grin) * 0.25 : 0.001, open > 0.06 ? 0.25 + open * 0.85 : 0.001, 1);
    b[MOUTH].scale.set(open > 0.06 ? 0.001 : 1 + Math.abs(grin) * 0.15, open > 0.06 ? 0.001 : Math.max(0.16, Math.abs(grin)), 1); b[MOUTH].rotation.z = grin < 0 ? Math.PI : 0;
    // Squash and stretch, as a soft toy would.
    const air = Math.max(-0.24, Math.min(0.2, Math.min(0.1, lift * 0.1) + this.give));
    this.group.scale.set(1 - air * 0.55, 1 + air, 1 - air * 0.55).multiplyScalar(this.fit);
  }
  /** Digs the heels in where someone at a run stops dead or turns back on themselves. */
  private heels(way: Glide, facing: number, t: number) {
    const v = Math.hypot(way.vx, way.vz), w = Math.hypot(way.wx, way.wz), back = w > 1.5 && (way.vx * way.wx + way.vz * way.wz) / (v * w || 1) < -0.3;
    if (this.slide) { if (w > 1.5 && !back && !this.slide.veer) this.slide = undefined; return; }
    if (t - this.slidAt < 0.35) return;
    if (v > 4.6 && back) this.slide = { at: t, long: 0.17 + v * 0.009, yaw: this.yaw, veer: wrap(facing - this.yaw) > 0 ? 1 : -1 };
    else if (v > 7.8 && w < 0.5) this.slide = { at: t, long: 0.14 + v * 0.01, yaw: this.yaw, veer: 0 };
    if (this.slide) { this.slidAt = t; this.giveRate -= 1.6; this.brim.go += 5; }
  }
  /** A hand to a wide hat at full tilt. */
  private clutch(want: Record<Key, number>, laden: boolean, t: number, dt: number) {
    this.dash = this.speed > 10.5 && !this.aloft ? this.dash + dt : Math.max(0, this.dash - dt * 3);
    if (laden || this.dash < 0.7 || !BRIMMED.test(this.look.wearing.headwear) || Math.sin(t * 0.9 + this.seed) < -0.1) return;
    const k = Math.min(1, (this.dash - 0.7) * 5); want.alx += (-2.55 - want.alx) * k; want.alz += (0.42 - want.alz) * k; want.el += (-1.5 - want.el) * k; want.aly += (-0.35 - want.aly) * k;
  }
  /** Joints from the numbers. Feet are put where they are wanted and the legs made to reach. */
  private pose3d(lying: boolean) {
    const n = this.now, b = this.bones;
    b[HIPS].position.set(n.hx, 0.42 + n.hy, n.hz);
    b[HIPS].rotation.set(n.lean * 0.3, n.twist * -0.35, n.tilt);
    b[CHEST].rotation.set(n.lean * 0.7, n.twist * 1.1, -n.tilt * 0.75);
    // Heads lean back from the camera, whichever way they face, so it sees a face and not a crown.
    const facing = this.yaw + n.twist * 0.75 + n.look - Math.atan2(shared.uView.value.x, shared.uView.value.y), front = Math.cos(facing), back = lying ? 0 : this.portrait ? 0.055 : front > 0 ? 0.41 : 0.1;
    b[HEAD].rotation.set(n.nod * 0.8 - n.lean * 0.6 - back * front, n.look - n.twist * 0.6, n.cock - n.tilt * 0.2 - (lying ? 0 : 0.2) * Math.sin(facing));
    b[ARM_L].rotation.set(n.alx, n.aly, n.alz); b[ARM_R].rotation.set(n.arx, n.ary, n.arz);
    // Short arms and big heads: a hand going up reaches further than it should, and wider.
    for (const [i, x, z, s2] of [[ARM_L, n.alx, n.alz, 1], [ARM_R, n.arx, n.arz, -1]]) { const up = Math.max(0, -Math.cos(z) * Math.cos(x)); b[i].scale.y = 1 + 0.6 * up; b[i].position.x = s2 * (this.shoulder + 0.11 * up); }
    b[HAND_L].rotation.x = Math.min(0.05, n.el); b[HAND_R].rotation.x = Math.min(0.05, n.er);
    b[PALM_L].rotation.x = n.wl; b[PALM_R].rotation.x = n.wr;
    _hip.copy(b[HIPS].quaternion);
    this.leg(LEG_L, SHIN_L, FOOT_L, 1, n.flx, n.fly, n.flz, n.flp); this.leg(LEG_R, SHIN_R, FOOT_R, -1, n.frx, n.fry, n.frz, n.frp);
  }
  private leg(thigh: number, shin: number, foot: number, side: number, x: number, y: number, z: number, tip: number) {
    const b = this.bones, hip = _a.set(side * 0.095 * this.stance, -0.02, 0).applyQuaternion(_hip).add(b[HIPS].position), way = _b.set(side * 0.098 * this.stance + x, 0.075 + y + Math.max(0, Math.sin(Math.max(0, tip))) * 0.045, z).sub(hip), d = Math.max(0.1, Math.min(THIGH + SHIN - 0.001, way.length()));
    way.normalize();
    _x.crossVectors(_y.set(side * 0.12, 0.3, 1), way).normalize();
    const lift = Math.acos(Math.min(1, (THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d))), knee = Math.PI - Math.acos(Math.max(-1, Math.min(1, (THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN))));
    _y.copy(way).applyAxisAngle(_x, -lift).negate(); _z.crossVectors(_x, _y);
    _w.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
    b[thigh].quaternion.multiplyQuaternions(_q.copy(_hip).invert(), _w);
    b[shin].rotation.x = knee;
    _w.multiply(_q.setFromAxisAngle(SIDE, knee)).invert();
    b[foot].quaternion.multiplyQuaternions(_w, _q.setFromEuler(_e.set(tip, side * 0.1, 0)));
  }
  /** Hats, hair, hems and capes lag behind, fly up in a fall and settle late. */
  private dangle(dt: number, push: number, spin: number, t: number) {
    const drape = this.drape, damping = 8 / Math.sqrt(drape);
    const b = this.bones, n = this.now, beats = Math.max(1, Math.ceil(dt / 0.012)), h = dt / beats, fall = Math.max(-6, Math.min(6, this.climb + (this.rate.hop + this.rate.hy) * 1.2)), kick = Math.max(-40, Math.min(40, push)), go = Math.min(9, this.speed), side = Math.max(-9, Math.min(9, spin)), breeze = Math.sin(t * 2.1 + this.seed) * 0.02 + Math.sin(t * 5.3 + this.seed * 3) * 0.008;
    for (let i = 0; i < beats; i++) {
      const held = this.slide ? 1 : 0;
      swing(this.hat, Math.max(0, n.hat) + Math.max(0, -fall) * 0.012, 420, 17, h); swing(this.brim, -go * 0.021 - kick * 0.006 + held * 0.5 + this.rate.lean * -0.03 + fall * 0.018, 230, 11, h);
      swing(this.hair, go * 0.045 + kick * 0.01 - this.rate.nod * 0.03 - fall * 0.05 - n.lean * 0.35 + breeze, 110, 8, h); swing(this.lock, side * 0.05, 110, 8, h);
      swing(this.hem, (go * 0.034 + kick * 0.008 + breeze) * drape - n.lean * 0.12 - held * 0.3, 130, damping, h);
      swing(this.hemSide, (side * 0.03 + this.rate.hx * 0.7) * drape, 130, damping - 1, h);
      if (!this.look.wearing.cloak) continue;
      // The top of a cloak is dragged back by the air; each part below follows the one above it, late.
      swing(this.cape, 0.04 + (go * 0.105 + kick * 0.012 - fall * 0.1 + breeze * 2) * drape - n.lean * 0.3 - held * 0.7, 70, damping - 1, h);
      swing(this.capeMid, this.cape.go * -0.05 - this.cape.at * 0.2 - fall * 0.05, 90, 6, h); swing(this.capeEnd, this.capeMid.go * -0.06 - this.cape.at * 0.12 - fall * 0.06, 110, 6, h); swing(this.capeSide, side * 0.055 + this.rate.hx * 0.6, 60, 6, h);
    }
    this.flap += dt * (5 + go * 0.95);
    const flutter = drape * Math.min(0.3, 0.012 + go * 0.027), wave = (late: number) => Math.sin(this.flap * 1.6 - late + this.seed) * flutter;
    // There is no crown of hair under it to show, unless it is being raised on purpose.
    this.hat.at = Math.min(this.hat.at, Math.max(0.055, n.hat * 1.2));
    b[HAT].position.y = REST[HAT][1] - REST[HEAD][1] + Math.max(0, this.hat.at); b[HAT].position.x = -this.hat.at * 0.45; b[HAT].position.z = REST[HAT][2] - REST[HEAD][2] + this.hat.at * 0.25 + Math.max(0, this.brim.at) * 0.08; b[HAT].rotation.set(Math.max(-0.34, Math.min(0.42, this.brim.at)) + this.hat.at * 0.9, 0, this.hat.at * 0.8 - this.lock.at * 0.18);
    b[HAIR].rotation.set(Math.max(-0.3, Math.min(1.1, this.hair.at)), 0, Math.max(-0.7, Math.min(0.7, this.lock.at)));
    b[HEM].rotation.set(Math.max(-0.35, Math.min(0.62, this.hem.at + wave(1.4) * 0.35)), 0, Math.max(-0.4, Math.min(0.4, this.hemSide.at)));
    if (!this.look.wearing.cloak) return;
    b[CAPE].rotation.set(Math.max(-0.06, Math.min(1.35, this.cape.at + wave(0) * 0.4)), 0, Math.max(-0.5, Math.min(0.5, this.capeSide.at)));
    b[CAPE_MID].rotation.set(Math.max(-0.7, Math.min(0.6, this.capeMid.at + wave(1.5))), 0, Math.max(-0.35, Math.min(0.35, this.capeSide.at * 0.5 + wave(0.7) * 0.2)));
    b[CAPE_END].rotation.set(Math.max(-0.8, Math.min(0.7, this.capeEnd.at + wave(3) * 1.35)), 0, Math.max(-0.35, Math.min(0.35, this.capeSide.at * 0.5 + wave(2.2) * 0.3)));
  }
  /** Lays a tool from hand to hand. */
  private span(o: { sit: string; mesh: THREE.Mesh }, t: number, dt: number) {
    if (o.sit === "hung") { for (let i = 0; i < 2; i++) swing(this.pot, this.now.arx + this.now.er + Math.sin(t * 3.1) * 0.25, 40, 3, dt / 2); o.mesh.rotation.x = -(this.now.arx + this.now.er + this.now.wr) - this.now.lean + (this.pot.at - this.now.arx - this.now.er) * 0.9; return; }
    const b = this.bones, n = this.now, mesh = o.mesh;
    if (o.sit === "page" || o.sit === "quill") {
      mesh.position.set(0.074, 0.101 + Math.sin(t * 2.3) * 0.006, 0.274);
      if (o.sit === "page") {
        reachFor(b, 1, _a.copy(mesh.position).add(_x.set(0.034, -0.044, -0.012)));
      } else {
        const line = (t * 0.74 + this.seed) % 6, progress = line % 1;
        const pause = Math.max(0, -n.er - 1.25), lift = Math.max(0, progress - 0.77) * 0.23;
        const stroke = Math.sin(t * 21) * 0.0055;
        _a.set(-0.125 + Math.min(progress, 0.77) * 0.128, 0.019 + lift + pause * 0.09, -0.04 + Math.floor(line) * 0.02 + stroke);
        mesh.position.add(_a.applyAxisAngle(SIDE, -0.38));
        // Subtract the local nib position so that the tip writes on the page.
        mesh.position.sub(_a.set(0, 0.154, 0).applyAxisAngle(_x.set(0, 0, 1), -2.58).applyAxisAngle(SIDE, -0.24));
        reachFor(b, -1, mesh.position);
      }
      return;
    }
    if (o.sit === "hammer" || o.sit === "tongs") {
      const hammer = o.sit === "hammer", rise = Math.max(0, Math.min(1, (-n.arx - 0.85) / 1.55));
      if (hammer) mesh.position.set(-0.151 - rise * 0.12, 0.157 + rise * 0.275, 0.243 - rise * 0.076);
      else mesh.position.set(0.146, 0.069, 0.274);
      _x.set(0, 0.001, 0.43).sub(mesh.position).normalize();
      if (hammer) _x.applyAxisAngle(SIDE, -rise * 2.1);
      mesh.quaternion.setFromUnitVectors(_y.set(0, -1, 0), _x);
      reachFor(b, hammer ? -1 : 1, mesh.position);
      return;
    }
    if (o.sit === "between") {
      // Cloth and drawknives meet the grips even on a narrow or broad frame.
      b[PALM_L].updateWorldMatrix(true, false); b[PALM_R].updateWorldMatrix(true, false);
      _m.copy(b[CHEST].matrixWorld).invert();
      const r = _a.copy(this.hand.position).applyMatrix4(b[PALM_R].matrixWorld).applyMatrix4(_m);
      const l = _b.set(0.006, -0.05, 0.03).applyMatrix4(b[PALM_L].matrixWorld).applyMatrix4(_m);
      mesh.position.copy(r).lerp(l, 0.5);
      mesh.scale.x = r.distanceTo(l) / (this.pose === "work-scrape" ? 0.58 : 0.47);
      mesh.quaternion.setFromUnitVectors(SIDE, _x.subVectors(l, r).normalize());
      return;
    }
    if (o.sit === "upright") {
      const pound = this.pose === "work-pound";
      const rise = Math.max(0, Math.min(1, (-n.arx - 0.8) / 1.45));
      mesh.position.set(0, pound ? 0.16 + rise * 0.205 : 0.045 + rise * 0.08, 0.295);
      mesh.rotation.set(-n.lean * 0.76, pound ? 0 : t * 6, 0);
      for (const side of [-1, 1] as const) {
        if (pound) _a.set(0, -side * 0.071, 0).applyQuaternion(mesh.quaternion);
        else _a.set(side * 0.14, 0.01 + Math.sin(t * 4) * 0.036, -0.02);
        reachFor(b, side, _a.add(mesh.position));
      }
      return;
    }
    if (o.sit === "playing") {
      if (this.pose === "play-strum") {
        mesh.position.set(-0.105, 0.064, 0.237);
        mesh.rotation.set(-0.22, 0, 0.31);
        reachFor(b, 1, _a.set(0.36 + Math.sin(t * 2.6) * 0.026, 0, 0.06).applyQuaternion(mesh.quaternion).add(mesh.position));
        reachFor(b, -1, _a.set(0, (n.er + 1.42) * 0.26, 0.105).applyQuaternion(mesh.quaternion).add(mesh.position));
      } else {
        mesh.position.set(0, -0.081, 0.255);
        for (const side of [-1, 1] as const) {
          const rise = Math.max(0, -(side > 0 ? n.el : n.er) - 0.95);
          reachFor(b, side, _a.set(side * 0.085, 0.232 + rise * 0.48, 0.02).add(mesh.position));
        }
      }
      return;
    }
    // Anchor the shaft at the upper grip. The guiding hand slides along it.
    const flute = this.pose === "play-flute", sweep = this.pose === "work-sweep";
    if (flute) {
      mesh.position.set(-0.11, 0.338, 0.304);
      _x.set(1, 0.13, 0.06).normalize();
    } else if (sweep) {
      mesh.position.set(-0.039 + n.twist * 0.038, 0.204, 0.182);
      const up = _y.set(0, 1, 0).applyQuaternion(_q.copy(b[HIPS].quaternion).multiply(b[CHEST].quaternion).invert());
      const height = b[HIPS].position.y + _a.copy(b[CHEST].position).applyQuaternion(b[HIPS].quaternion).y + mesh.position.dot(up);
      const down = THREE.MathUtils.clamp((height - 0.034) / 0.88, 0.1, 0.99);
      _x.set(0.57 + n.twist * 1.35, 0, 1).projectOnPlane(up).normalize().multiplyScalar(Math.sqrt(1 - down * down)).addScaledVector(up, -down);
    } else {
      mesh.position.set(-0.048 + n.hx * 2, 0.19, 0.205 + n.hz * 2);
      _x.set(0.33 + n.hx * 5, -1, 0.45 + n.hz * 6).normalize();
    }
    mesh.quaternion.setFromUnitVectors(AHEAD, _x);
    reachFor(b, -1, mesh.position);
    reachFor(b, 1, _a.copy(mesh.position).addScaledVector(_x, flute ? 0.234 : sweep ? 0.162 : 0.176));
  }
  /** On their back in bed, breathing slowly, and turning over now and then. */
  sleep(x: number, z: number, t: number) {
    if (this.infant) this.infant.group.visible = false;
    if (this.aid) this.aid.mesh.visible = false;
    const n = this.now, breath = Math.sin(t * 1.4 + this.seed), over = Math.sin(t * 0.11 + this.seed * 2) > 0.2 ? 0.55 : -0.25;
    for (const k of keys) n[k] = 0;
    this.yaw = 0; n.look += over; n.smile = 0.3; n.alx = -0.5; n.aly = -0.5; n.el = -1.1; n.arz = -0.3; n.flz = 0.02; n.lean = breath * 0.02;
    this.pose3d(true);
    this.group.position.set(x, 0.5, z);
    this.group.rotation.set(0, 0, 0);
    this.mesh.position.set(0, 0, 0);
    this.mesh.rotation.x = -1.45;
    const b = this.bones; b[EYES].scale.y = 0.12; b[GLEE].scale.setScalar(0.001); b[MOUTH].scale.set(1, 0.3, 1); b[MAW].scale.setScalar(breath > 0.5 ? 0.45 : 0.001);
    this.group.scale.set(1, 1 + breath * 0.025, 1).multiplyScalar(this.fit);
  }
  dispose() { this.infant?.dispose(); this.aid?.mesh.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); }
}
