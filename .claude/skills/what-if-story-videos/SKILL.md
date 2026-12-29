---
name: what-if-story-videos
description: What If Story Videos. Make a long-form animated story video in the second-person "What If Your CRUSH ...?" format - a romantic comedy told to the viewer ("you"), read by one narrator in very short sentences, shown as 3D rooms with flat paper-doll characters, a camera that cuts on every sentence, two-or-three-word captions, caller cards and text-message overlays. three.js inside Remotion, everything drawn by code, no image model, no API key. Use for "a what-if story video", "a crush story", "an animated story like the example", pitching titles or premises for it, writing its script, drawing a new character, building a new room, cutting the film to a voice recording, or continuing an episode.
---

# What If Story Videos

Everything runs inside this project folder. The working example is a whole episode, "What If You Were SNOWED IN With
Your CRUSH?" (301 sentences, about eight minutes): its film is `src/example/`, its script `episodes/example/`.
Every new episode is a copy of it with a new story. Read these before the first episode:

- `SCRIPT_PLAYBOOK.md`: how the scripts work. **The script matters more than the pictures.** Viewers forgive small
  drawing faults when the story and the jokes land; they do not forgive a flat script.
- `STYLE_GUIDE.md`: what the style looks like, measured on a reference video, and how the characters are drawn.
- `PREMISES.md`: which kinds of premise work, titles that are taken, ideas that are open.

The reference channel's videos are study material for the format only. Never copy its stories, characters, lines,
running gags or shots, never use its footage, and do not say its name inside a video.

**Every command is `node run.mjs ...`, run from the project folder.** `run.mjs` is the one entry point: it finds the
project's own Python, FFmpeg and packages. Do not call the files in `scripts/` or `aiquest/` directly, and do not
call python, ffmpeg or the package tools yourself. `node run.mjs` with nothing after it lists every command.

## How an episode runs: three messages from the user, two stops

1. **"Set it up"** (`INSTALL.md`): section 0. Check the computer, install what is missing after a yes, say how fast
   this computer renders, then **ask** whether to make the test video. Stop after that.
2. **"Pitch me titles" / "write me an episode":** sections 1 and 2. Pitch, wait for the pick (a number is enough),
   write `SCRIPT.md` and `READ_THIS.txt`, show the script. **Stop.** The user edits it and records the voice.
3. **"Here is my recording"** (or "make a draft with the stand-in voice"): sections 3 to 8 **without stopping and
   without asking**: lines, cast and rooms, stages, the voice and its timing, the view check, check stills, render,
   full-size frames. Say in one line what each stage produced. End with one report: where the file is, its length, what the checks found and what you fixed, and what
   you did not verify (you cannot hear the voice or watch the film in motion: say so).

Stop in the middle of step 3 only if the recording does not match the script, or if the story needs a character or a
room that would change what the user approved. Never stop to ask "shall I continue?".

If the user wants to see a draft before recording, build it with the stand-in voice or with a silent draft timing
(section 5).

## 0. Before the first episode

