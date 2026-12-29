# What If Story Videos, made by Claude

Version 1.2 (3 December 2026)

Give Claude Code this folder and it makes long-form animated story videos in the "What If Your CRUSH ...?" format:
a romantic comedy told to the viewer ("you"), read by one narrator in very short sentences, shown as 3D rooms with
flat paper-doll characters. The camera cuts on every sentence, every line gets its caption, phone calls and text
messages pop up as overlays, and when the story says she grabs your arm, she grabs your arm. You pick the idea,
approve the script and record the voice. Claude does the rest.

**Claude, if you were asked to set this up, install it or update it: open `INSTALL.md` and follow it step by step.**

The zip contains the skill, the whole project and one finished episode as a working example
("What If You Were SNOWED IN With Your CRUSH?", about eight minutes) with a computer voice as a stand-in.

## What you need

| | |
|---|---|
| **Claude Code** | Runs on a paid Claude plan. |
| **Node.js 20.19 or newer, Python 3.10 to 3.12** | You do not have to install them yourself: Claude checks which are missing and installs them, after it asks. No FFmpeg install is needed: the project brings its own. |
| **A graphics card** | The film is drawn in 3D, thousands of frames. Strongly recommended: without one the frames are drawn in software, and the eight-minute example then takes about 11 hours instead of about 25 minutes (the 25 minutes were measured on one computer, the 11 hours are the estimate of the speed check on the same computer). |
| **Your voice** | A phone recording is fine, also one with retakes and slips in it. Text-to-speech works too. |
| **Disk space** | About 1.1 GB for the tools (measured; the first renders add a few hundred MB of cache), plus 0.5 GB the first time a voice is timed (the speech model) and 0.3 GB the first time the stand-in voice is used. |

No API key and no image generator: the rooms, the characters, the captions and the overlays are all drawn in code.
The sound is made in code as well: a quiet ambient music bed under your voice and a few effects on story events (a
phone buzzing, a message pop, a door). No audio files, nothing to license. Want your own music instead? Ask Claude to
leave the music out and add yours in an editor.

Made and tested on Windows. On a Mac it needs macOS 14 or newer (Apple Silicon) or macOS 13 or newer (Intel); not
tested there. Not tested on Linux either.

## Install (3 steps)

1. Make a new, empty folder and put `what-if-story-videos-v1.2.zip` in it.
2. Open Claude Code in that folder.
3. Type the first prompt below.

**You already have a project folder from an earlier version?** Put `what-if-story-videos-v1.2.zip` into that folder, open Claude Code
there and type `Update the skill from the zip in this folder.` Your episodes, your characters, your rooms and your
recordings stay. Do not unpack the zip over the folder yourself.

## The three prompts

That is all you type. The skill already knows the rest.

**1. Set it up**
```
Set up the skill from the zip in this folder.
```
Claude unpacks the zip and follows the install guide inside it (`INSTALL.md`). It lists what is on your computer and
what is missing, installs what is missing after you say yes, and tells you how fast your computer renders.
Then it asks whether to make the test video: the whole example episode. Say yes if the time it names is fine for you;
otherwise ask for the 45-second clip.

**2. Idea and script**
```
Use the What If Story Videos skill. Pitch me 10 titles.
```
Answer with the number you like. Claude writes the script and stops. Read it, change what you want, then record it
(fast and clear, a short breath after each sentence) and put the file in the folder.

**3. Make the episode**
```
My recording is voice.mp3. Make the episode.
```
Claude now runs the whole chain without asking you anything: one entry per sentence, the cast and the rooms, where
everyone stands, the time of every sentence in your recording, its own checks, check pictures, the render and a last
look at the result. Your episode is `out/<name>/<name>.mp4`, 1920x1080 at 30 frames a second, ready to upload.

**If something looks wrong afterwards**, say it in plain words. That one thing is fixed and a rule is added so it
does not come back.
```
At 3:20 her arm goes through his shoulder.
```

## Your voice: four ways

| You have | What you say | What happens |
|---|---|---|
| **A clean recording** (one read, no slips) | `My recording is voice.mp3.` | It is timed sentence by sentence. |
| **A raw recording** (retakes, false starts, "um", "wait, again") | `My recording is voice.mp3. It has retakes in it.` | It is cleaned first: the best take of every sentence is kept, the rest is cut. Then it is timed. Best for short pieces or a read with few slips: see the note below. |
| **A text-to-speech file** | `My voice file is voice.mp3.` | The same as a clean recording. |
| **Nothing yet** | `Make a draft with the stand-in voice.` | A computer voice reads the script, so you can see the episode before you record. For drafts and tests only: do not publish it. Its first use downloads 338 MB. |

