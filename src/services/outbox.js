// Offline outbox for contact logs.
// Canvassers are often on patchy signal. A contact that fails because the network is down
// is stored in localStorage and re-sent when the browser comes back online.
// Server-side validation errors (4xx) are not retried, because they would fail again.
import { postRegisterEntry } from "./register.service.js";

const KEY = "campaign_hq_outbox";
const listeners = new Set();

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function write(list) {
  localStorage.setItem(KEY, JSON.stringify(list));
  listeners.forEach((fn) => fn(list.length));
}

export function getPendingCount() {
  return read().length;
}

export function subscribeOutbox(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function isNetworkError(err) {
  return !err?.response;
}

// Send a contact now; if the network is down, queue it instead.
// Returns { queued: true } when it was saved for later.
export async function submitContact(payload) {
  try {
    await postRegisterEntry(payload);
    return { queued: false };
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    write([...read(), { ...payload, queued_at: new Date().toISOString() }]);
    return { queued: true };
  }
}

// Try to send everything in the queue. Stops at the first network failure.
export async function flushOutbox() {
  let sent = 0;
  let dropped = 0;
  let list = read();
  while (list.length) {
    const [next, ...rest] = list;
    const { queued_at: _ignored, ...payload } = next;
    try {
      await postRegisterEntry(payload);
      sent++;
    } catch (err) {
      if (isNetworkError(err)) break;
      dropped++; // rejected by the server, so retrying would not help
    }
    list = rest;
    write(list);
  }
  return { sent, dropped, remaining: list.length };
}

let started = false;
export function startOutboxSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  window.addEventListener("online", () => {
    flushOutbox().catch(() => {});
  });
}
