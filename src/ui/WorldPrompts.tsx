import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import type { WorldScene } from "../render/WorldScene";
import { clearOf, keepIn } from "./world-prompts";

/** A person on screen, in pixels at 1× zoom. */
const BODY = { w: 26, h: 42 };

/** Marks the app while the player is under way, so that all but the world can stand back. */
export function useWalkingMark(root: RefObject<HTMLElement | null>, walking?: () => boolean | undefined) {
  const live = useRef(walking);
  live.current = walking;
  useEffect(() => {
    let since = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      if (live.current?.()) since ||= now; else since = 0;
      // A step or two is not a walk.
      root.current?.toggleAttribute("data-walking", since > 0 && now - since > 400);
    }, 120);
    return () => window.clearInterval(id);
  }, [root]);
}

/** Key prompts standing over the people and things they act on, in either visual style. */
export function WorldPrompts({ scene, over, lead, nameOf, right, zoom }: {
  scene: () => WorldScene | undefined;
  over: [target: string, nodes: ReactNode[]][];
  /** The one shown plainly. The others stand back, and go while the player walks. */
  lead?: string;
  nameOf: (target: string) => string | undefined;
  /** How much of the window the side panel covers. */
  right: number;
  zoom: number;
}) {
  const layer = useRef<HTMLDivElement>(null);
  const live = useRef({ scene, right, zoom });
  live.current = { scene, right, zoom };
  const targets = over.map(([id]) => id).join("|");
  useEffect(() => {
    if (!targets) return;
    let frame = 0;
    const place = () => {
      frame = requestAnimationFrame(place);
      const box = layer.current, world = live.current.scene();
      if (!box) return;
      const pane = { w: box.clientWidth, h: box.clientHeight }, placed: { x: number; y: number; w: number; h: number }[] = [];
      let loose = 0;
      // The player counts as already there, so that nothing stands in front of them.
      const me = world?.headOf("player"), z = live.current.zoom;
      if (me) placed.push({ x: me.x, y: me.y + BODY.h * z, w: BODY.w * z, h: BODY.h * z });
      for (const el of box.children as HTMLCollectionOf<HTMLElement>) {
        const at = world?.headOf(el.dataset.target!);
        // Nothing to stand over, so it takes its place at the foot of the window.
        el.toggleAttribute("data-loose", !at);
        if (!at) { el.style.transform = `translate(-50%, ${-loose}px)`; loose += el.offsetHeight + 8; continue; }
        const size = { w: el.offsetWidth, h: el.offsetHeight }, p = keepIn(clearOf(at, size, placed), size, pane, live.current.right);
        placed.push({ ...p, ...size });
        el.style.transform = `translate(${Math.round(p.x)}px, ${Math.round(p.y)}px) translate(-50%, -100%)`;
      }
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [targets]);
  return (
    <div className="world-prompts" ref={layer}>
      {over.map(([id, nodes]) => {
        const name = nameOf(id);
        return (
          <div className="world-prompt" key={id} data-target={id} data-rest={id === lead ? undefined : ""}>
            {name && <strong>{name}</strong>}
            <div>{nodes}</div>
          </div>
        );
      })}
    </div>
  );
}
