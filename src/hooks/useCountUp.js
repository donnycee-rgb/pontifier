import { useEffect, useRef, useState } from "react";

// Animates a number from its previous value to the new one. Non-numbers are returned unchanged.
export function useCountUp(target, duration = 700) {
  const [display, setDisplay] = useState(0);
  const fromRef = useRef(0);
  const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    if (typeof target !== "number") return undefined;
    const from = fromRef.current;
    let raf;
    if (reduce || from === target) {
      // Updates happen in the next frame, never synchronously inside the effect
      raf = requestAnimationFrame(() => {
        fromRef.current = target;
        setDisplay(target);
      });
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, reduce]);

  return typeof target === "number" ? display : target;
}
