// Music and sound effects for an episode, all made in code (no audio files, nothing to license).
//   node run.mjs sound <episode> [--from s] [--to s] [--music -20] [--no-music] [--no-sfx] [--out file.wav]
//   node run.mjs sound --demo            out/sound-demo.wav: 26 seconds of the music with every effect once
// Writes out/<episode>/<episode>-sound.wav: the quiet music bed and the effects, WITHOUT the voice, as long as the
// film. node run.mjs make runs this after the render and mixes the file under the voice.
// The voice's level is read with FFmpeg: the project's own (run.mjs hands its path on as AIQUEST_FFMPEG).
//
// The music is a slow, soft pad (four chords, nine seconds each) with a few bell notes. It sits 20 dB under the
// voice (--music -20; the voice's level is measured from the recording), so it is felt more than heard.
// The effects come from what the lines already say:
//   the line after a scene's last line (end)   air      a soft breath of air (never more than one in 12 seconds)
//   a caller card appears (ov: a caller)       buzz     a phone vibrating twice
//   a phone notification (ov "note:...")       ding     a small bell
//   a clock (ov "t:...")                       tick     two soft clock ticks
//   a counted number (ov "big:...")            thud     a low thump
//   a text message (msg)                       pop      a bubble pop
//   act "enter:..."                            door     a latch and a door closing
//   act "hop:..."                              pop
//   act "grab"                                 thud
//   act "kiss"                                 chime    three rising bell notes
// One more field does the rest by hand:  "sfx": "doorbell"   or  "sfx": ["heart", "click+0.6"]  ("+0.6" = seconds
// after the sentence starts). Names: air buzz ding tick thud pop door knock doorbell chime heart click.
// "sfx": "none" keeps a line silent. Effects made from the lines are dropped when they would land within 0.9 s of
// another one (the air goes first); effects written by hand always play.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
process.chdir(root);
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
const DEMO = args.includes("--demo"), name = DEMO ? "demo" : args[0];
if (!name || (name.startsWith("--") && !DEMO)) { console.log("usage: node run.mjs sound <episode> [--from s] [--to s] [--music -20] [--no-music] [--no-sfx] [--out file.wav]   |   --demo"); process.exit(1); }

const SR = 44100, TAU = Math.PI * 2;
const prng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const midi = (m) => 440 * 2 ** ((m - 69) / 12);
const db = (x) => 10 ** (x / 20);

