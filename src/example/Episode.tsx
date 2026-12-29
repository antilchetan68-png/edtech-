// The example episode, "What If You Were SNOWED IN With Your CRUSH?" (about eight minutes).
//
// The film is built from two data files:
//   lines.json   one entry per spoken sentence: the words, where everyone stands and which framing ("stage:camera"),
//                each character's face and pose ("face/pose"), who is talking, any overlay, text message or move
//   timing.json  when each sentence starts and ends: `node run.mjs voice <episode>` reads it from a recording,
//                `node run.mjs standin <episode>` speaks a stand-in voice and writes it, and
//                `node run.mjs draft <episode>` estimates it from the word counts until there is a voice
// So a new recording only needs a new timing.json: the shots, the mouths and the captions follow the voice.
// For a new episode keep the structure (lines -> shots, the stages, the framings, the movement, the view check,
// the sets and what changes in them, the overlays) and replace the story: the stages, the fixed cameras, the
// things that switch on a sentence, the callers and threads.
import React from "react";
import { AbsoluteFill } from "remotion";
import * as THREE from "three";
import { Face, HEAD_CY, Look, POSES, Pose, mixPose } from "../engine/paper";
import { Cam, Caption, DISPLAY_FONT, FilmSpec, Shot, V3, ease, makeFilm } from "../engine/Film";
import { PuppetState } from "../engine/puppet";
import { SetBuild, bedroom } from "../engine/room";
import { COUCH_FRONT, kitchen, living, porch } from "../engine/house";
import { closeUp, faceUp, high, low, medium, twoShot } from "../engine/shots";
import { MOM, OLIVE, YOU } from "../cast";
import LINES_JSON from "./lines.json";
import TIMING from "./timing.json";

type Who = "y" | "o" | "m";
type Line = { t: string; k: string | string[]; y?: string; o?: string; m?: string; talk?: Who; ov?: string; nod?: Who; end?: boolean; whip?: number; th?: string; msg?: [string, string]; act?: string | string[]; sfx?: string | string[] };   // sfx: read by scripts/sound.mjs only (a sound effect by hand)
const LINES = LINES_JSON as unknown as Line[];
const FPS = 30, LEAD = 0.07;                                   // a cut lands just before the sentence starts
if (LINES.length !== TIMING.lines.length) throw new Error(`lines.json has ${LINES.length} lines, timing.json ${TIMING.lines.length}: make timing.json again (node run.mjs voice, standin or draft)`);
const F = (sec: number) => Math.round(sec * FPS);
const lineF0 = LINES.map((_, i) => (i ? F(TIMING.lines[i].s - LEAD) : 0));
export const FRAMES = F(TIMING.total + 1.2), EPISODE_FPS = FPS;
const lineF1 = LINES.map((_, i) => (i < LINES.length - 1 ? lineF0[i + 1] : FRAMES));

// ------------------------------------------------------------------------------------------ where everyone stands
type P2 = [number, number];
type Spot = [number, number, number];                                          // x, z, facing
type Stage = { set: string; y?: Spot; o?: Spot; m?: Spot; ys?: number; os?: number; yHead?: boolean; yh?: number; oh?: number; mh?: number; two?: number };
// ys / os: height of the feet (below 0 = sunk into a seat, which is how people sit). yh / oh / mh: the head's turn.
// two: the side the cameras are on (degrees; 0 = on the +Z side of the pair, 90 = on the +X side).
const ang = (a: P2, b: P2) => (Math.atan2(b[0] - a[0], b[1] - a[1]) * 180) / Math.PI;
const wrap = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;
const SC_O = (OLIVE.height ?? 1.6) / 1.6, SC_M = (MOM.height ?? 1.6) / 1.6;
// Sitting: the figure is lowered until its hips are just above the seat (0.45 high), SIT_BACK behind the seat's front
// edge, and its pose gets `sit`: the puppet then leaves the legs off the body drawing and adds thighs lying on the
// seat and shins hanging over its front. Lowering a standing figure into the seat looked like people stuck through
// the couch; a seated drawing standing in front of the couch looked like standing.
const SEAT_HIP = 0.51, SIT_Y = SEAT_HIP - 0.62, SIT_O = SEAT_HIP - 0.62 * SC_O, SIT_BACK = 0.26;   // SIT_BACK: how far behind the seat's front edge the hips are
// Two people talking stand "cheated open", as on a stage: bodies turned to the side the cameras are on and only a
// fifth of the way toward each other, heads a little further. Standing truly face to face shows the camera two
// profiles, and the profile is the weakest of the three drawings.
const open = (set: string, yP: P2, pP: P2, A: number, who: "o" | "m" = "o"): Stage => {
  const lean = (a: P2, b: P2) => Math.max(-100, Math.min(100, wrap(ang(a, b) - A)));
  const dy = lean(yP, pP), dp = lean(pP, yP), st: Stage = { set, y: [...yP, A + dy * 0.22], yh: dy * 0.16, two: A };
  if (who === "o") { st.o = [...pP, A + dp * 0.22]; st.oh = dp * 0.16; } else { st.m = [...pP, A + dp * 0.22]; st.mh = dp * 0.16; }
  return st;
};
const STAGES: Record<string, Stage> = (() => {
  const y1: P2 = [0.25, 0.35], o1: P2 = [-1.45, -0.6];                         // she is by the window
  const y3: P2 = [0.0, -0.25], o3: P2 = [0.95, -1.2];                          // she is at the desk
  const y5: P2 = [-0.15, 0.15], o5: P2 = [1.1, -0.75], oShelf: P2 = [-1.3, -1.5], oDesk: P2 = [0.35, -1.0];
  const face1 = open("room", y1, o1, -5);
  const yk: P2 = [0.6, -0.72], ok: P2 = [-0.45, -0.3], yk2: P2 = [-0.25, -0.72], ok2: P2 = [-1.2, -0.45];
  const couchZ = -2.1 + COUCH_FRONT - SIT_BACK, yd: P2 = [0.5, 0.75], od: P2 = [-0.3, 0.7], og: P2 = [0.0, 0.81];   // og: where she stands holding your arm, a step nearer the camera so her hands are drawn over your sleeve
  const yp: P2 = [-0.4, 0.95], op: P2 = [0.4, 1.0], opath: P2 = [0.45, 4.0];
  const ym: P2 = [0.55, -0.35], mm: P2 = [-0.75, 0.25];
  const sit = (yx: number, ox: number, set: string, yh = 0, oh = 0): Stage => ({ set, y: [yx, couchZ, 0], o: [ox, couchZ, 0], ys: SIT_Y, os: SIT_O, yh, oh, two: 0 });
  return {
    // ---- the bedroom in the blizzard
    S1a: { ...face1, o: [...o1, 0], oh: -22 },                                  // her body to the room, her head toward the window: we see her from the front
    S1w: { set: "room", o: [...o1, -90] },                                      // looking out: the window shot sees her from behind
    S1b: face1, S2: face1, S2b: face1,
    S3a: { ...open("room", y3, o3, 20), o: [...o3, 180], oh: 0 },               // she has her back to the room
    S3b: open("room", y3, o3, 15),
    S4: { set: "room", y: [0.3, 0.2, 25] },
    S5a: open("room", y5, o5, 25),
    S5b: { set: "room", y: [...y5, ang(y5, oShelf)], o: [...oShelf, 180] },     // both seen from behind, she reaches for the shelf
    S5c: open("room", y5, oDesk, 66),
    S6: { set: "room", y: [0.95, -0.8, 180], o: [0.2, -0.8, 180] },
    ins: { set: "room" },
    // ---- the kitchen
    K1: open("kitchen", yk, ok, 8), K2: open("kitchen", yk2, ok2, -4),
    kins: { set: "kitchen" },
    // ---- the living room: afternoon, the power cut, every light on
    L1: sit(0.5, -0.5, "living", -14, 14), lins: { set: "living" },
    gins: { set: "porchDay" },
    D1: open("livingDark", yd, od, 0), D1g: open("livingDark", yd, og, 0),
    D2: { set: "livingDark", y: [0.3, 0.8, 5] },
    D3: sit(0.3, -0.3, "livingDark", -16, 16), D3c: sit(0.3, -0.13, "livingDark", -20, 22), dins: { set: "livingDark" },   // D3c: shoulder to shoulder
    B0: sit(0.3, -0.13, "livingBright", -14, 14),
    B1: sit(0.75, -0.75, "livingBright", -12, 12), B2: { set: "livingBright", y: [0.3, couchZ, 0], ys: SIT_Y, two: 0 }, bins: { set: "livingBright" },
    // ---- your room at night
    N1: { set: "roomNight", y: [-1.88, 0.3, 30], ys: 0.86 - HEAD_CY, yHead: true }, nins: { set: "roomNight" },
    // ---- the front door at dawn
    P1: open("porch", yp, op, 0), P2: open("porch", [-0.24, 0.98], [0.24, 1.0], 0),
    Pk: { set: "porch", y: [-0.13, 0.98, 90], o: [0.13, 0.98, -90] },           // the kiss: the one place two profiles are the point (far shot)
    P3a: { set: "porch", y: [-0.1, 0.95, 0], o: [...opath, 0] },
    P3b: { set: "porch", y: [-0.1, 0.95, 8], o: [...opath, 180 - 8] },
    P4: { set: "porch", y: [-0.1, 0.95, 15] }, pins: { set: "porch" },
    // ---- the morning after
    M1: open("kitchenMorning", ym, mm, 6, "m"), mins: { set: "kitchenMorning" },
    R1: { set: "roomMorning", y: [0.3, 0.2, 20] }, rins: { set: "roomMorning" },
  };
})();
const p3 = (p: Spot, y = 0): V3 => [p[0], y, p[1]];
const drop = (c: Cam, dy: number): Cam => ({ ...c, pos: [c.pos[0], c.pos[1] - dy, c.pos[2]], look: [c.look[0], c.look[1] - dy, c.look[2]] });
const DY_O = (1 - SC_O) * HEAD_CY, DY_M = (1 - SC_M) * HEAD_CY;                 // shorter or taller than the framings assume

