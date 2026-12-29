// One entry per spoken sentence, from the script.   node run.mjs lines <episode>   (node scripts/lines_from_script.mjs <episode> still works)
// Reads episodes/<episode>/READ_THIS.txt (only the spoken words; one paragraph per beat) and writes
// src/<episode>/lines.json: [{ "t": sentence, "k": "stage:framing", ... }]. A sentence whose words already have an
// entry keeps that entry (its stage, faces, poses, acts), so the script can be edited after the shots are planned.
// New sentences get "k": "TODO:wide": the episode will not load until each has a real stage and framing.
// The last sentence of every paragraph gets "end": true (a longer breath after a beat).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
process.chdir(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));   // the paths below start at the project folder
const name = process.argv[2];
if (!name) { console.log("usage: node run.mjs lines <episode>"); process.exit(1); }
const text = fs.readFileSync(`episodes/${name}/READ_THIS.txt`, "utf8").replace(/\r/g, "");
const file = `src/${name}/lines.json`;
const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : [];
const byText = new Map(); for (const l of old) { if (!byText.has(l.t)) byText.set(l.t, []); byText.get(l.t).push(l); }
const out = []; let kept = 0, fresh = 0;
for (const para of text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)) {
  // a sentence ends at . ? ! (with a closing quote after it) followed by a space and a capital, a digit or a quote
  const parts = para.split(/(?<=[.?!]["'”’]?)\s+(?=["'“‘]?[A-Z0-9])/).map((s) => s.trim()).filter(Boolean);
  parts.forEach((t, i) => {
    const had = byText.get(t)?.shift();
    const l = had ? { ...had } : { t, k: "TODO:wide" };
    if (had) kept++; else fresh++;
    if (i === parts.length - 1) l.end = true; else delete l.end;
    out.push(l);
  });
}
fs.writeFileSync(file, "[\n" + out.map((l) => "  " + JSON.stringify(l)).join(",\n") + "\n]\n");
const words = out.reduce((n, l) => n + (l.t.match(/[A-Za-z0-9']+/g) || []).length, 0);
console.log(`${out.length} sentences, ${words} words (${(words / 171).toFixed(1)} minutes at 171 words a minute): ${kept} kept their entry, ${fresh} are new and need a stage and a framing.`);
