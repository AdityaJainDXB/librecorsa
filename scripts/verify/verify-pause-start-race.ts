/**
 * Pause > Race the AI: the Start race button (playtest: players could not find how to start; it was a small row in the
 * Field card that scrolled away with the content). Read from the sources, as the menu needs a browser to draw:
 *   - RaceRules offers Start race once, and that one is in a bar pinned to the bottom of the scrolling panel
 *     (`sticky`, `data-nav-pinned` so the menu's focus order knows it lies over the rows), as a primary button
 *   - it is there only while a race waits to be started from practice (`waiting`), so the title's Race panel, which
 *     has its own pinned Start race, gets no second one
 *   - the pause menu draws RaceRules in its pause context
 * This checks the markup, not where the browser lays it out: that was not looked at in a browser here.
 *
 * With qualifying set, Start race drives it first, as a race started from the title menu does: the button is drawn (its
 * markup rendered) saying so, the shell's handler starts qualifying, and it stays a plain race start in an online room
 * or over a qualifying under way. Career rounds, online races, free roam and hill climbs offer no such button at all.
 * The title menu's Start race says the same where qualifying runs first: its button (rendered) and the pad's prompt.
 *
 *   npx tsx scripts/verify/verify-pause-start-race.ts
 */
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { DEFAULT_RACE_SETUP, qualifyingFirstMin } from "../../src/lib/sim/race-setup";

