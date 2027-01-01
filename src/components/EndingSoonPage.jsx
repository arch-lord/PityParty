import { AnimatePresence, motion } from "framer-motion";
import { Check, CheckCircle2, Clock, Flame } from "lucide-react";
import { useMemo, useState } from "react";
import { getGameTheme } from "../data/themes";
import { makeChecklistKey } from "../hooks/useChecklist";
import { handleSpotlightMove } from "../utils/cardEffects";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getProgress } from "../utils/progressBar";
import SmartImage from "./SmartImage";

const SEVEN_DAYS_HOURS = 168;
const CRITICAL_HOURS = 48;

const FALLBACKS = {
  banner: "/images/fallbacks/banner-fallback.svg",
  event: "/images/fallbacks/event-fallback.svg",
  recurring: "/images/fallbacks/endgame-fallback.svg",
};

const KIND_LABELS = {
  recurring: "ENDGAME",
  event: "EVENT",
  banner: "BANNER",
};

const TYPE_FILTERS = [
  { id: "ALL", label: "All (7d)" },
  { id: "CRITICAL", label: "Critical (≤48h)" },
  { id: "TODO", label: "Unchecked Only" },
  { id: "recurring", label: "Endgame" },
  { id: "event", label: "Events" },
  { id: "banner", label: "Banners" },
];

