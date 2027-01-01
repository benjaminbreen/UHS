import Dexie, { type EntityTable } from "dexie";
import { lifeOutline, localLife, lifeOutlineSchema, lifeStorySchema, personalMemory, type LifeOutline, type LifeStory } from "../narrator/life";
import { stateHash } from "../core/random";
import type { Engine } from "../core/engine";
import type { Actor } from "../core/types";
import type { Runtime } from "./session";

export type LifeRecord = { outline: LifeOutline; story?: LifeStory; temporary?: boolean };
type Scope = { map: string; seed: string; timeline: string };
type MovedOrigin = Scope & { incarnation: string };
type StoredLife = { key: string; playthrough: string; personKey: string; outline: LifeOutline; story?: LifeStory; requestId?: string; deadline?: number };
type Job = { personKey: string; storageKey: string; outline: LifeOutline; requestId: string; deadline: number; controller?: AbortController; settled?: boolean };
export interface LifeStore {
  get(key: string): Promise<StoredLife | undefined>;
  claim(candidate: StoredLife): Promise<{ won: boolean; entry: StoredLife }>;
  settle(key: string, story: LifeStory, base: StoredLife): Promise<StoredLife>;
  list(playthrough: string): Promise<StoredLife[]>;
  putIfUnsettled(entries: StoredLife[]): Promise<void>;
  close?(): void;
}

const DB_NAME = "uhs-lives", MAX_CONCURRENT = 2, TIMEOUT_MS = 30_000, BAD_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const newId = (): string => globalThis.crypto?.randomUUID?.() ??
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => ((c === "x" ? Math.random() * 16 : ((Math.random() * 16) & 3) | 8) | 0).toString(16));
const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown, max: number, min = 0) => (typeof v === "string" && v.trim().length >= min && v.trim().length <= max ? v.trim() : undefined);

const makeRecord = (outline: LifeOutline, story?: LifeStory, temporary?: boolean): LifeRecord =>
  Object.freeze({ outline, story, temporary });

const parseOutline = (value: unknown) => lifeOutlineSchema.safeParse(value).data;
function parseStory(value: unknown, remoteOnly = false) {
  const story = lifeStorySchema.safeParse(value).data;
  return remoteOnly && story?.local ? undefined : story;
}
function parseStored(v: unknown): StoredLife | undefined {
  if (!isObj(v)) return;
  const key = str(v.key, 512, 1), playthrough = str(v.playthrough, 128, 1), personKey = str(v.personKey, 360, 1), outline = parseOutline(v.outline);
  const story = v.story === undefined ? undefined : parseStory(v.story);
  if (!key || !playthrough || !personKey || !outline || (v.story !== undefined && !story)) return;
  const requestId = str(v.requestId, 128, 1), deadline = typeof v.deadline === "number" && Number.isFinite(v.deadline) ? v.deadline : undefined;
  return { key, playthrough, personKey, outline, ...(story ? { story } : {}), ...(requestId ? { requestId } : {}), ...(deadline !== undefined ? { deadline } : {}) };
}
function incarnationOf(actor: Actor): string {
  const o = actor.origin, a = actor.appearance, t: Record<string, unknown> = {};
  if (o) t.o = [o.profile, o.community, o.sex, o.nameKit, o.namePersonal, o.nameParentPersonal, o.nameFamilies];
  if (a) t.a = [a.faceSeed ?? "", a.lineage ?? "", a.skin, a.eyeColor ?? "", a.physique?.sex ?? "", a.head ?? "", a.jaw ?? ""];
  if (actor.figure) t.f = actor.figure.real;
  if (actor.underground?.person) t.u = actor.underground.person;
  if (actor.wayfarer?.until !== undefined) t.w = actor.wayfarer.until;
  return Object.keys(t).length ? stateHash(t) : "0";
}
/** `subject` is what the stories this person holds about the player are about; with one in hand, their own memories come before the setting. */
function buildRecall({ outline, story }: LifeRecord, question: string, subject = ""): string {
  const words = new Set(`${question} ${subject}`.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu));
  for (const common of ["made", "with", "over", "from", "into", "them", "they", "their", "that", "this", "what", "have", "were", "would", "your", "told"]) words.delete(common);
  const score = (s: string) => Array.from(words).filter(w => s.toLowerCase().includes(w)).length + (subject && personalMemory(s) ? 1 : 0);
  const memories = story?.paragraphs.flatMap(p => p.split(/(?<=[.!?])\s+/)) ?? [];
  const lines = [...new Set([...outline.events.slice(-1), ...outline.events, ...memories, outline.about])];
  if (words.size || subject) lines.sort((a, b) => score(b) - score(a));
  let recall = "";
  for (const line of lines) {
    if (line && !recall.includes(line) && recall.length + line.length < 900) recall += `${line} `;
  }
  return recall.trim();
}
function dexieStore(): LifeStore {
  const db = new Dexie(DB_NAME) as Dexie & { lives: EntityTable<StoredLife, "key"> };
  db.version(1).stores({ lives: "key, playthrough" });
  return {
    get: async (key) => parseStored(await db.lives.get(key)),
    claim: (c) => db.transaction("rw", db.lives, async () => {
      const hit = parseStored(await db.lives.get(c.key));
      if (hit) return { won: false, entry: hit };
      await db.lives.put(c);
      return { won: true, entry: c };
    }),
    settle: (key, story, base) => db.transaction("rw", db.lives, async () => {
      const hit = parseStored(await db.lives.get(key));
      if (hit?.story) return hit;
      const done: StoredLife = { ...(hit ?? base), story, requestId: undefined, deadline: undefined };
      await db.lives.put(done);
      return done;
    }),
    list: async (pt) => (await db.lives.where("playthrough").equals(pt).toArray()).map(parseStored).filter((x): x is StoredLife => !!x),
    putIfUnsettled: (entries) => db.transaction("rw", db.lives, async () => {
      for (const e of entries) if (!parseStored(await db.lives.get(e.key))?.story) await db.lives.put(e);
    }),
    close: () => db.close(),
  };
}

