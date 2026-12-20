import { useEffect, useState } from "react";
import { Button } from "../../components/ui/Button";
import {
  fetchPushPublicKey,
  savePushSubscription,
  removePushSubscription,
} from "../../services/notifications.service.js";

// Browsers need the public key as bytes, not text
function urlBase64ToUint8Array(base64) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

const note = { margin: 0, color: "var(--ink-2)", fontSize: "0.875rem", lineHeight: 1.5 };

const supported =
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

function isIos() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

function isInstalled() {
  return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
}

export function PhoneReminders() {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!supported) return undefined;
    let cancelled = false;
    navigator.serviceWorker.ready
      .then((reg) => reg.pushManager.getSubscription())
      .then((sub) => {
        if (!cancelled) setEnabled(Boolean(sub));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function turnOn() {
    setBusy(true);
    setMsg("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMsg("Notifications are blocked. Allow them in your phone or browser settings, then try again.");
        return;
      }
      const publicKey = await fetchPushPublicKey();
      if (!publicKey) {
        setMsg("Reminders are not set up on the server yet.");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      await savePushSubscription(sub.toJSON());
      setEnabled(true);
      setMsg("Reminders are on for this device.");
    } catch (err) {
      setMsg(err.message || "Could not turn on reminders.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    setMsg("");
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await removePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
      setEnabled(false);
      setMsg("Reminders are off on this device.");
    } catch (err) {
      setMsg(err.message || "Could not turn off reminders.");
    } finally {
      setBusy(false);
    }
  }

  let body;
  if (!supported) {
    body = <p style={note}>Phone reminders work once the app is installed to your home screen.</p>;
  } else if (isIos() && !isInstalled()) {
    body = (
      <p style={note}>
        On iPhone, first add Campaign HQ to your home screen (Share, then Add to Home Screen). Open it from there,
        then turn reminders on.
      </p>
    );
  } else {
    body = (
      <>
        <p style={note}>
          Up to four reminders a day: your morning call list and overdue calls, at 8, 11, 2 and 5.
        </p>
        <div>
          {enabled ? (
            <Button variant="secondary" onClick={turnOff} disabled={busy}>
              Turn reminders off
            </Button>
          ) : (
            <Button onClick={turnOn} disabled={busy}>
              {busy ? "Turning on" : "Turn reminders on"}
            </Button>
          )}
        </div>
        {msg ? <p style={note}>{msg}</p> : null}
      </>
    );
  }

  return (
    <section className="card account-profile">
      <h2 className="account-section-title">Phone reminders</h2>
      {body}
    </section>
  );
}
