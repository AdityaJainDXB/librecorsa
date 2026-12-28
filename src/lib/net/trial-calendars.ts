/**
 * The calendars of the two time trials that run beside the weekly race cars' (weekly-challenge.ts), one entry a week from
 * Monday 4 January 2027 (2027-W01), 52 of each, then round again:
 *
 * - Classics: classic, touring and road cars;
 * - Special stage: the Nordschleife, the hill climbs and the short layouts, in any car.
 *
 * No week has a circuit (its venue) or a car on two of its three trials, and none is on the next week's again (checked:
 * scripts/verify/verify-week-trials.ts). A week that has begun is never edited: its board belongs to what it began with.
 * Plain data, no imports: the Worker reads this file through weekly-challenge.ts.
 */

/** The Monday both calendars begin (epoch ms): 4 January 2027, 2027-W01 */
export const SIDE_TRIALS_FROM_MS = Date.UTC(2027, 0, 4);

/** A circuit and a car (an id of car-registry.ts) */
export type SideTrialEntry = readonly [trackId: string, car: string];

export const CLASSIC_TRIALS: readonly SideTrialEntry[] = [
  ["sebring", "chaparral-2d-67"], // 4 Jan
  ["watkins_glen_short", "nissan-r32-jtcc"], // 11 Jan
  ["korea", "f1-2007"], // 18 Jan
  ["norisring", "porsche-934-rsr"], // 25 Jan
  ["barbagallo", "mx5-cup"], // 1 Feb
  ["spielberg", "nissan-r33-jgtc"], // 8 Feb
  ["rwanda_official", "nissan-gtr-gt1"], // 15 Feb
  ["le_mans_82", "bmw-m1-procar"], // 22 Feb
  ["vir_south", "vw-scirocco-gtx"], // 1 Mar
  ["riverside", "chaparral-2d-67"], // 8 Mar
  ["daytona", "chaparral-2d"], // 15 Mar
  ["spielberg", "f1-2007"], // 22 Mar
  ["sebring", "porsche-934-rsr"], // 29 Mar
  ["willow_springs", "mx5-cup"], // 5 Apr
  ["vir", "nissan-r33-jgtc"], // 12 Apr
  ["oschersleben", "vw-scirocco-gtx"], // 19 Apr
  ["watkins_glen_short", "liana"], // 26 Apr
  ["monaco", "mclaren-mp4-13"], // 3 May
  ["riverside_nascar", "chaparral-2d"], // 10 May
  ["grobnik", "nissan-r32-jtcc"], // 17 May
  ["valencia", "f1-2007"], // 24 May
  ["daytona", "porsche-934-rsr"], // 31 May
  ["hokkaido", "nissan-gtr-gt1"], // 7 Jun
  ["sachsenring", "vw-scirocco-gtx"], // 14 Jun
  ["korea", "nissan-r33-jgtc"], // 21 Jun
  ["monaco", "bmw-m1-procar"], // 28 Jun
  ["las_vegas", "f1-2007"], // 5 Jul
  ["bridgehampton", "chaparral-2d-67"], // 12 Jul
  ["okayama", "mx5-cup"], // 19 Jul
  ["riverside_short", "vw-scirocco-gtx"], // 26 Jul
  ["watkins_glen", "porsche-934-rsr"], // 2 Aug
  ["hokkaido", "nissan-r32-jtcc"], // 9 Aug
  ["norisring", "bmw-m1-procar"], // 16 Aug
  ["istanbul_park", "nissan-r33-jgtc"], // 23 Aug
  ["chang", "mclaren-mp4-13"], // 30 Aug
  ["bridgehampton", "chaparral-2d"], // 6 Sep
  ["road_america_moto", "nissan-gtr-gt1"], // 13 Sep
  ["le_mans_82", "porsche-934-rsr"], // 20 Sep
  ["vir_north", "liana"], // 27 Sep
  ["watkins_glen_short", "mx5-cup"], // 4 Oct
  ["rwanda_official_short", "mclaren-mp4-13"], // 11 Oct
  ["willow_springs", "nissan-r32-jtcc"], // 18 Oct
  ["sachsenring", "nissan-r33-jgtc"], // 25 Oct
  ["oschersleben", "bmw-m1-procar"], // 1 Nov
  ["valencia", "porsche-934-rsr"], // 8 Nov
  ["watkins_glen", "chaparral-2d-67"], // 15 Nov
  ["istanbul_park", "mclaren-mp4-13"], // 22 Nov
  ["norisring", "nissan-r32-jtcc"], // 29 Nov
  ["chang", "nissan-r33-jgtc"], // 6 Dec
  ["spielberg", "bmw-m1-procar"], // 13 Dec
  ["vir_grand_east", "nissan-gtr-gt1"], // 20 Dec
  ["road_america", "chaparral-2d"], // 27 Dec
];

