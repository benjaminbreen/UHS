import { Backpack, Map as MapIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { roomAt } from "../world/interior";
import type { Runtime } from "../runtime/session";
import { ItemIcon, timeLabel } from "./components";
import { Hearts } from "./Hearts";
import "./diorama.css";

/** Health, hand, bag and map, laid over the 3D view in place of the side panel. */
export function DioramaHud({ runtime, onBag, onMap }: { runtime: Runtime; onBag(): void; onMap(): void }) {
  const e = runtime.engine, p = e.state.player, space = p.pos.space;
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
      <Hearts health={p.health ?? 100} className="diorama-hearts" />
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
