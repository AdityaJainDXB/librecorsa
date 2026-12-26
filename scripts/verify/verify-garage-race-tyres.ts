/**
 * In a race the tyres change in the pits only (owner, 26 Dec 2026): pause > Garage used to fit another compound at
 * once, with no stop, online too, and in V4 a pressure or camber change fitted a new set the same way. From the first
 * start light to the flag the Garage's tyre settings are now held, and so is every other way to the same new set: a
 * loaded setup or share code, other conditions picked mid-race, the pit crew apart, and the physics switch of an online
 * race (it put the car back on the start as new).
 *
 * The starting fuel is held with them: in a race that burns none the slider filled or drained the tank at once, and in
 * one that does the new load went in at the next tow.
 *
 * The rule and the Garage's rows are run; the session and the page need a browser to draw, so their guards are read
 * from the sources.
 *
 *   npx tsx scripts/verify/verify-garage-race-tyres.ts
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { IntlProvider } from "use-intl/react";

(process.env as Record<string, string | undefined>).NODE_ENV = "development";
process.env.NEXT_PUBLIC_HOSTED_CONTENT = "1";

// The Garage reaches a CSS module that only a bundler loads; under tsx it only has to resolve to something
const req = createRequire(join(__dirname, "verify-garage-race-tyres.ts"));
(req as unknown as { extensions: Record<string, (m: { exports: unknown }) => void> }).extensions[".css"] = (m) => {
  m.exports = { default: {} };
};

let failed = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name.padEnd(96)} ${detail}`);
  if (!ok) failed++;
}

const root = join(__dirname, "..", "..");
const source = (path: string) => readFileSync(join(root, path), "utf8");
const AREAS = ["board", "common", "game", "home", "hud", "hudStyles", "menu", "settings", "setup"];
const messagesOf = (locale: string) => Object.fromEntries(AREAS.map((a) => [a, JSON.parse(source(`src/i18n/messages/${locale}/${a}.json`))]));

/** The text from `from` up to the next `to` (empty when either is missing) */
function between(text: string, from: string, to: string): string {
  const at = text.indexOf(from);
  if (at < 0) return "";
  const end = text.indexOf(to, at + from.length);
  return end < 0 ? "" : text.slice(at, end);
}

