import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../features/auth/AuthContext";

const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

// One connection is shared by the whole app. Pages register listeners on it, so moving between
// pages no longer opens (and authenticates) a new connection every time.
const listeners = new Set(); // { events: Set<string>, fn }
let socket = null;
let socketToken = null;
let idleTimer = null;

function connect(token) {
  clearTimeout(idleTimer);
  if (socket && socketToken === token) return;
  if (socket) socket.disconnect();
  socketToken = token;
  socket = io(socketUrl, { auth: { token }, transports: ["websocket", "polling"] });
  socket.onAny((event, payload) => {
    for (const l of listeners) {
      if (l.events.has(event)) l.fn(payload, event);
    }
  });
}

function disconnectNow() {
  clearTimeout(idleTimer);
  if (socket) socket.disconnect();
  socket = null;
  socketToken = null;
}

// When the last page lets go, keep the connection for a few seconds in case the next page needs it
function releaseSoon() {
  if (listeners.size) return;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!listeners.size) disconnectNow();
  }, 10_000);
}

// Calls onEvent(payload, eventName) whenever one of the named socket events arrives.
// The handler is kept in a ref so listeners are not re-registered on every render.
export function useRealtime(events, onEvent) {
  const { token } = useAuth();
  const handlerRef = useRef(onEvent);
  useEffect(() => {
    handlerRef.current = onEvent;
  });

  const eventsKey = events.join("|");

  useEffect(() => {
    if (!token) {
      disconnectNow();
      return undefined;
    }
    const entry = {
      events: new Set(eventsKey.split("|")),
      fn: (payload, event) => handlerRef.current?.(payload, event),
    };
    listeners.add(entry);
    connect(token);
    return () => {
      listeners.delete(entry);
      releaseSoon();
    };
  }, [token, eventsKey]);
}
