import { getEventStatus } from "../utils/eventStatus";

export default function LiveTicker({ game }) {
  const activeItems = [
    ...(game.banners || [])
      .filter((b) => getEventStatus(b.start, b.end) === "ACTIVE")
      .map((b) => ({ kind: "BANNER", name: b.name })),
    ...(game.events || [])
      .filter((e) => getEventStatus(e.start, e.end) === "ACTIVE")
      .map((e) => ({ kind: "EVENT", name: e.name })),
  ];

  if (activeItems.length === 0) return null;

  // Duplicate list once so the horizontal marquee loops seamlessly
  const loop = [...activeItems, ...activeItems];

  return (
    <div className="live-ticker" aria-label="Active banners and events">
      <div className="ticker-badge">
        <span className="ticker-dot" aria-hidden="true" />
        LIVE
      </div>
      <div className="ticker-viewport">
        <div className="ticker-track">
          {loop.map((item, idx) => (
            <span className="ticker-item" key={`${item.name}-${idx}`}>
              <span className="ticker-kind">{item.kind}</span>
              <span className="ticker-name">{item.name}</span>
              <span className="ticker-sep" aria-hidden="true">✦</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
