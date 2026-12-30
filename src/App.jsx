import { useEffect, useState } from "react";
import BannerList from "./components/BannerList";
import ComingSoonCard from "./components/ComingSoonCard";
import EventList from "./components/EventList";
import GameHeader from "./components/GameHeader";
import GameTabs from "./components/GameTabs";
import RecurringList from "./components/RecurringList";
import { games } from "./data/games";
import { getGameTheme } from "./data/themes";
import "./styles/themes.css";
import "./App.css";

const FILTERS = [
  { id: "ACTIVE", label: "Active" },
  { id: "UPCOMING", label: "Upcoming" },
  { id: "ENDED", label: "Ended" },
  { id: "ALL", label: "All" },
];

function App() {
  const [selectedGame, setSelectedGame] = useState(0);
  const [filter, setFilter] = useState("ACTIVE");
  const [, setTick] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setTick((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const game = games[selectedGame];
  const theme = getGameTheme(game.id);

  return (
    <div className="app" data-theme={theme.id}>
      <div className="theme-backdrop" aria-hidden="true" />
      <div className="ambient-particles" aria-hidden="true">
        {theme.particles.map((glyph, idx) => (
          <span className="ambient-particle" key={`${theme.id}-${idx}`}>
            {glyph}
          </span>
        ))}
      </div>

      <header className="app-header">
        <h1>PITYPARTY</h1>
        <p className="app-tagline">
          Live version, banner &amp; event tracker — synced automatically
        </p>
      </header>

      <GameTabs
        games={games}
        selectedGame={selectedGame}
        onSelect={setSelectedGame}
      />

      <main key={game.id} className="game-card theme-enter">
        {game.status === "coming-soon" ? (
          <ComingSoonCard game={game} />
        ) : (
          <>
            <GameHeader game={game} />

            <RecurringList
              items={game.recurring}
              resetHour={game.resetHour}
              resetMinute={game.resetMinute}
            />

            <div className="filter-bar" role="group" aria-label="Filter items">
              <span className="filter-label">Show:</span>
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  className={`filter-btn ${filter === f.id ? "active" : ""}`}
                  onClick={() => setFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <BannerList banners={game.banners} filter={filter} />
            <EventList events={game.events} filter={filter} theme={theme} />
          </>
        )}
      </main>
    </div>
  );
}

export default App;
