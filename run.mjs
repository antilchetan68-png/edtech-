// One entry point for everything, the same on Windows, macOS and Linux. Run it from the project folder:
//
//   node run.mjs check                      list what is installed and what is missing (changes nothing)
//   node run.mjs setup                      install the project's packages (Node packages, .venv) and the render browser
//   node run.mjs setup --steps              only the project's own step (the render browser): no npm, no pip
//   node run.mjs speed [--software]         which graphics device draws the frames, and how long an episode takes here
//                                           (--software: measure without the graphics card)
//   node run.mjs example                    make the whole example episode (about eight minutes of film)
//   node run.mjs example --clip             only its first 45 seconds, full size, with sound
//   node run.mjs example --test             fault finder: its first 3 seconds, half size, no sound
//   node run.mjs new <name>                 start a new episode from the example (letters and digits, e.g. roadtrip)
//   node run.mjs lines <name>               one entry per sentence of episodes/<name>/READ_THIS.txt -> src/<name>/lines.json
//   node run.mjs draft <name>               a silent draft timing from the word counts, until there is a voice
//   node run.mjs standin <name>             computer stand-in voice + its timing, for drafts and tests
//   node run.mjs voice <name> [file] [--raw]
//                                           time a real voice. With no file: the one in episodes/<name>/voice/
//                                           (voice.mp3 = a clean read or a text-to-speech file, voice_raw.mp3 = a read
//                                           with retakes, which is cleaned first). A file you name is copied there.
//   node run.mjs viewcheck <name> [-v]      the view check: must end in "nothing to fix" before a render
//   node run.mjs shots <name> stats         shots, median shot length, the longest shots
//   node run.mjs stills <name> <frames | kinds | line <i> <offsets>> [--scale 0.4] [--name a] [--plain]
//                                           check stills, tiled on sheets: out/<name>/<a>_sheet1.jpg ...
//                                           (30,120,210 = frame numbers; kinds = one still of every kind of shot;
//                                           line 179 2,8,16,40 = those frames into sentence 179; --plain = no text)
//   node run.mjs sheets <who>[,<who>]       a character's head at ten angles and the turnaround: out/sheets/
//   node run.mjs sound <name> [--music -20] [--no-music] [--no-sfx]      music and effects on their own
//   node run.mjs sound --demo               out/sound-demo.wav: the music with every effect once
//   node run.mjs make <name> [--from s] [--to s] [--name file] [--force] [--no-sound] [--no-music] [--no-sfx]
//                     [--music dB] [--sound-only]
//                                           the whole chain to out/<name>/<name>.mp4 (log: out/<name>/make.log)
//   node run.mjs status <name>              the last lines of that log and STATE: RUNNING, FINISHED or FAILED
//   node run.mjs frames <name> <seconds> [--name file]
//                                           full-size frames of the finished film, and its length and sound
//   node run.mjs typecheck                  check every source file for mistakes, in seconds
//   node run.mjs py <script.py> [args]      run a Python tool with the project's own Python
//   node _update/run.mjs update             bring an older project up to this version (see INSTALL.md)
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {create} from './aiquest/run-lib.mjs';

const cwd0 = process.cwd();
const root = path.dirname(fileURLToPath(import.meta.url));
process.chdir(root);
const k = create(root, {pyMin: 10, pyMax: 12});

const EXAMPLE = 'example';
const SKILL = '.claude/skills/what-if-story-videos/SKILL.md';
const RESERVED = ['example', 'engine', 'sheets', 'cast'];
const SLUG_HINT = 'lower-case letters and digits, starting with a letter';
const FPS = 30;
/* The stand-in reads the way the example's voice was made: fast while speaking (speed 1.32), a 0.37 s breath after a
   sentence, shorter after one or two words, longer at the end of a beat. On the example's 301 sentences that gives
   about 180 words a minute (a person reads this style at about 170). */