export default function EndingSoonPage({
  games,
  isDone,
  toggleDone,
  onSelectItem,
  onOpenGame,
}) {
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [gameFilter, setGameFilter] = useState("ALL");

  const allItems = useMemo(() => {
    const nowMs = Date.now();
    const collected = [];

    games.forEach((game, gameIndex) => {
      if (game.status !== "live") return;
      const theme = getGameTheme(game.id);

      const scan = (list, kind, checkKind) => {
        (list || []).forEach((item) => {
          if (!item.start || !item.end) return;
          if (getEventStatus(item.start, item.end) !== "ACTIVE") return;
          const endMs = new Date(item.end).getTime();
          if (Number.isNaN(endMs)) return;
          const hoursLeft = (endMs - nowMs) / 3600000;
          if (hoursLeft > 0 && hoursLeft <= SEVEN_DAYS_HOURS) {
            const key = makeChecklistKey(game.id, checkKind, item);
            collected.push({
              key,
              game,
              gameIndex,
              theme,
              kind,
              item,
              endMs,
              hoursLeft,
            });
          }
        });
      };

      scan(game.recurring, "recurring", "endgame");
      scan(game.events, "event", "event");
      scan(game.banners, "banner", "banner");
    });

    collected.sort((a, b) => a.endMs - b.endMs);
    return collected;
  }, [games]);

  const gamesWithItems = useMemo(() => {
    const seen = new Map();
    allItems.forEach((entry) => {
      if (!seen.has(entry.game.id)) seen.set(entry.game.id, entry.game);
    });
    return Array.from(seen.values());
  }, [allItems]);

  const summary = useMemo(() => {
    let unchecked = 0;
    let critical = 0;
    allItems.forEach((e) => {
      const done = isDone(e.key);
      if (!done) unchecked += 1;
      if (!done && e.hoursLeft <= CRITICAL_HOURS) critical += 1;
    });
    return { total: allItems.length, unchecked, critical, games: gamesWithItems.length };
  }, [allItems, isDone, gamesWithItems]);

  const filtered = useMemo(() => {
    return allItems.filter((entry) => {
      if (gameFilter !== "ALL" && entry.game.id !== gameFilter) return false;
      const done = isDone(entry.key);
      if (typeFilter === "CRITICAL") return !done && entry.hoursLeft <= CRITICAL_HOURS;
      if (typeFilter === "TODO") return !done;
      if (typeFilter !== "ALL") return entry.kind === typeFilter;
      return true;
    });
  }, [allItems, gameFilter, typeFilter, isDone]);

  return (
    <section className="ending-page">
      <div className="ending-hero">
        <div className="hero-meta-row">
          <span className="hero-version-tag">CROSS-GAME RADAR</span>
          <span className="hero-server-tag">NEXT 7 DAYS</span>
        </div>
        <h2 className="hero-title scramble-heading">Ending Soon</h2>
        <p className="ending-sub">
          Every active endgame cycle, event, and banner expiring within the next{" "}
          <strong>7 days</strong> across all tracked games — sorted soonest first.
        </p>

        <div className="ending-kpis">
          <div className="telemetry-cell spotlight-card" onMouseMove={handleSpotlightMove}>
            <span className="stat-label">Ending ≤ 7 Days</span>
            <span className="stat-value">{summary.total}</span>
            <span className="stat-sub">{summary.unchecked} still unchecked</span>
          </div>

          <div
            className={`telemetry-cell spotlight-card ${
              summary.critical > 0 ? "kpi-critical" : ""
            }`}
            onMouseMove={handleSpotlightMove}
          >
            <span className="stat-label">Critical (≤ 48h)</span>
            <span className={`stat-value ${summary.critical > 0 ? "event-timer" : ""}`}>
              {summary.critical}
            </span>
            <span className="stat-sub">Do these first</span>
          </div>

          <div className="telemetry-cell spotlight-card" onMouseMove={handleSpotlightMove}>
            <span className="stat-label">Games With Deadlines</span>
            <span className="stat-value version-timer">{summary.games}</span>
            <span className="stat-sub">Auto-synced every 6h</span>
          </div>
        </div>
      </div>

      <div className="deck-surface hud-frame">
        <span className="hud-corner tl" aria-hidden="true" />
        <span className="hud-corner tr" aria-hidden="true" />
        <span className="hud-corner bl" aria-hidden="true" />
        <span className="hud-corner br" aria-hidden="true" />

        <div className="ending-filters">
          <div className="day-filter-bar">
            {TYPE_FILTERS.map((f) => (
              <button
                key={f.id}
                className={`filter-btn ${typeFilter === f.id ? "active" : ""}`}
                onClick={() => setTypeFilter(f.id)}
              >
                {f.label}
              </button>
            ))}
          </div>

          {gamesWithItems.length > 1 && (
            <div className="day-filter-bar">
              <button
                className={`filter-btn ${gameFilter === "ALL" ? "active" : ""}`}
                onClick={() => setGameFilter("ALL")}
              >
                All Games
              </button>
              {gamesWithItems.map((g) => (
                <button
                  key={g.id}
                  className={`filter-btn ${gameFilter === g.id ? "active" : ""}`}
                  onClick={() => setGameFilter(g.id)}
                >
                  {getGameTheme(g.id).shortName || g.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="ending-empty">
            <CheckCircle2 size={42} />
            <h3>You&apos;re all caught up!</h3>
            <p className="muted">
              Nothing matches this filter expiring within the next 7 days across
              your games.
            </p>
          </div>
        ) : (
          <div className="ending-list">
            <AnimatePresence mode="popLayout">
              {filtered.map((entry, idx) => {
                const { key, game, gameIndex, theme, kind, item, hoursLeft } = entry;
                const done = isDone(key);
                const isCritical = !done && hoursLeft <= CRITICAL_HOURS;
                const progress = getProgress(item.start, item.end);

                return (
                  <motion.div
                    layout
                    key={key}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 24, scale: 0.97 }}
                    transition={{
                      duration: 0.3,
                      delay: Math.min(idx, 10) * 0.03,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className={`ending-row spotlight-card is-clickable ${
                      done ? "is-done" : ""
                    } ${isCritical ? "is-critical" : ""}`}
                    onMouseMove={handleSpotlightMove}
                    onClick={() => onSelectItem?.({ kind, item })}
                    style={{ borderLeftColor: isCritical ? "#f87171" : theme.beamPrimary }}
                  >
                    <div className="ending-row-thumb-wrap">
                      <SmartImage
                        src={item.image}
                        fallbackSrc={FALLBACKS[kind]}
                        alt={item.name}
                        className="ending-row-thumb"
                      />
                    </div>

                    <div className="ending-row-body">
                      <div className="ending-row-tags">
                        <button
                          type="button"
                          className="ending-game-chip"
                          style={{
                            borderColor: theme.beamPrimary,
                            color: theme.beamPrimary,
                          }}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenGame?.(gameIndex);
                          }}
                          title={`Open ${game.name}`}
                        >
                          {theme.shortName || game.name}
                        </button>
                        <span className="urgent-hero-kind">{KIND_LABELS[kind]}</span>
                        {done && (
                          <span className="status-badge status-done">DONE</span>
                        )}
                        {isCritical && (
                          <span className="status-badge status-urgent">
                            <Flame size={10} /> ≤48H
                          </span>
                        )}
                      </div>

                      <h4 className="ending-row-title">{item.name}</h4>

                      <div className="ending-row-meta">
                        <span>Ends {formatDateTime(item.end)}</span>
                        <div className="urgent-hero-bar ending-bar">
                          <div
                            className="urgent-hero-bar-fill"
                            style={{ width: `${progress.percent}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="ending-row-right">
                      <div
                        className={`ending-row-timer ${
                          isCritical ? "crit" : done ? "muted" : ""
                        }`}
                      >
                        <Clock size={14} />
                        <span>{getTimeRemaining(item.end)}</span>
                      </div>

                      <button
                        type="button"
                        className={`ending-done-btn ${done ? "checked" : ""}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleDone(key);
                        }}
                      >
                        <Check size={14} />
                        <span>{done ? "Done" : "Mark Done"}</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
}