- `node run.mjs check` lists what is found and missing. Show the list, ask before `node run.mjs setup` (it installs
  the Node packages, a Python environment in `.venv` and Remotion's render browser, and ends with `SETUP DONE`).
  The project needs Node.js 20.19 or newer and Python 3.10 to 3.12. No FFmpeg install: the project brings its own.
- `node run.mjs speed` says which graphics device draws the frames and how long the example would take to render
  here (its last lines start with `ESTIMATE` and `SPEED_JSON`). Tell the user. On the machine this was built on,
  the eight-minute example takes about 25 minutes on a computer with a graphics card (measured on a GeForce GTX 1080). Software drawing works but is about 29 times slower: the eight-minute example takes about 11 hours, by the estimate of the speed check, instead of about 25 minutes (one computer).
  `node run.mjs speed --software` measures what the computer does without its graphics card.
- **The test video.** When everything is installed, ask one yes-or-no question: make the test video now? It is the
  whole example episode with a computer stand-in voice; say the time `speed` estimated. On a yes:
  `node run.mjs example`, then say the file, its length and the time it took, and look at three full-size
  frames yourself. If the estimate is over an hour, say so and offer the 45-second clip instead
  (`node run.mjs example --clip`). `node run.mjs example --test` (3 seconds, half size, no sound) is only for
  finding the fault when a render fails.
- No API key, no image model. The rooms, the characters, the captions and the overlays are drawn by code. The only
  downloads after the install are the speech model that times a recording (484 MB, first use) and the stand-in
  voice (338 MB, first use). Both run on this computer.
- Music and sound effects are made in code too (section 7): a quiet ambient bed under the voice
  and a few effects on story events. No audio file is downloaded and nothing is licensed. If the user wants a real
  music track instead, it is theirs to add (`--no-music` keeps the effects); do not invent a source for one.

## 1. Title and premise

- The title is **"What If Your CRUSH [one thing that puts her in your daily life]?"** or a close variant, with two or
  three words in capitals. `PREMISES.md` has the test a premise must pass (a cage, a clock, she has the upper hand,
  someone innocent made it happen, a reason she secretly wanted it) and a list of open ideas.
- Check `PREMISES.md` for titles that are taken and search YouTube for the exact title. Skip what exists.
- Pitch 10: the title, the cage and the clock in one line each, the first sentence, the recurring object.
- The user picks. Nothing is written before the pick.

## 2. Script

Write it from `SCRIPT_PLAYBOOK.md`; section 9 there is the checklist. The essentials:

- Second person, present tense, one narrator reads every line. Sentences of about four words; dialogue lines of one
  to six words. Who speaks is told by an action tag before the line, by strict alternation, or by a name in the line.
- Count the words: **171 a minute**. Eight minutes is about 1,370 words; fifteen about 2,560.
- Our own names, our own recurring object, our own running gags. Three or four gags planted in the first quarter,
  each paid off twice, one of them as the last line.
- Every action the narration names must be something the picture can show (section 4, "Movement").
- Start the episode with `node run.mjs new <name>` (lower-case letters and digits, starting with a letter; not
  `example`, `engine`, `sheets` or `cast`). It makes the two files to write:
  - `episodes/<name>/READ_THIS.txt`: only the spoken words, one paragraph per beat. This is what the user records.
  - `episodes/<name>/SCRIPT.md`: the cover sheet (premise test, cast, running gags and where they pay off, a beat
    table with word counts). `episodes/example/SCRIPT.md` shows the shape.
- **The user reads and edits the script before anything is voiced or built.** Show the narration, the word count and
  the running time, and stop.
- The user records it (a phone is fine, text-to-speech works too) fast and clear with a short breath after each
  sentence. Retakes and slips may stay in the recording: section 5 cleans them out.

## 3. Cast and rooms

**Characters** are `Look` objects in `src/cast.ts`: colours plus a choice of parts. A new person is a new entry there
and in `CAST`.

- Give every new character **a silhouette of its own** (hair kind, a hat or none, height), not only other colours.
- After any change to a character, render the sheets and look at them **before** rendering film:
  `node run.mjs sheets <name>` (or `node run.mjs sheets <name>,<other>`; the names are the keys of `CAST`). It
  writes the head at ten angles (`out/sheets/head_<name>_00000.jpg`) and the turnaround of all named characters
  (`out/sheets/turn_<names>_00000.jpg`).
  Look at 0, 25, 50 and 60 degrees, the side and the back. A hat must sit on the hair, hair must come out from under
  it, no bare patch may show between two hair shapes.
- A new hair kind or hat is new drawing code in `src/engine/paper.ts` (`drawHead`): one branch each for the front,
  the side and the back drawing. Copy the nearest existing kind. Fewer, calmer shapes read better than many small
  ones: one inked shape per mass of hair, detail inside it as a strand or a lighter band.
- The example's main character is drawn after the reference channel's boy with other colours. Tell the user to make
  the characters their own before publishing (colours, hair, hat), and do it when they ask.

**Rooms** are functions that return a set (`src/engine/room.ts`: `bedroom`; `src/engine/house.ts`: `kitchen`,
`living`, `porch`). A set is boxes, cylinders and low-poly lumps with lights, and `parts`: things an episode shows,
hides or changes (the notebook, the candle, the car).

- A new room is a new function of the same shape. Start from `shell()` in `house.ts` (walls, a window, the weather
  outside, the lights) and add furniture with `box`, `cyl`, `blob`.
- Give the room the level of small detail the bedroom has (a heap of clothes, books, a lamp): empty rooms look cheap.
- One set per light state: the example registers `living`, `livingDark`, `livingBright` as three sets.
- Things that change during the episode switch on a **sentence**, never on a number of seconds
  (`liOf("She picks it up.")` in the example).

## 4. The episode file and its lines

`src/<name>/Episode.tsx` builds the film from two data files:

- `lines.json`: one entry per spoken sentence. `node run.mjs lines <name>` makes the entries from
  `READ_THIS.txt` and keeps what you already planned when the script changes. Run it again after every change to
  the script: the voice commands refuse to run while the two files hold different words. A new sentence gets the
  stage `TODO`. The voice commands work with that, but **nothing renders until every sentence has a real stage**,
  and that goes for every episode in the folder, because a render loads all episodes that `src/index.tsx` lists.
  The render commands name the episode that is still open.
- `timing.json`: when each sentence starts and ends (section 5).

A new shot starts whenever the `stage:framing` of a sentence differs from the one before, so the film is cut on the
sentences. Aim for a median shot of about 1.6 seconds: `node run.mjs shots <name> stats`.

### A line

```json
{"t": "Okay, Chef.", "k": "S3b:fuO", "o": "grin/bookLow", "talk": "o", "act": "o<book"}
```

| Field | Meaning |
|---|---|
| `t` | The words, exactly as in `READ_THIS.txt` |
| `k` | `stage:framing`, or a list of them to cut inside one sentence |
| `y`, `o`, `m` | Each character's `face/pose` for the sentence (you, the girl, mom in the example) |
| `talk` | Whose mouth moves. Leave it out for narration |
| `nod` | Who nods |
| `end` | `true` on the last sentence of a beat: a longer breath after it |
| `whip` | Frames of fast camera move into this sentence's shot instead of a hard cut (6 to 9) |
| `ov` | An overlay: a caller card (`mom`, `dex`), big yellow text (`big:19 HOURS`), a clock badge (`t:4:00 PM`), a message notification (`note:MARCUS`), the subscribe button (`sub`) |
| `th` + `msg` | A text-message thread. `th` names it; `msg` is `["l" or "r", text]`, one bubble per sentence, kept on screen while the next sentences carry the same `th`. `[photo]` is a picture bubble |
| `act` | Movement inside the shot, one name or a list (below) |
| `sfx` | A sound effect by hand, one name or a list: `air`, `buzz`, `ding`, `tick`, `thud`, `pop`, `door`, `knock`, `doorbell`, `chime`, `heart`, `click`. `"knock+0.6"` plays 0.6 s after the sentence starts. `"none"` keeps the line silent. Most lines need none: section 7 lists what plays by itself |

Faces: `flat`, `neutral`, `smile`, `smug`, `wide`, `sweat`, `sad`, `gloom`, `happy`, `grin`, `side`, `read`,
`nervous`, `panic`, `squeeze`, `blush`, `stun`. Add to `FACES` from the parts in `paper.ts` (eyes `open`, `wide`,
`happy`, `closed`, `smug`, `angry`, `sad`, `squeeze`, `side`; mouths `smile`, `grin`, `open`, `o`, `flat`, `frown`,
`wavy`, `teeth`, `smirk`, `tongue`; extras `blush`, `sweat`, `anger`, `tears`, `gloom`).

Poses: `idle`, `phone`, `phoneLow`, `point`, `wave`, `shrug`, `crossed`, `hips`, `up`, `chin`, `panic`, `hold`, and
the example's own in `MYPOSES` (`book`, `rex`, `reach`, `pad`, `cup`, `cupOut`, `phoneShow`, `grab`, `sipUp`).
An arm is `[raise, elbow]` in degrees. **Work out where the hand ends before inventing a pose:** upper arm 0.26 m,
forearm 0.24 m, shoulder 0.125 m from the middle at 1.10 m (`armPts` in `paper.ts`). Things in the hand: `phone`,
`cup`, `book`, `bookShut`, `rex`, `pad`; add `frontR` / `frontL` when the arm must be drawn over the head and long hair.

### Stages: where everyone stands

A stage names a set and puts each character on a spot with a facing (`STAGES`). Stages with nobody in them (`ins`,
`kins`) are for inserts of things.

- **Two people who talk stand "cheated open"**, as on a stage: `open(set, youAt, otherAt, side)` turns both bodies to
  the side the cameras are on and only a fifth of the way toward each other, heads a little further. Standing truly
  face to face shows the camera two profiles, and the profile is the weakest drawing.
- When someone must look away (out of the window, walking off), turn them **fully** away, in a stage of their own:
  the back drawing is fine.
- **Sitting:** `sit(youX, otherX, set)`. The figure is lowered until its hips are just above the seat, placed 0.26 m
  behind the seat's front edge, and gets thighs lying on the seat and shins hanging over the front. Never lower a
  standing figure into a seat, and never stand a seated drawing in front of the furniture.
- **Lying in bed:** the head alone on the pillow (`yHead`) and a lump under the blanket in the set.
- **Two people who touch need 0.45 to 0.5 m between their middles**, or the nearer one's hair covers the other's face.
  The one who reaches stands a few centimetres nearer the camera, so her arms are drawn over him.
- With both facing the camera, the arm toward the other person is `armL` for whoever stands on the left of the picture.

### Framings: the camera

`camFor(stage, key)` holds them. For people: `wide`, `wide2`, `two`, `high`, `cuY` / `fuY` / `medY` / `low` (close-up,
face, medium, low angle on you), `cuO` / `fuO` / `medO`, `cuM` / `medM`. For things and places, fixed cameras with a
position and a look point (`win`, `note`, `pan`, `tv`, `door`, `car`).

- The camera looks **down on heads by 12 to 16 degrees**. That is what puts the faces low on the head, as the style has it.
- Close-ups come from between where the head points and the side the cameras are on, so everyone in frame is seen
  from the front.
- Every framing pushes in slowly and sweeps a few degrees round its subject. The sweep is centred on the planned
  framing, alternates direction from shot to shot and never covers more than 14 degrees in one shot.
- The camera is kept inside the room's walls. Look at a still of every fixed camera: furniture between camera and
  actor is not caught by any check.

### Movement

When the narration names an action, **the picture shows it happening, inside the shot**. A pose or a place that only
changes at a cut reads as a slideshow.

- Always, with nothing in `lines.json`: a pose blends from the previous sentence's pose inside a shot; whoever talks
  bobs and nods; a face that turns `wide`, `sweat`, `stun` or `panic` makes the body hop; a `grin` laughs.
- Named in `act`: `o<book` (her pose comes up from pose `book` at the start of the shot; also `y<...`, `m<...`; use
  it after a cut), `hop:y`, `wave:o`, `fan:o`, `sip:o`, `enter:y` (walks in from the side; `m` from the left),
  `grab` (she rushes to your side and takes your arm), `scoot` (she slides along the couch until her shoulder is on
  yours and leans on you), `apart` (both spring apart), `step` (both step close), `kiss`, `kissHold`, `walk`.
- A move between two people ends in **a stage of its own that holds the result** for the following sentences (in the
  example: `D1g` she holds your arm, `D3c` shoulder to shoulder, `P2` close at the door). The move is the first
  sentence in that stage and starts from the positions of the stage before.
- A new move is a few lines in `actorsFor`: a position or a pose as a function of the seconds since the sentence began.
- Not built: walking across a room for more than a step, turning round on camera (a turn passes through the
  profile), handing a thing from hand to hand. Write those as a cut, or build them and check every frame of the move.

## 5. Timing: the film follows the voice

There are four ways to give an episode its voice. The user chooses; do not choose for them.

| The user has | Where the file goes | Command |
|---|---|---|
| **A clean recording** (one read, no slips) | `episodes/<name>/voice/voice.mp3` | `node run.mjs voice <name>` |
| **A raw recording** (retakes, false starts, "um", talk between lines) | `episodes/<name>/voice/voice_raw.mp3` | `node run.mjs voice <name>` |
| **A text-to-speech file** | `episodes/<name>/voice/voice.mp3` | `node run.mjs voice <name>` |
| **Nothing yet** (a draft, a test) | nothing | `node run.mjs standin <name>` |

mp3, wav, m4a and flac work; the file keeps its own ending (`voice.wav`, `voice_raw.m4a`). A file that lies
somewhere else is put in place by the command: `node run.mjs voice <name> <file>` for a clean read or a
text-to-speech file, `node run.mjs voice <name> <file> --raw` for a read with retakes. With more than one recording
in the folder, the one that was put there last is used.

- **`node run.mjs voice <name>`** transcribes the recording with a time for every word, matches the words to
  `lines.json` in order, moves every sentence boundary to the quiet gap between two sentences, writes `timing.json`,
  copies the voice to `public/voice/<name>.wav` and names it as `audio` in the episode file. Nothing is sent
  anywhere: the speech model runs on this computer's processor (about a minute for an eight-minute recording; the
  first use downloads it, 484 MB). English only.
