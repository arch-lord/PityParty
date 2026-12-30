import { formatDateTime } from "../utils/formatDateTime";
import { getLivestreamCountdown } from "../utils/livestreamCountdown";
import { getResetCountdown } from "../utils/resetCountdown";
import { getVersionCountdown } from "../utils/versionCountdown";

export default function GameHeader({ game }) {
  const resetTime = `${String(game.resetHour).padStart(2, "0")}:${String(
    game.resetMinute
  ).padStart(2, "0")}`;

  return (
    <div className="game-header">
      <div className="game-title-row">
        <div>
          <h2>{game.name}</h2>
          <p className="subtitle">
            Version <strong>{game.version}</strong>
            {game.serverLabel ? ` · ${game.serverLabel}` : ""}
          </p>
        </div>

        {game.source && (
          <a
            className="source-badge"
            href={game.source.url}
            target="_blank"
            rel="noreferrer"
          >
            Source: {game.source.name}
          </a>
        )}
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Version Ends In</span>
          <span className="stat-value version-timer">
            {getVersionCountdown(game.versionEnd)}
          </span>
          {game.versionEnd && (
            <span className="stat-sub">{formatDateTime(game.versionEnd)}</span>
          )}
        </div>

        <div className="stat-card">
          <span className="stat-label">Est. Livestream In</span>
          <span className="stat-value version-timer">
            {getLivestreamCountdown(
              game.versionEnd,
              game.livestreamDaysBeforeEnd
            )}
          </span>
          <span className="stat-sub">
            ~{game.livestreamDaysBeforeEnd} days before patch end
          </span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Next Daily Reset</span>
          <span className="stat-value reset-timer">
            {getResetCountdown(game.resetHour, game.resetMinute)}
          </span>
          <span className="stat-sub">Daily at {resetTime} IST</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">Last Synced</span>
          <span className="stat-value small-val">
            {game.lastUpdated ? formatDateTime(game.lastUpdated) : "Manual"}
          </span>
          <span className="stat-sub">
            {game.banners?.length || 0} banners · {game.events?.length || 0} events
          </span>
        </div>
      </div>
    </div>
  );
}
