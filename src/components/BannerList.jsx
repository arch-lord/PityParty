import { motion } from "framer-motion";
import { handleCardTiltMove, resetCardTilt } from "../utils/cardEffects";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getTimeUntil } from "../utils/timeUntil";
import SmartImage from "./SmartImage";

const BANNER_FALLBACK = "/images/fallbacks/banner-fallback.svg";

function formatTypeLabel(type) {
  if (type === "weapon") return "Weapon";
  if (type === "chronicled") return "Chronicled";
  return "Character";
}

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export default function BannerList({ banners, filter, onSelect }) {
  const withStatus = (banners || []).map((banner) => ({
    ...banner,
    status: getEventStatus(banner.start, banner.end),
  }));

  const filtered =
    filter === "ALL"
      ? withStatus
      : withStatus.filter((b) => b.status === filter);

  return (
    <section className="section">
      <h3>
        Banners <span className="section-count">{filtered.length}</span>
      </h3>

      {filtered.length === 0 ? (
        <p className="empty-text">No banners match the selected filter.</p>
      ) : (
        <div className="card-grid">
          {filtered.map((banner, index) => (
            <motion.div
              className="banner-card spotlight-card tilt-card reveal-card is-clickable"
              key={`${banner.name}-${banner.start || index}`}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: "some" }}
              transition={{
                duration: 0.42,
                delay: Math.min(index, 6) * 0.04,
                ease: [0.16, 1, 0.3, 1],
              }}
              onMouseMove={handleCardTiltMove}
              onMouseLeave={resetCardTilt}
              onClick={() => onSelect?.(banner)}
              style={
                banner.color ? { borderLeftColor: banner.color } : undefined
              }
            >
              <div className="banner-thumb-wrap">
                <SmartImage
                  src={banner.image}
                  fallbackSrc={BANNER_FALLBACK}
                  alt={banner.name}
                  className="banner-thumb"
                />
              </div>

              <div className="banner-body">
                <div className="card-top">
                  <h4>{banner.name}</h4>
                  <span
                    className={`status-badge status-${banner.status.toLowerCase()}`}
                  >
                    {banner.status}
                  </span>
                </div>

                <div className="tag-row">
                  <span className={`type-pill type-${banner.type || "character"}`}>
                    {formatTypeLabel(banner.type)}
                  </span>
                  {banner.version && (
                    <span className="version-pill">v{banner.version}</span>
                  )}
                </div>

                {banner.featured?.length > 0 && (
                  <p className="featured-line">
                    <strong>5★:</strong>{" "}
                    {banner.featured.map(capitalize).join(", ")}
                  </p>
                )}

                {banner.featuredRare?.length > 0 && (
                  <p className="featured-line muted">
                    <strong>4★:</strong>{" "}
                    {banner.featuredRare.map(capitalize).join(", ")}
                  </p>
                )}

                <div className="date-meta">
                  <p>
                    <strong>Start:</strong> {formatDateTime(banner.start)}
                  </p>
                  <p>
                    <strong>End:</strong> {formatDateTime(banner.end)}
                  </p>
                </div>

                {banner.status === "ACTIVE" && (
                  <p className="event-timer">
                    <strong>Time Left:</strong> {getTimeRemaining(banner.end)}
                  </p>
                )}

                {banner.status === "UPCOMING" && (
                  <p className="upcoming-timer">
                    <strong>Starts In:</strong> {getTimeUntil(banner.start)}
                  </p>
                )}

                {banner.url && (
                  <a
                    className="official-link"
                    href={banner.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Official Announcement{" "}
                    <span className="link-arrow" aria-hidden="true">↗</span>
                  </a>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
