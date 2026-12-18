"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

/**
 * Reveals `text` progressively (FR-08 animation), but shows it in full at
 * once when the user prefers reduced motion. Screen readers get the full
 * text immediately via a visually hidden copy; the typed copy is decorative.
 */
export function TypewriterText({ text }: { text: string }) {
  const reduced = useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduced) return;
    const step = Math.max(1, Math.ceil(text.length / 160));
    const timer = setInterval(() => {
      setCount((current) => {
        const next = current + step;
        if (next >= text.length) {
          clearInterval(timer);
          return text.length;
        }
        return next;
      });
    }, 18);
    return () => clearInterval(timer);
  }, [reduced, text]);

  const visible = reduced ? text : text.slice(0, count);
  return (
    <>
      <span aria-hidden="true">{visible}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}