// ------------------------------------------------------------------------------------------------- the effects
const buf = (sec) => new Float32Array(Math.ceil(sec * SR));
const peak1 = (a) => { let m = 1e-9; for (const v of a) m = Math.max(m, Math.abs(v)); for (let i = 0; i < a.length; i++) a[i] /= m; return a; };
const fill = (sec, fn) => { const a = buf(sec); for (let i = 0; i < a.length; i++) a[i] = fn(i / SR, i); return peak1(a); };
function noise(sec, seed) { const r = prng(seed), a = buf(sec); for (let i = 0; i < a.length; i++) a[i] = r() * 2 - 1; return a; }
function lowpass(a, hz) { const k = 1 - Math.exp((-TAU * hz) / SR); let y = 0; for (let i = 0; i < a.length; i++) { y += k * (a[i] - y); a[i] = y; } return a; }
const bell = (f, t, d) => Math.exp(-t / d) * (Math.sin(TAU * f * t) + 0.35 * Math.exp(-t / (d * 0.5)) * Math.sin(TAU * f * 2.01 * t) + 0.15 * Math.exp(-t / (d * 0.25)) * Math.sin(TAU * f * 3.02 * t));
const soft = (t, a = 0.004) => Math.min(1, t / a);                                  // no click at the start
const thump = (t, f0, f1, d) => soft(t) * Math.exp(-t / d) * Math.sin(TAU * (f1 * t + ((f0 - f1) * d * 0.6) * (1 - Math.exp(-t / (d * 0.6)))));
const FX = {
  air: () => {                                                                       // band-passed noise, opening and closing
    const n = noise(0.75, 11), a = buf(0.75); let lo = 0, bp = 0;
    for (let i = 0; i < a.length; i++) { const u = i / a.length, fc = 350 + 1500 * Math.sin(Math.PI * u) ** 1.5, f = 2 * Math.sin((Math.PI * fc) / SR); lo += f * bp; const hi = n[i] - lo - 0.9 * bp; bp += f * hi; a[i] = bp * Math.sin(Math.PI * u) ** 2; }
    return peak1(a);
  },
  buzz: () => fill(0.62, (t) => { const u = t % 0.34, on = u < 0.22 ? Math.sin((Math.PI * u) / 0.22) ** 0.5 : 0; return on * (0.6 + 0.4 * Math.sin(TAU * 27 * t)) * (Math.sin(TAU * 158 * t) + 0.45 * Math.sin(TAU * 316 * t) + 0.2 * Math.sin(TAU * 474 * t)); }),
  ding: () => fill(1.0, (t) => soft(t, 0.002) * bell(1318.5, t, 0.32)),
  tick: () => fill(0.62, (t) => { const u = t < 0.5 ? t : t - 0.5; return Math.exp(-u / 0.012) * Math.sin(TAU * (t < 0.5 ? 2100 : 1750) * u) * (t < 0.5 ? 1 : 0.8); }),
  thud: () => { const n = lowpass(noise(0.3, 5), 900); return fill(0.3, (t, i) => thump(t, 190, 85, 0.07) + 0.3 * n[i] * Math.exp(-t / 0.014)); },
  pop: () => fill(0.14, (t) => soft(t, 0.002) * Math.exp(-t / 0.035) * Math.sin(TAU * (520 * t + 3600 * t * t))),
  door: () => { const n = lowpass(noise(0.5, 7), 1800); return fill(0.5, (t, i) => 0.5 * n[i] * Math.exp(-t / 0.006) + (t > 0.13 ? thump(t - 0.13, 150, 70, 0.07) + 0.3 * n[i] * Math.exp(-(t - 0.13) / 0.02) : 0)); },
  knock: () => { const n = lowpass(noise(0.6, 9), 2500); return fill(0.6, (t, i) => [0, 0.17, 0.34].reduce((s, k, j) => s + (t >= k ? (thump(t - k, 240, 170, 0.03) + 0.35 * n[i] * Math.exp(-(t - k) / 0.004)) * (j === 2 ? 1 : 0.8) : 0), 0)); },
  doorbell: () => fill(1.9, (t) => soft(t, 0.003) * bell(659.3, t, 0.5) + (t > 0.48 ? soft(t - 0.48, 0.003) * bell(523.3, t - 0.48, 0.75) : 0)),
  chime: () => fill(1.8, (t) => [1046.5, 1318.5, 1568].reduce((s, f, j) => s + (t >= j * 0.11 ? soft(t - j * 0.11, 0.003) * bell(f, t - j * 0.11, 0.55) : 0), 0)),
  heart: () => fill(0.75, (t) => thump(t, 130, 68, 0.06) + (t > 0.27 ? 0.75 * thump(t - 0.27, 115, 62, 0.07) : 0)),
  click: () => { const n = noise(0.06, 3); return fill(0.06, (t, i) => n[i] * Math.exp(-t / 0.0015) + 0.6 * Math.exp(-t / 0.008) * Math.sin(TAU * 2600 * t)); },
};
const GAIN = { air: 0.4, buzz: 0.7, ding: 0.55, tick: 0.5, thud: 0.9, pop: 0.75, door: 0.8, knock: 0.8, doorbell: 0.75, chime: 0.55, heart: 0.9, click: 0.55 };

// --------------------------------------------------------------------------------------------------- the music
const BAR = 9, ATT = 3, REL = 4.5;
const CHORDS = [[48, 55, 64, 71, 74], [45, 52, 60, 67, 71], [41, 48, 57, 64, 67], [43, 50, 57, 62, 69]];   // Cmaj9, Am9, Fmaj9, Gadd9
const ORDER = [0, 1, 2, 3, 0, 2, 1, 3];
function music(L, R, t0, t1) {
  const n = L.length, rnd = prng(20261202);
  const add = (start, sec, gl, gr, fn) => { const i0 = Math.max(0, Math.round((start - t0) * SR)), i1 = Math.min(n, Math.round((start + sec - t0) * SR)); for (let i = i0; i < i1; i++) { const v = fn(t0 + i / SR - start); L[i] += gl * v; R[i] += gr * v; } };
  for (let b = 0; b * BAR < t1; b++) {
    const ch = CHORDS[ORDER[b % ORDER.length]], bs = b * BAR;
    // the random numbers of a bar are drawn whether or not the bar is inside --from/--to, so a part sounds like the whole
    const voices = ch.map((m, j) => ({ f: midi(m), a: j < 2 ? 1 : 0.6 - j * 0.07, tr: 0.07 + rnd() * 0.12, ph: rnd() * TAU, pan: (rnd() - 0.5) * 0.7 }));
    const bells = [0, 1, 2, 3].map((q) => ({ on: rnd() > 0.4, f: midi(ch[2 + Math.floor(rnd() * 3)] + 12), pan: (rnd() - 0.5) * 1.2, t: bs + (q * BAR) / 4 + rnd() * 0.15 }));
    if (bs + BAR + REL < t0) continue;
    for (const v of voices) {
      const i0 = Math.max(0, Math.round((bs - t0) * SR)), i1 = Math.min(n, Math.round((bs + BAR + REL - t0) * SR));
      const wl = TAU * v.f * 0.9987, wr = TAU * v.f * 1.0013, gl = v.a * (1 - v.pan * 0.5), gr = v.a * (1 + v.pan * 0.5);
      for (let i = i0; i < i1; i++) {
        const t = t0 + i / SR, u = t - bs;
        const env = u < ATT ? 0.5 - 0.5 * Math.cos((Math.PI * u) / ATT) : u < BAR ? 1 : 0.5 + 0.5 * Math.cos((Math.PI * (u - BAR)) / REL);
        const am = env * (1 + 0.18 * Math.sin(TAU * v.tr * t + v.ph));
        L[i] += gl * am * (Math.sin(wl * t) + 0.2 * Math.sin(2 * wl * t));
        R[i] += gr * am * (Math.sin(wr * t + 1) + 0.2 * Math.sin(2 * wr * t + 1));
      }
    }
    for (const p of bells) {
      if (!p.on) continue;
      const tone = (u) => soft(u, 0.006) * Math.exp(-u / 0.75) * (Math.sin(TAU * p.f * u) + 0.22 * Math.exp(-u / 0.2) * Math.sin(TAU * 2 * p.f * u));
      const gl = 0.5 * (1 - p.pan * 0.5), gr = 0.5 * (1 + p.pan * 0.5);
      add(p.t, 3, gl, gr, tone); add(p.t + 0.38, 3, gr * 0.36, gl * 0.36, tone); add(p.t + 0.76, 3, gl * 0.14, gr * 0.14, tone);   // two soft echoes
    }
  }
}

