/** Two builds of the game's sound, held side by side while they are compared:
 * what shipped ("current") and the rebuild ("improved"). Temporary: once a part
 * is settled, delete its losing branch, and this file with the last of them. */
export const soundParts = ["ambience", "footsteps", "speech", "interface"] as const;
export type SoundPart = (typeof soundParts)[number];
export type Build = "current" | "improved";

const STORE = "uhs-soundscape-v1";
const load = (): Partial<Record<SoundPart, Build>> => {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") ?? {};
  } catch {
    return {};
  }
};
let builds = load();
let auditioning: Build | undefined;

export const buildOf = (part: SoundPart): Build => auditioning ?? builds[part] ?? "current";
export const improved = (part: SoundPart) => buildOf(part) === "improved";
export function chooseBuild(parts: readonly SoundPart[], build: Build) {
  builds = { ...builds, ...Object.fromEntries(parts.map((p) => [p, build])) };
  try {
    localStorage.setItem(STORE, JSON.stringify(builds));
  } catch {
    /* Optional. */
  }
}
/** Makes a sound with one build whatever the game is set to. Synchronous only. */
export function asBuild<T>(build: Build, make: () => T): T {
  const before = auditioning;
  auditioning = build;
  try {
    return make();
  } finally {
    auditioning = before;
  }
}
