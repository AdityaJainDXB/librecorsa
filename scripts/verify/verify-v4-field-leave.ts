/**
 * Leaving a V4 race during the lights leaves nothing of it on the player's car: the grid's speed cap V4's driver holds
 * it with is released (#149), so the Autopilot drives away, and the race's fuel is out of it, in the page's car and in
 * V4's, which burns none.
 *
 * The page's V4 session, field link and field run on the real st build behind the sim worker's core, the player's car on
 * the Autopilot with Fuel use on. The race is left as drive-session.ts leaves one (`setRace`), and the car then drives on
 * by a link of its own to V4's driver (`v4PlayerDriver`).
 *
 * Skipped without `public/wasm/st` (scripts/build-wasm.sh).
 *
 *   NEXT_PUBLIC_HOSTED_CONTENT=1 npx tsx scripts/verify/verify-v4-field-leave.ts
 */
import "../lib/needs-rise";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { MessageChannel } from "node:worker_threads";
import "three/webgpu";
import * as THREE from "three";
import { carPhysics } from "../../src/lib/cars/f1-mod-physics";
import { carById, carOvertakingRules } from "../../src/lib/cars/car-registry";
import { createVehicleSim } from "../../src/lib/cars/vehicle-models";
import { DEFAULT_PLAYER_SETTINGS } from "../../src/lib/settings/player-settings";
import { aiDriversFor } from "../../src/lib/sim/ai-opponents";
import { DEFAULT_CHASSIS_SETUP } from "../../src/lib/sim/car-setup";
import { clampChassisToCarSheet } from "../../src/lib/sim/setup-sheet";
import { trackColliders } from "../../src/lib/sim/track-colliders";
import { TrackEnvironment } from "../../src/lib/sim/track-environment";
import { detectWasmCapabilities, ST_GLUE } from "../../src/lib/sim/transport/wasm-loader";
import { createWasmWorkerCore } from "../../src/lib/sim/transport/wasm-sim-worker";
import { V4AiField } from "../../src/lib/sim/v4-ai-field";
import { V4FieldCar, V4FieldPlayerCar } from "../../src/lib/sim/v4-field-car";
import { V4GridHold } from "../../src/lib/sim/v4-grid-hold";
import { V4SimClock } from "../../src/lib/sim/v4-sim-clock";
import { DEFAULT_SESSION_CONDITIONS } from "../../src/lib/sim/weather";
import { getActiveTrackData } from "../../src/lib/track-data";
import * as aids from "../../src/lib/v4-aids-serializer";
import { aiTrackJson, V4FieldLink } from "../../src/lib/v4-field-link";
import { newV4SessionState } from "../../src/lib/v4-session-inputs";
import { V4PlaySession } from "../../src/lib/v4-session-adapter";
import { loadTrackGeometry } from "../lib/glb-geometry";

