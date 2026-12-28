/**
 * Checks of Race A, B and C: their clock (src/lib/net/race-series.ts), their calendars (series-rotation.ts), their
 * qualifying boards' ids and rules, and the championship's points (championship.ts).
 *
 *   npx tsx scripts/verify/verify-race-series.ts
 */
import { CHAMPIONSHIP_RESULTS, championshipPoints, championshipTotal } from '../../src/lib/net/championship';
import { RACE_PAIRS, RACE_PAIRS_ALL, SLOW_PACE, venueOf } from '../../src/lib/net/race-rotation';
import { nextRaceSlot, RACE_JOIN_CUTOFF_MS, raceSlot } from '../../src/lib/net/race-schedule';
import {
  comboSpan,
  ENTER_AHEAD_MS,
  isQualifyingId,
  nextSeriesSlot,
  qualifyingId,
  qualifyingOf,
  RACE_SERIES,
  RACE_SERIES_IDS,
  racesOverlap,
  SERIES_TICK_S,
  seriesOfSlot,
  seriesSlotFrom,
  type RaceSeriesId,
} from '../../src/lib/net/race-series';
import { CALENDARS, qualifyingChallenge, qualifyingProblem, raceOf, seriesPair, seriesRace } from '../../src/lib/net/series-rotation';
import { challengeAt, CHALLENGE_MISS_TEXT, challengeCompound } from '../../src/lib/net/weekly-challenge';
import { lapPhysicsVersion, type LapConditions } from '../../src/lib/sim/lap-types';
import { CARS_ON_HOLD } from '../../src/lib/cars/cars-on-hold';
import { CIRCUITS_ON_HOLD } from '../../src/lib/circuits-on-hold';

let failed = 0;
function check(name: string, ok: boolean, detail?: unknown): void {
  if (!ok) failed++;
  console.log(`${ok ? '  ok  ' : '  FAIL'} ${name}${!ok && detail !== undefined ? `: ${JSON.stringify(detail)}` : ''}`);
}

const MIN = 60_000;
const DAY = 86_400_000;
const MONDAY = Date.UTC(2027, 0, 4);
const at = (h: number, m: number, day = 0) => MONDAY + day * DAY + h * 60 * MIN + m * MIN;

console.log('The clock');
{
  const starts = (id: RaceSeriesId, fromMs: number, toMs: number) => {
    const out: string[] = [];
    for (let s = seriesSlotFrom(id, fromMs); s.startsMs < toMs; s = seriesSlotFrom(id, s.startsMs + 1)) out.push(new Date(s.startsMs).toISOString().slice(11, 16));
    return out;
  };
  check('Race A starts at :00, :15, :30 and :45', starts('a', at(13, 0), at(14, 0)).join() === '13:00,13:15,13:30,13:45', starts('a', at(13, 0), at(14, 0)));
  check('Race B starts at :10 and :40', starts('b', at(13, 0), at(15, 0)).join() === '13:10,13:40,14:10,14:40');
  check('Race C starts at :20 of every even hour', starts('c', at(0, 0), at(24, 0)).join() === Array.from({ length: 12 }, (_, i) => `${String(i * 2).padStart(2, '0')}:20`).join());
  const seen = new Map<number, string>();
  let shared = 0;
  for (const id of RACE_SERIES_IDS)
    for (let s = seriesSlotFrom(id, MONDAY); s.startsMs < MONDAY + 7 * DAY; s = seriesSlotFrom(id, s.startsMs + 1)) {
      if (seen.has(s.index)) shared++;
      seen.set(s.index, id);
      if (raceSlot(s.index, SERIES_TICK_S).startsMs !== s.startsMs || seriesOfSlot(s.index) !== id) shared++;
    }
  check('No two races share a start, and a race\'s number says which it is', shared === 0, shared);
  check('A week has 672 Race A, 336 Race B and 84 Race C', ['a', 'b', 'c'].map((id) => [...seen.values()].filter((v) => v === id).length).join() === '672,336,84');
  check('A tick between them has no race', seriesOfSlot(at(13, 5) / (SERIES_TICK_S * 1000)) === null && seriesOfSlot(at(13, 20) / (SERIES_TICK_S * 1000)) === null);
  check('The next race is one whose entries are still open', nextSeriesSlot('a', at(13, 15) - RACE_JOIN_CUTOFF_MS).startsMs === at(13, 15) && nextSeriesSlot('a', at(13, 15) - RACE_JOIN_CUTOFF_MS + 1).startsMs === at(13, 30));
  check('Every series\' next race is within the time a game may enter ahead', RACE_SERIES_IDS.every((id) => Array.from({ length: 1440 }, (_, m) => at(0, m) + 17_000).every((t) => nextSeriesSlot(id, t).startsMs - t <= ENTER_AHEAD_MS)));
  check('The clock before the three is untouched', nextRaceSlot(at(13, 2)).startsMs === at(13, 15) && raceOf(nextRaceSlot(at(13, 2)).index, 900).series === undefined);
}

