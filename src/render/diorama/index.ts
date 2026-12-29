import type Phaser from "phaser";
import * as THREE from "three";
import type { Place } from "../../core/types";
import type { WorldScene } from "../WorldScene";
import { LAMPS, lampUniforms, shared, studio } from "./clay";
import { paintWith } from "./swatch";
import { buildGround, CHUNK, depthInto, elevation, groundTint, patch, sandColour, surfaceHeight, swardOf, TIER, WATERLINE } from "./ground";
import { surfUniforms, waterTint, waterUniforms } from "./water";
import { Stir, type Mover } from "./stir";
import { Life } from "./life";
import { Prints } from "./prints";
import { Lens, Rig, type Shot } from "./lens";
import { bleed, painted, paintTexture, readFrame, type Pixels } from "./pixels";
import { Air } from "./air";
import { Beast } from "./beasts";
import { buildCliffs } from "./cliffs";
import { looseStone } from "./crags";
import { strew } from "./shores";
import { house, lampLit } from "./houses";
import { Marks } from "./marks";
import { mover, MOVER } from "./movers";
import { Person } from "./people";
import { dress, Press, type Garden } from "./plants";
import { seedOf } from "./pixels";
import { hourLight } from "./sky";
import { buildRoom, stand, sunbeam, windowGlass, type Room } from "./rooms";
import { plump } from "./solids";
import { flame, lampGlass, thing, type Model } from "./things";
import { wallPiece, type WallPart } from "./walls";

/** Pixels the 2D scene lifts a sprite by for one altitude step. */
const RISE = 20;
type Chunk = { group: THREE.Group; stamp: string };
type Prop = { group: THREE.Group; name: string; x: number; y: number; light?: THREE.Vector3; seen: number; tall: number };
const looks = new WeakMap<object, string>();
/** The scene remakes equal appearances; only a changed one is a new model. */
const lookKey = (a: object) => { let k = looks.get(a); if (!k) looks.set(a, (k = JSON.stringify(a))); return k; };

/** The world as a tabletop model: a view on the running scene that decides nothing. */
export class Diorama {
  readonly canvas = document.createElement("canvas");
  /** The scene's state, read once a frame. */
  private st: ReturnType<WorldScene["stage"]>;
  private renderer: THREE.WebGLRenderer;
  private world = new THREE.Scene();
  private lens: Lens;
  private rig = new Rig();
  private sun = new THREE.DirectionalLight();
  private fill = new THREE.HemisphereLight();
  private chunks = new Map<string, Chunk>();
  private sprites = new Map<string, Pixels | undefined>();
  private model?: unknown;
  private hero = new THREE.Vector3();
  private last = performance.now();
  private size = "";
  /** The sharpest this screen and machine have earned. */
  private most = Math.min(1.5, window.devicePixelRatio || 1);
  private ratio = this.most;
  private raised = false;
  private calm = 0;
  private slow = 0;
  private off: (() => void)[] = [];
  private people = new Map<string, Person>();
  private beasts = new Map<string, Beast>();
  private sets = new Map<string, Prop>();
  private homes = new Map<string, THREE.Group>();
  private walls = new Map<string, WallPart[]>();
  private items = new Map<string, Model>();
  private air: Air;
  private marks: Marks;
  private stir: Stir;
  private life: Life;
  private prints: Prints;
  private movers = new Map<Phaser.GameObjects.Image, { group: THREE.Group; frame: string; yaw: number }>();
  private mounts = new Map<string, Beast>();
  private away = false;
  private room?: Room & { space: string };
  private tick = 0;
  private budget = 0;
  /** Tilt-shift, from the player's own setting. */
  blur = true;

  constructor(private scene: WorldScene, private onFail?: (error: unknown) => void) {
    this.st = scene.stage();
    const game = scene.game.canvas, holder = game.parentElement!;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: "high-performance", stencil: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Drawn every other frame: half the cost, and nobody sees a shadow's thirtieth of a second.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.canvas.className = "diorama-canvas";
    Object.assign(this.canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    holder.insertBefore(this.canvas, game);
    game.style.opacity = "0";
    this.off.push(() => { game.style.opacity = ""; this.canvas.remove(); });
    this.lens = new Lens(this.renderer);
    this.world.environment = studio(this.renderer);
    this.world.environmentIntensity = 0.34;
    this.world.background = new THREE.Color("#8fc3e8");
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2560, 2560);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3.4;
    this.world.add(this.sun, this.sun.target, this.fill);
    paintWith(this.renderer);
    this.air = new Air(this.world);
    this.marks = new Marks(this.world, holder);
    this.stir = new Stir(this.renderer);
    this.life = new Life(this.world, this.air, this.stir);
    this.prints = new Prints(this.world);
    this.off.push(() => { this.air.dispose(); this.marks.dispose(); this.stir.dispose(); this.life.dispose(); this.prints.dispose(); });
    const cameras = scene.cameras as unknown as { getVisibleChildren(c: unknown[], cam: unknown): unknown[] }, visible = cameras.getVisibleChildren;
    cameras.getVisibleChildren = (c, cam) => (this.away ? visible.call(cameras, c, cam) : []);
    this.off.push(() => { cameras.getVisibleChildren = visible; });
    this.listen(holder);
    scene.setOffstage(true);
    this.off.push(() => scene.setOffstage(false));
    // An error thrown here would stop the game's own loop, so the view gives up instead.
    const frame = () => {
      try { this.frame(); }
      catch (error) { console.error("Diorama view stopped:", error); this.dispose(); this.onFail?.(error); }
    };
    // After the scene's own post-render work, which measures the time left to it from the start of the frame.
    scene.game.events.on("postrender", frame);
    this.off.push(() => scene.game.events.off("postrender", frame));
  }

  private missing = new Map<string, number>();
  /** A sprite's pixels. Sheets load on demand, so a miss is asked for again later, not at every tuft. */
  private pixels = (name: string) => {
    const have = this.sprites.get(name), now = performance.now();
    if (have || now < (this.missing.get(name) ?? 0)) return have;
    const f = this.st.frame(name);
    if (!f || !drawable(f.source.image)) { this.missing.set(name, now + 1200); return undefined; }
    const p = readFrame(f as never);
    this.sprites.set(name, p);
    return p;
  };
  /** Where a 2D sprite stands on the model. */
  private spot(image: { x: number; y: number }, lift: number, out: THREE.Vector3) {
    const st = this.st, e = st.runtime.engine, x = image.x / 16;
    let z = (image.y + lift) / 16;
    if (e.state.player.pos.space !== "outside") return out.set(x, 0, z - 0.42);
    const sample = e.world.topography;
    if (!sample) return out.set(x, 0, z - 0.42);
    const base = z;
    for (let i = 0; i < 3; i++) z = base + (elevation(sample, x, z - 0.05) / TIER) * (RISE / 16);
    return out.set(x, surfaceHeight(sample, x, z - 0.42), z - 0.42);
  }

