export function getProgress(startDate, endDate) {
  const now = new Date();

  const start = new Date(startDate);
  const end = new Date(endDate);

  const total = end - start;
  const elapsed = now - start;

  if (elapsed <= 0) {
    return {
      percent: 0,
      bar: "░".repeat(20)
    };
  }

  if (elapsed >= total) {
    return {
      percent: 100,
      bar: "█".repeat(20)
    };
  }

  const percent = Math.floor(
    (elapsed / total) * 100
  );

  const filled = Math.floor(percent / 5);
  const empty = 20 - filled;

  return {
    percent,
    bar:
      "█".repeat(filled) +
      "░".repeat(empty)
  };
}