/**
 * Which circuit and car Race A, B and C are on (race-series.ts has their clock). The server decides and tells the game,
 * as it always has for the scheduled races (race-rotation.ts): only the Worker and the checks import this file.
 *
 * Three calendars, written out so anyone can read what is coming: Race A's day by day, Race B's day by day and Race C's
 * week by week, from Monday 4 January 2027, then round again (A after 12 weeks, B after 6, C after 12, so the whole plan
 * repeats every 84 days). Checked on all 84 days (scripts/verify/verify-race-series.ts): no circuit and no car of a race
 * is on it again the next day, and on no day do two of the three races share a circuit or a car.
 *
 * To change the calendars, add a new entry to CALENDARS that starts on a later Monday. Never edit one that has begun: a
 * day's qualifying board belongs to the car and the circuit it began with.
 *
 * No three.js, no DOM: the Worker imports this file.
 */
import { CARS_ON_HOLD } from "../cars/cars-on-hold";
import { CIRCUITS_ON_HOLD } from "../circuits-on-hold";
import type { LapConditions } from "../sim/lap-types";
import { DRIVER_PACE, longRaceLapsFor, MIN_RACE_LAPS, RACE_PAIRS_ALL, raceLapsFor, scheduledRace, SLOW_PACE, type RacePair, type ScheduledRace } from "./race-rotation";
import { comboSpan, qualifyingId, qualifyingOf, RACE_SERIES, SERIES_FROM_MS, SERIES_TICK_S, seriesOfSlot, type RaceSeriesId } from "./race-series";
import { raceSlot } from "./race-schedule";
import { challengeAt, trialProblem, weekTimeOfDayAt, type QualifyingChallenge } from "./weekly-challenge";

/** A circuit and a car (an id of car-registry.ts, or its vehicle's) of RACE_PAIRS_ALL */
type Entry = readonly [trackId: string, car: string];

interface Calendar {
  /** The Monday it begins (epoch ms) */
  fromMs: number;
  /** One entry a day for A and B, one a week for C; whole weeks, so all three go round together */
  a: readonly Entry[];
  b: readonly Entry[];
  c: readonly Entry[];
}

/**
 * Race A, a day each: every car and circuit of the scheduled races' list that fits three laps or more into eight
 * minutes, at most a few times each. Every weekend is in a car most people know
 */
const RACE_A: readonly Entry[] = [
  // Week 1
  ["road_america_moto", "lc-lmdh"],
  ["daytona", "oreca-07"],
  ["willow_springs", "aston-vantage-gte"],
  ["sachsenring", "bmw-m6-gt3"],
  ["korea_short", "ligier-jsp4"],
  ["riverside", "bmw-m4-gt3"],
  ["istanbul_park", "lc-lmdh"],
  // Week 2
  ["sebring", "audi-r8-hit"],
  ["spielberg", "bmw-m6-gt3"],
  ["sachsenring", "nissan-gtr-gt1"],
  ["bridgehampton", "aston-vantage-gte"],
  ["grobnik", "nissan-r33-jgtc"],
  ["jeddah", "lc25"],
  ["okayama", "ferrari-488-gte"],
  // Week 3
  ["road_america", "audi-r8-hit"],
  ["watkins_glen_short", "mx5-gt4"],
  ["barbagallo", "ligier-jsp4"],
  ["spielberg_south", "mclaren-mp4-13"],
  ["riverside", "nissan-gtr-gt1"],
  ["grobnik", "lc26"],
  ["watkins_glen", "porsche-911-rsr"],
  // Week 4
  ["norisring", "bmw-m1-procar"],
  ["spielberg_south", "chaparral-2d-67"],
  ["vir_north", "nissan-r32-jtcc"],
  ["speedvegas", "zonda-c12r"],
  ["korea_national", "copa-montana"],
  ["grobnik", "ferrari-488-gte"],
  ["sachsenring", "amg-gt3"],
  // Week 5
  ["hokkaido", "nissan-r33-jgtc"],
  ["chang", "mx5-gt4"],
  ["watkins_glen_short", "euronascar"],
  ["barbagallo", "nissan-gtr-gt1"],
  ["vir_patriot_reverse", "mtr-496r"],
  ["bridgehampton", "bmw-m6-gt3"],
  ["norisring", "amg-gt3"],
  // Week 6
  ["riverside", "lc26"],
  ["spielberg", "oreca-07"],
  ["rwanda_official", "vanwall-680"],
  ["oschersleben", "aston-vantage-gte"],
  ["daytona_oval", "copa-montana"],
  ["istanbul_park", "f1-2007"],
  ["monaco", "lc26"],
  // Week 7
  ["sachsenring_short", "legends-car"],
  ["sebring", "vanwall-680"],
  ["oschersleben", "lc25"],
  ["okayama", "nissan-r33-jgtc"],
  ["vir_north", "mx5-cup"],
  ["spielberg", "amg-gt3"],
  ["norisring", "lc-gt3"],
  // Week 8
  ["road_america", "ligier-jsp4"],
  ["lusail", "lc-lmdh"],
  ["korea", "f1-2007"],
  ["watkins_glen", "porsche-934-rsr"],
  ["valencia", "mtr-496r"],
  ["rwanda_official_short", "lc-gt3"],
  ["road_america", "porsche-911-rsr"],
  // Week 9
  ["hokkaido_east", "nissan-r32-jtcc"],
  ["vir_south", "liana"],
  ["istanbul_park", "ferrari-488-gte"],
  ["willow_springs", "nissan-gtr-gt1"],
  ["chang", "bmw-m4-gt3"],
  ["sebring", "porsche-911-rsr"],
  ["monaco", "f1-2007"],
  // Week 10
  ["daytona", "lc-lmdh"],
  ["spielberg_south", "fr35-2014"],
  ["las_vegas", "lc25"],
  ["barbagallo", "copa-montana"],
  ["sachsenring_short", "cat04"],
  ["chang", "f1-2007"],
  ["rwanda_official", "lc26"],
  // Week 11
  ["monaco", "zonda-c12r"],
  ["watkins_glen", "oreca-07"],
  ["riverside_nascar", "chaparral-2d"],
  ["hokkaido_west", "mx5-cup"],
  ["okayama_piper", "mx5-gt4"],
  ["las_vegas", "f1-2007"],
  ["vir", "amg-gt3"],
  // Week 12
  ["riverside_short", "vw-scirocco-gtx"],
  ["jeddah", "mtr-496r"],
  ["okayama_piper", "nissan-r32-jtcc"],
  ["watkins_glen_short", "copa-montana"],
  ["las_vegas", "zonda-c12r"],
  ["lusail", "lc26"],
  ["valencia", "lc25"],
];

