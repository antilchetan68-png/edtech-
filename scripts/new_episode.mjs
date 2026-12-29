// Starts a new episode from the example:  node run.mjs new <name>   (letters and digits, e.g. roadtrip)
// Copies the example's episode file, lines and timing (src/example -> src/<name>), makes episodes/<name>/ with an
// empty script and voice folder, and registers the composition <Name>Episode in src/index.tsx.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const name = (process.argv[2] || "").toLowerCase();
if (!/^[a-z][a-z0-9]*$/.test(name) || ["example", "engine", "sheets", "cast"].includes(name)) {
  console.log("usage: node run.mjs new <name>   (lower-case letters and digits, starts with a letter; not example, engine, sheets or cast)");
  process.exit(1);
}
const Comp = name[0].toUpperCase() + name.slice(1) + "Episode";
const src = path.join(root, "src", name);
if (fs.existsSync(src)) { console.log(`src/${name} already exists`); process.exit(1); }

fs.mkdirSync(src, { recursive: true });
for (const f of fs.readdirSync(path.join(root, "src", "example"))) fs.copyFileSync(path.join(root, "src", "example", f), path.join(src, f));
// the copy has no voice yet: the film renders silent until a voice is timed (node run.mjs voice or standin sets this line)
const ep = path.join(src, "Episode.tsx");
let e = fs.readFileSync(ep, "utf8");
if (!e.includes('audio: "voice/example.mp3",')) { console.log("the example's audio line was not found; set `audio` in the new episode file by hand"); }
e = e.replace('audio: "voice/example.mp3",', "audio: undefined,                                   // node run.mjs voice (or standin) puts the voice's name here");
fs.writeFileSync(ep, e);
// the copied timing is the example's: it is only a placeholder until this episode has its own
const tm = path.join(src, "timing.json");
if (fs.existsSync(tm)) { const T = JSON.parse(fs.readFileSync(tm, "utf8")); T.source = "copied from the example"; fs.writeFileSync(tm, JSON.stringify(T)); }
const dir = path.join(root, "episodes", name);
fs.mkdirSync(path.join(dir, "voice"), { recursive: true });
fs.mkdirSync(path.join(root, "out", name), { recursive: true });
fs.writeFileSync(path.join(dir, "SCRIPT.md"), `# What If ...?\n\nStatus: script not written yet.\n\n## The premise against the five-part test\n\n| | |\n|---|---|\n| The cage | |\n| The clock | |\n| She has the power | |\n| Who made it happen | |\n| Why she wanted it | |\n\n## Cast\n\n## Running gags and where they pay off\n\n## Beats, with word counts\n\n| # | Beat | Words | Starts | % | Playbook step |\n|---|---|---|---|---|---|\n`);
fs.writeFileSync(path.join(dir, "READ_THIS.txt"), "");

const indexTsx = path.join(root, "src", "index.tsx");
let t = fs.readFileSync(indexTsx, "utf8");
if (!t.includes(`"${Comp}"`)) {
  const U = name.toUpperCase();
  t = t.replace("// NEW IMPORTS", `import { Episode as ${Comp}, FRAMES as ${U}_FRAMES, EPISODE_FPS as ${U}_FPS } from "./${name}/Episode";\n// NEW IMPORTS`);
  t = t.replace("{/* NEW COMPOSITIONS */}", `<Composition id="${Comp}" component={${Comp}} durationInFrames={${U}_FRAMES} fps={${U}_FPS} width={1920} height={1080} />\n    {/* NEW COMPOSITIONS */}`);
  fs.writeFileSync(indexTsx, t);
}
console.log(`New episode "${name}" (composition ${Comp}).
  script             episodes/${name}/SCRIPT.md (cover sheet) and episodes/${name}/READ_THIS.txt (only the spoken words)
  lines              src/${name}/lines.json     node run.mjs lines ${name}     makes one entry per sentence of READ_THIS.txt
  timing             src/${name}/timing.json    node run.mjs draft ${name}     a silent draft, until there is a voice
                                                node run.mjs standin ${name}   the computer stand-in voice (drafts and tests)
                                                node run.mjs voice ${name}     the recording in episodes/${name}/voice/ (voice.mp3, or voice_raw.mp3 with retakes)
  episode file       src/${name}/Episode.tsx    the cast, the stages, the framings, what changes in the sets, the overlays
The copies still hold the example's story. Replace it; keep the structure and the view check.`);
