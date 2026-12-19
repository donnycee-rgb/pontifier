// Offline outbox for everything a canvasser does on the list: logging calls, follow-up dates
// and status changes. If the network is down, the action is stored in IndexedDB and sent again
// when the connection returns. Server-side validation errors (4xx) are not retried, because they
// would fail again.
import { postRegisterEntry } from "./register.service.js";
import { setFollowUpDate, updateDelegateStatus } from "./delegates.service.js";

const DB_NAME = "campaign-hq";
const STORE = "outbox";
const LEGACY_KEY = "campaign_hq_outbox"; // the old localStorage queue, moved over once

const listeners = new Set();
let dbPromise = null;
let cachedCount = 0;
let flushing = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { autoIncrement: true });
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

// Returns [{ key, item }] in the order the actions were queued.
async function readAll() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const store = tx.objectStore(STORE);
    const keysReq = store.getAllKeys();
    const valsReq = store.getAll();
    tx.oncomplete = () =>
      resolve(keysReq.result.map((key, i) => ({ key, item: valsReq.result[i] })));
    tx.onerror = () => reject(tx.error);
  });
}

async function addItem(item) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).add(item);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function deleteItem(key) {
  const db = await openDb();
  await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function notify() {
  const entries = await readAll();
  cachedCount = entries.length;
  listeners.forEach((fn) => fn(cachedCount));
  return cachedCount;
}

// Moves anything left in the old localStorage queue into IndexedDB. Runs once.
async function migrateLegacy() {
  try {
    const raw = localStorage.getItem(LEGACY_KEY);
    if (!raw) return;
    const list = JSON.parse(raw);
    if (Array.isArray(list)) {
      for (const row of list) {
        const { queued_at, ...payload } = row;
        await addItem({ kind: "contact", payload, queued_at: queued_at || new Date().toISOString() });
      }
    }
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Leave the old queue in place if it cannot be read
  }
}

// Current number of queued actions. Updates as the queue changes.
export function getPendingCount() {
  return cachedCount;
}

// Reads the real count from storage. Use this when a component first mounts.
export async function countPending() {
  return notify();
}

export function subscribeOutbox(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function isNetworkError(err) {
  return !err?.response;
}

// Adds an action to the queue, to be sent when the network is back.
async function enqueue(item) {
  await addItem({ ...item, queued_at: new Date().toISOString() });
  await notify();
}

// Runs `send` now. If the network is down, saves `item` for later instead.
// Returns { queued: true } when it was saved.
export async function sendOrQueue(item, send) {
  try {
    await send();
    return { queued: false };
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    await enqueue(item);
    return { queued: true };
  }
}

// Logging a call. Same behaviour as sendOrQueue.
export function submitContact(payload) {
  return sendOrQueue({ kind: "contact", payload }, () => postRegisterEntry(payload));
}

function sendItem(item) {
  switch (item.kind) {
    case "contact":
      return postRegisterEntry(item.payload);
    case "follow_up":
      return setFollowUpDate(item.delegateId, item.value);
    case "status":
      return updateDelegateStatus(item.delegateId, item.status, null);
    default:
      return Promise.resolve();
  }
}

// Sends everything in the queue, in order. Stops at the first network failure.
// Only one flush runs at a time.
export function flushOutbox() {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = 0;
    let dropped = 0;
    const entries = await readAll();
    for (const { key, item } of entries) {
      try {
        await sendItem(item);
        sent++;
      } catch (err) {
        if (isNetworkError(err)) break;
        dropped++; // rejected by the server, so retrying would not help
      }
      await deleteItem(key);
    }
    const remaining = await notify();
    return { sent, dropped, remaining };
  })().finally(() => {
    flushing = null;
  });
  return flushing;
}

let started = false;
export function startOutboxSync() {
  if (started || typeof window === "undefined") return;
  started = true;
  migrateLegacy().then(() => {
    notify();
    if (navigator.onLine) flushOutbox().catch(() => {});
  });
  window.addEventListener("online", () => {
    flushOutbox().catch(() => {});
  });
  // Also try every minute, in case the browser missed the "online" event
  setInterval(() => {
    if (navigator.onLine && cachedCount > 0) flushOutbox().catch(() => {});
  }, 60_000);
}