/**
 * Race B, a day each: racing cars only, on circuits long enough for 20 minutes not to become a lap count
 */
const RACE_B: readonly Entry[] = [
  // Week 1
  ["hokkaido", "nissan-r33-jgtc"],
  ["korea_national", "copa-montana"],
  ["barbagallo", "ligier-jsp4"],
  ["valencia", "mtr-496r"],
  ["monaco", "zonda-c12r"],
  ["jeddah", "f1-2007"],
  ["las_vegas", "lc25"],
  // Week 2
  ["oschersleben", "aston-vantage-gte"],
  ["watkins_glen_short", "euronascar"],
  ["hokkaido_west", "mx5-cup"],
  ["rwanda_official_short", "lc26"],
  ["las_vegas", "f1-2007"],
  ["oschersleben", "amg-gt3"],
  ["sachsenring", "bmw-m6-gt3"],
  // Week 3
  ["daytona", "oreca-07"],
  ["jeddah", "mtr-496r"],
  ["lusail", "lc-lmdh"],
  ["okayama", "nissan-r33-jgtc"],
  ["watkins_glen_short", "copa-montana"],
  ["rwanda_official_short", "lc-gt3"],
  ["vir_grand_west", "bmw-m6-gt3"],
  // Week 4
  ["barbagallo", "nissan-gtr-gt1"],
  ["chang", "mx5-gt4"],
  ["sebring", "audi-r8-hit"],
  ["rwanda_official", "vanwall-680"],
  ["willow_springs", "lc26"],
  ["jeddah", "lc25"],
  ["watkins_glen", "porsche-911-rsr"],
  // Week 5
  ["vir_north", "mx5-cup"],
  ["sebring", "vanwall-680"],
  ["las_vegas", "zonda-c12r"],
  ["willow_springs", "aston-vantage-gte"],
  ["korea_short", "ligier-jsp4"],
  ["istanbul_park", "lc-lmdh"],
  ["grobnik", "ferrari-488-gte"],
  // Week 6
  ["watkins_glen_short", "mx5-gt4"],
  ["willow_springs", "nissan-gtr-gt1"],
  ["road_america", "audi-r8-hit"],
  ["sebring", "porsche-911-rsr"],
  ["rwanda_official_short", "bmw-m4-gt3"],
  ["norisring", "lc-gt3"],
  ["okayama", "ferrari-488-gte"],
];

/**
 * Race C, a week each: the eleven pairs the hourly long race ran on (LONG_RACE_PAIRS: each raced for 45 minutes with AI
 * cars, and once without a stop on the hardest tyre), and Lusail in the LMDh, the WEC's own long race there
 */
const RACE_C: readonly Entry[] = [
  ["rwanda_official", "lc26"],
  ["istanbul_park", "lc-lmdh"],
  ["chang", "bmw-m4-gt3"],
  ["daytona", "lc-lmdh"],
  ["valencia", "lc25"],
  ["sachsenring", "bmw-m6-gt3"],
  ["lusail", "lc-lmdh"],
  ["okayama", "nissan-r33-jgtc"],
  ["riverside", "lc26"],
  ["vir_grand_east", "amg-gt3"],
  ["valencia", "mtr-496r"],
  ["vir_grand_west", "bmw-m6-gt3"],
];

/** In order of their Mondays; before the first, the first */
export const CALENDARS: readonly Calendar[] = [{ fromMs: SERIES_FROM_MS, a: RACE_A, b: RACE_B, c: RACE_C }];

