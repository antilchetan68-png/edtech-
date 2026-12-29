# Install the What If Story Videos skill (instructions for Claude)

The user has `what-if-story-videos-v1.2.zip` in a folder and asked you to set it up. Do these steps in order. Work only inside this
folder, and run every command from it.

**First: is this an update?** If `.claude/skills/what-if-story-videos/SKILL.md` already exists in this folder, the
user has the skill and is installing a newer zip. Then do NOT unpack over the folder: it would wipe their characters
(`src/cast.ts`), their rooms (`src/engine/room.ts`, `house.ts`), their hair and hats (`src/engine/paper.ts`), the
list of their episodes (`src/index.tsx`) and the rules they added to the skill. Go to "Updating an older project"
at the end of this file instead.

1. **Unpack** the zip into this folder, so that `.claude/skills/what-if-story-videos/SKILL.md`, `run.mjs` and
   `package.json` sit here.
   - Windows PowerShell: `Expand-Archive -Path what-if-story-videos-v1.2.zip -DestinationPath . -Force`
   - macOS / Linux: `unzip -o what-if-story-videos-v1.2.zip`
2. **Check the computer:** `node run.mjs check`. Show the user the list it prints: what is found, what is missing.
3. **Missing Node.js or Python? Install them yourself.** The project needs Node.js 20.19 or newer and Python 3.10,
   3.11 or 3.12 (3.13 and newer do not work: install 3.12 next to it). Nothing else: FFmpeg comes with the project.
   The user may never have heard of these tools, so do not hand them a command to run.
   - Say which of the two are missing and that they cost nothing, and ask once: "Install these for you?".
   - After a yes, run the command for their system, one tool at a time:
     - Windows: `winget install --id OpenJS.NodeJS.LTS -e --accept-package-agreements --accept-source-agreements`,
       `winget install --id Python.Python.3.12 -e --accept-package-agreements --accept-source-agreements`.
       Windows may show its own "allow this app to make changes" window; tell the user to click Yes.
     - macOS: `brew install node`, `brew install python@3.12`.
     - Linux: the same two packages with the system's package manager.
   - If Node.js itself is missing, `run.mjs` cannot run yet: install Node.js first, then run the check.
   - Run `node run.mjs check` again. A tool you just installed can still show as missing because this terminal
     has the old PATH. Then ask the user to close Claude Code, open it again in this folder and type
     `Follow INSTALL.md.` You carry on from this step.
   - Only if the install command itself is not available or fails (no winget, no Homebrew, no rights on a work
     computer): give the user the download page (https://nodejs.org, https://www.python.org/downloads/) and wait
     until they say it is installed.
4. **Ask once more, for the project's own packages.** Say exactly what `setup` will add (the Remotion and three.js
   packages in `node_modules`, a Python environment in `.venv` with the speech-to-text that times a voice recording,
   the stand-in voice and FFmpeg, and Remotion's small render browser: about 1.1 GB in total) and ask
   "Install these?". Only after a yes: `node run.mjs setup`. It ends with `SETUP DONE`. Then run
   `node run.mjs check` once more and show the list: every line must say "found" (the two lines marked "optional"
   are models that download by themselves when they are first used).
5. **Find out how fast this computer renders:** `node run.mjs speed` (one to three minutes). Its last lines name the
   graphics device and give an estimate for the whole example episode. Tell the user both in one or two lines: a
   graphics card (fast) or software drawing (it works, but an episode then takes many hours: on the test
   computer the speed check put it at about 11 hours instead of about 25 minutes). With software drawing, say plainly that a graphics
   card is strongly recommended for this style.
6. **Ask whether to make the test video.** Ask the user one question (use your question tool if you have one,
   otherwise ask in the chat), with the time from step 5 in it:

   > Everything is installed. Shall I make the test video now? It is the whole example episode, "What If You Were
   > SNOWED IN With Your CRUSH?": about eight minutes, with a computer stand-in voice. On this computer it will take
   > roughly <the estimate>. It shows that everything works here.

   Offer three answers: **Yes, the whole episode** / **Only the first 45 seconds** / **No**. If the estimate is over
   an hour, say that the 45-second clip is the sensible choice.

   - **The whole episode:** `node run.mjs example`, in the background if your tools allow it. This is the
     real thing: it runs the view check, renders every frame at 1920x1080 and 30 frames a second with the voice,
     mixes the music and the effects under it, and makes a sheet with a frame every four seconds. It prints
     `STEP 1/5` to `STEP 5/5` and its last line starts with `DONE out/example/example.mp4` or `FAILED at:`.
     `node run.mjs status example` shows how far it is. When it ends, tell the user the file, its length and how
     long it took, and open it if you can. Then look at three full-size frames of it yourself
     (`node run.mjs frames example 20,200,400`) and say what you saw. The example's voice is a computer stand-in:
     say that too.
   - **The first 45 seconds:** `node run.mjs example --clip` (`out/example/example-clip.mp4`, about 2 minutes on a
     graphics card), then the same report (`node run.mjs frames example 5,20,40 --name example-clip`).
   - **If it fails:** run `node run.mjs example --test` (3 seconds, half size, no sound). If that works, rendering
     is fine: read the lines above `FAILED at:` in `out/example/make.log` and fix that. If it also fails, run it
     once more (the first run downloads Remotion's small browser), then report the error.
   - **On no:** do not render anything. Say they can ask for it later with "make the test video".
7. **Tell the user what to type next:** `Use the What If Story Videos skill. Pitch me 10 titles.`
   Add one line: the example's characters are placeholders, and "Give my channel its own characters" changes them.

From now on, in this folder: for anything about an episode, read `.claude/skills/what-if-story-videos/SKILL.md` and
follow it. `CLAUDE.md` in this folder tells future sessions the same.

## Updating an older project (version 1.0 or 1.1)

The folder already holds the user's project and `what-if-story-videos-v1.2.zip` lies in it. The update replaces what came in the old
zip, keeps what is theirs, and backs up every file it replaces. Their episodes (`src/<name>/`, `episodes/<name>/`),
their voices (`public/voice/`) and their renders (`out/`) are not in the zip, so nothing touches them.

1. **Unpack the new zip into a new folder `_update/` inside the project folder.** Never over the project itself.
   - Windows PowerShell: `Expand-Archive -Path what-if-story-videos-v1.2.zip -DestinationPath _update -Force`
   - macOS / Linux: `unzip -o what-if-story-videos-v1.2.zip -d _update`
2. **Run `node _update/run.mjs update`** from the project folder. It does the file work and then removes `_update/`:
   - Every file of the new zip replaces the old one. The old copy goes to `_backup/<today's date>/` first.
   - The files the user builds on are treated with care: `src/index.tsx` (their episodes), `src/cast.ts` (their
     characters), `src/engine/room.ts` and `src/engine/house.ts` (their rooms), `src/engine/paper.ts` (their hair
     kinds and hats), `PREMISES.md` (their titles) and the skill file (their rules).
     - Where the user changed such a file and this version did not, **their file stays as it is**. From version
       1.0 or 1.1 to 1.2 that is the case for all of them except the skill file.
     - Where both changed, the new file goes in and theirs is in the backup: the registrations in `src/index.tsx`
       and the rules of section 9 of the skill file are carried over by the command; the rest is listed for you.
   - Read what it prints. Under `TO MERGE` it lists what is left for you.
3. **Do the merges it lists.**
   - The skill file: check the rules it carried into section 9 of the new
     `.claude/skills/what-if-story-videos/SKILL.md` (each must be the user's own rule, not an older wording of a
     rule that is already in the table). Then read the old file in
     `_backup/<date>/.claude/skills/what-if-story-videos/SKILL.md` once for anything else the user had written
     into it, and carry that over. Show the user the list of what you carried over.
   - Any other file under `TO MERGE`: open the backup copy and the new file side by side, and write the user's
     additions (a character, a room, a hair kind, a title) into the new file. Do not copy the old file over the
     new one.
   - If it lists files under `REPLACED, AND DIFFERENT FROM THE VERSION 1.1 FILES`, ask the user once whether they
     changed the engine or a script on purpose. If yes, bring that change into the new file from the backup.
4. **Install the new packages:** say that the packages changed (the stand-in voice and the project's own FFmpeg are
   new) and that this installs again, then `node run.mjs setup`. It ends with `SETUP DONE`.
5. **Check:** `node run.mjs check`: every line must say "found". Then `node run.mjs typecheck`, and
   `node run.mjs viewcheck <name>` for each of the user's episodes. Report the results. An episode that passed
   before must still pass: the engine draws the same as before.
6. **Their recordings stay where they are.** An episode that was already timed needs nothing. To time a recording
   again, or a new one: `node run.mjs voice <name> <the recording file>` (the skill, section 5).
7. Tell them what is new (`README.md`, "Versions"), that every command is now `node run.mjs ...`, and that the old
   files are in `_backup/`.
