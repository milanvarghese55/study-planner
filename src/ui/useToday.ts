import { useEffect, useState } from "react";
import { todayIso } from "../dates";

/** Local calendar day, refreshed so a tab left open past midnight does not stay on yesterday. */
export function useToday(): string {
  const [today, setToday] = useState(() => todayIso());

  useEffect(() => {
    const tick = () => setToday(todayIso());
    const id = window.setInterval(tick, 30_000);
    window.addEventListener("focus", tick);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      window.removeEventListener("focus", tick);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);

  return today;
}
