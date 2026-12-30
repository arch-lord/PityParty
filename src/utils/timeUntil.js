export function getTimeUntil(startDate) {
  const now = new Date();
  const start = new Date(startDate);

  const diff = start - now;

  if (diff <= 0) {
    return "Started";
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  const hours = Math.floor(
    (diff % (1000 * 60 * 60 * 24)) /
    (1000 * 60 * 60)
  );

  const minutes = Math.floor(
    (diff % (1000 * 60 * 60)) /
    (1000 * 60)
  );

  return `${days}d ${hours}h ${minutes}m`;
}