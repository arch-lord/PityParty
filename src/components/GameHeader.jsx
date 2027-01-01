import { AnimatePresence, motion, useScroll, useTransform } from "framer-motion";
import { Check, Clock } from "lucide-react";
import { useMemo } from "react";
import { makeChecklistKey } from "../hooks/useChecklist";
import { useScrambleText } from "../hooks/useScrambleText";
import { handleSpotlightMove } from "../utils/cardEffects";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getLivestreamCountdown } from "../utils/livestreamCountdown";
import { getProgress } from "../utils/progressBar";
import { getResetCountdown } from "../utils/resetCountdown";
import { getVersionCountdown } from "../utils/versionCountdown";
import SmartImage from "./SmartImage";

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

export default function GameHeader({
  game,
  motionEnabled = true,
  isDone,
  toggleDone,
  onSelectItem,
}) {
  const scrambledName = useScrambleText(game.name, 520);
  const scrambledVersion = useScrambleText(`VERSION ${game.version}`, 440);
  const resetTime = `${String(game.resetHour).padStart(2, "0")}:${String(
    game.resetMinute
  ).padStart(2, "0")}`;

  // Scroll-linked parallax depth on title & urgent stack
  const { scrollY } = useScroll();
  const titleY = useTransform(scrollY, [0, 500], [0, motionEnabled ? -22 : 0]);
  const stackY = useTransform(scrollY, [0, 600], [0, motionEnabled ? 36 : 0]);

  const activeBanners = (game.banners || []).filter(
    (b) => getEventStatus(b.start, b.end) === "ACTIVE"
  );
  const activeEventCount = (game.events || []).filter(
    (e) => getEventStatus(e.start, e.end) === "ACTIVE"
  ).length;

  // Top 3 most urgent active, unchecked items across Endgame, Events & Banners
  const topUrgent = useMemo(() => {
    const all = [];
    const pushList = (list, kind, checkKind) => {
      (list || []).forEach((item) => {
        if (!item.start || !item.end) return;
        if (getEventStatus(item.start, item.end) !== "ACTIVE") return;
        const endMs = new Date(item.end).getTime();
        if (Number.isNaN(endMs)) return;
        const key = makeChecklistKey(game.id, checkKind, item);
        if (isDone?.(key)) return;
        all.push({ kind, item, key, endMs });
      });
    };

    pushList(game.recurring, "recurring", "endgame");
    pushList(game.events, "event", "event");
    pushList(game.banners, "banner", "banner");

    all.sort((a, b) => a.endMs - b.endMs);
    return all.slice(0, 3);
  }, [game, isDone]);

  return (
    <section className="hero-split">
      <motion.div className="hero-left" style={{ y: titleY }}>
        <div className="hero-meta-row">
          <span className="hero-version-tag">{scrambledVersion}</span>
          {game.serverLabel && (
            <span className="hero-server-tag">{game.serverLabel}</span>
          )}
          {game.source && (
            <a
              className="source-badge"
              href={game.source.url}
              target="_blank"
              rel="noreferrer"
            >
              {game.source.name}
            </a>
          )}
        </div>

        <h2 className="hero-title scramble-heading">{scrambledName}</h2>

        <div className="hero-countdown-block">
          <span className="hero-countdown-label">PATCH ENDS IN</span>
          <div className="hero-countdown-value">
            {getVersionCountdown(game.versionEnd)}
          </div>
          {game.versionEnd && (
            <span className="hero-countdown-date">
              {formatDateTime(game.versionEnd)} · {activeBanners.length} live banners ·{" "}
              {activeEventCount} live events
            </span>
          )}
        </div>

        <div className="telemetry-strip">
          <div
            className="telemetry-cell spotlight-card"
            onMouseMove={handleSpotlightMove}
          >
            <span className="stat-label">Livestream In</span>
            <span className="stat-value version-timer">
              {getLivestreamCountdown(
                game.versionEnd,
                game.livestreamDaysBeforeEnd
              )}
            </span>
          </div>

          <div
            className="telemetry-cell spotlight-card"
            onMouseMove={handleSpotlightMove}
          >
            <span className="stat-label">Daily Reset</span>
            <span className="stat-value reset-timer">
              {getResetCountdown(game.resetHour, game.resetMinute)}
            </span>
            <span className="stat-sub">{resetTime} IST</span>
          </div>

          <div
            className="telemetry-cell spotlight-card"
            onMouseMove={handleSpotlightMove}
          >
            <span className="stat-label">Last Synced</span>
            <span className="stat-value small-val">
              {game.lastUpdated ? formatDateTime(game.lastUpdated) : "Manual"}
            </span>
            <span className="stat-sub">Auto every 6h</span>
          </div>
        </div>
      </motion.div>

      <motion.div className="urgent-hero-stack" style={{ y: stackY }}>
        <div className="urgent-stack-head">
          <Clock size={14} />
          <span>ENDING NEXT — TOP 3</span>
        </div>

        {topUrgent.length === 0 ? (
          <div className="urgent-hero-empty">
            All active timers cleared! You’re completely caught up.
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {topUrgent.map(({ kind, item, key, endMs }, idx) => {
              const hoursLeft = (endMs - Date.now()) / 3600000;
              const isCritical = hoursLeft <= 72;
              const isWarning = hoursLeft > 72 && hoursLeft <= 168;
              const progress = getProgress(item.start, item.end);

              return (
                <motion.div
                  layout
                  key={key}
                  initial={{ opacity: 0, x: 24 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 28, scale: 0.96 }}
                  transition={{
                    duration: 0.34,
                    delay: idx * 0.05,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`urgent-hero-card spotlight-card is-clickable ${
                    isCritical ? "is-critical" : isWarning ? "is-warning" : ""
                  }`}
                  onMouseMove={handleSpotlightMove}
                  onClick={() => onSelectItem?.({ kind, item })}
                >
                  <div className="urgent-hero-thumb-wrap">
                    <SmartImage
                      src={item.image}
                      fallbackSrc={FALLBACKS[kind]}
                      alt={item.name}
                      className="urgent-hero-thumb"
                    />
                  </div>

                  <div className="urgent-hero-body">
                    <div className="urgent-hero-top">
                      <span className="urgent-rank">#{idx + 1}</span>
                      <span className="urgent-hero-kind">
                        {KIND_LABELS[kind]}
                      </span>
                      <span
                        className={`urgent-hero-timer ${
                          isCritical ? "crit" : ""
                        }`}
                      >
                        {getTimeRemaining(item.end)}
                      </span>
                    </div>

                    <h4 className="urgent-hero-name">{item.name}</h4>

                    <div className="urgent-hero-bar">
                      <div
                        className="urgent-hero-bar-fill"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                  </div>

                  {toggleDone && (
                    <button
                      className="urgent-quick-done"
                      title="Mark done (hide from Ending Next)"
                      aria-label={`Mark ${item.name} done`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleDone(key);
                      }}
                    >
                      <Check size={15} />
                    </button>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </motion.div>
    </section>
  );
}