let failed = 0;
function check(name: string, ok: boolean, detail = ""): void {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name.padEnd(92)} ${detail}`);
  if (!ok) failed++;
}

const root = join(__dirname, "..", "..");
const rules = readFileSync(join(root, "src/components/menu/RaceRules.tsx"), "utf8");
const starts = rules.match(/onClick=\{startRace\}/g) ?? [];
check("RaceRules has one Start race button", starts.length === 1, `${starts.length}`);
const at = rules.indexOf("onClick={startRace}");
const bar = rules.slice(rules.lastIndexOf("{waiting ? (", at), at + 200);
check("it is in a bar pinned to the bottom of the scrolling panel", /className="[^"]*\bsticky\b[^"]*\bbottom-0\b/.test(bar), bar.length ? "" : "no waiting block");
check("the bar is marked for the menu's focus order (data-nav-pinned)", /data-nav-pinned=""/.test(bar));
check("the button is the primary, full-size one", /<Button[^>]*variant="primary"[^>]*size="lg"[^>]*onClick=\{startRace\}|<Button[^>]*size="lg"[^>]*variant="primary"[^>]*onClick=\{startRace\}/.test(bar));
check("no Start race row is left inside the Field card", !/<SettingRow label=\{tx\("readyToRace"\)\}>/.test(rules));
check("the bar shows only while a race waits to be started (pause, practice, a field picked)", /const waiting = fieldOff && picked;/.test(rules) && /const fieldOff = canSwitch && !racing;/.test(rules) && /const canSwitch = pause && /.test(rules));
const pause = readFileSync(join(root, "src/components/hud/PauseMenu.tsx"), "utf8");
check("the pause menu draws the rules in its pause context", /<RaceRules\s+context="pause"/.test(pause));

// ---- Qualifying first

const five = { qualifying: 5 as const };
check("Start race drives the qualifying set up first", qualifyingFirstMin(five, { inRoom: false, underWay: false }) === 5 && qualifyingFirstMin({ qualifying: 0 }, { inRoom: false, underWay: false }) === 0);
check("not in an online room, nor over a qualifying under way", qualifyingFirstMin(five, { inRoom: true, underWay: false }) === 0 && qualifyingFirstMin(five, { inRoom: false, underWay: true }) === 0);

const shell = readFileSync(join(root, "src/components/LibreCorsaSimulator.tsx"), "utf8");
const from = shell.indexOf("const handleToggleAiOpponents = useCallback(");
const handler = shell.slice(from, shell.indexOf("}, [", from));
check("the shell asks with the room and the qualifying under way", shell.includes("qualifyingFirstMin(settings.race, { inRoom: lobby !== null, underWay: qualifying })"));
check(
  "the handler starts qualifying, in a fresh session, instead of the race",
  /if \(qualifyingFirst\) \{[^}]*session\.resetRun\("session"\);[^}]*return session\.startQualifying\(field, qualifyingFirst\);\s*\}\s*session\.setRace\(\{ kind: "ai", field \}\);/.test(handler),
);
check(
  "online races, free roam and hill climbs leave the handler first",
  handler.indexOf('session.race.kind === "mp" || noRacesHere()) return;') >= 0 && handler.indexOf("noRacesHere()) return;") < handler.indexOf("startQualifying"),
);
check("a career round gets no switch to press", /onToggleAiOpponents: career\.driving \? undefined : handleToggleAiOpponents,/.test(shell));
check("the pause menu hands the minutes to the rules", /qualifyingFirst=\{props\.qualifyingFirst\}/.test(pause) && /\n\s*qualifyingFirst,\n/.test(shell));

const messages = join(root, "src/i18n/messages");
const unnamed = readdirSync(messages, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .filter((d) => {
    const read = (f: string) => JSON.parse(readFileSync(join(messages, d.name, f), "utf8"));
    const hint: string | undefined = read("menu.json").raceRules.startQualifyingWhenReady;
    return !hint?.includes(read("hud.json").multiplayerPanel.drivers.startQualifying);
  })
  .map((d) => d.name);
check("in every language the hint names the button as the button does", unnamed.length === 0, unnamed.join(" "));

async function drawn(): Promise<void> {
  // The panel's controls reach a CSS module that only a bundler loads; under tsx it only has to resolve to something
  const req = createRequire(join(__dirname, "verify-pause-start-race.ts"));
  (req as unknown as { extensions: Record<string, (m: { exports: unknown }) => void> }).extensions[".css"] = (m) => {
    m.exports = { default: {} };
  };
  const React = await import("react");
  const { renderToStaticMarkup } = await import("react-dom/server");
  const { I18nProvider } = await import("../../src/i18n/I18nProvider");
  const { RaceRules } = await import("../../src/components/menu/RaceRules");
  /** The words of the pinned bar's button, a race set up from practice and waiting */
  const button = (qualifyingFirst: number) => {
    const html = renderToStaticMarkup(
      React.createElement(
        I18nProvider,
        null,
        React.createElement(RaceRules, { context: "pause", setup: { ...DEFAULT_RACE_SETUP, qualifying: 5 }, onChange: () => {}, aiOpponents: false, onToggleAiOpponents: () => {}, setUp: true, qualifyingFirst }),
      ),
    );
    return { words: words(html), html };
  };
  /** The text of the first button in the pinned start bar */
  const words = (html: string) => /<button[^>]*>([\s\S]*?)<\/button>/.exec(html.slice(html.indexOf("data-nav-pinned")))?.[1].replace(/<[^>]*>/g, "").trim() ?? "";
  const quali = button(5);
  check("with qualifying first the button says so", quali.words === "Start 5 min qualifying", quali.words);
  check("… and so does the hint beside the field", quali.html.includes("press Start 5 min qualifying"));
  const plain = button(0);
  check("without it (off, or a room) the button says Start race", plain.words === "Start race", plain.words);

  // ---- The title menu's
  const { RaceSetupPanel } = await import("../../src/components/menu/RaceSetupPanel");
  const { getTrackInfo } = await import("../../src/lib/track-registry");
  const { CARS } = await import("../../src/lib/cars/car-registry");
  const car = CARS[0];
  const title = (qualifying: 0 | 10) =>
    words(
      renderToStaticMarkup(
        React.createElement(
          I18nProvider,
          null,
          React.createElement(RaceSetupPanel, {
            setup: { ...DEFAULT_RACE_SETUP, qualifying },
            onChange: () => {},
            track: getTrackInfo("monza"),
            car: { id: car.id, quality: car.quality, title: car.title, badge: car.badge, physics: car.physics, color: "#ffffff" },
            onOpenCircuit: () => {},
            onOpenGarage: () => {},
            onStart: () => {},
          }),
        ),
      ),
    );
  check("the title's button says the qualifying it drives first", title(10) === "Start 10 min qualifying", title(10));
  check("… and Start race with none", title(0) === "Start race", title(0));
  check("the title's start still drives the qualifying set up", /if \(field && qualifyingMin\) session\?\.startQualifying\(field, qualifyingMin\);/.test(shell) && /const qualifyingMin = settingsRef\.current\.race\.qualifying;/.test(shell));
  const menu = readFileSync(join(root, "src/components/menu/TitleMenu.tsx"), "utf8");
  check("the pad's Start prompt on the race setup says what the button says", /label: raceOpen \? raceStartWords : tp\("drive"\)/.test(menu) && /const raceStartWords = titleQualifying \? mtx\("drivers\.startQualifying"/.test(menu));
}

void drawn().then(() => {
  if (failed) {
    console.log(`\n${failed} check(s) failed`);
    process.exit(1);
  }
  console.log("\nall pause start race checks passed");
});