// ------------------------------------------------------------------------------------------ framings
const camFor = (st: string, key: string): Cam => {
  const g = STAGES[st]; if (!g) throw new Error(`unknown stage "${st}"`);
  const Y = g.y ? p3(g.y, g.ys ?? 0) : null, O = g.o ? p3(g.o, g.os ?? 0) : null, Mo = g.m ? p3(g.m) : null;
  const two = g.two ?? 40, toAxis = (h: number) => (g.two === undefined ? h : h + wrap(g.two - h) * 0.55);
  const fy = g.y ? toAxis(g.y[2] + (g.yh ?? 0)) : 0, fo = g.o ? toAxis(g.o[2] + (g.oh ?? 0)) : 0, fm = g.m ? toAxis(g.m[2] + (g.mh ?? 0)) : 0;
  const need = <T,>(v: T | null, who: string): T => { if (!v) throw new Error(`"${st}:${key}" needs ${who}`); return v; };
  const other = O ?? Mo;
  switch (key) {
    // ---- both of them (or you and mom)
    case "wide": return Y && other ? twoShot(other, Y, two, { d: 3.0, el: 12, fov: 44, id: O ? "olive" : "mom" }) : medium(need(Y, "you"), fy + 26, { d: 3.4, el: 14, fov: 40, id: "you" });
    case "wide2": return twoShot(need(other, "someone"), need(Y, "you"), two + 18, { d: 3.3, el: 17, fov: 40, id: "you" });
    case "two": return twoShot(need(other, "someone"), need(Y, "you"), two - 12, { d: 2.5 + Math.hypot(other![0] - Y![0], other![2] - Y![2]) * 0.35, el: 10, id: O ? "olive" : "mom" });   // further back the further apart they stand
    case "high": return Y && other ? high(other, Y, two + 10, { d: 2.7, el: 50, id: "you" }) : closeUp(need(Y, "you"), fy - 20, { d: 2.6, el: 48, fov: 40, id: "you" });
    // ---- you
    case "cuY": return closeUp(need(Y, "you"), fy + 16, { id: "you" });
    case "fuY": return faceUp(need(Y, "you"), fy - 12, { id: "you" });
    case "medY": return medium(need(Y, "you"), fy + 20, { id: "you" });
    case "low": return low(need(Y, "you"), fy + 12, { id: "you" });
    // ---- her
    case "cuO": return drop(closeUp(need(O, "olive"), fo + 16, { id: "olive" }), DY_O);
    case "fuO": return drop(faceUp(need(O, "olive"), fo - 12, { id: "olive" }), DY_O);
    case "medO": return drop(medium(need(O, "olive"), fo + 20, { id: "olive" }), DY_O * 0.6);
    // ---- mom
    case "cuM": return drop(closeUp(need(Mo, "mom"), fm + 16, { id: "mom" }), DY_M);
    case "medM": return drop(medium(need(Mo, "mom"), fm + 20, { id: "mom" }), DY_M * 0.6);
    // ---- the bedroom: window, notebook, shelf, bookcase, monitor, bed
    case "win": return { pos: [-0.55, 1.5, -0.45], look: [-2.6, 1.42, -0.3], fov: 32, push: 0.08, orbit: 1.5, blur: 0.5, roll: 1.5 };
    case "note": return { pos: [1.2, 1.5, -1.14], look: [1.19, 0.8, -1.54], fov: 34, push: 0.1, blur: 0.5, roll: -3 };
    case "note2": return { pos: [1.11, 1.2, -1.3], look: [1.12, 0.8, -1.53], fov: 30, push: 0.06, blur: 0.4, roll: 2 };
    case "rex": return { pos: [-0.75, 1.84, -1.25], look: [-1.27, 1.88, -2.05], fov: 22, push: 0.1, orbit: 2, blur: 1, roll: -2 };
    case "books": return { pos: [-1.05, 1.15, -0.75], look: [-2.08, 0.82, -2.05], fov: 34, push: 0.1, orbit: -3, blur: 0.6, roll: 2 };
    case "screen": case "screenWin": return { pos: [0.45, 1.17, -1.18], look: [0.45, 1.13, -1.87], fov: 36, push: 0.1, blur: 0.4, roll: 1.5 };
    case "insRex": { const o = need(O, "olive"), a = ((fo + 12) * Math.PI) / 180; return { pos: [o[0] + Math.sin(a) * 1.0, 1.12, o[2] + Math.cos(a) * 1.0], look: [o[0], 0.98, o[2]], fov: 26, push: 0.1, orbit: 2, blur: 1.2, roll: 3, focus: "olive" }; }
    case "shelf": return { pos: [-0.25, 1.5, 0.25], look: [-1.3, 1.5, -2.0], fov: 36, push: 0.1, orbit: 2, blur: 0.6, roll: -2, focus: "olive" };
    case "side": return { pos: [0.75, 1.75, 0.85], look: [0.52, 1.1, -1.87], fov: 40, push: 0.12, orbit: 2, blur: 0.5, roll: 2, focus: "you" };   // from behind the two of them, the game between their heads
    case "overY": return { pos: [1.04, 1.36, -1.6], look: [0.95, HEAD_CY - 0.04, -0.8], fov: 36, push: 0.04, blur: 1.1, roll: -2.5, focus: "you" };
    case "overO": return { pos: [0.12, 1.3, -1.6], look: [0.2, HEAD_CY * SC_O - 0.04, -0.8], fov: 36, push: 0.04, blur: 1.1, roll: 2.5, focus: "olive" };
    case "padY": return { pos: [1.04, 1.36, -1.6], look: [0.95, HEAD_CY - 0.02, -0.8], fov: 26, push: 0.06, blur: 1.3, roll: 3, shake: 1.4, focus: "you" };
    case "padO": return { pos: [0.12, 1.3, -1.6], look: [0.2, HEAD_CY * SC_O - 0.02, -0.8], fov: 26, push: 0.06, blur: 1.3, roll: -3, focus: "olive" };
    case "over2": return { pos: [0.58, 1.36, -1.62], look: [0.58, 1.18, -0.8], fov: 52, push: 0.03, blur: 0.7, roll: 1.5, focus: "olive" };
    case "bed": return { pos: [-0.95, 2.35, 1.25], look: [-1.88, 0.8, 0.5], fov: 38, push: 0.08, orbit: 2, blur: 0.5, roll: 6, focus: "you" };
    case "bedcu": return { pos: [-1.45, 1.75, 0.95], look: [-1.88, 0.86, 0.3], fov: 30, push: 0.06, orbit: -1.5, blur: 0.9, roll: -4, focus: "you" };
    // ---- the kitchen
    case "pan": return { pos: [0.85, 1.5, -0.5], look: [0.2, 0.98, -1.35], fov: 30, push: 0.12, orbit: 2, blur: 0.8, roll: 3 };
    case "alarm": return { pos: [1.0, 1.25, 0.1], look: [0.35, 2.6, -0.7], fov: 34, push: 0.1, blur: 0.5, roll: -5, shake: 2 };
    case "mugs": return { pos: [-0.5, 1.34, -0.72], look: [-0.8, 0.99, -1.38], fov: 26, push: 0.08, orbit: -2, blur: 0.9, roll: 2 };
    case "scorch": return { pos: [0.9, 1.2, 0.3], look: [0.25, 2.62, -1.28], fov: 34, push: 0.08, blur: 0.5, roll: 4 };
    // ---- the living room
    case "lwide": return { pos: [0.15, 1.42, 1.7], look: [0, 0.82, -1.5], fov: 40, push: 0.12, orbit: 2.5, blur: 0.5, roll: -2, focus: "you" };
    case "lclose": return { pos: [-0.1, 1.12, 0.45], look: [0, 0.92, -1.5], fov: 34, push: 0.08, orbit: -2, blur: 0.9, roll: 2, focus: "olive" };
    case "lhigh": return { pos: [0.95, 2.4, 1.1], look: [0, 0.6, -1.25], fov: 42, push: 0.1, orbit: 4, blur: 0.5, roll: 8, focus: "you" };
    case "lwin": return { pos: [-0.75, 1.5, 0.3], look: [-2.6, 1.45, 0.1], fov: 34, push: 0.08, orbit: 1.5, blur: 0.5, roll: 1.5 };
    case "tv": return { pos: [0.75, 1.0, -0.35], look: [2.37, 0.9, -0.2], fov: 38, push: 0.14, blur: 0.5, roll: -2 };
    case "radio": return { pos: [-1.45, 1.05, -1.0], look: [-2.22, 0.8, -1.93], fov: 28, push: 0.1, blur: 0.9, roll: 3, shake: 2 };
    case "table": return { pos: [0.35, 0.98, 0.55], look: [-0.2, 0.5, -0.36], fov: 28, push: 0.1, orbit: 2, blur: 1, roll: -2 };
    case "table2": return { pos: [-0.05, 0.82, 0.3], look: [-0.34, 0.52, -0.38], fov: 24, push: 0.08, orbit: -2, blur: 1.1, roll: 2 };
    // ---- outside
    case "pfar": case "pfar2": return { pos: [0.5, 1.75, 6.4], look: [0, 1.25, 0.6], fov: key === "pfar" ? 36 : 30, push: 0.16, orbit: key === "pfar" ? 2 : -2, blur: 0.4, roll: 1.5 };
    case "door": return { pos: [0.25, 1.5, 3.7], look: [0, 1.22, 0.9], fov: 36, push: 0.12, orbit: 2.5, blur: 0.6, roll: -2, focus: "you" };
    case "street": case "street2": return { pos: [0.1, 1.65, 2.4], look: [1.1, 0.8, 9.4], fov: 40, push: 0.12, orbit: 1.5, blur: 0.4, roll: 2 };
    case "car": return { pos: [-1.9, 1.25, 6.4], look: [1.0, 0.8, 9.4], fov: 30, push: 0.1, blur: 0.6, roll: -3, shake: 1.8 };
    case "gerald": return { pos: [0.55, 1.25, 3.0], look: [1.55, 0.72, 1.15], fov: 30, push: 0.1, orbit: 3, blur: 0.7, roll: 2 };
    case "path": return { pos: [-0.75, 1.65, 1.3], look: [0.5, 0.95, 4.3], fov: 40, push: 0.1, orbit: -2, blur: 0.5, roll: -2, focus: "olive" };
  }
  throw new Error(`unknown framing "${st}:${key}"`);
};

