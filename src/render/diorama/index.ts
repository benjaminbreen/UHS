import type Phaser from "phaser";
import * as THREE from "three";
import type { Place } from "../../core/types";
import { open, mark } from "../perf-switches";
import type { StagePosition, WorldScene } from "../WorldScene";
import { LAMPS, lampUniforms, shared, studio } from "./clay";
import { keyLight, pools, reflection, skylight, windows } from "./sun";
import { paintWith } from "./swatch";
import { layPavings, pavings } from "./pavings";
import { stock } from "./stock";
import { buildGround, CHUNK, depthInto, disposeChunk, elevation, layAt, patch, sandColour, surfaceHeight, swardOf, TIER, turfColour, WATERLINE } from "./ground";
import { surfUniforms, waterTint, waterUniforms } from "./water";
import { Stir, type Mover } from "./stir";
import { Finds } from "./finds";
import { garland } from "./garland";
import { heldItem, heldLoad, type Held } from "./held";
import { Glide } from "./glide";
import { Life } from "./life";
import { Prints, Smudges } from "./prints";
import { Lens, Rig, type Shot } from "./lens";
import { bleed, painted, paintTexture, readFrame, type Pixels } from "./pixels";
import { Air } from "./air";
import { creature, type Creature } from "./beasts";
import { buildCliffs } from "./cliffs";
import { looseStone } from "./crags";
import { strew } from "./shores";
import { house, siteOf } from "./buildings";
import { lampLit } from "./kit";
import { Marks } from "./marks";
import { mover, type Mover as Ride } from "./movers";
import { Person } from "./people";
import { dress, Press, type Garden } from "./plants";
import { seedOf } from "./pixels";
import { hourLight, type Hour } from "./sky";
import { buildRoom, INDOORS, sink, updateStand, sunbeam, windowGlass, type Room } from "./rooms";
import { plump } from "./solids";
import { flame, lampGlass, thing } from "./things";
import { chips, jolt, labour, sheds } from "./stirs";
import { buildStreets } from "./streets";
import { tramStyle } from "../../content/settlements/streets/trams";
import { walkHeight, wallPiece, type WallPart } from "./walls";
import { Wild } from "./wild";

