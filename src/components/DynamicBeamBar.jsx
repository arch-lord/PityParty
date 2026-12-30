import { GOKU_BRAILLE_ART } from "../data/gokuArt";

const TOTAL_SEGMENTS = 14;

/**
 * Genuine Braille dot-art Goku firing ONE dynamic, animated Kamehameha
 * progress bar matching `percent` (0–100%).
 */
export default function DynamicBeamBar({ percent = 0, theme }) {
  const safePercent = Math.max(0, Math.min(100, Math.round(percent)));
  const filledCount = Math.round((safePercent / 100) * TOTAL_SEGMENTS);

  const primary = theme?.beamPrimary || "#38bdf8";
  const secondary = theme?.beamSecondary || "#0ea5e9";
  const tip = theme?.beamTip || "#e0f2fe";

  return (
    <div
      className="kamehameha-widget"
      style={{
        "--beam-primary": primary,
        "--beam-secondary": secondary,
        "--beam-tip": tip,
      }}
      role="progressbar"
      aria-valuenow={safePercent}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Event progress ${safePercent}%`}
      title={`Event progress: ${safePercent}% elapsed`}
    >
      <pre className="goku-dot-art" aria-hidden="true">
        {GOKU_BRAILLE_ART.join("\n")}
      </pre>

      <div className="kame-beam-shell">
        <div className="kame-beam-segments">
          {Array.from({ length: TOTAL_SEGMENTS }).map((_, i) => (
            <span
              key={i}
              className={`kame-seg ${i < filledCount ? "filled" : ""} ${
                i === filledCount - 1 ? "lead" : ""
              }`}
            />
          ))}
        </div>
        <span className="kame-pct">{safePercent}%</span>
      </div>
    </div>
  );
}