console.log('Entries that can be held together');
{
  const e = (series: RaceSeriesId, h: number, m: number) => ({ series, startsMs: at(h, m) });
  check('Race A at :00 and Race B at :10 can', !racesOverlap(e('a', 13, 0), e('b', 13, 10)));
  check('Race B at :10 and Race A at :15 or :30 can\'t', racesOverlap(e('b', 13, 10), e('a', 13, 15)) && racesOverlap(e('a', 13, 30), e('b', 13, 10)));
  check('Race B at :10 and Race A at :45 can', !racesOverlap(e('b', 13, 10), e('a', 13, 45)));
  check('Race C at :20 takes everything until :10', racesOverlap(e('c', 14, 20), e('b', 14, 10)) && racesOverlap(e('c', 14, 20), e('a', 15, 0)) && !racesOverlap(e('c', 14, 20), e('b', 15, 10)));
  check('A race overlaps itself', racesOverlap(e('a', 13, 0), e('a', 13, 0)));
}

console.log('The calendars');
{
  check('Every calendar begins on a Monday, in order', CALENDARS.every((c, i) => new Date(c.fromMs).getUTCDay() === 1 && c.fromMs % DAY === 0 && (i === 0 || c.fromMs > CALENDARS[i - 1].fromMs)));
  check('A and B run whole weeks', CALENDARS.every((c) => c.a.length % 7 === 0 && c.b.length % 7 === 0));
  const known = new Set(RACE_PAIRS_ALL.map((p) => `${p.trackId} ${p.car ?? p.vehicle}`));
  const unknown = CALENDARS.flatMap((c) => [...c.a, ...c.b, ...c.c]).filter(([t, v]) => !known.has(`${t} ${v}`));
  check('Every entry is a pair of the race list', unknown.length === 0, unknown);
  const DAYS = 84;
  const clash = (x: { trackId: string; vehicle: string }, y: { trackId: string; vehicle: string }) => venueOf(x.trackId) === venueOf(y.trackId) || x.vehicle === y.vehicle;
  const sameDay: string[] = [];
  const nextDay: string[] = [];
  const held: string[] = [];
  for (let d = 0; d < DAYS; d++) {
    const [a, b, c] = RACE_SERIES_IDS.map((id) => seriesPair(id, MONDAY + d * DAY + 5 * 60 * MIN));
    const day = new Date(MONDAY + d * DAY).toISOString().slice(0, 10);
    if (clash(a, b) || clash(a, c) || clash(b, c)) sameDay.push(day);
    for (const id of ['a', 'b'] as const) if (clash(seriesPair(id, MONDAY + d * DAY), seriesPair(id, MONDAY + (d + 1) * DAY))) nextDay.push(`${id} ${day}`);
    for (const p of [a, b, c]) if (CARS_ON_HOLD.has(p.vehicle) || CIRCUITS_ON_HOLD.has(p.trackId)) held.push(day);
  }
  check('No day has a circuit or a car on two of the three races', sameDay.length === 0, sameDay);
  check('No circuit or car of Race A or B is on it again the next day', nextDay.length === 0, nextDay);
  check('No race is on a car or a circuit on hold', held.length === 0, held);
  const cars = new Set(Array.from({ length: DAYS }, (_, d) => RACE_SERIES_IDS.map((id) => seriesPair(id, MONDAY + d * DAY).vehicle)).flat());
  check('Every car that races has its days', RACE_PAIRS.every((p) => cars.has(p.vehicle)), [...new Set(RACE_PAIRS.map((p) => p.vehicle))].filter((v) => !cars.has(v)));
  const same = (id: RaceSeriesId, t: number, u: number) => JSON.stringify(seriesPair(id, t)) === JSON.stringify(seriesPair(id, u));
  check('A and B keep their car all day and change at midnight UTC', same('a', at(0, 0), at(23, 45)) && !same('a', at(23, 45), at(24, 0)) && same('b', at(0, 10), at(23, 40)) && !same('b', at(23, 40), at(24, 10)));
  check('C keeps its car all week and changes on Monday', same('c', at(0, 20), at(22, 20, 6)) && !same('c', at(22, 20, 6), at(0, 20, 7)));
  check('A date before the first calendar has a race too', seriesRace(Date.UTC(2026, 11, 30, 13, 0) / (SERIES_TICK_S * 1000))?.series === 'a');
}