  private frame() {
    this.st = this.scene.stage();
    const st = this.st, rt = st.runtime, e = rt.engine, now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.fit();
    const player = st.entities.get("player");
    if (!player) return;
    if (this.stepAside()) return;
    if (this.model !== e.world) this.reset(e.world);
    const indoors = e.state.player.pos.space !== "outside";
    this.spot(player, (player.getData("arcLift") as number) || 0, this.hero);
    const zoom = rt.zoom, tall = 27 / zoom ** 0.92;
    const shot: Shot = { x: this.hero.x, y: indoors ? 0 : elevation(e.world.topography!, this.hero.x, this.hero.z), z: this.hero.z, tall, pitch: 55 - Math.min(16, (zoom - 1) * 4.5) };
    this.enter(indoors ? e.state.player.pos.space : undefined);
    if (this.room) {
      // Indoors the picture is one room, held still while you are in it.
      const x = this.hero.x - 1, z = this.hero.z - 1, r = this.room.layout.rooms.find((q) => x >= q.x - 0.2 && x < q.x + q.w + 0.2 && z >= q.y - 0.6 && z < q.y + q.d + 0.4), a = this.lens.camera.aspect;
      shot.tall = tall * 0.8;
      shot.pitch = 54;
      shot.y = 0;
      if (r) { const fit = Math.max(r.d + 2.4, (r.w + 3) / a); shot.tall = Math.min(fit, tall * 0.92); shot.frame = { l: r.x - 0.6, r: r.x + r.w + 2.6, t: r.y - 1.5, b: r.y + r.d + 2.2 }; }
    }
    const map = e.world.pack.setting?.playableMap?.size;
    if (!indoors && map) shot.frame = { l: -map / 2, r: map / 2, t: -map / 2, b: map / 2 };
    const seen = this.rig.update(this.lens.camera, shot, dt);
    this.tick++;
    this.begun ||= this.scene.game.canvas.dataset.terrainPlayable === "true";
    const playable = this.begun && this.opened > 0;
    this.budget = now + 9;
    if (!indoors) { this.survey(seen); this.build(playable ? 5 : 12); }
    for (const c of this.chunks.values()) c.group.visible = !indoors;
    for (const h of this.homes.values()) h.visible = !indoors;
    this.tidy(now / 1000);
    this.furnish(now / 1000);
    this.cast(now / 1000, dt);
    this.traffic();
    this.relight(seen, indoors);
    this.lamplight(now / 1000, indoors);
    shared.uTime.value = now / 1000;
    shared.uHero.value.copy(this.hero);
    shared.uSnow.value = st.snow;
    shared.uWet.value = st.weather?.wetness ?? 0;
    const wind = st.weather?.wind as { speed?: number; dir?: number } | undefined;
    shared.uWind.value.set(0.5 + Math.min(1.6, (wind?.speed ?? 0.3)) * 0.4, 0.2);
    waterUniforms.uRain.value = st.weather?.condition === "rain" ? 0.35 + (st.weather.rain ?? 0.5) * 0.65 : 0;
    surfUniforms.uSurf.value = 0.85 + Math.min(1, (wind?.speed ?? 0.3) * 0.5) * 0.45;
    this.air.update(dt, this.rig.look, seen, st.weather, indoors, shared.uWind.value, this.hanging());
    this.prints.update(now / 1000, !indoors);
    if (!indoors) this.stir.update(this.hero.x, this.hero.z, this.stirring(dt), dt);
    const dusk = hourLight((((rt.displayClock() / 3600) % 24) + 24) % 24, st.weather);
    if (e.world.topography) this.life.update(dt, now / 1000, { look: this.rig.look, hero: this.hero, topo: e.world.topography, season: st.season, dark: dusk.dark, rain: waterUniforms.uRain.value, snow: st.snow, mist: st.weather?.condition === "mist" ? 0.42 : 0, sky: dusk.sky, indoors });
    this.point(now / 1000);
    const n = this.hero.clone().setY(this.hero.y + 0.9).project(this.lens.camera), h = this.canvas.height;
    shared.uHeroNdc.value.set((n.x * 0.5 + 0.5) * this.canvas.width * (760 / h), (n.y * 0.5 + 0.5) * 760, this.veil(dt), 760 / h);
    this.lens.centre.set(n.x * 0.5 + 0.5, n.y * 0.5 + 0.5);
    // Behind the arrival screen the model is only built, not drawn.
    if (!this.begun && this.tick > 2) return;
    this.lens.blur = this.blur ? (this.room ? 0.55 : 1) : 0;
    this.fade(dt);
    this.renderer.shadowMap.needsUpdate = this.tick % 2 === 0 || !this.sun.shadow.map;
    this.renderer.info.reset();
    this.lens.render(this.world, this.rig.focus, 1);
    this.adapt(dt);
  }
  /** Pollen, spores, drifting leaves or ice dust: whatever the air of this country carries on a dry day. */
  private hanging() {
    const st = this.st, topo = st.runtime.engine.world.topography, h = topo?.(Math.floor(this.hero.x), Math.floor(this.hero.z))?.habitat, eco = h?.ecology ?? "";
    return /tropical|wetland/.test(eco) ? { colour: "#fff6c4", amount: 0.9, size: 0.03 } : /desert|savanna|scrub/.test(eco) ? { colour: "#ffe2ac", amount: 0.7, size: 0.026 } : eco === "tundra" ? { colour: "#ffffff", amount: 0.8, size: 0.022 } : st.season === "winter" ? undefined : { colour: "#fffbe0", amount: 0.6, size: 0.03 };
  }
  private feet = new Map<string, { foot: number; up: boolean; x: number; z: number }>();
  /** What a foot meets, and what comes of it. */
  private tread(id: string, foot: number, at: THREE.Vector3, heading: number, o: { run: boolean; air: boolean; paw?: boolean; t: number }) {
    const topo = this.st.runtime.engine.world.topography, was = this.feet.get(id), landed = !!was?.up && !o.air;
    if (!was || was.up !== o.air || was.foot !== foot) this.feet.set(id, { foot, up: o.air, x: at.x, z: at.z });
    if (this.room || !topo || !was || o.air || (was.foot === foot && !landed)) return;
    const x = at.x, z = at.z, c = topo(Math.floor(x), Math.floor(z)), near = Math.hypot(x - this.hero.x, z - this.hero.z), me = id === "player";
    if (!c || near > 16) return;
    const side = foot % 2 ? 0.1 : -0.1, px = x + Math.cos(heading) * side, pz = z - Math.sin(heading) * side, wet = depthInto(topo, x, z), snow = c.surface === "snow" || (shared.uSnow.value > 0.45 && !c.pavement), paved = !!c.pavement || c.feature === "paving" || c.bridge || c.pier;
    if (wet > 0 && !c.bridge && !c.pier) {
      const force = landed ? 1 : o.run ? 0.5 : 0.16;
      this.stir.splash(px, pz, 0.05 + force * 0.17, 0.2 + force * 0.18);
      if (landed || o.run || me) this.air.splash(px, at.y + Math.max(0, elevation(topo, x, z) - WATERLINE - at.y), pz, force);
      return;
    }
    if (paved) { if (landed) this.air.puff(x, at.y, z, "#e9dfcb", { size: 0.07, life: 0.35, up: 0.4, spread: 1.1, n: 5 }); return; }
    const sand = c.surface === "sand" || (c.waterVisual?.kind === "sea" && c.surface === "gravel"), muddy = c.surface === "damp" || c.surface === "soil" || (shared.uWet.value > 0.4 && !!c.pathArt?.length), tone = sand ? `#${sandColour(c).clone().lerp(new THREE.Color("#ffffff"), 0.18).getHexString()}` : snow ? "#f4f9ff" : "#dcc39a";
    if (sand || snow || muddy) {
      const h = 0.12, y = surfaceHeight(topo, px, pz), slope = new THREE.Vector3(surfaceHeight(topo, px - h, pz) - surfaceHeight(topo, px + h, pz), h * 2, surfaceHeight(topo, px, pz - h) - surfaceHeight(topo, px, pz + h)).normalize(), washed = sand && c.waterVisual?.kind === "sea" && wet > -1.25;
      this.prints.put(new THREE.Vector3(px, y + 0.012, pz), slope, heading, o.t, washed ? 2.4 : snow ? 60 : sand ? 26 : 12, snow ? [0.52, 0.64, 0.84] : sand ? [0.52, 0.48, 0.43] : [0.5, 0.45, 0.4], o.paw ? 0.2 : 0.36, !!o.paw);
    }
    if (landed) this.air.puff(x, at.y, z, sand || snow ? tone : "#e9dfc4", { size: 0.1, life: 0.45, up: 0.6, spread: 1.3, n: 8 });
    else if ((sand || snow) && (o.run || me)) this.air.puff(px, at.y, pz, tone, { size: o.run ? 0.1 : 0.045, life: o.run ? 0.42 : 0.3, up: o.run ? 0.8 : 0.35, spread: o.run ? 0.7 : 0.35, fall: 1.4, n: o.run ? 3 : 1 });
    else if (o.run && !snow && (c.surface === "grass" || c.surface === "damp" || c.surface === "dry") && !(c.pathArt?.length)) { const g = swardOf(c, this.st.season).turf; this.air.puff(px, at.y + 0.05, pz, new THREE.Color(g[0] * 1.3, g[1] * 1.3, g[2] * 1.2), { size: 0.075, life: 0.7, up: 1.5, spread: 0.9, fall: 3.4, leaf: true, n: 2 }); }
    else if (o.run && me) this.air.puff(px, at.y, pz, "#e6d3a8", { size: 0.065, life: 0.4, up: 0.5, spread: 0.6, n: 3 });
    // Pushing through something leafy shakes a little of it loose.
    const d = this.st.runtime.engine.world.decoration(Math.floor(x), Math.floor(z));
    if (d && /tuft|shrub|bush|fern|ginger|scrub|heath|reed|sedge|tussock/.test(d.sprite)) { const g = swardOf(c, this.st.season).turf, dry = /dry|gold/.test(d.sprite); this.air.puff(x, at.y + 0.35, z, dry ? "#e6cd7a" : new THREE.Color(g[0] * 1.2, g[1] * 1.35, g[2]), { size: 0.1, life: 1, up: 1.3, spread: 0.9, fall: 2.2, leaf: true, n: o.run ? 4 : 2 }); }
  }
  private went = new Map<THREE.Object3D, THREE.Vector3>();
  /** Everyone near enough to bend the grass or ring the water, nearest first. */
  private stirring(dt: number) {
    const topo = this.st.runtime.engine.world.topography, out: (Mover & { d: number })[] = [], old = this.went;
    this.went = new Map();
    for (const [list, size] of [[this.people, 0.34], [this.beasts, 0.3]] as const) for (const { group } of list.values()) {
      const p = group.position, d = Math.hypot(p.x - this.hero.x, p.z - this.hero.z);
      if (d > 14) continue;
      const was = old.get(group), step = was && dt > 0 && was.distanceTo(p) < 2 ? 1 / dt : 0;
      this.went.set(group, p.clone());
      out.push({ d, x: p.x, z: p.z, vx: was ? (p.x - was.x) * step : 0, vz: was ? (p.z - was.z) * step : 0, size, wet: !!topo && depthInto(topo, p.x, p.z) > 0 });
    }
    return out.sort((a, b) => a.d - b.d);
  }
  private hidden = 0;
  private covered = false;
  /** How far to open what stands in front of the player: only while something does. */
  private veil(dt: number) {
    const w = this.st.runtime.engine.world, { x, y, z } = this.hero;
    if (this.tick % 5 === 0) {
      const slope = Math.tan(Math.asin(Math.min(0.99, (this.lens.camera.position.y - this.rig.look.y) / this.rig.focus))), over = (dz: number, tall: number) => dz > 0 && dz * slope < tall - 0.9;
      this.covered = !this.room && (w.places.some((b) => x > b.x - 0.6 && x < b.x + b.w + 0.6 && over(b.y - z + 0.4, 9) && b.y + b.h > z && this.homes.has(b.id) && over(b.y + b.h / 2 - z, (this.homes.get(b.id)!.userData.tall as number) - y + this.homes.get(b.id)!.position.y))
        || [...this.sets.values()].some((s) => s.tall > 2 && Math.abs(s.group.position.x - x) < 1.9 && over(s.group.position.z - z, s.tall + s.group.position.y - y))
        || [0, 1, 2, 3, 4].some((dz) => [-2, -1, 0, 1, 2].some((dx) => { const d = w.decoration(Math.floor(x) + dx, Math.floor(z) + dz + 1); return !!d?.solid && d.sprite.startsWith("nature-") && over(dz + 0.6, Math.min(5, (this.pixels(d.sprite)?.h ?? 0) / 20)); })));
    }
    this.hidden += ((this.covered ? 1 : 0) - this.hidden) * (1 - Math.exp(-dt * 9));
    return this.hidden;
  }
  /** Fewer pixels on a machine that cannot keep up, and back when it can. */
  private adapt(dt: number) {
    if (document.hidden) return;
    this.slow = this.slow * 0.96 + (dt > 0.022 ? 1 : 0) * 0.04;
    this.calm = this.slow < 0.12 ? this.calm + dt : 0;
    // Loading is slow on any machine, so a drop is not for good; one that recurs is.
    if (this.slow > 0.8 && this.ratio > 0.8) { if (this.raised) this.most = this.ratio * 0.9; this.ratio = Math.max(0.8, this.ratio * 0.87); this.slow = 0.3; this.size = ""; }
    else if (this.calm > 4 && this.ratio < this.most * 0.99) { this.ratio = Math.min(this.most, this.ratio * 1.12); this.raised = true; this.calm = 0; this.size = ""; }
  }
  private fit() {
    const box = this.scene.game.canvas.parentElement!, key = `${box.clientWidth}x${box.clientHeight}@${this.ratio}`;
    if (key === this.size || !box.clientWidth) return;
    this.size = key;
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(box.clientWidth, box.clientHeight, false);
    this.lens.resize(this.canvas.width, this.canvas.height);
  }
  private reset(world: ReturnType<WorldScene["stage"]>["runtime"]["engine"]["world"]) {
    this.model = world;
    this.builder = undefined;
    this.opened = 0;
    for (const map of [this.people, this.beasts, this.sets, this.homes, this.movers, this.mounts] as unknown as Map<unknown, { group?: THREE.Object3D }>[]) {
      for (const x of map.values()) this.world.remove(x.group ?? (x as THREE.Object3D));
      map.clear();
    }
    this.air.clear();
    this.life.clear();
    this.prints.clear();
    this.walls.clear();
    for (const e of world.enclosures) for (const p of e.parts ?? []) {
      const key = `${Math.floor(p.x / CHUNK)},${Math.floor(p.y / CHUNK)}`, list = this.walls.get(key);
      if (list) list.push(p); else this.walls.set(key, [p]);
    }
    for (const c of this.chunks.values()) this.drop(c);
    this.chunks.clear();
    this.rig.cut();
    groundTint("#d6cbb5");
    waterTint(world.pack.setting?.environment?.ecology ?? "");
  }
  private drop(c: Chunk) {
    this.world.remove(c.group);
    c.group.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose();
      else if (o instanceof THREE.Mesh && (o.name === "ground" || o.name === "water")) o.geometry.dispose();
    });
  }
  private span = { l: 0, r: 0, t: 0, b: 0, reach: 0 };
  private builder?: Generator<void, void>;
  /** 0 until the ground about the player is laid, then the scene opens. */
  private opened = 0;
  /** The scene has been playable once; after that only the model's own ground matters. */
  private begun = false;
  /** Chunks and buildings are made nearest first, a few milliseconds of them a frame. */
  private build(ms: number) {
    const until = performance.now() + ms;
    this.builder ??= this.building();
    do if (this.builder.next().done) { this.builder = undefined; break; } while (performance.now() < until);
  }
  private *building(): Generator<void, void> {
    for (;;) {
      const chunk = this.nextChunk(), home = this.nextHome();
      if (!chunk && !home) return;
      if (chunk && (!home || chunk.d < home.d + 14)) yield* this.layChunk(chunk);
      else if (home) yield* this.raise(home);
    }
  }
  private worked = { revision: -1, by: new Map<string, string>() };
  /** Changes when a chunk's season or its own dug, cut and planted tiles do. */
  private stamp(key: string) {
    const { tiles, tilesRevision = 0 } = this.st.runtime.engine.state;
    if (this.worked.revision !== tilesRevision) {
      this.worked = { revision: tilesRevision, by: new Map() };
      for (const [at, edit] of Object.entries(tiles ?? {})) { const [x, y] = at.split(",").map(Number), k = `${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`; this.worked.by.set(k, (this.worked.by.get(k) ?? "") + at + JSON.stringify(edit)); }
    }
    return this.st.season + (this.worked.by.get(key) ?? "");
  }
  private nextChunk() {
    const { l, r, t, b } = this.span, cam = this.rig.look;
    let best: { key: string; cx: number; cz: number; d: number } | undefined;
    for (let cz = Math.floor(t / CHUNK); cz <= Math.floor(b / CHUNK); cz++) for (let cx = Math.floor(l / CHUNK); cx <= Math.floor(r / CHUNK); cx++) {
      const key = `${cx},${cz}`, have = this.chunks.get(key);
      if (have?.stamp === this.stamp(key)) continue;
      const d = Math.hypot((cx + 0.5) * CHUNK - cam.x, (cz + 0.5) * CHUNK - cam.z) + (have ? 60 : 0);
      if (!best || d < best.d) best = { key, cx, cz, d };
    }
    return best;
  }
  private *layChunk({ key, cx, cz }: { key: string; cx: number; cz: number }) {
    const st = this.st, e = st.runtime.engine, w = e.world, stamp = this.stamp(key), near = patch(w.topography!, cx, cz);
    const garden: Garden = { sample: w.topography!, season: st.season, year: w.pack.setting?.year ?? 1500, sprite: this.pixels, decoration: (x, z) => w.decoration(x, z), stone: looseStone, tile: (x, z) => e.state.tiles?.[`${x},${z}`] as never };
    const group = yield* buildGround(near, cx, cz, st.season), rest = yield* dress(near, cx, cz, garden, group), wall = this.walls.get(key);
    yield* buildCliffs(near, cx, cz, st.season, group, w.pack.setting);
    const beach = new Press();
    yield* strew(near, cx, cz, beach);
    beach.flush(group);
    if (wall) { const press = new Press(); for (const p of wall) wallPiece(press, p, elevation(w.topography!, p.x + 0.5, p.y + 0.5)); press.flush(group); }
    for (const r of rest) { yield; const m = this.model3d(r.sprite); m.position.set(r.x, surfaceHeight(near, r.x, r.z), r.z); group.add(m); }
    const old = this.chunks.get(key);
    if (old) this.drop(old);
    this.world.add(group);
    this.chunks.set(key, { group, stamp });
  }
  private nextHome() {
    const w = this.st.runtime.engine.world, look = this.rig.look;
    let best: { b: Place; art: Pixels; d: number } | undefined;
    for (const b of w.places) {
      if (this.homes.has(b.id)) continue;
      const d = Math.hypot(Math.max(b.x - look.x, 0, look.x - b.x - b.w), Math.max(b.y - look.z, 0, look.z - b.y - b.h));
      if (d > this.span.reach || (best && d >= best.d)) continue;
      const art = this.pixels(b.sprite);
      if (art) best = { b, art, d };
    }
    return best;
  }
  private *raise({ b, art }: { b: Place; art: Pixels }) {
    const topo = this.st.runtime.engine.world.topography, g = yield* house(b, art, this.pixels(`${b.sprite.replace(/-(north|east|west)$/, "")}-glow`));
    g.position.y = topo ? elevation(topo, b.x + b.w / 2, b.y + b.h + 0.4) : 0;
    g.userData.tall = new THREE.Box3().setFromObject(g).max.y - g.position.y;
    this.homes.set(b.id, g);
    this.world.add(g);
  }
  /** Marks what is in reach and lets go of what is far behind. */
  private survey(tall: number) {
    const cam = this.rig.look, across = tall * this.lens.camera.aspect * 0.64 + 5;
    this.span = { l: cam.x - across, r: cam.x + across, t: cam.z - tall * 1.15 - 3, b: cam.z + tall * 0.65 + 4, reach: across + 6 };
    if (this.tick % 30) return;
    for (const [key, c] of this.chunks) { const [cx, cz] = key.split(",").map(Number); if (Math.hypot((cx + 0.5) * CHUNK - cam.x, (cz + 0.5) * CHUNK - cam.z) > across + CHUNK * 3) { this.drop(c); this.chunks.delete(key); } }
    for (const [id, g] of this.homes) if (g.position.distanceTo(cam) > this.span.reach * 1.5 + 24) { this.world.remove(g); this.homes.delete(id); }
  }
  private model3d(sprite: string, model = thing(sprite, this.pixels(sprite))) {
    const g = new THREE.Group();
    for (const part of model) { const m = new THREE.Mesh(part.geo, part.mat); m.castShadow = !(part.mat instanceof THREE.MeshBasicMaterial); m.receiveShadow = true; g.add(m); if (part.light) g.userData.light = part.light; }
    return g;
  }
  /** Hands the picture back to the 2D scene wherever there is no model yet: underground, aboard ship, at the wheel. */
  private stepAside() {
    const e = this.st.runtime.engine, me = e.state.player, space = me.pos.space, away = (space !== "outside" && !e.interiorOf?.(space)) || !!me.drivingVehicle || !!me.riding?.cycle || (space === "outside" && !e.world.topography);
    if (away !== this.away) {
      this.away = away;
      this.scene.setOffstage(!away);
      this.canvas.style.visibility = this.marks.layer.style.visibility = away ? "hidden" : "";
      this.scene.game.canvas.style.opacity = away ? "" : "0";
      this.rig.cut();
    }
    return away;
  }
  /** Cars, boats and trains, which the scene keeps apart from its entities. */
  private traffic() {
    if (this.tick % 8 === 0) {
      const seen = new Set<Phaser.GameObjects.Image>();
      if (!this.room) for (const o of this.scene.children.list as Phaser.GameObjects.Image[]) { const n = o.visible && o.type === "Image" ? o.frame.name : ""; if ((n[0] === "v" || n[0] === "b" || n[0] === "t") && MOVER.test(n)) seen.add(o); }
      for (const image of this.st.entities.values()) seen.delete(image);
      for (const [image, m] of this.movers) if (!seen.has(image)) { this.world.remove(m.group); this.movers.delete(image); }
      for (const image of seen) if (!this.movers.has(image)) { const m = mover(image.frame.name, this.pixels(image.frame.name)); if (m) { const group = this.model3d("", m.model); this.movers.set(image, { group, frame: image.frame.name, yaw: m.yaw }); this.world.add(group); } }
    }
    const topo = this.st.runtime.engine.world.topography, p = new THREE.Vector3();
    for (const [image, m] of this.movers) {
      if (image.frame?.name !== m.frame && image.frame) { m.frame = image.frame.name; m.yaw = mover(m.frame, this.pixels(m.frame))?.yaw ?? m.yaw; }
      const b = image.getBounds();
      this.spot({ x: b.centerX, y: b.centerY + b.height * 0.2 }, 0, p);
      const boat = /^boat/.test(m.frame) && !!topo, sway = performance.now() / 1000 + p.x;
      if (boat) p.y = elevation(topo, p.x, p.z) - WATERLINE + Math.sin(sway * 1.1) * 0.035;
      m.group.rotation.z = boat ? Math.sin(sway * 0.8) * 0.035 : 0;
      m.group.rotation.x = boat ? Math.sin(sway * 1.3 + 1) * 0.02 : 0;
      m.group.visible = image.visible;
      m.group.position.copy(p);
      m.group.rotation.y += Math.atan2(Math.sin(m.yaw - m.group.rotation.y), Math.cos(m.yaw - m.group.rotation.y)) * 0.25;
    }
  }
  /** Builds the room the player is in, and takes it down when they leave. */
  private enter(space: string | undefined) {
    if (this.room?.space === space) return;
    if (this.room) { this.world.remove(this.room.group); this.room = undefined; }
    const layout = space && this.st.runtime.engine.interiorOf?.(space);
    this.rig.cut();
    if (!space || !layout) return;
    this.room = { ...buildRoom(layout), space };
    this.world.add(this.room.group);
  }
  /** Furniture lies as the engine left it: shoved, lifted, broken, lit. */
  private tidy(t: number) {
    const r = this.room;
    if (!r) return;
    const st = this.st, objects = new Map(st.runtime.engine.state.objects.filter((o) => o.pos.space === r.space).map((o) => [o.id, o]));
    for (const s of r.stands) {
      const o = objects.get(`${r.space}-room-${s.q.id}`), f = r.layout.furniture.find((q) => q.propId === s.q.id);
      if (f) { s.group.visible = !!o && !o.carriedBy && !o.broken; if (o) stand(s, o.pos.x, o.pos.y); s.group.rotation.x = o?.tipped ? 1.4 : 0; s.group.rotation.z = (o?.lean ?? 0) * 0.16; }
      const lit = o ? !!o.open || (s.q.on && o.open === undefined) : s.q.on;
      if (s.fire) { s.fire.visible = lit; s.fire.scale.set(1 + Math.sin(t * 11 + s.q.id) * 0.1, 1 + Math.sin(t * 14 + s.q.id) * 0.16, 1); }
      s.group.userData.lit = s.q.kind === "window" ? false : lit;
    }
  }
  /** Everything set down in the world, placed where the scene has it. */
  private furnish(t: number) {
    const st = this.st, p = new THREE.Vector3(), own = this.room && `${this.room.space}-`;
    for (const [id, image] of st.entities) {
      if (own && id.startsWith(own)) continue;
      if (id === "player" || st.humans.has(id) || st.fauna.has(id)) continue;
      const name = String(image.frame?.name ?? "").replace(/-[fm]\d+$/, "");
      if (!image.visible || !name || name === "__BASE" || name === "__DEFAULT" || name === "door-open" || /door-open|^bank-|^human-/.test(name) || id.endsWith(":wall")) continue;
      let set = this.sets.get(id);
      if (!set || set.name !== name) {
        if (performance.now() > this.budget) { if (set) set.seen = this.tick; continue; }
        if (set) this.world.remove(set.group);
        const group = this.model3d(name);
        set = { group, name, x: NaN, y: NaN, light: group.userData.light, seen: 0, tall: (this.pixels(name)?.h ?? 0) / 20 };
        this.sets.set(id, set);
        this.world.add(group);
        if (st.fires.has(id) && !set.light) { set.light = new THREE.Vector3(0, 0.7, 0); const f = this.model3d("", flame(0.17, 0.5)); f.position.y = 0.45; f.name = "flame"; group.add(f); }
        if (st.lamps.has(id) && !set.light) set.light = new THREE.Vector3(0, 1.2, 0);
      }
      set.seen = this.tick;
      if (set.x !== image.x || set.y !== image.y) {
        set.x = image.x; set.y = image.y;
        const arc = (image.getData("arcLift") as number) || 0;
        this.spot(image, arc, p);
        set.group.position.set(p.x, p.y + arc / 16, p.z);
        set.group.scale.setScalar(Math.abs(image.scaleX) < 0.9 ? 0.6 : 1);
        set.group.rotation.y = /wallsign|sign|board|pitch|counter|bench|table/.test(name) ? 0 : ((seedOf(id) % 100) / 100 - 0.5) * 0.5;
      }
      if (st.fires.has(id)) set.group.traverse((m) => { if (m instanceof THREE.Mesh && m.material instanceof THREE.MeshBasicMaterial) m.scale.set(1 + Math.sin(t * 11 + set!.x) * 0.1, 1 + Math.sin(t * 14 + set!.y) * 0.16, 1); });
    }
    for (const [id, s] of this.sets) if (s.seen !== this.tick) { this.world.remove(s.group); this.sets.delete(id); }
  }
  /** Moves the people and animals to where the scene has them, in the pose it chose. */
  private cast(t: number, dt: number) {
    const st = this.st, e = st.runtime.engine, p = new THREE.Vector3(), me = e.state.player;
    for (const id of ["player", ...[...st.humans.keys()].filter((k) => k !== "player")]) {
      const image = st.entities.get(id), pose = st.posed?.get(id);
      if (!image || !pose || !image.visible) continue;
      let who = this.people.get(id);
      if (!who || (who.look !== pose.appearance && lookKey(who.look) !== lookKey(pose.appearance))) {
        if (who && who.seen !== this.tick - 1) { this.world.remove(who.group); who.dispose(); who = undefined; }
        if (!who || performance.now() < this.budget) {
          if (performance.now() > this.budget && id !== "player") continue;
          if (who) { this.world.remove(who.group); who.dispose(); }
          who = new Person(pose.appearance, pose.age, id);
          this.people.set(id, who);
          this.world.add(who.group);
        }
      }
      who.seen = this.tick;
      const arc = (image.getData("arcLift") as number) || 0, held = st.held.get(id), burden = !!held && /study-prop|@(hand|arms|both|front)/.test(held) && !/stick|@head|@back/.test(held);
      this.spot(image, arc, p);
      let lift = arc / 16;
      if (id === "player" && me.perch) { const at = me.perch.at ?? me.pos; p.x = at.x + 0.5; p.z = at.y + 0.55; lift += me.perch.rise / 16; }
      const topo = !this.room && e.world.topography;
      if (topo && !arc && !(id === "player" && me.perch)) {
        // Feet find the bed when wading, and the surface when swimming or aboard.
        const wet = depthInto(topo, p.x, p.z), level = elevation(topo, p.x, p.z) - WATERLINE;
        if (wet > 0 && !topo(Math.floor(p.x), Math.floor(p.z))?.bridge) p.y = image.getData("aboard") ? level + 0.1 : /swim|tread|surface/.test(pose.pose) ? level - 0.95 : Math.max(p.y, level - 0.5);
        else if (wet > 0) p.y = level + WATERLINE;
      }
      const ride = st.humans.get(id)?.riding;
      if (ride && !ride.cycle) {
        let mount = this.mounts.get(id);
        if (!mount) { this.mounts.set(id, (mount = new Beast(ride.speciesId, undefined, `${ride.speciesId}+${ride.coat ?? ""}`, 1))); this.world.add(mount.group); }
        mount.update(p.x, p.y, p.z, ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][pose.facing] ?? "south", "idle", 1, t, dt);
        lift += /camel|elephant/.test(ride.speciesId) ? 1.25 : 0.72;
      } else if (this.mounts.has(id)) { this.world.remove(this.mounts.get(id)!.group); this.mounts.delete(id); }
      const bed = st.pillows.get(id);
      if (bed) { who.sleep(bed.x / 16 + 0.5, bed.y / 16 + (bed.upright ? 0.4 : 0.9), t); continue; }
      who.update(ride && !ride.cycle ? { ...pose, pose: "ride" } : pose, p.x, p.y, p.z, lift, t, dt, burden, id !== "player" && Math.hypot(p.x - this.hero.x, p.z - this.hero.z) < 3.4 ? this.hero : undefined);
      this.carry(who, held, burden);
      this.tread(id, who.foot, who.group.position.clone().setY(p.y), who.heading, { run: pose.pose === "run" || pose.pose === "skid", air: arc > 1.5, t });
    }
    for (const [id, who] of this.people) if (who.seen !== this.tick) { this.world.remove(who.group); who.dispose(); this.people.delete(id); const m = this.mounts.get(id); if (m) { this.world.remove(m.group); this.mounts.delete(id); } }
    for (const [id, f] of st.fauna) {
      const image = st.entities.get(id);
      if (!image?.visible) continue;
      let beast = this.beasts.get(id);
      if (!beast) {
        if (performance.now() > this.budget) continue;
        const name = String(image.frame.name), art = this.pixels(name);
        beast = new Beast(f.species, art, f.art ?? f.species, seedOf(id) % 100);
        this.beasts.set(id, beast);
        this.world.add(beast.group);
      }
      beast.seen = this.tick;
      this.spot(image, 0, p);
      beast.update(p.x, p.y, p.z, f.facing, f.state, f.scale, t, dt);
      const pace = this.feet.get(id), moved = pace ? Math.hypot(p.x - pace.x, p.z - pace.z) : 1;
      if (!pace || moved > 0.34 * f.scale) { this.tread(id, (pace?.foot ?? 0) + 1, p, pace ? Math.atan2(p.x - pace.x, p.z - pace.z) : 0, { run: false, air: false, paw: true, t }); this.feet.set(id, { foot: (pace?.foot ?? 0) + 1, up: false, x: p.x, z: p.z }); }
    }
    for (const [id, b] of this.beasts) if (b.seen !== this.tick) { this.world.remove(b.group); this.beasts.delete(id); }
  }
  /** Puts the thing they hold in their hand, on their head or in their arms. */
  private carry(who: Person, held: string | undefined, burden: boolean) {
    if (who.held?.key === held) return;
    if (who.held) who.held.mesh.removeFromParent();
    who.held = undefined;
    if (!held) return;
    let model = this.items.get(held);
    if (!model) {
      const art = this.st.carried(held) as unknown as { image: HTMLCanvasElement; width: number; height: number } | undefined;
      if (!art) return;
      const px = art.image.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, art.width, art.height), geo = plump({ w: art.width, h: art.height, data: px.data }, 1 / 26, 0.16, 2);
      if (!geo) return;
      this.items.set(held, (model = [{ geo, mat: new THREE.MeshStandardMaterial({ map: paintedMap({ w: art.width, h: art.height, data: px.data }), roughness: 0.45 }) }]));
    }
    const mesh = this.model3d("", model), k = burden ? 1.2 : 0.8;
    mesh.scale.setScalar(k);
    if (/@head/.test(held)) { mesh.position.y = 0.74; who.headBone.add(mesh); }
    else if (burden) { mesh.position.set(0.25, -0.12, 0.16); who.hand.add(mesh); }
    else { mesh.position.set(0, -0.06, 0.06); mesh.rotation.set(0.5, 0.4, 0); who.hand.add(mesh); }
    who.held = { key: held, mesh };
  }
  /** The scene's own fades become an iris closing on the player. */
  private fade(dt: number) {
    const f = this.scene.cameras.main.fadeEffect as unknown as { isRunning: boolean; isComplete: boolean; direction: boolean; progress: number };
    const shut = f.isRunning ? (f.direction ? f.progress : 1 - f.progress) : f.isComplete && f.direction ? 1 : 0;
    // Stays shut until there is ground to stand on: at the start, out of a door for the first time, after a leap across the map.
    const gap = this.room ? 99 : (this.nextChunk()?.d ?? 99);
    if (gap < 6) this.opened = 0;
    else if (!this.opened && gap > 13) this.opened = 0.001;
    if (this.opened) this.opened = Math.min(1, this.opened + dt / 0.8);
    this.lens.wipe = Math.min(1 - shut, this.opened) ** 1.4;
  }
  private ray = new THREE.Raycaster();
  /** The ground under a point of the canvas. */
  private ground(x: number, y: number, out = new THREE.Vector3()) {
    const el = this.canvas, topo = this.st.runtime.engine.world.topography;
    this.ray.setFromCamera(new THREE.Vector2((x / el.clientWidth) * 2 - 1, 1 - (y / el.clientHeight) * 2), this.lens.camera);
    const { origin, direction } = this.ray.ray;
    let high = this.hero.y;
    for (let i = 0; i < 6; i++) { out.copy(origin).addScaledVector(direction, (high - origin.y) / direction.y); if (this.room || !topo) break; high = elevation(topo, out.x, out.z); }
    return out;
  }
  /** Whatever is drawn under a point: someone, something, or a building. */
  private pick(x: number, y: number): string | undefined {
    const g = this.ground(x, y), ray = this.ray.ray, best = { id: undefined as string | undefined, d: ray.origin.distanceTo(g) + 0.6 }, ball = new THREE.Sphere(), at = new THREE.Vector3(), try3 = (id: string, p: THREE.Vector3, up: number, r: number) => { ball.set(at.copy(p).setY(p.y + up), r); const hit = ray.intersectSphere(ball, new THREE.Vector3()); if (hit) { const d = hit.distanceTo(ray.origin); if (d < best.d) { best.d = d; best.id = id; } } };
    for (const [id, w] of this.people) if (id !== "player") { try3(id, w.group.position, w.tall * 0.78, 0.44); try3(id, w.group.position, w.tall * 0.32, 0.34); }
    for (const [id, b] of this.beasts) try3(this.st.runtime.engine.state.fauna?.find((f) => id.startsWith(f.id))?.id ?? id, b.group.position, 0.4, 0.5);
    const solid = (id: string, o: THREE.Object3D) => { const hit = this.ray.intersectObject(o, true)[0]; if (hit && hit.distance < best.d) { best.d = hit.distance; best.id = id; } };
    for (const [id, s] of this.sets) if (s.group.position.distanceTo(g) < 5) solid(id.replace(/:(row|stock|batch|delivery|wall)(:.*)?$/, ""), s.group);
    if (this.room) for (const s of this.room.stands) { if (s.group.visible && s.group.position.distanceTo(g) < 4) solid(`${this.room.space}-room-${s.q.id}`, s.group); }
    else for (const [id, h] of this.homes) if (h.position.distanceTo(g) < 22) solid(id, h);
    // Rugs, windows and the like are part of the room, not things to choose.
    return best.id && this.st.runtime.engine.inspect(best.id)?.name ? best.id : undefined;
  }
  /** Points the scene's mouse at the tile the model shows there, and picks models directly. */
  private listen(holder: HTMLElement) {
    const input = this.scene.input.manager as unknown as { transformPointer(p: Phaser.Input.Pointer, x: number, y: number, move: boolean): void }, plain = input.transformPointer;
    input.transformPointer = (p, x, y, move) => {
      plain.call(input, p, x, y, move);
      const g = this.ground(p.position.x, p.position.y), cam = this.scene.cameras.main, topo = this.st.runtime.engine.world.topography, lift = this.room || !topo ? 0 : (elevation(topo, g.x, g.z) / TIER) * RISE;
      p.position.set((g.x * 16 - cam.midPoint.x) * cam.zoom + cam.width / 2, (g.z * 16 - lift - cam.midPoint.y) * cam.zoom + cam.height / 2);
    };
    const local = (e: MouseEvent) => { const b = holder.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top] as const; }, mine = (e: Event) => e.target === this.scene.game.canvas;
    const press = (e: MouseEvent) => {
      const st = (this.st = this.scene.stage());
      if (!mine(e) || e.button || e.metaKey || e.ctrlKey || st.blocked || st.aiming || st.phone) return;
      const id = this.pick(...local(e));
      if (id) { st.runtime.select(id); e.stopImmediatePropagation(); }
    };
    let last = 0;
    const hover = (e: MouseEvent) => {
      if (!mine(e) || performance.now() - last < 50) return;
      last = performance.now();
      const st = this.st, at = local(e), id = st.blocked || st.phone ? undefined : this.pick(...at);
      st.hover(id, ...at);
      this.scene.game.canvas.style.cursor = id ? "pointer" : "default";
    };
    const leave = () => this.st.hover(undefined, 0, 0);
    holder.addEventListener("mousedown", press, true);
    holder.addEventListener("mousemove", hover);
    holder.addEventListener("mouseleave", leave);
    this.off.push(() => { input.transformPointer = plain; holder.removeEventListener("mousedown", press, true); holder.removeEventListener("mousemove", hover); holder.removeEventListener("mouseleave", leave); this.scene.game.canvas.style.cursor = ""; });
  }
  /** Tells the shaders where the nearest flames are. */
  private lamplight(t: number, indoors: boolean) {
    const st = this.st, hour = (((st.runtime.displayClock() / 3600) % 24) + 24) % 24, dark = indoors ? 1 : hourLight(hour, st.weather).dark, look = this.rig.look;
    for (const m of lampLit) m.emissiveIntensity = dark * 1.15;
    lampGlass().emissiveIntensity = 0.15 + dark * 3;
    const at: { p: THREE.Vector3; d: number; k: number }[] = [];
    for (const [id, s] of this.sets) if (s.light) { const fire = st.fires.has(id), p = s.light.clone().add(s.group.position); if (fire || dark > 0.05) at.push({ p, d: p.distanceTo(look), k: fire ? 0.35 + dark : dark }); }
    if (this.room) { const day = 1 - hourLight(hour, st.weather).dark; windowGlass().emissiveIntensity = 0.12 + day * 1.7; sunbeam().opacity = day * 0.24; for (const s of this.room.stands) if (s.light && s.group.visible && (s.group.userData.lit || (s.q.kind === "window" && day > 0.2))) { const p = s.light.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), s.group.rotation.y).add(s.group.position), w = s.q.kind === "window"; at.push({ p, d: p.distanceTo(look) + (w ? 6 : 0), k: w ? 0.2 * day : 0.72 }); } }
    if (dark > 0.05 && !indoors) for (const [id, g] of this.homes) { const b = st.runtime.engine.world.place(id); if (b && st.hearthLit(id)) { const p = new THREE.Vector3((b.door?.x ?? b.x + b.w / 2) + 0.5, g.position.y + 1.1, b.y + b.h + 0.55); at.push({ p, d: p.distanceTo(look) + 2, k: dark * 0.62 }); } }
    at.sort((a, b) => a.d - b.d);
    const lit = Math.min(LAMPS, at.length);
    lampUniforms.uLamps.value = lit;
    for (let i = 0; i < lit; i++) lampUniforms.uLamp.value[i].set(at[i].p.x, at[i].p.y, at[i].p.z, at[i].k * (4.6 + Math.sin(t * 9 + i * 2) * 0.35 + Math.sin(t * 23 + i) * 0.2));
  }
  private point(t: number) {
    const st = this.st, e = st.runtime.engine, s = (x: number, z: number) => new THREE.Vector3(x, e.world.topography && e.state.player.pos.space === "outside" ? surfaceHeight(e.world.topography, x, z) : 0, z);
    this.marks.ground("target", st.target && s(st.target.x + 0.5, st.target.y + 0.5), 0.4, t);
    const chosen = st.runtime.selected, who = chosen ? this.people.get(chosen) : undefined, set = chosen ? this.sets.get(chosen) : undefined, beast = chosen ? this.beasts.get(chosen) : undefined, on = who?.group ?? set?.group ?? beast?.group;
    this.marks.ground("picked", on?.position, who ? 0.42 : 0.6, t);
    this.marks.guide(st.guide && s(st.guide.x / 16, st.guide.y / 16).add(new THREE.Vector3(0, 1.6, 0)), t);
    this.marks.traders(st.traders.flatMap((q) => { const w = this.people.get(q.id); return w ? [w.group.position.clone().add(new THREE.Vector3(0, w.tall + 0.62, 0))] : q.door ? [s(q.door.x + 0.5, q.door.y + 0.6).add(new THREE.Vector3(0, 2.1, 0))] : []; }), t);
    const names: { id: string; text: string; tone: string; at: THREE.Vector3 }[] = [];
    for (const [id, w] of this.people) { const kin = st.relations.get(id), role = st.cast.get(id); if (id !== "player" && (kin || role || id === chosen)) names.push({ id, text: kin ?? e.inspect(id)?.name ?? "", tone: role ?? "plain", at: w.group.position.clone().add(new THREE.Vector3(0, w.tall + 0.36, 0)) }); }
    this.marks.labels(names, this.lens.camera, this.canvas.clientWidth, this.canvas.clientHeight);
  }
  private relight(tall: number, indoors: boolean) {
    const st = this.st, hour = (((st.runtime.displayClock() / 3600) % 24) + 24) % 24, l = hourLight(hour, st.weather), look = this.rig.look;
    this.sun.color.copy(l.sun);
    this.sun.intensity = indoors ? 0.9 + l.power * 0.32 : l.power;
    (this.world.background as THREE.Color).set(indoors ? "#14204a" : "#8fc3e8");
    this.fill.color.copy(l.sky);
    this.fill.groundColor.copy(l.ground);
    this.fill.intensity = l.fill * (indoors ? 0.8 : 1.25);
    this.world.environmentIntensity = 0.2 + 0.26 * (1 - l.dark);
    shared.uDay.value = 1 - l.dark * 0.85;
    this.lens.exposure = l.exposure;
    this.lens.night = indoors ? 0 : l.dark;
    this.lens.cool.copy(l.cool);
    this.lens.warm.copy(l.warm);
    const reach = Math.max(14, tall * 1.5), cam = this.sun.shadow.camera, texel = (reach * 2) / this.sun.shadow.mapSize.x;
    // Moved in whole texels, or every shadow edge crawls as you walk.
    const x = Math.round(look.x / texel) * texel, z = Math.round((look.z - tall * 0.2) / texel) * texel;
    this.sun.target.position.set(x, look.y, z);
    this.sun.position.set(x, look.y, z).addScaledVector(l.from, 60);
    if (cam.right !== reach) {
      Object.assign(cam, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 120 });
      cam.updateProjectionMatrix();
    }
  }
  dispose() {
    for (const f of this.off.splice(0)) f();
    for (const c of this.chunks.values()) this.drop(c);
    this.lens.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
const drawable = (i: unknown) => i instanceof HTMLImageElement || i instanceof HTMLCanvasElement || i instanceof ImageBitmap;
const paintedMap = (p: Pixels) => paintTexture(painted(bleed(p)));
export const mountDiorama = (scene: WorldScene, onFail?: (error: unknown) => void) => new Diorama(scene, onFail);
