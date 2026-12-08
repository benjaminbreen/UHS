import catalog from "../content/graphics/trains.generated.json" with { type: "json" };
import type { WorldSetting } from "../content/geography/types";
import { tramStyle, type TramKey, type TramProfile } from "../content/settlements/streets/trams";
import type { Lane } from "../world/v3/types";
import type { Point } from "./types";

export type TramPart = {
  kind: "tram";
  length: number;
  topLength: number;
  height: number;
  width: number;
  sideHeight: number;
  topHeight: number;
  electric: boolean;
};

const tramCatalog = ((catalog as unknown as { trams?: Record<string, TramPart> }).trams ?? {}) as Record<string, TramPart>;

export function tramPart(key: TramKey): TramPart {
  return tramCatalog[key] ?? {
    kind: "tram",
    length: 92,
    topLength: 57,
    height: 54,
    width: 24,
    sideHeight: 61,
    topHeight: 95,
    electric: true,
  };
}

/** One straight continuous streetcar corridor extracted from `plan.lanes`. */
export interface TramCorridor {
  id: string;
  axis: "x" | "y";
  /** Cell coordinate of the north or west kerb (`at === 0`). */
  edge: number;
  span: number;
  /** First and last cell along the corridor's `axis`. */
  lo: number;
  hi: number;
  drive: "left" | "right";
  /** Along-axis cell coordinates where trams pause to board passengers. */
  stops: number[];
}

export interface TramCar {
  id: number;
  corridor: TramCorridor;
  key: TramKey;
  /** 1 = east/south, -1 = west/north. */
  dir: 1 | -1;
  /** Position of the streetcar's center along `corridor.axis`, in cells. */
  along: number;
  /** Center of its track across the street, in cells (`edge + span/2 ± 14/16`). */
  across: number;
  /** Center cell coordinates (same frame as `TrafficCar`). */
  x: number;
  y: number;
  /** Current speed in cells/sec, and clear-track cruise speed. */
  speed: number;
  cruise: number;
  /** Remaining boarding dwell time at a stop, seconds. */
  dwell: number;
  /** Last stop coordinate where this car dwelled, so it does not re-stop immediately. */
  lastStop: number;
  /** Cumulative distance rolled (pixels), for wheel-frame animation. */
  rolled: number;
  /** Seconds standing behind an obstacle. */
  stuck: number;
  bellAt: number;
}

export interface TramPerson {
  id: string;
  x: number;
  y: number;
  player?: boolean;
}

export type TramEvent =
  | { kind: "depart" | "warn" | "brake"; x: number; y: number }
  | {
      kind: "hit";
      x: number;
      y: number;
      targetId: string;
      player: boolean;
      speed: number;
      pushX: number;
      pushY: number;
    };

const key = (x: number, y: number) => `${x},${y}`;
const TRACK_OFFSET = 14 / 16; // Matches `tramRail` in carriageway.ts (±14px from street centre).

/** Track centre coordinate (in cells) for a streetcar running `dir` on `corridor`. */
export function tramTrackCell(corridor: Pick<TramCorridor, "axis" | "edge" | "span" | "drive">, dir: 1 | -1) {
  // Right-hand streets put eastbound on the south (+14px) track and northbound on the east (+14px) track.
  const far = (corridor.axis === "x" ? dir > 0 : dir < 0) === (corridor.drive === "right");
  return corridor.edge + corridor.span / 2 + (far ? TRACK_OFFSET : -TRACK_OFFSET);
}