/** Pixels the 2D scene lifts a sprite by for one altitude step. */
const RISE = 20;
/** Fires that people light and let go out. */
const BURNS = /brazier|hearth|council-fire|long-fire|fire-basket|oven|stove|tannur|oil-drum/;
/** The most pixels drawn: past this a sharper picture costs more than it shows. */
const PIXELS = 2.1e6;
/** Samples to an edge and share of the pixels, dearest first. Smoothing goes before sharpness: it costs a third of the frame. */
const GRADES = [[2, 1], [0, 1], [0, 0.87], [0, 0.75], [0, 0.65]] as const;
/** The grade this machine settled at and the day it did, so that it is found once and not on every visit. */
const GRADE_KEY = "uhs-diorama-grade", today = () => Math.floor(Date.now() / 864e5);
const kept = () => { try { const [g, d] = (localStorage.getItem(GRADE_KEY) ?? "").split("@").map(Number); return d === today() && GRADES[g] ? g : 0; } catch { return 0; } };
const UP = new THREE.Vector3(0, 1, 0), WHITE = new THREE.Color(), CREAM = new THREE.Color("#ffefd7"), PALE = new THREE.Color("#fff3e6");
/** An eighth of a turn: steering goes eight ways, so the camera rests on eighths. */
const EIGHTH = Math.PI / 4;
const COMPASS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
type Chunk = { group: THREE.Group; stamp: string };
type Prop = { group: THREE.Group; name: string; x: number; y: number; light?: THREE.Vector3; seen: number; tall: number; at: THREE.Vector3; /** Rocking since something hit it, or swinging in the wind if it hangs. */ rock: { x: number; z: number; vx: number; vz: number }; flames: THREE.Object3D[]; hangs: boolean; firm: boolean };
const looks = new WeakMap<object, string>();
/** The scene remakes equal appearances; only a changed one is a new model. */
const lookKey = (a: object) => { let k = looks.get(a); if (!k) looks.set(a, (k = JSON.stringify(a, (q, v) => (q === "infantMood" ? undefined : v)))); return k; };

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
  private back = new THREE.DirectionalLight("#c9e2ff", 0);
  /** What shiny things reflect, in a room and under the sky. */
  private shine: Record<"in" | "out", THREE.WebGLRenderTarget>;
  private chunks = new Map<string, Chunk>();
  private sprites = new Map<string, Pixels | undefined>();
  private model?: unknown;
  private hero = new THREE.Vector3(); private scuffed = 0;
  private last = performance.now();
  private size = "";
  /** How much of the full sharpness this machine has earned, and is drawn at now. */
  private grade = kept();
  private light = { sun: 1, fill: 1, exposure: 1, shadow: 1, shade: 1, grade: 1 };
  /** Seconds since the scene opened. */
  private open = 0;
  private slow = 0;
  private off: (() => void)[] = [];
  private people = new Map<string, Person>();
  private beasts = new Map<string, Creature>();
  private sets = new Map<string, Prop>();
  private homes = new Map<string, THREE.Group>();
  private walls = new Map<string, WallPart[]>();
  private items = new Map<string, Held>();
  /** When the household's baby was last played with, so a new time is noticed. */
  private played: number | undefined | null = null;
  private air: Air;
  private marks: Marks;
  private stir: Stir;
  private life: Life;
  private prints: Prints;
  private smudges: Smudges;
  private wild: Wild;
  private finds: Finds;
  private movers = new Map<string, { group: THREE.Group; x: number; z: number; flip: boolean; seen: number; name: string; m: Ride; team: { who: Creature; ahead: number; side: number }[]; fresh: boolean }>();
  private mounts = new Map<string, Creature>();
  private handBack?: () => void;
  /** The 2D scene is wanted, whether or not it is ready to be shown. */
  private called = false;
  private calledAt = 0;
  private lastRoom?: Room & { space: string };
  private get room() { return this.lastRoom?.group.visible ? this.lastRoom : undefined; }
  private tick = 0;
  private budget = 0;
  /** Tilt-shift, from the player's own setting. */
  blur = true;
  /** The camera can be dragged about, and pulled further out. */
  free = false;
  /** Where the camera stands round its subject, in radians, and how it has been moved from there. */
  private yaw = 0; private spin = 0; private spun = 0;
  private pan = new THREE.Vector2(); private wide = 1; private tip = 0; private dragging = false;

  constructor(private scene: WorldScene, private onFail?: (error: unknown) => void, private onFree?: () => void) {
    this.st = scene.stage();
    const game = scene.game.canvas, holder = game.parentElement!;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: false, powerPreference: "high-performance", stencil: false });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    // Drawn every other frame: half the cost, and nobody sees a shadow's thirtieth of a second.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    Object.assign(this.canvas, { rendererInfo: this.renderer.info });
    // Asking whether a shader compiled waits for it to.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.canvas.className = "diorama-canvas";
    Object.assign(this.canvas.style, { position: "absolute", inset: "0", width: "100%", height: "100%", pointerEvents: "none" });
    this.lens = new Lens(this.renderer);
    this.shine = { in: studio(this.renderer), out: skylight(this.renderer) };
    this.world.background = new THREE.Color("#8fc3e8");
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2560, 2560);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.035;
    this.sun.shadow.radius = 3.4;
    this.world.add(this.sun, this.sun.target, this.fill, this.back, this.back.target);
    this.off.push(paintWith(this.renderer));
    this.air = new Air(this.world);
    this.stir = new Stir(this.renderer);
    this.life = new Life(this.world, this.air, this.stir);
    this.prints = new Prints(this.world);
    this.smudges = new Smudges(this.world);
    this.wild = new Wild(this.world, this.air, this.stir);
    this.finds = new Finds(this.world, this.air);
    scene.setOffstage(true);
    this.marks = new Marks(this.world, holder);
    holder.insertBefore(this.canvas, game);
    game.style.opacity = "0";
    this.off.push(() => { this.handBack?.(); game.style.opacity = ""; this.canvas.remove(); });
    this.off.push(() => { this.air.dispose(); this.marks.dispose(); this.stir.dispose(); this.life.dispose(); this.prints.dispose(); this.smudges.dispose(); this.wild.dispose(); this.finds.dispose(); });
    const cameras = scene.cameras as unknown as { getVisibleChildren(c: unknown[], cam: unknown): unknown[] }, visible = cameras.getVisibleChildren;
    cameras.getVisibleChildren = (c, cam) => (this.called ? visible.call(cameras, c, cam) : []);
    this.off.push(() => { cameras.getVisibleChildren = visible; });
    this.takeOver();
    if (import.meta.env.DEV && new URLSearchParams(location.search).get("lightlab") === "on") {
      void import("three/addons/libs/lil-gui.module.min.js").then(({ GUI }) => {
        if (!this.off.length) return;
        const panel = new GUI({ title: "Diorama lighting" });
        for (const k of Object.keys(this.light) as (keyof typeof this.light)[]) panel.add(this.light, k, 0, k === "shade" ? 1 : 2, 0.01);
        panel.add({ reset: () => panel.reset() }, "reset");
        this.off.push(() => panel.destroy());
      });
    }
    // An error thrown here would stop the game's own loop, so the view gives up instead.
    const fail = (error: unknown) => { console.error("Diorama view stopped:", error); this.dispose(); this.onFail?.(error); };
    const frame = () => {
      try { this.frame(); }
      catch (error) { fail(error); }
    };
    this.canvas.addEventListener("webglcontextlost", fail);
    this.off.push(() => this.canvas.removeEventListener("webglcontextlost", fail));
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
  private walkway(x: number, y: number, wall?: StagePosition["wall"]) {
    const e = this.st.runtime.engine;
    if (wall === undefined) {
      wall = e.stairAt(x, y)?.step ?? e.walkAt(x, y);
      if (wall === undefined || (typeof wall !== "number" && wall.kind === "gate" && !e.onWall())) return 0;
    }
    const frame = typeof wall !== "number" && wall.kind !== "wall"
      ? this.walls.get(`${Math.floor(x / CHUNK)},${Math.floor(y / CHUNK)}`)?.find((q) => q.x === x && q.y === y && q.frame.startsWith(wall.kind))?.frame
      : undefined;
    return walkHeight(wall, frame);
  }
  private glides = new Map<string, Glide & { ground?: { x: number; z: number; clock: number; revision: number; y: number; wet: number; slope?: THREE.Vector3 } }>();
  /** Where a figure is, carried smoothly from step to step. */
  private travel(id: string, pos: StagePosition, dt: number, out: THREE.Vector3) {
    let g = this.glides.get(id);
    if (!g || g.space !== pos.space) this.glides.set(id, (g = new Glide(pos.space)));
    if (id === "player" && this.st.walk) g.place(this.st.walk, this.last, dt);
    else g.follow(pos, this.last, dt, this.people.get(id)?.grip);
    const { world, state } = this.st.runtime.engine, topo = pos.space === "outside" && world.topography;
    const { x, z, ground } = g, { clock, revision } = state;
    if (topo && (!ground || ground.x !== x || ground.z !== z || ground.clock !== clock || ground.revision !== revision))
      g.ground = { x, z, clock, revision, y: surfaceHeight(topo, x, z), wet: depthInto(topo, x, z) };
    out.set(x, topo && pos.wall !== undefined ? elevation(topo, x, z) + this.walkway(pos.x, pos.y, pos.wall) : g.ground?.y ?? 0, z);
    return g;
  }

  private frame() {
    open();
    this.st = this.scene.stage();
    const st = this.st, rt = st.runtime, e = rt.engine, now = performance.now(), dt = Math.min(0.1, this.scene.game.loop.rawDelta / 1000);
    this.last = now;
    if (this.model !== e.world) this.reset(e.world);
    if (this.stepAside()) return;
    this.fit();
    const player = st.position("player");
    if (player?.space !== e.state.player.pos.space) {
      delete this.canvas.dataset.presented;
      return;
    }
    const indoors = e.state.player.pos.space !== "outside";
    this.travel("player", player, dt, this.hero);
    this.hero.y += player.lift ?? 0;
    this.swing(dt, dt > 0 && this.stood.distanceTo(this.hero) > dt * 0.5);
    const zoom = rt.zoom, tall = Math.max(4.5, Math.min(44, (24.5 / zoom ** 0.92) * this.wide));
    const shot: Shot = { x: this.hero.x, y: indoors || player.wall !== undefined || player.lift ? this.hero.y : elevation(e.world.topography!, this.hero.x, this.hero.z), z: this.hero.z, tall, pitch: Math.max(26, Math.min(84, 51.5 - Math.min(14, (zoom - 1) * 4.5) + this.tip)), yaw: this.yaw, pan: this.pan };
    mark("model stage");
    this.enter(indoors ? e.state.player.pos.space : undefined);
    if (this.room) {
      // Indoors the picture is one room, held still while you are in it.
      const x = this.hero.x - 1, z = this.hero.z - 1, r = this.room.layout.rooms.find((q) => x >= q.x - 0.2 && x < q.x + q.w + 0.2 && z >= q.y - 0.6 && z < q.y + q.d + 0.4), a = this.lens.camera.aspect;
      const { x: vx, y: vz } = shared.uView.value;
      shot.tall = tall * 0.92;
      shot.pitch = Math.max(26, Math.min(84, 49 + this.tip));
      shot.y = 0;
      if (r) {
        // The whole room at once where it will go, the far wall included, with space left beyond that wall and not before the near one.
        const across = r.w * Math.abs(vz) + r.d * Math.abs(vx), deep = r.w * Math.abs(vx) + r.d * Math.abs(vz), p = (shot.pitch * Math.PI) / 180, m = 1.4, far = 1.3, near = 1;
        if (!this.free) shot.tall = Math.min(Math.max(9.5, deep * Math.sin(p) + 3.3 * Math.cos(p) + 2.4, (across + 2.6) / a), tall * 1.08);
        shot.frame = this.free ? undefined : { l: r.x + 1 - m - Math.max(0, vx) * far - Math.max(0, -vx) * near, r: r.x + r.w + 1 + m + Math.max(0, -vx) * far + Math.max(0, vx) * near, t: r.y + 1 - m - Math.max(0, vz) * far - Math.max(0, -vz) * near, b: r.y + r.d + 1 + m + Math.max(0, -vz) * far + Math.max(0, vz) * near };
      }
      this.room.now = r && !this.pan.length() ? this.room.layout.rooms.indexOf(r) : -1;
      // The light follows the player from room to room, and takes in the whole house when the camera is let go.
      const lit = shared.uRoom.value, k = 1 - Math.exp(-dt * 6), plan = this.room.layout.plan, to = r && !this.pan.length() ? [r.x + 0.7, r.y + 0.7, r.x + r.w + 1.3, r.y + r.d + 1.3] : [0, 0, plan.w + 2, plan.d + 2];
      if (lit.x < -1e4) lit.set(to[0], to[1], to[2], to[3]); else lit.set(lit.x + (to[0] - lit.x) * k, lit.y + (to[1] - lit.y) * k, lit.z + (to[2] - lit.z) * k, lit.w + (to[3] - lit.w) * k);
      sink(this.room, shared.uView.value, dt);
    }
    const map = e.world.pack.setting?.playableMap?.size;
    if (!this.room) shared.uRoom.value.set(-1e5, -1e5, 1e5, 1e5);
    if (!indoors && map) shot.frame = { l: -map / 2, r: map / 2, t: -map / 2, b: map / 2 };
    const subject = st.focus && this.people.get(st.focus.id);
    if (subject && st.focus) shot.subject = { at: subject.group.position, conversation: st.focus.conversation };
    const seen = this.rig.update(this.lens.camera, shot, dt);
    this.scene.bearing = (((this.rig.yaw / EIGHTH) % 8) + 8) % 8;
    shared.uView.value.set(Math.sin(this.rig.yaw), Math.cos(this.rig.yaw));
    this.tick++;
    const playable = this.begun && this.opened > 0;
    this.budget = now + 9;
    // What the frame has left, and more of it for ground missing from the picture than for ground beyond.
    if (!indoors) { this.survey(seen); this.build(!playable ? 12 : Math.max(1.5, Math.min(this.gap() < this.lit ? 8 : 4, 9 - (now - this.scene.frameBegan)))); }
    // The arrival screen waits for ground to stand on, which here is the model's own.
    if (!this.begun) { const until = performance.now() + (this.gap() > 13 ? 12 : 0); do if (this.warming.next().done) { this.warm = true; break; } while (performance.now() < until); }
    if (!this.begun && this.warm && this.gap() > 13) { const d = this.scene.game.canvas.dataset; this.begun = true; d.terrainPlayable = d.terrainReady = "true"; }
    for (const c of this.chunks.values()) c.group.visible = !indoors;
    for (const h of this.homes.values()) h.visible = !indoors;
    mark("model stream");
    if (this.room) for (const s of this.room.stands) updateStand(this.room, s, this.st.roomProps?.[s.q.id] ?? s.q, now / 1000);
    this.furnish(now / 1000);
    this.cast(now / 1000, dt, player);
    this.answer(now / 1000, dt, indoors);
    this.smudge(indoors);
    this.traffic(dt);
    mark("model actors");
    const dusk = hourLight((((rt.displayClock() / 3600) % 24) + 24) % 24, st.weather);
    this.relight(seen, indoors, dusk, now / 1000);
    shared.uTime.value = now / 1000;
    shared.uHero.value.copy(this.hero);
    shared.uSnow.value = st.snow;
    shared.uWet.value = st.weather?.wetness ?? 0;
    const wind = st.weather?.wind as { speed?: number; dir?: number } | undefined;
    shared.uWind.value.set(0.5 + Math.min(1.6, (wind?.speed ?? 0.3)) * 0.4, 0.2);
    waterUniforms.uRain.value = st.weather?.condition === "rain" ? 0.35 + (st.weather.rain ?? 0.5) * 0.65 : 0;
    surfUniforms.uSurf.value = 0.85 + Math.min(1, (wind?.speed ?? 0.3) * 0.5) * 0.45;
    this.air.update(dt, this.rig.look, seen, st.weather, indoors, shared.uWind.value, this.hanging(), (x, z) => { const topo = e.world.topography; return topo ? Math.max(surfaceHeight(topo, x, z), depthInto(topo, x, z) > 0 ? elevation(topo, x, z) - WATERLINE : -9) : 0; });
    this.prints.update(now / 1000, !indoors);
    if (!indoors) this.stir.update(this.hero.x, this.hero.z, this.stirring(dt), dt);
    if (e.world.topography) this.life.update(dt, now / 1000, { look: this.rig.look, hero: this.hero, topo: e.world.topography, season: st.season, dark: dusk.dark, rain: waterUniforms.uRain.value, snow: st.snow, mist: st.weather?.condition === "mist" ? 0.42 : 0, sky: dusk.sky, indoors });
    if (e.world.topography) this.stray(dt, now / 1000, dusk.dark, indoors);
    this.point(now / 1000);
    const n = this.hero.clone().setY(this.hero.y + 0.9).project(this.lens.camera), h = this.canvas.height;
    shared.uHeroNdc.value.set((n.x * 0.5 + 0.5) * this.canvas.width * (760 / h), (n.y * 0.5 + 0.5) * 760, this.veil(dt), 760 / h);
    this.lens.centre.set(n.x * 0.5 + 0.5, n.y * 0.5 + 0.5);
    // Behind the arrival screen the model is only built, not drawn.
    if (!this.begun && this.tick > 2) return;
    this.lens.blur = this.blur ? (this.room ? 0.55 : 1) : 0;
    mark("model atmosphere");
    this.fade(dt);
    this.renderer.shadowMap.needsUpdate ||= this.tick % 2 === 0 || !this.sun.shadow.map;
    this.renderer.info.reset();
    this.lens.render(this.world, this.rig.focus, this.light.shade);
    mark("model render submit");
    if (this.canvas.dataset.space !== player.space) this.canvas.dataset.space = player.space;
    const presented = this.begun && this.lens.wipe === 1 && (indoors || !this.builder);
    if (presented !== (this.canvas.dataset.presented === "true")) this.canvas.dataset.presented = String(presented);
    this.adapt(dt);
    const left = 10 - (performance.now() - this.scene.frameBegan);
    if (left > 1 && playable) this.scene.foresee(Math.min(3, left));
  }
  /** Pollen, spores, drifting leaves or ice dust: whatever the air of this country carries on a dry day. */
  private hanging() {
    const st = this.st, topo = st.runtime.engine.world.topography, h = topo?.(Math.floor(this.hero.x), Math.floor(this.hero.z))?.habitat, eco = h?.ecology ?? "";
    return /tropical|wetland/.test(eco) ? { colour: "#fff6c4", amount: 0.9, size: 0.03 } : /desert|savanna|scrub/.test(eco) ? { colour: "#ffe2ac", amount: 0.7, size: 0.026 } : eco === "tundra" ? { colour: "#ffffff", amount: 0.8, size: 0.022 } : st.season === "winter" ? undefined : { colour: "#fffbe0", amount: 0.6, size: 0.03 };
  }
  private feet = new Map<string, { foot: number; up: boolean; x: number; z: number }>();
  /** What a foot meets, and what comes of it. */
  /** Dust, spray or snow off the heels of someone sliding. */
  private scuff(at: THREE.Vector3, way: Glide, t: number) {
    const topo = this.st.runtime.engine.world.topography;
    if (this.room || !topo || t - this.scuffed < 0.028) return;
    this.scuffed = t;
    const c = topo(Math.floor(at.x), Math.floor(at.z)), v = Math.hypot(way.vx, way.vz) || 1, x = at.x + (way.vx / v) * 0.2, z = at.z + (way.vz / v) * 0.2;
    if (!c) return;
    if (depthInto(topo, x, z) > 0 && !c.bridge && !c.pier) { this.air.splash(x, at.y, z, 0.5); return; }
    const snow = c.surface === "snow" || shared.uSnow.value > 0.45, paved = !!c.pavement || c.feature === "paving" || !!c.bridge;
    this.air.puff(x, at.y, z, snow ? "#f4f9ff" : c.surface === "sand" ? `#${sandColour(c).getHexString()}` : paved ? "#d8cbb2" : "#c39a66", { size: 0.035 + Math.min(0.06, v * 0.006), life: 0.42, up: 0.7, spread: 0.9, grow: 2.2, n: 3 });
    if (c.surface === "grass" && !snow && !paved) { const g = swardOf(c, this.st.season).turf; this.air.puff(x, at.y + 0.05, z, new THREE.Color(g[0] * 1.3, g[1] * 1.3, g[2] * 1.2), { size: 0.075, life: 0.7, up: 1.7, spread: 1.1, fall: 3.4, leaf: true, n: 2 }); }
  }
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
  private lastKnock = 0;
  /** What is standing in a cell, set shaking by whatever ran into it. */
  private touch(x: number, z: number, dx: number, dz: number, force: number) {
    const st = this.st, w = st.runtime.engine.world, topo = w.topography; if (!topo || this.room) { this.rattle(x, z, dx, dz, force); return ""; }
    const d = w.decoration(Math.floor(x), Math.floor(z)), y = surfaceHeight(topo, x, z), s = jolt({ air: this.air, x: Math.floor(x) + 0.5, y, z: Math.floor(z) + 0.55, dx, dz, force, sprite: d?.sprite, tall: (this.pixels(d?.sprite ?? "")?.h ?? 50) / 20, season: st.season, snow: st.snow });
    if (s?.tree && force > 0.6 && Math.random() < 0.4 && shared.uDay.value > 0.4) this.wild.flush(Math.floor(x) + 0.5, s.tall * 0.7, Math.floor(z) + 0.5, 2 + Math.floor(Math.random() * 3));
    const hit = this.rattle(x, z, dx, dz, force), home = w.places.find((b) => x > b.x && x < b.x + b.w && z > b.y && z < b.y + b.h);
    if (home && force > 0.6) this.air.puff(x - dx * 0.6, y + 0.9, z - dz * 0.6, "#efe2c8", { size: 0.08, life: 0.6, up: 0.2, spread: 0.7, fall: 2, n: 6 });
    return d?.sprite ?? hit ?? (home ? "wall" : "");
  }
  private rattle(x: number, z: number, dx: number, dz: number, force: number) {
    let name: string | undefined;
    for (const s of this.sets.values()) if (Math.abs(s.at.x - x) < 0.8 && Math.abs(s.at.z - z) < 0.8) { const k = (force * (s.firm ? 0.25 : 3.4)) / Math.max(0.8, s.tall); s.rock.vz -= dx * k; s.rock.vx += dz * k; name = s.name; }
    return name;
  }
  /** A stroke coming down: what it hits shakes, and something flies off it. */
  private stroke(id: string, who: Person) {
    const pose = who.landed, topo = this.st.runtime.engine.world.topography, g = who.group.position; who.landed = "";
    if (Math.hypot(g.x - this.hero.x, g.z - this.hero.z) > 13) return;
    const at = who.hand.getWorldPosition(new THREE.Vector3()), dx = Math.sin(who.heading), dz = Math.cos(who.heading), x = g.x + dx * 0.9, z = g.z + dz * 0.9, floor = topo && !this.room ? surfaceHeight(topo, x, z) : 0;
    if (/^(work|play|cense)/.test(pose)) { labour(this.air, this.marks, pose, at.set(at.x + dx * 0.18, at.y, at.z + dz * 0.18), floor, id.length + g.x); return; }
    if (!/swing|chop|pick|slash|dig|till|rake|reap|sickle|scythe|thrust|jab|kick|plunge/.test(pose)) return;
    const what = this.touch(x, z, dx, dz, /chop|kick|pick/.test(pose) ? 1 : 0.6);
    chips(this.air, pose, new THREE.Vector3(x, g.y + (/dig|till/.test(pose) ? 0.1 : 0.75), z), floor, what, topo?.(Math.floor(x), Math.floor(z)));
  }
  private beats = new Map<string, number>();
  /** True once every `gap` seconds for each name. */
  private every(name: string, t: number, gap: number) { const next = this.beats.get(name) ?? t + (seedOf(name) % 100) / 100 * gap; if (t < next) { if (!this.beats.has(name)) this.beats.set(name, next); return false; } if (this.beats.size > 400) this.beats.clear(); this.beats.set(name, t + gap * (0.85 + Math.random() * 0.3)); return true; }
  /** Bumps, fires, chimneys, sails, cold breath and feelings: everything that answers to something else. */
  private answer(t: number, dt: number, indoors: boolean) {
    const st = this.st, me = st.runtime.engine.state.player, look = this.rig.look, wind = shared.uWind.value.x, tilt = Math.asin(Math.min(0.99, Math.max(0, (this.lens.camera.position.y - look.y) / this.rig.focus))) * 0.55;
    if (st.knock && st.knock.at !== this.lastKnock) { const { dx, dy, hard, at } = st.knock; this.lastKnock = at; this.touch(me.pos.x + dx + 0.5, me.pos.y + dy + 0.5, dx, dy, hard ? 1.15 : 0.5); if (hard) for (let i = 0; i < 4; i++) this.marks.float("star", this.hero.clone().add(new THREE.Vector3(Math.cos(i * 1.57) * 0.42, 1.75 + (i % 2) * 0.12, Math.sin(i * 1.57) * 0.3)), i * 1.7, 0.9); }
    const quake = this.scene.cameras.main.shakeEffect as unknown as { isRunning: boolean; intensity: { x: number } }; if (quake.isRunning) this.rig.shake = Math.max(this.rig.shake, Math.min(0.7, quake.intensity.x * 55));
    // Rocking dies away; what hangs is never quite still.
    const h = Math.min(0.03, dt); for (const s of this.sets.values()) {
      const r = s.rock, lull = s.hangs ? (Math.sin(t * 1.7 + s.at.x) * 0.06 + Math.sin(t * 2.9 + s.at.z) * 0.03) * wind : 0, k = s.hangs ? 32 : 150, c = s.hangs ? 1.6 : 7;
      if (!s.hangs && Math.abs(r.x) + Math.abs(r.z) + Math.abs(r.vx) + Math.abs(r.vz) < 0.002) continue;
      r.vx += (-r.x * k - r.vx * c) * h; r.vz += ((lull - r.z) * k - r.vz * c) * h; r.x = Math.max(-0.4, Math.min(0.4, r.x + r.vx * h)); r.z = Math.max(-0.5, Math.min(0.5, r.z + r.vz * h));
      s.group.rotation.x = r.x; s.group.rotation.z = r.z; if (s.hangs) { const l = Math.max(0.8, s.tall * 0.8); s.group.position.set(s.at.x + Math.sin(r.z) * l, s.at.y + (1 - Math.cos(r.z)) * l, s.at.z); }
    }
    for (const [id, s] of this.sets) { if (st.positions.get(id)?.light !== "fire") continue; if (this.every(`ember${id}`, t, 0.16)) this.air.glow(s.at.x, s.at.y + 0.5, s.at.z, "#ff9a3c", { up: 1.7, spread: 0.35, fall: -0.4, life: 1, size: 0.018 }); if (this.every(`fire${id}`, t, 0.55)) this.air.smoke(s.at.x, s.at.y + 0.85, s.at.z, false, "#d9d2c8"); }
    if (!indoors) for (const [id, g] of this.homes) {
      for (const q of g.userData.turns as { o: THREE.Object3D; axis: "x" | "z"; speed: number }[]) q.o.rotation[q.axis] += q.speed * dt * (q.axis === "z" ? 0.4 + wind : 1);
      const vents = g.userData.vents as { at: THREE.Vector3; big: boolean }[]; if (!vents.length || Math.hypot(g.position.x - look.x, g.position.z - look.z) > 21) continue;
      const lit = st.hearthLit(id); for (const [i, q] of vents.entries()) if ((q.big || (lit && i === 0)) && this.every(`vent${id}${i}`, t, q.big ? 0.42 : 0.5)) this.air.smoke(g.position.x + q.at.x, g.position.y + q.at.y, g.position.z + q.at.z, q.big);
    }
    const head = (id: string) => { const w = this.people.get(id); return w && w.group.position.clone().add(new THREE.Vector3(0, w.tall + 0.12, 0)); }, chill = (st.weather?.tempC ?? 15) < 4 && !indoors;
    for (const [id, w] of this.people) {
      const g = w.group.position; if (Math.hypot(g.x - this.hero.x, g.z - this.hero.z) > 12) continue;
      const baby = !st.pillows.has(id) && w.infant;
      if (baby) {
        const at = baby.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.2, 0)), own = st.runtime.engine.state.baby?.with === id ? st.runtime.engine.state.baby : undefined;
        if (own && own.played !== this.played) { if (own.played !== undefined && this.played !== null) { baby.laugh(t); this.marks.float("note", at, 3); this.marks.float("note", at.clone().add(new THREE.Vector3(0.22, 0.1, 0)), 8); } this.played = own.played; }
        if (baby.mood === "asleep" && this.every(`zz-baby${id}`, t, 2.6)) this.marks.float("sleep", at, seedOf(id) + 3, 1.9);
        if (baby.mood === "watching" && this.every(`coo${id}`, t, 9)) this.marks.float("note", at, seedOf(id) + 5);
      }
      if (st.pillows.has(id)) { if (this.every(`zz${id}`, t, 1.7)) this.marks.float("sleep", g.clone().add(new THREE.Vector3(0.2, 0.75, -0.9)), seedOf(id), 2.4); }
      else if (chill && this.every(`breath${id}`, t, 2.7)) this.air.puff(g.x + Math.sin(w.heading) * 0.42, g.y + w.tall * 0.68, g.z + Math.cos(w.heading) * 0.42, "#ffffff", { size: 0.06, life: 1.1, up: 0.22, spread: 0.1, grow: 2.2, n: 2 });
    }
    this.marks.feelings(st.moods.marks.flatMap((m) => { const at = head(m.who); return m.glyph && at ? [{ id: m.who, glyph: m.glyph, at, age: m.age / 1000, left: m.left / 1000 }] : []; }), t, tilt, this.rig.yaw);
    this.marks.drift(dt, tilt, this.rig.yaw);
    for (const m of st.moods.marks) { const w = this.people.get(m.who); if (!w) continue; const { x, y, z } = w.group.position, up = y + w.tall * 0.76; if (m.kind === "cry" && this.every(`tear${m.who}`, t, 0.13)) this.air.puff(x + (Math.random() < 0.5 ? -0.3 : 0.3), up, z + 0.2, "#7ccaf5", { size: 0.04, life: 0.6, up: 1.3, spread: 0.7, fall: 7, grow: 0 }); if (m.kind === "fury" && this.every(`steam${m.who}`, t, 0.12)) for (const s of [-1, 1]) this.air.puff(x + s * 0.42, up + 0.1, z, "#ffffff", { size: 0.08, life: 0.5, up: 0.6, spread: 0.4, grow: 1.5 }); if (/joy|celebrate/.test(m.kind) && this.every(`joy${m.who}`, t, 0.2)) this.air.glow(x, up + 0.3, z, "#ffd84a", { up: 2.2, spread: 1.4, fall: 5, n: 3, life: 0.7, size: 0.03 }); }
  }
  private trees: { x: number; z: number; tall: number; sprite: string }[] = [];
  /** Wild things, falling leaves and what hangs in the trees. */
  private stray(dt: number, t: number, dark: number, indoors: boolean) {
    const st = this.st, e = st.runtime.engine, w = e.world, topo = w.topography!, look = this.rig.look;
    if (!indoors && this.tick % 40 === 1) {
      this.trees = []; const finds: Parameters<Finds["sync"]>[0] = [];
      for (let z = Math.floor(look.z) - 11; z < look.z + 9; z++) for (let x = Math.floor(look.x) - 15; x < look.x + 15; x++) { const d = w.decoration(x, z); if (!d?.solid || !d.sprite.startsWith("nature-")) continue; const tall = (this.pixels(d.sprite)?.h ?? 50) / 20; if (!sheds(d.sprite, tall, st.season, 0)?.tree) continue; this.trees.push({ x: x + 0.5, z: z + 0.5, tall, sprite: d.sprite }); const kind = e.treeFind(x, z); if (kind) finds.push({ key: `${x},${z}`, kind, x: x + 0.5, y: surfaceHeight(topo, x + 0.5, z + 0.5), z: z + 0.5, tall }); }
      this.finds.sync(finds);
    }
    this.finds.update(dt, t, look);
    // A tree lets a leaf go now and then, and many of them in the autumn.
    if (!indoors && this.trees.length && Math.random() < dt * (st.season === "autumn" ? 5 : st.season === "spring" ? 2 : 0.7) * shared.uWind.value.x * 1.6) { const q = this.trees[Math.floor(Math.random() * this.trees.length)], s = sheds(q.sprite + (st.season === "autumn" || st.season === "spring" ? `-${st.season}` : ""), q.tall, st.season, st.snow); if (s && !s.bare && !s.needle) { const y = surfaceHeight(topo, q.x, q.z); this.air.puff(q.x + (Math.random() - 0.5) * 2, y + s.tall * (0.5 + Math.random() * 0.35), q.z + (Math.random() - 0.2) * 1.2, s.tones[Math.floor(Math.random() * s.tones.length)], { size: 0.12, life: 4.4, up: 0.1, spread: 0.3, fall: 1.3, leaf: true, floor: y }); } }
    const sets = [...this.sets.values()].filter((s) => Math.hypot(s.at.x - look.x, s.at.z - look.z) < 16), up = (s: Prop, h: number) => s.at.clone().setY(s.at.y + h);
    this.wild.update(dt, t, { look, hero: this.hero, pace: this.people.get("player")?.pace ?? 0, topo, season: st.season, dark, rain: waterUniforms.uRain.value, snow: st.snow, tempC: st.weather?.tempC ?? 16, indoors, hives: [...sets.filter((s) => /hive/.test(s.name)).slice(0, 4).map((s) => up(s, 0.6)), ...this.finds.hives().slice(0, 3)], ripe: sets.filter((s) => /dung|offal|midden|rubbish|carcass|fish-(table|tray|mat|rack)|fishmonger|butcher|meat/.test(s.name)).slice(0, 5).map((s) => up(s, 0.45)), swarmed: st.swarmed,
      tree: (x, z) => this.trees.filter((q) => Math.hypot(q.x - x, q.z - z) < 5).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0], blocked: (x, z) => !!w.decoration(Math.floor(x), Math.floor(z))?.solid || w.places.some((b) => x > b.x - 0.4 && x < b.x + b.w + 0.4 && z > b.y - 0.4 && z < b.y + b.h + 0.4) });
  }
  /** Lays the dark under everyone's feet, fainter and wider as they leave the ground. */
  private smudge(indoors: boolean) {
    const topo = indoors ? undefined : this.st.runtime.engine.world.topography, at = new THREE.Vector3(), slope = new THREE.Vector3(0, 1, 0), e = 0.2;
    this.smudges.begin();
    for (const [list, size] of [[this.people, 1.25], [this.beasts, 1]] as const) for (const [id, o] of list) {
      const p = o.group.position, ground = this.glides.get(id)?.ground;
      if (Math.abs(p.x - this.hero.x) > 20 || Math.abs(p.z - this.hero.z) > 18 || (ground?.wet ?? 0) > 0) continue;
      const y = ground?.y ?? 0, up = Math.max(0, p.y - y); if (up > 2.4) continue;
      if (topo && ground) ground.slope ??= new THREE.Vector3(surfaceHeight(topo, p.x - e, p.z) - surfaceHeight(topo, p.x + e, p.z), e * 2, surfaceHeight(topo, p.x, p.z - e) - surfaceHeight(topo, p.x, p.z + e)).normalize();
      this.smudges.put(at.set(p.x, y + (indoors ? 0.05 : 0.02), p.z), ground?.slope ?? slope, (o instanceof Person ? o.tall / 1.75 : (o.group.userData.spread ?? 0.5)) * size * (1 + up * 0.35), 0.85 / (1 + up * 2.2));
    }
    if (this.room) for (const { q, group } of this.room.stands) {
      if (!group.visible || q.wall || q.d < 1 || /^(rug|clutter|mat|prayer|door|ladder)$/.test(q.kind)) continue;
      const p = group.position;
      if (Math.abs(p.x - this.hero.x) > 20 || Math.abs(p.z - this.hero.z) > 18) continue;
      this.smudges.put(at.set(p.x, 0.052, p.z), slope, q.w + 1, 0.86, q.d + 1);
    }
    this.smudges.end();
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
      const slope = Math.tan(Math.asin(Math.min(0.99, (this.lens.camera.position.y - this.rig.look.y) / this.rig.focus))), over = (d: number, tall: number) => d > 0 && d * slope < tall - 0.9, { x: vx, y: vz } = shared.uView.value, near = (px: number, pz: number) => (px - x) * vx + (pz - z) * vz, off = (px: number, pz: number) => Math.abs((px - x) * vz - (pz - z) * vx);
      // Whether the line of sight, on its way up to the camera, passes through a building's plot below its top.
      const behind = (b: Place) => { const h = this.homes.get(b.id); if (!h) return false; const top = (h.userData.tall as number) - y + h.position.y; for (let d = 0.4; d < 10; d += 0.6) if (over(d, top) && x + vx * d > b.x - 0.4 && x + vx * d < b.x + b.w + 0.4 && z + vz * d > b.y && z + vz * d < b.y + b.h + 0.4) return true; return false; };
      this.covered = !this.room && (w.places.some((b) => Math.abs(b.x + b.w / 2 - x) < b.w / 2 + 10 && Math.abs(b.y + b.h / 2 - z) < b.h / 2 + 10 && behind(b))
        || [...this.sets.values()].some((s) => s.tall > 2 && off(s.group.position.x, s.group.position.z) < 1.9 && over(near(s.group.position.x, s.group.position.z), s.tall + s.group.position.y - y))
        || [1, 2, 3, 4, 5].some((d) => [-2, -1, 0, 1, 2].some((s) => { const t = w.decoration(Math.floor(x + vx * d + vz * s), Math.floor(z + vz * d - vx * s)); return !!t?.solid && t.sprite.startsWith("nature-") && over(d - 0.4, Math.min(5, (this.pixels(t.sprite)?.h ?? 0) / 20)); })));
    }
    this.hidden += ((this.covered ? 1 : 0) - this.hidden) * (1 - Math.exp(-dt * 9));
    return this.hidden;
  }
  /** A lower grade on a machine that cannot keep up. Never back up: a change of smoothing stops the picture for a third of a second. */
  private adapt(dt: number) {
    if (document.hidden) return;
    this.open = this.opened < 1 ? 0 : this.open + dt;
    // Loading is slow on any machine and says nothing of the picture's cost.
    if (this.open < 5) { this.slow = 0; return; }
    this.slow = this.slow * 0.992 + (dt > 0.022 ? 1 : 0) * 0.008;
    if (this.slow < 0.45 || this.grade === GRADES.length - 1) return;
    this.grade++; this.slow = 0;
    try { localStorage.setItem(GRADE_KEY, `${this.grade}@${today()}`); } catch { /* Private browsing: found again next time. */ }
  }
  private fit() {
    const box = this.scene.game.canvas.parentElement!, key = `${box.clientWidth}x${box.clientHeight}@${this.grade}`, [samples, share] = GRADES[this.grade];
    if (key === this.size || !box.clientWidth) return;
    this.size = key;
    this.lens.smooth(samples);
    this.renderer.setPixelRatio(share * Math.min(2, window.devicePixelRatio || 1, Math.sqrt(PIXELS / (box.clientWidth * box.clientHeight))));
    this.renderer.setSize(box.clientWidth, box.clientHeight, false);
    this.lens.resize(this.canvas.width, this.canvas.height);
  }
  private clearWorld() {
    this.builder?.return();
    this.builder = undefined;
    this.lastRoom?.group.removeFromParent();
    this.lastRoom = undefined;
    for (const who of this.people.values()) who.dispose();
    for (const { team } of this.movers.values()) for (const { who } of team) who.group.removeFromParent();
    for (const map of [this.people, this.beasts, this.sets, this.movers, this.mounts]) {
      for (const { group } of map.values()) group.removeFromParent();
      map.clear();
    }
    for (const g of this.homes.values()) g.removeFromParent();
    this.homes.clear();
    for (const c of this.chunks.values()) disposeChunk(c.group);
    this.chunks.clear();
    for (const item of this.items.values()) for (const { geo, mat } of item.model) {
      geo.dispose();
      if (mat instanceof THREE.MeshStandardMaterial) mat.map?.dispose();
      mat.dispose();
    }
    this.items.clear();
    this.sprites.clear();
    this.missing.clear();
    this.feet.clear();
    this.beats.clear();
    this.went.clear();
    this.worked.revision = -1;
    this.worked.by.clear();
    this.glides.clear();
    this.air.clear();
    this.life.clear();
    this.wild.clear();
    this.finds.clear();
    this.prints.clear();
    this.walls.clear();
  }
  private reset(world: ReturnType<WorldScene["stage"]>["runtime"]["engine"]["world"]) {
    this.clearWorld();
    this.model = world;
    this.opened = 0;
    for (const e of world.enclosures) for (const p of e.parts ?? []) {
      const key = `${Math.floor(p.x / CHUNK)},${Math.floor(p.y / CHUNK)}`, list = this.walls.get(key);
      if (list) list.push(p); else this.walls.set(key, [p]);
    }
    this.rig.cut();
    waterTint(world.pack.setting?.environment?.ecology ?? "");
  }
  /** How far off ground is in the picture. */
  private lit = 0;
  private span = { l: 0, r: 0, t: 0, b: 0, reach: 0 };
  private builder?: Generator<void, void>;
  /** 0 until the ground about the player is laid, then the scene opens. */
  private opened = 0;
  /** The scene has been playable once; after that only the model's own ground matters. */
  private begun = false;
  private warm = false;
  private compiling = 0;
  private warming = this.prepare();
  /** The paints and shaders a walk will want: first met on the way, each is a dropped frame. */
  private *prepare(): Generator<void, void> {
    yield* layPavings();
    for (const t of Object.values(pavings())) { this.renderer.initTexture(t); yield; }
    const done = () => { if (!--this.compiling && !this.off.length) this.closeRenderer(); };
    for (const o of stock()) {
      const pending = this.lens.ready(o, this.world);
      this.compiling++;
      void pending.then(done, (error) => { done(); console.error("Diorama shader preload failed:", error); });
      yield;
    }
    for (const by = performance.now() + 3000; this.compiling && performance.now() < by;) yield;
  }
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
    const { l, r, t, b } = this.span, look = this.rig.look, cam = { x: look.x + (this.st.walk?.vx ?? 0) * 0.7, z: look.z + (this.st.walk?.vy ?? 0) * 0.7 };
    let best: { key: string; cx: number; cz: number; d: number } | undefined;
    for (let cz = Math.floor(t / CHUNK); cz <= Math.floor(b / CHUNK); cz++) for (let cx = Math.floor(l / CHUNK); cx <= Math.floor(r / CHUNK); cx++) {
      const key = `${cx},${cz}`, have = this.chunks.get(key);
      if (have?.stamp === this.stamp(key)) continue;
      const d = Math.hypot((cx + 0.5) * CHUNK - cam.x, (cz + 0.5) * CHUNK - cam.z) + (have ? 60 : 0);
      if (!best || d < best.d) best = { key, cx, cz, d };
    }
    return best;
  }
  /** How far off the nearest unlaid ground is. */
  private gap() { return this.room ? 99 : (this.nextChunk()?.d ?? 99); }
  private *layChunk({ key, cx, cz }: { key: string; cx: number; cz: number }) {
    const st = this.st, e = st.runtime.engine, w = e.world, stamp = this.stamp(key), near = yield* patch(w.topography!, cx, cz);
    const stood = new Set(e.state.objects.flatMap((o) => (o.pos.space === "outside" && !o.carriedBy ? [0, 1].map((d) => `${Math.floor(o.pos.x)},${Math.floor(o.pos.y) + d}`) : [])));
    const garden: Garden = { taken: (x, z) => stood.has(`${x},${z}`), sample: w.topography!, season: st.season, year: w.pack.setting?.year ?? 1500, sprite: this.pixels, decoration: (x, z) => w.decoration(x, z), stone: looseStone, tile: (x, z) => e.state.tiles?.[`${x},${z}`] as never };
    const group = yield* buildGround(near, cx, cz, st.season);
    try {
      const rest = yield* dress(near, cx, cz, garden, group), wall = this.walls.get(key);
      yield* buildCliffs(near, cx, cz, st.season, group, w.pack.setting);
      const beach = new Press();
      yield* buildStreets(near, cx, cz, CHUNK, (x, z) => surfaceHeight(near, x, z, true), beach, group, !!w.pack.setting && tramStyle(w.pack.setting).electric);
      yield* strew(near, cx, cz, beach);
      beach.flush(group);
      if (wall) { const press = new Press(); for (const p of wall) wallPiece(press, p, elevation(w.topography!, p.x + 0.5, p.y + 0.5)); press.flush(group); }
      for (const r of rest) { yield; const m = this.model3d(r.sprite); m.position.set(r.x, surfaceHeight(near, r.x, r.z), r.z); group.add(m); }
      const old = this.chunks.get(key);
      if (old) disposeChunk(old.group);
      this.world.add(group);
      this.chunks.set(key, { group, stamp });
    } finally {
      if (!group.parent) disposeChunk(group);
    }
  }
  private nextHome() {
    const w = this.st.runtime.engine.world, look = this.rig.look;
    let best: { b: Place; d: number } | undefined;
    for (const b of w.places) {
      if (this.homes.has(b.id)) continue;
      const d = Math.hypot(Math.max(b.x - look.x, 0, look.x - b.x - b.w), Math.max(b.y - look.z, 0, look.z - b.y - b.h));
      if (d > this.span.reach || (best && d >= best.d)) continue;
      best = { b, d };
    }
    return best;
  }
  private *raise({ b }: { b: Place }) {
    const topo = this.st.runtime.engine.world.topography, g = yield* house(b);
    g.position.y = topo ? elevation(topo, b.x + b.w / 2, b.y + b.h + 0.4) : 0;
    for (const p of g.userData.lamps as THREE.Vector3[]) p.add(g.position);
    g.userData.tall = new THREE.Box3().setFromObject(g).max.y - g.position.y;
    this.homes.set(b.id, g);
    this.world.add(g);
    // Dressed once it stands, since the greenery feels for its walls.
    if (!topo) return;
    const { site } = siteOf(b), c = topo(Math.floor(b.x + b.w / 2), b.y + b.h) ?? topo(b.x, b.y), turf = turfColour(c, this.st.season), at = new THREE.Vector3(); g.updateMatrixWorld(true);
    const green = yield* garland(g, { ecology: c?.habitat?.ecology ?? "", season: this.st.season, year: this.st.runtime.engine.world.pack.year, seed: seedOf(b.id) % 9973, W: site.W, D: site.D, door: site.door, storeys: site.storeys, roofing: site.roofing, turf: new THREE.Color(turf[0], turf[1] * 1.05, turf[2] * 0.95),
      ground: (x, z) => { g.localToWorld(at.set(x, 0, z)); const lie = layAt(topo, at.x, at.z), cell = topo(Math.floor(at.x), Math.floor(at.z)); return !cell || cell.surface === "water" ? undefined : { y: surfaceHeight(topo, at.x, at.z) - g.position.y, soft: lie[1] < 0.5 }; } });
    if (this.homes.get(b.id) === g) g.add(green);
  }
  /** Marks what is in reach and lets go of what is far behind. */
  private survey(tall: number) {
    const cam = this.rig.look, across = tall * this.lens.camera.aspect * 0.64 + 5;
    const { x: i, y: c } = shared.uView.value, up = tall * 1.15 + 3, down = tall * 0.65 + 4, xs: number[] = [], zs: number[] = [];
    for (const u of [-across, across]) for (const v of [-up, down]) { xs.push(cam.x + u * c + v * i); zs.push(cam.z + v * c - u * i); }
    // Two seconds further the way they are going, so that ground is there before it is seen.
    const vx = this.st.walk?.vx ?? 0, vz = this.st.walk?.vy ?? 0;
    this.lit = across - 2;
    this.span = { l: Math.min(...xs) + Math.min(0, vx * 2), r: Math.max(...xs) + Math.max(0, vx * 2), t: Math.min(...zs) + Math.min(0, vz * 2), b: Math.max(...zs) + Math.max(0, vz * 2), reach: across + 6 };
    if (this.tick % 30) return;
    for (const [key, c] of this.chunks) { const [cx, cz] = key.split(",").map(Number); if (Math.hypot((cx + 0.5) * CHUNK - cam.x, (cz + 0.5) * CHUNK - cam.z) > across + CHUNK * 3) { disposeChunk(c.group); this.chunks.delete(key); } }
    for (const [id, g] of this.homes) if (g.position.distanceTo(cam) > this.span.reach * 1.5 + 24) { this.world.remove(g); this.homes.delete(id); }
  }
  private model3d(sprite: string, model = thing(sprite, this.pixels(sprite))) {
    const g = new THREE.Group();
    for (const part of model) { const m = new THREE.Mesh(part.geo, part.mat); m.castShadow = !(part.mat instanceof THREE.MeshBasicMaterial); m.receiveShadow = true; g.add(m); if (part.light) g.userData.light = part.light; }
    return g;
  }
  /** `WorldScene.headOf`, in this picture. */
  private headOf = (id: string) => {
    const e = this.st.runtime.engine, who = this.people.get(id), set = this.sets.get(id), at = new THREE.Vector3();
    if (who) at.copy(who.group.position).setY(who.group.position.y + who.tall + 0.3);
    else if (set) at.copy(set.group.position).setY(set.group.position.y + Math.min(2.4, set.tall) + 0.25);
    else {
      const p = e.tileAt(id) ?? e.inspect(id)?.pos, topo = e.state.player.pos.space === "outside" ? e.world.topography : undefined;
      if (!p) return undefined;
      at.set(p.x + 0.5, (topo ? surfaceHeight(topo, p.x + 0.5, p.y + 0.5) : 0) + 1.2, p.y + 0.5);
    }
    at.project(this.lens.camera);
    if (at.z > 1 || Math.abs(at.x) > 1 || Math.abs(at.y) > 1) return undefined;
    return { x: (at.x * 0.5 + 0.5) * this.canvas.clientWidth, y: (0.5 - at.y * 0.5) * this.canvas.clientHeight };
  };
  private takeOver() {
    const holder = this.scene.game.canvas.parentElement!;
    this.scene.projector = this.headOf;
    // A drag begun on a house moves the camera before picking can choose the house.
    const stopSteering = this.steer(holder), stopPicking = this.listen(holder);
    this.handBack = () => {
      stopSteering();
      stopPicking();
      this.handBack = undefined;
      this.scene.projector = undefined;
      this.scene.bearing = 0;
      this.st.hover(undefined, 0, 0);
      this.pan.set(0, 0);
    };
  }
  /** Hands the picture back to the 2D scene wherever there is no model yet: underground, aboard ship, at the wheel. */
  private stepAside() {
    const e = this.st.runtime.engine, me = e.state.player, space = me.pos.space, called = (space !== "outside" && !e.interiorOf?.(space)) || !!me.drivingVehicle || !!me.riding?.cycle || (space === "outside" && !e.world.topography);
    if (called !== this.called) { this.called = called; this.calledAt = performance.now(); this.scene.setOffstage(!called); }
    // The scene paints its ground afresh, so the model stays up until there is some, but not for long: they are already at the wheel.
    const away = called && (this.canvas.hidden || !this.begun || this.scene.game.canvas.dataset.terrainPlayable === "true" || performance.now() - this.calledAt > 900);
    if (away !== this.canvas.hidden) {
      if (away) { this.enter(undefined); this.handBack?.(); } else this.takeOver();
      this.canvas.hidden = this.marks.layer.hidden = away;
      delete this.canvas.dataset.presented;
      this.scene.game.canvas.style.opacity = away ? "" : "0";
      this.rig.cut();
    }
    return called;
  }
  private vehicle(id: string, name: string, x: number, z: number, flip = false) {
    let v = this.movers.get(id);
    if (!v || v.name !== name || v.flip !== flip) {
      const m = mover(name, flip);
      if (!m) return;
      if (!v || m.key !== v.m.key) {
        if (v) this.world.remove(v.group, ...v.team.map((t) => t.who.group));
        const group = this.model3d("", m.model), team = (m.team ?? []).map((t, i) => ({ who: creature(t.species, t.art, i * 7 + 3), ahead: t.ahead, side: t.side }));
        this.world.add(group, ...team.map((t) => t.who.group));
        this.movers.set(id, v = { group, name, m, team, fresh: true, x, z, flip, seen: this.tick });
      } else { v.name = name; v.m = m; v.flip = flip; }
    }
    v.x = x;
    v.z = z;
    v.seen = this.tick;
  }
  private traffic(dt: number) {
    if (!this.room) for (const v of this.st.vehicles) this.vehicle(v.id, v.frame, v.x, v.y, v.flip);
    const topo = this.st.runtime.engine.world.topography, p = new THREE.Vector3();
    for (const [id, v] of this.movers) {
      if (v.seen !== this.tick) { this.world.remove(v.group, ...v.team.map((t) => t.who.group)); this.movers.delete(id); continue; }
      const m = v.m, g = v.group;
      p.set(v.x, topo ? surfaceHeight(topo, v.x, v.z) : 0, v.z);
      const float = !!m.afloat && !!topo, sway = performance.now() / 1000 + p.x, size = m.key.startsWith("ship") ? 0.4 : 1;
      p.y = float ? elevation(topo, p.x, p.z) - WATERLINE + Math.sin(sway * 1.1) * 0.035 : p.y + m.up;
      g.rotation.z = float ? Math.sin(sway * 0.8) * 0.035 * size : 0;
      g.rotation.x = float ? Math.sin(sway * 1.3 + 1) * 0.02 * size : 0;
      g.position.copy(p);
      g.rotation.y += Math.atan2(Math.sin(m.yaw - g.rotation.y), Math.cos(m.yaw - g.rotation.y)) * (v.fresh ? 1 : 0.25);
      v.fresh = false;
      for (const t of v.team) {
        const s = Math.sin(g.rotation.y), c = Math.cos(g.rotation.y), x = p.x + s * t.ahead + c * t.side, z = p.z + c * t.ahead - s * t.side;
        t.who.update({ x, y: topo ? surfaceHeight(topo, x, z) : p.y, z, facing: COMPASS[(Math.round((Math.PI - g.rotation.y) / (Math.PI / 4)) + 16) % 8], state: "wander", scale: 1, t: performance.now() / 1000, dt, tame: true });
      }
    }
  }
  /** Keep one fitted room while its house is nearby. Its layout belongs to the engine. */
  private enter(space: string | undefined) {
    const last = this.lastRoom, layout = space ? this.st.runtime.engine.interiorOf(space) : undefined;
    if (this.room?.layout === layout) {
      if (!layout && last && !this.homes.has(last.space)) {
        last.group.removeFromParent();
        this.lastRoom = undefined;
      }
      return;
    }
    this.rig.cut();
    this.renderer.shadowMap.needsUpdate = true;
    if (!space || !layout) {
      if (last) last.group.visible = false;
    } else if (last?.layout === layout) {
      last.group.visible = true;
      sink(last, shared.uView.value, 0);
    } else {
      last?.group.removeFromParent();
      this.lastRoom = { ...buildRoom(layout), space };
      this.world.add(this.lastRoom.group);
    }
  }
  /** Everything set down in the world, placed where the scene has it. */
  private furnish(t: number) {
    const st = this.st, topo = !this.room && st.runtime.engine.world.topography, own = this.room && `${this.room.space}-`;
    for (const [id, pos] of st.positions) {
      if (pos.space !== st.runtime.engine.state.player.pos.space || (own && id.startsWith(own)) || st.humans.has(id)) continue;
      if (pos.vehicle) { this.vehicle(id, pos.vehicle, pos.x + 0.5, pos.y + 0.5, pos.flip); continue; }
      if (!pos.frame) continue;
      const frame = pos.frame, name = frame.replace(/-[fm]\d+$/, "");
      if (!name || /door-open|^bank-|^human-/.test(name) || id.endsWith(":wall")) continue;
      let set = this.sets.get(id);
      if (!set || set.name !== name) {
        if (performance.now() > this.budget) { if (set) set.seen = this.tick; continue; }
        if (set) this.world.remove(set.group);
        const group = this.model3d(name);
        set = { group, name, x: NaN, y: NaN, light: group.userData.light, seen: 0, tall: (this.pixels(name)?.h ?? 0) / 20, at: new THREE.Vector3(), rock: { x: 0, z: 0, vx: 0, vz: 0 }, flames: group.children.filter((m) => { const g = m as THREE.Mesh; if (!(g.material instanceof THREE.MeshBasicMaterial)) return false; g.geometry.computeBoundingBox(); g.userData.foot = g.geometry.boundingBox!.min.y; return true; }), hangs: /wallsign|shop-sign|lantern|bell$|hanging|wind-?chime/.test(name), firm: /well|statue|fountain|kiln|oven|anvil|altar|stone|rock|obelisk|stele|tomb|grave|monument|pillar|bed|wall/.test(name) };
        this.sets.set(id, set);
        this.world.add(group);
        if (pos.light === "fire" && !set.light) {
          set.light = new THREE.Vector3(0, 0.7, 0);
          const parts = flame(0.17, 0.5), f = this.model3d("", parts);
          f.position.y = 0.45; f.name = "flame"; group.add(f);
          group.addEventListener("removed", () => parts.forEach((p) => p.geo.dispose()));
        }
        if (pos.light === "lamp" && !set.light) set.light = new THREE.Vector3(0, 1.2, 0);
      }
      set.seen = this.tick;
      let x = pos.x + 0.5, z = pos.y + 0.5;
      const step = pos.step;
      if (step?.from && this.last < step.at + step.ms) {
        const left = 1 - Math.max(0, (this.last - step.at) / step.ms);
        x += (step.from.x - pos.x) * left; z += (step.from.y - pos.y) * left;
      }
      if (set.x !== x || set.y !== z) {
        set.x = x; set.y = z;
        set.at.set(x, topo ? surfaceHeight(topo, x, z) : 0, z);
        set.group.position.copy(set.at);
        set.group.scale.setScalar(pos.small ? 0.6 : 1);
        // Things people set square stay square; the rest lie as they were put down.
        set.group.rotation.y = /jar|pot-|sack|barrel|basket|bucket|stone|log|hay|stool|gourd|jug|amphora|flask|bale|rock|tub|onggi|zir|olla|bowl|sheaf|stick|branch|news|tree/.test(name) ? ((seedOf(id) % 100) / 100 - 0.5) * 0.6 : 0;
      }
      if (set.flames.length) {
        const lit = pos.light === "fire" || frame !== name || !BURNS.test(name);
        for (const f of set.flames) { f.visible = lit; const s = 1 + Math.sin(t * 14 + set.y + f.id) * 0.13; f.scale.y = s; f.position.y = f.userData.foot * (1 - s); }
      }
    }
    for (const [id, s] of this.sets) if (s.seen !== this.tick) { this.world.remove(s.group); this.sets.delete(id); }
  }
  /** Moves the people and animals to where the scene has them, in the pose it chose. */
  private cast(t: number, dt: number, player: StagePosition) {
    const st = this.st, e = st.runtime.engine, p = new THREE.Vector3();
    for (const id of ["player", ...[...st.humans.keys()].filter((k) => k !== "player")]) {
      const pose = st.posed?.get(id), pos = id === "player" ? player : st.position(id);
      if (!pose || pos?.space !== e.state.player.pos.space) continue;
      let who = this.people.get(id);
      if (!who || (who.look !== pose.appearance && lookKey(who.look) !== lookKey(pose.appearance))) {
        if (who && who.seen !== this.tick - 1) { this.world.remove(who.group); who.dispose(); who = undefined; }
        if (!who || performance.now() < this.budget) {
          if (performance.now() > this.budget && id !== "player") continue;
          if (who) { this.world.remove(who.group); who.dispose(); }
          who = new Person(pose.appearance, pose.age, id, 0.66);
          this.people.set(id, who);
          this.world.add(who.group);
        }
      }
      who.seen = this.tick;
      who.fit = this.room ? INDOORS : 1;
      if (who.infant) who.infant.mood = (e.state.baby?.with === id ? e.state.baby.mood : pose.appearance.wearing.infantMood) ?? "asleep";
      const arc = pos.arc ?? 0, key = pose.prop ?? st.held.get(id) ?? (/^(stick|blind)$/.test(pose.appearance.hurt ?? "") ? "icon:walking-cane" : undefined), held = key ? this.held(key) : undefined;
      const way = id === "player" ? this.glides.get(id)! : this.travel(id, pos, dt, p);
      if (id === "player") p.copy(this.hero);
      else p.y += pos.lift ?? 0;
      let lift = arc;
      const topo = !this.room && e.world.topography, wet = way.ground?.wet ?? 0;
      if (topo && (wet > 0 || pose.aboard) && !arc && !pos.lift && pos.wall === undefined) {
        // Feet find the bed when wading, and the surface when swimming or aboard.
        const level = elevation(topo, p.x, p.z) - WATERLINE;
        if (pose.aboard) p.y = level + (pose.aboard === "ferry" ? 1.21 : pose.aboard === "merchant" ? 0.72 : 0.1);
        else if (!topo(Math.floor(p.x), Math.floor(p.z))?.bridge) p.y = /swim|tread|surface/.test(pose.pose) ? level - 0.95 : Math.max(p.y, level - 0.5);
        else p.y = level + WATERLINE;
      }
      if (pos.vehicle) this.vehicle("ride:" + id, pos.vehicle, p.x, p.z, pos.flip);
      const ride = st.humans.get(id)?.riding;
      if (ride && !ride.cycle) {
        let mount = this.mounts.get(id);
        if (!mount) { this.mounts.set(id, (mount = creature(ride.speciesId, `${ride.speciesId}${ride.coat ? `+${ride.coat.replace(/-/g, "_")}` : ""}`, 1))); this.world.add(mount.group); }
        mount.update({ x: p.x, y: p.y, z: p.z, facing: ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"][pose.facing] ?? "south", state: "idle", scale: 1, t, dt });
        lift += /camel|elephant/.test(ride.speciesId) ? 1.25 : 0.72;
      } else if (this.mounts.has(id)) { this.world.remove(this.mounts.get(id)!.group); this.mounts.delete(id); }
      const bed = st.pillows.get(id);
      if (bed) { who.sleep(bed.x / 16 + 0.5, bed.y / 16 + (bed.upright ? 0.4 : 0.9), t); continue; }
      who.update(ride && !ride.cycle ? { ...pose, pose: "ride" } : pose, p.x, p.y, p.z, lift, t, dt, held?.bearing === "arms", id !== "player" && Math.hypot(p.x - this.hero.x, p.z - this.hero.z) < 3.4 ? this.hero : undefined, ride ? undefined : way, arc ? pos.flight ?? 0.5 : 0);
      if (who.sliding) this.scuff(p, way, t);
      this.carry(who, key, held);
      if (who.landed) this.stroke(id, who);
      this.tread(id, who.foot, p, who.heading, { run: who.pace > 7.5, air: arc > 1.5 / 16, t });
    }
    for (const [id, who] of this.people) if (who.seen !== this.tick) { this.world.remove(who.group); who.dispose(); this.people.delete(id); this.glides.delete(id); const m = this.mounts.get(id); if (m) { this.world.remove(m.group); this.mounts.delete(id); } }
    for (const [id, f] of st.fauna) {
      if (f.space !== e.state.player.pos.space) continue;
      let beast = this.beasts.get(id);
      if (!beast) {
        if (performance.now() > this.budget) continue;
        beast = creature(f.species, f.art ?? f.species, seedOf(id) % 100);
        this.beasts.set(id, beast);
        this.world.add(beast.group);
      }
      beast.seen = this.tick;
      const rise = f.lift ?? 0, state = f.act ?? f.state;
      const wet = this.travel(id, f, dt, p).ground?.wet ?? 0;
      if (wet > 0.15 && rise < 0.125) p.y = elevation(e.world.topography!, p.x, p.z) - WATERLINE;
      const near = Math.hypot(p.x - this.hero.x, p.z - this.hero.z), tame = /dog$|^cat$|horse|pony|foal/.test(f.species);
      // Sprites keep low so they stay over their cell; a model has room to climb.
      beast.update({ x: p.x, y: p.y, z: p.z, facing: f.facing, state, scale: f.scale * (this.room ? INDOORS : 1), t, dt, up: rise * (rise > 0.5 ? 2.1 : 1), gaze: near < (tame ? 3.4 : 5) && (tame || f.watching) ? this.hero : undefined, tame });
      const pace = this.feet.get(id), moved = pace ? Math.hypot(p.x - pace.x, p.z - pace.z) : 1;
      if (!pace || moved > 0.34 * f.scale) { this.tread(id, (pace?.foot ?? 0) + 1, p, pace ? Math.atan2(p.x - pace.x, p.z - pace.z) : 0, { run: false, air: false, paw: true, t }); this.feet.set(id, { foot: (pace?.foot ?? 0) + 1, up: false, x: p.x, z: p.z }); }
    }
    for (const [id, b] of this.beasts) if (b.seen !== this.tick) { this.world.remove(b.group); this.beasts.delete(id); this.glides.delete(id); }
  }
  /** What they hold, as a model: an item by its id, or a prop by its sprite. Puffed up from its picture if there is neither. */
  private held(key: string): Held | undefined {
    const [name, style] = key.split("@");
    const own = name.startsWith("icon:") ? heldItem(name.slice(5)) : heldLoad(name, style, () => thing(name.split("+")[0], this.pixels(name.split("+")[0])));
    if (own || this.items.has(key)) return own ?? this.items.get(key);
    const art = this.st.carried(key) as unknown as { image: HTMLCanvasElement; width: number; height: number } | undefined;
    if (!art) return undefined;
    const pixels = { w: art.width, h: art.height, data: art.image.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, art.width, art.height).data }, geo = plump(pixels, 1 / 26, 0.16, 2);
    if (!geo) return undefined;
    const flat: Held = { model: [{ geo, mat: new THREE.MeshStandardMaterial({ map: paintedMap(pixels), roughness: 0.8 }) }], bearing: "fist", scale: 0.7 };
    this.items.set(key, flat);
    return flat;
  }
  private carry(who: Person, key: string | undefined, held: Held | undefined) {
    if (who.held?.key === (held && key)) return;
    if (!held) return who.take();
    const mesh = this.model3d("", held.model);
    mesh.scale.setScalar(held.scale ?? 1);
    who.take(key, mesh, held.bearing);
  }
  /** The scene's own fades become an iris closing on the player. */
  private fade(dt: number) {
    const f = this.scene.cameras.main.fadeEffect as unknown as { isRunning: boolean; isComplete: boolean; direction: boolean; progress: number };
    const shut = f.isRunning ? (f.direction ? f.progress : 1 - f.progress) : f.isComplete && f.direction ? 1 : 0;
    // Stays shut until there is ground to stand on: at the start, out of a door for the first time, after a leap across the map.
    const gap = this.gap();
    if (gap < 6) this.opened = 0;
    else if (!this.opened && gap > 13) this.opened = 0.001;
    if (this.opened) this.opened = Math.min(1, this.opened + dt / 0.8);
    this.lens.wipe = Math.min(1 - shut, this.opened) ** 1.4;
  }
  private ray = new THREE.Raycaster();
  /** The ground under a point of the canvas. */
  private ground(x: number, y: number, out = new THREE.Vector3()) {
    const el = this.canvas, e = this.st.runtime.engine, topo = e.world.topography, pos = e.state.player.pos;
    this.ray.setFromCamera(new THREE.Vector2((x / el.clientWidth) * 2 - 1, 1 - (y / el.clientHeight) * 2), this.lens.camera);
    const { origin, direction } = this.ray.ray;
    const raised = !this.room && (e.onWall() || e.stairAt(pos.x, pos.y));
    let high = this.room ? 0 : this.hero.y;
    for (let i = 0; i < 6; i++) {
      out.copy(origin).addScaledVector(direction, (high - origin.y) / direction.y);
      if (this.room || !topo) break;
      const next = elevation(topo, out.x, out.z) + (raised ? this.walkway(Math.floor(out.x), Math.floor(out.z)) : 0);
      if (Math.abs(next - high) < 0.0001) break;
      high = next;
    }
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
      if (!this.dragging) this.scene.game.canvas.style.cursor = id ? "pointer" : this.free ? "grab" : "default";
    };
    const leave = () => this.st.hover(undefined, 0, 0);
    holder.addEventListener("mousedown", press, true);
    holder.addEventListener("mousemove", hover);
    holder.addEventListener("mouseleave", leave);
    return () => { input.transformPointer = plain; holder.removeEventListener("mousedown", press, true); holder.removeEventListener("mousemove", hover); holder.removeEventListener("mouseleave", leave); this.scene.game.canvas.style.cursor = ""; };
  }
  private stood = new THREE.Vector3(); private lamp = new THREE.Vector3();
  /** Eases the camera round, and home again once the player walks on. */
  private swing(dt: number, walking: boolean) {
    this.stood.copy(this.hero);
    if (this.spin && performance.now() - this.spun > 260) this.yaw += this.spin * dt * 2.3;
    if (this.dragging || (this.free && !walking)) return;
    const home = Math.exp(-dt * (this.free ? 3.2 : 7));
    this.pan.multiplyScalar(home); if (this.pan.length() < 0.01) this.pan.set(0, 0);
    if (!this.free) { this.tip *= home; this.wide = 1 + (this.wide - 1) * home; }
  }
  /** Turns the camera an eighth of the way round. */
  turn(way: number) { this.yaw = (Math.round(this.yaw / EIGHTH) + way) * EIGHTH; }
  /** Z and C turn the camera, V lets it go; let go, it is dragged about with the mouse. */
  private steer(holder: HTMLElement) {
    const canvas = this.scene.game.canvas, typing = () => { const a = document.activeElement as HTMLElement | null; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); }, way = (e: KeyboardEvent) => (e.code === "KeyZ" ? 1 : e.code === "KeyC" ? -1 : 0);
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || this.scene.stage().blocked || typing() || document.querySelector('[data-modal="true"], [data-world-input-blocked="true"]')) return;
      if (e.code === "KeyV") this.onFree?.();
      if (!way(e)) return;
      this.spin = way(e); this.spun = performance.now(); this.turn(this.spin);
    };
    const up = (e: KeyboardEvent) => { if (way(e) !== this.spin || !this.spin) return; if (performance.now() - this.spun > 260) this.turn(0); this.spin = 0; }, lost = () => { this.spin = 0; this.dragging = false; from = undefined; };
    let from: MouseEvent | undefined, moved = false, sent = false;
    const press = (e: MouseEvent) => {
      if (sent || !this.free || e.target !== canvas || e.button > 1 || e.metaKey || e.ctrlKey) return;
      const st = this.scene.stage(); if (st.blocked || st.aiming || st.phone) return;
      from = e; moved = false; e.stopImmediatePropagation(); e.preventDefault();
    };
    const drag = (e: MouseEvent) => {
      if (!from) return;
      const dx = e.movementX, dy = e.movementY;
      if (!moved && Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) < 5) return;
      moved = this.dragging = true; canvas.style.cursor = "grabbing"; e.stopImmediatePropagation();
      if (from.shiftKey || from.button === 1) { this.yaw -= dx * 0.006; this.tip = Math.max(-30, Math.min(34, this.tip + dy * 0.16)); return; }
      // The ground stays under the pointer.
      const cam = this.lens.camera, unit = (2 * this.rig.focus * Math.tan((cam.fov * Math.PI) / 360)) / canvas.clientHeight, lean = Math.max(0.35, (cam.position.y - this.rig.look.y) / this.rig.focus), { x: i, y: c } = shared.uView.value, u = -dx * unit, v = (-dy * unit) / lean;
      this.pan.x += u * c + v * i; this.pan.y += v * c - u * i; this.pan.clampLength(0, 46);
    };
    const drop = (e: MouseEvent) => {
      if (!from) return;
      const was = from; from = undefined; this.dragging = false; canvas.style.cursor = "grab";
      if (moved || was.button) return;
      // A press that never moved was a click after all.
      sent = true; canvas.dispatchEvent(new MouseEvent("mousedown", was)); sent = false;
      canvas.dispatchEvent(new MouseEvent("mouseup", e));
    };
    const wheel = (e: WheelEvent) => { if (!this.free || e.target !== canvas || this.scene.stage().blocked) return; e.preventDefault(); e.stopImmediatePropagation(); const now = 24.5 / this.st.runtime.zoom ** 0.92; this.wide = Math.max(4.5 / now, Math.min(44 / now, this.wide * Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * (e.ctrlKey ? 0.012 : 0.0035)))); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", lost);
    holder.addEventListener("mousedown", press, true); window.addEventListener("mousemove", drag, true); window.addEventListener("mouseup", drop, true); holder.addEventListener("wheel", wheel, { capture: true, passive: false });
    return () => { lost(); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", lost); holder.removeEventListener("mousedown", press, true); window.removeEventListener("mousemove", drag, true); window.removeEventListener("mouseup", drop, true); holder.removeEventListener("wheel", wheel, true); };
  }
  /** Tells the shaders where the nearest flames are. */
  private lamplight(t: number, indoors: boolean, l: Hour) {
    const st = this.st, dark = indoors ? 1 : l.dark, look = this.rig.look;
    let key: { p: THREE.Vector3; window: boolean; rank: number; yaw: number } | undefined;
    for (const m of lampLit) m.emissiveIntensity = dark * 1.15;
    lampGlass().emissiveIntensity = 0.15 + dark * 3;
    const at: { p: THREE.Vector3; d: number; k: number }[] = [];
    for (const [id, s] of this.sets) if (s.light) { const fire = st.positions.get(id)?.light === "fire", p = s.light.clone().add(s.group.position); if (fire || dark > 0.05) at.push({ p, d: p.distanceTo(look), k: fire ? 0.35 + dark : dark }); }
    if (this.room) {
      const day = 1 - l.dark, direct = day * (1 - Math.min(1, l.grey * 1.4));
      windowGlass().emissive.set("#698fea").lerp(CREAM, day);
      windowGlass().emissiveIntensity = 0.19 + day * 1.55;
      sunbeam().uniforms.strength.value = direct;
      windows.fill(0);
      let offset = 0;
      for (const s of this.room.stands) if (s.light && s.lit) {
        const p = s.light.clone().applyQuaternion(s.group.quaternion).add(s.group.position);
        const window = s.q.kind === "window", hearth = s.fire && (s.q.kind === "fixture" || BURNS.test(s.q.kind) || s.q.kind === "irori");
        const rank = window ? 0.1 + day * (2 + Math.min(2, s.q.w) * 0.2) : hearth ? 1.4 : 1;
        const yaw = s.group.rotation.y;
        if (!key || rank > key.rank) key = { p, window, rank, yaw };
        if (window && offset < windows.length) {
          const a = s.group.position, half = s.opening!;
          windows[offset++] = a.x; windows[offset++] = a.z;
          windows[offset++] = Math.cos(yaw) * half; windows[offset++] = -Math.sin(yaw) * half;
        }
        at.push({ p, d: p.distanceTo(look) + (window ? 2 : 0), k: window ? -0.34 * day - 0.06 : (s.q.kind === "fixture" ? 0.38 : 0.62) - 0.22 * day });
      }
    }
    if (dark > 0.05 && !indoors) for (const [id, g] of this.homes) {
      for (const p of g.userData.lamps as THREE.Vector3[]) {
        const d = p.distanceTo(look);
        if (d < this.rig.focus * 0.7 + 6) at.push({ p, d, k: dark * 0.51 });
      }
      if (st.hearthLit(id)) { const p = g.position.clone().add(g.userData.front as THREE.Vector3); at.push({ p, d: p.distanceTo(look) + 2, k: dark * 0.62 }); }
    }
    at.sort((a, b) => a.d - b.d);
    const lit = Math.min(LAMPS, at.length);
    lampUniforms.uLamps.value = lit;
    for (let i = 0; i < lit; i++) lampUniforms.uLamp.value[i].set(at[i].p.x, at[i].p.y, at[i].p.z, at[i].k < 0 ? at[i].k * 4.6 : at[i].k * (4.6 + Math.sin(t * 9 + i * 2) * 0.35 + Math.sin(t * 23 + i) * 0.2));
    return key;
  }
  private point(t: number) {
    const st = this.st, e = st.runtime.engine, s = (x: number, z: number) => new THREE.Vector3(x, e.world.topography && e.state.player.pos.space === "outside" ? surfaceHeight(e.world.topography, x, z) : 0, z);
    const centre = ({ x, y }: { x: number; y: number }) => {
      const up = !this.room && e.world.topography && this.walkway(x, y);
      return up ? new THREE.Vector3(x + 0.5, elevation(e.world.topography!, x + 0.5, y + 0.5) + up, y + 0.5) : s(x + 0.5, y + 0.5);
    };
    const action = st.aim ?? st.missed ?? st.destination, w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.marks.action(action && centre(action), st.aim ? st.aim.creature ? "creature" : "aim" : st.missed ? "miss" : "walk", this.hero, this.lens.camera, w, h);
    this.marks.ground("target", !action && st.target ? centre(st.target) : undefined, 0.4, t);
    const chosen = st.runtime.selected, who = chosen ? this.people.get(chosen) : undefined, set = chosen ? this.sets.get(chosen) : undefined, beast = chosen ? this.beasts.get(chosen) : undefined, on = who?.group ?? set?.group ?? beast?.group;
    this.marks.ground("picked", on?.position, who ? 0.42 : 0.6, t);
    this.marks.guide(st.guide && centre(st.guide), t, this.lens.camera, w, h);
    this.marks.traders(st.traders.flatMap((q) => { const w = this.people.get(q.id); return w ? [w.group.position.clone().add(new THREE.Vector3(0, w.tall + 0.62, 0))] : q.door ? [s(q.door.x + 0.5, q.door.y + 0.6).add(new THREE.Vector3(0, 2.1, 0))] : []; }), t);
    const names: { id: string; text: string; tone: string; at: THREE.Vector3 }[] = [];
    for (const [id, w] of this.people) { const kin = st.relations.get(id), role = st.cast.get(id); if (id !== "player" && (kin || role || id === chosen)) names.push({ id, text: kin ?? e.inspect(id)?.name ?? "", tone: role ?? "plain", at: w.group.position.clone().add(new THREE.Vector3(0, w.tall + 0.36, 0)) }); }
    for (const l of st.moods.lines) { const w = this.people.get(l.who); if (w) names.push({ id: `say:${l.who}`, text: l.text, tone: "say", at: w.group.position.clone().add(new THREE.Vector3(0, w.tall + 0.55, 0)) }); }
    this.marks.labels(names, this.lens.camera, w, h);
  }
  private relight(tall: number, indoors: boolean, l: Hour, t: number) {
    const look = this.rig.look, day = 1 - l.dark, key = this.lamplight(t, indoors, l);
    const room = this.room?.layout.rooms[this.room.now ?? -1];
    let from = l.from;
    keyLight.w = 0;
    this.sun.color.copy(l.sun);
    this.fill.color.copy(l.sky);
    this.fill.groundColor.copy(l.ground);
    this.sun.intensity = l.power * (1 - l.dark * 0.16);
    this.fill.intensity = l.fill * (1 - day * 0.18 + l.grey * 0.6);
    if (indoors) {
      this.fill.color.set("#889cdd").lerp(PALE, day * 0.43);
      this.fill.groundColor.set("#936757");
      this.fill.intensity = 0.66 + day * 0.38;
      this.sun.color.set("#86adff").lerp(CREAM, day);
      this.sun.intensity = 0.48 + day * 0.6;
      if (key) {
        // Aim into the room, independent of the camera or the player's steps.
        const x = key.p.x - (room ? room.x + 1 + room.w / 2 : look.x), z = key.p.z - (room ? room.y + 1 + room.d / 2 : look.z);
        from = key.window ? this.lamp.set(0.41, 0.55, -1).applyAxisAngle(UP, key.yaw).normalize()
          : this.lamp.set(x, Math.max(1.6, Math.hypot(x, z) * 0.69), z).normalize();
        Object.assign(keyLight, { x: key.p.x, y: key.p.y, z: key.p.z, w: key.window ? -0.043 : 0.125 });
        this.sun.intensity = key.window ? 1.17 + day * (3.62 - l.grey * 1.4) : 3.35 - day * 0.95;
        if (!key.window) this.sun.color.set("#ffb16a");
        else this.sun.color.lerp(l.sun, day * 0.45);
      }
    }
    this.sun.intensity *= this.light.sun;
    this.fill.intensity *= this.light.fill;
    this.sun.shadow.intensity = Math.min(1, this.light.shadow * (indoors ? 0.9 : 0.94 - Math.min(0.62, l.grey * 0.85)));
    const bare = this.world.background as THREE.Color, topo = this.st.runtime.engine.world.topography, under = !indoors && topo?.(Math.floor(this.hero.x), Math.floor(this.hero.z));
    // Beyond what is built lies the colour of the country, not a hole.
    if (under) bare.setRGB(...turfColour(under, this.st.season)).multiplyScalar(0.5 + day); else bare.set(indoors ? "#191b2b" : "#3b4a3a");
    this.world.environment = (indoors ? this.shine.in : this.shine.out).texture;
    this.world.environmentIntensity = indoors ? 0.105 + day * 0.15 : 0.2 + 0.34 * day;
    this.world.environmentRotation.y = indoors ? 0 : Math.atan2(l.from.z, l.from.x);
    const tint = indoors ? this.sun.color : l.sky;
    reflection.r = 0.62 + tint.r * 0.38;
    reflection.g = 0.62 + tint.g * 0.38;
    reflection.b = 0.62 + tint.b * 0.38;
    // Clouds go over at a walk. Under a grey sky there are no pools of sun to see.
    const drift = (this.last / 1000) * 0.03;
    Object.assign(pools, { x: drift, y: drift * 0.55, z: indoors ? 0 : (0.16 + 0.33 * day) * (1 - Math.min(1, l.grey * 1.5)), w: indoors ? (key?.window ? (0.63 + day * 0.37) * Math.max(0, 1 - l.grey * 1.4) : 0) : 0.26 * day * (1 - Math.min(1, l.grey * 1.6)) });
    shared.uDay.value = 1 - l.dark * 0.85;
    this.lens.exposure = this.light.exposure * (indoors ? 1.42 - day * 0.28 : l.exposure * (1.05 + l.dark * 0.08));
    this.lens.interior = indoors;
    this.lens.bloomFrom = indoors ? 1.05 : 0.88;
    this.lens.vibrance = this.light.grade * (indoors ? 0.035 : 0.055 - l.grey * 0.22 - l.dark * 0.09);
    // Cool light from behind, so roofs, crowns and shoulders stand clear of what is below them.
    this.back.intensity = indoors ? 0.35 : 0.3 + day * 0.45;
    const { x: vx, y: vz } = shared.uView.value, side = l.from.x * vz - l.from.z * vx;
    this.back.position.set(look.x - vx * 30 - vz * side * 14, look.y + 13, look.z - vz * 30 + vx * side * 14); this.back.target.position.copy(look);
    this.lens.side = side; this.lens.leak = indoors ? 0 : 0.78 * (1 - l.grey);
    this.lens.night = indoors ? l.dark * (key && !key.window ? 0.65 : 0.93) : l.dark;
    if (indoors) {
      this.lens.cool.setRGB(0.84 - 0.12 * l.dark, 0.94, 1.24 + 0.18 * l.dark);
      this.lens.warm.setRGB(1.055, 1, 0.95);
    } else {
      this.lens.cool.copy(l.cool);
      this.lens.warm.copy(l.warm);
    }
    this.lens.cool.lerp(WHITE, 1 - this.light.grade);
    this.lens.warm.lerp(WHITE, 1 - this.light.grade);
    const reach = Math.max(14, tall * 1.5), cam = this.sun.shadow.camera, texel = (reach * 2) / this.sun.shadow.mapSize.x;
    // Moved in whole texels, or every shadow edge crawls as you walk.
    const x = Math.round((look.x - shared.uView.value.x * tall * 0.2) / texel) * texel, z = Math.round((look.z - shared.uView.value.y * tall * 0.2) / texel) * texel;
    this.sun.target.position.set(x, look.y, z);
    this.sun.position.set(x, look.y, z).addScaledVector(from, 60);
    if (cam.right !== reach) {
      Object.assign(cam, { left: -reach, right: reach, top: reach, bottom: -reach, near: 10, far: 120 });
      cam.updateProjectionMatrix();
    }
  }
  dispose() {
    if (!this.off.length) return;
    this.warming.return();
    this.clearWorld();
    for (const f of this.off.splice(0)) f();
    this.sun.shadow.dispose();
    this.shine.in.dispose();
    this.shine.out.dispose();
    // Three polls each pending shader through renderer.properties, which dispose() empties.
    if (!this.compiling) this.closeRenderer();
  }
  private closeRenderer() {
    this.lens.dispose();
    this.renderer.dispose();
    if (!this.renderer.getContext().isContextLost()) this.renderer.forceContextLoss();
  }
}
const drawable = (i: unknown) => i instanceof HTMLImageElement || i instanceof HTMLCanvasElement || i instanceof ImageBitmap;
const paintedMap = (p: Pixels) => paintTexture(painted(bleed(p)));
/** `onFail` is told when the view gives up, and `onFree` when the player asks to let the camera go or call it back. */
export const mountDiorama = (scene: WorldScene, onFail?: (error: unknown) => void, onFree?: () => void) => new Diorama(scene, onFail, onFree);