// ------------------------------------------------------------------------------------------ faces and poses
const FACES: Record<string, Face> = {
  flat: { eyes: "open", mouth: "flat" }, neutral: { eyes: "open", mouth: "smile" }, smile: { eyes: "open", mouth: "smile" },
  smug: { eyes: "smug", mouth: "smirk" }, wide: { eyes: "wide", mouth: "flat" }, sweat: { eyes: "wide", mouth: "flat", sweat: true },
  sad: { eyes: "sad", mouth: "frown" }, gloom: { eyes: "sad", mouth: "flat", gloom: true }, happy: { eyes: "happy", mouth: "smile" },
  grin: { eyes: "happy", mouth: "grin" }, side: { eyes: "side", mouth: "flat" }, read: { eyes: "closed", mouth: "flat" },
  nervous: { eyes: "open", mouth: "wavy", sweat: true }, panic: { eyes: "squeeze", mouth: "wavy", sweat: true }, squeeze: { eyes: "squeeze", mouth: "flat" },
  blush: { eyes: "happy", mouth: "smile", blush: true }, stun: { eyes: "wide", mouth: "flat", blush: true },
};
const rest = POSES.idle.armL;
const MYPOSES: Record<string, Pose> = {
  ...POSES,
  book: { armL: rest, armR: [34, -118], holdR: "book", frontR: true },         // reading the open notebook
  bookLow: { armL: rest, armR: [12, -40], holdR: "bookShut" },
  rex: { armL: rest, armR: [44, -112], holdR: "rex" },
  reach: { armL: rest, armR: [152, 12] },
  pad: { armL: [14, -84], armR: [14, -84], holdR: "pad" },
  cup: { armL: rest, armR: [36, -116], holdR: "cup", frontR: true },
  cupOut: { armL: [82, 14], armR: rest, holdL: "cup" },                        // her left arm: the side you stand on when both face the camera
  grab: { armL: [35, 105], armR: [-70, -5], frontL: true, frontR: true },      // both hands on the arm of whoever stands at her left
  sipUp: { armL: rest, armR: [-10, -168], holdR: "cup", frontR: true },        // elbow in front of the chest, forearm straight up: the cup is at the mouth
  phoneShow: { armL: rest, armR: [50, 124], holdR: "phone", frontR: true },    // held up beside her face, screen to you (an arm held straight out leaves a close-up)
};
const look = (s: string | undefined, dflt: string) => {
  const [f, p = "idle"] = (s ?? dflt).split("/");
  if (!FACES[f]) throw new Error(`unknown face "${f}"`); if (!MYPOSES[p]) throw new Error(`unknown pose "${p}"`);
  return { face: FACES[f], pose: MYPOSES[p] };
};

