const COUNT = 5;
const PATH = "M12 21C5.4 15.9 2 12.4 2 8.2 2 5.1 4.4 3 7.1 3c2 0 3.8 1.1 4.9 3 1.1-1.9 2.9-3 4.9-3C19.6 3 22 5.1 22 8.2c0 4.2-3.4 7.7-10 12.8Z";

/** Health as five hearts, each filled by quarters. */
export function Hearts({ health, className }: { health: number; className: string }) {
  const h = Math.max(0, Math.min(100, health));
  return (
    <div className={className} role="img" aria-label={`Health ${Math.round(h)} of 100`} data-low={h <= 20 || undefined}>
      {Array.from({ length: COUNT }, (_, i) => {
        const full = Math.max(0, Math.min(1, (h / 100) * COUNT - i));
        return (
          <svg key={i} viewBox="0 0 24 24" aria-hidden="true">
            <path d={PATH} className="empty" />
            <path d={PATH} className="full" style={{ clipPath: `inset(0 ${(1 - Math.round(full * 4) / 4) * 100}% 0 0)` }} />
            <ellipse cx="7.4" cy="7.4" rx="2.1" ry="1.5" className="shine" style={{ opacity: full > 0.2 ? 1 : 0 }} />
          </svg>
        );
      })}
    </div>
  );
}
