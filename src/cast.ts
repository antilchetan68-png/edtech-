// The characters: one `Look` each. A look is colours plus a choice of parts (hair kind, a hat or none, lashes, height).
// These three are the example episode's cast. Make your own before you publish: change the colours, the hair, the hat,
// the height, and add new people here. Everything that draws a character reads only this object.
//   hair.kind   "spiky"  short hair in pointed locks (drawn to sit under a hat)
//               "long"   one long wavy mass with a band
//               "bun"    short, pulled back, a bun on top
//   hat         a beanie, or leave it out
//   eyes        "lash" = taller eyes with lashes; leave it out for plain eyes
//   height      metres; 1.6 when left out
// Outlines are a dark blue (`ink`), not black. A pale hair colour washes out under the rooms' warm light: keep it deep.
// After any change, look at the sheets before rendering film (the skill, section 3):
//   node scripts/stills.mjs out/sheets/head_ 0 1 HeadTurns '{"who":"olive"}'
//   node scripts/stills.mjs out/sheets/turn_ 0 1 Turnaround '{"who":"you,olive"}'
import { Look } from "./engine/paper";

export const YOU: Look = {
  skin: "#f4f2ec", ink: "#1c2a78",
  hair: { kind: "spiky", color: "#f0b92c", dark: "#b57212", light: "#ffd966" },
  hat: { kind: "beanie", color: "#e2382d", dark: "#b02319", light: "#f25b4e" },
  top: { kind: "hoodie", color: "#ee4a3c", dark: "#cf3226", light: "#f8695b", trim: "#f4f1ea" },
  legs: { kind: "trousers", color: "#2a2c3a", light: "#3a3d50" },
  shoes: { color: "#f6f4ee", accent: "#e2382d" },
};
export const OLIVE: Look = {
  skin: "#f4f2ec", ink: "#1c2a78", eyes: "lash",
  hair: { kind: "long", color: "#a8501e", dark: "#74330f", light: "#cf7c3a" },
  top: { kind: "hoodie", color: "#3f8bea", dark: "#2f6fd6", light: "#63a6f5", trim: "#f4f1ea" },
  legs: { kind: "trousers", color: "#aeb2c0", light: "#c8cbd6" },
  shoes: { color: "#f6f4ee", accent: "#3f8bea" }, height: 1.54,
};
// A new character needs a silhouette of its own, not only other colours: mom first had the girl's long hair and read
// as the girl's twin.
export const MOM: Look = {
  skin: "#f4f2ec", ink: "#1c2a78", eyes: "lash",
  hair: { kind: "bun", color: "#5a3a2c", dark: "#38231a", light: "#7d5644" },
  top: { kind: "hoodie", color: "#5f9a72", dark: "#48805c", light: "#80b48f", trim: "#f4f1ea" },
  legs: { kind: "trousers", color: "#3a3d50", light: "#4b4f66" },
  shoes: { color: "#f6f4ee", accent: "#5f9a72" }, height: 1.68,
};

/** every character by a short name: the check sheets take these names */
export const CAST: Record<string, Look> = { you: YOU, olive: OLIVE, mom: MOM };
