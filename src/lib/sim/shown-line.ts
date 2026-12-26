/**
 * The racing line the player is shown, and the braking guide its colours come from: on the circuit's own line, moved where
 * V4's driver is moved off it (v4-line-moves.ts), so the line on the road is the one the AI drives.
 *
 * The car's own guide (`brakingGuideFor`) stays on the circuit's line. Race control measures what a course cut saved
 * against it and touch auto brake presses by it, so no player's lap changes with a move.
 */
import type { RacingLineId, TrackSamplePoint } from "@/types/f1";
import { aiLineOffsetM, type BrakingGuide, solveBrakingGuide } from "./speed-profile";
import { v4LineMoveAt, v4LineMovesOf, v4MovedLine } from "./v4-line-moves";

/** Where the line shown lies at a track sample (m, + right of the road's centre) */
export function shownLineOffsetM(trackId: string | undefined, sample: TrackSamplePoint, line: RacingLineId): number {
  return aiLineOffsetM(sample, line) + v4LineMoveAt(trackId, v4MovedLine(sample, line), sample.s, true);
}

interface ShownTrack {
  readonly id?: string;
  readonly samples: ReadonlyArray<TrackSamplePoint>;
}

const shownGuides = new WeakMap<BrakingGuide, BrakingGuide>();

/** `guide` along the line shown (solved once, then kept); the guide itself where that is the circuit's own line */
export function shownGuideOf(track: ShownTrack, guide: BrakingGuide): BrakingGuide {
  let shown = shownGuides.get(guide);
  if (!shown) {
    const { car, line } = guide;
    const { id, samples } = track;
    const moved = samples.length > 0 && v4LineMovesOf(id).some((m) => m.line === v4MovedLine(samples[0], line) && !m.driverOnly);
    shown = car && moved ? solveBrakingGuide(samples, car, line, (sample) => shownLineOffsetM(id, sample, line)) : guide;
    shownGuides.set(guide, shown);
  }
  return shown;
}
