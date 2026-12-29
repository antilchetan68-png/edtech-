"""From a voice recording to an episode that is cut to it.

  node run.mjs voice <episode> [voice file] [--raw]      the normal way (a raw recording with retakes is cleaned first)
  node run.mjs py scripts/voice.py <episode> <voice file>     this script on its own, for a clean recording

Steps:
  1. the recording becomes out/<episode>/voice16k.wav (for the speech-to-text) and public/voice/<episode>.wav (what the film plays);
  2. scripts/align.py reads the start and end of every sentence of src/<episode>/lines.json from the recording and
     writes src/<episode>/timing.json and out/<episode>/timing_report.txt;
  3. the episode file's `audio` line is set to the new file.
Read the report before rendering: it lists every sentence that was heard differently from the script.
The first run downloads the speech model (about 0.5 GB); it runs on this computer's processor, about a minute for
eight minutes of voice. English only: the speech-to-text and the word matching are set to English.
FFmpeg is the project's own (the Python package imageio-ffmpeg): nothing has to be installed for it."""
import os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from aiquest.ffmpeg import need  # noqa: E402

if len(sys.argv) < 3:
    raise SystemExit("usage: node run.mjs voice <episode> <voice file>")
name = sys.argv[1]
voice = sys.argv[2] if os.path.isabs(sys.argv[2]) else os.path.join(ROOT, sys.argv[2])
if not os.path.exists(voice):
    voice = os.path.abspath(sys.argv[2])
src = os.path.join(ROOT, "src", name)
if not os.path.exists(os.path.join(src, "lines.json")):
    raise SystemExit(f"src/{name}/lines.json not found")
if not os.path.exists(voice):
    raise SystemExit(f"{sys.argv[2]} not found")
out = os.path.join(ROOT, "out", name); os.makedirs(out, exist_ok=True)
os.makedirs(os.path.join(ROOT, "public", "voice"), exist_ok=True)
w16 = os.path.join(out, "voice16k.wav"); play = os.path.join(ROOT, "public", "voice", name + ".wav")
def run(cmd, what):
    r = subprocess.run(cmd, cwd=ROOT)
    if r.returncode != 0:
        raise SystemExit("stopped at: " + what)
run([need(), "-v", "error", "-y", "-i", voice, "-ac", "1", "-ar", "16000", w16], "reading the recording (is it a sound file?)")
run([need(), "-v", "error", "-y", "-i", voice, "-ar", "48000", play], "writing the voice the film plays")
report = os.path.join(out, "timing_report.txt")
run([sys.executable, os.path.join(ROOT, "scripts", "align.py"), w16, os.path.join(src, "lines.json"), os.path.join(src, "timing.json"), os.environ.get("WHISPER_MODEL") or "-", report], "timing the sentences")
ep = os.path.join(src, "Episode.tsx")
t = open(ep, encoding="utf-8").read()
new, n = re.subn(r"^(\s*)audio:\s*[^\n]*$", lambda m: f'{m.group(1)}audio: "voice/{name}.wav",', t, count=1, flags=re.M)
if n:
    open(ep, "w", encoding="utf-8", newline="\n").write(new)
else:
    print(f'NOTE: no `audio:` line found in src/{name}/Episode.tsx. Add  audio: "voice/{name}.wav",  to its film spec.')
print(f"timing written: src/{name}/timing.json   report: out/{name}/timing_report.txt   voice: public/voice/{name}.wav")
print("Read the report. Then: node run.mjs viewcheck " + name)
