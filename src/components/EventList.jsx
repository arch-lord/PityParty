import { motion } from "framer-motion";
import { handleSpotlightMove } from "../utils/cardEffects";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getProgress } from "../utils/progressBar";
import { getTimeUntil } from "../utils/timeUntil";
import DynamicBeamBar from "./DynamicBeamBar";
import SmartImage from "./SmartImage";

const EVENT_FALLBACK = "/images/fallbacks/event-fallback.svg";

const CATEGORY_LABELS = {
  event: "Event",
  "battle-pass": "Battle Pass",
  "double-rewards": "Double Drops",
  "login-event": "Login Event",
  "web-event": "Web Event",
};

export default function EventList({ events, filter, theme, onSelect }) {
  const withStatus = (events || []).map((event) => ({
    ...event,
    status: getEventStatus(event.start, event.end),
  }));

  const filtered =
    filter === "ALL"
      ? withStatus
      : withStatus.filter((e) => e.status === filter);

  return (
    <section className="section">
      <h3>
        Events <span className="section-count">{filtered.length}</span>
      </h3>

      {filtered.length === 0 ? (
        <p className="empty-text">No events match the selected filter.</p>
      ) : (
        filtered.map((event, index) => {
          const progress = getProgress(event.start, event.end);
          const categoryLabel =
            CATEGORY_LABELS[event.category] || event.category || "Event";

          return (
            <motion.div
              className="event-card spotlight-card reveal-card is-clickable"
              key={`${event.name}-${event.start || index}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.42,
                delay: Math.min(index, 6) * 0.045,
                ease: [0.16, 1, 0.3, 1],
              }}
              onMouseMove={handleSpotlightMove}
              onClick={() => onSelect?.(event)}
              style={
                event.color ? { borderLeftColor: event.color } : undefined
              }
            >
              <div className="card-top">
                <h4>{event.name}</h4>
                <div className="tag-row">
                  <span className="category-pill">{categoryLabel}</span>
                  <span
                    className={`status-badge status-${event.status.toLowerCase()}`}
                  >
                    {event.status}
                  </span>
                </div>
              </div>

              {event.description && (
                <p className="item-desc">{event.description}</p>
              )}

              <div className="event-layout">
                <div className="event-thumb-wrap">
                  <SmartImage
                    src={event.image}
                    fallbackSrc={EVENT_FALLBACK}
                    alt={event.name}
                    className="event-thumb"
                  />
                </div>

                <div className="event-info">
                  <p>
                    <strong>Start:</strong> {formatDateTime(event.start)}
                  </p>
                  <p>
                    <strong>End:</strong> {formatDateTime(event.end)}
                  </p>

                  {event.status === "ACTIVE" && (
                    <p className="event-timer">
                      <strong>Time Left:</strong> {getTimeRemaining(event.end)}
                    </p>
                  )}

                  {event.status === "UPCOMING" && (
                    <p className="upcoming-timer">
                      <strong>Starts In:</strong> {getTimeUntil(event.start)}
                    </p>
                  )}

                  {event.status === "ENDED" && (
                    <p className="muted">
                      <strong>Status:</strong> Ended
                    </p>
                  )}

                  {event.url && (
                    <a
                      className="official-link"
                      href={event.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Official Details{" "}
                      <span className="link-arrow" aria-hidden="true">↗</span>
                    </a>
                  )}
                </div>

                {event.status === "ACTIVE" && (
                  <DynamicBeamBar percent={progress.percent} theme={theme} />
                )}
              </div>
            </motion.div>
          );
        })
      )}
    </section>
  );
}
