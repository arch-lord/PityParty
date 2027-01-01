import { motion } from "framer-motion";
import { getGameTheme } from "../data/themes";
import MagneticButton from "./MagneticButton";

export default function GameTabs({ games, selectedGame, onSelect }) {
  return (
    <nav className="tabs-scroller" role="tablist" aria-label="Games">
      {games.map((g, index) => {
        const isComingSoon = g.status === "coming-soon";
        const isActive = selectedGame === index;
        const theme = getGameTheme(g.id);
        return (
          <MagneticButton
            key={g.id}
            role="tab"
            strength={0.18}
            aria-selected={isActive}
            title={g.name}
            className={`tab ${isActive ? "active" : ""} ${isComingSoon ? "tab-soon" : ""}`}
            onClick={() => onSelect(index)}
          >
            {isActive && (
              <motion.span
                layoutId="activeGamePill"
                className="tab-pill-bg"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <span className="tab-label">{theme.shortName || g.name}</span>
            {isComingSoon && <span className="pill-soon">Soon</span>}
          </MagneticButton>
        );
      })}
    </nav>
  );
}
