/**
 * Where each car's wheels lock on V4: what the controller's brake curve (v4-brake-map.ts) is made from.
 *
 * Generated from scripts/physics/v4-brake-windows.json by scripts/physics/v4-brake-map.ts: never edit it by hand. Measure again
 * when V4's physics or a car changes (`npx tsx scripts/physics/v4-brake-map.ts`); verify-v4-brake-table fails until then.
 */
import type { V4BrakeWindow } from "./v4-brake-map";

/** The V4 physics revision (`lc_sim::V4_PHYSICS_REVISION`) these were measured on */
export const V4_BRAKE_TABLE_REVISION = 9;

export const V4_BRAKE_WINDOWS: Readonly<Record<string, V4BrakeWindow>> = {
  "amg-gt3": { free: 0.463, from: 0.833, lock: 0.965, bias: 0.64, front: 0.606, rear: 0.383 },
  "aston-vantage-gte": { free: 0.515, from: 0.887, lock: 0.966, bias: 0.66, front: 0.649, rear: 0.42 },
  "audi-r8-hit": { free: 0.341, from: 0.734, lock: 0.943, bias: 0.61, front: 0.532, rear: 0.377 },
  "bmw-m1-procar": { free: 0.287, from: 0.774, lock: 0.958, bias: 0.66, front: 0.578, rear: 0.407 },
  "bmw-m6-gt3": { free: 0.451, from: 0.813, lock: 0.972, bias: 0.6608, front: 0.628, rear: 0.368 },
  "cat04": { free: 0.686, from: 0.893, lock: 0.932, bias: 0.62, front: 0.631, rear: null },
  "chaparral-2d": { free: 0.392, from: 0.794, lock: 0.884, bias: 0.63, front: 0.55, rear: 0.434 },
  "chaparral-2d-67": { free: 0.368, from: 0.793, lock: 0.87, bias: 0.63, front: 0.54, rear: null },
  "copa-montana": { free: 0.298, from: 0.679, lock: 0.872, bias: 0.635, front: 0.489, rear: 0.334 },
  "euronascar": { free: 0.298, from: 0.74, lock: 0.828, bias: 0.705, front: 0.559, rear: 0.324 },
  "f1-2007": { free: 0.24, from: 0.41, lock: 0.791, bias: 0.59, front: 0.339, rear: 0.284 },
  "f12026-car": { free: 0.345, from: 0.582, lock: 0.926, bias: 0.57, front: 0.451, rear: 0.381 },
  "ferrari-488-gte": { free: 0.501, from: 0.865, lock: 0.965, bias: 0.65, front: 0.635, rear: 0.389 },
  "fr35-2014": { free: 0.198, from: 0.407, lock: 0.754, bias: 0.57, front: 0.314, rear: 0.244 },
  "ka100": { free: 0.847, from: 0.888, lock: 0.978, bias: 0.001, front: null, rear: 0.977 },
  "lamborghini-diablo-se30-jota": { free: 0.69, from: 0.904, lock: 0.995, bias: 0.628, front: 0.627, rear: 0.481 },
  "lc-gt3": { free: 0.46, from: 0.831, lock: 0.963, bias: 0.635, front: 0.599, rear: 0.389 },
  "lc-lmdh": { free: 0.272, from: 0.514, lock: 0.834, bias: 0.58, front: 0.374, rear: 0.323 },
  "lc25": { free: 0.25, from: 0.424, lock: 0.804, bias: 0.58, front: 0.333, rear: 0.294 },
  "lc26": { free: 0.257, from: 0.449, lock: 0.853, bias: 0.56, front: 0.343, rear: 0.332 },
  "legends-car": { free: 0.28, from: 0.775, lock: 0.873, bias: 0.655, front: 0.561, rear: 0.345 },
  "liana": { free: 0.399, from: 0.794, lock: 0.936, bias: 0.75, front: null, rear: 0.221 },
  "ligier-jsp4": { free: 0.248, from: 0.559, lock: 0.731, bias: 0.57, front: 0.368, rear: 0.352 },
  "mclaren-mp4-13": { free: 0.181, from: 0.376, lock: 0.718, bias: 0.565, front: 0.286, rear: 0.263 },
  "mtr-496r": { free: 0.303, from: 0.6, lock: 0.954, bias: 0.58, front: 0.432, rear: 0.326 },
  "mx5-cup": { free: 0.406, from: 0.773, lock: 0.855, bias: 0.73, front: 0.604, rear: 0.321 },
  "mx5-gt4": { free: 0.564, from: 0.883, lock: 0.992, bias: 0.62, front: 0.681, rear: 0.392 },
  "nissan-gtr-gt1": { free: 1, from: 0.909, lock: null, bias: 0.65, front: 0.687, rear: 0.388 },
  "nissan-r32-jtcc": { free: 0.343, from: 0.688, lock: 0.831, bias: 0.7, front: 0.553, rear: 0.321 },
  "nissan-r33-jgtc": { free: 0.407, from: 0.534, lock: 0.887, bias: 0.59, front: 0.455, rear: 0.285 },
  "oreca-07": { free: 0.271, from: 0.555, lock: 0.859, bias: 0.58, front: 0.425, rear: 0.382 },
  "porsche-911-rsr": { free: 0.497, from: 0.878, lock: 0.981, bias: 0.69, front: 0.684, rear: 0.386 },
  "porsche-934-rsr": { free: 0.307, from: 0.846, lock: 0.966, bias: 0.6, front: 0.557, rear: 0.415 },
  "vanwall-680": { free: 0.47, from: 0.83, lock: 0.911, bias: 0.58, front: 0.572, rear: 0.414 },
  "vw-scirocco-gtx": { free: 0.398, from: 0.431, lock: 0.822, bias: 0.66, front: null, rear: 0.226 },
  "zonda-c12r": { free: 0.194, from: 0.465, lock: 0.624, bias: 0.673, front: 0.363, rear: 0.217 },
};