// ------------------------------------------------------------------------------------------ lines -> shots
type Seg = { f0: number; f1: number; st: string; key: string; li: number };
const segs: Seg[] = [];
LINES.forEach((ln, i) => {
  const ks = Array.isArray(ln.k) ? ln.k : [ln.k], a = lineF0[i], b = lineF1[i];
  ks.forEach((k, j) => { const [st, key] = k.split(":"); segs.push({ f0: Math.round(a + ((b - a) * j) / ks.length), f1: Math.round(a + ((b - a) * (j + 1)) / ks.length), st, key, li: i }); });
});
const lineAt = (f: number) => { let i = 0; while (i < LINES.length - 1 && f >= lineF0[i + 1]) i++; return i; };
const speaking = (i: number, f: number) => f >= F(TIMING.lines[i].s) && f < F(TIMING.lines[i].e);

// ------------------------------------------------------------------------------------------ movement
const LEAN_TO_RIGHT = 1, LEAN_TO_LEFT = -1, TILT_TO_RIGHT = 1;                 // signs of `lean` and head tilt that move toward screen right; checked on stills
const SEG_LEN: Record<string, number> = {};                                    // frames of the first shot of a stage (the walk down the path lasts that long)
// When the narration names an action, the picture shows it happening inside the shot. A pose or a place that only
// changes at a cut reads as a slideshow. So:
//  - always: a pose blends from the previous sentence's pose inside a shot; whoever talks bobs; a face that turns
//    startled makes the body hop; a grin laughs.
//  - per sentence, `act` in lines.json (one name or a list):
//      "o<book"   Olive's pose comes up from pose "book" at the start (also y<..., m<...): use after a cut
//      "hop:y"    a hop            "wave:o"  the raised arm waves     "fan:o"  the raised arm fans
//      "sip:o"    cup to the mouth and back                           "enter:y" walks in from the side (m from the left)
//      "grab"     Olive rushes to your side and takes your arm (stage D1g holds the result)
//      "scoot"    Olive slides along the couch until her shoulder is on yours (stage D3c)
//      "apart"    both spring from shoulder to shoulder to the stage's own seats
//      "step"     both step from an arm's length to close (stage P2)
//      "kiss"     she leans in       "walk"   Olive walks from the door to her spot on the path
const STARTLED = new Set(["wide", "sweat", "stun", "panic"]);
const names = (s: string | undefined, dflt: string) => { const [f, p = "idle"] = (s ?? dflt).split("/"); return [f, p]; };
const hopY = (u: number, h = 0.045, d = 0.28) => (u < 0 || u > d ? 0 : Math.sin((u / d) * Math.PI) * h);
const stepBob = (u: number) => Math.abs(Math.sin(u * Math.PI * 2.6)) * 0.022;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const actsOf = (ln: Line) => (ln.act ? (Array.isArray(ln.act) ? ln.act : [ln.act]) : []);
const KEYS: [Who, "you" | "olive" | "mom", "y" | "o" | "m", string][] = [["y", "you", "y", "flat"], ["o", "olive", "o", "neutral"], ["m", "mom", "m", "flat"]];

