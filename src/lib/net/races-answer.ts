/**
 * What `GET /api/races/waiting` answers about Race A, B and C (cloudflare/api/races.ts): the Races screen's cards, the
 * qualifying each card's button starts, and the cars and circuits to come. The Worker imports this file.
 */
import type { VehicleModelId } from "../../types/f1";
import type { RaceSeriesId } from "./race-series";
import type { ScheduledRace } from "./race-rotation";
import type { QualifyingChallenge } from "./weekly-challenge";

/** A race's car and circuit from `fromMs` (epoch ms) on */
export interface SeriesPair {
  fromMs: number;
  trackId: string;
  vehicle: VehicleModelId;
  car?: string;
}

/** The next start of one race */
export interface SeriesNext {
  /** Its number (race-series.ts) and its lights (epoch ms) */
  index: number;
  startsMs: number;
  race: Omit<ScheduledRace, "index" | "startsMs" | "lapS">;
  /** Drivers in it, over every split; the first to join; what a split seats; each split's count */
  waiting: number;
  names: string[];
  seats?: number;
  splits: number[];
  /** Its qualifying, as the time trial the game drives */
  qualifying: QualifyingChallenge;
  /** The last grid drawn from that board: its cars, and their qualifying times (ms, quickest first; a car without one isn't in them) */
  lastGrid: { cars: number; timesMs: number[] } | null;
  /** The cars and circuits after this one: Race A's and B's for the rest of the week, Race C's next */
  then: SeriesPair[];
}

export interface SeriesWaiting {
  /** The server's clock (epoch ms) */
  now: number;
  series: Record<RaceSeriesId, SeriesNext>;
}
