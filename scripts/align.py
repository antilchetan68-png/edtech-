"""Sentence times from a recorded narration.

The film is cut on sentences (`timing.json`: start and end of every sentence of `lines.json`). This script reads
those times from a recording, on this computer:
  1. the speech model (faster-whisper, on the processor) transcribes the recording with a time for every word;
     the model is downloaded on first use and is the same one in every AI Quest style (aiquest/models.py);
  2. the words are matched to the script's words in order, so each sentence gets its first and last word's time;
  3. each boundary is moved to the quiet gap between the two sentences, found in the loudness of the recording.

Normally run through `node run.mjs voice <episode>` (scripts/voice.py). On its own:
  node run.mjs py scripts/align.py <recording.wav, 16 kHz mono> <lines.json> <timing.json> [model or -] [report.txt]
English only: the transcription and the word matching are set to English.
Writes { rate, total, lines: [{ s, e }], source } and a report of every sentence it is unsure about.
"""
import difflib, io, json, re, sys, wave
import numpy as np

wav_path, lines_path, timing_path = sys.argv[1:4]
model_name = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] not in ("", "-") else None      # None: the one model every style uses (small.en)
report_path = sys.argv[5] if len(sys.argv) > 5 else None

lines = json.load(io.open(lines_path, encoding="utf-8"))
NUM = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine", "10": "ten", "11": "eleven", "12": "twelve"}
def toks(text):
    out = []
    for w in re.findall(r"[a-z0-9']+", text.lower().replace("’", "'")):
        w = w.strip("'")
        if w:
            out.append(NUM.get(w, w))
    return out

# ---- 1. the recording, word by word
import os
cache = wav_path + ".words.json"                        # the transcription is kept beside the wav: the second run takes seconds
if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(wav_path):
    c = json.load(io.open(cache, encoding="utf-8")); heard = [tuple(h) for h in c["heard"]]
    class info: duration = c["duration"]
else:
    sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    from aiquest import models
    model = models.whisper(model_name or os.environ.get("WHISPER_MODEL"))      # on the processor: about a minute for eight minutes of voice
    segs, info = model.transcribe(wav_path, language="en", word_timestamps=True, vad_filter=False, beam_size=5, condition_on_previous_text=False)
    segs = list(segs)
    heard = []                                               # (token, start, end)
    for s in segs:
        for w in s.words or []:
            for t in toks(w.word):
                heard.append((t, float(w.start), float(w.end)))
    json.dump({"duration": info.duration, "heard": heard}, io.open(cache, "w", encoding="utf-8"))
print("heard", len(heard), "words; recording", round(info.duration, 2), "s")

# ---- 2. match them to the script
script, owner = [], []
for i, ln in enumerate(lines):
    for t in toks(ln["t"]):
        script.append(t); owner.append(i)
sm = difflib.SequenceMatcher(a=script, b=[h[0] for h in heard], autojunk=False)
match = [-1] * len(script)
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        match[a + k] = b + k
ratio = sum(1 for m in match if m >= 0) / max(1, len(script))
print("script words", len(script), "matched", round(ratio * 100, 1), "%")

first = {}; last = {}
for j, i in enumerate(owner):
    first.setdefault(i, j); last[i] = j
raw, unsure = [], []
# the heard words that belong to each sentence: from the word after the previous sentence's last recognised word to
# the word before the next sentence's first one. That also places a sentence whose own words were heard differently
# ("1140" for "one thousand one hundred and forty", "decks" for "Dex").
hit = [[match[j] for j in range(first[i], last[i] + 1) if match[j] >= 0] for i in range(len(lines))]
prev_last = [-1] * len(lines); next_first = [len(heard)] * len(lines)
run = -1
for i in range(len(lines)):
    prev_last[i] = run
    if hit[i]: run = hit[i][-1]
run = len(heard)
for i in range(len(lines) - 1, -1, -1):
    next_first[i] = run
    if hit[i]: run = hit[i][0]