const actorsFor = (st: string) => (lf: number, f: number): Record<string, PuppetState> => {
  const g = STAGES[st], i = lineAt(f), ln = LINES[i], out: Record<string, PuppetState> = {}, acts = actsOf(ln);
  const shot0 = f - lf, start = Math.max(lineF0[i], shot0), u = (f - start) / FPS, inShot = i > 0 && lineF0[i] > shot0;   // inShot: the previous sentence is in this same shot
  const nod = (who: Who) => (ln.nod === who ? Math.sin(((f - lineF0[i]) / 5) * Math.PI) * 9 : 0);
  for (const [w, id, key, dflt] of KEYS) {
    const spot = g[key]; if (!spot) continue;
    const sink = w === "y" ? g.ys ?? 0 : w === "o" ? g.os ?? 0 : 0, turn = (w === "y" ? g.yh : w === "o" ? g.oh : g.mh) ?? 0, scale = w === "o" ? SC_O : w === "m" ? SC_M : 1;
    const cur = look(ln[key], dflt), [face] = names(ln[key], dflt), prevLn = i > 0 ? LINES[i - 1] : undefined, [pface] = prevLn ? names(prevLn[key], dflt) : [""];
    let pose = cur.pose; const pos = p3(spot, sink); let lean = 0, tilt = 0, nodExtra = 0;
    // a pose blends in: from the previous sentence's pose inside a shot, or from the pose an act names
    const from = acts.find((a) => a.startsWith(w + "<"));
    const prevPose = from ? MYPOSES[from.slice(2)] : inShot && prevLn ? look(prevLn[key], dflt).pose : undefined;
    if (from && !prevPose) throw new Error(`unknown pose in act "${from}"`);
    if (prevPose && prevPose !== pose) { const t = ease((f - start) / 8); if (t < 1) pose = mixPose(prevPose, pose, t); }
    const talking = ln.talk === w && speaking(i, f);
    if (talking) { pos[1] += Math.abs(Math.sin(f * 0.62)) * 0.006; nodExtra = Math.sin(f * 0.45) * 2.2; }
    if (STARTLED.has(face) && face !== pface) pos[1] += hopY(u);
    if (face === "grin") pos[1] += Math.abs(Math.sin(f * 0.75)) * 0.012;
    for (const a of acts) {
      if (a === "hop:" + w) pos[1] += hopY(u, 0.06);
      if (a === "wave:" + w) pose = { ...pose, armR: [pose.armR[0] + Math.sin(f * 0.8) * 13, pose.armR[1] + Math.sin(f * 0.8 + 1) * 10] };
      if (a === "fan:" + w) pose = { ...pose, armR: [pose.armR[0] + Math.sin(f * 1.1) * 16, pose.armR[1] + Math.sin(f * 1.1 + 0.8) * 14] };
      if (a === "sip:" + w) { const k = ease(Math.min(u / 0.3, 1)) * (1 - ease((u - 1.0) / 0.3)); pose = mixPose(pose, MYPOSES.sipUp, k); }
      if (a === "enter:" + w) { const k = 1 - ease(u / 0.55), side = w === "m" ? -1 : 1; pos[0] += side * k * 1.0 * Math.cos((spot[2] * Math.PI) / 180); pos[2] -= side * k * 1.0 * Math.sin((spot[2] * Math.PI) / 180) * 0; if (k > 0) pos[1] += stepBob(u); }
    }
    // the named moves between two people
    if (acts.includes("grab")) { const far = STAGES.D1.o!, k = ease((u - 0.12) / 0.2); if (w === "o") { pos[0] = lerp(far[0], spot[0], k); pos[2] = lerp(far[1], spot[1], k); if (k < 1) pose = mixPose(POSES.idle, pose, k); pos[1] += hopY(u - 0.1, 0.03, 0.22); } else pos[1] += hopY(u - 0.3, 0.05); }
    if (acts.includes("scoot") && w === "o") { const far = STAGES.D3.o!, k = ease(u / 0.5); pos[0] = lerp(far[0], spot[0], k); pos[1] += hopY(u, 0.025, 0.5); }
    if (acts.includes("apart")) { const near = STAGES.B0[key]!, k = ease(u / 0.22); pos[0] = lerp(near[0], spot[0], k); pos[1] += hopY(u, 0.1, 0.3); }
    if (acts.includes("step")) { const far = STAGES.P1[key]!, k = ease(u / 0.45); pos[0] = lerp(far[0], spot[0], k); pos[2] = lerp(far[1], spot[1], k); if (k < 1) pos[1] += stepBob(u); }
    if (acts.includes("kissHold") && w === "o") lean = LEAN_TO_LEFT * 9;
    if (acts.includes("kiss")) { if (w === "o") { const k = ease(u / 0.22); pos[0] = lerp(spot[0] + 0.12, spot[0], k); lean = LEAN_TO_LEFT * 9 * k; } else pos[1] += hopY(u - 0.5, 0.03); }
    if (acts.includes("walk") && w === "o" && st === "P3a") { const k = Math.min(1, lf / Math.max(1, SEG_LEN.P3a - 4)); pos[0] = lerp(0.2, spot[0], k); pos[2] = lerp(1.7, spot[1], k); if (k < 1) pos[1] += stepBob(lf / FPS); }
    // shoulder to shoulder: she leans on you, her head tips your way
    if ((st === "D3c" || st === "B0") && w === "o") { const k = acts.includes("scoot") ? ease(u / 0.5) : 1; lean = LEAN_TO_RIGHT * 4 * k; tilt = TILT_TO_RIGHT * 6 * k; }
    if (lean) pose = { ...pose, lean: Math.round(lean * 4) / 4 };
    if (sink < 0 && !(w === "y" && g.yHead)) pose = { ...pose, sit: Math.round(((SIT_BACK + 0.03) / scale) * 1000) / 1000 };
    out[id] = { pos, facing: spot[2], pose, face: cur.face, talk: talking, head: [turn + Math.sin(f / (37 + KEYS.findIndex((x) => x[0] === w) * 3) + KEYS.findIndex((x) => x[0] === w) * 2) * 2.5, nod(w) + nodExtra, tilt], headOnly: w === "y" ? g.yHead : undefined };
  }
  return out;
};
type TShot = Shot & { tag: string; st: string };
const shots: TShot[] = [];
for (const s of segs) { if (SEG_LEN[s.st] === undefined) SEG_LEN[s.st] = s.f1 - s.f0; }
for (const s of segs) {
  const last = shots[shots.length - 1], tag = `${s.st}:${s.key}`;
  if (last && last.tag === tag) { last.f1 = s.f1; continue; }
  const cam = camFor(s.st, s.key), sign = shots.length % 2 ? 1 : -1;            // sweeps alternate left and right from shot to shot
  const whip = s.f0 === lineF0[s.li] ? LINES[s.li].whip : undefined;
  shots.push({ f0: s.f0, f1: s.f1, set: STAGES[s.st].set, cam: { ...cam, orbit: (cam.orbit ?? 0) * sign }, actors: actorsFor(s.st), whip, tag, st: s.st });
}
// A sweep passes through the planned framing halfway through the shot (it starts half the sweep to one side) and
// never covers more than SWEEP degrees, so a long shot cannot wander round to somebody's profile.
const SWEEP = 14;
for (const sh of shots) {
  const c = sh.cam, dur = (sh.f1 - sh.f0) / FPS; if (!c.orbit) continue;
  const total = Math.max(-SWEEP, Math.min(SWEEP, c.orbit * dur)), a = ((-total / 2) * Math.PI) / 180, dx = c.pos[0] - c.look[0], dz = c.pos[2] - c.look[2];
  sh.cam = { ...c, orbit: total / dur, pos: [c.look[0] + dx * Math.cos(a) + dz * Math.sin(a), c.pos[1], c.look[2] - dx * Math.sin(a) + dz * Math.cos(a)] };
}