async function main(): Promise<void> {
  console.log("The rule");
  const { raceHoldsSetup } = await import("../../src/lib/sim/race-setup-lock");
  check("no race (practice, qualifying, free roam): free", !raceHoldsSetup(undefined) && !raceHoldsSetup(null));
  check("the grid before the first light, its countdown too: free", !raceHoldsSetup({ phase: "lights", lightsOn: 0 }));
  check("from the first start light: held", raceHoldsSetup({ phase: "lights", lightsOn: 1 }) && raceHoldsSetup({ phase: "lights", lightsOn: 5 }));
  check("racing, a rolling start's formation too: held", raceHoldsSetup({ phase: "racing", lightsOn: 0 }));
  check("after the flag: free", !raceHoldsSetup({ phase: "finished", lightsOn: 0 }));

  console.log("The Garage");
  const messages = messagesOf("en");
  const { EngineersGarage } = await import("../../src/components/menu/EngineersGarage");
  const { CarPhysicsSwitch } = await import("../../src/components/menu/CarPicker");
  const four = (v: number) => [v, v, v, v];
  const tyreSetup = { coldPressurePsi: { fl: 27, fr: 27, rl: 27, rr: 27 }, camberDeg: { front: -3, rear: -2 } };
  const render = (element: React.ReactElement) =>
    renderToStaticMarkup(React.createElement(IntlProvider, { locale: "en", messages, timeZone: "UTC", children: element })).replace(/&#x27;/g, "'");
  const { DEFAULT_CHASSIS_SETUP } = await import("../../src/lib/sim/car-setup");
  const { setupSheet } = await import("../../src/lib/sim/setup-sheet");
  const { TYRE_SETUP_LIMITS } = await import("../../src/lib/sim/tyre-setup");
  const firstPage = setupSheet("amg-gt3", TYRE_SETUP_LIMITS["amg-gt3"], tyreSetup, "pro")[0].id;
  /** The Garage opened on another of its pages (a server render draws the one it starts on): its page state starts there */
  const onPage = (page: string, draw: () => string): string => {
    const react = React as unknown as { useState: (initial: unknown) => unknown };
    const real = react.useState;
    react.useState = (initial) => real(initial === firstPage ? page : initial);
    try {
      return draw();
    } finally {
      react.useState = real;
    }
  };
  const garage = (race: { phase: string; lightsOn: number } | undefined, pitLane = true, fuelDeltaKg = 0) =>
    render(
      React.createElement(EngineersGarage, {
        telemetry: {
          race,
          pit: pitLane ? {} : undefined,
          tireTempsC: four(80),
          tireWearPct: four(1),
          tirePressuresPsi: four(27),
          brakeTempsC: four(200),
          brakeCoreTempsC: four(200),
          brakePadMuFactor: four(1),
          tireBandTempsC: four(0).map(() => [80, 80, 80]),
          tireOptimalTempC: [75, 95],
          tireOptimalPsi: [26, 28],
        },
        vehicleModel: "amg-gt3",
        carId: "amg-gt3",
        tireCompound: "medium",
        tyreSetup,
        defaultTyreSetup: tyreSetup,
        chassisSetup: { ...DEFAULT_CHASSIS_SETUP, fuelDeltaKg },
        aeroPreset: "balanced",
        assistPreset: "pro",
        onChangeTireCompound: () => {},
        onChangeTyreSetup: () => {},
        onChangeAeroPreset: () => {},
        onChangeChassisSetup: () => {},
        onChangeLiveTuner: () => {},
      } as unknown as React.ComponentProps<typeof EngineersGarage>),
    );
  /** Whether the control the label names is off; null with no such row */
  const off = (html: string, label: string): boolean | null => {
    const id = html.match(new RegExp(`id="([^"]+)-label"[^>]*>${label}<`))?.[1];
    if (!id) return null;
    const tag = html.match(new RegExp(`<(?:input|div)[^>]*aria-labelledby="${id}-label"[^>]*>`))?.[0];
    return tag ? tag.includes('aria-disabled="true"') : null;
  };
  const HELD = ["Tyre compound", "Front-left pressure", "Front-right pressure", "Rear-left pressure", "Rear-right pressure", "Front camber", "Rear camber"];
  const states = (html: string, labels: string[]) => labels.map((l) => `${l}: ${off(html, l)}`).join(", ");
  const PITS = "Tyres change in the pits: plan your stop on the Pit page.";

  const racing = garage({ phase: "racing", lightsOn: 0 });
  check("racing: compound, pressures and camber are all held", HELD.every((l) => off(racing, l) === true), HELD.every((l) => off(racing, l) === true) ? "" : states(racing, HELD));
  check("... and the compound row says the tyres change in the pits, on the Pit page", racing.includes(PITS));
  check("... the toe on the same page stays the driver's (only the tyres are held)", off(racing, "Front toe") === false, `${off(racing, "Front toe")}`);
  check("the start lights coming on: held", off(garage({ phase: "lights", lightsOn: 3 }), "Tyre compound") === true);
  for (const [what, race] of [
    ["the grid before the lights", { phase: "lights", lightsOn: 0 }],
    ["after the flag", { phase: "finished", lightsOn: 0 }],
    ["practice and qualifying", undefined],
  ] as const) {
    const html = garage(race);
    check(`${what}: the tyres are free`, HELD.every((l) => off(html, l) === false) && !html.includes(PITS), HELD.every((l) => off(html, l) === false) ? "" : states(html, HELD));
  }
  const noPits = garage({ phase: "racing", lightsOn: 0 }, false);
  check("a circuit with no pit lane: held, and says these tyres stay on to the flag", off(noPits, "Tyre compound") === true && noPits.includes("No pit lane here: these tyres stay on to the flag.") && !noPits.includes(PITS));

  console.log("The starting fuel");
  const FUEL = "No fuel goes in or out during a race.";
  const fuelPage = (race: Parameters<typeof garage>[0], pitLane = true, fuelDeltaKg = 0) => onPage("fuel", () => garage(race, pitLane, fuelDeltaKg));
  for (const [what, race] of [
    ["racing", { phase: "racing", lightsOn: 0 }],
    ["the start lights coming on", { phase: "lights", lightsOn: 1 }],
  ] as const) {
    const html = fuelPage(race);
    check(`${what}: the slider is held and says why`, off(html, "Starting fuel") === true && html.includes(FUEL), `${off(html, "Starting fuel")}`);
  }
  check("a circuit with no pit lane: held too", off(fuelPage({ phase: "racing", lightsOn: 0 }, false), "Starting fuel") === true);
  for (const [what, race] of [
    ["the grid before the lights", { phase: "lights", lightsOn: 0 }],
    ["after the flag", { phase: "finished", lightsOn: 0 }],
    ["practice and qualifying", undefined],
  ] as const) {
    const html = fuelPage(race);
    check(`${what}: the fuel is free`, off(html, "Starting fuel") === false && !html.includes(FUEL), `${off(html, "Starting fuel")}`);
  }
  check("a changed load has no page reset in a race (it could put nothing back)", !fuelPage({ phase: "racing", lightsOn: 0 }, true, 10).includes("Reset page"));
  check("... and has one on the grid", fuelPage({ phase: "lights", lightsOn: 0 }, true, 10).includes("Reset page"));

  const fixed = render(React.createElement(CarPhysicsSwitch, { lockedReason: "Car is fixed for this race" }));
  const free = render(React.createElement(CarPhysicsSwitch, {}));
  check("the physics switch of a fixed car is off and says why", off(fixed, "Physics") === true && fixed.includes("Car is fixed for this race"), `${off(fixed, "Physics")}`);
  check("... and is the driver's otherwise", off(free, "Physics") === false, `${off(free, "Physics")}`);
  const sheet = source("src/components/menu/EngineersGarage.tsx");
  check("the Garage hands the switch the car's lock (a career's car, an online race's)", sheet.includes('<CarPhysicsSwitch lockedReason={careerCar ? tx("carSeasonReason") : carLocked ? tx("carFixedReason") : undefined} />'));

  console.log("The game refuses it too");
  const session = source("src/lib/drive-session.ts");
  check("a race holds them from the frame after it took the car, never in practice", session.includes('this.setupHeldByRace = () => raceHasCar && raceNow().kind !== "practice";'));
  const frame = between(session, "if (trackEnv.weatherRestarts !== glassRestarts) {", "// The sky updates at 10 Hz");
  check("... the hold is set after the frame's own call for the road's tyre, so a race just begun gets it", frame.indexOf("raceHasCar = raceHoldsSetup(physics.telemetry.race);") > frame.indexOf("this.fitRecommendedTyre(false)"));
  check("... and a new run lets go of it, before the run's own tyres go back on", /raceHasCar = false;[\s\S]*this\.setTireCompound\(own\)/.test(between(session, "this.resetRun = (reason) => {", "exitReplay();")));
  check("a compound set on the session is refused", /this\.setTireCompound = \(compound\) => \{\s*if \(!this\.setupHeldByRace\(\)\) fitCompound\(compound\);/.test(session));
  check("... a pick of the player's own too", /this\.pickTireCompound = \(compound\) => \{\s*if \(this\.setupHeldByRace\(\)\) return;/.test(session));
  check("... a new set for other conditions too", between(session, "this.fitRecommendedTyre = (newConditions) => {", "this.setPitStrategy").includes("if (tyrePicked || this.setupHeldByRace()) return;"));
  check("... and a pressure or camber change", /this\.setTyreSetup = \(setup\) => \{[^}]*?if \(disposed \|\| this\.setupHeldByRace\(\)\) return;/.test(session));
  const stop = between(session, "const servicePitStop = ", "const repairCar = ");
  check("the pit crew still changes them", stop.includes("else fitCompound(compound);") && !stop.includes("this.setTireCompound"));
  check("an online race takes no physics switch on the car (it would start it over as new)", session.includes('if (disposed || (raceNow().kind === "mp" && car === carIdNow)) return;'));
  const page = source("src/components/LibreCorsaSimulator.tsx");
  check("the page saves no pressures or camber a race refused", between(page, "const handleChangeTyreSetup", "}, [session]);").includes("session?.setupHeldByRace()) return;"));
  check("... takes no physics switch in an online race", between(page, "subscribeF1ModPhysics(() => {", "[session]").includes('if (session?.race.kind === "mp") return;'));
  check("... says what stayed when a setup is loaded in a race", page.includes('text: sessionRef.current?.setupHeldByRace() ? `${applied} · ${tr("menu.garage.raceKept")}` : applied,'));
  const chassisCall = between(session, "this.setChassisSetup = (setup) => {", "this.setTimeTrial = ");
  check("a setup set in a race keeps the fuel the car had", chassisCall.includes("this.setupHeldByRace() ? { ...setup, fuelDeltaKg: this.snapshot.chassisSetup.fuelDeltaKg } : setup"));
  check("... and the page saves what was kept, not the load asked for", between(page, "const handleChangeChassisSetup", "}, [session]);").includes("session?.setupHeldByRace() ? session.getSnapshot().chassisSetup : next"));
  check("a career round puts its road and tyre on before the race starts, not after it", /getTrackEnv\(\)\.setConditions\([\s\S]*session\?\.fitRecommendedTyre\(true\);/.test(between(page, "applyConditions: (c) => {", "  });")));

  console.log("Every language");
  const locales = ["ar", "de", "en", "es", "fr", "id", "it", "ja", "ko", "pt-BR", "tr", "vi", "zh-Hans", "zh-Hant"];
  const english = messagesOf("en").menu.garage as Record<string, string>;
  const missing = locales.flatMap((locale) => {
    const garageOf = messagesOf(locale).menu.garage as Record<string, string>;
    return ["tyresInPits", "tyresNoPitLane", "raceKept", "fuelInRace"].filter((k) => !garageOf[k] || (locale !== "en" && garageOf[k] === english[k])).map((k) => `${locale}.${k}`);
  });
  check("the lines are written in all 14", missing.length === 0, missing.join(", "));

  if (failed) {
    console.log(`\n${failed} check(s) failed`);
    process.exit(1);
  }
  console.log("\nall race setup checks passed");
}

void main();
