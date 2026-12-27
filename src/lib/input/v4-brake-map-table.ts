/**
 * Where each car's wheels lock on V4: what the controller's brake curve (v4-brake-map.ts) is made from.
 *
 * Generated from scripts/physics/v4-brake-windows.json by scripts/physics/v4-brake-map.ts: never edit it by hand. Measure again
 * when V4's physics or a car changes (`npx tsx scripts/physics/v4-brake-map.ts`); verify-v4-brake-table fails until then.
 */
import type { V4BrakeWindow } from "./v4-brake-map";

/** The V4 physics revision (`lc_sim::V4_PHYSICS_REVISION`) these were measured on */
export const V4_BRAKE_TABLE_REVISION = 8;

export const V4_BRAKE_WINDOWS: Readonly<Record<string, V4BrakeWindow>> = {
  "amg-gt3": { free: 0.463, from: 0.833, lock: 0.965, bias: 0.64, front: 0.606, rear: 0.383 },
  "aston-vantage-gte": { free: 0.49, from: 0.881, lock: 0.96, bias: 0.66, front: 0.646, rear: 0.418 },
  "audi-r8-hit": { free: 0.317, from: 0.732, lock: 0.94, bias: 0.61, front: 0.553, rear: 0.389 },
  "bmw-m1-procar": { free: 0.241, from: 0.769, lock: 0.955, bias: 0.66, front: 0.574, rear: 0.403 },
  "bmw-m6-gt3": { free: 0.451, from: 0.813, lock: 0.972, bias: 0.6608, front: 0.628, rear: 0.368 },
  "cat04": { free: 0.608, from: 0.879, lock: 0.909, bias: 0.62, front: 0.624, rear: null },
  "chaparral-2d": { free: 0.392, from: 0.794, lock: 0.884, bias: 0.63, front: 0.55, rear: 0.434 },
  "chaparral-2d-67": { free: 0.368, from: 0.793, lock: 0.87, bias: 0.63, front: 0.54, rear: null },
  "copa-montana": { free: 0.259, from: 0.676, lock: 0.87, bias: 0.635, front: 0.488, rear: 0.331 },
  "euronascar": { free: 0.288, from: 0.764, lock: 0.862, bias: 0.68, front: 0.56, rear: 0.337 },
  "f1-2007": { free: 0.235, from: 0.409, lock: 0.787, bias: 0.59, front: 0.337, rear: 0.282 },
  "f12026-car": { free: 0.332, from: 0.58, lock: 0.923, bias: 0.57, front: 0.45, rear: 0.379 },
  "ferrari-488-gte": { free: 0.486, from: 0.862, lock: 0.962, bias: 0.65, front: 0.634, rear: 0.387 },
  "fr35-2014": { free: 0.193, from: 0.404, lock: 0.752, bias: 0.57, front: 0.313, rear: 0.243 },
  "ka100": { free: 0.819, from: 0.887, lock: 0.973, bias: 0.001, front: null, rear: 0.972 },
  "lamborghini-diablo-se30-jota": { free: 0.69, from: 0.904, lock: 0.995, bias: 0.628, front: 0.627, rear: 0.481 },
  "lc-gt3": { free: 0.46, from: 0.831, lock: 0.963, bias: 0.635, front: 0.599, rear: 0.389 },
  "lc-lmdh": { free: 0.253, from: 0.512, lock: 0.831, bias: 0.58, front: 0.373, rear: 0.321 },
  "lc25": { free: 0.241, from: 0.424, lock: 0.8, bias: 0.58, front: 0.332, rear: 0.293 },
  "lc26": { free: 0.246, from: 0.449, lock: 0.85, bias: 0.56, front: 0.342, rear: 0.33 },
  "legends-car": { free: 0.28, from: 0.775, lock: 0.873, bias: 0.655, front: 0.561, rear: 0.345 },
  "liana": { free: 0.399, from: 0.794, lock: 0.936, bias: 0.75, front: null, rear: 0.221 },
  "ligier-jsp4": { free: 0.221, from: 0.559, lock: 0.73, bias: 0.57, front: 0.367, rear: 0.351 },
  "mclaren-mp4-13": { free: 0.17, from: 0.376, lock: 0.716, bias: 0.565, front: 0.286, rear: 0.261 },
  "mtr-496r": { free: 0.283, from: 0.599, lock: 0.95, bias: 0.58, front: 0.431, rear: 0.324 },
  "mx5-cup": { free: 0.406, from: 0.773, lock: 0.855, bias: 0.73, front: 0.604, rear: 0.321 },
  "mx5-gt4": { free: 0.522, from: 0.876, lock: 0.984, bias: 0.62, front: 0.674, rear: 0.39 },
  "nissan-gtr-gt1": { free: 0.563, from: 0.904, lock: 0.993, bias: 0.65, front: 0.684, rear: 0.378 },
  "nissan-r32-jtcc": { free: 0.299, from: 0.683, lock: 0.828, bias: 0.7, front: 0.55, rear: 0.317 },
  "nissan-r33-jgtc": { free: 0.381, from: 0.533, lock: 0.882, bias: 0.59, front: 0.452, rear: 0.284 },
  "oreca-07": { free: 0.249, from: 0.556, lock: 0.856, bias: 0.58, front: 0.423, rear: 0.379 },
  "porsche-911-rsr": { free: 0.464, from: 0.875, lock: 0.978, bias: 0.69, front: 0.682, rear: 0.384 },
  "porsche-934-rsr": { free: 0.307, from: 0.846, lock: 0.966, bias: 0.6, front: 0.557, rear: 0.415 },
  "vanwall-680": { free: 0.456, from: 0.827, lock: 0.907, bias: 0.58, front: 0.567, rear: 0.41 },
  "vw-scirocco-gtx": { free: 0.398, from: 0.431, lock: 0.822, bias: 0.66, front: null, rear: 0.226 },
  "zonda-c12r": { free: 0.163, from: 0.463, lock: 0.621, bias: 0.673, front: 0.361, rear: 0.216 },
};