// A check on every shot, at its start, middle and end: which drawing of each head the camera sees. A head whose turn
// sits near the switch between two drawings (68 and 124 degrees) flips back and forth as the camera moves; the
// girl should be in her front drawing (her back is fine, her profile is not); and nobody should stand in front of the person
// the shot is about. Only people inside the frame count. The list goes to the console: `node run.mjs viewcheck <episode>`
// prints it in seconds (-v: every shot), and the stills script prints it too.
{
  const WALLS: [string, number, number, number][] = [["room", 2.6, 2.2, -2.2], ["kitchen", 2.3, 1.8, -1.8], ["living", 2.6, 2.1, -2.1], ["porch", 7, 12, 0.35]];
  const notes: string[] = [], table: string[] = [], deg = 180 / Math.PI, pc = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 100);
  const OK_SIDE = new Set(["Pk:pfar"]);
  for (const sh of shots) {
    const g = STAGES[sh.st], dur = (sh.f1 - sh.f0) / FPS, c = sh.cam, w = WALLS.find((x) => g.set.startsWith(x[0]))!;
    const people = ([["you", g.y, g.yh ?? 0, (g.ys ?? 0) + HEAD_CY], ["olive", g.o, g.oh ?? 0, (g.os ?? 0) + HEAD_CY * SC_O], ["mom", g.m, g.mh ?? 0, HEAD_CY * SC_M]] as [string, Spot | undefined, number, number][]).filter((x) => x[1]);
    const row: string[] = [];
    for (const u of [0, 0.5, 1]) {
      const lt = dur * u, look = new THREE.Vector3(...c.look), p = new THREE.Vector3(...c.pos); p.addScaledVector(look.clone().sub(p).normalize(), (c.push ?? 0.05) * lt);
      if (c.orbit) { const a = (c.orbit * lt) / deg, dx = p.x - look.x, dz = p.z - look.z; p.x = look.x + dx * Math.cos(a) + dz * Math.sin(a); p.z = look.z - dx * Math.sin(a) + dz * Math.cos(a); }
      p.x = Math.min(w[1] - 0.16, Math.max(-w[1] + 0.16, p.x)); p.z = Math.min(w[2] - 0.16, Math.max(w[3] + 0.16, p.z));
      pc.fov = c.fov ?? 38; pc.position.copy(p); pc.up.set(0, 1, 0); pc.lookAt(look); pc.updateMatrixWorld(); pc.matrixWorldInverse.copy(pc.matrixWorld).invert();
      const seen = people.map(([who, spot, turn, hy]) => {
        const v = new THREE.Vector3(spot![0], hy, spot![1]).applyMatrix4(pc.matrixWorldInverse), depth = -v.z, hh = depth * Math.tan(pc.fov / 2 / deg), hw = (hh * 16) / 9;
        const inFrame = depth > 0.25 && Math.abs(v.x) < hw + 0.36 && Math.abs(v.y) < hh + 0.25 && !(who === "you" && g.yHead);
        const toCam = Math.atan2(p.x - spot![0], p.z - spot![1]) * deg, yaw = Math.abs(wrap(spot![2] + turn - toCam)), body = Math.abs(wrap(spot![2] - toCam));
        return { who, inFrame, yaw, body, x: v.x / hw, depth };
      });
      for (const a of seen) {
        if (!a.inFrame) continue;
        const at = `${sh.tag} @${(sh.f0 / FPS).toFixed(1)}s`;
        for (const [what, val] of [["head", a.yaw], ["body", a.body]] as [string, number][]) for (const edge of [68, 124]) if (Math.abs(val - edge) < 8) notes.push(`${at}: ${a.who}'s ${what} is ${val.toFixed(0)} degrees from the camera, close to a switch of drawings (${edge})`);
        if (a.who === "olive" && !OK_SIDE.has(sh.tag) && (a.yaw > 58 || a.body > 60) && (a.yaw < 132 || a.body < 132)) notes.push(`${at}: Olive is not in her front drawing (head ${a.yaw.toFixed(0)}, body ${a.body.toFixed(0)} degrees)`);
        if (a.who === c.focus) for (const b of seen) if (b !== a && b.inFrame && b.depth < a.depth - 0.25 && Math.abs(b.x - a.x) < 0.42) notes.push(`${at}: ${b.who} stands in front of ${a.who}`);
      }
      if (u !== 0.5) row.push(seen.map((a) => `${a.who[0]}${a.inFrame ? "" : "(out)"} ${a.yaw.toFixed(0)}`).join(", "));
    }
    table.push(`${(sh.f0 / FPS).toFixed(1).padStart(6)}s ${dur.toFixed(1).padStart(4)}s  ${sh.tag.padEnd(14)} ${row.join("  ->  ")}`);
  }
  if ((globalThis as { WHATIF_VERBOSE?: boolean }).WHATIF_VERBOSE) console.warn(table.join("\n"));
  const uniq = [...new Set(notes)];
  if (uniq.length) console.warn(`view check, ${uniq.length} notes:\n` + uniq.join("\n")); else console.warn(`view check: ${shots.length} shots, nothing to fix`);
}

// ------------------------------------------------------------------------------------------ captions: two or three words at a time
const captions: Caption[] = [];
LINES.forEach((ln, i) => {
  const words = ln.t.split(" "), chunks: string[] = []; let cur: string[] = [];
  for (const w of words) { if (cur.length && (cur.length >= 3 || cur.join(" ").length + w.length > 15)) { chunks.push(cur.join(" ")); cur = []; } cur.push(w); }
  if (cur.length) chunks.push(cur.join(" "));
  const s = TIMING.lines[i].s, e = TIMING.lines[i].e, total = chunks.reduce((n, c) => n + c.length, 0); let t = s;
  chunks.forEach((c, j) => { const d = ((e - s) * c.length) / total, f0 = F(t), f1 = j === chunks.length - 1 ? Math.min(lineF1[i], F(e + 0.14)) : F(t + d); if (f1 > f0) captions.push({ f0, f1, text: c }); t += d; });
});