for i in range(len(lines)):
    a, b = first[i], last[i]
    lo = hit[i][0] if hit[i] and match[a] >= 0 else prev_last[i] + 1
    hi = hit[i][-1] if hit[i] and match[b] >= 0 else next_first[i] - 1
    if hit[i]: lo, hi = min(lo, hit[i][0]), max(hi, hit[i][-1])
    # between two unrecognised neighbours the spare words are shared out in order
    if not hit[i]:
        k = i
        while k > 0 and not hit[k - 1]: k -= 1
        n = i
        while n < len(lines) - 1 and not hit[n + 1]: n += 1
        span = list(range(prev_last[k] + 1, next_first[n]))
        m = n - k + 1
        mine = span[(i - k) * len(span) // m:(i - k + 1) * len(span) // m] if span else []
        if not mine:
            raw.append(None); unsure.append((i, "no word of it was heard")); continue
        lo, hi = mine[0], mine[-1]
        unsure.append((i, "heard as: " + " ".join(heard[q][0] for q in mine)))
    elif match[a] < 0 or match[b] < 0:
        unsure.append((i, "heard as: " + " ".join(heard[q][0] for q in range(lo, hi + 1))))
    if lo > hi or lo < 0 or hi >= len(heard):
        raw.append(None); unsure.append((i, "could not be placed")); continue
    raw.append([heard[lo][1], heard[hi][2]])
# a sentence that could not be placed takes the space between its neighbours
for i, r in enumerate(raw):
    if r is None:
        p = next((raw[k][1] for k in range(i - 1, -1, -1) if raw[k]), 0.0)
        n = next((raw[k][0] for k in range(i + 1, len(raw)) if raw[k]), info.duration)
        raw[i] = [p + 0.05, max(p + 0.1, n - 0.05)]

# ---- 3. move every boundary to the quiet gap between the two sentences
w = wave.open(wav_path, "rb"); sr = w.getframerate()
x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0
if w.getnchannels() > 1:
    x = x.reshape(-1, w.getnchannels()).mean(axis=1)
hop = int(sr * 0.01)
rms = np.sqrt(np.maximum(1e-12, np.convolve(x * x, np.ones(hop * 2) / (hop * 2), mode="same")[::hop]))
thr = max(0.004, float(np.percentile(rms, 95)) * 0.06)
quiet = rms < thr
# every quiet stretch of at least 50 ms
gaps, k = [], 0
while k < len(quiet):
    if quiet[k]:
        j = k
        while j + 1 < len(quiet) and quiet[j + 1]:
            j += 1
        if j - k >= 4:
            gaps.append((k / 100.0, (j + 1) / 100.0))
        k = j + 1
    else:
        k += 1
# Each boundary between two sentences takes one gap, later boundaries take later gaps, and the choice that fits all
# of them best wins (within 0.15 s of where the words were heard costs nothing, and long gaps beat short ones: the
# word times can be 0.4 s off, and a 50 ms dip inside a sentence is not a boundary). Choosing boundary by boundary went wrong on
# one-word sentences ("Olive." "Yeah?"): the word times were late and two boundaries took the same gap.
import bisect
mids = [(g[0] + g[1]) / 2 for g in gaps]
NOGAP = 0.6
best = {-1: (0.0, [])}                                   # last gap used -> (cost, choices so far)
for i in range(len(raw) - 1):
    t = (raw[i][1] + raw[i + 1][0]) / 2
    lo, hi = bisect.bisect_left(mids, t - 0.9), bisect.bisect_right(mids, t + 0.9)
    nxt = {}
    for lastg, (cost, path) in best.items():
        cands = [(None, NOGAP)] + [(g, max(0.0, abs(mids[g] - t) - 0.15) - 1.6 * min(gaps[g][1] - gaps[g][0], 0.5)) for g in range(max(lo, lastg + 1), hi)]
        for g, c in cands:
            key = lastg if g is None else g
            if key not in nxt or cost + c < nxt[key][0]:
                nxt[key] = (cost + c, path + [g])
    best = nxt
choice = min(best.values(), key=lambda v: v[0])[1]
out = [list(r) for r in raw]
runon = 0
for i, g in enumerate(choice):
    if g is None:
        runon += 1
        m = (raw[i][1] + raw[i + 1][0]) / 2
        out[i][1], out[i + 1][0] = m, m
    else:
        pad = min(0.03, (gaps[g][1] - gaps[g][0]) / 4)
        out[i][1], out[i + 1][0] = gaps[g][0] + pad, gaps[g][1] - pad
# the very first start and the very last end: the first and last loud moments
loud = np.where(~quiet)[0]
if len(loud):
    out[0][0] = max(0.0, min(out[0][0], loud[0] / 100.0) if abs(out[0][0] - loud[0] / 100.0) < 0.6 else out[0][0])
    out[-1][1] = (loud[-1] + 1) / 100.0 if abs(out[-1][1] - loud[-1] / 100.0) < 1.0 else out[-1][1]
for i, r in enumerate(out):
    if r[1] - r[0] < 0.12:
        unsure.append((i, "came out shorter than 0.12 s"))
        r[1] = r[0] + 0.12
total = len(x) / sr
json.dump({"rate": sr, "total": round(total, 3), "lines": [{"s": round(r[0], 3), "e": round(r[1], 3)} for r in out], "source": "recording"}, io.open(timing_path, "w", encoding="utf-8"))

words = len(script); speech = sum(r[1] - r[0] for r in out)
rep = ["%d sentences, %d words, %.1f s: %.0f words a minute overall, %.0f while speaking, pauses %.0f%%" % (len(out), words, total, words / total * 60, words / speech * 60, (1 - speech / total) * 100),
       "words matched to the script: %.1f%%; boundaries with no quiet gap (speech runs on): %d" % (ratio * 100, runon),
       "unsure about %d sentences:" % len(unsure)]
for i, why in unsure:
    rep.append("  %3d  %6.2f-%6.2f  %s  | %s" % (i, out[i][0], out[i][1], why, lines[i]["t"][:70]))
# what was said that is not in the script, and the other way round
for tag, a0, a1, b0, b1 in sm.get_opcodes():
    if tag != "equal":
        rep.append("  %-7s script[%s] heard[%s] at %.1f s" % (tag, " ".join(script[a0:a1]), " ".join(h[0] for h in heard[b0:b1]), heard[min(b0, len(heard) - 1)][1]))
print("\n".join(rep[:3]))
if report_path:
    io.open(report_path, "w", encoding="utf-8").write("\n".join(rep) + "\n")