/** Extract continuous E–W and N–S tram corridors from a settlement's `plan.lanes`. */
export function tramCorridors(lanes: Map<string, Lane>): TramCorridor[] {
  type Bucket = {
    axis: "x" | "y";
    edge: number;
    span: number;
    drive: "left" | "right";
    alongs: Set<number>;
    junctions: Set<number>;
  };
  const buckets = new Map<string, Bucket>();
  const add = (axis: "x" | "y", edge: number, span: number, drive: "left" | "right", along: number, junc: boolean) => {
    const id = `${axis}:${edge}:${span}`;
    let b = buckets.get(id);
    if (!b) {
      b = { axis, edge, span, drive, alongs: new Set(), junctions: new Set() };
      buckets.set(id, b);
    }
    b.alongs.add(along);
    if (junc) b.junctions.add(along);
  };

  for (const [k, lane] of lanes) {
    if (!lane.tram && !lane.tramCross) continue;
    const [x, y] = k.split(",").map(Number);
    if (lane.tram) {
      const edge = (lane.axis === "x" ? y : x) - lane.at;
      const along = lane.axis === "x" ? x : y;
      add(lane.axis, edge, lane.span, lane.marks.drive, along, !!lane.junction);
    }
    if (lane.tramCross) {
      const crossAxis: "x" | "y" = lane.axis === "x" ? "y" : "x";
      const edge = (crossAxis === "x" ? y : x) - lane.tramCross.at;
      const along = crossAxis === "x" ? x : y;
      add(crossAxis, edge, lane.tramCross.span, lane.marks.drive, along, true);
    }
  }

  const out: TramCorridor[] = [];
  for (const b of buckets.values()) {
    const sorted = [...b.alongs].sort((a, c) => a - c);
    if (sorted.length < 24) continue;
    // Split into continuous runs, bridging 1-cell micro-gaps.
    let start = sorted[0], prev = sorted[0];
    const runs: [number, number][] = [];
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] > prev + 2) {
        if (prev - start >= 23) runs.push([start, prev]);
        start = sorted[i];
      }
      prev = sorted[i];
    }
    if (prev - start >= 23) runs.push([start, prev]);

    for (const [lo, hi] of runs) {
      // Pick well-spaced passenger stops short of major crossings (or every ~30 cells).
      const stops: number[] = [];
      let last = lo + 4;
      for (let v = lo + 10; v <= hi - 10; v++) {
        if (b.junctions.has(v) && !b.junctions.has(v - 1) && v - last >= 22) {
          stops.push(v - 4);
          last = v;
        }
      }
      if (!stops.length && hi - lo >= 26) {
        for (let v = lo + 14; v <= hi - 14; v += 28) stops.push(v);
      }
      out.push({
        id: `${b.axis}:${b.edge}:${lo}`,
        axis: b.axis,
        edge: b.edge,
        span: b.span,
        lo,
        hi,
        drive: b.drive,
        stops,
      });
    }
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

function cruiseFor(keyName: TramKey) {
  if (keyName.startsWith("horse")) return 2.5;
  if (keyName.startsWith("pcc") || keyName.startsWith("lrv")) return 4.6;
  return 3.9;
}

/** Deterministic initial streetcar placement along every corridor, shared by
 * live simulation and offline town-sheet rendering. */
export function initialTrams(corridors: TramCorridor[], profile: TramProfile): TramCar[] {
  const cars: TramCar[] = [];
  let serial = 0;
  for (const [ci, c] of corridors.entries()) {
    const len = c.hi - c.lo;
    const perDir = len >= 145 ? 2 : 1;
    for (const dir of [1, -1] as const) {
      const across = tramTrackCell(c, dir);
      for (let i = 0; i < perDir; i++) {
        // Stagger opposite directions and parallel avenues so streets feel lively without clutter.
        const frac = (i + (dir > 0 ? 0.34 : 0.72) + ((ci * 0.23) % 0.22)) / perDir;
        const along = c.lo + 8 + (frac % 1) * Math.max(4, len - 16);
        const keyName = profile.fleet[(serial + ci) % profile.fleet.length]!;
        const cruise = cruiseFor(keyName);
        cars.push({
          id: ++serial,
          corridor: c,
          key: keyName,
          dir,
          along,
          across,
          x: c.axis === "x" ? along : across,
          y: c.axis === "x" ? across : along,
          speed: cruise * 0.85,
          cruise,
          dwell: 0,
          lastStop: -1e9,
          rolled: ((serial * 37) % 100),
          stuck: 0,
          bellAt: -10,
        });
      }
    }
  }
  return cars;
}

/** Real-time streetcar service running on a settlement's tram corridors. */
export class TramSim {
  readonly corridors: TramCorridor[];
  readonly profile: TramProfile;
  readonly cars: TramCar[];
  private cells = new Set<string>();
  private clock = 0;

  constructor(lanes: Map<string, Lane>, setting: Pick<WorldSetting, "lon" | "lat" | "year">) {
    this.corridors = tramCorridors(lanes);
    this.profile = tramStyle(setting);
    this.cars = initialTrams(this.corridors, this.profile);
    this.rebuildOccupancy();
  }

