import { useEffect, useMemo, useRef, useState } from "react";
import { traditionsFor } from "../../content/sky";
import type { ComputerModel, ComputerWorld } from "../../content/computers";
import type { WorldSetting } from "../../content/geography/types";
import { altitude, apart, apply, azimuth, jupiterMoons, saturnRings, type Vec } from "../../core/sky/ephemeris";
import { compass, coverOf, faintest, nightLabel, phaseName, skyAt, starAt, starNamed, type Moment } from "../../core/sky/moment";
import { STAR_TABLE, unfiledSightings } from "../../core/sky/log";
import { seasonAt } from "../../core/livelihood";
import { skySeed, weatherAt } from "../../core/weather";
import { paintSkyInstrument } from "../../render/fair/sky-instruments";
import { NightPainter, type Facing } from "../../render/sky/night";
import type { Runtime } from "../../runtime/session";
import { machineSound } from "../../audio/sfx";
import { timeLabel } from "../components";
import type { ComputerAudio } from "./ComputerPanel";

const RAD = Math.PI / 180, RING = 2.4;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
type Target = { id: string; name: string; at: Vec };

/** What can be measured now: by night the wanderers and this people's best-known stars, by day the Sun and a daytime Moon. */
function targetsOf(m: Moment, setting: WorldSetting, role: string): Target[] {
  const t = traditionsFor(setting, role)[0], limit = faintest(m, setting), high = (v: Vec) => altitude(v) > 8 && altitude(v) < 80;
  const named = (id: string, plain: string) => { const n = t.wanderers[id as "moon"]?.name; return n && !plain.toLowerCase().includes(n.toLowerCase().replace(/^the /, "")) ? `${plain} (${n})` : plain; };
  const out: Target[] = [];
  if (high(m.sun)) out.push({ id: "sun", name: named("sun", "The Sun"), at: m.sun });
  if (m.comet && high(m.comet.at) && m.comet.magnitude < limit) out.push({ id: "comet", name: m.comet.name, at: m.comet.at });
  if (m.guest && high(m.guest.at) && m.guest.magnitude < limit) out.push({ id: "guest", name: named("guest", "The new star"), at: m.guest.at });
  if (high(m.moon.at) && m.moon.lit > 0.06) out.push({ id: "moon", name: named("moon", "The Moon"), at: m.moon.at });
  for (const p of m.planets) if (high(p.at) && p.magnitude < Math.min(limit, 1.8)) out.push({ id: p.id, name: named(p.id, p.id[0].toUpperCase() + p.id.slice(1)), at: p.at });
  for (const [key, star] of Object.entries(t.stars).map(([key, n]) => [key, { n, s: starNamed(key)! }] as const).sort((a, b) => a[1].s.mag - b[1].s.mag)) {
    const at = apply(m.stars, starAt(star.s, m.year));
    if (out.length < 7 && high(at) && star.s.mag < Math.min(limit, 2.6)) out.push({ id: key, name: star.n.gloss ? `${star.n.name}, ${star.n.gloss}` : star.n.name, at });
  }
  return out;
}
/** A height as this instrument can give it, with its own error. */
function reading(look: string, height: number) {
  const slip = (width: number) => height + (Math.random() + Math.random() - 1) * width, minutes = (h: number, step: number) => { const all = Math.round((h * 60) / step) * step; return `${Math.floor(all / 60)}° ${String(all % 60).padStart(2, "0")}′`; };
  if (look === "papyrus" || look === "sticks") return `${(Math.round(slip(1.2) / 5) / 2).toString().replace(".5", "½").replace(/^0½/, "½")} fists above the horizon`;
  if (look === "roman") return `${Math.floor(slip(0.5) * 4) / 4}°`.replace(".25", "¼").replace(".5", "½").replace(".75", "¾");
  return look === "chancery" ? minutes(slip(0.12), 5) : look === "parliament" ? minutes(slip(0.02), 1) : `${height.toFixed(4)}°`;
}
const count = (n: number) => ["none", "one", "two", "three", "four"][n];
/** What a lens shows that the eye cannot. */
function throughLens(id: string, m: Moment, year: number): string {
  if (id === "jupiter") {
    // The first lenses could not part two moons standing close together: Galileo counted three on 7 January 1610.
    const seen = jupiterMoons(m.jd).filter((x, i, all) => !x.hidden && Math.hypot(x.x, x.y) > 1.1 && !(year < 1660 && all.some((o, j) => j < i && !o.hidden && Math.hypot(o.x - x.x, o.y - x.y) < 1.5))), west = seen.filter((x) => x.x > 0).length, east = seen.length - west;
    return `${seen.length === 4 ? "Four" : seen.length === 3 ? "Three" : count(seen.length)} small stars in a line with it: ${count(east)} to the east, ${count(west)} to the west. ${year === 1610 ? "Look again tomorrow and they will have moved." : "They go round it, and tomorrow the line will be different."}`;
  }
  if (id === "saturn") { const tilt = Math.abs(saturnRings(m.jd)); return tilt < 2 ? "The ring is edge-on and has almost vanished." : year < 1656 ? "It is not round. It seems to have handles, or a small star on each side." : `The ring is tipped ${Math.round(tilt)}° towards us${tilt > 20 ? ", nearly as open as it gets" : ""}.`; }
  const planet = m.planets.find((p) => p.id === id);
  if (id === "venus" || id === "mercury") return `It has a phase like the Moon's, ${Math.round(planet!.lit * 100)}% lit.${id === "venus" ? " It could only do that by going round the Sun." : ""}`;
  if (id === "mars") return planet!.au < 0.8 ? "A small orange disc, as big as it ever gets. There are dark patches on it." : "A tiny orange disc.";
  if (id === "moon") return m.moon.lit > 0.96 ? "Full, and so bright that it looks flat." : "Mountains and pits stand out along the edge of the shadow.";
  if (id === "sun") return spotsOn(m) ? "Its image is thrown on to paper, never looked at. There are dark spots on it." : "Its image is thrown on to paper, never looked at. There are no spots today.";
  if (id === "comet") return "A bright knot in a haze, with no edge to it.";
  if (id === "guest") return "Still a point of light. It has no disc.";
  return id === "Zet UMa" ? "It is two stars, close together." : "However strong the lens, a star stays a point.";
}
/** Sunspots follow an eleven-year round, and almost stopped from 1645 to 1715. */
const spotsOn = (m: Moment) => (m.year > 1645 && m.year < 1715 ? 0 : Math.round(3.2 * (1 - Math.cos(((m.year - 1986.7) / 11) * 2 * Math.PI))));