const DAY_MS = 86_400_000;

function pairOf([trackId, car]: Entry): RacePair {
  const pair = RACE_PAIRS_ALL.find((p) => p.trackId === trackId && (p.car ?? p.vehicle) === car);
  if (!pair) throw new Error(`No race pair ${trackId} ${car}`);
  return pair;
}

const onHold = (p: RacePair): boolean => CARS_ON_HOLD.has(p.vehicle) || CIRCUITS_ON_HOLD.has(p.trackId);

/** The car and circuit a series races at `startsMs`; a pair put on hold since its day was written gives way to the next */
export function seriesPair(id: RaceSeriesId, startsMs: number): RacePair {
  const { fromMs } = comboSpan(id, startsMs);
  const calendar = CALENDARS.filter((c) => c.fromMs <= fromMs).pop() ?? CALENDARS[0];
  const list = calendar[id];
  const n = Math.round((fromMs - calendar.fromMs) / (RACE_SERIES[id].changes === "day" ? DAY_MS : 7 * DAY_MS));
  for (let k = 0; k < list.length; k++) {
    const pair = pairOf(list[(((n + k) % list.length) + list.length) % list.length]);
    if (!onHold(pair)) return pair;
  }
  return pairOf(list[0]);
}

/**
 * The laps of a race of a series on an ideal lap of `lapS` (a timed race's: an estimate). Race A's never so many that a
 * slow driver (SLOW_PACE) is still out when the grid of the Race B ten minutes later forms
 */
export function seriesLaps(id: RaceSeriesId, lapS: number): number {
  const { raceMinutes, targetMin } = RACE_SERIES[id];
  if (raceMinutes !== undefined) return longRaceLapsFor(raceMinutes, lapS);
  return id === "a" ? Math.max(MIN_RACE_LAPS, Math.min(raceLapsFor(lapS), Math.floor((RACE_SERIES.a.busyMin * 60) / (lapS * SLOW_PACE)))) : Math.max(MIN_RACE_LAPS, Math.round((targetMin * 60) / (lapS * DRIVER_PACE)));
}

/** The race on tick `index` of the series' clock; null for a tick without one */
export function seriesRace(index: number): ScheduledRace | null {
  const id = seriesOfSlot(index);
  if (id === null) return null;
  const { startsMs } = raceSlot(index, SERIES_TICK_S);
  const spec = RACE_SERIES[id];
  const pair = seriesPair(id, startsMs);
  return {
    index,
    startsMs,
    trackId: pair.trackId,
    vehicle: pair.vehicle,
    ...(pair.car !== undefined ? { car: pair.car } : {}),
    laps: seriesLaps(id, pair.lapS),
    ...(spec.raceMinutes !== undefined ? { raceMinutes: spec.raceMinutes } : {}),
    lapS: pair.lapS,
    weekly: false,
    week: challengeAt(startsMs).id,
    ...(spec.fixedSetup ? { fixedSetup: true as const } : {}),
    series: id,
    combo: qualifyingId(id, startsMs),
    ...(spec.pitStops !== undefined ? { pitStops: spec.pitStops } : {}),
    ...(spec.timeScale !== undefined ? { timeScale: spec.timeScale } : {}),
  };
}

/**
 * The race of slot `index` on slots of `slotS` seconds: a race of the three on their five-minute ticks, else a race of
 * the clock before them (race-rotation.ts), which a stored race from before and the short slots of a test still name
 */
export const raceOf = (index: number, slotS: number): ScheduledRace => (slotS === SERIES_TICK_S ? seriesRace(index) : null) ?? scheduledRace(index, slotS);

/** The qualifying of a series at `startsMs` as a time trial: the race's car, circuit, setup and assists; null for no board's id */
export function qualifyingChallenge(id: RaceSeriesId, startsMs: number): QualifyingChallenge {
  const { fromMs, toMs } = comboSpan(id, startsMs);
  const pair = seriesPair(id, startsMs);
  const week = challengeAt(fromMs);
  return {
    id: qualifyingId(id, startsMs),
    qualifying: id,
    startsMs: fromMs,
    endsMs: toMs,
    trackId: pair.trackId,
    vehicle: pair.vehicle,
    ...(pair.car !== undefined ? { car: pair.car } : {}),
    assists: week.assists,
    realism: week.realism,
    ...(RACE_SERIES[id].fixedSetup ? { fixedSetup: true as const } : {}),
    timeOfDay: weekTimeOfDayAt(fromMs),
  };
}

export function qualifyingChallengeById(event: string): QualifyingChallenge | null {
  const q = qualifyingOf(event);
  return q === null ? null : qualifyingChallenge(q.series, q.fromMs);
}

/** Null when `lap` may go on the qualifying board `event` at `nowMs`, else why not (`CHALLENGE_MISS_TEXT`) */
export function qualifyingProblem(lap: { trackId: string; vehicle: string; conditions?: LapConditions }, event: string, nowMs: number): string | null {
  return trialProblem(lap, qualifyingChallengeById(event), nowMs);
}
