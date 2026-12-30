export default function ComingSoonCard({ game }) {
  return (
    <div className="coming-soon-card">
      <div className="coming-soon-pills">
        <span className="pill-soon large">Coming Soon</span>
      </div>
      <h2>{game.name}</h2>
      <p>
        Automated version, banner, and event tracking for{" "}
        <strong>{game.name}</strong> isn&apos;t connected yet.
      </p>
      <p className="muted">
        Once an official schedule or community timeline feed is available, it
        will appear here automatically using the same dashboard layout.
      </p>
    </div>
  );
}
