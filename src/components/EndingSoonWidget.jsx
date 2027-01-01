import { Check, Clock, Maximize2 } from "lucide-react";
import { useMemo } from "react";
import { getGameTheme } from "../data/themes";
import { makeChecklistKey } from "../hooks/useChecklist";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";

/**
 * Ultra-compact widget layout (`?view=widget`) built for phone home-screen
 * shortcuts, Android/KWGT WebViews, foldable split-panes & TV corner panels.
 */
export default function EndingSoonWidget({
  games,
  isDone,
  toggleDone,
  onExpandFull,
}) {
  const items = useMemo(() => {
    const nowMs = Date.now();
    const list = [];

    games.forEach((game) => {
      if (game.status !== "live") return;
      const theme = getGameTheme(game.id);
      const scan = (arr, kind, checkKind) => {
        (arr || []).forEach((item) => {
          if (!item.start || !item.end) return;
          if (getEventStatus(item.start, item.end) !== "ACTIVE") return;
          const endMs = new Date(item.end).getTime();
          if (Number.isNaN(endMs)) return;
          const hoursLeft = (endMs - nowMs) / 3600000;
          if (hoursLeft > 0 && hoursLeft <= 168) {
            const key = makeChecklistKey(game.id, checkKind, item);
            if (!isDone(key)) {
              list.push({ key, game, theme, kind, item, endMs, hoursLeft });
            }
          }
        });
      };
      scan(game.recurring, "ENDGAME", "endgame");
      scan(game.events, "EVENT", "event");
      scan(game.banners, "BANNER", "banner");
    });

    list.sort((a, b) => a.endMs - b.endMs);
    return list.slice(0, 6);
  }, [games, isDone]);

  return (
    <div className="widget-shell">
      <div className="widget-card">
        <div className="widget-head">
          <div className="widget-title">
            <Clock size={14} />
            <span>PITYPARTY · 7D</span>
          </div>
          <button
            className="widget-expand-btn"
            onClick={onExpandFull}
            title="Open full dashboard"
          >
            <Maximize2 size={13} />
            <span>Full App</span>
          </button>
        </div>

        {items.length === 0 ? (
          <div className="widget-empty">
            All caught up — nothing urgent in the next 7 days!
          </div>
        ) : (
          <div className="widget-list">
            {items.map(({ key, game, theme, kind, item, hoursLeft }) => {
              const critical = hoursLeft <= 48;
              return (
                <div
                  key={key}
                  className={`widget-row ${critical ? "is-critical" : ""}`}
                  style={{ borderLeftColor: critical ? "#f87171" : theme.beamPrimary }}
                >
                  <div className="widget-row-main">
                    <div className="widget-row-meta">
                      <span style={{ color: theme.beamPrimary }}>
                        {theme.shortName || game.name}
                      </span>
                      <span>·</span>
                      <span>{kind}</span>
                    </div>
                    <strong className="widget-row-name">{item.name}</strong>
                  </div>

                  <div className="widget-row-end">
                    <span className={`widget-timer ${critical ? "crit" : ""}`}>
                      {getTimeRemaining(item.end)}
                    </span>
                    <button
                      className="widget-check-btn"
                      aria-label={`Mark ${item.name} done`}
                      onClick={() => toggleDone(key)}
                    >
                      <Check size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
