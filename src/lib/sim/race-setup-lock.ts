/**
 * What a race holds on the player's car: from the first start light to the flag its tyres change in the pits only, and
 * no fuel goes in or out. The grid before the lights (and its countdown), practice, qualifying, free roam and the time
 * after the flag are the Garage's.
 *
 * A new compound, cold pressure or camber all fit a new set (v4-session-inputs.ts), so the three are held alike. The
 * starting fuel changes the tank at once in a race that burns none, and goes in with the race's load at the next time the
 * car is put back in one that does.
 */
import type { RaceStatus } from "@/types/f1";

export function raceHoldsSetup(race: Pick<RaceStatus, "phase" | "lightsOn"> | null | undefined): boolean {
  if (!race) return false;
  return race.phase === "racing" || (race.phase === "lights" && race.lightsOn > 0);
}
