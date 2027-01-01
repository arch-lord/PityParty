import { games } from "@shared/data/games";
import { getGameTheme } from "@shared/data/themes";
import { makeChecklistKey, useChecklist } from "@shared/hooks/useChecklist";
import { getTimeRemaining } from "@shared/utils/countdown";
import { getEventStatus } from "@shared/utils/eventStatus";
import { formatDateTime } from "@shared/utils/formatDateTime";
import { Check, Clock, Gamepad2, LayoutGrid } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import EndingSoonWidget from "./components/EndingSoonWidget";

const SEVEN_DAYS_HOURS = 168;

function PwaApp() {
  const [tab, setTab] = useState(() => {
    const view = new URLSearchParams(window.location.search).get("view");
    return view === "widget" ? "widget" : "7d";
  });
  const [now, setNow] = useState(() => new Date());
  const { isDone, toggleDone } = useChecklist();

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const urgent7d = useMemo(() => {
    const nowMs = now.getTime();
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
          if (hoursLeft > 0 && hoursLeft <= SEVEN_DAYS_HOURS) {
            list.push({
              key: makeChecklistKey(game.id, checkKind, item),
              game,
              theme,
              kind,
              item,
              endMs,
              hoursLeft,
            });
          }
        });
      };
      scan(game.recurring, "ENDGAME", "endgame");
      scan(game.events, "EVENT", "event");
      scan(game.banners, "BANNER", "banner");
    });
    list.sort((a, b) => a.endMs - b.endMs);
    return list;
  }, [now]);

  if (tab === "widget") {
    return (
      <EndingSoonWidget
        games={games}
        isDone={isDone}
        toggleDone={toggleDone}
        onExpandFull={() => setTab("7d")}
      />
    );
  }

  const liveGames = games.filter((g) => g.status === "live");
  const activeGame =
    tab === "genshin" || tab === "wuwa"
      ? liveGames.find((g) => g.id === tab)
      : null;

  return (
    <div className="pwa-root">
      <header className="pwa-header">
        <div>
          <h1 className="pwa-logo">[ PITYPARTY ]</h1>
          <span className="pwa-sub">Mobile · Foldable · Tablet · TV App</span>
        </div>
        <button
          className="pwa-widget-link"
          onClick={() => setTab("widget")}
        >
          Widget View
        </button>
      </header>

      <main className="pwa-main">
        {tab === "7d" && (
          <section className="pwa-section">
            <h2 className="pwa-heading">
              <Clock size={18} />
              Ending Next 7 Days ({urgent7d.length})
            </h2>

            {urgent7d.length === 0 ? (
              <div className="widget-empty">
                All caught up — nothing expiring in the next 7 days!
              </div>
            ) : (
              <div className="pwa-grid">
                {urgent7d.map(({ key, game, theme, kind, item, hoursLeft }) => {
                  const done = isDone(key);
                  const critical = !done && hoursLeft <= 48;
                  return (
                    <div
                      key={key}
                      className={`pwa-card ${critical ? "is-critical" : ""} ${
                        done ? "is-done" : ""
                      }`}
                      style={{
                        borderLeftColor: critical
                          ? "#f87171"
                          : theme.beamPrimary,
                      }}
                    >
                      <div className="pwa-card-top">
                        <span
                          className="pwa-chip"
                          style={{ color: theme.beamPrimary }}
                        >
                          {theme.shortName || game.name} · {kind}
                        </span>
                        <span className={`widget-timer ${critical ? "crit" : ""}`}>
                          {getTimeRemaining(item.end)}
                        </span>
                      </div>
                      <h3 className="pwa-card-title">{item.name}</h3>
                      <div className="pwa-card-foot">
                        <span className="pwa-date">
                          Ends {formatDateTime(item.end)}
                        </span>
                        <button
                          className={`pwa-done-btn ${done ? "checked" : ""}`}
                          onClick={() => toggleDone(key)}
                        >
                          <Check size={14} />
                          <span>{done ? "Done" : "Mark Done"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeGame && (
          <section className="pwa-section">
            <h2 className="pwa-heading">
              <Gamepad2 size={18} />
              {activeGame.name} · v{activeGame.version}
            </h2>
            <p className="pwa-date">
              Patch ends {formatDateTime(activeGame.versionEnd)}
            </p>

            <h3 className="pwa-subhead">Endgame Cycles</h3>
            <div className="pwa-grid">
              {(activeGame.recurring || [])
                .filter(
                  (r) =>
                    r.start &&
                    r.end &&
                    getEventStatus(r.start, r.end) === "ACTIVE"
                )
                .map((item) => {
                  const key = makeChecklistKey(activeGame.id, "endgame", item);
                  const done = isDone(key);
                  return (
                    <div
                      key={key}
                      className={`pwa-card ${done ? "is-done" : ""}`}
                    >
                      <div className="pwa-card-top">
                        <span className="pwa-chip">ENDGAME</span>
                        <span className="widget-timer">
                          {getTimeRemaining(item.end)}
                        </span>
                      </div>
                      <h3 className="pwa-card-title">{item.name}</h3>
                      <div className="pwa-card-foot">
                        <span className="pwa-date">
                          Ends {formatDateTime(item.end)}
                        </span>
                        <button
                          className={`pwa-done-btn ${done ? "checked" : ""}`}
                          onClick={() => toggleDone(key)}
                        >
                          <Check size={14} />
                          <span>{done ? "Done" : "Mark Done"}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>

            <h3 className="pwa-subhead">Active Banners &amp; Events</h3>
            <div className="pwa-grid">
              {[...(activeGame.banners || []), ...(activeGame.events || [])]
                .filter(
                  (x) =>
                    x.start &&
                    x.end &&
                    getEventStatus(x.start, x.end) === "ACTIVE"
                )
                .sort((a, b) => new Date(a.end) - new Date(b.end))
                .map((item) => (
                  <div className="pwa-card" key={`${item.name}-${item.start}`}>
                    <div className="pwa-card-top">
                      <span className="pwa-chip">
                        {item.category ? item.category.toUpperCase() : "BANNER"}
                      </span>
                      <span className="widget-timer">
                        {getTimeRemaining(item.end)}
                      </span>
                    </div>
                    <h3 className="pwa-card-title">{item.name}</h3>
                    <span className="pwa-date">
                      Ends {formatDateTime(item.end)}
                    </span>
                  </div>
                ))}
            </div>
          </section>
        )}
      </main>

      <nav className="pwa-bottom-nav" aria-label="App navigation">
        <button
          className={tab === "7d" ? "active" : ""}
          onClick={() => setTab("7d")}
        >
          <Clock size={18} />
          <span>7D</span>
        </button>
        <button
          className={tab === "widget" ? "active" : ""}
          onClick={() => setTab("widget")}
        >
          <LayoutGrid size={18} />
          <span>Widget</span>
        </button>
        <button
          className={tab === "genshin" ? "active" : ""}
          onClick={() => setTab("genshin")}
        >
          <Gamepad2 size={18} />
          <span>Genshin</span>
        </button>
        <button
          className={tab === "wuwa" ? "active" : ""}
          onClick={() => setTab("wuwa")}
        >
          <Gamepad2 size={18} />
          <span>WuWa</span>
        </button>
      </nav>
    </div>
  );
}

export default PwaApp;
