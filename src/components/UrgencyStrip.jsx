import { AlertTriangle, Bell, BellRing, Check } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { makeChecklistKey } from "../hooks/useChecklist";
import { getTimeRemaining } from "../utils/countdown";
import { getEventStatus } from "../utils/eventStatus";

const URGENT_HOURS = 72; // Highlight anything ending within 3 days

export default function UrgencyStrip({ game, isDone, toggleDone }) {
  const [notifPerm, setNotifPerm] = useState(() =>
    typeof Notification !== "undefined" ? Notification.permission : "unsupported"
  );

  const urgentItems = useMemo(() => {
    const found = [];

    const scan = (list, kind) => {
      (list || []).forEach((item) => {
        if (!item.start || !item.end) return;
        if (getEventStatus(item.start, item.end) !== "ACTIVE") return;
        const hoursLeft = (new Date(item.end).getTime() - Date.now()) / 3600000;
        if (hoursLeft > 0 && hoursLeft <= URGENT_HOURS) {
          const key = makeChecklistKey(game.id, kind, item);
          if (!isDone(key)) {
            found.push({ kind, item, key, hoursLeft });
          }
        }
      });
    };

    scan(game.recurring, "endgame");
    scan(game.events, "event");
    scan(game.banners, "banner");

    found.sort((a, b) => a.hoursLeft - b.hoursLeft);
    return found;
  }, [game, isDone]);

  // Fire a gentle browser notification once per session if user opted in
  useEffect(() => {
    if (notifPerm !== "granted" || urgentItems.length === 0) return;
    const sentKey = `pityparty_notified_${game.id}_${new Date().toDateString()}`;
    if (window.sessionStorage.getItem(sentKey)) return;
    window.sessionStorage.setItem(sentKey, "1");
    const first = urgentItems[0];
    try {
      new Notification(`PityParty — Ending Soon in ${game.name}`, {
        body: `${first.item.name} ends in ${getTimeRemaining(first.item.end)}!`,
      });
    } catch {
      // Ignore if browser blocks background Notification constructor
    }
  }, [notifPerm, game.id, game.name, urgentItems]);

  const requestAlerts = async () => {
    if (typeof Notification === "undefined") return;
    const res = await Notification.requestPermission();
    setNotifPerm(res);
  };

  if (urgentItems.length === 0) return null;

  return (
    <div className="urgency-strip" role="alert">
      <div className="urgency-head">
        <div className="urgency-title">
          <AlertTriangle size={16} />
          <span>
            DON&apos;T MISS — {urgentItems.length} ending within {URGENT_HOURS}h
          </span>
        </div>

        {notifPerm === "default" && (
          <button className="notif-btn" onClick={requestAlerts}>
            <Bell size={13} />
            <span>Enable Reminders</span>
          </button>
        )}
        {notifPerm === "granted" && (
          <span className="notif-btn is-on">
            <BellRing size={13} />
            <span>Reminders On</span>
          </span>
        )}
      </div>

      <div className="urgency-list">
        {urgentItems.map(({ kind, item, key }) => (
          <div className="urgency-item" key={key}>
            <div className="urgency-item-info">
              <span className="urgency-kind">{kind.toUpperCase()}</span>
              <strong>{item.name}</strong>
              <span className="urgency-time">{getTimeRemaining(item.end)} left</span>
            </div>
            <button
              className="urgency-done-btn"
              onClick={() => toggleDone(key)}
              title="Mark as completed for this cycle"
            >
              <Check size={13} />
              <span>Mark Done</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