// ------------------------------------------------------------------------------------------ the sets, and what changes in them
const liOf = (text: string, nth = 0) => { let n = 0; const i = LINES.findIndex((l) => l.t === text && n++ === nth); if (i < 0) throw new Error(`line not found: ${text}`); return i; };
const segF = (key: string, nth = 0) => { const s = segs.filter((x) => x.key === key)[nth]; if (!s) throw new Error(`no shot uses "${key}"`); return s.f0; };
const F_PICK = lineF0[liOf("She picks it up.")], F_BACK = lineF0[liOf("She goes to find the blankets.")], F_REX = segF("rex") - 14, F_WIN = segF("screenWin");
const F_SMOKE0 = lineF0[liOf("The smoke alarm answers that.")] - 20, F_SMOKE1 = lineF0[liOf("So Olive makes the sandwiches and you make the hot chocolate, the one thing you're actually good at.")];
const F_CANDLE = lineF0[liOf("You find a candle.")], F_GLOW = lineF0[liOf("You click him on.")] + 14;
const F_CAR0 = lineF0[liOf("Headlights turn onto your road.")], F_CAR1 = segF("street2");
const PAGE = ["Operation Olive", "Step 1: make eye contact", "Step 2: say hi", "Completed: never"];
const withUpdate = (b: SetBuild, fn: (f: number, parts: Record<string, THREE.Object3D>) => void): SetBuild => { const base = b.update; return { ...b, update: (t) => { base?.(t); fn(Math.round(t * FPS), b.parts ?? {}); } }; };
const writePage = (b: SetBuild) => { (b.parts!.note.userData.write as (rows: string[]) => void)(PAGE); return b; };
const F_SORT = lineF0[liOf("By four o'clock it's weirdly normal.")];              // from here on the bookcase is in rainbow order
const sortBooks = (b: SetBuild, on: boolean) => { (b.parts!.books.userData.sort as (on: boolean) => void)(on); return b; };
const sets: Record<string, () => SetBuild> = {
  room: () => { const b = writePage(bedroom({ snow: true, chair: [1.95, -1.35] })), screens = b.screens!; return withUpdate(b, (f, p) => {
    p.note.visible = f < F_PICK || f >= F_BACK; p.rex.visible = f >= F_REX; sortBooks(b, f >= F_SORT);
    const m = (p.screen as THREE.Mesh).material as THREE.MeshBasicMaterial, tex = f >= F_WIN ? screens.win : screens.game; if (m.map !== tex) { m.map = tex; m.needsUpdate = true; } }); },
  roomNight: () => sortBooks(writePage(bedroom({ snow: true, night: true, chair: [1.95, -1.35] })), true),
  roomMorning: () => sortBooks(writePage(bedroom({ chair: [1.95, -1.35] })), true),
  kitchen: () => withUpdate(kitchen(), (f, p) => { p.smoke.visible = f >= F_SMOKE0 && f < F_SMOKE1; }),
  kitchenMorning: () => kitchen({ morning: true }),
  living: () => living({ light: "day" }),
  livingDark: () => withUpdate(living({ light: "dark" }), (f, p) => { p.candle.visible = f >= F_CANDLE; p.rex.visible = f >= F_GLOW; }),
  livingBright: () => living({ light: "bright" }),
  porch: () => withUpdate(porch({ light: "dawn" }), (f, p) => { p.car.visible = f >= F_CAR0 && f < F_CAR1; }),
  porchDay: () => porch({ light: "day" }),
};