mp3, wav, m4a and flac all work. The speech model that times a recording runs on your own computer. Nothing is sent
anywhere.

**For a whole episode, a clean read is the safe way.** Cleaning a raw recording depends on the speech model hearing
every sentence, and very short sentences are misheard now and then: on a real eight-minute read the cleaner did not find 5 of 301 sentences that were spoken, and
Claude then stops and names them. You can record those sentences again at the end of the same file, or have the
recording used as it is.

## Make it yours (three more prompts)

**Your characters**
```
Give my channel its own main character and its own girl: <hair, hat or none, colours>.
Show me the head sheets before you change anything else.
```

**Your world**
```
My stories happen in <a school, a beach town, a space station>. Build me the first room for it
and show me three test pictures.
```

**One improvement per episode**
```
Write what we fixed today into the skill as one short rule,
and add it to the view check if a check can catch it.
```

## What is in the zip

```
.claude/skills/what-if-story-videos/SKILL.md   the skill: every stage, every command, every rule
CLAUDE.md, INSTALL.md                          what Claude reads when it opens the folder; install and update steps
run.mjs                                        the one command file: node run.mjs <command> does everything
SCRIPT_PLAYBOOK.md                             how the scripts work: the skeleton, the jokes, the numbers, a checklist
STYLE_GUIDE.md                                 the look, measured frame by frame, and how the characters are drawn
PREMISES.md                                    which ideas work, titles that are taken, open ideas
src/engine/                                    the engine: the drawings, the paper dolls, the rooms, the camera, the film
src/cast.ts                                    the characters
src/example/                                   the example episode: 301 sentences with their shots, faces, poses and moves
src/sheets/                                    check sheets for a character (head at ten angles, turnaround)
episodes/example/                              the example's script with its beat table and running gags
scripts/                                       the steps behind run.mjs: new episode, timing, checks, check pictures, music and effects
aiquest/                                       tools shared by all AI Quest styles: stand-in voice, speech model, retake cleaner, FFmpeg
public/                                        the two fonts with their licences, the example's stand-in voice
studio.json, studio/                           what AI Quest Studio reads about this style; nothing else uses them
```

## Fair use of this

- The format is modelled on a YouTube channel that makes second-person crush stories. This project is not connected
  to that channel and contains none of its footage, drawings, scripts or sound. Do not copy its stories, characters,
  lines or running gags (`PREMISES.md` lists its titles so Claude avoids them).
- The example's main character is drawn after that channel's main character, with other colours. **Give your channel
  its own characters before you publish** (the first "Make it yours" prompt): it takes one prompt.
- The example episode is there to study, render and take apart. Write your own stories for your own channel; do not
  upload the example.
- The caption font is DejaVu Sans Bold and the display font is Montserrat (SIL Open Font License). Both licences are
  in `public/`.
- The example's voice and the stand-in voice are a computer voice (Kokoro, Apache 2.0 licence). Record your own.

## If something breaks

- **"python" opens the Microsoft Store (Windows):** install Python 3.12 (`winget install Python.Python.3.12`) and tell Claude.
- **Python 3.13 or newer is installed and the setup refuses it:** install Python 3.12 next to it. Both can stay.
- **The test video fails on the first try:** tell Claude "make the test video" again; the first run downloads Remotion's browser.
- **Rendering is very slow:** ask Claude "how fast does this computer render?". If the answer is software drawing,
  the computer has no usable graphics card for the browser. Software drawing works but is about 29 times slower: the eight-minute example takes about 11 hours, by the estimate of the speed check, instead of about 25 minutes (one computer). Make shorter episodes, or render overnight.
- **A cut is early or late against your voice:** tell Claude where. It reads the timing report for that sentence and
  fixes the boundary.
- **A sentence is missing after a raw recording was cleaned:** Claude names the sentences it could not find. Record
  those again at the end of the same file, or tell Claude what you said instead. If you did say them, the speech
  model misheard them: tell Claude to use the recording as a clean read.
- **Someone is in profile, covered, or in the wrong place:** tell Claude where and when. It fixes it and adds a rule.

## Versions

- **1.2 (3 December 2026):** One command file for everything (`node run.mjs ...`). The same stand-in voice as in
  every AI Quest style, for drafts before you record. A raw recording with retakes is cleaned up by itself. No FFmpeg
  install any more. The speech model runs on the processor of any computer. Update steps that keep your episodes,
  characters and rooms. Works with AI Quest Studio.
- **1.1 (2 December 2026):** Music and sound effects, made in code and mixed under the voice.
- **1.0 (25 November 2026):** The first version.
