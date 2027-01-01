import { MotionConfig, AnimatePresence, motion } from "framer-motion";
import Lenis from "lenis";
import { Calculator, CalendarClock, Clock, Command, Eye, Package, Pause, Play, Sparkles } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import AscensionCalculator from "./components/AscensionCalculator";
import BannerList from "./components/BannerList";
import BootSequence from "./components/BootSequence";
import CommandPalette from "./components/CommandPalette";
import ComingSoonCard from "./components/ComingSoonCard";
import CustomCursor from "./components/CustomCursor";
import DetailModal from "./components/DetailModal";
import EndingSoonPage from "./components/EndingSoonPage";
import EndingSoonWidget from "./components/EndingSoonWidget";
import EventList from "./components/EventList";
import GameHeader from "./components/GameHeader";
import GameTabs from "./components/GameTabs";
import InteractiveCanvas from "./components/InteractiveCanvas";
import ItemsBrowser from "./components/ItemsBrowser";
import LiveTicker from "./components/LiveTicker";
import MagneticButton from "./components/MagneticButton";
import RecurringList from "./components/RecurringList";
import ShaderBackdrop from "./components/ShaderBackdrop";
import UrgencyStrip from "./components/UrgencyStrip";
import { games } from "./data/games";
import { getGameTheme } from "./data/themes";
import { makeChecklistKey, useChecklist } from "./hooks/useChecklist";
import { getEventStatus } from "./utils/eventStatus";
import { useScrollProgress } from "./hooks/useScrollProgress";
import "./styles/themes.css";
import "./styles/micro.css";
import "./styles/awwwards.css";
import "./styles/phase2.css";
import "./styles/endingSoon.css";
import "./styles/pwa.css";
import "./App.css";

const FILTERS = [
  { id: "ACTIVE", label: "Active" },
  { id: "UPCOMING", label: "Upcoming" },
  { id: "ENDED", label: "Ended" },
  { id: "ALL", label: "All" },
];

const VIEWS = [
  { id: "timeline", label: "Timeline", icon: CalendarClock },
  { id: "items", label: "Items", icon: Package },
  { id: "calculator", label: "Calculator", icon: Calculator },
];