// ------------------------------------------------------------------------------------------ overlays
// ov: a caller card ("mom", "dex"), counted time ("big:19 HOURS"; the older "n19", "n1140", "n11" still work), a clock
// ("t:4:00 PM"), a phone notification ("note:MARCUS"), the subscribe button ("sub"). th + msg: a thread of text messages.
const CALLERS: Record<string, { name: string; color: string }> = { mom: { name: "MOM", color: "#ff5f8a" }, dex: { name: "DEX", color: "#ff8a2a" } };
const OLD_BIG: Record<string, string> = { n19: "19 HOURS", n1140: "1,140 MINUTES", n11: "11 MINUTES" };
const runStart = (get: (l: Line) => string | undefined) => LINES.map((ln, i) => { let j = i; while (j > 0 && get(LINES[j - 1]) === get(ln)) j--; return j; });
const ovRun = runStart((l) => l.ov), thRun = runStart((l) => l.th);
const THREADS: Record<string, { name: string; color: string }> = { dex: { name: "Dex", color: "#ff8a2a" }, olive: { name: "Olive", color: "#3f8bea" } };
const RexPhoto: React.FC<{ k: number }> = ({ k }) => (
  <svg width={250 * k} height={170 * k} viewBox="0 0 250 170" style={{ borderRadius: 16 * k, display: "block" }}>
    <rect width="250" height="170" fill="#e9d9b8" /><rect y="118" width="250" height="52" fill="#b98452" /><rect x="14" y="20" width="60" height="98" fill="#c9553f" /><rect x="180" y="52" width="52" height="66" fill="#4a6fa5" />
    <polygon points="92,112 62,124 100,100" fill="#2f8a47" /><ellipse cx="122" cy="96" rx="30" ry="34" fill="#45b060" /><ellipse cx="134" cy="48" rx="27" ry="23" fill="#45b060" /><circle cx="143" cy="42" r="5" fill="#1c2a78" />
    <polygon points="122,70 100,60 100,82" fill="#e2382d" /><polygon points="122,70 144,60 144,82" fill="#e2382d" /><rect x="100" y="124" width="14" height="12" fill="#2f8a47" /><rect x="128" y="124" width="14" height="12" fill="#2f8a47" />
  </svg>
);
const overlays = (f: number, k: number) => {
  const i = lineAt(f), ln = LINES[i], ov = ln.ov, since = ov ? f - lineF0[ovRun[i]] : 0;
  const card = ov ? CALLERS[ov] : undefined, big = ov ? OLD_BIG[ov] ?? (ov.startsWith("big:") ? ov.slice(4) : undefined) : undefined;
  const clock = ov?.startsWith("t:") ? ov.slice(2) : undefined, note = ov?.startsWith("note:") ? ov.slice(5) : undefined, sub = ov === "sub";
  const thread = ln.th ? THREADS[ln.th] : undefined;
  if (!card && !big && !clock && !note && !sub && !thread) return null;
  const cu = ease(since / 8), u = Math.min(1, since / 5), sc = 0.6 + 0.4 * ease(u) + 0.12 * Math.sin(Math.PI * Math.min(1, since / 9));
  const msgs: { side: string; text: string; li: number }[] = [];
  if (thread) for (let j = thRun[i]; j <= i; j++) if (LINES[j].msg) msgs.push({ side: LINES[j].msg![0], text: LINES[j].msg![1], li: j });
  const shown = msgs.filter((m, n) => m.text !== "..." || n === msgs.length - 1).slice(-5), tu = thread ? ease((f - lineF0[thRun[i]]) / 8) : 0;
  return (
    <AbsoluteFill>
      {big && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "6%", textAlign: "center", transform: `scale(${sc}) rotate(-2deg)`, fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: (big.length > 12 ? 100 : big.length > 10 ? 118 : 150) * k, letterSpacing: 2 * k, lineHeight: 1,
          backgroundImage: "linear-gradient(180deg,#fff3b0 0%,#ffd23f 45%,#ff9e1f 100%)", WebkitBackgroundClip: "text", color: "transparent",
          filter: `drop-shadow(0 ${5 * k}px 0 #7a3b00) drop-shadow(0 0 ${22 * k}px rgba(255,170,40,0.75))` }}>{big}</div>
      )}
      {card && (
        <div style={{ position: "absolute", right: 70 * k, top: 120 * k, width: 270 * k, height: 340 * k, borderRadius: 34 * k, background: "linear-gradient(160deg,#2a2440,#14121f)", border: `${4 * k}px solid #f7e7b0`,
          boxShadow: `0 ${14 * k}px ${40 * k}px rgba(0,0,0,0.5)`, transform: `translateX(${(1 - cu) * 420 * k}px)`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 20 * k }}>
          <div style={{ width: 108 * k, height: 108 * k, borderRadius: "50%", background: card.color, border: `${5 * k}px solid #1a1626`, boxShadow: `0 0 0 ${10 * k}px rgba(255,255,255,${0.12 + 0.1 * Math.sin(f / 4)})`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 58 * k, color: "#1a1626" }}>{card.name[0]}</div>
          <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 42 * k, color: "#fff", letterSpacing: 3 * k }}>{card.name}</div>
          <div style={{ width: 56 * k, height: 56 * k, borderRadius: "50%", background: "#27c05a", border: `${4 * k}px solid #0f1a12` }} />
        </div>
      )}
      {clock && since < 80 && (
        <div style={{ position: "absolute", left: 44 * k, top: 44 * k, height: 78 * k, padding: `0 ${30 * k}px 0 ${22 * k}px`, borderRadius: 18 * k, background: "rgba(24,22,36,0.86)", border: `${3 * k}px solid #f7e7b0`, display: "flex", alignItems: "center", gap: 18 * k,
          transform: `translateX(${(1 - cu) * -460 * k}px)`, opacity: since > 66 ? (80 - since) / 14 : 1, fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 40 * k, color: "#f7e7b0", letterSpacing: 2 * k }}>
          <div style={{ width: 34 * k, height: 34 * k, borderRadius: "50%", border: `${4 * k}px solid #f7e7b0`, position: "relative" }}><div style={{ position: "absolute", left: 13 * k, top: 4 * k, width: 4 * k, height: 14 * k, background: "#f7e7b0" }} /><div style={{ position: "absolute", left: 13 * k, top: 14 * k, width: 12 * k, height: 4 * k, background: "#f7e7b0" }} /></div>
          {clock}
        </div>
      )}
      {note && (
        <div style={{ position: "absolute", left: "50%", top: 40 * k, width: 640 * k, marginLeft: -320 * k, height: 110 * k, borderRadius: 26 * k, background: "rgba(246,244,238,0.95)", boxShadow: `0 ${10 * k}px ${30 * k}px rgba(0,0,0,0.4)`, display: "flex", alignItems: "center", gap: 22 * k, padding: `0 ${26 * k}px`,
          transform: `translateY(${(1 - cu) * -190 * k + Math.sin(since / 1.4) * (since < 10 ? 5 : 0) * k}px)` }}>
          <div style={{ width: 68 * k, height: 68 * k, borderRadius: 18 * k, background: "#27c05a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 * k }}>💬</div>
          <div><div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 36 * k, color: "#1a1626", letterSpacing: 1.5 * k }}>{note} 💪</div><div style={{ fontFamily: DISPLAY_FONT, fontWeight: 800, fontSize: 24 * k, color: "#6b6880" }}>1 new message</div></div>
        </div>
      )}
      {thread && (
        <div style={{ position: "absolute", right: 60 * k, top: 90 * k, width: 520 * k, borderRadius: 34 * k, background: "rgba(246,244,238,0.96)", boxShadow: `0 ${14 * k}px ${40 * k}px rgba(0,0,0,0.45)`, padding: `${20 * k}px ${22 * k}px ${26 * k}px`, transform: `translateX(${(1 - tu) * 640 * k}px)`, display: "flex", flexDirection: "column", gap: 12 * k }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 * k, paddingBottom: 12 * k, borderBottom: `${2 * k}px solid #d9d4c8` }}>
            <div style={{ width: 54 * k, height: 54 * k, borderRadius: "50%", background: thread.color, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 30 * k, color: "#fff" }}>{thread.name[0]}</div>
            <div style={{ fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 32 * k, color: "#1a1626" }}>{thread.name}</div>
          </div>
          {shown.map((m) => { const mine = m.side === "r", pop = ease((f - lineF0[m.li]) / 5); return (
            <div key={m.li} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: 420 * k, transform: `scale(${0.7 + 0.3 * pop})`, transformOrigin: mine ? "100% 100%" : "0% 100%", opacity: pop }}>
              {m.text === "[photo]" ? <RexPhoto k={k} /> : (
                <div style={{ padding: `${12 * k}px ${20 * k}px`, borderRadius: 26 * k, background: mine ? "#3f8bea" : "#e6e2d6", color: mine ? "#fff" : "#1a1626", fontFamily: DISPLAY_FONT, fontWeight: 800, fontSize: 30 * k, lineHeight: 1.2, overflowWrap: "break-word" }}>{m.text === "..." ? "• • •" : m.text}</div>
              )}
            </div>); })}
        </div>
      )}
      {sub && (
        <div style={{ position: "absolute", left: "50%", top: 70 * k, marginLeft: -250 * k, width: 500 * k, height: 120 * k, borderRadius: 60 * k, background: "#e2382d", border: `${5 * k}px solid #fff`, boxShadow: `0 ${12 * k}px ${34 * k}px rgba(0,0,0,0.45)`, display: "flex", alignItems: "center", justifyContent: "center",
          transform: `scale(${sc * (1 + 0.03 * Math.sin(f / 6))})`, fontFamily: DISPLAY_FONT, fontWeight: 900, fontSize: 58 * k, color: "#fff", letterSpacing: 3 * k }}>SUBSCRIBE</div>
      )}
    </AbsoluteFill>
  );
};

const spec: FilmSpec = {
  fps: FPS, frames: FRAMES,
  sets,
  cast: [{ id: "you", look: YOU }, { id: "olive", look: OLIVE }, { id: "mom", look: MOM }],
  shots, captions, overlays,
  audio: "voice/example.mp3",
};
export const Episode = makeFilm(spec);
export const SHOTS = shots.length;
export const LINE_F0 = lineF0;                                         // first frame of every sentence, for check stills
export const SHOT_LIST = shots.map((s) => [s.tag, s.f0, s.f1] as [string, number, number]);   // for check stills: one frame per kind of shot
