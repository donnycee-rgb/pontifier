import { useEffect, useState } from "react";
import { countPending, subscribeOutbox, flushOutbox } from "../../services/outbox.js";
import "./SyncStatus.css";

// Shows how many actions are waiting to sync, and whether the browser is offline.
// Hidden when everything is online and nothing is waiting.
export function SyncStatus() {
  const [pending, setPending] = useState(0);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const unsubscribe = subscribeOutbox((n) => {
      if (alive) setPending(n);
    });
    countPending().then((n) => {
      if (alive) setPending(n);
    });
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      alive = false;
      unsubscribe();
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  if (online && pending === 0) return null;

  async function syncNow() {
    setBusy(true);
    try {
      await flushOutbox();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`sync-status ${online ? "" : "is-offline"}`} role="status">
      <span className="sync-dot" aria-hidden="true" />
      <span className="sync-text">
        {online ? `${pending} waiting to sync` : `Offline${pending ? ` · ${pending} saved` : ""}`}
      </span>
      {online && pending > 0 ? (
        <button type="button" className="sync-action" onClick={syncNow} disabled={busy}>
          {busy ? "Syncing…" : "Sync now"}
        </button>
      ) : null}
    </div>
  );
}
