import { sample, SAMPLE_RATE, type Sound, type VoiceKind } from "./sfx";
import { tongues, type Tongue, type TongueId } from "./tongues";

/** Wordless speech: a buzz from the throat shaped by a moving mouth, saying
 * syllables made up from the sounds of a language family (`tongues.ts`). */

const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Earlier entries come up more, as sounds do in real speech. */
function common<T>(list: readonly T[]): T {
  let at = Math.random() * list.reduce((sum, _, i) => sum + 1 / (i + 3), 0);
  return list.find((_, i) => (at -= 1 / (i + 3)) <= 0) ?? list[0];
}

export interface Speaker {
  kind: VoiceKind;
  /** 0 to 1, fixed for a person: sets their pitch, build and breath. */
  self: number;
  age?: number;
  cross?: boolean;
}
const throat: Record<VoiceKind, { hz: number; mouth: number }> = {
  man: { hz: 122, mouth: 1 },
  neutral: { hz: 160, mouth: 1.07 },
  woman: { hz: 208, mouth: 1.16 },
  child: { hz: 290, mouth: 1.32 },
};

type Formants = [number, number, number];
/** Friction: centre and width in Hz, and level. */
type Hiss = [number, number, number];
/** A stretch of steady articulation. The renderer glides between them. */
type Part = { at?: Formants; ms: number; voice: number; breath?: number; hiss?: Hiss; nose?: boolean; trill?: number; vowel?: boolean; pitch?: number[]; loud?: number };

// Formants of an adult man, in Hz; `throat` scales them for everyone else.
const vowels: Record<string, Formants> = {
  i: [280, 2250, 2900], y: [270, 1850, 2200], ɨ: [320, 1600, 2400], ɯ: [330, 1300, 2300], u: [310, 800, 2250], ɪ: [390, 1950, 2550], ʊ: [420, 1050, 2300],
  e: [400, 2050, 2600], ø: [390, 1550, 2250], ə: [500, 1450, 2450], ɤ: [460, 1250, 2450], o: [430, 850, 2400],
  ɛ: [560, 1800, 2500], ʌ: [620, 1250, 2500], ɔ: [580, 930, 2450], ɐ: [660, 1350, 2500], æ: [700, 1680, 2450], a: [760, 1300, 2500], ɑ: [720, 1060, 2500],
};
const lips: Formants = [250, 850, 2250], teeth: Formants = [260, 1700, 2700], curled: Formants = [270, 1550, 1950], palate: Formants = [260, 2150, 2900],
  soft: Formants = [270, 1600, 2250], back: Formants = [400, 1000, 2500], deep: Formants = [740, 1250, 2500];
/** Where each stop closes, what its release sounds like, and for how long. */
const stops: Record<string, [Formants, Hiss, number]> = {
  p: [lips, [900, 1400, 0.35], 8], t: [teeth, [4200, 2600, 0.45], 10], ʈ: [curled, [2700, 1300, 0.5], 9], ɟ: [palate, [3200, 1600, 0.4], 18],
  k: [soft, [1900, 900, 0.5], 18], q: [back, [1250, 700, 0.5], 20], ts: [teeth, [6400, 3000, 0.45], 58], tʃ: [palate, [3200, 1600, 0.5], 58],
  tɕ: [palate, [4300, 1700, 0.45], 58], tʂ: [curled, [2900, 1300, 0.5], 58], tɬ: [teeth, [3500, 2600, 0.45], 66], kp: [lips, [1100, 1200, 0.5], 9], kx: [soft, [1700, 1000, 0.45], 55],
  ǃ: [back, [1350, 420, 2.4], 11], ǀ: [teeth, [5200, 3600, 0.9], 24], ǁ: [palate, [2900, 2400, 1.3], 32], ǂ: [palate, [3300, 1000, 2], 9],
};
const voicedStops: Record<string, string> = { b: "p", d: "t", ɖ: "ʈ", g: "k", ɢ: "q", dʒ: "tʃ", dz: "ts", gb: "kp" };
const hisses: Record<string, [Formants, Hiss]> = {
  f: [lips, [5200, 6000, 0.1]], θ: [teeth, [5800, 5000, 0.1]], s: [teeth, [6800, 2600, 0.36]], ʂ: [curled, [2800, 1300, 0.36]], ʃ: [palate, [3300, 1700, 0.36]],
  ɕ: [palate, [4400, 1800, 0.34]], ç: [palate, [3900, 1800, 0.22]], ɬ: [teeth, [3500, 2600, 0.26]], x: [soft, [1700, 1100, 0.24]], χ: [back, [1250, 800, 0.28]], ħ: [deep, [1250, 1200, 0.2]],
};
const voicedHisses: Record<string, string> = { v: "f", ð: "θ", z: "s", ʒ: "ʃ", ɣ: "x", ʁ: "χ", ʕ: "ħ" };
const nasals: Record<string, Formants> = { m: lips, n: teeth, ɳ: curled, ɲ: palate, ŋ: soft };
const glides: Record<string, Formants> = {
  w: [300, 680, 2200], j: [270, 2200, 2950], ɹ: [330, 1250, 1650], l: [340, 1250, 2800], ɫ: [380, 850, 2700], ʎ: [300, 1950, 2700], ɭ: [360, 1400, 2000],
};

