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

export default function EventList({ events, filter, theme }) {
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
            <div
              className="event-card"
              key={`${event.name}-${event.start || index}`}
              style={event.color ? { borderLeftColor: event.color } : undefined}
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
                    >
                      Official Details ↗
                    </a>
                  )}
                </div>

                {event.status === "ACTIVE" && (
                  <DynamicBeamBar percent={progress.percent} theme={theme} />
                )}
              </div>
            </div>
          );
        })
      )}
    </section>
  );
}
