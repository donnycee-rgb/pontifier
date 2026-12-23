// Keeps the last good copy of the main lists on this device, so the app opens with data even
// with no signal. Fresh data replaces it as soon as the connection is back.
// Stored in its own IndexedDB database so it never interferes with the outbox.
const DB_NAME = "campaign-hq-cache";
const STORE = "queries";
const SNAPSHOT_KEY = "snapshot";
const LAST_SYNC_KEY = "campaign_hq_last_sync";

// Every list the app reads is kept on the device. Sign-in and session data are not queries, so they are never stored here.
// Sign-out clears this copy (clearOfflineCache), so the next person on a shared phone sees nothing old.
const PERSISTED_ROOTS = ["register", "delegates", "dashboard", "analytics", "users", "notifications"];

let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function readSnapshot() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(SNAPSHOT_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function writeSnapshot(value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    if (value === null) tx.objectStore(STORE).delete(SNAPSHOT_KEY);
    else tx.objectStore(STORE).put(value, SNAPSHOT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function isPersisted(queryKey) {
  return Array.isArray(queryKey) && PERSISTED_ROOTS.includes(queryKey[0]);
}

// When the copy on this device was last refreshed from the server (ms since epoch), or null
export function getLastSync() {
  try {
    const v = Number(localStorage.getItem(LAST_SYNC_KEY));
    return v || null;
  } catch {
    return null;
  }
}

function setLastSync(ts) {
  try {
    localStorage.setItem(LAST_SYNC_KEY, String(ts));
  } catch {
    /* ignore */
  }
}

// Fills the query cache from the saved copy before the first screen draws, so pages open with data.
// Gives up after a short wait, so a slow device never blocks the app.
export async function restoreOfflineCache(queryClient) {
  const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 2000));
  try {
    const snapshot = await Promise.race([readSnapshot(), timeout]);
    if (!Array.isArray(snapshot?.entries)) return;
    for (const entry of snapshot.entries) {
      if (queryClient.getQueryData(entry.queryKey) === undefined) {
        queryClient.setQueryData(entry.queryKey, entry.data, { updatedAt: entry.updatedAt });
      }
    }
    if (snapshot.savedAt) setLastSync(snapshot.savedAt);
  } catch {
    /* no saved copy yet, or storage unavailable: the app loads normally */
  }
}

// Saves the copy whenever a persisted list loads fresh data. Writes are grouped so a burst of
// updates saves once.
export function watchOfflineCache(queryClient) {
  let timer = null;

  const save = () => {
    const entries = queryClient
      .getQueryCache()
      .getAll()
      .filter((q) => isPersisted(q.queryKey) && q.state.status === "success" && q.state.data !== undefined)
      .map((q) => ({ queryKey: q.queryKey, data: q.state.data, updatedAt: q.state.dataUpdatedAt }));
    if (!entries.length) return;
    const savedAt = Date.now();
    writeSnapshot({ entries, savedAt })
      .then(() => setLastSync(savedAt))
      .catch(() => {});
  };

  return queryClient.getQueryCache().subscribe((event) => {
    if (event?.type !== "updated" || event.action?.type !== "success") return;
    if (!isPersisted(event.query?.queryKey)) return;
    clearTimeout(timer);
    timer = setTimeout(save, 1500);
  });
}

// Removes the saved copy. Used on sign-out so the next person on this device sees nothing old.
export async function clearOfflineCache(queryClient) {
  try {
    await writeSnapshot(null);
  } catch {
    /* ignore */
  }
  try {
    localStorage.removeItem(LAST_SYNC_KEY);
  } catch {
    /* ignore */
  }
  queryClient?.clear();
}
