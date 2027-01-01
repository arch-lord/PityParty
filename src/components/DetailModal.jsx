import { motion } from "framer-motion";
import { useEffect } from "react";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";
import { formatDateTime } from "../utils/formatDateTime";
import { getProgress } from "../utils/progressBar";
import { getTimeUntil } from "../utils/timeUntil";
import DynamicBeamBar from "./DynamicBeamBar";
import SmartImage from "./SmartImage";

function capitalize(str) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const FALLBACKS = {
  banner: "/images/fallbacks/banner-fallback.svg",
  event: "/images/fallbacks/event-fallback.svg",
  recurring: "/images/fallbacks/endgame-fallback.svg",
};

export default function DetailModal({ selection, theme, onClose }) {
  useEffect(() => {
    if (!selection) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [selection, onClose]);

  if (!selection) return null;

  const { kind, item } = selection;
  const status =
    item.start && item.end ? getEventStatus(item.start, item.end) : null;
  const progress =
    item.start && item.end ? getProgress(item.start, item.end) : null;
  const fallback = FALLBACKS[kind] || FALLBACKS.event;

  return (
    <motion.div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={item.name}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      onClick={onClose}
    >
      <motion.div
        className="modal-panel hud-frame"
        initial={{ opacity: 0, scale: 0.92, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 14 }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        style={item.color ? { borderTopColor: item.color } : undefined}
      >
        <span className="hud-corner tl" aria-hidden="true" />
        <span className="hud-corner tr" aria-hidden="true" />
        <span className="hud-corner bl" aria-hidden="true" />
        <span className="hud-corner br" aria-hidden="true" />

        <button
          className="modal-close"
          onClick={onClose}
          aria-label="Close details"
        >
          ESC ✕
        </button>

        <div className="modal-hero">
          <SmartImage
            src={item.image}
            fallbackSrc={fallback}
            alt={item.name}
            className="modal-hero-img"
          />
          <div className="modal-hero-scrim" aria-hidden="true" />
          <div className="modal-hero-overlay">
            <div className="tag-row">
              <span className="type-pill">{kind.toUpperCase()}</span>
              {item.version && <span className="version-pill">v{item.version}</span>}
              {status && (
                <span className={`status-badge status-${status.toLowerCase()}`}>
                  {status}
                </span>
              )}
            </div>
            <h3>{item.icon ? `${item.icon} ` : ""}{item.name}</h3>
          </div>
        </div>

        <div className="modal-body">
          {item.description && (
            <p className="modal-desc">{item.description}</p>
          )}

          {item.featured?.length > 0 && (
            <p className="featured-line">
              <strong>5★ Featured:</strong>{" "}
              {item.featured.map(capitalize).join(", ")}
            </p>
          )}

          {item.featuredRare?.length > 0 && (
            <p className="featured-line muted">
              <strong>4★ Featured:</strong>{" "}
              {item.featuredRare.map(capitalize).join(", ")}
            </p>
          )}

          {item.start && item.end && (
            <div className="modal-schedule">
              <div>
                <span className="stat-label">Starts</span>
                <strong>{formatDateTime(item.start)}</strong>
              </div>
              <div>
                <span className="stat-label">Ends</span>
                <strong>{formatDateTime(item.end)}</strong>
              </div>
              <div>
                <span className="stat-label">
                  {status === "ACTIVE" ? "Time Left" : status === "UPCOMING" ? "Starts In" : "Status"}
                </span>
                <strong
                  className={
                    status === "ACTIVE"
                      ? "event-timer"
                      : status === "UPCOMING"
                      ? "upcoming-timer"
                      : "muted"
                  }
                >
                  {status === "ACTIVE"
                    ? getTimeRemaining(item.end)
                    : status === "UPCOMING"
                    ? getTimeUntil(item.start)
                    : "Ended"}
                </strong>
              </div>
            </div>
          )}

          {status === "ACTIVE" && progress && (
            <div className="modal-progress-wrap">
              <DynamicBeamBar percent={progress.percent} theme={theme} />
            </div>
          )}

          {item.url && (
            <a
              className="modal-cta"
              href={item.url}
              target="_blank"
              rel="noreferrer"
            >
              Open Official Announcement{" "}
              <span className="link-arrow" aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
