import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { ChevronDown, ScrollText } from "lucide-react";
import { PHONE_QUERY } from "./use-phone";
export function turnTime(clock: number) {
  const day = Math.floor(clock / 86400) + 1,
    h = Math.floor(clock / 3600) % 24,
    m = Math.floor(clock / 60) % 60;
  return `Day ${day}, ${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
/** Rises from the footprint of the action input, which stays where it is. */
export function NarratorPanel({
  anchor,
  open,
  busy,
  asked,
  error,
  last,
  suggestions,
  onPick,
  onClose,
  onLog,
}: {
  anchor: RefObject<HTMLElement | null>;
  open: boolean;
  busy: boolean;
  /** What the player just said, shown while the answer is on its way. */
  asked?: string;
  error: string;
  last?: { input: string; text: string };
  suggestions?: string[];
  onPick?: (text: string) => void;
  onClose: () => void;
  onLog: () => void;
}) {
  const [style, setStyle] = useState<CSSProperties>();
  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current,
        pane = a?.closest(".world-pane");
      if (!a || !pane) return;
      const r = a.getBoundingClientRect(),
        p = pane.getBoundingClientRect(),
        // Above the whole dock, not just the field, so it clears the prompts row.
        bottom = p.bottom - a.closest(".bottom-bar")!.getBoundingClientRect().top;
      // The action input is a narrow slot on a phone; a column that shape puts
      // three words on a line and covers the stick. Take the whole pane there.
      if (window.matchMedia?.(PHONE_QUERY).matches)
        setStyle({ left: 0, width: (pane as HTMLElement).clientWidth, bottom });
      else {
        // Wide enough to read even over a narrow field, kept to its right edge.
        const width = Math.max(r.width, Math.min(460, (pane as HTMLElement).clientWidth - 32));
        setStyle({ left: Math.max(16, r.right - p.left - width), width, bottom });
      }
    };
    place();
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    window.visualViewport?.addEventListener("scroll", place);
    return () => {
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("scroll", place);
    };
  }, [anchor, open]);
  const self = useRef<HTMLElement>(null);
  // The prompts above the bar rise to clear the panel, so they need its height.
  useEffect(() => {
    const el = self.current,
      pane = el?.closest<HTMLElement>(".world-pane");
    if (!el || !pane) return;
    const ro = new ResizeObserver(() => pane.style.setProperty("--narrator-h", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <section
      ref={self}
      className={`narrator-panel${open ? " open" : ""}`}
      style={style}
      aria-label="Narrator"
      aria-hidden={!open}
      inert={!open}
    >
      <header>
        <span className="narrator-title">
          <i aria-hidden="true">✦</i> Narrator
        </span>
        <span className="narrator-tools">
          <button
            aria-label="Narration log"
            title="Narration log"
            onClick={onLog}
          >
            <ScrollText size={17} />
          </button>
          <button aria-label="Close narrator" onClick={onClose}>
            <ChevronDown size={19} />
          </button>
        </span>
      </header>
      <div className="narrator-body">
        {busy || (last && !last.text && !error) ? (
          <>
            <p className="narrator-said">{asked ?? last?.input}</p>
            <p className="narrator-busy" aria-live="polite">
              <span />
              <span />
              <span />
              <em>The narrator is working out what happens…</em>
            </p>
          </>
        ) : error ? (
          <p className="narrator-error">{error}</p>
        ) : last ? (
          <>
            <p className="narrator-said">{last.input}</p>
            <p>{last.text}</p>
          </>
        ) : (
          <>
            <p className="narrator-hint">
              Say what you try to do, or pick an idea below.
            </p>
            {suggestions && suggestions.length > 0 && onPick && (
              <div className="narrator-chips" role="group" aria-label="Suggested actions">
                {suggestions.map((line) => (
                  <button key={line} type="button" onClick={() => onPick(line)}>
                    {line}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