console.log('The races');
{
  const race = (id: RaceSeriesId, d = 0) => seriesRace(seriesSlotFrom(id, MONDAY + d * DAY).index)!;
  const all = Array.from({ length: 84 }, (_, d) => d);
  const bad = all.filter((d) => race('a', d).laps * race('a', d).lapS * SLOW_PACE > RACE_SERIES.a.busyMin * 60 + 60);
  check('Race A is over before its entry\'s time is up, for a slow driver too', bad.length === 0, bad.map((d) => [race('a', d).trackId, race('a', d).vehicle, race('a', d).laps]));
  check('Race A runs about 8 minutes', all.every((d) => { const r = race('a', d); const min = (r.laps * r.lapS * 1.06) / 60; return min > 5.5 && min < 10.5; }), all.map((d) => (race('a', d).laps * race('a', d).lapS * 1.06) / 60).sort((x, y) => x - y).slice(-3));
  check('Race B runs about 20 minutes', all.every((d) => { const r = race('b', d); const min = (r.laps * r.lapS * 1.06) / 60; return min > 18 && min < 22; }));
  const c = race('c');
  check('Race C is a 45-minute race with one stop, a moving clock and no fixed setup', c.raceMinutes === 45 && c.pitStops === 1 && c.timeScale === 5 && c.fixedSetup === undefined, c);
  const a = race('a');
  check('Race A and B run the fixed setup, no stop and a clock that stands still', a.fixedSetup === true && race('b').fixedSetup === true && a.pitStops === undefined && a.timeScale === undefined && a.raceMinutes === undefined, a);
  check('Every race names its series, its qualifying board and its week', a.series === 'a' && a.combo === 'race-a-2027-01-04' && c.combo === 'race-c-2027-01-04' && a.week === challengeAt(MONDAY).id, a);
}

console.log('Qualifying');
{
  check('A board belongs to the day, or C\'s Monday', qualifyingId('b', at(23, 40)) === 'race-b-2027-01-04' && qualifyingId('b', at(24, 10)) === 'race-b-2027-01-05' && qualifyingId('c', at(22, 20, 6)) === 'race-c-2027-01-04');
  check('An id reads back as its series and its days', JSON.stringify(qualifyingOf('race-c-2027-01-04')) === JSON.stringify({ series: 'c', ...comboSpan('c', MONDAY) }));
  check('An id of no board is none', qualifyingOf('race-c-2027-01-05') === null && qualifyingOf('race-a-2027-02-31') === null && qualifyingOf('2027-W01') === null && !isQualifyingId('race-d-2027-01-04'));
  const q = qualifyingChallenge('a', at(12, 0));
  const conditions = {
    physicsVersion: lapPhysicsVersion(q.vehicle, q.trackId),
    surface: 'dry',
    compound: challengeCompound(q.vehicle),
    assists: q.assists,
    realism: q.realism,
    fixedSetup: true,
  } as LapConditions;
  const lap = { trackId: q.trackId, vehicle: q.vehicle, conditions };
  check('A lap in the race\'s car, setup and conditions counts', qualifyingProblem(lap, q.id, at(12, 0)) === null, qualifyingProblem(lap, q.id, at(12, 0)));
  check('It doesn\'t once the day is over, or before it began', qualifyingProblem(lap, q.id, at(24, 0)) === CHALLENGE_MISS_TEXT.ended && qualifyingProblem(lap, q.id, MONDAY - 1) === CHALLENGE_MISS_TEXT.ended);
  check('Nor in another car, or on the driver\'s own setup', qualifyingProblem({ ...lap, vehicle: 'liana' }, q.id, at(12, 0)) === CHALLENGE_MISS_TEXT.car && qualifyingProblem({ ...lap, conditions: { ...conditions, fixedSetup: undefined } }, q.id, at(12, 0)) === CHALLENGE_MISS_TEXT.fixedSetup);
  const c = qualifyingChallenge('c', at(12, 0));
  check('Race C\'s takes a lap on the driver\'s own setup', qualifyingProblem({ trackId: c.trackId, vehicle: c.vehicle, conditions: { ...conditions, physicsVersion: lapPhysicsVersion(c.vehicle, c.trackId), compound: challengeCompound(c.vehicle), fixedSetup: undefined } }, c.id, at(12, 0, 5)) === null);
}

console.log('The championship');
{
  check('A win is worth 25, 50 and 100', championshipPoints('a', 1, 12) === 25 && championshipPoints('b', 1, 12) === 50 && championshipPoints('c', 1, 12) === 100);
  const places = Array.from({ length: 24 }, (_, i) => championshipPoints('a', i + 1, 24));
  check('Every place takes less than the one before, and every finisher some', places.every((p, i) => p >= 1 && (i === 0 || p < places[i - 1] || p === 1)), places);
  check('A race nobody else was in has no points', championshipPoints('c', 1, 1) === 0);
  check('The best ten count', championshipTotal([...Array(12).fill(10), 50]) === 50 + 10 * (CHAMPIONSHIP_RESULTS - 1));
}

console.log(failed ? `\n${failed} failed` : '\nall passed');
process.exit(failed ? 1 : 0);