function eyepiece(g: CanvasRenderingContext2D, id: string | undefined, m: Moment, size: number, painter: NightPainter) {
  const c = size / 2, disc = (x: number, y: number, r: number, fill: string, squash = 1) => { g.fillStyle = fill; for (let dy = -Math.ceil(r); dy <= r; dy++) { const half = Math.floor(Math.sqrt(Math.max(0, r * r - dy * dy))); if (Math.abs(dy) <= r) g.fillRect(Math.floor(x) - half, Math.floor(y + dy * squash), half * 2 + 1, 1); } };
  g.clearRect(0, 0, size, size);
  g.save(); g.beginPath(); g.arc(c, c, c - 2, 0, 7); g.clip();
  g.fillStyle = id === "sun" ? "#e8dfc8" : "#060814"; g.fillRect(0, 0, size, size);
  const planet = m.planets.find((p) => p.id === id);
  if (id === "jupiter") {
    disc(c, c, 4, "#f4e2bc"); g.fillStyle = "#c49a6c"; g.fillRect(c - 3, c - 1, 7, 1); g.fillRect(c - 3, c + 2, 7, 1);
    for (const x of jupiterMoons(m.jd)) if (!x.hidden) { g.fillStyle = "#fff8e4"; g.fillRect(Math.round(c + x.x * 1.25), Math.round(c - x.y * 1.25), 2, 2); }
  } else if (id === "saturn") {
    const open = Math.abs(Math.sin(saturnRings(m.jd) * RAD));
    const ring = (front: boolean) => { for (let a = 0; a < 360; a += 1.5) { const y = Math.sin(a * RAD) * open; if (y > 0 === front) for (const r of [14, 15, 17, 18]) { g.fillStyle = r < 16 ? "#e8d29a" : "#c8ac74"; g.fillRect(Math.round(c + Math.cos(a * RAD) * r), Math.round(c + y * r), 1, 1); } } };
    ring(false); disc(c, c, 8, "#f0dca4"); ring(true);
  } else if (planet) {
    const r = clamp(planet.id === "venus" ? 5 / planet.au : planet.id === "mars" ? 4.6 / planet.au : 3.4 / planet.au, 2, 15), tint = planet.id === "mars" ? "#e08858" : "#fdf6e0", full = 2 * planet.lit - 1;
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const q = (x * x + y * y) / (r * r); if (q <= 1 && x / r * Math.sqrt(1 - full * full) + Math.sqrt(1 - q) * full > 0) { g.fillStyle = tint; g.fillRect(Math.round(c + x), Math.round(c + y), 1, 1); } }
    if (planet.id === "mars" && r > 6) disc(c - 1, c + 1, r * 0.35, "#a85a3c");
  } else if (id === "moon") {
    painter.moon(m, c, c, c - 8, (v) => { const n = Math.hypot(v[0], v[1], v[2]) || 1, a = azimuth(m.moon.at) * RAD, right = -Math.sin(a) * v[0] + Math.cos(a) * v[1]; return [right / n, -v[2] / n]; });
  } else if (id === "sun") {
    disc(c, c, c - 10, "#fffdf0");
    for (let i = 0; i < spotsOn(m); i++) { const a = i * 2.4 + Math.floor(m.jd) * 0.23, d = ((i * 7) % 5) * 3 + 4; disc(c + Math.cos(a) * d * 1.3, c + Math.sin(a) * d * 0.6, i % 3 ? 1 : 2, "#4a3a2a"); }
  } else if (id) {
    for (const [x, y] of [[12, 40], [44, 14], [50, 46], [20, 18], [36, 54]]) { g.fillStyle = "#8a9ac0"; g.fillRect((x * size) / 64, (y * size) / 64, 1, 1); }
    if (id === "comet") for (let r = 14; r > 0; r--) disc(c, c, r, `rgba(200,220,245,${0.05 + (14 - r) * 0.012})`);
    g.fillStyle = "#ffffff"; g.fillRect(c - 1, c - 1, 3, 3); g.fillStyle = "#ffffff88"; g.fillRect(c - 4, c, 9, 1); g.fillRect(c, c - 4, 1, 9);
    if (id === "Zet UMa") { g.fillStyle = "#e8f0ff"; g.fillRect(c + 7, c + 4, 2, 2); }
  }
  g.restore();
}

