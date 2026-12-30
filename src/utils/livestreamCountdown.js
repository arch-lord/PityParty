export function getLivestreamCountdown(versionEnd, livestreamDaysBeforeEnd = 11) {
  if (!versionEnd) return "TBA";

  const now = new Date();
  const livestreamDate = new Date(versionEnd);
  if (Number.isNaN(livestreamDate.getTime())) return "TBA";

  livestreamDate.setDate(livestreamDate.getDate() - livestreamDaysBeforeEnd);
  const diff = livestreamDate - now;

  if (diff <= 0) return "Livestream Available";

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);

  return `${days}d ${hours}h`;
}
