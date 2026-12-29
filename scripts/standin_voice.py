"""The stand-in voice moved in version 1.2. It is one command now, and its packages come with the setup:

  node run.mjs standin <episode>

It speaks every sentence of src/<episode>/lines.json with the shared stand-in voice (aiquest/standin.py), writes
public/voice/<episode>.wav and src/<episode>/timing.json, and names the voice in the episode file.
"""
import sys
sys.exit(__doc__)
