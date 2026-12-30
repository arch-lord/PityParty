/**
 * weekday: 0 = Sunday, 1 = Monday, ..., 6 = Saturday
 */
export function getWeeklyReset(weekday = 1, resetHour = 1, resetMinute = 30) {
  const now = new Date();
  const nextReset = new Date(now);
  nextReset.setHours(resetHour, resetMinute, 0, 0);

  let daysUntil = (weekday - now.getDay() + 7) % 7;
  if (daysUntil === 0 && nextReset <= now) {
    daysUntil = 7;
  }
  nextReset.setDate(now.getDate() + daysUntil);

  const diff = nextReset - now;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  return `${days}d ${hours}h ${minutes}m`;
}
