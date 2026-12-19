import { useSyncExternalStore } from "react";

// Subscribes to a CSS media query. False on the server and before the first read.
export function useMediaQuery(query) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false
  );
}

// Same breakpoint as the phone styles in the delegates CSS (720px)
export function useIsNarrow() {
  return useMediaQuery("(max-width: 720px)");
}
