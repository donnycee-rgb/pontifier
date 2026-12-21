import { useEffect, useState } from "react";
import { countPending, subscribeOutbox } from "../../services/outbox.js";
import { getLastSync } from "../../services/offlineCache.js";
import "./ConnectionBar.css";

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);
  return online;
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString("en-KE", { hour: "2-digit", minute: "2-digit" });
}

// A small note at the bottom of the screen: offline status, when the saved data was last
// refreshed, and how many changes are waiting to be sent. Hidden when everything is in sync.
export function ConnectionBar() {
  const online = useOnline();
  const [pending, setPending] = useState(0);

  useEffect(() => {
    countPending().then(setPending).catch(() => {});
    return subscribeOutbox(setPending);
  }, []);

  if (online && pending === 0) return null;

  const lastSync = getLastSync();
  const waiting = pending === 1 ? "1 change" : `${pending} changes`;

  let text;
  if (!online) {
    const when = lastSync ? ` Showing saved data from ${formatTime(lastSync)}.` : "";
    text = pending > 0
      ? `You're offline.${when} ${waiting} waiting to sync once you're back online.`
      : `You're offline.${when} Changes will sync once you're back online.`;
  } else {
    text = `Sending ${waiting} saved on this device…`;
  }

  return (
    <div className={`connection-bar ${online ? "is-syncing" : "is-offline"}`} role="status" aria-live="polite">
      <span className="connection-bar-dot" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
