// A timing file without a recording, from the number of words in each sentence.
//   node run.mjs draft <episode> [words a minute while speaking, default 235] [pause in seconds, default 0.42]
//   (node scripts/draft_timing.mjs <episode> ... still works)
// The film is cut on the voice (src/<episode>/timing.json: start and end of every sentence). Until the voice is
// recorded this gives every sentence a length from its word count and a short breath after it, the rhythm the style is
// read in. Use it to look at stills and a silent draft. A voice replaces it (node run.mjs voice, or standin).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));   // the paths below start at the project folder
const [name, wpmArg = "235", pauseArg = "0.42"] = process.argv.slice(2);
if (!name) { console.log("usage: node run.mjs draft <episode> [words a minute] [pause]"); process.exit(1); }
const lines = JSON.parse(fs.readFileSync(`src/${name}/lines.json`, "utf8"));
const wpm = Number(wpmArg), pause = Number(pauseArg), out = [];
let t = 0.25, words = 0;
for (const ln of lines) {
  const n = (ln.t.match(/[A-Za-z0-9']+/g) || []).length; words += n;
  const d = Math.max(0.38, (n * 60) / wpm);
  out.push({ s: Math.round(t * 1000) / 1000, e: Math.round((t + d) * 1000) / 1000 });
  t += d + pause * (ln.end ? 2.2 : n <= 2 ? 0.8 : 1);
}
fs.writeFileSync(`src/${name}/timing.json`, JSON.stringify({ rate: 0, total: Math.round(t * 1000) / 1000, lines: out, source: "draft" }));
console.log(`${lines.length} sentences, ${words} words, ${t.toFixed(1)} s (${Math.floor(t / 60)}:${String(Math.round(t % 60)).padStart(2, "0")}): ${Math.round((words / t) * 60)} words a minute overall. A draft: no recording was read.`);
