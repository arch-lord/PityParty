import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "pityparty_checklist_v1";

function loadMap() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function makeChecklistKey(gameId, kind, item) {
  return `${gameId}:${kind}:${item.name}:${item.start || "recurring"}`;
}

/**
 * Persists per-cycle completion state in localStorage.
 * Because each key includes the cycle's `start` timestamp, a brand-new
 * Imaginarium Theater / Spiral Abyss / Tower of Adversity cycle automatically
 * appears unchecked without manual resetting!
 */
export function useChecklist() {
  const [checkedMap, setCheckedMap] = useState(loadMap);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(checkedMap));
    } catch {
      // Ignore quota / privacy mode errors
    }
  }, [checkedMap]);

  const isDone = useCallback(
    (key) => Boolean(checkedMap[key]),
    [checkedMap]
  );

  const toggleDone = useCallback((key) => {
    setCheckedMap((prev) => {
      const next = { ...prev };
      if (next[key]) delete next[key];
      else next[key] = Date.now();
      return next;
    });
  }, []);

  return { isDone, toggleDone };
}
