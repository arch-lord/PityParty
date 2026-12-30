import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getMonthlyReset } from "../utils/getMonthlyReset";
import { getTimeUntil } from "../utils/timeUntil";
import { getWeeklyReset } from "../utils/getWeeklyReset";
import SmartImage from "./SmartImage";

const ENDGAME_FALLBACK = "/images/fallbacks/endgame-fallback.svg";

export default function RecurringList({ items, resetHour, resetMinute }) {
  if (!items || items.length === 0) {
    return (
      <section className="section">
        <h3>Endgame &amp; Recurring</h3>
        <p className="empty-text">No recurring content tracked yet.</p>
      </section>
    );
  }

  return (
    <section className="section">
      <h3>Endgame &amp; Recurring</h3>
      <div className="card-grid">
        {items.map((content, index) => {
          const status =
            content.start && content.end
              ? getEventStatus(content.start, content.end)
              : null;

          return (
            <div
              className="recurring-card"
              key={`${content.name}-${content.start || index}`}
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
                {status && (
                  <span className={`status-badge status-${status.toLowerCase()}`}>
                    {status}
                  </span>
                )}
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
                </div>
              )}

              {content.description && (
                <p className="item-desc">{content.description}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
