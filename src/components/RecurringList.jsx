import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { useMemo } from "react";
import { makeChecklistKey } from "../hooks/useChecklist";
import { handleCardTiltMove, resetCardTilt } from "../utils/cardEffects";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getMonthlyReset } from "../utils/getMonthlyReset";
import { getTimeUntil } from "../utils/timeUntil";
import { getWeeklyReset } from "../utils/getWeeklyReset";
import SmartImage from "./SmartImage";

const ENDGAME_FALLBACK = "/images/fallbacks/endgame-fallback.svg";

export default function RecurringList({
  gameId,
  items,
  resetHour,
  resetMinute,
  onSelect,
  isDone,
  toggleDone,
}) {
  // Show ONE card per endgame mode (active cycle, or soonest upcoming if none
  // is active) and note the next cycle's start date neatly inside the card.
  const displayItems = useMemo(() => {
    const groups = new Map();
    (items || []).forEach((item) => {
      const key = item.name.toLowerCase();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    });

    const collapsed = [];
    groups.forEach((cycles) => {
      const sorted = [...cycles].sort((a, b) =>
        String(a.start || "").localeCompare(String(b.start || ""))
      );
      const active = sorted.find(
        (c) => c.start && c.end && getEventStatus(c.start, c.end) === "ACTIVE"
      );
      const primary =
        active ||
        sorted.find(
          (c) =>
            c.start && c.end && getEventStatus(c.start, c.end) === "UPCOMING"
        ) ||
        sorted[0];
      const nextCycle = sorted.find(
        (c) =>
          c !== primary &&
          c.start &&
          primary.start &&
          new Date(c.start) > new Date(primary.start)
      );
      collapsed.push({
        ...primary,
        nextStart: nextCycle?.start || null,
      });
    });

    return collapsed;
  }, [items]);

  if (displayItems.length === 0) {
    return (
      <section className="section">
        <h3>Endgame &amp; Recurring</h3>
        <p className="empty-text">No recurring content tracked yet.</p>
      </section>
    );
  }

  return (
    <section className="section">
      <h3>
        Endgame &amp; Recurring{" "}
        <span className="section-count">{displayItems.length}</span>
      </h3>
      <div className="card-grid">
        {displayItems.map((content, index) => {
          const status =
            content.start && content.end
              ? getEventStatus(content.start, content.end)
              : null;
          const checkKey = makeChecklistKey(gameId, "endgame", content);
          const done = isDone?.(checkKey) || false;
          const hoursLeft =
            content.end && status === "ACTIVE"
              ? (new Date(content.end).getTime() - Date.now()) / 3600000
              : Infinity;
          const endingSoon = status === "ACTIVE" && !done && hoursLeft <= 72;

          return (
            <motion.div
              className={`recurring-card spotlight-card tilt-card reveal-card is-clickable ${
                done ? "is-done" : ""
              } ${endingSoon ? "is-urgent" : ""}`}
              key={`${content.name}-${content.start || index}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.42,
                delay: Math.min(index, 6) * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              onMouseMove={handleCardTiltMove}
              onMouseLeave={resetCardTilt}
              onClick={() => onSelect?.(content)}
              style={
                content.color ? { borderLeftColor: content.color } : undefined
              }
            >
              <div className="endgame-thumb-wrap">
                <SmartImage
                  src={content.image}
                  fallbackSrc={ENDGAME_FALLBACK}
                  alt={content.name}
                  className="endgame-thumb"
                />
              </div>

              <div className="card-top">
                <h4>
                  {content.icon ? `${content.icon} ` : ""}
                  {content.name}
                </h4>
                <div className="tag-row">
                  {endingSoon && (
                    <span className="status-badge status-urgent">
                      ENDING SOON
                    </span>
                  )}
                  {done && (
                    <span className="status-badge status-done">DONE</span>
                  )}
                  {status && !done && !endingSoon && (
                    <span className={`status-badge status-${status.toLowerCase()}`}>
                      {status}
                    </span>
                  )}
                </div>
              </div>

              {content.type === "weekly" && content.resetWeekday !== undefined && (
                <p className="reset-timer">
                  Next Reset In:{" "}
                  {getWeeklyReset(content.resetWeekday, resetHour, resetMinute)}
                </p>
              )}

              {content.resetDay && content.type !== "weekly" && (
                <p className="reset-timer">
                  Next Reset In:{" "}
                  {getMonthlyReset(content.resetDay, resetHour, resetMinute)}
                </p>
              )}

              {content.start && content.end && (
                <div className="date-meta">
                  <p>
                    <strong>Start:</strong> {formatDateTime(content.start)}
                  </p>
                  <p>
                    <strong>End:</strong> {formatDateTime(content.end)}
                  </p>
                  {status === "ACTIVE" && (
                    <p className="event-timer">
                      <strong>Time Left:</strong> {getTimeRemaining(content.end)}
                    </p>
                  )}
                  {status === "UPCOMING" && (
                    <p className="upcoming-timer">
                      <strong>Starts In:</strong> {getTimeUntil(content.start)}
                    </p>
                  )}
                  {content.nextStart && (
                    <p className="muted" style={{ fontSize: "0.78rem" }}>
                      <strong>Next Cycle:</strong>{" "}
                      {formatDateTime(content.nextStart)}
                    </p>
                  )}
                </div>
              )}

              {content.description && (
                <p className="item-desc">{content.description}</p>
              )}

              {toggleDone && (
                <button
                  className={`check-cycle-btn ${done ? "checked" : ""}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleDone(checkKey);
                  }}
                >
                  <Check size={14} />
                  <span>{done ? "Completed This Cycle" : "Mark Cycle Done"}</span>
                </button>
              )}
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
