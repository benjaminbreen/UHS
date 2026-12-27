import type { Snapshot } from "../types";

export const STAR_TABLE = "ephemeris";
type SkyLog = NonNullable<Snapshot["skyLog"]>;
/** Sightings made since the last star table: each can go into one table only. */
export const unfiledSightings = (log: SkyLog): SkyLog => log.slice(log.map((l) => l.id).lastIndexOf(STAR_TABLE) + 1);
