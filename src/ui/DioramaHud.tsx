import { Backpack, Map as MapIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { roomAt } from "../world/interior";
import type { Runtime } from "../runtime/session";
import { ItemIcon, timeLabel } from "./components";
import "./diorama.css";

const HEARTS = 5;
const HEART = "M12 21C5.4 15.9 2 12.4 2 8.2 2 5.1 4.4 3 7.1 3c2 0 3.8 1.1 4.9 3 1.1-1.9 2.9-3 4.9-3C19.6 3 22 5.1 22 8.2c0 4.2-3.4 7.7-10 12.8Z";

/** Health, hand, bag and map, laid over the 3D view in place of the side panel. */
export function DioramaHud({ runtime, onBag, onMap }: { runtime: Runtime; onBag(): void; onMap(): void }) {
  const e = runtime.engine, p = e.state.player, health = Math.max(0, Math.min(100, p.health ?? 100)), space = p.pos.space;
  const held = p.held ? e.state.objects.find((o) => o.id === p.held) : undefined, item = p.heldItem ? e.item(p.heldItem) : undefined;
  const place = space === "outside" ? (e.world.pack.setting?.location ?? "") : (roomAt(e.interiorOf(space), p.pos.x, p.pos.y)?.label ?? e.placeOf(space)?.name ?? "");
  const [title, setTitle] = useState("");
  const shown = useRef("");
  useEffect(() => {
    if (!place || shown.current === place) return;
    shown.current = place;
    setTitle(place);
    const t = window.setTimeout(() => setTitle(""), 2600);
    return () => window.clearTimeout(t);
  }, [place]);
  return (
    <div className="diorama-hud">
      <div className="diorama-hearts" role="img" aria-label={`Health ${Math.round(health)} of 100`} data-low={health <= 20 || undefined}>
        {Array.from({ length: HEARTS }, (_, i) => {
          const full = Math.max(0, Math.min(1, (health / 100) * HEARTS - i));
          return (
            <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
              <path d={HEART} className="empty" />
              <path d={HEART} className="full" style={{ clipPath: `inset(0 ${(1 - Math.round(full * 4) / 4) * 100}% 0 0)` }} />
              <ellipse cx="7.4" cy="7.4" rx="2.1" ry="1.5" className="shine" style={{ opacity: full > 0.2 ? 1 : 0 }} />
            </svg>
          );
        })}
      </div>
      <div className="diorama-clock">{timeLabel(runtime.displayClock())}</div>
      <div className="diorama-slots">
        <div className="diorama-slot" data-empty={!(held || item) || undefined} title={held?.name ?? item?.name ?? "Empty hand"}>
          {p.heldItem ? <ItemIcon id={p.heldItem} sprite={item?.sprite} scale={2} /> : held ? <ItemIcon id={held.sprite} sprite={held.sprite} scale={2} /> : null}
          <kbd>X</kbd>
        </div>
        <button className="diorama-slot small" onClick={onBag} aria-label="Open your bag"><Backpack size={22} /></button>
        <button className="diorama-slot small" onClick={onMap} aria-label="Open the map"><MapIcon size={22} /><kbd>M</kbd></button>
      </div>
      {title && <div className="diorama-title" key={title}>{title}</div>}
    </div>
  );
}
