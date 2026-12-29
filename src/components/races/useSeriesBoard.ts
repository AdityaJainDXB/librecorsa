"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchRaceWaiting, type RaceWaiting } from "@/lib/net/race-results";
import { SERIES_FROM_MS } from "@/lib/net/race-series";

/** How often the open races are asked for while the screen is up and the tab is visible */
const WAITING_POLL_MS = 30_000;

/** The last answer, kept over the menu's reloads (another circuit loads the whole scene again) */
let lastAnswer: RaceWaiting | null = null;

/** Whether the races are Race A, B and C, as the server last said, or as their first day says before it has answered */
export const seriesRacesOn = (nowMs: number = Date.now()): boolean => (lastAnswer ? lastAnswer.series !== undefined : nowMs >= SERIES_FROM_MS);

/**
 * The open races and who is in them, asked again every half minute while `active`, and at once on `refresh()` (a race's
 * entries have closed). The last answer stays while not active. `answered`: the server has answered once, a refusal
 * included (then no stand-in lines are drawn)
 */
export function useRaceWaiting(active: boolean): { waiting: RaceWaiting | null; refresh: () => void; answered: boolean } {
  const [waiting, setWaiting] = useState<RaceWaiting | null>(lastAnswer);
  const [answered, setAnswered] = useState(lastAnswer !== null);
  const [asked, setAsked] = useState(0);
  const refresh = useCallback(() => setAsked((n) => n + 1), []);
  useEffect(() => {
    if (!active) return;
    let live = true;
    const ask = () => {
      if (document.visibilityState !== "visible") return;
      void fetchRaceWaiting()
        .catch(() => null)
        .then((w) => {
          if (!live) return;
          if (w) lastAnswer = w;
          setWaiting(w);
          setAnswered(true);
        });
    };
    ask();
    const id = window.setInterval(ask, WAITING_POLL_MS);
    document.addEventListener("visibilitychange", ask);
    return () => {
      live = false;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", ask);
    };
  }, [active, asked]);
  return { waiting, refresh, answered };
}
