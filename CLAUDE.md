# What If Story Videos studio

This folder makes long-form animated story videos in the second-person "What If Your CRUSH ...?" format: a romantic
comedy told to the viewer, read by one narrator in very short sentences, shown as 3D rooms with flat paper-doll
characters, cut on every sentence, with two-or-three-word captions and phone overlays. three.js inside Remotion.
No image model, no API key. The film carries the user's voice, with a quiet music bed and a few sound effects under
it that are made in code as well (`scripts/sound.mjs`).

**Use the What If Story Videos skill** (`.claude/skills/what-if-story-videos/SKILL.md`) for anything about an episode:
titles, the script, characters, rooms, the lines, the voice and its timing, the checks and the render.
Read `SCRIPT_PLAYBOOK.md` before writing a script and `STYLE_GUIDE.md` before drawing anything.

**Every command is `node run.mjs ...`**, run from this folder. `node run.mjs` with nothing after it lists them all.
Do not call the files in `scripts/` or `aiquest/` directly, and do not call python, ffmpeg or the package tools
yourself: `run.mjs` finds the project's own.

## Where things live
- `run.mjs`: the one entry point. `aiquest/`: tools shared by all AI Quest styles (the stand-in voice, the speech model, the retake cleaner, FFmpeg). Do not edit them.
- `src/engine/`: the shared engine. Read the file you use. Do not rewrite it for one episode.
- `src/cast.ts`: the characters. `src/sheets/`: the check sheets for them.
- `src/example/`: the template for every new episode (`Episode.tsx`, `lines.json`, `timing.json`). `node run.mjs new <name>` copies it.
- `episodes/<name>/`: `SCRIPT.md` (cover sheet), `READ_THIS.txt` (only the spoken words), `voice/` (the recording: `voice.mp3` for a clean read or a text-to-speech file, `voice_raw.mp3` for a read with retakes; wav, m4a and flac work too).
- `public/voice/<name>.wav`: the voice the film plays (written by `node run.mjs voice <name>` or `node run.mjs standin <name>`).
- `out/<name>/`: check stills, sheets, the timing report, the log of the last make (`make.log`) and the film `<name>.mp4`.

## Rules
- The script is the most important part. The user reads and edits it before anything is voiced or built.
- Our own names, our own recurring object, our own gags. Nothing from the reference channel, nothing from the example.
- The film follows the voice: every cut, mouth and caption comes from `timing.json`. Never time anything in seconds by hand.
- The stand-in voice (`node run.mjs standin <name>`) is for drafts and tests only. Say so whenever a film carries it.
- When the narration names an action, the picture shows it happening inside the shot (`act`).
- What the words claim, the set shows.
- Two people who talk stand turned toward the camera. `node run.mjs viewcheck <name>` must end in "nothing to fix" before a render.
- After a change to a character, look at its head sheet and turnaround before rendering film (`node run.mjs sheets <who>`).
- Look at one still of every kind of shot and at every move at several moments before the full render.
- After a render, look at three full-size frames of the final file. Small sheets hide faults.
- Write code with the file tools, never through a shell heredoc. Run long renders in the background and follow them with `node run.mjs status <name>`.
- Say what was not verified (you cannot hear the voice or watch the film in motion; it was checked on stills).

## AI Quest Studio

When a prompt says it comes from AI Quest Studio, follow the STUDIO RULES in that prompt: print its markers,
never ask a question in chat (stop with a marker instead), and write the results to the job files it names.
Where those rules and this file differ, the STUDIO RULES win. `studio.json` in this folder describes this style
to the studio; nothing else reads it.

## Lessons

`LESSONS.md` in this folder holds what earlier fixes taught, one short rule per line. If it exists, read it before
you write a script or build a video, and follow it. AI Quest Studio adds a rule to it after every fix; outside the
studio, add one yourself when a fix could come back. It is not part of the zip, so an update never replaces it.