function formatClock(date) {
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function App() {
  const [selectedGame, setSelectedGame] = useState(0);
  const [pageMode, setPageMode] = useState(() => {
    const param = new URLSearchParams(window.location.search).get("view");
    if (param === "ending-soon") return "ending-soon";
    if (param === "widget") return "widget";
    return "game";
  });
  const [view, setView] = useState("timeline");
  const [filter, setFilter] = useState("ACTIVE");
  const [now, setNow] = useState(() => new Date());
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [motionEnabled, setMotionEnabled] = useState(true);
  const [selection, setSelection] = useState(null);
  const { isDone, toggleDone } = useChecklist();

  // Live ticking clock
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Lenis inertial smooth scrolling
  useEffect(() => {
    if (!motionEnabled) return;
    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId = null;
    const raf = (time) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [motionEnabled]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
      if (e.key === "Escape" && zenMode && !paletteOpen && !selection) {
        setZenMode(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zenMode, paletteOpen, selection]);

  const handleSelectGame = useCallback((idx) => {
    setSelectedGame(idx);
    setPageMode("game");
    setSelection(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const handleOpenEndingSoon = useCallback(() => {
    setPageMode("ending-soon");
    setSelection(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  // Live unchecked count of items ending in ≤ 7 days across ALL live games
  const ending7dCount = useMemo(() => {
    const nowMs = now.getTime();
    let count = 0;
    games.forEach((g) => {
      if (g.status !== "live") return;
      const scan = (list, checkKind) => {
        (list || []).forEach((item) => {
          if (!item.start || !item.end) return;
          if (getEventStatus(item.start, item.end) !== "ACTIVE") return;
          const hoursLeft = (new Date(item.end).getTime() - nowMs) / 3600000;
          if (hoursLeft > 0 && hoursLeft <= 168) {
            if (!isDone(makeChecklistKey(g.id, checkKind, item))) count += 1;
          }
        });
      };
      scan(g.recurring, "endgame");
      scan(g.events, "event");
      scan(g.banners, "banner");
    });
    return count;
  }, [now, isDone]);

  const game = games[selectedGame];
  const theme = getGameTheme(game.id);
  const scrollProgress = useScrollProgress();
  const hasGenshinDb = game.id === "genshin";

  // Dedicated ultra-lightweight phone/TV widget mode (`?view=widget`)
  if (pageMode === "widget") {
    return (
      <EndingSoonWidget
        games={games}
        isDone={isDone}
        toggleDone={toggleDone}
        onExpandFull={() => {
          window.history.replaceState({}, "", window.location.pathname);
          setPageMode("ending-soon");
        }}
      />
    );
  }

  return (
    <MotionConfig reducedMotion="never">
      <div
        className={`app ${zenMode ? "zen-mode" : ""} ${
          !motionEnabled ? "motion-paused" : ""
        }`}
        data-theme={theme.id}
      >
        <BootSequence />
        <CustomCursor enabled={motionEnabled} />

        <div className="scroll-progress-track" aria-hidden="true">
          <div
            className="scroll-progress-fill"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>

        <div className="theme-backdrop" aria-hidden="true" />
        <ShaderBackdrop themeId={theme.id} motionEnabled={motionEnabled} />
        <InteractiveCanvas themeId={theme.id} motionEnabled={motionEnabled} />
        <div className="film-grain" aria-hidden="true" />

        <div className="app-shell">
          <header className="topbar">
            <div className="brand-mark">
              <span className="hud-bracket" aria-hidden="true">[</span>
              <span>PITYPARTY</span>
              <span className="hud-bracket" aria-hidden="true">]</span>
            </div>

            <GameTabs
              games={games}
              selectedGame={pageMode === "game" ? selectedGame : -1}
              onSelect={handleSelectGame}
            />

            <div className="topbar-actions">
              <MagneticButton
                className={`radar-btn ${pageMode === "ending-soon" ? "is-active" : ""}`}
                onClick={handleOpenEndingSoon}
                title="All events, banners & endgame ending in the next 7 days across all games"
              >
                <Clock size={12} />
                <span>7D</span>
                {ending7dCount > 0 && (
                  <span className="radar-count">{ending7dCount}</span>
                )}
              </MagneticButton>

              <MagneticButton
                className="icon-chip"
                onClick={() => setPaletteOpen(true)}
                title="Command palette (Ctrl+K)"
              >
                <Command size={13} />
                <span>K</span>
              </MagneticButton>

              <MagneticButton
                className={`icon-chip ${!motionEnabled ? "is-muted" : ""}`}
                onClick={() => setMotionEnabled((prev) => !prev)}
                title={motionEnabled ? "Pause animations" : "Play animations"}
              >
                {motionEnabled ? <Pause size={12} /> : <Play size={12} />}
              </MagneticButton>

              <MagneticButton
                className={`icon-chip ${zenMode ? "is-active" : ""}`}
                onClick={() => setZenMode((prev) => !prev)}
                title={zenMode ? "Show dashboard (Esc)" : "Ambient canvas mode"}
              >
                {zenMode ? <Eye size={13} /> : <Sparkles size={13} />}
              </MagneticButton>

              <div className="topbar-clock" aria-label="Local time">
                <span className="clock-dot" aria-hidden="true" />
                <span>{formatClock(now)}</span>
              </div>
            </div>
          </header>

          <AnimatePresence mode="wait">
            <motion.main
              key={pageMode === "ending-soon" ? "ending-soon" : game.id}
              className="stage"
              initial={
                motionEnabled
                  ? { opacity: 0, y: 26, scale: 0.985, filter: "blur(6px)" }
                  : false
              }
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={
                motionEnabled
                  ? { opacity: 0, y: -18, scale: 0.99, filter: "blur(4px)" }
                  : undefined
              }
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            >
              {pageMode === "ending-soon" ? (
                <EndingSoonPage
                  games={games}
                  isDone={isDone}
                  toggleDone={toggleDone}
                  onSelectItem={setSelection}
                  onOpenGame={handleSelectGame}
                />
              ) : game.status === "coming-soon" ? (
                <div className="hud-frame coming-soon-shell">
                  <span className="hud-corner tl" aria-hidden="true" />
                  <span className="hud-corner tr" aria-hidden="true" />
                  <span className="hud-corner bl" aria-hidden="true" />
                  <span className="hud-corner br" aria-hidden="true" />
                  <ComingSoonCard game={game} />
                </div>
              ) : (
                <>
                  <GameHeader
                    game={game}
                    motionEnabled={motionEnabled}
                    isDone={isDone}
                    toggleDone={toggleDone}
                    onSelectItem={setSelection}
                  />
                  <UrgencyStrip
                    game={game}
                    isDone={isDone}
                    toggleDone={toggleDone}
                  />
                  <LiveTicker game={game} />

                  <div className="view-switcher" role="tablist" aria-label="Section">
                    {VIEWS.map((v) => {
                      const Icon = v.icon;
                      const active = view === v.id;
                      return (
                        <button
                          key={v.id}
                          role="tab"
                          aria-selected={active}
                          className={`view-tab ${active ? "active" : ""}`}
                          onClick={() => setView(v.id)}
                        >
                          {active && (
                            <motion.span
                              layoutId="activeViewPill"
                              className="view-pill-bg"
                              transition={{ type: "spring", stiffness: 420, damping: 32 }}
                            />
                          )}
                          <span className="view-tab-inner">
                            <Icon size={14} />
                            <span>{v.label}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="deck-surface hud-frame">
                    <span className="hud-corner tl" aria-hidden="true" />
                    <span className="hud-corner tr" aria-hidden="true" />
                    <span className="hud-corner bl" aria-hidden="true" />
                    <span className="hud-corner br" aria-hidden="true" />

                    {view === "timeline" && (
                      <>
                        <RecurringList
                          gameId={game.id}
                          items={game.recurring}
                          resetHour={game.resetHour}
                          resetMinute={game.resetMinute}
                          isDone={isDone}
                          toggleDone={toggleDone}
                          onSelect={(item) =>
                            setSelection({ kind: "recurring", item })
                          }
                        />

                        <div
                          className="filter-bar"
                          role="group"
                          aria-label="Filter items"
                        >
                          <span className="filter-label">SHOW</span>
                          {FILTERS.map((f) => (
                            <MagneticButton
                              key={f.id}
                              strength={0.18}
                              className={`filter-btn ${
                                filter === f.id ? "active" : ""
                              }`}
                              onClick={() => setFilter(f.id)}
                            >
                              {filter === f.id && (
                                <motion.span
                                  layoutId="activeFilterPill"
                                  className="filter-pill-bg"
                                  transition={{
                                    type: "spring",
                                    stiffness: 420,
                                    damping: 32,
                                  }}
                                />
                              )}
                              <span className="filter-btn-text">{f.label}</span>
                            </MagneticButton>
                          ))}
                        </div>

                        <BannerList
                          banners={game.banners}
                          filter={filter}
                          onSelect={(item) =>
                            setSelection({ kind: "banner", item })
                          }
                        />
                        <EventList
                          events={game.events}
                          filter={filter}
                          theme={theme}
                          onSelect={(item) =>
                            setSelection({ kind: "event", item })
                          }
                        />
                      </>
                    )}

                    {view === "items" &&
                      (hasGenshinDb ? (
                        <ItemsBrowser />
                      ) : (
                        <div className="coming-soon-card">
                          <span className="pill-soon large">Coming Soon</span>
                          <h3>{game.name} Items Database</h3>
                          <p className="muted">
                            Genshin Impact is live now with 523 items &amp; 120
                            domain-scheduled materials. WuWa Tracker wiki sync is
                            up next!
                          </p>
                        </div>
                      ))}

                    {view === "calculator" &&
                      (hasGenshinDb ? (
                        <AscensionCalculator />
                      ) : (
                        <div className="coming-soon-card">
                          <span className="pill-soon large">Coming Soon</span>
                          <h3>{game.name} Ascension Calculator</h3>
                          <p className="muted">
                            Genshin Impact is live now with all 130 characters.
                            Wuthering Waves resonator calculator is up next!
                          </p>
                        </div>
                      ))}
                  </div>
                </>
              )}
            </motion.main>
          </AnimatePresence>

          {zenMode && (
            <div className="zen-hint">
              Move cursor or click anywhere · Switch games above · Press ESC to
              return
            </div>
          )}
        </div>

        <AnimatePresence>
          {selection && (
            <DetailModal
              selection={selection}
              theme={theme}
              onClose={() => setSelection(null)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {paletteOpen && (
            <CommandPalette
              open={paletteOpen}
              onClose={() => setPaletteOpen(false)}
              games={games}
              onSelectGame={handleSelectGame}
              onSelectFilter={setFilter}
              onOpenEndingSoon={handleOpenEndingSoon}
              zenMode={zenMode}
              onToggleZen={() => setZenMode((prev) => !prev)}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}

export default App;