const failures: string[] = [];
const check = (name: string, ok: boolean, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name.padEnd(72)} ${detail}`);
  if (!ok) failures.push(name);
};

const WASM = path.resolve(process.env.LC_WASM_DIR ?? "public/wasm/st");
const HZ = 60;
/** Race seconds into the lights when the race is left, and the Autopilot's time to drive away after */
const LEFT_AT_S = 2.5;
const AWAY_S = 6;

type CoreArgs = Parameters<typeof createWasmWorkerCore>;
type Physics = Parameters<typeof V4FieldPlayerCar.ofPlayer>[0];

async function main(): Promise<void> {
  if (!existsSync(path.join(WASM, "lc-sim-st_bg.wasm"))) {
    console.log(`SKIP: needs ${WASM} (scripts/build-wasm.sh)`);
    return;
  }
  const glue = (await import(pathToFileURL(path.join(WASM, "lc-sim-st.js")).href)) as Record<string, (...a: never[]) => unknown> & { WasmSimWorld: unknown };
  const bytes = readFileSync(path.join(WASM, "lc-sim-st_bg.wasm"));
  const sim = {
    WasmSimWorld: glue.WasmSimWorld,
    initThreadPool: glue.initThreadPool,
    abi_total_bytes: () => glue.abi_total_bytes(),
    abi_layout_fingerprint_hex: () => glue.abi_layout_fingerprint_hex(),
    hasThreads: () => glue.wasm_has_threads(),
    default: async () => (glue.initSync as unknown as (i: { module: BufferSource }) => unknown)({ module: bytes }),
  };
  const capabilities = detectWasmCapabilities({
    crossOriginIsolated: false,
    SharedArrayBuffer,
    Atomics,
    validate: (b: Uint8Array<ArrayBuffer>) => WebAssembly.validate(b),
    hardwareConcurrency: 8,
  });
  const quiet = { info() {}, warn() {} };

  const track = getActiveTrackData(1200);
  const root = loadTrackGeometry(track);
  const found = trackColliders(root);
  const colliders = { ground: found.ground?.toBuffers() ?? null, walls: found.walls.toBuffers() };
  const env = new TrackEnvironment(track, { ...DEFAULT_SESSION_CONDITIONS });

  // The session's car, as drive-session.ts makes it
  const def = carById("lc26");
  const vehicle = carPhysics("lc26");
  const car = createVehicleSim(vehicle, track, root, def.bodyPlan, undefined);
  car.useV4Brakes?.(aids.v4BrakeFrontShare(vehicle));
  const rules = carOvertakingRules(def);
  if (rules !== undefined) car.setOvertakingRules?.(rules);
  car.autoGearbox = true;
  car.autoClutch = DEFAULT_PLAYER_SETTINGS.autoClutch;
  car.tireCompound = car.v4StartCompound ?? car.tyreCompounds?.[0] ?? "soft";
  car.resetToStartGrid(false);
  car.setTyreSetup(car.getTyreSetup());
  const chassis = clampChassisToCarSheet(vehicle, DEFAULT_CHASSIS_SETUP);
  car.applyChassisSetup?.(chassis);

  let clockMs = 1000;
  const channel = new MessageChannel();
  createWasmWorkerCore(channel.port2 as unknown as CoreArgs[0], {
    loadOptions: {
      capabilities,
      threads: 1,
      importModule: async (url: string) => {
        if (url.endsWith(ST_GLUE)) return sim;
        throw new Error(`unexpected glue ${url}`);
      },
    },
    close: () => channel.port2.close(),
  } as unknown as CoreArgs[1]);
  const worker = {
    onmessage: null as null | ((ev: { data: unknown }) => void),
    onerror: null,
    postMessage: (m: unknown, transfer?: Transferable[]) => channel.port1.postMessage(m, transfer as never),
    terminate: () => channel.port1.close(),
  };
  channel.port1.on("message", (data) => worker.onmessage?.({ data }));
  const turn = async () => {
    for (let i = 0; i < 12; i++) await new Promise((r) => setImmediate(r));
  };

  let field: V4AiField | null = null;
  const v4Car = { vehicle, chassis: aids.effectiveChassisSetup(aids.v4SetupMode(false, false, false), chassis), position: car.worldPosition, quaternion: car.worldQuaternion, speedMs: 0 };
  const play = await V4PlaySession.start({
    search: "?sim=wasm-st",
    trackId: track.id,
    car: () => {
      v4Car.position = car.worldPosition;
      v4Car.quaternion = car.worldQuaternion;
      v4Car.speedMs = car.telemetry.speedMs;
      return v4Car;
    },
    // (what the session tells V4 of the car each frame: its race's fuel is in it)
    session: {
      state: (out) => {
        if (!car.v4SessionState) return false;
        car.v4SessionState(out);
        return true;
      },
      damageLevel: () => "off",
      circuit: () => car.v4CircuitRules?.() ?? null,
      airDensity27: () => car.v4AirDensity27 ?? null,
    },
    colliders: () => colliders as never,
    baseTrackTempC: () => env.trackEvolution.baseTrackTempC,
    trackLine: () => track,
    lapTrack: () => (car.overtakingRules === undefined ? null : aiTrackJson(track)),
    carContact: () => field?.playerCarContact,
    log: quiet,
    startOptions: {
      env: { location: "https://librecorsa.org/play", capabilities },
      transportOptions: { wasm: { createWorker: () => worker as never, autoStep: true } },
    },
  });
  if (!play) throw new Error("V4 did not start");

  let link = new V4FieldLink(() => play, track, quiet);
  const base = ((car as { twin?: unknown }).twin ?? car) as unknown as Physics;
  const drivers = aiDriversFor(3);
  const cars = drivers.map((_, i) => V4FieldCar.of(base, i + 1, link));
  const player = V4FieldPlayerCar.ofPlayer(base, link, car, () => play.respawn());
  field = new V4AiField(link, track, player, drivers, env, cars, 85, quiet, 11);
  field.gridOrder = "pace";
  field.playerGrid = "back";
  field.fuelUse = true;
  field.raceLaps = 3;

  const clock = new V4SimClock(0.25);
  const hold = new V4GridHold();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const frame = async (inputs: Parameters<typeof play.frame>[0], dtS: number) => {
    clockMs += 1000 / HZ;
    play.frame(inputs, dtS, clockMs);
  };
  for (let i = 0; i < 600 && !play.ready; i++) {
    await frame({}, 1 / HZ);
    await turn();
  }
  if (!play.ready) throw new Error("V4 never had the car");
  field.startRace(true);
  play.respawn();
  car.aiAutopilot = true;
  await turn();

  const dt = 1 / HZ;
  for (let t = 0; t < LEFT_AT_S; t += dt) {
    const waits = field.startWaits(dt);
    const simDtS = clock.frameDt(play.simTimeS(), dt);
    const tel = play.controller.sabHud?.getSnapshot();
    const inputs = hold.inputsFor({}, !waits && !field.playerFrozen ? "free" : "frozen", tel ? tel.speedKmh / 3.6 : 0, tel ? tel.gear !== 0 : false);
    await frame(inputs, waits ? 0 : dt);
    link.drivePlayer({ vehicle, line: car.racingLineId ?? "f1", coolDownCapMs: null }, play.stats.spawns);
    env.update(simDtS, field.sims());
    car.inRace = field.raceRulesActive;
    field.update(simDtS);
    play.drawnPose(pos, quat);
    await turn();
  }
  const told = newV4SessionState();
  car.v4SessionState?.(told);
  const held = play.controller.sabHud?.getSnapshot()?.speedKmh ?? NaN;
  const gridFuel = play.hudReadings()?.fuelKg ?? NaN;
  check("in the lights the race's grid holds the car on the Autopilot", field.phase === "lights" && held < 3, `${field.phase}, ${held.toFixed(1)} km/h`);
  check(
    "… on the race's fuel in V4's car, with the garage's offset, burning it",
    told.raceFuelNeedKg > 0 && told.raceFuelOwnOffset && told.burnsFuel && Math.abs(gridFuel - told.raceFuelNeedKg) < 0.5,
    `told ${told.raceFuelNeedKg.toFixed(2)} kg, own offset ${told.raceFuelOwnOffset}, burns ${told.burnsFuel}; V4's car ${gridFuel.toFixed(2)} kg`
  );

  // As drive-session.ts leaves a race (`setRace`)
  field.dispose();
  car.aiSpeedCapMs = Infinity;
  car.aiLineBiasM = 0;
  car.setRaceFuel?.(null);
  car.inRace = false;
  field = null;

  const from = new THREE.Vector3();
  play.drawnPose(from, quat);
  let movedM = 0;
  let fuelFirst = NaN;
  for (let t = 0; t < AWAY_S; t += dt) {
    await frame({}, dt);
    // (`v4PlayerDriver`: the race's link is over, so one of the car's own)
    if (link.over) link = new V4FieldLink(() => play, track, quiet);
    link.drivePlayer({ vehicle, line: car.racingLineId ?? "f1", coolDownCapMs: null }, play.stats.spawns);
    if (play.drawnPose(pos, quat)) movedM += pos.distanceTo(from);
    from.copy(pos);
    await turn();
    if (Number.isNaN(fuelFirst) && t > 0.5) fuelFirst = play.hudReadings()?.fuelKg ?? NaN;
  }
  const speed = play.controller.sabHud?.getSnapshot()?.speedKmh ?? NaN;
  check("the race left in the lights: the Autopilot drives away (#149)", movedM > 35 && speed > 80, `${movedM.toFixed(0)} m, ${speed.toFixed(0)} km/h`);
  const after = newV4SessionState();
  car.v4SessionState?.(after);
  const fuelLast = play.hudReadings()?.fuelKg ?? NaN;
  check("… the race's fuel is out of the page's car, burning none", Number.isNaN(after.raceFuelNeedKg) && !after.burnsFuel, `${after.raceFuelNeedKg}, burns ${after.burnsFuel}`);
  check("… and V4's car burns none", Math.abs(fuelLast - fuelFirst) < 1e-3, `${fuelFirst.toFixed(3)} → ${fuelLast.toFixed(3)} kg`);

  // The page leaves a race that way, and takes a link of its own for V4's driver after
  const page = readFileSync("src/lib/drive-session.ts", "utf8");
  check(
    "drive-session.ts leaves a race as this check does",
    /prev\.field\.dispose\?\.\(\);\s*physics\.aiSpeedCapMs = Infinity;\s*physics\.aiLineBiasM = 0;[^}]*?physics\.setRaceFuel\?\.\(null\);/.test(page) &&
      page.includes("if (v4DriverLink === null || v4DriverLink.over) v4DriverLink = new V4FieldLink(() => v4Play, track);")
  );

  await play.dispose();
  channel.port1.close();
  channel.port2.close();
  if (failures.length) {
    console.log(`\n${failures.length} check(s) failed:\n  ${failures.join("\n  ")}`);
    process.exit(1);
  }
  console.log("\nNothing of a race left in the lights stays on the car.");
  process.exit(0);
}
void main();
