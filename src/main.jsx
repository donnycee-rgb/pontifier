import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "./index.css";
import App from "./App.jsx";
import { startInstallTracking } from "./services/install.js";
import { restoreOfflineCache, watchOfflineCache } from "./services/offlineCache.js";

// Keep data for 30 seconds before it is treated as stale. Pages show what they already have
// and refresh in the background, instead of clearing the screen on every visit.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

startInstallTracking();

// Offline support: the service worker keeps the app shell available without a connection.
// Only in production builds, so development is never served stale files.
if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

watchOfflineCache(queryClient);

// Show the saved copy of the lists first, so the app opens with data even with no signal
restoreOfflineCache(queryClient).finally(() => {
  createRoot(document.getElementById("root")).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <App />
      </QueryClientProvider>
    </StrictMode>
  );
});