function consonant(sound: string): Part[] {
  const ejective = sound.endsWith("'"), breathy = sound.endsWith("ɦ") && sound.length > 1, aspirated = sound.length > 1 && sound.endsWith("h");
  const base = ejective || breathy || aspirated ? sound.slice(0, -1) : sound;
  if (base.length > 1 && base.endsWith("w")) return [...consonant(base.slice(0, -1)), { at: glides.w, ms: 35, voice: 0.5 }];
  const voiced = voicedStops[base], stop = stops[voiced ?? base];
  if (stop) {
    const [at, hiss, ms] = stop;
    return [
      { at, ms: voiced ? 42 : 55, voice: voiced ? 0.16 : 0 },
      { at, ms, voice: voiced ? 0.2 : 0, hiss: [hiss[0], hiss[1], hiss[2] * (ejective ? 1.5 : voiced ? 0.6 : 1)] },
      ...(ejective ? [{ ms: 34, voice: 0 }] : aspirated ? [{ ms: 48, voice: 0, breath: 0.5 }] : breathy ? [{ ms: 42, voice: 0.45, breath: 0.4 }] : []),
    ];
  }
  const buzz = voicedHisses[base], hiss = hisses[buzz ?? base];
  if (hiss) return [{ at: hiss[0], ms: buzz ? 58 : 78, voice: buzz ? 0.45 : 0, hiss: [hiss[1][0], hiss[1][1], hiss[1][2] * (buzz ? 0.4 : 1)] }];
  if (nasals[base]) return [{ at: nasals[base], ms: 58, voice: 0.6, nose: true }];
  if (glides[base]) return [{ at: glides[base], ms: 52, voice: 0.75 }];
  if (base === "h") return [{ ms: 52, voice: 0, breath: 0.5 }];
  if (base === "ʔ") return [{ ms: 45, voice: 0 }];
  if (base === "r") return [{ at: [430, 1350, 2400], ms: 74, voice: 0.7, trill: 27 }];
  if (base === "ɾ") return [{ at: [380, 1500, 2500], ms: 24, voice: 0.3 }];
  return [];
}
function vowel(sound: string, ms: number, pitch: number[], loud: number): Part[] {
  const plain = sound.normalize("NFD"), nose = plain.includes("\u0303");
  const marks = [...plain.replace("\u0303", "")];
  // A diphthong spends its first part on the way to the second.
  return marks.flatMap((m, i) =>
    vowels[m] ? [{ at: vowels[m], ms: ms * (marks.length === 1 ? 1 : i ? 0.45 : 0.65), voice: 1, nose, vowel: true, pitch: i ? pitch.slice(-1) : pitch, loud }]
      : consonant(m).map((p) => ({ ...p, pitch })));
}
const list = (s = "") => s.split(" ").filter(Boolean);

