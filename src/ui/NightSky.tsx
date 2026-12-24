import { useEffect, useMemo, useRef, useState } from "react";
import { traditionsFor, type Named, type SkyEvidence, type SkyTradition } from "../content/sky";
import { altitude, apart, apply, azimuth, type Vec } from "../core/sky/ephemeris";
import { compass, coverOf, faintest, nightLabel, outline, phaseName, skyAt, STARS, starAt, type Moment, type SkyCover } from "../core/sky/moment";
import { seasonAt } from "../core/livelihood";
import type { Weather } from "../core/weather";
import type { WorldSetting } from "../content/geography/types";
import type { Runtime } from "../runtime/session";
import { NightPainter, type Facing, type Sight } from "../render/sky/night";
import { EVIDENCE, EVIDENCE_SAYS } from "./evidence";
import { calm } from "./motion";
import { useSkyline } from "./skyline";
import { timeLabel } from "./components";
import "./night-sky.css";

const HOUR = 3600;
// A phone held upright sees a narrow strip, half of it under the card.
const narrow = () => window.innerWidth < 720;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
type About = Named & { evidence?: SkyEvidence; facts: string[] };
type Item = { id: string; name: string; at: Vec; facts: string[] };

/** The everyday name beside a local one that does not already say it. */
const plainOf = (i: Item) => { const plain = i.id === "guest" ? "new star" : upper(i.id); return i.name.toLowerCase().includes(plain.toLowerCase()) ? undefined : plain; };
const facing = (v: Vec) => `${Math.round(altitude(v))}° up in the ${compass(azimuth(v))}`;
/** The pole the sky turns about here, and the nearest star that could mark it. */
function stillPoint(m: Moment, lat: number) {
  const up: Vec = lat >= 0 ? [Math.cos((lat * Math.PI) / 180), 0, Math.sin((lat * Math.PI) / 180)] : [-Math.cos((lat * Math.PI) / 180), 0, -Math.sin((lat * Math.PI) / 180)];
  let best: { key: string; far: number } | undefined;
  for (const s of STARS) {
    if (s.mag > 3.7) break;
    const far = apart(apply(m.stars, starAt(s, m.year)), up);
    if (far < 14 && (!best || far < best.far - 0.5)) best = { key: s.key, far };
  }
  return { at: up, star: best };
}
function moonFacts(m: Moment) {
  const e = m.moon.eclipse;
  return [
    e >= 1 ? "Total eclipse: the Moon is wholly inside the Earth's shadow." : e > 0 ? `Eclipse: the Earth's shadow covers ${Math.round(Math.min(1, e) * 100)}% of it.` : m.moon.dusky > 0.5 ? "It looks a little smoky: it is in the edge of the Earth's shadow." : "",
    e > 0 ? "" : `${phaseName(m.moon.age)}, ${Math.round(m.moon.lit * 100)}% lit.`,
  ].filter(Boolean);
}
/** The part of the sky with most in it for these watchers: their figures, dark ones above all, and the planets. */
function richest(m: Moment, t: SkyTradition, items: Item[], year: number): Facing {
  const reach = narrow() ? 26 : 44;
  const worth: { v: Vec; n: number }[] = items.map((i) => ({ v: i.at, n: i.id === "moon" ? 1 : 1.5 }));
  for (const f of t.figures) {
    if ((f.from !== undefined && year < f.from) || (f.until !== undefined && year >= f.until)) continue;
    const at = outline(f.lines).flat().map((j) => apply(m.stars, j.star ? starAt(j.star, m.year) : j.at!)), sum = at.reduce<Vec>((a, v) => [a[0] + v[0], a[1] + v[1], a[2] + v[2]], [0, 0, 0]), n = Math.hypot(...sum) || 1, v: Vec = [sum[0] / n, sum[1] / n, sum[2] / n];
    if (altitude(v) > 8) worth.push({ v, n: f.dark ? 3 : 1 });
  }
  let best = { az: 180, alt: 38, score: -1 };
  for (const alt of [36, 46, 58]) for (let az = 0; az < 360; az += 15) {
    const e = (alt * Math.PI) / 180, a = (az * Math.PI) / 180, eye: Vec = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
    const score = worth.reduce((s, w) => s + w.n * Math.max(0, 1 - (apart(eye, w.v) / reach) ** 2), 0) - (alt - 36) / 60;
    if (score > best.score) best = { az, alt, score };
  }
  return { az: best.az, alt: best.alt - (narrow() ? 14 : 0), fov: narrow() ? 104 : 78 };
}
/** What is worth looking at now, rarest first. */
function tonight(m: Moment, t: SkyTradition, limit: number, cover: SkyCover): Item[] {
  if (cover === "covered") return [];
  const called = (id: keyof SkyTradition["wanderers"], fallback: string) => t.wanderers[id]?.name ?? fallback, up = (v: Vec) => altitude(v) > 2, out: Item[] = [];
  if (m.comet && up(m.comet.at) && m.comet.magnitude < limit) out.push({ id: "comet", name: called("comet", "Comet"), at: m.comet.at, facts: [`${m.comet.name}. ${m.comet.note}`] });
  if (m.guest && up(m.guest.at) && m.guest.magnitude < limit) out.push({ id: "guest", name: called("guest", "A new star"), at: m.guest.at, facts: [m.guest.note] });
  if (up(m.moon.at)) out.push({ id: "moon", name: called("moon", "Moon"), at: m.moon.at, facts: moonFacts(m) });
  const lit = m.planets.filter((p) => up(p.at) && p.magnitude < Math.min(limit, 2.5)).sort((a, b) => a.magnitude - b.magnitude);
  for (const p of lit) {
    const near = lit.find((o) => o !== p && apart(o.at, p.at) < 4);
    out.push({ id: p.id, name: called(p.id, upper(p.id)), at: p.at, facts: [near ? `Only ${apart(near.at, p.at).toFixed(1)}° from ${called(near.id, upper(near.id))} tonight.` : "", t.wanderers[p.id]?.name && t.wanderers[p.id]!.name !== upper(p.id) ? `The planet ${upper(p.id)}.` : "A planet: it moves among the stars from week to week."].filter(Boolean) });
  }
  return out;
}

