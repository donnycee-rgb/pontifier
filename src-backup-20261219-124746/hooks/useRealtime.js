import { useEffect, useRef } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../features/auth/AuthContext";

const socketUrl = import.meta.env.VITE_SOCKET_URL || "http://localhost:5000";

// Calls onEvent whenever one of the named socket events arrives.
// The handler is kept in a ref so the socket is not recreated on every render.
export function useRealtime(events, onEvent) {
  const { token } = useAuth();
  const handlerRef = useRef(onEvent);
  useEffect(() => {
    handlerRef.current = onEvent;
  });

  const eventsKey = events.join("|");

  useEffect(() => {
    if (!token) return undefined;
    const socket = io(socketUrl, { auth: { token }, transports: ["websocket", "polling"] });
    const names = eventsKey.split("|");
    const listener = (payload) => handlerRef.current?.(payload);
    names.forEach((n) => socket.on(n, listener));
    return () => {
      names.forEach((n) => socket.off(n, listener));
      socket.disconnect();
    };
  }, [token, eventsKey]);
}
