import type { ReactNode } from "react";
import type { Verb } from "../runtime/session";

/** One key prompt, and what in the world it acts on. */
export type Prompt = { target?: string; node: ReactNode };

/** Offers there is no hurry to take: they stand back for anything else in reach. */
const MINOR = new Set<Verb["kind"]>(["wave", "look", "climb", "throw", "drop", "guard"]);
/** Which of F's and E's actions is the one to show first. */
export function leading(primary?: Verb, alternate?: Verb) {
  return primary && alternate && MINOR.has(primary.kind) && !MINOR.has(alternate.kind) ? alternate : primary ?? alternate;
}

/** Prompts that act on the same thing share one place over it; the rest have none. The first is the one to show plainly. */
export function groupPrompts(prompts: (Prompt | false | undefined)[]) {
  const over = new Map<string, ReactNode[]>(), loose: ReactNode[] = [];
  for (const p of prompts) {
    if (!p) continue;
    if (!p.target) loose.push(p.node);
    else over.set(p.target, [...(over.get(p.target) ?? []), p.node]);
  }
  const first = prompts.find((p) => !!p);
  return { over: [...over], loose, lead: first ? first.target : undefined };
}

/** "Talk to Nadia" is "Talk" where her name already stands above it. */
export function shortVerb(label: string, name?: string) {
  const first = name?.split(" ")[0];
  if (!first) return label;
  for (const who of [name!, first])
    for (const word of ["to", "with", "from"])
      if (label.endsWith(` ${word} ${who}`)) return label.slice(0, -` ${word} ${who}`.length);
  return label;
}

type Box = { x: number; y: number; w: number; h: number };
/** Raises a prompt clear of those already placed. `x` is its middle and `y` its foot. */
export function clearOf(at: { x: number; y: number }, size: { w: number; h: number }, placed: Box[], pane: { w: number; h: number }) {
  const { x, y } = keepIn(at, size, pane);
  const column = placed.filter((p) => Math.abs(x - p.x) < (size.w + p.w) / 2);
  const overlaps = (foot: number, p: Box) => foot > p.y - p.h - 8 && foot - size.h < p.y + 8;
  let above = y;
  for (const p of column.sort((a, b) => b.y - a.y)) if (overlaps(above, p)) above = p.y - p.h - 8;
  if (above >= size.h + 12) return { x, y: above };
  let below = y;
  for (const p of column.reverse()) if (overlaps(below, p)) below = p.y + 8 + size.h;
  return keepIn({ x, y: below }, size, pane);
}

/** Keeps a prompt of this size inside the window and out from under whatever stands along the right. */
export function keepIn(at: { x: number; y: number }, size: { w: number; h: number }, pane: { w: number; h: number }) {
  const edge = 12, low = size.w / 2 + edge, high = pane.w - size.w / 2 - edge;
  return {
    x: Math.max(low, Math.min(Math.max(low, high), at.x)),
    y: Math.max(size.h + edge, Math.min(pane.h - 96, at.y)),
  };
}