export class LifeBook {
  private playthrough: string = newId();
  private baseTimeline = "base";
  private records = new Map<string, LifeRecord>();
  private origins = new Map<string, MovedOrigin>();
  private listeners = new Set<() => void>();
  private queue: string[] = [];
  private inFlight = new Set<string>();
  private jobs = new Map<string, Job>();
  private started = false;
  private live = false;
  private disposed = false;
  private startToken = 0;
  private epoch = 0;
  private storageUnavailable = false;
  private unsubRuntime?: () => void;
  private store?: LifeStore;
  private channel?: BroadcastChannel;
  private deadlineTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly runtime: Runtime, store?: LifeStore) { this.store = store; }

  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  private notify() { for (const fn of [...this.listeners]) fn(); }
  private timelineOf(engine: Engine): string {
    const t = engine.world.temporal;
    if (!t) return this.baseTimeline;
    const gen = this.runtime.timeTravel?.generation ?? 0;
    return gen ? `${this.baseTimeline}/t:${gen}:${t.year}` : `${this.baseTimeline}/t:${t.year}`;
  }
  private scopeOf(engine: Engine, mapId?: string): Scope {
    const s = engine.state.manifest.setting ?? engine.world.pack.setting;
    const map = mapId ?? s?.playableMap?.id ?? (engine === this.runtime.engine ? this.runtime.journey?.id : undefined) ?? s?.placeId ?? engine.world.pack.id;
    return { map, seed: engine.state.manifest.seed, timeline: this.timelineOf(engine) };
  }
  private resolve(actor: Actor): Actor {
    const live = this.runtime.engine.state.actors.find((a) => a.id === actor.id);
    if (!live || live === actor) return live ?? actor;
    return actor.origin && live.origin && actor.origin !== live.origin && stateHash(actor.origin) !== stateHash(live.origin) ? actor : live;
  }
  private originOf(actor: Actor, engine = this.runtime.engine, mapId?: string): Scope {
    const cur = this.scopeOf(engine, mapId), moved = this.origins.get(JSON.stringify([cur.map, cur.seed, cur.timeline, actor.id]));
    return moved && moved.incarnation === incarnationOf(actor) ? { map: moved.map, seed: moved.seed, timeline: moved.timeline } : cur;
  }
  private personKey(actor: Actor, engine = this.runtime.engine, mapId?: string) {
    const o = this.originOf(actor, engine, mapId);
    return JSON.stringify([o.map, o.seed, o.timeline, actor.id, incarnationOf(actor)]);
  }
  private storageKey(personKey: string, pt = this.playthrough) { return JSON.stringify([pt, personKey]); }
  trackMoved(actor: Actor, fromEngine: Engine, toEngine: Engine, fromMapId?: string, toMapId?: string) {
    const o = this.originOf(actor, fromEngine, fromMapId), d = this.scopeOf(toEngine, toMapId);
    this.origins.set(JSON.stringify([d.map, d.seed, d.timeline, actor.id]), { ...o, incarnation: incarnationOf(actor) });
  }
  clearMoved(actorId: string, onEngine: Engine, mapId?: string) {
    const s = this.scopeOf(onEngine, mapId);
    this.origins.delete(JSON.stringify([s.map, s.seed, s.timeline, actorId]));
  }
  get(actor: Actor): LifeRecord | undefined {
    return actor.kind === "human" && actor.id !== this.runtime.engine.state.player.id ? this.records.get(this.personKey(this.resolve(actor))) : undefined;
  }
  meet(actor: Actor): LifeRecord {
    const resolved = this.resolve(actor), key = this.personKey(resolved), hit = this.records.get(key);
    if (hit) { if (!hit.story) this.prioritize(key); return hit; }
    const outline = lifeOutline(this.runtime, resolved);
    const canLive = this.started && this.live && !this.disposed && !this.runtime.replay && !resolved.dead && resolved.kind === "human" && resolved.id !== this.runtime.engine.state.player.id;
    if (!canLive) {
      const story = localLife(outline);
      const rec = makeRecord(outline, story, this.started && (this.storageUnavailable || !!this.runtime.replay) ? true : undefined);
      this.records.set(key, rec);
      if (this.started && !this.runtime.replay) void this.persistFinal(key, outline, story, this.epoch);
      this.notify();
      return rec;
    }
    const rec = this.enqueue(key, outline, true);
    this.notify(); this.pump();
    return rec;
  }
  recall(actor: Actor, question = ""): string {
    if (actor.kind !== "human" || actor.id === this.runtime.engine.state.player.id) return "";
    const subject = (actor.word ?? []).filter((w) => !w.about).map((w) => `${w.act} ${w.object ?? ""}`).join(" ");
    return buildRecall(this.meet(actor), question, subject);
  }
  start(live?: boolean): () => void {
    if (this.disposed) return () => {};
    const token = ++this.startToken;
    this.unsubRuntime?.();
    this.started = true; this.live = live ?? isBrowser();
    this.ensureStore();
    if (!this.live) { for (const j of [...this.jobs.values()]) if (!j.settled) void this.settle(j, localLife(j.outline), this.epoch); this.queue = []; }
    void this.hydrate(this.epoch);
    // Not on every step: reading who is about means working out the whole view.
    this.unsubRuntime = this.runtime.subscribe(() => {
      const picked = this.runtime.selected;
      if (picked && picked !== this.picked) this.prime(); else this.primeSoon();
      this.picked = picked;
    });
    this.prime(); this.pump();
    return () => { if (this.startToken === token) { this.started = false; this.unsubRuntime?.(); this.unsubRuntime = undefined; } };
  }
  export() {
    const records: Record<string, { outline: LifeOutline; story?: LifeStory }> = {}, origins: Record<string, MovedOrigin> = {};
    for (const [k, r] of this.records) records[k] = {
      outline: { ...r.outline, ties: [...r.outline.ties], events: [...r.outline.events] },
      ...(r.story ? { story: { paragraphs: [...r.story.paragraphs], sources: r.story.sources.map((s) => ({ ...s })), local: r.story.local } } : {}),
    };
    for (const [k, v] of this.origins) origins[k] = { ...v };
    return { version: 1 as const, playthrough: this.playthrough, timeline: this.timelineOf(this.runtime.engine), records, ...(Object.keys(origins).length ? { origins } : {}) };
  }
  reset() { this.cancelWork(); this.playthrough = newId(); this.baseTimeline = "base"; this.records.clear(); this.origins.clear(); this.notify(); }
  restore(value: unknown) {
    this.cancelWork(); this.records.clear(); this.origins.clear();
    const pt = isObj(value) && value.version === 1 ? str(value.playthrough, 128, 1) : undefined, tl = isObj(value) ? str(value.timeline, 256, 1) : undefined;
    if (!pt || !tl || !isObj(value) || !isObj(value.records)) { this.playthrough = newId(); this.baseTimeline = "base"; this.notify(); return; }
    this.playthrough = pt; this.baseTimeline = tl;
    const toPersist: StoredLife[] = [];
    for (const k of Object.keys(value.records).slice(0, 5000)) {
      if (BAD_KEYS.has(k) || !k || k.length > 360) continue;
      const raw = value.records[k];
      if (!isObj(raw)) continue;
      const outline = parseOutline(raw.outline);
      if (!outline) continue;
      if (raw.story !== undefined) {
        const story = parseStory(raw.story);
        if (!story) continue;
        this.records.set(k, makeRecord(outline, story));
        toPersist.push({ key: this.storageKey(k, pt), playthrough: pt, personKey: k, outline, story });
      } else this.records.set(k, makeRecord(outline));
    }
    if (isObj(value.origins)) {
      for (const k of Object.keys(value.origins).slice(0, 2000)) {
        if (BAD_KEYS.has(k) || !k || k.length > 360) continue;
        const r = value.origins[k];
        if (!isObj(r)) continue;
        const map = str(r.map, 160, 1), seed = str(r.seed, 160, 1), timeline = str(r.timeline, 256, 1), incarnation = str(r.incarnation, 64, 1);
        if (map && seed && timeline && incarnation) this.origins.set(k, { map, seed, timeline, incarnation });
      }
    }
    this.notify();
    if (this.started) {
      this.ensureStore();
      if (this.store && toPersist.length) void this.store.putIfUnsettled(toPersist).catch(() => this.markStorageUnavailable());
      void this.hydrate(this.epoch);
    }
  }
  dispose() {
    this.disposed = true; this.started = false; this.startToken++; this.unsubRuntime?.(); this.unsubRuntime = undefined;
    this.cancelWork();
    try { this.channel?.close(); } catch {}
    try { this.store?.close?.(); } catch {}
    this.channel = undefined; this.store = undefined; this.listeners.clear();
  }
  private cancelWork() {
    this.epoch++; for (const j of this.jobs.values()) j.controller?.abort();
    this.jobs.clear(); this.inFlight.clear(); this.queue = [];
    if (this.deadlineTimer) { clearTimeout(this.deadlineTimer); this.deadlineTimer = undefined; }
  }
  private ensureStore() {
    if (!this.store && !this.storageUnavailable) {
      if (typeof indexedDB !== "undefined") { try { this.store = dexieStore(); } catch { this.markStorageUnavailable(); } }
      else if (isBrowser()) this.markStorageUnavailable();
    }
    if (this.store && isBrowser() && !this.channel && typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(DB_NAME);
        this.channel.onmessage = (e) => {
          const d = e.data as { playthrough?: string; personKey?: string } | null;
          if (d?.playthrough === this.playthrough && d.personKey && this.store) {
            const ep = this.epoch;
            void this.store.get(this.storageKey(d.personKey)).then((row) => { if (this.epoch === ep && row) this.applyStored(row); }).catch(() => {});
          }
        };
      } catch {}
    }
  }
  private markStorageUnavailable() {
    this.storageUnavailable = true;
    try { this.store?.close?.(); } catch {}
    this.store = undefined;
    if (!isBrowser()) return;
    let changed = false;
    for (const [k, r] of this.records) if (!r.temporary) { this.records.set(k, makeRecord(r.outline, r.story, true)); changed = true; }
    if (changed) this.notify();
  }
  private picked?: string;
  private primeTimer?: ReturnType<typeof setTimeout>;
  private primeSoon() { this.primeTimer ??= setTimeout(() => { this.primeTimer = undefined; this.prime(4); }, 250); }
  /** `ms` is how long it may take over people not met before; the rest wait their turn. */
  private prime(ms = Infinity) {
    const by = performance.now() + ms;
    if (!this.started || this.disposed || this.runtime.timeTravelLocked || this.runtime.timeVisualClock !== undefined || this.runtime.journey?.busy || this.runtime.replay) return;
    const snap = this.runtime.getSnapshot(), sel = this.runtime.selected ?? snap.selection?.id;
    const seen = new Set(snap.observation.actors.filter(a => a.kind === "human").map(a => a.id));
    const visible = this.runtime.engine.state.actors.filter(a =>
      a.kind === "human" && !a.dead && a.id !== snap.observation.player.id && seen.has(a.id));
    if (sel) { const i = visible.findIndex((a) => a.id === sel); if (i > 0) visible.unshift(...visible.splice(i, 1)); }
    let changed = false;
    for (const actor of visible) {
      const key = this.personKey(actor), hit = this.records.get(key);
      if (hit) { if (!hit.story && actor.id === sel) this.prioritize(key); continue; }
      if (performance.now() > by) { this.primeSoon(); break; }
      const outline = lifeOutline(this.runtime, actor);
      if (!this.live) {
        const story = localLife(outline);
        this.records.set(key, makeRecord(outline, story, this.storageUnavailable && isBrowser() ? true : undefined));
        void this.persistFinal(key, outline, story, this.epoch);
      } else this.enqueue(key, outline, actor.id === sel);
      changed = true;
    }
    if (changed) this.notify();
    if (this.live) this.pump();
  }
  private enqueue(personKey: string, outline: LifeOutline, priority: boolean): LifeRecord {
    const rec = makeRecord(outline, undefined, this.storageUnavailable && isBrowser() ? true : undefined);
    this.records.set(personKey, rec);
    this.jobs.set(personKey, { personKey, storageKey: this.storageKey(personKey), outline, requestId: newId(), deadline: Date.now() + TIMEOUT_MS });
    if (priority) this.queue.unshift(personKey); else this.queue.push(personKey);
    this.scheduleDeadline();
    return rec;
  }
  private prioritize(key: string) { const i = this.queue.indexOf(key); if (i > 0) this.queue.unshift(...this.queue.splice(i, 1)); }
  private pump() {
    if (!this.started || !this.live || this.disposed) return;
    while (this.inFlight.size < MAX_CONCURRENT && this.queue.length) {
      const key = this.queue.shift()!, job = this.jobs.get(key);
      if (!job || job.settled || this.records.get(key)?.story) continue;
      if (Date.now() >= job.deadline) { void this.settle(job, localLife(job.outline), this.epoch); continue; }
      this.inFlight.add(key);
      void this.run(job, this.epoch);
    }
  }
  private async run(job: Job, epoch: number) {
    try {
      const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
      const adopt = (hit?: StoredLife) => {
        if (!hit) return false;
        if (hit.story) { this.reveal(job.personKey, hit.outline, hit.story, epoch); return true; }
        if (hit.requestId) job.requestId = hit.requestId;
        if (hit.deadline !== undefined) { job.deadline = hit.deadline; this.scheduleDeadline(); }
        return false;
      };
      const exec = async () => {
        if (this.epoch !== epoch || job.settled) return;
        if (this.store) {
          let claim: { won: boolean; entry: StoredLife } | undefined;
          try { claim = await this.store.claim({ key: job.storageKey, playthrough: this.playthrough, personKey: job.personKey, outline: job.outline, requestId: job.requestId, deadline: job.deadline }); }
          catch { if (this.epoch === epoch) this.markStorageUnavailable(); }
          if (this.epoch !== epoch || job.settled) return;
          if (claim && !claim.won) {
            if (adopt(claim.entry)) return;
            if (Date.now() >= job.deadline) { await this.settle(job, localLife(claim.entry.outline), epoch); return; }
            if (!locks?.request) return;
          }
        }
        await this.fetchAndSettle(job, epoch);
      };
      if (!locks?.request) { await exec(); return; }
      const waiting = new AbortController();
      job.controller = waiting;
      let acquired = false;
      try {
        await locks.request("uhs-life:" + job.storageKey, { signal: waiting.signal }, async () => {
          acquired = true;
          await exec();
        });
      } catch {
        if (!acquired && !waiting.signal.aborted) await exec();
      }
    } finally {
      if (this.epoch === epoch) {
        this.inFlight.delete(job.personKey);
        this.scheduleDeadline(); this.pump();
      }
    }
  }
  private async fetchAndSettle(job: Job, epoch: number) {
    if (Date.now() >= job.deadline) { await this.settle(job, localLife(job.outline), epoch); return; }
    const controller = new AbortController(); job.controller = controller;
    let story: LifeStory | undefined;
    try {
      const res = await this.runtime.modelFetch("/api/life", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: job.requestId, outline: job.outline }), signal: controller.signal,
      });
      if (this.epoch !== epoch || job.settled || Date.now() >= job.deadline) return;
      if (res.ok) story = parseStory(await res.json().catch(() => undefined), true);
    } catch { story = undefined; } finally { if (job.controller === controller) job.controller = undefined; }
    if (this.epoch !== epoch || job.settled) return;
    await this.settle(job, Date.now() >= job.deadline ? localLife(job.outline) : (story ?? localLife(job.outline)), epoch);
  }
  private async persistFinal(personKey: string, outline: LifeOutline, story: LifeStory, epoch: number) {
    if (!this.store) return { story, persisted: false };
    const key = this.storageKey(personKey);
    try {
      const stored = await this.store.settle(key, story, { key, playthrough: this.playthrough, personKey, outline });
      if (this.epoch !== epoch) return undefined;
      try { this.channel?.postMessage({ playthrough: this.playthrough, personKey }); } catch {}
      if (stored.story && stored.story !== story && this.records.get(personKey)?.story) {
        this.records.set(personKey, makeRecord(outline, stored.story)); this.notify();
      }
      return { story: stored.story ?? story, persisted: true };
    } catch { if (this.epoch === epoch) this.markStorageUnavailable(); return { story, persisted: false }; }
  }
  private async settle(job: Job, story: LifeStory, epoch: number) {
    if (this.epoch !== epoch || job.settled) return;
    if (this.records.get(job.personKey)?.story) { job.settled = true; this.jobs.delete(job.personKey); return; }
    job.settled = true; job.controller?.abort(); job.controller = undefined;
    const saved = await this.persistFinal(job.personKey, job.outline, story, epoch);
    if (!saved || this.epoch !== epoch) return;
    this.reveal(job.personKey, job.outline, saved.story, epoch, !saved.persisted && isBrowser() && this.storageUnavailable ? true : undefined);
  }
  private reveal(personKey: string, outline: LifeOutline, story: LifeStory, epoch: number, temporary?: boolean) {
    if (this.epoch !== epoch) return;
    const job = this.jobs.get(personKey);
    if (job) { job.settled = true; job.controller?.abort(); this.jobs.delete(personKey); }
    const qi = this.queue.indexOf(personKey);
    if (qi >= 0) this.queue.splice(qi, 1);
    const cur = this.records.get(personKey);
    if (cur?.story) return;
    this.records.set(personKey, makeRecord(cur?.outline ?? outline, story, temporary));
    this.notify(); this.scheduleDeadline();
  }
  private async hydrate(epoch: number) {
    try {
      const rows = this.store ? await this.store.list(this.playthrough) : [];
      if (this.epoch !== epoch) return;
      for (const row of rows) this.applyStored(row);
    } catch { if (this.epoch === epoch) this.markStorageUnavailable(); }
    if (this.epoch !== epoch) return;
    for (const [key, record] of this.records)
      if (!record.story && !this.jobs.has(key)) this.reveal(key, record.outline, localLife(record.outline), epoch);
    if (this.live) this.pump();
  }
  private applyStored(entry: StoredLife) {
    const cur = this.records.get(entry.personKey);
    if (entry.story) { if (!cur?.story) this.reveal(entry.personKey, entry.outline, entry.story, this.epoch); return; }
    if (cur?.story || this.jobs.has(entry.personKey)) return;
    const deadline = entry.deadline ?? Date.now();
    const job: Job = { personKey: entry.personKey, storageKey: entry.key, outline: entry.outline, requestId: entry.requestId ?? newId(), deadline };
    this.records.set(entry.personKey, makeRecord(entry.outline));
    this.jobs.set(entry.personKey, job);
    this.notify();
    if (!this.live || Date.now() >= deadline) { void this.settle(job, localLife(entry.outline), this.epoch); return; }
    this.queue.push(entry.personKey); this.scheduleDeadline();
  }
  private scheduleDeadline() {
    if (this.deadlineTimer) { clearTimeout(this.deadlineTimer); this.deadlineTimer = undefined; }
    let earliest = Infinity;
    for (const j of this.jobs.values()) if (!j.settled && j.deadline < earliest) earliest = j.deadline;
    if (!Number.isFinite(earliest)) return;
    this.deadlineTimer = setTimeout(() => {
      this.deadlineTimer = undefined;
      const now = Date.now(), epoch = this.epoch;
      for (const j of [...this.jobs.values()]) if (!j.settled && now >= j.deadline) void this.settle(j, localLife(j.outline), epoch);
      this.scheduleDeadline(); this.pump();
    }, Math.max(0, earliest - Date.now()));
  }
}