  occupied(x: number, y: number) {
    return this.cells.has(key(x, y));
  }

  /** Continuous distance-attenuated audio telemetry for the nearest active streetcar. */
  nearest(ear: Point) {
    let best = 0, pan = 0, speed = 0, approach = 0;
    for (const c of this.cars) {
      if (c.speed < 0.08) continue;
      const dx = c.x - ear.x, dy = c.y - ear.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= 30) continue;
      const near = Math.max(0, 1 - dist / 30);
      if (near <= best) continue;
      best = near;
      pan = Math.max(-1, Math.min(1, dx / 15));
      speed = Math.min(1, c.speed / Math.max(1, c.cruise));
      // Positive when moving toward the listener, negative when receding.
      const vx = c.corridor.axis === "x" ? c.dir : 0;
      const vy = c.corridor.axis === "y" ? c.dir : 0;
      approach = dist > 0.2 ? -(dx * vx + dy * vy) / dist : 0;
    }
    return {
      tram: best,
      tramPan: pan,
      tramSpeed: speed,
      tramElectric: this.profile.electric,
      tramApproach: approach,
    };
  }

  step(
    dt: number,
    opts: { obstacle?: (x: number, y: number) => boolean; people?: TramPerson[]; near?: Point },
  ): TramEvent[] {
    const stepDt = Math.min(0.1, Math.max(0, dt));
    this.clock += stepDt;
    const events: TramEvent[] = [];

    for (const c of this.cars) {
      const part = tramPart(c.key);
      const half = (c.corridor.axis === "x" ? part.length : part.topLength) / 32;
      // Dwell at passenger stop, then clang bell on departure.
      if (c.dwell > 0) {
        c.speed = 0;
        c.dwell -= stepDt;
        if (c.dwell <= 0) {
          c.dwell = 0;
          if (this.clock - c.bellAt > 2) {
            c.bellAt = this.clock;
            events.push({ kind: "depart", x: c.x, y: c.y });
          }
        }
        continue;
      }

      // Check for pedestrians or player on the track ahead: warn early, brake firmly, or strike if too close to stop.
      let personGap = Infinity;
      let closestPerson: TramPerson | undefined;
      for (const person of opts.people ?? []) {
        const pAlong = c.corridor.axis === "x" ? person.x + 0.5 : person.y + 0.5;
        const pAcross = c.corridor.axis === "x" ? person.y + 0.5 : person.x + 0.5;
        if (Math.abs(pAcross - c.across) > 0.95) continue;
        const gap = (pAlong - c.along) * c.dir - half;
        if (gap >= -0.6 && gap < 6.2 && gap < personGap) {
          personGap = gap;
          closestPerson = person;
        }
      }

      if (closestPerson && personGap < 1.05 && c.speed >= 1.6) {
        // Stepped in front too close to stop: strike and slam emergency brakes.
        const pAcross = c.corridor.axis === "x" ? closestPerson.y + 0.5 : closestPerson.x + 0.5;
        const side = pAcross >= c.across ? 1 : -1;
        const pushX = c.corridor.axis === "x" ? 0 : side;
        const pushY = c.corridor.axis === "x" ? side : 0;
        events.push({
          kind: "hit",
          x: c.x,
          y: c.y,
          targetId: closestPerson.id,
          player: !!closestPerson.player,
          speed: c.speed,
          pushX,
          pushY,
        });
        c.speed = 0;
        c.dwell = 2.6;
        c.bellAt = this.clock;
        continue;
      }

      let blocked = false;
      let urgentBrake = false;
      if (closestPerson && personGap < 5.8) {
        if (this.clock - c.bellAt > 2.2) {
          c.bellAt = this.clock;
          events.push({ kind: "warn", x: c.x, y: c.y });
        }
        if (personGap < 3.4) {
          blocked = true;
          urgentBrake = c.speed > 2.2 && personGap < 2.4;
        }
      }

      const aheadDist = half + 2.4;
      for (let d = half + 0.6; !blocked && d <= aheadDist; d += 0.6) {
        const probeAlong = c.along + c.dir * d;
        const px = c.corridor.axis === "x" ? probeAlong : c.across;
        const py = c.corridor.axis === "x" ? c.across : probeAlong;
        if (opts.obstacle?.(Math.floor(px), Math.floor(py))) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        for (const o of this.cars) {
          if (o === c) continue;
          const op = tramPart(o.key);
          const oh = (o.corridor.axis === "x" ? op.length : op.topLength) / 32;
          if (o.corridor === c.corridor && o.dir === c.dir) {
            const gap = (o.along - c.along) * c.dir - (half + oh);
            if (gap > -0.5 && gap < 3.5) {
              blocked = true;
              break;
            }
          } else if (o.corridor.axis !== c.corridor.axis) {
            // Yield to a crossing streetcar occupying a 90-degree diamond intersection ahead.
            const leadX = c.corridor.axis === "x" ? c.along + c.dir * (half + 1.8) : c.across;
            const leadY = c.corridor.axis === "x" ? c.across : c.along + c.dir * (half + 1.8);
            const dx = Math.abs(leadX - o.x);
            const dy = Math.abs(leadY - o.y);
            if (dx < (o.corridor.axis === "x" ? oh + 1.1 : 1.4) && dy < (o.corridor.axis === "y" ? oh + 1.1 : 1.4)) {
              blocked = true;
              break;
            }
          }
        }
      }

      // Check whether approaching a scheduled boarding stop.
      let targetSpeed = blocked ? 0 : closestPerson && personGap < 5.8 ? Math.min(c.cruise * 0.45, 1.8) : c.cruise;
      let stopNow: number | undefined;
      if (!blocked) {
        for (const s of c.corridor.stops) {
          if (Math.abs(s - c.lastStop) < 1) continue;
          const dist = (s - c.along) * c.dir;
          if (dist >= 0 && dist < 5.5) {
            targetSpeed = Math.min(targetSpeed, Math.max(0.55, (dist / 5.5) * c.cruise));
            if (dist < 0.35) stopNow = s;
          }
        }
      }

      if (urgentBrake && c.stuck === 0) events.push({ kind: "brake", x: c.x, y: c.y });

      if (stopNow !== undefined) {
        c.along = stopNow;
        c.speed = 0;
        c.dwell = 4.2;
        c.lastStop = stopNow;
      } else {
        const accel = targetSpeed > c.speed ? 2.1 : urgentBrake ? 5.6 : 3.8;
        c.speed += Math.sign(targetSpeed - c.speed) * Math.min(Math.abs(targetSpeed - c.speed), accel * stepDt);
        const move = c.speed * stepDt;
        c.along += c.dir * move;
        c.rolled += move * 16;
      }

      if (blocked) {
        c.stuck += stepDt;
        if (c.stuck > 0.45 && this.clock - c.bellAt > 3.2) {
          c.bellAt = this.clock;
          events.push({ kind: "warn", x: c.x, y: c.y });
        }
      } else {
        c.stuck = 0;
      }

      // Wrap off-screen at the corridor ends for continuous service.
      if (c.dir > 0 && c.along > c.corridor.hi + 6) {
        c.along = c.corridor.lo - 5;
        c.lastStop = -1e9;
      } else if (c.dir < 0 && c.along < c.corridor.lo - 6) {
        c.along = c.corridor.hi + 5;
        c.lastStop = -1e9;
      }

      c.x = c.corridor.axis === "x" ? c.along : c.across;
      c.y = c.corridor.axis === "x" ? c.across : c.along;
    }

    this.rebuildOccupancy();
    return events;
  }

  private rebuildOccupancy() {
    this.cells.clear();
    for (const c of this.cars) {
      const part = tramPart(c.key);
      const half = Math.max(1.4, (c.corridor.axis === "x" ? part.length : part.topLength) / 32 - 0.3);
      if (c.corridor.axis === "x") {
        const y0 = Math.floor(c.across - 0.55), y1 = Math.floor(c.across + 0.55);
        for (let x = Math.floor(c.along - half); x <= Math.floor(c.along + half); x++)
          for (let y = y0; y <= y1; y++) this.cells.add(key(x, y));
      } else {
        const x0 = Math.floor(c.across - 0.55), x1 = Math.floor(c.across + 0.55);
        for (let y = Math.floor(c.along - half); y <= Math.floor(c.along + half); y++)
          for (let x = x0; x <= x1; x++) this.cells.add(key(x, y));
      }
    }
  }
}
