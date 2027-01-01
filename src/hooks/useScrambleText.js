import { useEffect, useState } from "react";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789✦◈⚡#/";

/**
 * Decodes `text` with a crisp Awwwards / terminal-style kinetic scramble
 * whenever `text` changes (e.g., switching game tabs).
 */
export function useScrambleText(text, durationMs = 520) {
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!text) {
      setDisplay(text);
      return;
    }

    let frame = 0;
    const totalFrames = Math.max(12, Math.round(durationMs / 24));

    const timer = window.setInterval(() => {
      frame += 1;
      const revealCount = Math.floor((frame / totalFrames) * text.length);

      const next = text
        .split("")
        .map((ch, idx) => {
          if (ch === " " || ch === "·" || ch === ":") return ch;
          if (idx < revealCount) return ch;
          return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        })
        .join("");

      setDisplay(next);

      if (frame >= totalFrames) {
        setDisplay(text);
        window.clearInterval(timer);
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [text, durationMs]);

  return display;
}
