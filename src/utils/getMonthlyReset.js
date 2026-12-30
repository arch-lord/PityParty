export function getMonthlyReset(resetDay, resetHour = 1, resetMinute = 30) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  let nextReset = new Date(
    currentYear,
    currentMonth,
    resetDay,
    resetHour,
    resetMinute,
    0
  );

  if (now >= nextReset) {
    nextReset = new Date(
      currentYear,
      currentMonth + 1,
      resetDay,
      resetHour,
      resetMinute,
      0
    );
  }

  const diff = nextReset - now;
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

  return `${days}d ${hours}h ${minutes}m`;
}
