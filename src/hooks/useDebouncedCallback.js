import { useCallback, useEffect, useRef } from "react";

// Returns a function that waits `ms` after its last call before running, so a burst of
// socket events causes one refresh instead of many.
export function useDebouncedCallback(fn, ms) {
  const fnRef = useRef(fn);
  const timerRef = useRef(null);

  useEffect(() => {
    fnRef.current = fn;
  });
  useEffect(() => () => clearTimeout(timerRef.current), []);

  return useCallback(
    (...args) => {
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => fnRef.current?.(...args), ms);
    },
    [ms]
  );
}
