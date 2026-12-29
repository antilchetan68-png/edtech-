// The view check, without a browser.   node run.mjs viewcheck <episode> [-v]
// Loads the episode file and prints what its own check found for every shot (at its start, middle and end):
//   - a head or body close to a switch between two drawings (it would flip as the camera moves),
//   - a character seen in profile who should be seen from the front or the back,
//   - somebody standing in front of the person the shot is about.
// -v lists every shot with the angle of every head. Exit code 1 when there is a note, so a build stops on it.
// It takes seconds: run it after every change to stages, framings or lines.
const name = process.argv[2] || "example", verbose = process.argv.includes("-v");
(globalThis as { WHATIF_VERBOSE?: boolean }).WHATIF_VERBOSE = verbose;
process.removeAllListeners("warning"); process.on("warning", () => {});   // three.js prints a notice about how it was loaded: not ours to fix
const said: string[] = [];
console.warn = (...a: unknown[]) => { said.push(a.join(" ")); };
const m = await import(`../src/${name}/Episode.tsx`);
const text = said.join("\n");
console.log(text);
console.log(`${name}: ${m.SHOTS} shots, ${m.FRAMES} frames, ${(m.FRAMES / m.EPISODE_FPS).toFixed(1)} s`);
process.exit(/nothing to fix/.test(text) ? 0 : 1);