- **A raw recording is cleaned first**, by the same command: for every sentence of the script the best take is kept
  (a complete take beats a broken one, and of two complete takes the later one wins), fillers and dead air are cut,
  and the result is written to `episodes/<name>/voice/voice.wav`, which is then timed. For an eight-minute
  recording this takes one to two minutes. `episodes/<name>/voice/edit.json` lists what was kept and cut.
  - One limit: a filler that runs straight into a sentence with no pause between them stays in (the timing report
    then lists it as an extra word).
  - If it prints `MISSING LINES`, those sentences were not found in the recording, and nothing is timed: tell the
    user which, and stop. "Not found" means the speech model did not hear them there: they were not recorded, or
    they were misheard. Measured on a real eight-minute read of 301 sentences, all spoken: 5 one- and two-word sentences were misheard and came back as missing ("Mostly.", "Silence.", "Your night light.").
    The ways on: the user records the named sentences again (the same file with them added at the end is fine);
    or the script is changed to what was said; or, when the user says the sentences are in there and the read has
    no slips worth cutting, the recording is used as a clean read (`node run.mjs voice <name> <file>`).
  - So for a whole episode, tell the user before they record: a clean read is the safe way. A raw recording is
    best for short pieces, or for a read with only a few slips.
- **`node run.mjs standin <name>`** speaks every sentence of `lines.json` with a computer voice, in this style's
  rhythm (about 180 words a minute, a little faster than a person's 170), and writes the same `timing.json` and
  `public/voice/<name>.wav` a real voice gives, marked `"source": "standin"`. **The stand-in is for drafts and tests only**: say so whenever a film carries
  it, and never suggest publishing it. Its first use downloads 338 MB: tell the user before you run it the first
  time. A real voice replaces it with `node run.mjs voice <name>`.
- **A silent draft:** `node run.mjs draft <name>` gives every sentence a length from its word count, with no voice
  at all. Good for stills. Render it with `node run.mjs make <name> --no-sound`.
- How exact it is, measured on the example's stand-in voice (whose true sentence times are known): half of the 301
  sentence starts were within 0.004 s, 95% within 0.016 s, the worst 0.25 s off. A human recording with breaths and
  noise will be less clean: that is what the report is for.
- **After a real voice, read `out/<name>/timing_report.txt` before rendering.** It lists every sentence that was heard differently and
  every word that differs from the script. Spellings ("19" for "nineteen") are fine. Words the user changed while
  recording are not: change `READ_THIS.txt` to what was said (then `node run.mjs lines <name>`), or ask, then run
  it again. If it prints `THE RECORDING DOES NOT MATCH THE SCRIPT`, it is probably the wrong file: ask.
- Check the numbers it prints: sentences in order, no pause between sentences under 0.1 s or over 1.5 s without a
  reason. The style is read at about 171 words a minute overall and 215 to 235 while speaking.
- A new voice only replaces `timing.json` and the voice file: every cut, mouth and caption moves with it.

## 6. Checks before a render

1. `node run.mjs typecheck` passes (it ends with `TYPECHECK OK`).
2. **The view check:** `node run.mjs viewcheck <name>` must end in "nothing to fix". For every shot, at its start,
   middle and end, and only for people inside the frame, it notes a head or body within 8 degrees of a switch
   between two drawings (it would flip as the camera moves), the girl outside her front or back drawing, and someone
   standing in front of the person the shot is about. `-v` lists every shot with every head's angle. Fix the stage or
   the framing, not the check. If your story wants a profile on purpose (a kiss in a far shot), add that shot to
   `OK_SIDE`.
3. **One still of every kind of shot:** `node run.mjs stills <name> kinds` (an eight-minute episode has about 150
   kinds and takes about seven minutes: run it in the background). It writes the stills as `out/<name>/k_<frame>.jpg`
   and tiles them on sheets of thirty, `out/<name>/k_sheet1.jpg` and so on; `out/<name>/kinds.txt` names the shot of
   each still in the same order. **Look at every one**: is the subject in frame and clear of the caption, is
   anything in front of them, does the room read, does each overlay fit. A single still again, larger:
   `node run.mjs stills <name> <frame>,<frame> --scale 1`. `--plain` leaves captions and overlays out.
4. **Every move at several moments:** `node run.mjs stills <name> line <i> 2,8,16,40` (those frames into sentence
   `<i>`, counted from 0 as in `lines.json`). A move that looks right at its end can pass through a wrong picture.
5. When anything about drawing or redrawing changed, render four **consecutive** frames of a slow camera move and
   compare them: a flicker does not show on single stills.

## 7. Render

`node run.mjs make <name>` runs the view check, renders 1920x1080 at 30 frames a second with the voice, makes
the music and the effects and mixes them under the voice, and makes a sheet with a frame every four seconds. The
film is `out/<name>/<name>.mp4`. `--to 60` renders the first minute (`--from 60 --to 120` the second;
`--name <file>` gives the part its own file name). `--force` renders although the view check has notes.

- It writes everything it does to `out/<name>/make.log`, prints `STEP 1/5` to `STEP 5/5`, and its last line starts
  with `DONE out/<name>/<name>.mp4` or with `FAILED at: <step>`; the reason for a failure is in the lines above it.
- **Run it in the background** (a whole episode takes about 25 minutes on a graphics card) and follow it with
  `node run.mjs status <name>`: the last lines of the log and one line `STATE: RUNNING`, `STATE: FINISHED` or
  `STATE: FAILED`.
- When the film carries the stand-in voice the log says so (`STAND-IN VOICE in this video ...`). Pass that on to
  the user in your report.

### Music and effects

The make writes `out/<name>/<name>-sound.wav` (music and effects, no voice) and mixes it in.
It takes seconds. After a change that touches only the sound (an `sfx`, the music level), do not render again:
`node run.mjs make <name> --sound-only` makes the sound again and mixes it into the film that is already there
(the make keeps the voice beside the film as `<name>-voice.m4a` for this). `node run.mjs sound <name>` makes the
sound file alone and prints its numbers.

- **The music** is a slow, soft pad with a few bell notes, the same for every episode. It sits 20 dB under the
  voice, whose level is measured from the recording, so it is felt more than heard. `--music -24` makes it quieter,
  `--music -17` is about what the reference channel's bed measured. `--no-music` leaves it out.
- **The effects come from the lines**, so most episodes need nothing written by hand:

  | In the line | Plays |
  |---|---|
  | the sentence after an `end` line (a new scene) | `air`, a soft breath of air; at most one in 12 seconds |
  | a caller card appears (`ov`) | `buzz`, a phone vibrating twice |
  | `ov: "note:..."` | `ding` |
  | `ov: "t:..."` | `tick` |
  | `ov: "big:..."` | `thud` |
  | `msg` | `pop`, once per bubble |
  | `act` `enter:` / `hop:` / `grab` / `kiss` | `door` / `pop` / `thud` / `chime` |

- **By hand, only where the story names a sound** the picture cannot make: a doorbell, a knock, a heartbeat, a light
  switch (`click`). Put `sfx` on that line. A line with its own `sfx` gets nothing automatic.
- **Few and quiet.** The reference had two to six loud moments in every two minutes. Effects made from the lines are
  dropped when they would land within 0.9 s of another. If the user says it is too busy, take out `air` first
  (`"sfx": "none"` on those lines), then lower the music. `--no-sfx` leaves all effects out; `--no-sound` on the make
  gives the film with the voice only.
- `node run.mjs sound --demo` writes `out/sound-demo.wav`: 26 seconds of the music with every effect once, raised
  so it can be heard on its own. Offer it when the user asks what the sound is like.
- **You cannot hear any of this.** The script prints the voice's measured level, the number of each effect and the
  peak. Report those, and say the sound was measured, not listened to.

## 8. After the render

- `node run.mjs frames <name> 20,200,400` (seconds) prints the file's length, its size and whether it has sound, and
  pulls those three frames at full size (`out/<name>/<name>_at_<seconds>s.jpg`). Check the length against the voice,
  and look at the frames. Look at the sheet (`out/<name>/<name>_sheet.jpg`) for a scene that is black, empty or
  stuck.
- Report plainly: what was checked on stills, and that you did not watch it in motion or hear it. Give no number you
  did not measure.
- When the user reports a fault ("at 3:20 her arm goes through him"): fix it, add a rule below in one line, and add
  it to the view check if a check can catch it.

## 9. What went wrong before, and the rule that came out of it

| Looked wrong | Rule |
|---|---|
| Characters read as flat cut-outs, or as real 3D | Paper dolls: flat drawings with the shading drawn in, a few drawings per viewing direction, a face layer that slides |
| Bodies "like squares" | Narrow torso, arms over its sides, taper from shoulder to hand |
| Face too high on the head | The camera looks down 12 to 16 degrees and the face layer follows it |
| Face hidden when the head turns | In the front drawing the face slides a third as far as the head turns |
| Hat too big or hovering | Draw the forehead lock over the brim; fix side hair to the hat's ends |
| Hair "a mess" | One inked shape per mass; detail inside it |
| Bald spots between two hair shapes | Make the shapes overlap by construction |
| Black grainy halos round characters | Ambient occlusion stays weak (the values in `Film.tsx`) |
| Hair washed out | A deeper hair colour under warm light |
| A head flickers while the camera moves | Drawings are redrawn in fine steps (`puppet.ts`); never coarsen them |
| A cut from a front view to a profile | Stand people open to the camera; the view check lists every break |
| Someone seen from behind in the foreground of another's close-up | Close-ups come from between the head's direction and the camera side |
| A long shot ended on a profile | Sweeps are centred and capped |
| People stuck through the couch, or standing in front of it | Sitting is torso, thighs, shins (section 4) |
| The narration names an action and nobody moves | `act`, and a stage that holds the result |
| Her head covered his face when she leaned in | 0.45 to 0.5 m between two people who touch |
| The thing in her hand was missing | An arm that holds something is drawn in front; `frontR` over the hair |
| An arm ran out of a close-up | Poses for close-ups keep the hand near the head or chest |
| The narration says the shelf is sorted and it is not | What the words claim, the set must show: switch it on that sentence, and keep it in later scenes |
| A second character looked like the first one's twin | A silhouette of its own |
| Furniture in front of the actors | Look at a still of every framing; move the furniture or the camera |
| Snow not visible outside | Bright flakes need a darker sky behind them |
| A white page burnt out under a lamp | An unlit material a little under white |
| Text in a message bubble broke inside a word | `overflowWrap: break-word` |
| Two one-word sentences got the same instant of the recording | Fixed in `align.py` (all gaps are chosen together); still read the report |
| A long list of stills stopped part-way | Long still lists and every render run in the background |

## 10. The engine

| File | What it does |
|---|---|
| `src/index.tsx` | Compositions: one per episode, `HeadTurns`, `Turnaround` |
| `src/cast.ts` | The characters (`Look` objects) and `CAST` |
| `src/engine/paper.ts` | The drawings: `drawHead`, `drawBody`, `drawShins`, the `Look`, `Face`, `Pose` types, `POSES`, `mixPose`. Sizes are in head radii on the head (0.15 m) and metres on the body |
| `src/engine/puppet.ts` | A character in the room: body card (upright, turns to the camera), head card, a card for arms that cross the head, the seated lower half |
| `src/engine/room.ts`, `house.ts` | The sets and the helpers `box`, `cyl`, `blob`, `plankTex`, `dust`, `shell` |
| `src/engine/shots.ts` | Named framings: `closeUp`, `faceUp`, `medium`, `twoShot`, `high`, `low`, `overShoulder` |
| `src/engine/Film.tsx` | `makeFilm(spec)`: shots, cuts and whips, hand-held noise, lens blur, bloom, colour fringes, vignette, captions, overlays, the voice |
| `src/example/` | The example episode: `Episode.tsx`, `lines.json`, `timing.json` |
| `src/sheets/` | The check sheets for characters |
| `run.mjs` | The one entry point: every command above. `node run.mjs` lists them |
| `scripts/` | The steps behind `run.mjs`: the new episode, the lines, the draft timing, `voice.py` + `align.py` (sentence times from a recording), the view check, the shot list, the stills, `sound.mjs` (music and effects), the speed check |
| `aiquest/` | Tools shared by all AI Quest styles: the stand-in voice, the speech model, the retake cleaner, FFmpeg. Do not edit them |

Angles: a facing of 0 looks toward +Z, 90 toward +X; a camera `az` of 0 is on the +Z side. Captions are two or three
words at a time, white with a dark edge, centred at 87% of the height. Read the file you use; do not rewrite the
engine for one episode.

Write code with the file tools, never through a shell heredoc. A script that patches a file checks everything
first and writes last.