/** Turn the instrument on something that is really up there tonight, and write down how high it stands. */
export function Observatory({ runtime, model, world, audio, onClose }: { runtime: Runtime; model: ComputerModel; world: ComputerWorld; audio?: ComputerAudio | null; onClose: () => void; onOutcome?: (ok: boolean, label: string) => void }) {
  const e = runtime.engine, setting = e.world.pack.setting as WorldSetting, clock = e.state.clock, role = e.state.player.role;
  const dayNum = Math.floor(clock / 86400);
  const [tick, setTick] = useState(0);
  const moment = useMemo(() => skyAt(setting, clock), [setting, clock, tick]);
  const weather = weatherAt(skySeed(e.state.manifest), setting.climate, setting.season, clock), cover = coverOf(weather);
  const targets = useMemo(() => (cover === "covered" ? [] : targetsOf(moment, setting, role)), [cover, moment, setting, role]);
  const savedLog = e.state.skyLog ?? [];
  const tonight = savedLog.filter((l) => l.day === dayNum), fresh = unfiledSightings(savedLog);
  const [aimAt, setAimAt] = useState(targets[0]?.id), [said, setSaid] = useState(""), [feedback, setFeedback] = useState("");
  const target = targets.find((t) => t.id === aimAt) ?? targets[0], lens = model.look === "parliament" || model.look === "digital";
  const sky = useRef<HTMLCanvasElement>(null), glass = useRef<HTMLCanvasElement>(null), painter = useRef<NightPainter>(null);
  const facing = useRef<Facing>({ az: target ? azimuth(target.at) + 24 : 180, alt: target ? clamp(altitude(target.at) - 12, 8, 78) : 35, fov: 40 }), held = useRef(new Set<string>());
  const [off, setOff] = useState({ turn: 99, rise: 99 }), near = !!target && Math.hypot(off.turn * Math.cos(altitude(target.at) * RAD), off.rise) < RING;
  const live = useRef({ moment, target }); live.current = { moment, target };

  useEffect(() => {
    const p = (painter.current = new NightPainter(sky.current!)), tradition = traditionsFor(setting, role)[0];
    let frame = requestAnimationFrame(function draw(now) {
      frame = requestAnimationFrame(draw);
      const f = facing.current, h = held.current, { moment: m, target: t } = live.current, step = 0.42;
      facing.current = { ...f, az: (f.az + (h.has("right") ? step : 0) - (h.has("left") ? step : 0) + 360) % 360, alt: clamp(f.alt + (h.has("up") ? step : 0) - (h.has("down") ? step : 0), 4, 86) };
      p.paint({ moment: m, setting, tradition, cover, facing: facing.current, seed: 7, time: now });
      const g = p.g, cx = p.w >> 1, cy = p.h >> 1;
      g.fillStyle = "#e8b850";
      for (let a = 0; a < 360; a += 3) g.fillRect(Math.round(cx + Math.cos(a * RAD) * 13), Math.round(cy + Math.sin(a * RAD) * 13), 1, 1);
      for (const [x, y, w, hh] of [[-19, 0, 5, 1], [15, 0, 5, 1], [0, -19, 1, 5], [0, 15, 1, 5]]) g.fillRect(cx + x, cy + y, w, hh);
      if (t) {
        const turn = ((azimuth(t.at) - facing.current.az + 540) % 360) - 180, rise = altitude(t.at) - facing.current.alt;
        setOff((o) => (Math.abs(o.turn - turn) < 0.05 && Math.abs(o.rise - rise) < 0.05 ? o : { turn, rise }));
        const eye = glass.current?.getContext("2d");
        if (eye) eyepiece(eye, Math.hypot(turn * Math.cos(altitude(t.at) * RAD), rise) < RING ? t.id : undefined, m, eye.canvas.width, p);
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [setting, role, cover]);
  useEffect(() => {
    const c = glass.current?.parentElement?.querySelector<HTMLCanvasElement>(".observatory-tool");
    if (!c) return;
    const s = paintSkyInstrument(model.look);
    c.width = s.r.w; c.height = s.r.h;
    c.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(s.r.data), s.r.w, s.r.h), 0, 0);
  }, [model.look]);

  const read = () => {
    if (!target || !near) return setSaid(target ? `${target.name} is not in the ring yet.` : "");
    if (tonight.some((l) => l.id === target.id)) return setSaid("You have written that one down tonight. Try another.");
    const v = target.at, line = `${target.name}: ${reading(model.look, altitude(v))}, in the ${compass(azimuth(v))}`;
    void audio?.sound(machineSound("craft-win", 0), "factory-craft-win");
    const pole = target.id === "Alp UMi" && setting.lat > 0 && apart(v, [Math.cos(setting.lat * RAD), 0, Math.sin(setting.lat * RAD)]) < 5;
    const notable = target.id === "comet" ? "comet sighting"
      : target.id === "guest" ? "guest star discovery"
      : target.id === "moon" && moment.moon.eclipse > 0 ? "lunar eclipse timing"
      : lens && target.id === "jupiter" ? "Jovian moons logged"
      : lens && target.id === "saturn" ? "Saturn's rings sketched"
      : lens && target.id === "venus" ? "phases of Venus verified"
      : lens && target.id === "sun" && spotsOn(moment) > 0 ? "sunspot transit recorded"
      : pole ? "latitude fixed by pole star" : undefined;
    runtime.command({ type: "observe", targetId: target.id, name: target.name, line, notable });
    const fb = e.craftFeedback;
    setFeedback(fb ? `${fb.text} (${fb.payoff})` : `Logged ${line}`);
    setSaid(pole ? `${line}. This star stands so near the pole that its height is almost your distance north of the equator.` : target.id === "moon" && moment.moon.eclipse > 0 ? `${line}. The Earth's shadow is on it: write down the hour as well.` : target.id === "moon" ? `${line}. ${phaseName(moment.moon.age)}.` : `${line}.`);
    setTick((n) => n + 1);
  };
  const compileTable = () => {
    runtime.command({ type: "observe", targetId: STAR_TABLE, name: "Star table", line: `Star table compiled from ${fresh.length} sightings`, compile: true });
    void audio?.sound(machineSound("craft-win", 0), "factory-craft-win");
    const fb = e.craftFeedback;
    setFeedback(fb ? `${fb.text} (${fb.payoff})` : "Compiled star table.");
    setTick((n) => n + 1);
  };
  const waitForDusk = () => {
    const tod = clock % 86400;
    const targetSec = 21 * 3600;
    const delta = tod < targetSec ? targetSec - tod : 86400 - tod + targetSec;
    runtime.command({ type: "wait", seconds: Math.max(1800, delta) });
    setSaid("It is dark now.");
    setTick((n) => n + 1);
  };
  useEffect(() => {
    const keys: Record<string, string> = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
    const down = (ev: KeyboardEvent) => {
      if (keys[ev.key]) held.current.add(keys[ev.key]);
      else if (ev.key === "Escape") onClose();
      else if (ev.key === "Enter" && !ev.repeat) read();
      else return;
      ev.preventDefault(); ev.stopPropagation();
    }, up = (ev: KeyboardEvent) => { if (keys[ev.key]) held.current.delete(keys[ev.key]); };
    window.addEventListener("keydown", down, true); window.addEventListener("keyup", up, true);
    return () => { window.removeEventListener("keydown", down, true); window.removeEventListener("keyup", up, true); };
  });
  const drag = useRef<{ x: number; y: number; f: Facing }>(undefined);
  const day = altitude(moment.sun) > -1;
  const hint = !target ? cover === "covered" ? `${weather.label}. The sky is hidden, and there is nothing to measure until it clears.` : day ? "The Sun is too low to measure and the stars are not out." : "Nothing bright enough stands high enough just now."
    : near ? lens ? throughLens(target.id, moment, setting.year) : `${target.name} is in the ring. Read its height off the instrument.`
    : `Turn ${Math.abs(off.turn) > RING * 0.6 ? off.turn > 0 ? "right" : "left" : ""}${Math.abs(off.turn) > RING * 0.6 && Math.abs(off.rise) > RING * 0.6 ? " and " : ""}${Math.abs(off.rise) > RING * 0.6 ? off.rise > 0 ? "up" : "down" : ""} to bring ${target.name.replace(/^The /, "the ")} into the ring.`;
  const arrow = (id: string, label: string, face: string) => <button aria-label={label} onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); held.current.add(id); }} onPointerUp={() => held.current.delete(id)} onPointerCancel={() => held.current.delete(id)}>{face}</button>;
  return (
    <div className={`fm-panel fm-observatory is-${model.look}`} data-tick={tick}>
      <div className="fm-header"><span>{model.name}</span><b>{nightLabel(moment.date, seasonAt(setting.season, clock))} · {timeLabel(clock)} · {savedLog.filter((l) => l.id !== STAR_TABLE).length} logged</b></div>
      <div className="observatory-sky">
        <canvas ref={sky} width={300} height={170} aria-hidden="true"
          onPointerDown={(ev) => { ev.currentTarget.setPointerCapture(ev.pointerId); drag.current = { x: ev.clientX, y: ev.clientY, f: facing.current }; }}
          onPointerMove={(ev) => { const d = drag.current; if (!d) return; const per = d.f.fov / ev.currentTarget.clientHeight; facing.current = { ...d.f, az: (d.f.az - ((ev.clientX - d.x) * per) / Math.max(0.25, Math.cos(d.f.alt * RAD)) + 720) % 360, alt: clamp(d.f.alt + (ev.clientY - d.y) * per, 4, 86) }; }}
          onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }} />
        <div className="observatory-side">
          <canvas className="observatory-tool" hidden={lens && near} aria-hidden="true" />
          <canvas ref={glass} width={72} height={72} hidden={!lens || !near} aria-hidden="true" />
        </div>
      </div>
      <p className="fm-status" aria-live="polite">{hint}{said && <><br /><b>{said}</b></>}</p>
      <div className="fm-controls observatory-targets">
        {targets.map((t) => <button key={t.id} data-active={t.id === target?.id || undefined} onClick={() => { setAimAt(t.id); setSaid(""); }}>{t.name}{tonight.some((l) => l.id === t.id) ? " ✓" : ""}</button>)}
      </div>
      <div className="fm-controls">
        {target ? <>{arrow("left", "Turn left", "←")}{arrow("up", "Tip up", "↑")}{arrow("down", "Tip down", "↓")}{arrow("right", "Turn right", "→")}
          <button className="fm-primary" data-ready={near || undefined} onClick={read}>Write down its height</button></>
          : <button onClick={() => { runtime.command({ type: "wait", seconds: 3600 }); setTick((n) => n + 1); }}>Wait an hour</button>}
        {day && <button onClick={waitForDusk}>Wait until dark (21:00)</button>}
        {fresh.length >= 2 && <button className="fm-primary" data-ready="yes" onClick={compileTable}>Compile &amp; publish star table</button>}
      </div>
      {feedback && <div className="fm-feedback" data-ok="yes" role="status"><b>★ {feedback}</b></div>}
      {savedLog.length > 0 && (
        <ol className="observatory-log" aria-label={`Observatory register, ${world.year}`}>
          {savedLog.slice(-6).map((l, idx) => <li key={`${l.day}-${l.id}-${idx}`}>{l.line}{l.notable ? ` — ${l.notable}` : ""}</li>)}
        </ol>
      )}
    </div>
  );
}
