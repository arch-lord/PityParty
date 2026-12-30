export function getEventStatus(startDate, endDate) {
  if (!startDate || !endDate) return "TBA";

  const now = new Date();
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "TBA";
  }

  if (now < start) return "UPCOMING";
  if (now > end) return "ENDED";
  return "ACTIVE";
}