export function NightSky({ runtime, clock, weather, onClose }: { runtime: Runtime; clock: number; weather: Weather; onClose: () => void }) {
  const e = runtime.engine, setting = e.world.pack.setting as WorldSetting, player = e.state.player;
  const traditions = useMemo(() => traditionsFor(setting, player.role), [setting, player.role]);
  const [which, setWhich] = useState(0), [picked, setPicked] = useState<string>(), [hover, setHover] = useState<string>();
  const t = traditions[Math.min(which, traditions.length - 1)];
  const cover = coverOf(weather), sea = !!e.state.voyage, skyline = useSkyline(runtime);
  const plot = e.state.plot, omen = plot?.id === "comet" && !plot.ended ? (/west/.test(plot.words.side ?? "") ? "west" as const : "east" as const) : undefined;
  // The clock shown trails the game's while an hour is watched through.
  const [shown, setShown] = useState(clock);
  const moment = useMemo(() => skyAt(setting, shown, omen), [setting, shown, omen]);
  const limit = faintest(moment, setting), items = useMemo(() => tonight(moment, t, limit, cover), [moment, t, limit, cover]);
  const pole = useMemo(() => stillPoint(moment, setting.lat), [moment, setting.lat]);

  const canvas = useRef<HTMLCanvasElement>(null), words = useRef<HTMLCanvasElement>(null), painter = useRef<NightPainter>(null);
  const view = useRef<Facing>({ az: 180, alt: 34, fov: narrow() ? 104 : 78 }), aim = useRef<Facing>(undefined);
  const names = useMemo(() => new Map(items.map((i) => [i.id, i.name])), [items]);
  const scene = useRef({ moment, t, cover, picked, hover, skyline, names });
  scene.current = { moment, t, cover, picked, hover, skyline, names };
  const seed = useMemo(() => [...e.state.manifest.seed].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0, [e]);

  const turnTo = (v: Vec) => { aim.current = { ...view.current, az: azimuth(v), alt: clamp(altitude(v) - (narrow() ? 20 : 6), 12, 80) }; if (calm()) { view.current = aim.current; aim.current = undefined; } };
  useEffect(() => {
    const first = items.find((i) => i.id === "comet" || i.id === "guest" || (i.id === "moon" && moment.moon.eclipse > 0)) ;
    view.current = first ? { ...view.current, az: azimuth(first.at), alt: clamp(altitude(first.at) - (narrow() ? 20 : 4), narrow() ? 14 : 26, 62) } : richest(moment, t, items, setting.year);
    // Only where the view first opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (shown === clock) return;
    if (calm() || Math.abs(clock - shown) > 3 * HOUR || clock < shown) return setShown(clock);
    const from = shown, start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const k = Math.min(1, (now - start) / 1500);
      setShown(k < 1 ? from + (clock - from) * k * k * (3 - 2 * k) : clock);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
    // `shown` is what this moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clock]);

  useEffect(() => {
    const el = canvas.current!, top = words.current!, p = (painter.current = new NightPainter(el));
    let frame = 0, last = 0, scale = 3;
    const size = () => {
      const { clientWidth: w, clientHeight: h } = el.parentElement!;
      scale = clamp(Math.round(Math.min(w, h) / 280), 2, 5);
      el.width = Math.ceil(w / scale); el.height = Math.ceil(h / scale);
      el.style.width = `${el.width * scale}px`; el.style.height = `${el.height * scale}px`;
      const d = window.devicePixelRatio || 1;
      top.width = w * d; top.height = h * d; top.style.width = `${w}px`; top.style.height = `${h}px`;
      last = 0;
    };
    const watch = new ResizeObserver(size);
    watch.observe(el.parentElement!);
    size();
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const to = aim.current, v = view.current, still = calm();
      if (to) {
        const turn = ((to.az - v.az + 540) % 360) - 180;
        view.current = { az: (v.az + turn * 0.14 + 360) % 360, alt: v.alt + (to.alt - v.alt) * 0.14, fov: v.fov + (to.fov - v.fov) * 0.14 };
        if (Math.abs(turn) < 0.2 && Math.abs(to.alt - v.alt) < 0.2 && Math.abs(to.fov - v.fov) < 0.2) aim.current = undefined;
      }
      if (now - last < (to ? 15 : still ? 200 : 48)) return;
      last = now;
      const s = scene.current;
      p.paint({ moment: s.moment, setting, tradition: s.t, cover: s.cover, facing: view.current, skyline: s.skyline, sea, seed, chosen: s.hover ?? s.picked, time: still ? undefined : now });
      caption(top, p, scale, s.names, s.t, s.hover ?? s.picked);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); watch.disconnect(); };
  }, [setting, sea, seed]);

  const drag = useRef<{ x: number; y: number; far: number; from: Facing; pinch?: number }>(undefined), fingers = useRef(new Map<number, { x: number; y: number }>());
  const nearest = (cx: number, cy: number): Sight | undefined => {
    const p = painter.current, box = canvas.current?.getBoundingClientRect();
    if (!p || !box) return undefined;
    const k = p.w / box.width, x = (cx - box.left) * k, y = (cy - box.top) * k, far = (s: Sight) => Math.hypot(s.x - x, s.y - y) - (s.kind === "figure" ? 0 : s.kind === "star" ? 2 : 6);
    const best = [...p.sights].sort((a, b) => far(a) - far(b))[0];
    return best && far(best) < (best.kind === "figure" ? 22 : 8) ? best : undefined;
  };
  const spread = () => { const [a, b] = [...fingers.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : undefined; };
  const zoom = (by: number) => { aim.current = undefined; view.current = { ...view.current, fov: clamp(view.current.fov * by, 24, 110) }; };
  const watchHour = () => { if (shown === clock) runtime.command({ type: "wait", seconds: HOUR }); };

  useEffect(() => {
    const down = (ev: KeyboardEvent) => {
      const v = view.current, step = v.fov / 8;
      if (ev.key === "Escape") onClose();
      else if (ev.key === "ArrowLeft") aim.current = { ...(aim.current ?? v), az: ((aim.current ?? v).az - step + 360) % 360 };
      else if (ev.key === "ArrowRight") aim.current = { ...(aim.current ?? v), az: ((aim.current ?? v).az + step) % 360 };
      else if (ev.key === "ArrowUp") aim.current = { ...(aim.current ?? v), alt: clamp((aim.current ?? v).alt + step, 5, 89) };
      else if (ev.key === "ArrowDown") aim.current = { ...(aim.current ?? v), alt: clamp((aim.current ?? v).alt - step, 5, 89) };
      else if (ev.key === "+" || ev.key === "=") zoom(0.85);
      else if (ev.key === "-") zoom(1 / 0.85);
      else if (ev.key.toLowerCase() === "h") { if (!ev.repeat) watchHour(); }
      else return;
      ev.preventDefault(); ev.stopPropagation();
    };
    window.addEventListener("keydown", down, true);
    return () => window.removeEventListener("keydown", down, true);
  });

  const about = ((): About | undefined => {
    const id = picked;
    if (!id) return undefined;
    if (id === "pole") {
      const star = pole.star, name = star && (t.stars[star.key]?.name ?? traditions.at(-1)!.stars[star.key]?.name);
      return { name: "The still point", facts: [`Everything else turns about this spot, ${Math.round(altitude(pole.at))}° above the ${setting.lat >= 0 ? "northern" : "southern"} horizon.`, star ? `The nearest fair-sized star is ${name ?? "a faint one"}, ${star.far.toFixed(star.far < 2 ? 1 : 0)}° away.` : "No fair-sized star stands near it in these centuries.", "It creeps round a circle that takes about 26,000 years, so different ages have different pole stars."] };
    }
    const item = items.find((i) => i.id === id);
    if (item) return { ...t.wanderers[id as "moon"], name: item.name, facts: [...item.facts, `${facing(item.at)}.`] };
    const fig = t.figures.find((f) => f.id === id);
    if (fig) return { ...fig, evidence: fig.evidence ?? t.evidence, facts: [] };
    const star = Object.entries(t.stars).find(([, s]) => s.name === id);
    const modern = star && traditions.at(-1)!.stars[star[0]]?.name;
    return star && { ...star[1], facts: [modern && modern !== star[1].name ? `Today it is called ${modern}.` : ""].filter(Boolean) };
  })();
  const sun = altitude(moment.sun);
  const plight = cover === "covered" ? `${weather.label} hides the stars tonight.` : sun > -1 ? `The Sun is still up at this hour. In ${seasonAt(setting.season, shown)} this far ${setting.lat >= 0 ? "north" : "south"} it sets late.`
    : sun > -9 ? "The sky is still too light for all but the brightest stars." : limit < 3.6 && setting.year > 1880 ? "Street lamps drown out all but the brightest stars." : moment.moon.lit > 0.75 && altitude(moment.moon.at) > 8 && moment.moon.eclipse < 0.8 ? "Moonlight drowns out the faint stars." : cover === "patchy" ? "Clouds come and go." : "";
  const shower = moment.meteors.name && cover !== "covered" && sun < -9 ? (moment.meteors.rate > 1000 ? "Stars are falling like snow. Nobody alive has seen anything like it." : `Shooting stars tonight: the ${moment.meteors.name}.`) : "";

  return (
    <div className="night" role="dialog" aria-modal="true" data-modal="true" aria-label="Night sky">
      <div className="night-view"
        data-pointing={hover ? true : undefined}
        onPointerDown={(ev) => {
          ev.currentTarget.setPointerCapture(ev.pointerId);
          fingers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          aim.current = undefined;
          drag.current = { x: ev.clientX, y: ev.clientY, far: fingers.current.size > 1 ? 99 : 0, from: view.current, pinch: spread() };
        }}
        onPointerMove={(ev) => {
          const d = drag.current;
          if (!d) { if (ev.pointerType === "mouse") setHover(nearest(ev.clientX, ev.clientY)?.id); return; }
          fingers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
          const now = spread();
          if (d.pinch && now) { view.current = { ...view.current, fov: clamp(d.from.fov * (d.pinch / now), 24, 110) }; return; }
          const h = canvas.current!.clientHeight, per = d.from.fov / h, dx = ev.clientX - d.x, dy = ev.clientY - d.y;
          d.far = Math.max(d.far, Math.hypot(dx, dy));
          if (d.far > 5) view.current = { ...view.current, az: (d.from.az - (dx * per) / Math.max(0.25, Math.cos((d.from.alt * Math.PI) / 180)) + 720) % 360, alt: clamp(d.from.alt + dy * per, 5, 89) };
        }}
        onPointerUp={(ev) => {
          const d = drag.current;
          fingers.current.delete(ev.pointerId);
          if (fingers.current.size) return;
          drag.current = undefined;
          if (d && d.far <= 5) setPicked(nearest(ev.clientX, ev.clientY)?.id);
        }}
        onPointerCancel={() => { fingers.current.clear(); drag.current = undefined; }}
        onWheel={(ev) => zoom(Math.exp(ev.deltaY * 0.0012))}
      >
        <canvas ref={canvas} className="night-pixels" aria-hidden="true" />
        <canvas ref={words} className="night-words" aria-hidden="true" />
      </div>
      <header className="night-head">
        <h2>{nightLabel(moment.date, seasonAt(setting.season, shown))}</h2>
        <p>{setting.location} · {timeLabel(shown)}</p>
        {(plight || shower) && <p className="night-plight">{[shower, plight].filter(Boolean).join(" ")}</p>}
      </header>
      <button className="night-close" onClick={onClose} aria-label="Close the night sky">✕</button>
      <aside className="night-card" aria-live="polite">
        {about ? <>
          <h3>{about.name}{about.gloss && about.gloss !== about.name && <small>{about.gloss}</small>}</h3>
          {about.note && <p>{about.note}</p>}
          {about.facts.map((f) => <p key={f} className="night-fact">{f}</p>)}
          {about.evidence && <span className="night-evidence" title={EVIDENCE_SAYS[about.evidence]}>{EVIDENCE[about.evidence]}</span>}
          <button className="night-back" onClick={() => setPicked(undefined)}>Back to the whole sky</button>
        </> : <>
          <h3>{t.label}</h3>
          <p>{t.intro}</p>
          <span className="night-evidence" title={EVIDENCE_SAYS[t.evidence]}>{EVIDENCE[t.evidence]}</span>
        </>}
      </aside>
      <footer className="night-foot">
        <div className="night-up" role="group" aria-label="Up now">
          {items.map((i) => <button key={i.id} data-on={picked === i.id || undefined} onClick={() => { setPicked(i.id); turnTo(i.at); }}>{i.name}{plainOf(i) && <small>{plainOf(i)}</small>}</button>)}
          {cover !== "covered" && <button data-on={picked === "pole" || undefined} onClick={() => { setPicked("pole"); turnTo(pole.at); }}>Still point</button>}
        </div>
        <div className="night-tools">
          {traditions.length > 1 && <div className="night-whose" role="group" aria-label="Whose stars">
            {traditions.map((x, i) => <button key={x.id} aria-pressed={i === which} onClick={() => { setWhich(i); setPicked(undefined); }}>{x.label}</button>)}
          </div>}
          <button className="night-hour" onClick={watchHour} disabled={shown !== clock}>Watch for an hour <kbd>H</kbd></button>
        </div>
      </footer>
    </div>
  );
}

/** Names over the pixels, at full sharpness: what is chosen first, then the bright things, each only where there is room. */
function caption(el: HTMLCanvasElement, p: NightPainter, scale: number, names: Map<string, string>, t: SkyTradition, chosen?: string) {
  const g = el.getContext("2d")!, d = window.devicePixelRatio || 1, w = el.width / d, h = el.height / d, taken: [number, number, number, number][] = [];
  g.setTransform(d, 0, 0, d, 0, 0);
  g.clearRect(0, 0, w, h);
  g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  const rank = (s: Sight) => (s.id === chosen ? 0 : s.kind === "figure" ? 2 : s.kind === "star" ? 3 : 1);
  for (const s of [...p.sights].sort((a, b) => rank(a) - rank(b))) {
    const name = s.figure?.name ?? (s.kind === "star" ? s.id : names.get(s.id)), gloss = s.figure?.gloss ?? t.stars[s.star ?? ""]?.gloss;
    if (!name) continue;
    const on = s.id === chosen, small = s.kind !== "figure", x = s.x * scale, y = s.y * scale + (s.kind === "moon" ? 34 : small ? 16 : 0), meaning = (!small || on) && gloss !== name ? gloss : undefined;
    g.font = `${small ? 13 : 15}px "Pixelify Sans", "Silkscreen", monospace`;
    let wide = g.measureText(name).width / 2 + 5;
    if (meaning) { g.font = `14px "Atkinson Hyperlegible Next", "Atkinson Hyperlegible", sans-serif`; wide = Math.max(wide, g.measureText(meaning).width / 2 + 5); }
    const box: [number, number, number, number] = [x - wide, y - 9, x + wide, y + (meaning ? 25 : 9)];
    if (!on && taken.some((q) => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1])) continue;
    taken.push(box);
    g.strokeStyle = "#04030ccc"; g.lineWidth = 4;
    if (meaning) { g.strokeText(meaning, x, y + 16); g.fillStyle = on ? "#f0e6cf" : "#c9b88fd9"; g.fillText(meaning, x, y + 16); }
    g.font = `${small ? 13 : 15}px "Pixelify Sans", "Silkscreen", monospace`;
    g.strokeText(name, x, y);
    g.fillStyle = on ? "#fff4cc" : s.kind === "star" ? "#b9cbe8" : small ? "#fff4d8" : "#e8c27e"; g.fillText(name, x, y);
  }
  // The compass along the horizon.
  g.font = `13px "Pixelify Sans", "Silkscreen", monospace`;
  for (const c of p.points) { g.strokeStyle = "#04030c"; g.lineWidth = 4; g.strokeText(c.name, c.x * scale, c.y * scale); g.fillStyle = "#a7b6cc"; g.fillText(c.name, c.x * scale, c.y * scale); }
}
