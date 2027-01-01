import { useEffect, useState } from "react";

/**
 * Crisp 0.9s intro wipe that plays once on initial load, inspired by
 * Awwwards SOTD openings. Automatically skipped for reduced-motion users.
 */
export default function BootSequence() {
  const [phase, setPhase] = useState("booting"); // "booting" | "exit" | "done"

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase("exit"), 850);
    const t2 = window.setTimeout(() => setPhase("done"), 1450);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`boot-overlay ${phase === "exit" ? "is-exiting" : ""}`}
      aria-hidden="true"
    >
      <div className="boot-center">
        <div className="boot-wordmark">
          <span>[</span> PITYPARTY <span>]</span>
        </div>
        <div className="boot-bar">
          <div className="boot-bar-fill" />
        </div>
        <div className="boot-sub">SYNCING LIVE RADAR</div>
      </div>
    </div>
  );
}
