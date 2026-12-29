// Check stills. Normally through run.mjs, which also tiles them on sheets:
//   node run.mjs stills <episode> 30,120,210 [--scale 0.5] [--plain]      stills of an episode (--plain: no text)
//   node run.mjs sheets olive                                            one head at ten angles, and the turnaround
// On its own (paths start at the project folder):
//   node scripts/stills.mjs <outPrefix> <frame,frame,...> [scale] [CompositionId] [props as JSON]
//   e.g. node scripts/stills.mjs out/example/a_ 30,120,210 0.5 ExampleEpisode
// Bundles once and renders each frame with the same browser the final render uses (Remotion's own), so a still
// shows the same fonts and drawings as the film. The episode's own view check and browser errors are printed.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));   // the paths below start at the project folder
const [prefix, frames, scale = "0.5", id = "ExampleEpisode", props = "{}"] = process.argv.slice(2);
if (!prefix || !frames) { console.log("usage: node scripts/stills.mjs <outPrefix> <frame,frame,...> [scale] [CompositionId] [props JSON]"); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(prefix + "x")), { recursive: true });
const chromiumOptions = process.platform === "win32" ? { gl: "angle" } : {};
const inputProps = { audio: false, ...JSON.parse(props) };
const t00 = Date.now();
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.tsx"), publicDir: path.resolve("public") });
console.log("bundle", ((Date.now() - t00) / 1000).toFixed(1) + " s");
const composition = await selectComposition({ serveUrl, id, chromiumOptions, inputProps, logLevel: "error" });
const seen = new Set();
const onBrowserLog = (l) => { if ((l.type === "error" || l.type === "warning") && !/THREE\.(Clock|WebGLShadowMap)|GL renderer|nothing to fix/.test(l.text) && !seen.has(l.text)) { seen.add(l.text); console.log(`[${l.type}]`, l.text.slice(0, 600)); } };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${String(f).padStart(5, "0")}.jpg`, imageFormat: "jpeg", jpegQuality: 90, scale: Number(scale),
    chromiumOptions, timeoutInMilliseconds: 240000, onBrowserLog, inputProps, logLevel: "error" });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + " s");
}