const STANDIN = {speed: '1.32', pause: 0.37, lead: '0.25'};
const AUDIO = ['.mp3', '.wav', '.m4a', '.flac', '.ogg', '.opus', '.aac', '.aif', '.aiff', '.wma', '.mp4', '.mov', '.webm', '.mka'];
const compOf = (slug) => slug[0].toUpperCase() + slug.slice(1) + 'Episode';
const rel = (p) => path.relative(root, p).split(path.sep).join('/');
const readJson = (f) => {
  try {
    return JSON.parse(fs.readFileSync(f, 'utf8'));
  } catch {
    return null;
  }
};
const sha = (data) => crypto.createHash('sha1').update(data).digest('hex').slice(0, 16);
const wordsIn = (t) => (t.match(/[A-Za-z0-9']+/g) || []).length;

const dirs = (slug) => {
  const voice = path.join(root, 'episodes', slug, 'voice');
  const src = path.join(root, 'src', slug);
  return {
    voice,
    script: path.join(root, 'episodes', slug, 'READ_THIS.txt'),
    rawDone: path.join(voice, 'voice_raw.done'),
    cleanWav: path.join(voice, 'voice.wav'),
    edit: path.join(voice, 'edit.json'),
    src,
    lines: path.join(src, 'lines.json'),
    timing: path.join(src, 'timing.json'),
    episode: path.join(src, 'Episode.tsx'),
    play: path.join(root, 'public', 'voice', `${slug}.wav`),
    out: path.join(root, 'out', slug),
  };
};
const needPackages = () => {
  if (!k.findPkg('remotion') || !k.findPkg('@remotion/renderer') || !k.findPkg('tsx')) k.die('The packages are not installed yet. Run: node run.mjs setup');
};
const needEpisode = (slug) => {
  const d = dirs(slug);
  if (!fs.existsSync(d.episode) || !fs.existsSync(d.lines)) k.die(`There is no episode called "${slug}" (no src/${slug}/Episode.tsx). Start one with: node run.mjs new ${slug}`);
};
const slugArg = (s) => k.slugOf(s, /^[a-z][a-z0-9]*$/, SLUG_HINT);
/** A render loads every episode that src/index.tsx lists. One whose sentences have no stage yet stops them all. */
function needPlanned(slug) {
  const index = path.join(root, 'src', 'index.tsx');
  if (!fs.existsSync(index)) return;
  const names = [...fs.readFileSync(index, 'utf8').matchAll(/^\s*import\s.*from\s+"\.\/([a-z][a-z0-9]*)\/Episode"/gm)].map((m) => m[1]);
  const open = names.map((n) => [n, (readJson(dirs(n).lines) ?? []).filter((l) => `${l?.k ?? ''}`.startsWith('TODO')).length]).filter(([, c]) => c > 0);
  if (!open.length) return;
  const mine = open.find(([n]) => n === slug);
  if (mine) k.die(`The episode "${slug}" is not planned yet: ${mine[1]} sentences in src/${slug}/lines.json still have the stage TODO. Give each a stage and a framing first (the skill, section 4).`);
  k.die(`A render loads every episode that src/index.tsx lists, and ${open.map(([n, c]) => `"${n}" (${c} sentences with the stage TODO)`).join(', ')} is not planned yet. Until then no film and no still can be made, of any episode. Plan its lines (the skill, section 4), or take its import line and its Composition line out of src/index.tsx until you do.`);
}

/* The project's own FFmpeg (it comes with the Python package imageio-ffmpeg). Asked once, handed on as AIQUEST_FFMPEG. */
let ffmpegPath = null;
const ffmpeg = () => {
  if (!ffmpegPath) {
    const asked = process.env.AIQUEST_FFMPEG || (k.hasVenv() && k.quiet(k.venvPy, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], {env: k.pyEnv()}));
    ffmpegPath = (asked ? asked.split(/\r?\n/).pop().trim() : '') || 'ffmpeg';
  }
  return ffmpegPath;
};
const toolEnv = () => k.pyEnv({AIQUEST_FFMPEG: ffmpeg()});
/** What FFmpeg says about a file: its length, its picture size, whether it has sound. */
const probe = (file) => {
  const r = k.run(ffmpeg(), ['-hide_banner', '-i', file], {stdio: 'pipe', encoding: 'utf8'});
  const err = `${r.stderr || ''}`;
  const m = err.match(/Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/);
  const v = err.match(/Video:.*?[ ,](\d{2,5})x(\d{2,5})[ ,[]/);
  return {seconds: m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : null, size: v ? `${v[1]}x${v[2]}` : null, audio: /Audio:/.test(err)};
};

/* ---------------------------------------------------------------- check and setup */
function check() {
  const {rows} = k.baseRows();
  const packages = ['remotion', '@remotion/cli', '@remotion/bundler', '@remotion/renderer', '@remotion/three', '@react-three/fiber', '@react-three/postprocessing', 'postprocessing', 'react', 'react-dom', 'three', 'tsx', 'typescript'];
  rows.push(['Remotion and three.js (Node packages)', packages.every((n) => k.findPkg(n)), '', 'node run.mjs setup']);
  rows.push(['Python packages with FFmpeg (.venv)', k.pyCan('numpy, faster_whisper, av, imageio_ffmpeg, onnxruntime, espeakng_loader, phonemizer'), '', 'node run.mjs setup']);
  rows.push(['Fonts (public/caption.ttf, public/display-900.woff2)', fs.existsSync(path.join(root, 'public', 'caption.ttf')) && fs.existsSync(path.join(root, 'public', 'display-900.woff2')), '', 'part of the zip: unpack it again']);
  let st = null;
  if (k.hasVenv()) {
    const text = k.quiet(k.venvPy, ['aiquest/models.py', 'status'], {env: k.pyEnv()});
    try {
      st = JSON.parse(text.slice(text.indexOf('{')));
    } catch {
      st = null;
    }
  }
  const optional = [
    ['Speech model that times a recording (484 MB)', !!st?.speech?.ready, '', 'it downloads by itself the first time a voice is timed'],
    ['Stand-in voice (338 MB)', !!st?.standin?.ready, '', 'it downloads by itself the first time node run.mjs standin runs'],
  ];
  return k.report(rows, optional, 'The test video: node run.mjs example (the whole episode) or node run.mjs example --clip (45 seconds)');
}

function steps() {
  needPackages();
  console.log("\nRemotion's render browser (a small download, once)");
  k.must(k.remotion(['browser', 'ensure']), "downloading Remotion's render browser");
}

function setup(stepsOnly) {
  if (stepsOnly) {
    steps();
    console.log('\nSTEPS DONE');
    return;
  }
  const n = k.nodeCheck();
  if (!n.ok) k.die(`Node.js ${n.version} is too old: this needs ${n.want}. Install the LTS version from https://nodejs.org, open a new terminal, run this again.`);
  console.log('\n1/3 Node packages: Remotion and three.js (about 0.5 GB, a few minutes)');
  k.installNode();
  console.log('\n2/3 Python environment in .venv: speech-to-text, the stand-in voice, FFmpeg');
  k.installPython(['requirements.txt']);
  console.log("\n3/3 The project's own step");
  steps();
  if (check().length) k.die('Setup ended but something is still missing (see the list).');
  console.log('\nSETUP DONE');
}

/* ---------------------------------------------------------------- the script and its lines */
const flat = (s) => s.replace(/\s+/g, ' ').trim();
const scriptText = (slug) => {
  const f = dirs(slug).script;
  if (!fs.existsSync(f)) return '';
  const text = fs.readFileSync(f, 'utf8');
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
};
const linesOf = (slug) => readJson(dirs(slug).lines) ?? [];
const linesSha = (slug) => sha(linesOf(slug).map((l) => l.t).join('\n'));
/** A voice is spoken and timed from src/<slug>/lines.json. It must hold the same words as READ_THIS.txt. */
function scriptFault(slug) {
  const d = dirs(slug);
  const lines = linesOf(slug);
  if (!flat(scriptText(slug))) return `The script is empty. Write the spoken words into ${rel(d.script)} first, then: node run.mjs lines ${slug}`;
  if (!lines.length) return `src/${slug}/lines.json is empty. Run: node run.mjs lines ${slug}`;
  if (flat(scriptText(slug)) !== flat(lines.map((l) => l.t).join(' '))) return `${rel(d.script)} and src/${slug}/lines.json do not hold the same words (the script changed after the lines were made). Run: node run.mjs lines ${slug}`;
  return null;
}
/** Name the voice file in the episode file (`audio: ...` in its film spec). */
function setAudio(slug, value) {
  const f = dirs(slug).episode;
  const t = fs.readFileSync(f, 'utf8');
  let n = 0;
  const out = t.replace(/^(\s*)audio:\s*[^\n]*$/m, (m, sp) => {
    n += 1;
    return `${sp}audio: "${value}",`;
  });
  if (n) fs.writeFileSync(f, out);
  return n > 0;
}
const audioOf = (slug) => {
  const f = dirs(slug).episode;
  return fs.existsSync(f) ? (fs.readFileSync(f, 'utf8').match(/^\s*audio:\s*"([^"]+)"/m) || [])[1] ?? null : null;
};

/* ---------------------------------------------------------------- the voice */
/* One rule: of the recordings lying in episodes/<slug>/voice/ (voice_raw.*, voice.*), the one that was put there   */
/* last is used. voice.wav made by cleaning a raw recording is our own product and does not count as put there.     */
const arrived = (f) => {
  const s = fs.statSync(f);
  return Math.max(s.mtimeMs, s.ctimeMs, s.birthtimeMs);
};
function voiceState(slug) {
  const d = dirs(slug);
  const files = fs.existsSync(d.voice) ? fs.readdirSync(d.voice) : [];
  const named = (stem) => files.filter((f) => path.parse(f).name.toLowerCase() === stem && AUDIO.includes(path.extname(f).toLowerCase())).map((f) => path.join(d.voice, f));
  const done = readJson(d.rawDone);
  const isProduct = (f) => !!done && path.basename(f).toLowerCase() === 'voice.wav' && fs.statSync(f).size === done.outBytes;
  const real = [
    ...named('voice_raw').map((file) => ({kind: 'raw', file})),
    ...named('voice').filter((f) => !isProduct(f)).map((file) => ({kind: 'clean', file})),
  ].map((x) => ({...x, at: arrived(x.file)})).sort((a, b) => b.at - a.at);
  return {d, real, done, isProduct};
}
const setAside = (slug, file) => {
  const old = path.join(dirs(slug).voice, 'old');
  fs.mkdirSync(old, {recursive: true});
  const keep = path.join(old, `${path.parse(file).name}-${Date.now()}${path.extname(file)}`);
  fs.renameSync(file, keep);
  return keep;
};

/** Copy a file the user named into the fixed place, so it is the recording that arrived last. */
function placeVoice(slug, file, raw) {
  const d = dirs(slug);
  const from = [path.resolve(cwd0, file), path.resolve(root, file), path.join(d.voice, file)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  if (!from) k.die(`There is no file "${file}". Give the recording's path, or put it in episodes/${slug}/voice/ as voice.mp3 (a read with retakes: voice_raw.mp3).`);
  const ext = path.extname(from).toLowerCase();
  if (!AUDIO.includes(ext)) k.die(`"${path.basename(from)}" does not look like a sound file. Use mp3, wav, m4a or flac.`);
  fs.mkdirSync(d.voice, {recursive: true});
  const dest = path.join(d.voice, (raw ? 'voice_raw' : 'voice') + ext);
  if (path.resolve(dest).toLowerCase() !== from.toLowerCase()) {
    if (fs.existsSync(dest) && !voiceState(slug).isProduct(dest)) console.log(`An older ${path.basename(dest)} was moved to ${rel(setAside(slug, dest))}.`);
    fs.copyFileSync(from, dest);
  }
  const now = new Date();
  fs.utimesSync(dest, now, now);
  if (!raw && fs.existsSync(d.rawDone) && path.basename(dest).toLowerCase() === 'voice.wav') fs.rmSync(d.rawDone); // this voice.wav is the user's now
  return dest;
}

/** A raw recording with retakes -> episodes/<slug>/voice/voice.wav. Skipped when done for this file and these lines. */
async function cleanRaw(slug, rawFile, io) {
  const st = voiceState(slug);
  const d = st.d;
  const id = {raw: path.basename(rawFile), rawSha: sha(fs.readFileSync(rawFile)), lines: linesSha(slug)};
  const done = st.done;
  if (done && done.raw === id.raw && done.rawSha === id.rawSha && done.lines === id.lines && fs.existsSync(d.cleanWav) && fs.statSync(d.cleanWav).size === done.outBytes) {
    io.say(`The raw recording ${id.raw} is already cleaned for this script: ${rel(d.cleanWav)}`);
    return d.cleanWav;
  }
  if (fs.existsSync(d.cleanWav) && !st.isProduct(d.cleanWav)) io.say(`An older voice.wav was moved to ${rel(setAside(slug, d.cleanWav))}: the cleaned recording takes its place.`);
  fs.rmSync(d.rawDone, {force: true});
  // the sentences the narrator read, with the breath this style leaves after each (kept where a cut is made)
  const lines = linesOf(slug);
  const list = path.join(d.out, 'voice_lines.json');
  fs.mkdirSync(d.out, {recursive: true});
  fs.writeFileSync(list, JSON.stringify(lines.map((l, i) => ({id: `s${i + 1}`, text: l.t, pause: l.end ? 0.8 : 0.35}))));
  io.say(`Cleaning the raw recording ${id.raw}: the best take of each of the ${lines.length} sentences, no fillers, no dead air. About a minute or two for eight minutes of recording.`);
  const code = await io.py(['aiquest/retakes.py', list, rawFile, d.cleanWav, '--edit', d.edit]);
  // a cleaned file with sentences missing must not lie in the voice folder: the next run would take it for a clean read
  if (code !== 0 && fs.existsSync(d.cleanWav)) fs.renameSync(d.cleanWav, path.join(d.out, 'voice_cleaned_incomplete.wav'));
  if (code === 2) {
    const lost = (readJson(d.edit)?.phrases ?? []).filter((p) => p.take === null || p.take === undefined).map((p) => Number(String(p.id).replace(/\D/g, '')));
    const names = lost.map((n) => `  sentence ${n}: ${lines[n - 1]?.t ?? ''}`).join('\n');
    io.fail(`MISSING LINES: these sentences of ${rel(d.script)} were not found in the recording ${id.raw}:\n${names}\n"Not found" means the speech model did not hear them there: they were not recorded, or they were misheard (one-word sentences and names are misheard most often; long recordings more than short ones). Ways on: (1) record them again, the whole script or only these sentences added at the end of the same file, then run this again; (2) change the script to what was said, run node run.mjs lines ${slug}, then run this again; (3) if the user says the sentences are in the recording and it has no slips worth cutting, use it as a clean read: node run.mjs voice ${slug} ${rel(rawFile)} (it is then timed as it is). The cleaned file without these sentences is ${rel(path.join(d.out, 'voice_cleaned_incomplete.wav'))}, for listening only.`);
  }
  if (code !== 0) io.fail(`Cleaning the raw recording failed (exit code ${code}). The reason is in the lines above.`);
  fs.writeFileSync(d.rawDone, JSON.stringify({...id, outBytes: fs.statSync(d.cleanWav).size, made: new Date().toISOString()}, null, 1) + '\n');
  return d.cleanWav;
}

/** Sentence times of a clean voice file: scripts/voice.py (it also writes public/voice/<slug>.wav and names it in the episode file). */
async function timeVoice(slug, file, io) {
  const d = dirs(slug);
  const code = await io.py(['scripts/voice.py', slug, file]);
  if (code !== 0) io.fail(`Timing the voice failed (exit code ${code}). The reason is in the lines above.`);
  const timing = readJson(d.timing);
  const report = path.join(d.out, 'timing_report.txt');
  const text = fs.existsSync(report) ? fs.readFileSync(report, 'utf8') : '';
  const matched = Number((text.match(/words matched to the script: ([\d.]+)%/) || [])[1]);
  const unsure = Number((text.match(/unsure about (\d+) sentences/) || [])[1]);
  if (!timing?.lines?.length) io.fail('No timing was written.');
  io.say(`VOICE TIMED: ${timing.lines.length} sentences, ${timing.total} s, ${Number.isFinite(matched) ? matched + '% of the script\'s words heard' : 'match not reported'}, ${Number.isFinite(unsure) ? unsure : '?'} sentences to check. Read ${rel(report)} before rendering.`);
  if (Number.isFinite(matched) && matched < 85) io.say(`THE RECORDING DOES NOT MATCH THE SCRIPT: only ${matched}% of the words of ${rel(d.script)} were heard. Is this the right recording for this episode? The report lists what differs.`);
  return {file, matched, unsure};
}

/** The stand-in voice for an episode: public/voice/<slug>.wav and the same timing.json a real voice gives. */
async function makeStandin(slug, io) {
  const d = dirs(slug);
  const fault = scriptFault(slug);
  if (fault) io.fail(fault);
  const lines = linesOf(slug);
  const pauses = lines.map((l) => Number((STANDIN.pause * (l.end ? 2.2 : wordsIn(l.t) <= 2 ? 0.8 : 1)).toFixed(3)));
  fs.mkdirSync(d.out, {recursive: true});
  const list = path.join(d.out, 'standin_lines.json');
  const times = path.join(d.out, 'standin.json');
  fs.writeFileSync(list, JSON.stringify(lines.map((l, i) => ({id: i, text: l.t, pause: pauses[i]}))));
  fs.rmSync(times, {force: true});
  const code = await io.py(['aiquest/standin.py', list, d.play, '--json', times, '--speed', STANDIN.speed, '--lead', STANDIN.lead, '--tail', String(pauses[pauses.length - 1])]);
  if (code !== 0) io.fail(`The stand-in voice failed (exit code ${code}). The reason is in the lines above.`);
  const data = readJson(times);
  if (!data || data.lines?.length !== lines.length) io.fail('The stand-in voice wrote no timing for some sentences.');
  const timing = {rate: data.sample_rate, total: data.duration, lines: data.lines.map((l) => ({s: l.t, e: Math.max(l.end, Number((l.t + 0.12).toFixed(3)))})), source: 'standin'};
  fs.writeFileSync(d.timing, JSON.stringify(timing));
  if (!setAudio(slug, `voice/${slug}.wav`)) io.say(`NOTE: no \`audio:\` line found in src/${slug}/Episode.tsx. Add  audio: "voice/${slug}.wav",  to its film spec.`);
  const words = lines.reduce((n, l) => n + wordsIn(l.t), 0);
  io.say(`STAND-IN READY: ${rel(d.play)}, ${data.duration} s, ${lines.length} sentences, ${words} words (${Math.round((words / data.duration) * 60)} words a minute). Timing: src/${slug}/timing.json, marked "source": "standin".`);
  io.say(k.STANDIN_NOTE);
}

/** `voice <slug>`: the recording that arrived last. A raw one is cleaned, then the clean file is timed. */
async function realVoice(slug, io) {
  const st = voiceState(slug);
  const pick = st.real[0];
  if (!pick) io.fail(`There is no recording yet. Put it in episodes/${slug}/voice/ as voice.mp3 (a clean read or a text-to-speech file) or voice_raw.mp3 (a read with retakes), or name the file: node run.mjs voice ${slug} <file>. For a draft without a recording: node run.mjs standin ${slug}`);
  if (st.real.length > 1) io.say(`More than one recording is in episodes/${slug}/voice/. Using the one that was put there last: ${path.basename(pick.file)}`);
  const fault = scriptFault(slug);
  if (fault) io.fail(fault);
  const file = pick.kind === 'raw' ? await cleanRaw(slug, pick.file, io) : pick.file;
  return timeVoice(slug, file, io);
}

const plainIo = {
  say: (line) => console.log(line),
  py: async (args) => k.py(args, {env: {AIQUEST_FFMPEG: ffmpeg()}}).status ?? 1,
  fail: (why) => k.die(why),
};

/* ---------------------------------------------------------------- make */
async function make(slug, args = []) {
  needPackages();
  needEpisode(slug);
  needPlanned(slug);
  const flag = (name) => args.includes(name);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const from = opt('--from');
  const to = opt('--to');
  if (from && !to) k.die('--from needs --to as well');
  for (const [name, v] of [['--from', from], ['--to', to], ['--music', opt('--music')]]) if (v !== undefined && !Number.isFinite(Number(v))) k.die(`${name} needs a number`);
  const name = opt('--name') || slug;
  if (!/^[A-Za-z0-9._-]+$/.test(name)) k.die('--name: letters, digits, dot, dash and underscore only');
  const soundOnly = flag('--sound-only');
  const withSound = soundOnly || !flag('--no-sound');
  const d = dirs(slug);
  const comp = compOf(slug);
  const file = path.join(d.out, `${name}.mp4`);
  const snd = path.join(d.out, `${name}-sound.wav`);
  const voice = path.join(d.out, `${name}-voice.m4a`);
  const tmp = path.join(d.out, `${name}-mixing.mp4`);
  if (soundOnly && !fs.existsSync(file)) k.die(`--sound-only needs ${rel(file)} from an earlier make (same --from, --to and --name)`);
  if (!k.hasVenv()) k.die('The Python environment (.venv) is not there yet (it brings FFmpeg). Run: node run.mjs setup');

  const log = k.openLog(slug, soundOnly ? 3 : withSound ? 5 : 3);
  const env = toolEnv();
  log.say(`Making "${slug}" (composition ${comp})${from || to ? `, seconds ${from || 0} to ${to}` : ''}. The log is out/${slug}/make.log`);
  const lines = readJson(d.lines);
  const timing = readJson(d.timing);
  if (!Array.isArray(lines) || !timing?.lines) log.fail(`src/${slug}/lines.json or src/${slug}/timing.json could not be read. Make them again: node run.mjs lines ${slug}, then node run.mjs voice ${slug} (or standin, or draft).`);
  if (lines.length !== timing.lines.length) log.fail(`src/${slug}/lines.json has ${lines.length} sentences and src/${slug}/timing.json ${timing.lines.length}: the script changed after the voice was timed. Run node run.mjs voice ${slug} again (or standin, or draft).`);
  const audio = audioOf(slug);
  if (audio && !fs.existsSync(path.join(root, 'public', audio))) log.fail(`The episode file names the voice public/${audio}, which is not there. Run node run.mjs voice ${slug} (a recording) or node run.mjs standin ${slug} (a draft).`);
  const standin = !!audio && timing.source === 'standin';
  if (standin) log.say(k.STANDIN_NOTE);
  else if (!audio) log.say('No voice is named in this episode yet: the film is cut to its timing file and has no voice.');
  else if (timing.source === 'draft') log.say(`NOTE: the timing is a draft from word counts, but the episode file names the voice public/${audio}. They will not fit: run node run.mjs voice ${slug} first.`);
  if (standin && voiceState(slug).real[0]?.at > fs.statSync(d.timing).mtimeMs) log.say(`A recording was put into episodes/${slug}/voice/ after the stand-in was made. To use it: node run.mjs voice ${slug}`);

  if (!soundOnly) {
    log.step('view check');
    const code = await log.node(k.needBin('tsx'), ['scripts/check.mts', slug], {must: false, env});
    if (code !== 0 && !(code === 1 && flag('--force'))) log.fail(code === 1 ? `The view check has notes or the episode did not load (see above). Fix what they name (node run.mjs viewcheck ${slug} shows it again), or render anyway with --force.` : `The view check ended with exit code ${code}.`);
    if (code === 1) log.say('   (rendering although the view check has notes: --force)');

    log.step('render');
    const range = from || to ? [`--frames=${Math.round(Number(from || 0) * FPS)}-${Math.round(Number(to) * FPS) - 1}`] : [];
    await log.remotion(['render', 'src/index.tsx', comp, file, '--codec', 'h264', '--crf', '20', '--concurrency', '2', '--timeout', '300000', ...range], {env});
  }

  if (withSound) {
    log.step('music and effects');
    const pass = [...['--no-music', '--no-sfx'].filter((f) => flag(f)), ...(opt('--music') ? ['--music', opt('--music')] : [])];
    await log.node('scripts/sound.mjs', [slug, ...(from || to ? ['--from', String(from || 0), '--to', String(to)] : []), ...pass, '--out', snd], {env});

    log.step('mix');
    // the voice is kept beside the film, so the sound can be made again later without rendering the picture
    if (!soundOnly) {
      fs.rmSync(voice, {force: true});
      if (probe(file).audio) await log.exec(ffmpeg(), ['-v', 'error', '-y', '-i', file, '-vn', '-c:a', 'copy', voice], {env});
    }
    if (fs.existsSync(voice)) {
      // the voice stays exactly as loud as it was; the sound file is already at its level under it
      await log.exec(ffmpeg(), ['-v', 'error', '-y', '-i', file, '-i', voice, '-i', snd, '-filter_complex', '[1:a][2:a]amix=inputs=2:duration=first:normalize=0[a]', '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', tmp], {env});
    } else {
      log.say('   (the film has no voice: it gets the music and the effects alone)');
      await log.exec(ffmpeg(), ['-v', 'error', '-y', '-i', file, '-i', snd, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', tmp], {env});
    }
    fs.renameSync(tmp, file);
  }

  log.step('sheet');
  const info = probe(file);
  const rows = info.seconds ? Math.max(1, Math.ceil((Math.floor(info.seconds / 4) + 1) / 10)) : 13; // as many rows as the film fills
  const sheet = path.join(d.out, `${name}_sheet.jpg`);
  await log.exec(ffmpeg(), ['-v', 'error', '-y', '-i', file, '-vf', `fps=1/4,scale=384:-2,tile=10x${rows}`, '-frames:v', '1', '-q:v', '4', sheet], {env});

  if (standin) log.say(`\n${k.STANDIN_NOTE}`);
  log.done(file, `${info.seconds ? `${info.seconds.toFixed(1)} s, ` : ''}${info.size ?? '1920x1080'}, sound: ${info.audio ? 'yes' : 'no'}. Sheet (a frame every four seconds): ${rel(sheet)}. Now look at three full-size frames: node run.mjs frames ${slug} <seconds,seconds,seconds>${name !== slug ? ` --name ${name}` : ''}`);
}

function quickTest() {
  needPackages();
  needPlanned(EXAMPLE);
  const out = dirs(EXAMPLE).out;
  fs.mkdirSync(out, {recursive: true});
  const props = path.join(out, '_noaudio.json');
  fs.writeFileSync(props, '{"audio": false}');
  const t0 = Date.now();
  const r = k.remotion(['render', 'src/index.tsx', 'ExampleEpisode', path.join(out, 'setup-test.mp4'), '--codec', 'h264', '--crf', '23', '--scale', '0.5', '--frames=0-89', '--concurrency', '2', '--timeout', '300000', `--props=${props}`, '--log', 'error']);
  if (r.status !== 0) k.die("The test render failed. Run it once more: the first run downloads Remotion's render browser.");
  console.log(`\nTest render done in ${((Date.now() - t0) / 1000).toFixed(0)} s: out/example/setup-test.mp4 (3 seconds, half size, no sound)`);
}

/* ---------------------------------------------------------------- stills and sheets */
const tsxOut = (args) => {
  const r = k.run(process.execPath, [k.needBin('tsx'), ...args], {stdio: 'pipe', encoding: 'utf8'});
  if (r.status !== 0) k.die(`${`${r.stdout || ''}${r.stderr || ''}`.trim()}\nFAILED: ${args.join(' ')}`);
  return `${r.stdout || ''}`;
};
/** Tile pictures of one size into sheets of 30 (5 across). Returns the sheets' paths. */
function tile(files, prefix) {
  const sheets = [];
  for (let i = 0; i < files.length; i += 30) {
    const part = files.slice(i, i + 30);
    const list = `${prefix}_list.txt`;
    fs.writeFileSync(list, part.map((f) => `file '${path.resolve(root, f).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n') + '\n');
    const sheet = `${prefix}_sheet${i / 30 + 1}.jpg`;
    const r = k.run(ffmpeg(), ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-vf', `scale=384:-2,tile=${Math.min(5, part.length)}x${Math.ceil(part.length / 5)}`, '-frames:v', '1', '-q:v', '3', sheet]);
    fs.rmSync(list, {force: true});
    if (r.status === 0) sheets.push(rel(path.resolve(root, sheet)));
  }
  return sheets;
}

function stills(slug, args) {
  needPackages();
  needEpisode(slug);
  needPlanned(slug);
  const o = {scale: '0.4', name: null, plain: false};
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--scale') o.scale = args[++i];
    else if (args[i] === '--name') o.name = args[++i];
    else if (args[i] === '--plain') o.plain = true;
    else pos.push(args[i]);
  }
  const usage = `Say which frames. Examples:\n  node run.mjs stills ${slug} 30,120,210 --scale 0.5\n  node run.mjs stills ${slug} kinds            one still of every kind of shot\n  node run.mjs stills ${slug} line 179 2,8,16,40   those frames into sentence 179 (a move)`;
  let frames;
  let name = o.name;
  let extra = '';
  if (pos[0] === 'kinds') {
    const text = tsxOut(['scripts/shots.mts', slug, 'kinds']);
    frames = (text.match(/^FRAMES (.*)$/m) || [])[1];
    name ??= 'k';
    extra = ` out/${slug}/kinds.txt names the shot of each still, in the same order.`;
  } else if (pos[0] === 'line') {
    if (!/^\d+$/.test(pos[1] ?? '') || (pos[2] && !/^\d+(,\d+)*$/.test(pos[2]))) k.die(usage);
    const text = tsxOut(['scripts/shots.mts', slug, 'line', pos[1], ...(pos[2] ? [pos[2]] : [])]);
    frames = (text.match(/^FRAMES (.*)$/m) || [])[1];
    name ??= `m${pos[1]}`;
    extra = ` ${text.split(/\r?\n/)[0]}.`;
  } else {
    frames = pos[0];
    name ??= 's';
  }
  if (!frames || !/^\d+(,\d+)*$/.test(frames) || !/^[a-z0-9]+$/i.test(name) || !(Number(o.scale) > 0)) k.die(usage);
  const d = dirs(slug);
  fs.mkdirSync(d.out, {recursive: true});
  const prefix = `out/${slug}/${name}_`;
  k.must(k.node('scripts/stills.mjs', [prefix, frames, o.scale, compOf(slug), o.plain ? '{"captions":false,"overlays":false}' : '{}']), 'rendering the stills');
  const files = frames.split(',').map((f) => `${prefix}${String(Number(f)).padStart(5, '0')}.jpg`).filter((f) => fs.existsSync(path.join(root, f)));
  if (!files.length) k.die('No stills were written.');
  for (const f of fs.readdirSync(d.out)) if (new RegExp(`^${name}_sheet\\d+\\.jpg$`).test(f)) fs.rmSync(path.join(d.out, f));
  const sheets = k.hasVenv() || process.env.AIQUEST_FFMPEG ? tile(files, `out/${slug}/${name}`) : [];
  console.log(`STILLS DONE: ${files.length} stills (${prefix}<frame>.jpg)${sheets.length ? `, sheets to look at: ${sheets.join(', ')}` : ''}.${extra}`);
}

function characterSheets(who) {
  needPackages();
  needPlanned(null);
  const names = (who || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!names.length || names.some((n) => !/^[A-Za-z0-9_]+$/.test(n))) k.die('Name the characters as they are called in CAST (src/cast.ts). Example: node run.mjs sheets olive   or   node run.mjs sheets you,olive');
  const made = [];
  for (const n of names) {
    k.must(k.node('scripts/stills.mjs', [`out/sheets/head_${n}_`, '0', '1', 'HeadTurns', JSON.stringify({who: n})]), `the head sheet of ${n}`);
    made.push(`out/sheets/head_${n}_00000.jpg`);
  }
  const turn = `out/sheets/turn_${names.join('_')}_`;
  k.must(k.node('scripts/stills.mjs', [turn, '0', '1', 'Turnaround', JSON.stringify({who: names.join(',')})]), 'the turnaround');
  made.push(`${turn}00000.jpg`);
  console.log(`SHEETS DONE: ${made.join(', ')} (the head at ten angles; every view of the body)`);
}

function frames(slug, args) {
  const i = args.indexOf('--name');
  const name = i >= 0 ? args[i + 1] : slug;
  const list = args.find((a, n) => !a.startsWith('--') && (i < 0 || n !== i + 1));
  const d = dirs(slug);
  const final = path.join(d.out, `${name}.mp4`);
  if (!fs.existsSync(final)) k.die(`There is no ${rel(final)} yet. Make it first: node run.mjs make ${slug}`);
  const info = probe(final);
  console.log(`FILE: ${rel(final)}, ${info.seconds?.toFixed(1) ?? '?'} s, ${info.size ?? '?'}, sound: ${info.audio ? 'yes' : 'NO'}`);
  const times = (list || '').split(',').filter(Boolean).map(Number).filter((t) => Number.isFinite(t) && t >= 0);
  if (!times.length) k.die(`Say which seconds, e.g. node run.mjs frames ${slug} 20,200,400`);
  const made = [];
  for (const t of times) {
    const out = path.join(d.out, `${name}_at_${String(t).replace('.', '_')}s.jpg`);
    k.must(k.run(ffmpeg(), ['-v', 'error', '-y', '-ss', String(t), '-i', final, '-frames:v', '1', '-q:v', '2', out]), `taking the frame at ${t} s`);
    made.push(rel(out));
  }
  console.log(`FRAMES DONE (full size, from the finished film): ${made.join(', ')}`);
}

/* ---------------------------------------------------------------- update an older project (run from _update/) */
/* scripts/update-base.json holds a fingerprint of every file of the versions given out before. With it the update   */
/* can tell three cases apart: a file the user never touched (replaced), a file the user changed that this version  */
/* did not change (kept: nothing to merge), and a file both changed (replaced, old copy in the backup, to merge).   */
function update() {
  const target = path.dirname(root);
  if (path.basename(root) !== '_update' || !fs.existsSync(path.join(target, SKILL))) {
    k.die('This command brings an older project up to date. Unpack the new zip into a folder called _update inside the project folder, then run from the project folder: node _update/run.mjs update');
  }
  const studio = readJson(path.join(root, 'studio.json')) ?? {};
  const keep = studio.update?.keep ?? [];
  const merge = studio.update?.merge ?? [];
  const base = readJson(path.join(root, 'scripts', 'update-base.json')) ?? {versions: {}};
  const TEXT = /\.(md|txt|json|ts|tsx|mjs|mts|js|py|gitignore)$/i;
  // text files are compared without regard to Windows or Unix line ends
  const mark = (file) => {
    const data = fs.readFileSync(file);
    return crypto.createHash('sha1').update(TEXT.test(file) ? data.toString('utf8').replace(/\r\n/g, '\n') : data).digest('hex');
  };
  const shipped = (r) => Object.values(base.versions ?? {}).map((v) => v.files?.[r]).filter(Boolean);
  const day = new Date().toISOString().slice(0, 10);
  let backup = path.join(target, '_backup', day);
  for (let n = 2; fs.existsSync(backup); n++) backup = path.join(target, '_backup', `${day}-${n}`);
  const walk = (dir) => fs.readdirSync(dir, {withFileTypes: true}).flatMap((e) => (e.isDirectory() ? (e.name === 'node_modules' || e.name === '.venv' ? [] : walk(path.join(dir, e.name))) : [path.join(dir, e.name)]));
  const res = {added: [], replaced: [], kept: [], yours: [], changed: [], unchanged: 0};
  for (const file of walk(root)) {
    const r = path.relative(root, file).split(path.sep).join('/');
    const dest = path.join(target, r);
    if (!fs.existsSync(dest)) {
      fs.mkdirSync(path.dirname(dest), {recursive: true});
      fs.copyFileSync(file, dest);
      res.added.push(r);
      continue;
    }
    if (keep.includes(r)) {
      res.kept.push(r);
      continue;
    }
    const mine = mark(dest);
    const fresh = mark(file);
    if (mine === fresh) {
      res.unchanged += 1;
      continue;
    }
    const olds = shipped(r);
    const userChanged = !olds.includes(mine);
    if (merge.includes(r) && userChanged && olds.includes(fresh)) {
      res.yours.push(r); // the user's own version of a file this version did not change: nothing to merge
      continue;
    }
    const b = path.join(backup, r);
    fs.mkdirSync(path.dirname(b), {recursive: true});
    fs.copyFileSync(dest, b);
    fs.copyFileSync(file, dest);
    res.replaced.push(r);
    if (userChanged && olds.length) res.changed.push(r);
  }

  const notes = [];
  const index = 'src/index.tsx';
  // src/index.tsx lists the user's episodes: if it had to be replaced, carry their lines over to the new file
  if (res.replaced.includes(index)) {
    const fresh = fs.readFileSync(path.join(target, index), 'utf8');
    const freshLines = new Set(fresh.split(/\r?\n/).map((l) => l.trim()));
    const mine = fs.readFileSync(path.join(backup, index), 'utf8').split(/\r?\n/).filter((l) => l.trim() && !freshLines.has(l.trim()));
    const imports = mine.filter((l) => /^\s*import\s/.test(l));
    const comps = mine.filter((l) => /<Composition\s/.test(l));
    const other = mine.filter((l) => !imports.includes(l) && !comps.includes(l));
    let text = fresh;
    if (imports.length) text = text.replace('// NEW IMPORTS', `${imports.map((l) => l.trim()).join('\n')}\n// NEW IMPORTS`);
    if (comps.length) text = text.replace('{/* NEW COMPOSITIONS */}', `${comps.map((l) => l.trim()).join('\n    ')}\n    {/* NEW COMPOSITIONS */}`);
    fs.writeFileSync(path.join(target, index), text);
    notes.push(`${index}: carried over ${imports.length} import line(s) and ${comps.length} composition line(s) of your episodes.${other.length ? ` ${other.length} other changed line(s) were NOT carried over: compare with the backup.` : ''}`);
  }
  // the skill file: the rules the user added to section 9 (rows of its table) are carried into the new file
  const oldSkill = path.join(backup, SKILL);
  if (res.replaced.includes(SKILL) && fs.existsSync(oldSkill)) {
    const rowsOf = (t) => (t.split(/^## 9\./m)[1] ?? '').split(/^## /m)[0].split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('|') && !/^\|\s*-/.test(l));
    const known = new Set([...rowsOf(fs.readFileSync(path.join(target, SKILL), 'utf8')), ...Object.values(base.versions ?? {}).flatMap((v) => v.rules ?? [])]);
    const added = rowsOf(fs.readFileSync(oldSkill, 'utf8')).filter((row) => !known.has(row));
    if (added.length) {
      const t = fs.readFileSync(path.join(target, SKILL), 'utf8');
      const parts = t.split(/^(?=## )/m);
      const at = parts.findIndex((p) => p.startsWith('## 9.'));
      if (at >= 0) {
        parts[at] = parts[at].replace(/\s*$/, '') + '\n' + added.join('\n') + '\n\n';
        fs.writeFileSync(path.join(target, SKILL), parts.join(''));
        notes.push(`SKILL.md, section 9: ${added.length} rule(s) from your old file were added to the end of the new table. Read them once: each must be a rule of yours, not an older wording of a rule that is already there.\n${added.map((row) => '      ' + row).join('\n')}`);
      } else notes.push(`SKILL.md: ${added.length} rule(s) of yours could not be placed (no section 9 in the new file). Add them by hand:\n${added.map((row) => '      ' + row).join('\n')}`);
    }
    notes.push(`SKILL.md: the new file is in place. Read the old one once (${rel(oldSkill).replace(/^\.\.\//, '')}) for anything else you or the user wrote into it outside section 9, and carry that over.`);
  }
  for (const r of merge.filter((m) => m !== index && m !== SKILL && res.replaced.includes(m) && res.changed.includes(m))) {
    notes.push(`${r}: you changed this file and so did this version. The new file is in place, yours is in the backup. Carry your additions over into the new file (your characters, rooms, hair kinds, titles).`);
  }
  const other = res.changed.filter((r) => !merge.includes(r));
  const where = path.relative(target, backup).split(path.sep).join('/');
  console.log(`\nUPDATE: ${res.replaced.length} files replaced, ${res.added.length} added, ${res.unchanged} already the same, ${res.kept.length + res.yours.length} kept as they were.`);
  if (res.yours.length) console.log(`Kept, because you changed them and this version did not: ${res.yours.join(', ')}.`);
  if (res.kept.length) console.log(`Kept, because they are yours: ${res.kept.join(', ')}.`);
  if (res.replaced.length) console.log(`The replaced files' old copies are in ${where}/.`);
  console.log('Nothing else in the folder was touched: your episodes in src/ and episodes/, your voices in public/voice/, your renders in out/.');
  if (other.length) console.log(`\nREPLACED, AND DIFFERENT FROM THE VERSION 1.1 FILES (changed here, or the folder was version 1.0): ${other.join(', ')}. If you changed one of them on purpose (the engine, a script), compare ${where}/<file> with the new file and bring the change over.`);
  if (notes.length) console.log(`\nTO MERGE:\n${notes.map((n) => '  - ' + n).join('\n')}`);
  /* the unpacked copy has done its work */
  process.chdir(target);
  let left = '';
  try {
    fs.rmSync(root, {recursive: true, force: true, maxRetries: 3});
  } catch {
    left = ' The folder _update/ could not be removed: delete it yourself.';
  }
  console.log(`\nUPDATE FILES DONE.${left} Next, from the project folder: node run.mjs setup   then   node run.mjs check   (see INSTALL.md).`);
}

/* ---------------------------------------------------------------- commands */
const [cmd, ...rest] = process.argv.slice(2);
const newName = (s) => {
  if (!s || !/^[a-z][a-z0-9]*$/.test(s) || RESERVED.includes(s)) k.die(`Give the new episode a name: ${SLUG_HINT}, not ${RESERVED.map((r) => `"${r}"`).join(', ')}. Example: node run.mjs new roadtrip`);
  return s;
};
const viewcheck = (slug, flags) => {
  needPackages();
  needEpisode(slug);
  const r = k.node(k.needBin('tsx'), ['scripts/check.mts', slug, ...flags.filter((f) => f === '-v')]);
  if (r.status !== 0) {
    console.log('\nVIEW CHECK: there are notes to fix (above), or the episode did not load.');
    process.exit(1);
  }
};
switch (cmd) {
  case 'check':
    if (rest[0]) viewcheck(slugArg(rest[0]), rest.slice(1)); // `check <name>` means the episode's view check
    else check();
    break;
  case 'setup':
    setup(rest.includes('--steps'));
    break;
  case 'speed':
    needPackages();
    needPlanned(EXAMPLE);
    k.must(k.node('scripts/gpu.mjs', rest), 'the speed check');
    break;
  case 'example':
    if (rest.includes('--test')) quickTest();
    else if (rest.includes('--clip')) await make(EXAMPLE, ['--to', '45', '--name', 'example-clip']);
    else await make(EXAMPLE, []);
    break;
  case 'new':
    k.must(k.node('scripts/new_episode.mjs', [newName(rest[0])]), 'starting the episode');
    break;
  case 'lines': {
    const slug = slugArg(rest[0]);
    if (!fs.existsSync(dirs(slug).script)) k.die(`There is no episodes/${slug}/READ_THIS.txt. Start the episode first: node run.mjs new ${slug}`);
    k.must(k.node('scripts/lines_from_script.mjs', [slug]), 'making the lines');
    break;
  }
  case 'draft': {
    const slug = slugArg(rest[0]);
    needEpisode(slug);
    k.must(k.node('scripts/draft_timing.mjs', [slug, ...rest.slice(1)]), 'the draft timing');
    const audio = audioOf(slug);
    if (audio) {
      // a voice that was timed before does not fit a timing made from word counts: the draft plays without a voice
      const f = dirs(slug).episode;
      fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^(\s*)audio:\s*"[^"\n]*",?/m, (m, sp) => `${sp}audio: undefined,`));
      console.log(`NOTE: the episode file named the voice public/${audio}. It does not fit a draft timing, so the episode now names no voice (audio: undefined). To get a voice back: node run.mjs voice ${slug} or node run.mjs standin ${slug}`);
    }
    break;
  }
  case 'standin': {
    const slug = slugArg(rest[0]);
    needEpisode(slug);
    const had = voiceState(slug).real[0];
    await makeStandin(slug, plainIo);
    if (had) console.log(`A recording is in episodes/${slug}/voice/ too (${path.basename(had.file)}). The film uses the stand-in until you run: node run.mjs voice ${slug}`);
    break;
  }
  case 'voice': {
    const slug = slugArg(rest[0]);
    needEpisode(slug);
    const file = rest.slice(1).find((a) => !a.startsWith('--'));
    if (file) placeVoice(slug, file, rest.includes('--raw'));
    await realVoice(slug, plainIo);
    break;
  }
  case 'viewcheck':
    viewcheck(slugArg(rest[0]), rest.slice(1));
    break;
  case 'shots': {
    const slug = slugArg(rest[0]);
    needPackages();
    needEpisode(slug);
    k.must(k.node(k.needBin('tsx'), ['scripts/shots.mts', slug, ...(rest.length > 1 ? rest.slice(1) : ['stats'])]), 'reading the shots');
    break;
  }
  case 'stills':
    stills(slugArg(rest[0]), rest.slice(1));
    break;
  case 'sheets':
    characterSheets(rest[0]);
    break;
  case 'sound':
    if (!rest.includes('--demo')) needEpisode(slugArg(rest[0]));
    k.must(k.node('scripts/sound.mjs', rest, {env: toolEnv()}), 'the music and the effects');
    break;
  case 'make':
    await make(slugArg(rest[0]), rest.slice(1));
    break;
  case 'status':
    k.status(slugArg(rest[0]), rest[1] ?? 12);
    break;
  case 'frames':
    frames(slugArg(rest[0]), rest.slice(1));
    break;
  case 'typecheck':
    k.must(k.node(k.needBin('tsc'), ['--noEmit']), 'type check');
    console.log('TYPECHECK OK');
    break;
  case 'py':
    if (!rest[0]) k.die('usage: node run.mjs py <script.py> [args]');
    k.must(k.py(rest, {env: {AIQUEST_FFMPEG: ffmpeg()}}), `python ${rest.join(' ')}`);
    break;
  case 'update':
    update();
    break;
  default:
    k.help(import.meta.url);
}
