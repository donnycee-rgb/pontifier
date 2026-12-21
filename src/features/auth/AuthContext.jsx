import { createContext, useCallback, useContext, useMemo, useState, useEffect } from "react";
import { getStoredToken, clearAuthStorage } from "../../services/api.js";
import { loginRequest, fetchMe, logoutRequest, persistSession } from "../../services/auth.service.js";
import { useQueryClient } from "@tanstack/react-query";
import { clearOfflineCache } from "../../services/offlineCache.js";

const AuthContext = createContext(null);

// The signed-in user is cached on this device so the app opens straight into the last
// session, even offline. The session ends after SESSION_MAX_DAYS from the original login.
const SESSION_KEY = "campaign_hq_session";
const SESSION_MAX_MS = 30 * 24 * 60 * 60 * 1000;

function readCachedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const { user, loginAt } = JSON.parse(raw);
    if (!user || !loginAt || Date.now() - loginAt > SESSION_MAX_MS) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return { user, loginAt };
  } catch {
    return null;
  }
}

function writeCachedSession(user, loginAt) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user, loginAt }));
  } catch {
    /* storage can be unavailable in private windows; the session still works in memory */
  }
}

function clearCachedSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}

function mapUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    college_id: u.college_id,
    college_code: u.college_code,
    college_name: u.college_name,
    is_first_login: Boolean(u.is_first_login),
  };
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [ready, setReady] = useState(false);

  const bootstrap = useCallback(async () => {
    const t = getStoredToken();
    const cached = t ? readCachedSession() : null;
    if (!t || !cached) {
      if (t) clearAuthStorage();
      clearCachedSession();
      setReady(true);
      return;
    }
    // Open straight into the cached session; the server check runs in the background.
    setToken(t);
    setUser(cached.user);
    setReady(true);
    try {
      const data = await fetchMe();
      setUser(mapUser(data.user));
    } catch (err) {
      // Only a rejected session ends it. Offline or a server outage keeps the user in.
      if (err?.response?.status === 401) {
        clearAuthStorage();
        clearCachedSession();
        setToken(null);
        setUser(null);
      }
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // Keep the cached copy in step with the signed-in user, keeping the original login time
  useEffect(() => {
    if (user && token) {
      const existing = readCachedSession();
      writeCachedSession(user, existing?.loginAt || Date.now());
    }
  }, [user, token]);

  const login = useCallback(async (email, password) => {
    const data = await loginRequest(email, password);
    persistSession(data.accessToken, data.refreshToken);
    writeCachedSession(mapUser(data.user), Date.now());
    setToken(data.accessToken);
    const u = mapUser(data.user);
    setUser(u);
    return {
      user: u,
      requiresPasswordChange: Boolean(data.requiresPasswordChange),
    };
  }, []);

  const logout = useCallback(async () => {
    await logoutRequest();
    clearCachedSession();
    clearOfflineCache(queryClient);
    setToken(null);
    setUser(null);
  }, []);

  const updateUser = useCallback((patch) => {
    setUser((prev) => {
      if (!prev) return prev;
      return { ...prev, ...patch };
    });
  }, []);

  const setSessionFromAuthPayload = useCallback((data) => {
    persistSession(data.accessToken, data.refreshToken);
    writeCachedSession(mapUser(data.user), Date.now());
    setToken(data.accessToken);
    setUser(mapUser(data.user));
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      ready,
      login,
      logout,
      updateUser,
      setSessionFromAuthPayload,
      isAuthenticated: Boolean(user && token),
      refreshSession: bootstrap,
    }),
    [user, token, ready, login, logout, updateUser, setSessionFromAuthPayload, bootstrap]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// The hook lives next to the provider on purpose; Fast Refresh only loses state for
// this file's exports, and the provider is not affected by that.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
