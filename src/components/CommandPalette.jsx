import { motion } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";

export default function CommandPalette({
  open,
  onClose,
  games,
  onSelectGame,
  onSelectFilter,
  onOpenEndingSoon,
  zenMode,
  onToggleZen,
}) {
  const [query, setQuery] = useState("");
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const commands = useMemo(() => {
    const list = [
      {
        id: "ending-soon-7d",
        group: "Radar",
        label: "Ending in 7 Days (All Games)",
        meta: "7D",
        action: () => {
          onOpenEndingSoon?.();
          onClose();
        },
      },
      ...games.map((g, idx) => ({
        id: `game-${g.id}`,
        group: "Switch Game",
        label: g.name,
        meta: g.status === "live" ? `v${g.version}` : "Soon",
        action: () => {
          onSelectGame(idx);
          onClose();
        },
      })),
      ...["ACTIVE", "UPCOMING", "ENDED", "ALL"].map((f) => ({
        id: `filter-${f}`,
        group: "Filter",
        label: `Show ${f.charAt(0) + f.slice(1).toLowerCase()}`,
        meta: "VIEW",
        action: () => {
          onSelectFilter(f);
          onClose();
        },
      })),
      {
        id: "zen",
        group: "Showcase",
        label: zenMode ? "Exit Ambient Canvas Mode" : "Enter Ambient Canvas Mode",
        meta: "ZEN",
        action: () => {
          onToggleZen();
          onClose();
        },
      },
      {
        id: "github",
        group: "Links",
        label: "Open GitHub Repository",
        meta: "↗",
        action: () => {
          window.open("https://github.com/arch-lord/PityParty", "_blank", "noreferrer");
          onClose();
        },
      },
    ];

    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        c.group.toLowerCase().includes(q)
    );
  }, [games, query, zenMode, onSelectGame, onSelectFilter, onOpenEndingSoon, onToggleZen, onClose]);

  if (!open) return null;

  return (
    <motion.div
      className="palette-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onClick={onClose}
    >
      <motion.div
        className="palette-panel hud-frame"
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        initial={{ opacity: 0, scale: 0.94, y: -14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: -8 }}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="palette-input-row">
          <span className="palette-prompt" aria-hidden="true">⌘</span>
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to game, filter, or showcase mode…"
          />
          <button className="palette-esc" onClick={onClose}>ESC</button>
        </div>

        <div className="palette-list">
          {commands.length === 0 ? (
            <div className="palette-empty">No matching commands.</div>
          ) : (
            commands.map((cmd) => (
              <button
                key={cmd.id}
                className="palette-item"
                onClick={cmd.action}
              >
                <span className="palette-group">{cmd.group}</span>
                <span className="palette-label">{cmd.label}</span>
                <span className="palette-meta">{cmd.meta}</span>
              </button>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