/** One made-up phrase of `count` syllables. */
function phrase(t: Tongue, count: number, rising: boolean): Part[] {
  const onsets = list(t.onset), clusters = list(t.cluster), codas = list(t.coda), parts: Part[] = [];
  for (let said = 0; said < count; ) {
    const word = Math.min(count - said, Math.round(t.words[0] + (t.words[1] - t.words[0]) * Math.random() ** 1.6));
    const set = list(typeof t.vowels === "string" ? t.vowels : t.vowels[Math.random() < 0.5 ? 0 : 1]);
    const strong = t.stress === "first" ? 0 : t.stress === "last" ? word - 1 : t.stress === "penult" ? Math.max(0, word - 2) : t.stress ? Math.floor(Math.random() * word) : -1;
    for (let i = 0; i < word; i++, said++) {
      const stressed = i === strong && (word > 1 || Math.random() < 0.5);
      if (Math.random() >= (t.bare ?? 0) || said === 0)
        parts.push(...(Math.random() < (t.clusters ?? 0) ? common(clusters).split(".") : [common(onsets)]).flatMap(consonant));
      const weak = t.beat === "stress" && !stressed && word > 1;
      const tone = t.tones ? t.tones[Math.floor(Math.random() * t.tones.length)] : [0];
      const last = said === count - 1;
      const lean = stressed ? t.lift : 0;
      const sink = -t.fall * (said / count);
      const pitch = tone.map((p, k) => p + lean + sink + (last ? (rising ? 5 : -2) * ((k + 1) / tone.length) : 0));
      const v = weak && Math.random() < 0.6 ? "ə" : common(set);
      const long = Math.random() < (t.long ?? 0) || last;
      parts.push(...vowel(v, (weak ? 48 : stressed && t.beat === "stress" ? 118 : 82) * (long ? 1.6 : 1) * rand(0.9, 1.1), pitch, weak ? 0.7 : stressed ? 1.15 : 1));
      if (Math.random() < (t.closed ?? 0)) parts.push(...consonant(common(codas)).slice(0, 2));
    }
  }
  return parts;
}

const RMS = 0.16;
/** Someone saying about `seconds` of their language. `ends` is the mark the
 * written phrase finishes on: a question lifts, a shout is wider and louder. */
