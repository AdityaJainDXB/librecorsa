/**
 * In a race the tyres change in the pits only: from the first start light to the flag the car keeps what it has on but
 * for the crew's stop. The grid before the lights (and its countdown), practice, qualifying, free roam and the time
 * after the flag are the Garage's. A new compound, cold pressure or camber all fit a new set (v4-session-inputs.ts), so
 * the three are held alike.
 */
import type { RaceStatus } from "@/types/f1";

export function raceHoldsTyres(race: Pick<RaceStatus, "phase" | "lightsOn"> | null | undefined): boolean {
  if (!race) return false;
  return race.phase === "racing" || (race.phase === "lights" && race.lightsOn > 0);
}
