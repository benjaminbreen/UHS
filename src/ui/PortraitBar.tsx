import type { Ref } from "react";
import type { Weather } from "../core/weather";
import type { LightingId } from "../render/lighting";
import type { Runtime } from "../runtime/session";
import { ItemIcon, timeLabel } from "./components";
import { Hearts } from "./Hearts";
import { Likeness } from "./Likeness";
import { bodySigns } from "./Skills";
import { SkyScene } from "./WeatherPanel";

/** The folded side panel: where and when, over the live sky, and how the player is. */
export function CornerBar({ runtime, place, weather, lighting }: { runtime: Runtime; place: string; weather: Weather; lighting: LightingId }) {
  const e = runtime.engine;
  return (
    <div className="corner-bar" aria-hidden="true">
      <div className="corner-sky">
        <SkyScene weather={weather} lighting={lighting} className="corner-weather" />
        <b title={place} data-long={place.length > 11 || undefined}>{place}<small>{e.world.pack.date}</small></b>
        <b>{timeLabel(runtime.displayClock())}</b>
      </div>
      <div className="corner-body">
        <Hearts health={e.state.player.health ?? 100} className="corner-hearts" />
        <span className="corner-signs">
          {bodySigns(e).map((s) => <s.Icon key={s.id} size={18} data-warn={s.warn || undefined} data-alarm={s.alarm || undefined} />)}
        </span>
      </div>
    </div>
  );
}

/** The player's face, which leads the side panel open and shut. On the open panel it leads to their profile. */
export function PortraitFace({ runtime, open, solid, face, onToggle, onProfile }: {
  runtime: Runtime;
  open: boolean;
  /** Drawn from the 3D view's model. */
  solid: boolean;
  face: Ref<HTMLButtonElement>;
  onToggle(): void;
  onProfile(): void;
}) {
  const e = runtime.engine, p = e.state.player, look = runtime.appearanceFor(p);
  const held = p.held ? e.state.objects.find((o) => o.id === p.held) : undefined, item = p.heldItem ? e.item(p.heldItem) : undefined;
  const state = [`Health ${Math.round(p.health ?? 100)} of 100`, ...bodySigns(e).map((s) => s.label)].join(", ");
  return (
    <>
      {(held || item) && (
        <div className="hand-slot" title={held?.name ?? item?.name}>
          <ItemIcon id={p.heldItem ?? held!.sprite} sprite={item?.sprite ?? held?.sprite} scale={2} />
          <kbd>X</kbd>
        </div>
      )}
      <button ref={face} className="face" onClick={open ? onProfile : onToggle}
        aria-label={open ? `Open ${p.name}'s profile` : `Open the side panel. ${p.name}. ${state}`} aria-expanded={open}>
        <span className="face-frame">
          <Likeness appearance={look} age={p.age} id={p.id} solid={solid} motion="player" />
        </span>
      </button>
      <button className="face-key" onClick={onToggle} aria-label={open ? "Fold the side panel" : "Open the side panel"}><kbd>Tab</kbd></button>
    </>
  );
}