export function utter(id: TongueId, who: Speaker, seconds: number, ends = ""): Float32Array<ArrayBuffer> {
  const t: Tongue = tongues[id], sr = SAMPLE_RATE, shout = ends === "!";
  const parts = phrase(t, Math.max(1, Math.round(seconds * t.rate * (who.cross ? 1 : 0.9))), ends === "?");
  const natural = parts.reduce((sum, p) => sum + p.ms, 0) / 1000;
  // Fit the line, but never so far that it gabbles or drags.
  const stretch = Math.max(0.62, Math.min(1.25, seconds / natural));
  const n = Math.ceil((natural * stretch + 0.09) * sr), out = new Float32Array(n);

  const body = throat[who.kind], old = Math.max(0, ((who.age ?? 30) - 55) / 30);
  const base = body.hz * 2 ** ((who.self * 7 - 3.5) / 12) * (who.cross ? 0.93 : 1) * (shout ? 1.12 : 1);
  const mouth = body.mouth * (1.05 - 0.1 * ((who.self * 7.3) % 1));
  const airy = 0.03 + 0.05 * ((who.self * 3.7) % 1) + 0.04 * old;
  const span = (0.8 + 0.5 * ((who.self * 5.1) % 1)) * (shout ? 1.35 : 1);

  // A part with no mouth shape of its own takes the next one's.
  const shapes: Formants[] = new Array(parts.length);
  let shape = vowels["ə"];
  for (let i = parts.length - 1; i >= 0; i--) shapes[i] = shape = parts[i].at ?? shape;

  const BLOCK = 32, dt = BLOCK / sr;
  const toward = (ms: number) => 1 - Math.exp((-dt * 1000) / ms);
  const F: number[] = [...shapes[0]], a = [0, 0, 0, 0], b = [0, 0, 0, 0], c = [0, 0, 0, 0], y1 = [0, 0, 0, 0], y2 = [0, 0, 0, 0];
  let part = 0, from = 0, voice = 0, breath = 0, hiss = 0, semis = parts[0].pitch?.[0] ?? 0, phase = 0, tilt = 0, drift = 0, loud = 1;
  let ha = 0, hb = 0, hc = 0, h1 = 0, h2 = 0, before = 0;
  for (let start = 0; start < n; start += BLOCK) {
    const now = start / sr;
    while (part < parts.length && now >= from + (parts[part].ms * stretch) / 1000) from += (parts[part++].ms * stretch) / 1000;
    const p = parts[part], over = !p;
    const u = p ? (now - from) / ((p.ms * stretch) / 1000) : 1;
    if (p) {
      const quick = p.vowel ? 17 : 12;
      for (let i = 0; i < 3; i++) F[i] += (shapes[part][i] - F[i]) * toward(quick);
      const path = p.pitch;
      if (path) {
        const x = u * (path.length - 1), k = Math.min(path.length - 1, Math.floor(x)), next = path[Math.min(path.length - 1, k + 1)];
        semis += (path[k] + (next - path[k]) * (x - k) - semis) * toward(26);
      }
      loud += ((p.loud ?? 0.9) - loud) * toward(20);
    }
    // The last vowel fades over its length rather than stopping.
    const ending = part >= parts.length - 1 ? Math.max(0, 1 - 0.75 * u) : 1;
    voice += ((over ? 0 : p.voice * ending) - voice) * toward(over ? 22 : 6);
    breath += ((p?.breath ?? 0) - breath) * toward(7);
    hiss += ((p?.hiss?.[2] ?? 0) - hiss) * toward(Math.min(7, (p?.ms ?? 30) / 5));
    drift = drift * 0.96 + rand(-1, 1) * (0.0025 + 0.004 * old);
    const f0 = base * 2 ** ((semis * span) / 12) * (1 + drift);
    for (let i = 0; i < 4; i++) {
      const hz = Math.min(sr * 0.46, (i < 3 ? F[i] : 3500) * mouth);
      const width = [75, 95, 125, 170][i] * (p?.nose ? (i ? 2.6 : 1.8) : 1) * (1 + 1.5 * breath);
      c[i] = -Math.exp((-2 * Math.PI * width) / sr);
      b[i] = 2 * Math.exp((-Math.PI * width) / sr) * Math.cos((2 * Math.PI * hz) / sr);
      a[i] = 1 - b[i] - c[i];
    }
    if (p?.hiss) {
      const w = (2 * Math.PI * Math.min(sr * 0.45, p.hiss[0] * (0.7 + 0.3 * mouth))) / sr, q = Math.max(0.4, p.hiss[0] / p.hiss[1]);
      const al = Math.sin(w) / (2 * q);
      ha = al / (1 + al);
      hb = (2 * Math.cos(w)) / (1 + al);
      hc = -(1 - al) / (1 + al);
    }
    const beat = p?.trill ? 0.35 + 0.65 * Math.abs(Math.cos(Math.PI * p.trill * (now - from))) : 1;
    for (let i = start; i < Math.min(n, start + BLOCK); i++) {
      phase += f0 / sr;
      if (phase >= 1) phase -= 1;
      // The open throat: flow swells, then shuts sharply.
      const open = phase / 0.62, pulse = open < 1 ? 2 * open - 3 * open * open : 0;
      const air = Math.random() * 2 - 1;
      tilt += (pulse - tilt) * (who.cross || shout ? 0.9 : 0.74);
      let v = tilt * voice * beat * loud + air * (breath * 0.35 + airy * voice * (open < 1 ? 1 : 0.3));
      for (let k = 0; k < 4; k++) {
        const y = a[k] * v + b[k] * y1[k] + c[k] * y2[k];
        y2[k] = y1[k];
        y1[k] = v = y;
      }
      // A two-pole band-pass on the same air for the hiss.
      const h = ha * air + hb * h1 + hc * h2;
      h2 = h1;
      h1 = h;
      // Lifts what lies above 2 kHz, where one language differs most from another.
      out[i] = 0.6 * v + 1.3 * (v - before) + h * hiss * 2.2;
      before = v;
    }
  }
  let sum = 0;
  for (const v of out) sum += v * v;
  const level = RMS / Math.sqrt(sum / n || 1);
  // Soft limit: a click or a trill must not jump out of a quiet voice.
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * level * 1.15) * Math.min(1, i / 60, (n - i) / 200);
  return out;
}

/** The same as a sound at talking level. */
export const spoken = (id: TongueId, who: Speaker, seconds: number, ends = "", gain = 1): Sound =>
  [sample(0, utter(id, who, seconds, ends), 0.042 * gain * (who.cross || ends === "!" ? 1.2 : 1))];

/** The next phrase to say of a line being written out, or undefined while the
 * last one still covers what is showing. `to` is where that one ended. */
export function nextPhrase(text: string, at: number, to: number) {
  if (at < to || !/[\p{L}\p{N}]/u.test(text[at] ?? "")) return;
  const rest = text.slice(at), stop = rest.search(/[.!?,;:—…]/);
  const length = stop < 0 ? rest.length : stop + 1;
  return { length, ends: stop < 0 ? "" : rest[stop] };
}