// ----------------------------------------------------------------------------------- how loud the voice is
function speechLevel(file) {
  const r = spawnSync(process.env.AIQUEST_FFMPEG || "ffmpeg", ["-v", "error", "-i", file, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], { maxBuffer: 1 << 30 });
  if (r.status !== 0 || !r.stdout || r.stdout.length < 32000) return null;
  const a = new Int16Array(new Uint8Array(r.stdout.subarray(0, r.stdout.length & ~1)).buffer), levels = [];
  for (let i = 0; i + 800 <= a.length; i += 800) { let s = 0; for (let j = i; j < i + 800; j++) s += a[j] * a[j]; const d = 10 * Math.log10(s / 800 / 32768 ** 2 + 1e-12); if (d > -50) levels.push(d); }
  if (levels.length < 20) return null;
  levels.sort((x, y) => x - y);
  return levels[Math.floor(levels.length * 0.75)];                                  // the level inside words (50 ms pieces, upper half)
}

// ------------------------------------------------------------------------------------------------- the events
let total, events = [], voiceDb = null;
if (DEMO) {
  total = 26;
  events = [[1.5, "air"], [4, "buzz"], [6.5, "pop"], [7.3, "pop"], [9, "ding"], [11, "tick"], [13, "thud"], [15, "door"], [16.6, "knock"], [18.2, "doorbell"], [20.6, "chime"], [22.6, "heart"], [24.2, "click"]].map(([t, kind]) => ({ t, kind }));
} else {
  const dir = path.join("src", name);
  if (!fs.existsSync(path.join(dir, "lines.json"))) { console.log(`no episode "${name}" (src/${name}/lines.json is missing)`); process.exit(1); }
  const lines = JSON.parse(fs.readFileSync(path.join(dir, "lines.json"), "utf8")), T = JSON.parse(fs.readFileSync(path.join(dir, "timing.json"), "utf8"));
  if (lines.length !== T.lines.length) { console.log("lines.json and timing.json do not have the same number of lines: make timing.json again"); process.exit(1); }
  total = T.total + 1.2;
  const ep = fs.existsSync(path.join(dir, "Episode.tsx")) ? fs.readFileSync(path.join(dir, "Episode.tsx"), "utf8") : "";
  const voice = (ep.match(/audio:\s*"([^"]+)"/) || [])[1];
  if (voice && fs.existsSync(path.join("public", voice))) voiceDb = speechLevel(path.join("public", voice));
  const auto = [], hand = [];
  let lastAir = -99, kissed = false;
  lines.forEach((l, i) => {
    const s = T.lines[i].s, prev = lines[i - 1] || {}, acts = [].concat(l.act || []).map(String), ov = l.ov || "";
    const mine = [].concat(l.sfx || []).map(String);
    for (const x of mine) { if (x === "none") continue; const [kind, off] = x.split("+"); if (!FX[kind]) { console.log(`line ${i}: no effect called "${kind}" (${Object.keys(FX).join(" ")})`); process.exit(1); } hand.push({ t: s + (Number(off) || 0), kind }); }
    if (mine.length) return;                                                         // a line with its own sfx gets nothing automatic
    if (prev.end && s - lastAir > 12) { auto.push({ t: Math.max(0, s - 0.25), kind: "air" }); lastAir = s; }
    if (ov && ov !== prev.ov) {
      if (ov.startsWith("note:")) auto.push({ t: s, kind: "ding" });
      else if (ov.startsWith("t:")) auto.push({ t: s, kind: "tick" });
      else if (ov.startsWith("big:") || /^n\d/.test(ov)) auto.push({ t: s + 0.05, kind: "thud" });
      else if (ov !== "sub" && ov !== "win") auto.push({ t: s, kind: "buzz" });      // a caller card
    }
    if (l.msg) auto.push({ t: s + 0.04, kind: "pop" });
    for (const a of acts) {
      if (a.startsWith("enter")) auto.push({ t: s, kind: "door" });
      else if (a.startsWith("hop")) auto.push({ t: s + 0.08, kind: "pop" });
      else if (a === "grab") auto.push({ t: s + 0.15, kind: "thud" });
      else if (a.startsWith("kiss") && !kissed) { auto.push({ t: s + 0.3, kind: "chime" }); kissed = true; }
    }
  });
  // a story sound wins over the air of a scene change that lands on the same moment
  auto.sort((a, b) => (a.kind === "air") - (b.kind === "air") || a.t - b.t);
  events = [...hand];
  for (const e of auto) if (!events.some((x) => Math.abs(x.t - e.t) < 0.9)) events.push(e);
  events.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------------------------------------------- the mix
const t0 = Number(opt("--from") || 0), t1 = Math.min(total, Number(opt("--to") || total));
const n = Math.round((t1 - t0) * SR), L = new Float32Array(n), R = new Float32Array(n);
const V = voiceDb ?? -20;                                                            // no recording yet: a usual voice level
const musicDb = Number(opt("--music") ?? -20);
if (!args.includes("--no-music")) {
  music(L, R, t0, t1);
  let s = 0; for (let i = 0; i < n; i++) s += L[i] * L[i] + R[i] * R[i];
  const g = db(V + musicDb) / Math.sqrt(s / (2 * n) + 1e-12);
  for (let i = 0; i < n; i++) {
    const t = t0 + i / SR, f = Math.min(1, t / 2, Math.max(0, (total - t) / 3));     // in over two seconds, out over three
    L[i] *= g * f; R[i] *= g * f;
  }
}
const counts = {};
if (!args.includes("--no-sfx")) {
  const made = {}, top = db(V + 4);                                                  // an effect's peak: about 10 dB under the voice's peaks
  for (const e of events) {
    if (e.t < t0 - 2 || e.t > t1) continue;
    const a = (made[e.kind] ??= FX[e.kind]()), g = top * GAIN[e.kind], i0 = Math.round((e.t - t0) * SR);
    for (let i = Math.max(0, -i0); i < a.length && i0 + i < n; i++) { L[i0 + i] += g * a[i]; R[i0 + i] += g * a[i]; }
    counts[e.kind] = (counts[e.kind] || 0) + 1;
  }
}
const lift = DEMO ? db(14) : 1;                                                      // the demo is raised so it can be heard on its own
const out = opt("--out") || (DEMO ? path.join("out", "sound-demo.wav") : path.join("out", name, `${name}-sound.wav`));
fs.mkdirSync(path.dirname(out), { recursive: true });
const pcm = Buffer.alloc(44 + n * 4);
pcm.write("RIFF", 0); pcm.writeUInt32LE(36 + n * 4, 4); pcm.write("WAVEfmt ", 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(2, 22);
pcm.writeUInt32LE(SR, 24); pcm.writeUInt32LE(SR * 4, 28); pcm.writeUInt16LE(4, 32); pcm.writeUInt16LE(16, 34); pcm.write("data", 36); pcm.writeUInt32LE(n * 4, 40);
let pk = 0;
for (let i = 0; i < n; i++) {
  const l = Math.tanh(L[i] * lift), r = Math.tanh(R[i] * lift); pk = Math.max(pk, Math.abs(l), Math.abs(r));
  pcm.writeInt16LE(Math.round(l * 32767), 44 + i * 4); pcm.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
}
fs.writeFileSync(out, pcm);
const list = Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ") || "none";
console.log(`sound: ${out.replace(/\\/g, "/")} | ${(t1 - t0).toFixed(1)} s | voice ${voiceDb === null ? "not measured (taken as -20 dB)" : voiceDb.toFixed(1) + " dB"} | music ${args.includes("--no-music") ? "off" : musicDb + " dB under it"} | effects: ${list} | peak ${(20 * Math.log10(pk + 1e-9)).toFixed(1)} dB`);
