export function getResetCountdown(hour, minute) {
  const now = new Date();

  const reset = new Date();

  reset.setHours(hour);
  reset.setMinutes(minute);
  reset.setSeconds(0);
  reset.setMilliseconds(0);

  if (reset <= now) {
    reset.setDate(reset.getDate() + 1);
  }

  const diff = reset - now;

  const hours = Math.floor(diff / (1000 * 60 * 60));

  const minutes = Math.floor(
    (diff % (1000 * 60 * 60)) /
    (1000 * 60)
  );

  const seconds = Math.floor(
    (diff % (1000 * 60)) /
    1000
  );

  return `${hours}h ${minutes}m ${seconds}s`;
}