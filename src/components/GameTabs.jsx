export default function GameTabs({ games, selectedGame, onSelect }) {
  return (
    <div className="tabs" role="tablist" aria-label="Games">
      {games.map((g, index) => {
        const isComingSoon = g.status === "coming-soon";
        const isActive = selectedGame === index;
        return (
          <button
            key={g.id}
            role="tab"
            aria-selected={isActive}
            className={`tab ${isActive ? "active" : ""} ${isComingSoon ? "tab-soon" : ""}`}
            onClick={() => onSelect(index)}
          >
            <span>{g.name}</span>
            {isComingSoon && <span className="pill-soon">Soon</span>}
          </button>
        );
      })}
    </div>
  );
}
