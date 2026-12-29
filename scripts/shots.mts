// Frame numbers for check stills, and the film's numbers.
//   node run.mjs shots <episode> stats              shots, median shot length, the longest shots
//   node run.mjs shots <episode> kinds              one frame for every kind of shot (every stage:framing that occurs);
//                                                   also writes out/<episode>/kinds.txt (frame and shot, in order)
//   node run.mjs shots <episode> line 179 2,8,16    the frames 2, 8 and 16 frames into sentence 179: to look at a move
// The last line of kinds and line starts with "FRAMES ": node run.mjs stills <episode> kinds (or line 179 2,8,16)
// reads it and renders those stills.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));   // the paths below start at the project folder
const [name = "example", what = "kinds", a, b] = process.argv.slice(2);
process.removeAllListeners("warning"); process.on("warning", () => {});   // three.js prints a notice about how it was loaded: not ours to fix
console.warn = () => {};
const m = await import(`../src/${name}/Episode.tsx`);
const list = m.SHOT_LIST as [string, number, number][], fps = m.EPISODE_FPS as number;
if (what === "kinds") {
  const seen = new Set<string>(), rows: string[] = [], fr: number[] = [];
  for (const [tag, f0, f1] of list) { if (seen.has(tag)) continue; seen.add(tag); const f = Math.round(f0 + (f1 - f0) * 0.6); fr.push(f); rows.push(`${f} ${tag}`); }
  fs.mkdirSync(`out/${name}`, { recursive: true }); fs.writeFileSync(`out/${name}/kinds.txt`, rows.join("\n") + "\n");
  console.log(`${fr.length} kinds of shot; out/${name}/kinds.txt lists them`);
  console.log("FRAMES " + fr.join(","));
} else if (what === "line") {
  const i = Number(a), offs = (b || "2,8,16").split(",").map(Number), f0 = (m.LINE_F0 as number[])[i];
  if (f0 === undefined) { console.log(`no sentence ${a}`); process.exit(1); }
  console.log(`sentence ${i} starts at frame ${f0} (${(f0 / fps).toFixed(2)} s)`);
  console.log("FRAMES " + offs.map((o) => f0 + o).join(","));
} else {
  const d = list.map(([, f0, f1]) => (f1 - f0) / fps).sort((x, y) => x - y);
  console.log(`${d.length} shots in ${(m.FRAMES / fps).toFixed(1)} s; median ${d[Math.floor(d.length / 2)].toFixed(2)} s, shortest ${d[0].toFixed(2)} s, longest ${d[d.length - 1].toFixed(2)} s, ${d.filter((x) => x > 4).length} longer than 4 s`);
}
