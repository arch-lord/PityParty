export function getVersionCountdown(versionEnd) {
  if (!versionEnd) return "TBA";

  const now = new Date();
  const end = new Date(versionEnd);
  if (Number.isNaN(end.getTime())) return "TBA";

  const diff = end - now;
  if (diff <= 0) return "Version Ended";

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);

  return `${days}d ${hours}h ${minutes}m`;
}