export const STAGE_TRIALS: readonly SideTrialEntry[] = [
  ["nordschleife", "lc-gt3"], // 4 Jan
  ["barbagallo", "ligier-jsp4"], // 11 Jan
  ["spielberg_inner", "cat04"], // 18 Jan
  ["goodwood", "chaparral-2d"], // 25 Jan
  ["hokkaido_east", "porsche-911-rsr"], // 1 Feb
  ["vir_patriot_reverse", "legends-car"], // 8 Feb
  ["borgloh", "nissan-r33-jgtc"], // 15 Feb
  ["nordschleife", "porsche-934-rsr"], // 22 Feb
  ["korea_national", "copa-montana"], // 1 Mar
  ["goodwood", "f1-2007"], // 8 Mar
  ["okayama_piper", "fr35-2014"], // 15 Mar
  ["speedvegas", "lc26"], // 22 Mar
  ["borgloh", "lc-gt3"], // 29 Mar
  ["nordschleife", "bmw-m1-procar"], // 5 Apr
  ["sachsenring_short", "cat04"], // 12 Apr
  ["goodwood", "nissan-r32-jtcc"], // 19 Apr
  ["hokkaido_west", "fr35-2014"], // 26 Apr
  ["barbagallo", "nissan-gtr-gt1"], // 3 May
  ["borgloh", "vw-scirocco-gtx"], // 10 May
  ["okayama_piper", "ferrari-488-gte"], // 17 May
  ["nordschleife", "porsche-911-rsr"], // 24 May
  ["vir_patriot_reverse", "ligier-jsp4"], // 31 May
  ["goodwood", "zonda-c12r"], // 7 Jun
  ["spielberg_south", "bmw-m4-gt3"], // 14 Jun
  ["hokkaido_west", "mx5-cup"], // 21 Jun
  ["borgloh", "porsche-934-rsr"], // 28 Jun
  ["speedvegas", "aston-vantage-gte"], // 5 Jul
  ["vir_patriot", "mx5-gt4"], // 12 Jul
  ["nordschleife", "bmw-m6-gt3"], // 19 Jul
  ["daytona_oval", "copa-montana"], // 26 Jul
  ["norisring", "amg-gt3"], // 2 Aug
  ["borgloh", "mx5-cup"], // 9 Aug
  ["korea_short", "ligier-jsp4"], // 16 Aug
  ["sachsenring_short", "legends-car"], // 23 Aug
  ["nordschleife", "lc-lmdh"], // 30 Aug
  ["riverside_short", "audi-r8-hit"], // 6 Sep
  ["goodwood", "lc26"], // 13 Sep
  ["daytona_oval", "euronascar"], // 20 Sep
  ["spielberg_south", "lc25"], // 27 Sep
  ["borgloh", "fr35-2014"], // 4 Oct
  ["nordschleife", "nissan-r33-jgtc"], // 11 Oct
  ["vir_patriot", "lc-gt3"], // 18 Oct
  ["goodwood", "bmw-m1-procar"], // 25 Oct
  ["okayama_drift", "mx5-gt4"], // 1 Nov
  ["hokkaido_east", "euronascar"], // 8 Nov
  ["borgloh", "cat04"], // 15 Nov
  ["nordschleife", "amg-gt3"], // 22 Nov
  ["speedvegas", "zonda-c12r"], // 29 Nov
  ["spielberg_inner", "legends-car"], // 6 Dec
  ["goodwood", "mclaren-mp4-13"], // 13 Dec
  ["sachsenring_short", "mx5-cup"], // 20 Dec
  ["okayama_drift", "nissan-r32-jtcc"], // 27 Dec
];
