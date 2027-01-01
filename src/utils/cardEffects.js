/**
 * Zero-re-render pointer physics for cards:
 *   - updates `--mx` / `--my` spotlight coordinates
 *   - updates gentle 3D perspective tilt (`--rx` / `--ry`)
 */
export function handleSpotlightMove(event) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  el.style.setProperty("--mx", `${x}px`);
  el.style.setProperty("--my", `${y}px`);
}

export function handleCardTiltMove(event) {
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  const px = (x / rect.width) - 0.5;
  const py = (y / rect.height) - 0.5;

  el.style.setProperty("--mx", `${x}px`);
  el.style.setProperty("--my", `${y}px`);
  el.style.setProperty("--ry", `${(px * 6).toFixed(2)}deg`);
  el.style.setProperty("--rx", `${(-py * 5).toFixed(2)}deg`);
}

export function resetCardTilt(event) {
  const el = event.currentTarget;
  el.style.setProperty("--rx", "0deg");
  el.style.setProperty("--ry", "0deg");
}
