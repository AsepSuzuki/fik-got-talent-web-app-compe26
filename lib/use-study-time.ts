import { useEffect } from "react";
import { supabase } from "./supabase";

export function useStudyTime(id: string, paused: boolean) {
  useEffect(() => {
    if (paused) return;
    let lastActivity = performance.now();
    let start = lastActivity;
    function activity() {
      const now = performance.now();
      if (now - lastActivity > 60000) start = now;
      lastActivity = now;
    }
    function reset() {
      start = lastActivity = performance.now();
    }
    const events = ["pointerdown", "keydown", "wheel", "input"] as const;
    for (const event of events) window.addEventListener(event, activity, true);
    document.addEventListener("visibilitychange", reset);
    window.addEventListener("focus", reset);
    const timer = window.setInterval(() => {
      const now = performance.now();
      if (
        document.hidden ||
        !document.hasFocus() ||
        now - lastActivity > 60000 ||
        now - start < 15000
      )
        return;
      start = now;
      // Study time is best effort. A lost tick must never interrupt a solve.
      void supabase()
        .rpc("study_tick", { p_challenge: id })
        .then(
          () => {},
          () => {},
        );
    }, 1000);
    return () => {
      clearInterval(timer);
      for (const event of events)
        window.removeEventListener(event, activity, true);
      document.removeEventListener("visibilitychange", reset);
      window.removeEventListener("focus", reset);
    };
  }, [id, paused]);
}
