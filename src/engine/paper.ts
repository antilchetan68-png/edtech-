// Paper-doll characters, drawn to the reference's shapes (measured on full-size frames, 2026-11-25):
//   * every part is a flat 2D drawing with the shading drawn in;
//   * hat and hair are one drawing per viewing direction (front, side, back), and the eyes, brows and mouth are a
//     separate layer that slides across the head as it turns (reference 166.3 to 166.8 s);
//   * the body is a tall narrow column: the torso alone is narrower than the head, thick arms hang outside it from
//     round shoulder caps, the trousers are as wide as the torso (reference 154.5 s);
//   * the beanie is only a little wider than the head and sits on its upper part, with hair showing under it
//     (reference 1.0 s and 100.0 s); long hair is one broad wavy mass with a ragged lower edge (reference 12.5 s).
//
// Units: the HEAD canvas uses the head radius as 1, y up, origin = head centre.
//        the BODY canvas uses metres, y up, origin = the floor between the feet.

export type Eyes = "open" | "wide" | "happy" | "closed" | "smug" | "angry" | "sad" | "squeeze" | "side";
export type Mouth = "smile" | "grin" | "open" | "o" | "flat" | "frown" | "wavy" | "teeth" | "smirk" | "tongue";
export type Face = { eyes: Eyes; mouth: Mouth; blush?: boolean; sweat?: boolean; anger?: boolean; tears?: boolean; gloom?: boolean };

export type Look = {
  skin: string; ink: string;
  eyes?: "plain" | "lash";                                   // lash = taller eyes with lashes (the reference's girls)
  hair: { kind: "spiky" | "long" | "bun"; color: string; dark: string; light: string; tufts?: "small" | "bushy" };   // tufts: how much hair sticks out under the hat
  hat?: { kind: "beanie"; color: string; dark: string; light: string };
  top: { kind: "hoodie"; color: string; dark: string; light: string; trim?: string };
  legs: { kind: "trousers"; color: string; light: string };
  shoes: { color: string; accent: string };
  height?: number;
};

/** arm = [raise, elbow] in degrees, in the plane of the drawing. raise 0 hangs, 90 straight out, 180 straight up.
 *  elbow > 0 keeps turning the forearm outward and up; elbow < 0 folds it back across the body. */
export type Arm = [number, number];
export type Prop = "phone" | "cup" | "book" | "bookShut" | "rex" | "pad" | null;
export type Pose = { armL: Arm; armR: Arm; lean?: number; holdL?: Prop; holdR?: Prop; frontL?: boolean; frontR?: boolean; sit?: number };
// sit: the character sits. The number is how far the knees are in front of the hips (metres). The body drawing then
// has no legs: the puppet adds two thighs lying on the seat and a card with the shins hanging down from the knees
// (`drawShins`). The episode lowers the figure until its hips are just above the seat.
// armL / armR are the character's own left and right. frontL / frontR: that arm is drawn over the head.
export const POSES: Record<string, Pose> = {
  idle:     { armL: [8, -7], armR: [8, -7] },
  phone:    { armL: [8, -7], armR: [66, 152], holdR: "phone", frontR: true },   // the hand ends beside the ear, not at the hat
  phoneLow: { armL: [8, -7], armR: [14, -84], holdR: "phone" },
  point:    { armL: [8, -7], armR: [92, 6] },
  wave:     { armL: [8, -7], armR: [128, 34] },
  shrug:    { armL: [30, 80], armR: [30, 80] },
  crossed:  { armL: [20, -106], armR: [16, -100] },
  hips:     { armL: [38, -88], armR: [38, -88] },
  up:       { armL: [156, 14], armR: [156, 14] },
  chin:     { armL: [8, -7], armR: [24, -156], frontR: true },
  panic:    { armL: [98, 136], armR: [98, 136], frontL: true, frontR: true },   // both hands to the sides of the head
  hold:     { armL: [12, -88], armR: [12, -88] },
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixPose = (a: Pose, b: Pose, t: number): Pose => ({ ...(t < 0.5 ? a : b), armL: [lerp(a.armL[0], b.armL[0], t), lerp(a.armL[1], b.armL[1], t)], armR: [lerp(a.armR[0], b.armR[0], t), lerp(a.armR[1], b.armR[1], t)], lean: lerp(a.lean ?? 0, b.lean ?? 0, t) });

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];
const D = Math.PI / 180;
const wrap = (d: number) => ((d + 540) % 360) - 180;

// =================================================================================================== head
export const HEAD = { w: 1400, h: 2000, r: 301, cy: 0.361 };   // head radius in px; the head centre sits 36% down the canvas (hat above, long hair below)
export const HEAD_R = 0.15;                                     // head radius in metres
const E = "#2c1b4e", BROW = "#3b2352";

const proj = (lon: number, lat: number, yaw: number, eps: number, rad = 1): [number, number, number] => {
  const l = lon * D + yaw, p = lat * D, x = Math.sin(l) * Math.cos(p), y = Math.sin(p), z = Math.cos(l) * Math.cos(p);
  return [x * rad, (y * Math.cos(eps) - z * Math.sin(eps)) * rad, y * Math.sin(eps) + z * Math.cos(eps)];
};
/** closed shape with fill and ink */
const shape = (c: Ctx, pts: Pt[], fill: string | null, ink: string | null, w: number, smooth = false) => {
  c.beginPath();
  if (smooth) { const n = pts.length; c.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2); for (let i = 0; i < n; i++) { const p = pts[i], q = pts[(i + 1) % n]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); } }
  else { pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); }
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (ink) { c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); }
};
const line = (c: Ctx, pts: Pt[], col: string, w: number) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
const curve = (c: Ctx, a: Pt, m: Pt, b: Pt, col: string, w: number) => { c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(m[0], m[1], b[0], b[1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.stroke(); };

// ---- eyes. plain = the boy's: a small oval, a lid line over it. lash = the girl's: a tall oval, two glints, lashes.
const eye = (c: Ctx, kind: Eyes, look: number, skin: string, lash: boolean, s: 1 | -1) => {
  c.lineCap = "round";
  if (kind === "wide") {
    // the reference's shocked eye: a tall white oval with a thin outline and a small dot (26.0 s)
    c.beginPath(); c.ellipse(0, 0, 0.115, 0.15, 0, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = E; c.lineWidth = 0.024; c.stroke();
    c.beginPath(); c.arc(look * 0.03, 0, 0.028, 0, Math.PI * 2); c.fillStyle = E; c.fill();
    return;
  }
  if (kind === "happy") { curve(c, [-0.1, -0.03], [0, 0.11], [0.1, -0.03], E, 0.034); if (lash) for (const k of [0, 1]) line(c, [[s * (0.09 + k * 0.03), -0.02 + k * 0.03], [s * (0.14 + k * 0.03), 0.0 + k * 0.045]], E, 0.02); return; }
  if (kind === "closed") { curve(c, [-0.1, 0.03], [0, -0.07], [0.1, 0.03], E, 0.032); if (lash) for (const k of [0, 1]) line(c, [[s * (0.09 + k * 0.02), 0.01 - k * 0.02], [s * (0.145 + k * 0.02), 0.0 - k * 0.04]], E, 0.02); return; }
  if (kind === "squeeze") { line(c, [[-s * 0.09, 0.07], [s * 0.05, 0], [-s * 0.09, -0.07]], E, 0.034); return; }
  const rx = lash ? 0.095 : 0.052, ry = lash ? 0.135 : 0.074, half = kind === "smug";
  c.beginPath(); c.ellipse(look * 0.025, 0, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = E; c.fill();
  c.beginPath(); c.arc(look * 0.025 - rx * 0.32, ry * 0.36, rx * 0.34, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill();
  if (lash) { c.beginPath(); c.arc(look * 0.025 + rx * 0.3, -ry * 0.42, rx * 0.2, 0, Math.PI * 2); c.fill(); }
  const lidY = half ? ry * 0.25 : ry + (lash ? 0.012 : 0.03);
  if (half) { c.fillStyle = skin; c.fillRect(-0.14, lidY, 0.28, ry + 0.06); }
  // the lid line over the eye, drooping a little at the outer end; lashes for the girl
  curve(c, [-s * (rx + 0.035), lidY - 0.012], [0, lidY + (lash ? 0.03 : 0.012)], [s * (rx + 0.06), lidY - (lash ? 0.0 : 0.02)], E, lash ? 0.026 : 0.022);
  if (lash) for (const k of [0, 1, 2]) line(c, [[s * (rx + 0.02 + k * 0.022), lidY + 0.004 - k * 0.012], [s * (rx + 0.07 + k * 0.024), lidY + 0.045 - k * 0.022]], E, 0.018);
  if (!half) line(c, [[-s * rx * 0.9, -ry - 0.035], [s * rx * 0.9, -ry - 0.03]], lash ? E : "#c9b7c8", 0.014);
};
const brow = (c: Ctx, kind: Eyes, s: 1 | -1, lash: boolean) => {
  // s = +1 for the eye on screen right. the inner end is at -s.
  const tilt = kind === "angry" ? -0.08 : kind === "sad" ? 0.07 : kind === "wide" ? 0.03 : kind === "smug" ? (s > 0 ? 0.035 : -0.03) : -0.012;
  const lift = kind === "wide" ? 0.07 : kind === "happy" ? 0.03 : kind === "angry" ? -0.06 : 0;
  const len = lash ? 0.14 : 0.12, w = lash ? 0.022 : 0.036;
  curve(c, [-s * len, tilt + lift], [0, lift + (lash ? 0.045 : 0.02) + Math.abs(tilt) * 0.2], [s * len, -tilt + lift - (lash ? 0.01 : 0)], BROW, w);
};
const mouth = (c: Ctx, m: Mouth) => {
  const Dk = "#6e1a2a", T = "#ff8296", K = "#2c1b4e";
  c.lineCap = "round"; c.lineJoin = "round"; c.strokeStyle = K; c.lineWidth = 0.028;
  // an open mouth: flat on top with a strip of teeth, round below, the tongue at the bottom
  const openPath = (w: number, h: number) => { c.beginPath(); c.moveTo(-w, 0.03); c.quadraticCurveTo(0, 0.075, w, 0.03); c.quadraticCurveTo(w * 0.92, -h, 0, -h); c.quadraticCurveTo(-w * 0.92, -h, -w, 0.03); c.closePath(); };
  const openShape = (w: number, h: number) => {
    openPath(w, h); c.fillStyle = Dk; c.fill();
    c.save(); c.clip(); c.beginPath(); c.ellipse(w * 0.1, -h * 1.02, w * 0.62, h * 0.48, 0, 0, Math.PI * 2); c.fillStyle = T; c.fill(); c.fillStyle = "#fff"; c.fillRect(-w, -h * 0.18, w * 2, 0.07 + h * 0.18); c.restore();
    openPath(w, h); c.strokeStyle = K; c.lineWidth = 0.028; c.stroke();
  };
  if (m === "smile") curve(c, [-0.085, 0.01], [0.0, -0.075], [0.1, 0.03], K, 0.028);
  if (m === "smirk") curve(c, [-0.08, -0.01], [0.02, -0.06], [0.12, 0.04], K, 0.028);
  if (m === "flat") line(c, [[-0.06, 0], [0.06, -0.006]], K, 0.028);
  if (m === "frown") curve(c, [-0.075, -0.03], [0, 0.03], [0.075, -0.035], K, 0.028);
  if (m === "wavy") { c.beginPath(); c.moveTo(-0.1, 0); c.quadraticCurveTo(-0.05, 0.05, 0, 0); c.quadraticCurveTo(0.05, -0.05, 0.1, 0); c.stroke(); }
  if (m === "o") { c.beginPath(); c.ellipse(0, -0.02, 0.05, 0.075, 0, 0, Math.PI * 2); c.fillStyle = Dk; c.fill(); c.stroke(); }
  if (m === "open") openShape(0.12, 0.13);
  if (m === "grin") openShape(0.2, 0.2);
  if (m === "tongue") { openShape(0.1, 0.1); c.beginPath(); c.ellipse(0.01, -0.12, 0.055, 0.075, 0, 0, Math.PI * 2); c.fillStyle = T; c.fill(); c.stroke(); }
  if (m === "teeth") { c.beginPath(); c.rect(-0.12, -0.05, 0.24, 0.1); c.fillStyle = "#fff"; c.fill(); c.stroke(); c.lineWidth = 0.018; c.beginPath(); for (const xx of [-0.06, 0, 0.06]) { c.moveTo(xx, -0.05); c.lineTo(xx, 0.05); } c.moveTo(-0.12, 0); c.lineTo(0.12, 0); c.stroke(); }
};
const TALK_SHAPES: Mouth[] = ["flat", "open", "o", "open"];

/** a feature stuck to the ball: moved to where its place lands, squeezed sideways as it nears the edge, dropped when it has gone round the back */
const onBall = (c: Ctx, lon: number, lat: number, yaw: number, eps: number, draw: () => void, hideAt = 0.1) => {
  const [x, y, z] = proj(lon, lat, yaw, eps);
  if (z < hideAt) return;
  c.save(); c.translate(x, y); c.scale(Math.max(0.2, Math.cos(lon * D + yaw)), Math.max(0.6, Math.cos(eps * 0.8))); draw(); c.restore();
};

/** lower edge of the hair for the side and back drawings, as a latitude for every longitude */
const hairEdge = (kind: "spiky" | "long") => {
  const teeth: [number, number, number][] = kind === "spiky"
    ? [[-50, 17, 20], [-22, 21, 19], [9, 22, 14], [39, 19, 19], [63, 15, 20], [86, 14, 30], [-82, 14, 30], [108, 12, 16], [-106, 12, 16], [130, 11, 15], [-128, 11, 15], [152, 11, 16], [-150, 11, 16], [172, 10, 14], [-170, 10, 14]]
    : [];
  return (lon: number) => {
    const a = Math.abs(lon);
    const base = kind === "spiky" ? (a < 58 ? 30 : a > 104 ? -22 : lerp(30, -22, (a - 58) / 46)) : (a < 46 ? 46 : a < 64 ? lerp(46, -80, (a - 46) / 18) : -80);
    let e = base; for (const [cc, hw, d] of teeth) { const x = Math.abs(wrap(lon - cc)); if (x < hw) e = Math.min(e, base - d * (1 - x / hw)); }
    return e;
  };
};
/** the hair as a band round the ball (side and back views): patches that follow the ball, strands, an ink edge */
const hairBand = (c: Ctx, L: Look, yaw: number, eps: number, topLat: number, IW: number) => {
  const hm = L.hair, edge = hairEdge(hm.kind === "long" ? "long" : "spiky"), RH = 1.08, STEP = 3, SEG = 8;
  c.save(); c.beginPath(); c.arc(0, 0, RH + 0.005, 0, Math.PI * 2); c.clip();
  for (let lon = -180; lon < 180; lon += STEP) {
    const e0 = edge(lon), e1 = edge(lon + STEP);
    for (let j = 0; j < SEG; j++) {
      const u0 = j / SEG - 0.01, u1 = (j + 1) / SEG + 0.01;
      if (proj(lon + STEP / 2, lerp(topLat, (e0 + e1) / 2, (j + 0.5) / SEG), yaw, eps)[2] < -0.04) continue;
      const a = proj(lon - 0.4, lerp(topLat, e0, u0), yaw, eps, RH), b = proj(lon + STEP + 0.4, lerp(topLat, e1, u0), yaw, eps, RH), d1 = proj(lon + STEP + 0.4, lerp(topLat, e1, u1), yaw, eps, RH), d0 = proj(lon - 0.4, lerp(topLat, e0, u1), yaw, eps, RH);
      shape(c, [[a[0], a[1]], [b[0], b[1]], [d1[0], d1[1]], [d0[0], d0[1]]], hm.color, null, 0);
    }
  }
  for (let lon = -174; lon < 180; lon += 14) {
    const eL = edge(lon + 3) + 5, from = Math.min(topLat - 4, 70), pts: Pt[] = [];
    for (let j = 0; j <= 6; j++) { const p = proj(lon + (3 * j) / 6, lerp(from, eL, j / 6), yaw, eps, RH); if (p[2] >= 0.1) pts.push([p[0], p[1]]); }
    if (pts.length > 1) line(c, pts, (lon / 14) % 3 === 0 ? hm.light : hm.dark, IW * 0.6);
  }
  c.restore();
  c.strokeStyle = L.ink; c.lineWidth = IW; c.lineJoin = "round"; c.beginPath(); let pen = false;
  for (let lon = -180; lon <= 180; lon += 1.5) { const p = proj(lon, edge(lon), yaw, eps, RH); if (p[2] < -0.02) { pen = false; continue; } if (pen) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); pen = true; }
  c.stroke();
  for (const s of [-1, 1]) { const lonLimb = wrap(s * 90 - yaw / D), lo = edge(lonLimb); c.beginPath(); for (let lat = lo; lat <= topLat; lat += 4) { const p = proj(lonLimb, lat, yaw, eps, RH); if (lat === lo) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); } c.stroke(); }
};

/** a chunky pointed lock: from a base (a to b) out to a tip, with sides that curve outward */
const leaf = (c: Ctx, a: Pt, b: Pt, tip: Pt, fill: string, ink: string, w: number, bulge = 0.3) => {
  const mx = (a[0] + b[0] + tip[0]) / 3, my = (a[1] + b[1] + tip[1]) / 3;
  const ctl = (p: Pt, q: Pt): Pt => { const x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2; return [x + (x - mx) * bulge * 2, y + (y - my) * bulge * 2]; };
  const c1 = ctl(a, tip), c2 = ctl(tip, b);
  c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]); c.quadraticCurveTo(c2[0], c2[1], b[0], b[1]); c.closePath();
  c.fillStyle = fill; c.fill(); c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = "round"; c.stroke();
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const mixHex = (a: string, b: string, t: number) => { const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16); return "#" + [0, 1, 2].map((i) => Math.round(lerp(p(a, i), p(b, i), t)).toString(16).padStart(2, "0")).join(""); };
/** an open smooth line through points */
const sline = (c: Ctx, pts: Pt[], col: string, w: number) => {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], q = pts[i + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
  const e = pts[pts.length - 1]; c.lineTo(e[0], e[1]); c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
};

/** a mass of long wavy hair (reference 12.5 s, 17.5 s, 20.0 s). row(t) gives, for t from 0 at the top to 1 at the
 *  bottom, the height and the two edges before the waves. Both edges wave; the lower edge is a row of points; inside
 *  run broad tapered ribbons in a lighter and a darker tone and thin dark strands, all following the same waves. */
type Row = [number, number, number];
const hairMass = (c: Ctx, row: (t: number) => Row, o: { teeth: number; ribbons: number; ph: number; waveFrom: number; amp?: number; hm: Look["hair"]; ink: string; IW: number; glow?: [number, number, number] }) => {
  const N = 44, amp = o.amp ?? 0.11, { hm, ink, IW, ph } = o;
  const wave = (y: number, k: number) => Math.sin(-y * 4.6 + ph + k) * amp * clamp01((o.waveFrom - y) / 0.9);
  const rows: Row[] = []; for (let i = 0; i <= N; i++) rows.push(row(i / N));
  const Lp: Pt[] = rows.map(([y, xl]) => [xl + wave(y, 0), y]);
  const Rp: Pt[] = rows.map(([y, , xr]) => [xr + wave(y, 2.5), y]);
  const yB = rows[N][0], bl = Lp[N], br = Rp[N], bot: Pt[] = [];
  const depth = Math.min(0.34, (Math.abs(br[0] - bl[0]) / o.teeth) * 0.9);
  for (let i = 1; i <= o.teeth * 2 - 1; i++) { const u = i / (o.teeth * 2); bot.push([lerp(bl[0], br[0], u) + (i % 2 ? 0.05 * Math.sin(i * 1.7 + ph) : 0), i % 2 ? yB - depth * (0.85 + 0.25 * Math.sin(i * 2.1 + ph)) : yB + 0.04]); }
  const outline: Pt[] = [...Lp, ...bot, ...Rp.slice().reverse()];
  shape(c, outline, hm.color, null, 0);
  c.save(); shape(c, outline, null, null, 0); c.clip();
  if (o.glow) { c.globalAlpha = 0.45; c.beginPath(); c.arc(o.glow[0], o.glow[1], o.glow[2], 0, Math.PI * 2); c.fillStyle = hm.light; c.fill(); c.globalAlpha = 1; }
  const mid = mixHex(hm.color, hm.dark, 0.55);
  const at = (i: number, f: number, k: number): Pt => { const [y, xl, xr] = rows[i]; return [lerp(xl, xr, f) + wave(y, k), y]; };
  for (let j = 0; j < o.ribbons; j++) {
    const f = (j + 0.5) / o.ribbons, a = 0.03 + (0.12 * ((j * 37) % 5)) / 5, b = 0.78 + (0.2 * ((j * 53) % 7)) / 7, wj = j % 2 ? 0.2 : 0.3;
    const le: Pt[] = [], ri: Pt[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N; if (t < a || t > b) continue;
      const [y, xl, xr] = rows[i], hw = (Math.abs(xr - xl) / o.ribbons) * wj * Math.pow(Math.max(0, Math.sin((Math.PI * (t - a)) / (b - a))), 0.6), p = at(i, f, 1.2 + j * 0.5);
      le.push([p[0] - hw, y]); ri.push([p[0] + hw, y]);
    }
    if (le.length > 2) shape(c, [...le, ...ri.reverse()], j % 2 ? mid : hm.light, null, 0);
  }
  for (let j = 1; j < o.ribbons; j++) {
    const f = j / o.ribbons, a = 0.3 + (0.25 * ((j * 29) % 4)) / 4, pts: Pt[] = [];
    for (let i = 0; i <= N; i++) { const t = i / N; if (t >= a && t <= 0.96) pts.push(at(i, f, 1.2 + j * 0.5)); }
    if (pts.length > 1) line(c, pts, hm.dark, IW * 0.55);
  }
  c.restore();
  shape(c, outline, null, ink, IW);
};

/** the beanie, traced from the reference (25.3 s and 104.0 s on a head-centred grid; 24.2 s, 1.0 s and 11.0 s turned).
 *  About 1.25 head radii each side and pulled well down. Its cuff is a thick rolled band whose two edges are round
 *  arcs, steep at the ends, as a ring round the head looks from the front: at the sides the rim reaches the middle
 *  of the head, over the forehead it arches up to about 0.6, and the band is half as thick in the middle as at the
 *  sides. The side the face turns toward sits higher; from behind the rim hangs low. Shading gives it depth: the
 *  dome is darker away from the light and just above the cuff, the cuff is darker at its two ends and has a light
 *  stripe along its upper part. Returns the height of the rim at a given x, so hair can be drawn over it. */
const beanie = (c: Ctx, H: NonNullable<Look["hat"]>, ink: string, IW: number, up: number, light: number, yaw: number, draw = true) => {
  const s = Math.sin(yaw), co = Math.cos(yaw), u = Math.max(-0.3, Math.min(0.85, up));
  const tq = clamp01((Math.abs(wrap(yaw / D)) - 35) / 45), ts = tq * tq * (3 - 2 * tq);   // 0 near the front, 1 from the side on
  const rho = 1.2, cx = -s * (0.08 + 0.1 * ts), band = 0.47, x0 = cx - rho, x1 = cx + rho;
  const ys = 0.08 - 0.3 * u, tilt = s * (0.2 + 0.18 * ts), yL = ys - tilt, yR = ys + tilt;
  const ym = lerp(-0.2, 0.82, (co + 1) / 2) - u * (co > 0 ? 0.65 * co : -0.45 * co) - 0.3 * u * (1 - Math.abs(co));
  const bandM = band * (1 - 1.5 * Math.max(0, u) * Math.max(0, co));
  const top = Math.max(1.3, 1.72 - 0.8 * u), px = cx - s * 0.15;
  const arc = (x: number) => Math.sqrt(Math.max(0, 1 - ((x - cx) / rho) ** 2));
  const base = (x: number) => lerp(yL, yR, clamp01((x - x0) / (2 * rho)));
  const low = (x: number) => base(x) + (ym - ys) * arc(x);
  const hi = (x: number) => base(x) + band + (ym + bandM - ys - band) * arc(x);
  const geo = { low, x0, x1, yL, yR };   // the rim, and where the two ends of the cuff are
  if (!draw) return geo;
  const N = 40, xs: number[] = []; for (let i = 0; i <= N; i++) xs.push(cx - rho * Math.cos((Math.PI * i) / N));   // closer together near the ends
  const lowPts: Pt[] = xs.map((x) => [x, low(x)]), hiPts: Pt[] = xs.map((x) => [x, hi(x)]);
  const domePts: Pt[] = [];   // from the right end of the cuff's upper edge over the crown to the left end
  for (let i = 0; i <= 30; i++) { const th = (Math.PI * i) / 30, e = Math.cos(th), sn = Math.sin(th), by = lerp(yL, yR, (e + 1) / 2) + band; domePts.push([cx + rho * e * (1 + 0.035 * sn) + (px - cx) * sn * sn, by + (top - by) * Math.pow(sn, 0.85)]); }
  const path = (pts: Pt[]) => { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); };
  const whole: Pt[] = [...lowPts, ...domePts], cuffPoly: Pt[] = [...lowPts, ...hiPts.slice().reverse()];
  path(whole); c.fillStyle = H.color; c.fill();
  c.save(); path(whole); c.clip();
  // dome: darker away from the light, a lighter zone toward it, ribs up to the crown, the shadow of the cuff's roll
  c.globalAlpha = 0.4; c.beginPath(); c.ellipse(cx - light * rho * 0.8, lerp(hi(cx), top, 0.3), rho * 0.62, (top - ys) * 0.8, 0, 0, Math.PI * 2); c.fillStyle = H.dark; c.fill(); c.globalAlpha = 1;
  c.beginPath(); c.ellipse(cx + light * rho * 0.42, lerp(hi(cx), top, 0.55), rho * 0.42, Math.max(0.1, (top - hi(cx)) * 0.42), light * -0.3, 0, Math.PI * 2); c.fillStyle = H.light; c.fill();
  for (let i = -5; i <= 5; i++) { const x = cx + (i / 5.6) * rho; curve(c, [x, hi(x)], [lerp(x, px, 0.1), lerp(hi(x), top, 0.62)], [lerp(x, px, 0.82), top], H.dark, IW * 0.55); }
  c.globalAlpha = 0.35; line(c, hiPts.map(([x, y]) => [x, y + 0.05] as Pt), H.dark, 0.11); c.globalAlpha = 1;
  // cuff: its own band, a light stripe along the upper part, darker where it goes round the head, short ribs
  path(cuffPoly); c.fillStyle = H.color; c.fill();
  c.save(); path(cuffPoly); c.clip();
  line(c, xs.map((x) => [x, lerp(low(x), hi(x), 0.7)] as Pt), H.light, 0.1);
  for (const k of [-1, 1]) { c.globalAlpha = 0.32; c.beginPath(); c.ellipse(cx + k * rho, (k < 0 ? yL : yR) + band / 2, rho * 0.3, band * 0.95, 0, 0, Math.PI * 2); c.fillStyle = H.dark; c.fill(); c.globalAlpha = 1; }
  for (let i = -11; i <= 11; i++) { const e = i / 11.6, x = cx + e * rho; line(c, [[x, low(x) + 0.03], [x + e * 0.03, hi(x) - 0.03]], H.dark, IW * 0.5); }
  c.restore();
  c.restore();
  path(whole); c.strokeStyle = ink; c.lineWidth = IW; c.lineJoin = "round"; c.stroke();
  line(c, hiPts, ink, IW * 0.85);
  line(c, xs.slice(2, -2).map((x) => [x, hi(x) - 0.07] as Pt), H.dark, IW * 0.5);
  return geo;
};

/** yaw: radians the head is turned away from the camera (+ = toward screen right, beyond 90 degrees = seen from behind).
 *  up: how far above the head the camera is, in radians (negative = the camera is below). light: -1..1, the side of the screen the room's light comes from. */
export const drawHead = (cv: HTMLCanvasElement, L: Look, f: Face, yaw: number, up: number, talk = 0, blink = false, light = -0.6) => {
  const c = cv.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(HEAD.r, 0, 0, -HEAD.r, cv.width / 2, cv.height * HEAD.cy);
  const ink = L.ink, IW = 0.042, eps = up, hm = L.hair, lash = L.eyes === "lash";
  c.lineJoin = "round"; c.lineCap = "round";
  const ay = Math.abs(wrap(yaw / D)), view = ay < 68 ? "front" : ay < 124 ? "side" : "back";
  const s = Math.sin(yaw), fyF = wrap(yaw / D) * D * 0.32, sh = Math.sin(fyF) * 0.95;                    // how far the front drawing's middle slides with the turn
  const mv = (pts: Pt[], dx: number, kx = 1): Pt[] => pts.map(([x, y]) => [x * kx + dx, y]);
  const crown: Pt[] = [[-0.5, 1.26], [-1.1, 0.92], [-1.22, 0.2], [-1.1, -0.5], [-0.6, -0.9], [0.6, -0.9], [1.12, -0.5], [1.24, 0.2], [1.12, 0.94], [0.5, 1.27]];
  // ---------------------------------------------------------------- behind the ball
  if (hm.kind === "long" && view === "front") {
    // long hair seen from the front: a mass with volume behind the top of the head (the side masses come later, in
    // front of the head's edges)
    shape(c, mv(crown, -sh * 0.45), hm.color, ink, IW, true);
  }
  // side views: kb = the side of the drawing the back of the head is on; sf = how far the hairline has slid toward the back
  const kb = s > 0 ? -1 : 1, sf = Math.cos(yaw) * 0.45;
  // "bun": short hair pulled back, with a bun on top of the head toward the back (mom). The bun and a cap that
  // shows as a rim round the top of the head go behind the ball; the hair on the forehead comes later, in front.
  const bun = (x: number, y: number, r: number) => {
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = hm.color; c.fill(); c.strokeStyle = ink; c.lineWidth = IW; c.stroke();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
    curve(c, [x - r * 0.75, y + r * 0.05], [x - r * 0.25, y + r * 0.95], [x + r * 0.6, y + r * 0.5], hm.light, IW * 1.7);
    curve(c, [x - r * 0.6, y - r * 0.45], [x + r * 0.05, y - r * 0.05], [x + r * 0.75, y - r * 0.5], hm.dark, IW * 0.7); c.restore();
  };
  const bunY = 1.1 * Math.cos(eps) + 0.14;
  if (hm.kind === "bun" && view === "front") {
    bun(-sh * 0.6, bunY, 0.46);
    c.beginPath(); c.arc(-sh * 0.25, 0.02, 1.09, -0.13 * Math.PI, 1.13 * Math.PI); c.closePath(); c.fillStyle = hm.color; c.fill(); c.strokeStyle = ink; c.lineWidth = IW; c.stroke();
  }
  if (hm.kind === "bun" && view === "side") bun(kb * (0.72 + sf * 0.2), bunY - 0.06, 0.46);
  if (hm.kind === "long" && view === "side") {
    // seen from the side the long hair hangs down her back (reference 8.5 s and 11.0 s)
    hairMass(c, (t) => [lerp(0.6, -3.05, t), kb * (lerp(0.34, 0.38, t) + sf * 0.3), kb * lerp(1.2, 1.56, Math.pow(t, 0.8))], { teeth: 4, ribbons: 4, ph: 1.1, waveFrom: -0.9, hm, ink, IW });
  }
  // ---------------------------------------------------------------- the ball, shaded on the side away from the light
  c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2);
  const g = c.createRadialGradient(light * 0.5, 0.3, 0.3, light * 0.2, 0.05, 1.22); g.addColorStop(0, L.skin); g.addColorStop(0.74, L.skin); g.addColorStop(1, "#c6c4da");
  c.fillStyle = g; c.fill(); c.strokeStyle = ink; c.lineWidth = IW; c.stroke();
  // ---------------------------------------------------------------- face layer: slides with the turn
  if (view !== "back") {
    const ek: Eyes = blink && ["open", "smug", "sad", "angry", "side"].includes(f.eyes) ? "closed" : f.eyes;
    // On the reference the features sit low: with the camera 15 to 20 degrees above the head (his usual framing) the
    // eyes are about 0.42 of a head radius below the middle and the mouth about 0.85 (25.3 s, 104.0 s, 154.5 s).
    const gap = lash ? 22 : 20, look = f.eyes === "side" ? 1 : s * 0.5, eyeLat = -7, browLat = lash ? 14 : 7;
    // In the reference's side drawings the face has not gone all the way round: one eye sits well inside the head
    // (11.0 s). So in the side view the face layer turns only 46 to 60 degrees and shows the near eye alone.
    const sideV = view === "side", sg = s < 0 ? -1 : 1, fy = sideV ? sg * lerp(48, 60, (ay - 68) / 56) * D : fyF;   // front drawing: the face slides about a third as far as the head turns
    for (const k of [-1, 1] as const) { if (sideV && k === sg) continue; onBall(c, k * gap, eyeLat, fy, eps, () => eye(c, ek, look, L.skin, lash, k)); onBall(c, k * gap, browLat, fy, eps, () => brow(c, f.eyes, k, lash)); }
    if (f.blush) for (const k of [-1, 1]) onBall(c, k * 36, -19, fy, eps, () => { for (let i = -1; i <= 1; i++) line(c, [[i * 0.07 - 0.03, -0.05], [i * 0.07 + 0.03, 0.05]], "#ff8fa3", 0.028); });
    onBall(c, -3, -40, fy, eps, () => mouth(c, talk > 0 ? TALK_SHAPES[talk % 4] : f.mouth));
    if (f.sweat) onBall(c, sideV ? -sg * 4 : 40, sideV ? 26 : 12, fy, eps, () => { c.beginPath(); c.moveTo(0, 0.17); c.quadraticCurveTo(0.14, -0.08, 0, -0.14); c.quadraticCurveTo(-0.14, -0.08, 0, 0.17); c.fillStyle = "#9bd8f8"; c.fill(); c.strokeStyle = "#3d86c9"; c.lineWidth = 0.022; c.stroke(); });
    if (f.anger) onBall(c, 40, 22, fy, eps, () => { for (const [ax, ay2] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) curve(c, [ax * 0.04, ay2 * 0.04], [ax * 0.05, ay2 * 0.13], [ax * 0.14, ay2 * 0.13], "#e23b3b", 0.05); });
    if (f.tears) for (const k of [-1, 1]) onBall(c, k * gap, -20, fy, eps, () => { c.beginPath(); c.ellipse(0, 0, 0.05, 0.1, 0, 0, Math.PI * 2); c.fillStyle = "#9bd8f8"; c.fill(); });
    if (f.gloom) onBall(c, 30, 30, fy, eps, () => { for (let i = 0; i < 4; i++) line(c, [[i * 0.09 - 0.14, 0.09], [i * 0.09 - 0.14, -0.09]], "#8a8fb0", 0.022); });
  }
  // ---------------------------------------------------------------- hair in front
  let hatDone = false;
  const drop = -Math.sin(eps) * 0.5;                          // seen from above, what sits on the forehead moves down the drawing
  if (view === "front" && hm.kind === "spiky") {
    // The reference boy's hair is one fixed drawing; it was traced on a grid centred on the head from 25.3 s and
    // 104.0 s (work/style7). All points below are in head radii as that drawing shows them, camera about 17 degrees
    // above; dUp moves them when the camera is higher or lower. From back to front:
    //   * at each side three pointed locks sticking out from under the end of the hat (see below);
    //   * a darker strip of hair across the forehead with a V between the brows;
    //   * the hat; and over the hat's brim the big forehead lock, a lens with a pointed corner at each end.
    const dUp = -(Math.sin(eps) - Math.sin(0.3)) * 0.5;
    const D2 = (p: Pt): Pt => [p[0] + sh, p[1] + dUp];
    const mid = mixHex(hm.color, hm.dark, 0.6), a = Math.min(1, Math.abs(s));
    const hg = L.hat ? beanie(c, L.hat, ink, IW, up, light, yaw, false) : null;
    for (const k of [-1, 1]) {
      // Pointed locks that come out from under the end of the hat and stick out: one outward, one down and out, one
      // down along the edge of the head. They sit at the edge of the head and outside it; they do not run in over
      // the cheek, so the face is not framed. The shape is fixed to the END OF THE HAT on its side, so wherever the
      // hat sits when the head turns, hair comes out from under it. Written for the left side with the hat's end at
      // (-1.2, 0); the side the face turns toward is smaller. Its upper inner corner reaches in under the forehead
      // lock, and the hair across the forehead runs out to the temples, so no bare patch shows between them.
      const faceSide = k * s > 0, sc = faceSide ? 1 - 0.45 * a : 1 + 0.1 * a;
      const ex = hg ? (k < 0 ? hg.x0 : hg.x1) : k * 1.2, ey = hg ? lerp((hg.yL + hg.yR) / 2, k < 0 ? hg.yL : hg.yR, 0.5) : dUp;
      const G = (x: number, y: number): Pt => [ex - (x + 1.2) * sc * k, ey + y * (faceSide ? 1 - 0.25 * a : 1)];
      const bushy = hm.tufts === "bushy";
      const side: Pt[] = bushy
        ? [G(-0.55, 0.5), G(-1.14, 0.36), G(-1.2, 0.08), G(-1.52, -0.04), G(-1.2, -0.16), G(-1.46, -0.42), G(-1.12, -0.36), G(-1.16, -0.74), G(-0.93, -0.46), G(-0.8, -0.7), G(-0.75, -0.3), G(-0.72, 0.0), G(-0.3, 0.26), G(-0.25, 0.55)]
        : [G(-0.55, 0.5), G(-1.14, 0.36), G(-1.22, 0.04), G(-1.46, -0.14), G(-1.14, -0.2), G(-1.27, -0.52), G(-0.99, -0.38), G(-0.88, -0.68), G(-0.8, -0.3), G(-0.76, 0.0), G(-0.3, 0.26), G(-0.25, 0.55)];
      shape(c, side, hm.color, null, 0);
      if (bushy) { shape(c, [G(-1.12, -0.36), G(-1.16, -0.74), G(-0.93, -0.46), G(-0.8, -0.7), G(-0.75, -0.3), G(-0.95, -0.16)], mid, null, 0); line(c, [G(-1.2, -0.16), G(-0.95, -0.16), G(-0.93, -0.46)], hm.dark, IW * 0.6); }
      else shape(c, [G(-0.99, -0.38), G(-0.88, -0.68), G(-0.8, -0.3), G(-0.9, -0.12)], mid, null, 0);
      shape(c, side, null, ink, IW);
      line(c, [G(-1.2, 0.02), G(-0.96, -0.1)], hm.dark, IW * 0.6); line(c, [G(-1.14, -0.2), G(-0.92, -0.12)], hm.dark, IW * 0.6);
    }
    shape(c, ([[-0.8, 0.5], [-0.82, 0.08], [-0.64, 0.0], [-0.46, -0.03], [-0.24, 0.06], [-0.01, -0.07], [0.13, 0.09], [0.44, 0.08], [0.62, 0.0], [0.82, 0.08], [0.8, 0.5]] as Pt[]).map(D2), hm.color, ink, IW);
    shape(c, ([[-0.24, 0.06], [-0.01, -0.07], [0.13, 0.09], [0.0, 0.18]] as Pt[]).map(D2), mid, null, 0); line(c, ([[-0.24, 0.06], [-0.01, -0.07], [0.13, 0.09]] as Pt[]).map(D2), ink, IW);
    // The hat goes on now, and the big lock is drawn over its brim: its upper edge follows the rim a little above
    // it, which is what makes the hat sit on the head instead of floating over it.
    const rim = L.hat ? beanie(c, L.hat, ink, IW, up, light, yaw) : null; hatDone = !!rim;
    const xl = -0.72 + sh, xr = 0.62 + sh, rimAt = (x: number) => (rim ? rim.low(x) + 0.05 : 0.6 + dUp + 0.07 * (1 - ((x - sh) / 0.75) ** 2));
    const under: Pt[] = ([[0.58, 0.45], [0.5, 0.3], [0.45, 0.22], [0.29, 0.17], [0.03, 0.14], [-0.24, 0.17], [-0.46, 0.25], [-0.61, 0.37], [-0.69, 0.49]] as Pt[]).map(D2);
    const tongue = () => {
      c.beginPath(); c.moveTo(xl, rimAt(xl) - 0.03);
      for (let i = 1; i < 12; i++) { const x = lerp(xl, xr, i / 12); c.lineTo(x, rimAt(x)); }
      c.lineTo(xr, rimAt(xr) - 0.03);
      for (let i = 0; i < under.length - 1; i++) { const p = under[i], q = under[i + 1]; c.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }
      c.closePath();
    };
    tongue(); c.fillStyle = hm.color; c.fill(); c.strokeStyle = ink; c.lineWidth = IW; c.lineJoin = "round"; c.stroke();
    c.save(); tongue(); c.clip();
    for (const [p0, p1] of [[[-0.5, 0.5], [0.1, 0.3]], [[0.44, 0.54], [0.2, 0.3]]] as Pt[][]) line(c, [D2(p0), D2(p1)], hm.dark, IW * 0.7);
    curve(c, D2([-0.66, 0.52]), D2([-0.2, 0.6]), D2([0.24, 0.52]), hm.light, IW * 1.5);
    c.restore();
  } else if (view === "front" && hm.kind === "long") {
    // the reference girl: hair swept across the top of the forehead from a side parting, a band over it, a lock
    // down the side of the face that hooks in at the jaw
    // First the long hair down each side: one broad wavy mass that covers the edge of the head, frames the face and
    // falls in front of the shoulders, the chest left open between the two (20.0 s, 29.5 s). The side the head has
    // turned away from covers more of the head.
    for (const k of [-1, 1]) {
      const shf = k * s < 0 ? s * 0.5 : s * 0.08;
      hairMass(c, (t) => {
        const y = lerp(0.75, -3.0, t), inn = y >= 0 ? lerp(0.9, 0.82, y / 0.75) : y > -0.9 ? lerp(0.9, 0.6, -y / 0.9) : lerp(0.6, 0.5, (-y - 0.9) / 2.1);
        return [y, k * inn + shf, k * (1.08 + 0.14 * Math.min(1, t * 6) + 0.36 * Math.sin(Math.PI * Math.pow(t, 0.8))) - sh * 0.3];
      }, { teeth: 3, ribbons: 3, ph: k * 1.7 + 0.6, waveFrom: 0.1, hm, ink, IW });
    }
    // the hair on the forehead: parted off-centre, sweeping down to each temple, where it runs into the side masses
    const bx = sh * 0.35, by = drop * 0.5, T2 = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x + bx, y + by]);
    const capTop = T2([[-1.16, 0.45], [-1.12, 0.95], [-0.6, 1.27], [0.3, 1.29], [1.08, 0.95], [1.18, 0.38]]);
    const hairline = T2([[1.0, 0.08], [0.72, 0.44], [0.25, 0.7], [-0.3, 0.86], [-0.62, 0.68], [-0.94, 0.28]]);
    shape(c, [...capTop, ...hairline], hm.color, null, 0, true); shape(c, [...capTop, ...hairline], hm.color, null, 0);
    sline(c, hairline, ink, IW); sline(c, capTop, ink, IW);
    // the band: a thin light arc lying on the hair, well inside its outline
    curve(c, [-1.0 + bx, 0.66 + by], [-0.1 + bx, 1.44 + by], [0.98 + bx, 0.72 + by], ink, IW * 2.0);
    curve(c, [-1.0 + bx, 0.66 + by], [-0.1 + bx, 1.44 + by], [0.98 + bx, 0.72 + by], hm.light, IW * 1.0);
    curve(c, [-0.3 + bx, 0.86 + by], [0.2 + bx, 0.92 + by], [0.8 + bx, 0.56 + by], hm.dark, IW * 0.6);
    curve(c, [-0.3 + bx, 0.86 + by], [-0.6 + bx, 0.84 + by], [-0.9 + bx, 0.5 + by], hm.dark, IW * 0.6);
  } else if (view === "back" && hm.kind === "long") {
    // from behind, the reference's girl is one bell of hair from the crown to the waist: wavy sides, a ragged lower
    // edge, lighter bands and darker strands running down from the crown
    // The bell is shifted toward the back of the head, so the white of the face peeks out on the other side.
    const dx = -s * 0.45, R = 1.12, hb = 1.42;
    hairMass(c, (t) => {
      if (t < 0.2) { const th = ((t / 0.2) * Math.PI) / 2; return [R * Math.cos(th), dx - R * Math.sin(th), dx + R * Math.sin(th)]; }
      const v = (t - 0.2) / 0.8, W = lerp(R, hb, Math.pow(v, 0.8)); return [lerp(0, -3.05, v), dx - W, dx + W];
    }, { teeth: 6, ribbons: 6, ph: 0.8, waveFrom: -0.1, hm, ink, IW, glow: [dx, -0.1, 0.72] });
  } else if (view === "side" && hm.kind === "long") {
    // the reference girl from the side (8.5 s, 11.0 s): the hair has volume over the top and the back of the head,
    // the hairline sweeps down in front of the ear, a band runs over the head, a wavy lock hangs in front of the shoulder
    const P = (x: number, y: number): Pt => [kb * x, y];
    hairMass(c, (t) => { const cx = lerp(0.42, -0.1, t) + sf * 0.7, hw = 0.3 * Math.min(1, 0.15 + t * 4) * (1 - 0.5 * t * t * t); return [lerp(0.1, -2.1, t), kb * (cx - hw), kb * (cx + hw)]; }, { teeth: 1, ribbons: 1, ph: 2.3, waveFrom: -0.5, amp: 0.13, hm, ink, IW });
    const outer: Pt[] = [P(-0.5 + sf, 0.92), P(-0.2, 1.16), P(0.4, 1.2), P(0.95, 0.95), P(1.22, 0.4), P(1.29, -0.2), P(1.34, -0.85)];
    const inner: Pt[] = [P(0.62 + sf * 0.6, -0.9), P(0.44 + sf, -0.4), P(0.3 + sf, 0.05), P(0.1 + sf, 0.42), P(-0.25 + sf, 0.68)];
    shape(c, [...outer, ...inner], hm.color, null, 0, true); shape(c, [...outer, ...inner], hm.color, null, 0);
    c.save(); shape(c, [...outer, ...inner], null, null, 0); c.clip();
    sline(c, [P(0.25, 1.15), P(0.9, 0.75), P(0.98, 0.1), P(0.9, -0.7)], hm.light, IW * 3.2);
    sline(c, [P(-0.05, 1.15), P(0.62, 0.85), P(0.74, 0.2), P(0.7, -0.6)], mixHex(hm.color, hm.dark, 0.55), IW * 2.2);
    sline(c, [P(0.5, 1.18), P(1.08, 0.7), P(1.12, 0.0), P(1.05, -0.7)], hm.dark, IW * 0.55);
    c.restore();
    const band: Pt[] = [P(-0.34 + sf, 1.02), P(0.36 + sf * 0.7, 0.84), P(0.66 + sf * 0.6, 0.25), P(0.68 + sf * 0.5, -0.3)];
    sline(c, band, ink, IW * 2.6); sline(c, band, hm.light, IW * 1.5);
    sline(c, outer, ink, IW); sline(c, [outer[0], ...inner.slice().reverse()], ink, IW);
  } else if (hm.kind === "bun" && view === "front") {
    // short hair from the front: swept across the forehead from a side parting and tucked back at the temples; it
    // ends at the ears, so the face and the neck stay open (that is what tells her from the long-haired girl)
    const bx = sh * 0.35, by = drop * 0.5, T2 = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [x + bx, y + by]);
    for (const k of [-1, 1]) shape(c, T2([[k * 1.1, 0.5], [k * 1.15, 0.0], [k * 1.04, -0.36], [k * 0.9, -0.42], [k * 0.86, -0.1], [k * 0.9, 0.3]]), hm.color, ink, IW, true);
    const capTop = T2([[-1.14, 0.42], [-1.1, 0.95], [-0.6, 1.25], [0.3, 1.27], [1.06, 0.95], [1.16, 0.36]]);
    const hairline = T2([[0.98, 0.1], [0.72, 0.5], [0.25, 0.76], [-0.3, 0.9], [-0.62, 0.7], [-0.92, 0.3]]);
    shape(c, [...capTop, ...hairline], hm.color, null, 0, true); shape(c, [...capTop, ...hairline], hm.color, null, 0);
    sline(c, hairline, ink, IW); sline(c, capTop, ink, IW);
    curve(c, [-0.3 + bx, 0.9 + by], [0.25 + bx, 0.98 + by], [0.82 + bx, 0.6 + by], hm.dark, IW * 0.6);
    curve(c, [-0.3 + bx, 0.9 + by], [-0.6 + bx, 0.88 + by], [-0.9 + bx, 0.52 + by], hm.dark, IW * 0.6);
    curve(c, [-0.75 + bx, 0.86 + by], [-0.2 + bx, 1.2 + by], [0.5 + bx, 1.08 + by], hm.light, IW * 1.3);
  } else if (hm.kind === "bun" && view === "side") {
    // from the side: a cap over the top and the back of the head that stops at the nape, the bun above it
    const P = (x: number, y: number): Pt => [kb * x, y];
    const outer: Pt[] = [P(-0.5 + sf, 0.92), P(-0.2, 1.14), P(0.4, 1.18), P(0.93, 0.93), P(1.14, 0.4), P(1.1, -0.15), P(0.86, -0.52)];
    const inner: Pt[] = [P(0.5 + sf * 0.6, -0.5), P(0.4 + sf, -0.1), P(0.3 + sf, 0.08), P(0.1 + sf, 0.44), P(-0.25 + sf, 0.7)];
    shape(c, [...outer, ...inner], hm.color, null, 0, true); shape(c, [...outer, ...inner], hm.color, null, 0);
    c.save(); shape(c, [...outer, ...inner], null, null, 0); c.clip();
    sline(c, [P(-0.1, 1.0), P(0.45, 1.0), P(0.85, 0.7)], hm.light, IW * 2.4);
    sline(c, [P(0.2 + sf, 0.4), P(0.62, 0.55), P(0.9, 0.8)], hm.dark, IW * 0.6); sline(c, [P(0.42 + sf, -0.2), P(0.75, 0.1), P(0.98, 0.5)], hm.dark, IW * 0.6);
    c.restore();
    sline(c, outer, ink, IW); sline(c, [outer[0], ...inner.slice().reverse(), outer[outer.length - 1]], ink, IW);
  } else if (hm.kind === "bun") {
    // from behind: the whole head is hair down to the nape, the bun sits on it high up
    const dx = -s * 0.3;
    c.beginPath(); c.arc(dx * 0.4, 0.02, 1.09, -0.24 * Math.PI, 1.24 * Math.PI); c.quadraticCurveTo(dx * 0.4, -0.95, dx * 0.4 + 1.09 * Math.cos(-0.24 * Math.PI), 0.02 + 1.09 * Math.sin(-0.24 * Math.PI)); c.closePath();
    c.fillStyle = hm.color; c.fill(); c.strokeStyle = ink; c.lineWidth = IW; c.stroke();
    for (const k of [-1, 0, 1]) curve(c, [dx + k * 0.3, 0.6], [dx * 0.4 + k * 0.75, 0.1], [dx * 0.4 + k * 0.7, -0.5], k ? hm.dark : hm.light, IW * (k ? 0.6 : 1.3));
    bun(dx, bunY - 0.22, 0.46);
  } else if (view === "side" && hm.kind === "spiky") {
    // the reference boy from the side (11.0 s): a solid mass of hair under the hat, big pointed locks standing out
    // low at the back, a lock down in front of the ear and a broad lock from under the hat toward the face
    const P = (x: number, y: number): Pt => [kb * x, y + drop * 0.4];
    const mid = mixHex(hm.color, hm.dark, 0.6);
    leaf(c, P(0.72, 0.1), P(1.0, -0.36), P(1.36, -0.22), hm.color, ink, IW, 0.3);
    leaf(c, P(0.95, -0.14), P(0.6, -0.5), P(1.16, -0.62), mid, ink, IW, 0.3);
    shape(c, [P(-0.42 + sf, 0.7), P(1.12, 0.4), P(1.14, -0.1), P(0.9, -0.45), P(0.48, -0.5), P(0.22 + sf * 0.6, -0.25), P(0.0 + sf, 0.1), P(-0.4 + sf, 0.3)], hm.color, ink, IW);
    line(c, [P(0.42, 0.5), P(0.55, -0.35)], hm.dark, IW * 0.6); line(c, [P(0.8, 0.4), P(0.9, -0.3)], hm.dark, IW * 0.6);
    leaf(c, P(0.0 + sf, 0.14), P(0.42 + sf * 0.6, -0.16), P(0.16 + sf * 0.8, -0.5), mid, ink, IW, 0.2);
    if (L.hat) { beanie(c, L.hat, ink, IW, up, light, yaw); hatDone = true; }   // the front lock goes over the brim
    leaf(c, P(-0.55 + sf, 0.5), P(0.14 + sf, 0.34), P(-0.68 + sf, -0.1), hm.color, ink, IW, 0.26);
    line(c, [P(-0.26 + sf, 0.48), P(-0.5 + sf, 0.1)], hm.dark, IW * 0.6);
  } else {
    // the boy from behind: the hair as a band round the ball with big teeth along its lower edge
    hairBand(c, L, yaw, eps, L.hat ? 66 : 89.5, IW);
    for (const [lon, lat, len, w] of [[76, 14, 0.42, 13], [-76, 14, 0.42, 13], [100, 0, 0.34, 11], [-100, 0, 0.34, 11]]) {
      if (view === "back" || proj(lon, lat, yaw, eps)[2] < 0.6) continue;   // from behind nothing sticks out (reference 40.0 s)
      const a = proj(lon - w, lat + 9, yaw, eps, 1.08), b = proj(lon + w, lat - 9, yaw, eps, 1.08), t = proj(lon, lat - 12, yaw, eps, 1.08 + len);
      leaf(c, [a[0], a[1]], [b[0], b[1]], [t[0], t[1]], hm.color, ink, IW, 0.3);
    }
  }
  if (L.hat && !hatDone) beanie(c, L.hat, ink, IW, up, light, yaw);
};

// =================================================================================================== body
export const BODY = { pxPerM: 620, w: 900, h: 1180, footY: 50 };
export const SHINS = { w: 320, h: 380, footY: 24, len: 0.5 };          // the card with a seated character's shins and shoes
export const NECK_Y = 1.165, HEAD_CY = NECK_Y + HEAD_R * 0.9, HIP_Y = 0.62, SHOULDER_Y = 1.15;   // the ball almost rests on the collar
const INK = 0.0062;
const rr = (c: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r);
  c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
};
const inkFill = (c: Ctx, fill: string | CanvasGradient, ink: string, w = INK) => { c.fillStyle = fill; c.fill(); c.strokeStyle = ink; c.lineWidth = w; c.lineJoin = "round"; c.stroke(); };
/** a tube with the reference's drawn shading: the darker colour all over, a lighter panel inset toward the light */
const tube = (c: Ctx, pts: Pt[], w0: number, w1: number, dark: string, light: string, ink: string, lit: number) => {
  // w0 at the first point, w1 at the last: the reference's sleeves are narrower at the shoulder than at the cuff
  const ws = pts.map((_, i) => lerp(w0, w1, i / (pts.length - 1)));
  const body = (add: number, k: number, ox: number, oy: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n, ra = (ws[i] * k) / 2 + add, rb = (ws[i + 1] * k) / 2 + add;
      c.beginPath(); c.moveTo(a[0] + nx * ra + ox, a[1] + ny * ra + oy); c.lineTo(b[0] + nx * rb + ox, b[1] + ny * rb + oy); c.lineTo(b[0] - nx * rb + ox, b[1] - ny * rb + oy); c.lineTo(a[0] - nx * ra + ox, a[1] - ny * ra + oy); c.closePath(); c.fill();
    }
    pts.forEach((p, i) => { c.beginPath(); c.arc(p[0] + ox, p[1] + oy, (ws[i] * k) / 2 + add, 0, Math.PI * 2); c.fill(); });
  };
  c.fillStyle = ink; body(INK, 1, 0, 0);
  c.fillStyle = dark; body(0, 1, 0, 0);
  c.fillStyle = light; body(0, 0.66, lit * w0 * 0.12, w0 * 0.07);
};
const armPts = (out: number, sx: number, sy: number, a: Arm): Pt[] => {
  const A = a[0] * D, B = (a[0] + a[1]) * D, U = 0.26, F = 0.24;
  const ex = sx + out * Math.sin(A) * U, ey = sy - Math.cos(A) * U;
  return [[sx, sy], [ex, ey], [ex + out * Math.sin(B) * F, ey - Math.cos(B) * F]];
};

/** yaw: radians the body is turned away from the camera (+ = toward screen right). layer "front" draws only the arms that go over the head.
 *  Sizes from the reference (head radius 0.15 m): torso 0.29 wide at the hem and 0.21 at the shoulders, sleeves 0.086 thick
 *  at the shoulder and 0.106 at the cuff, shoulder roots at +-0.125 (2.2 head radii across the shoulders, 2.8 across the hands), legs 0.134 wide, hem 0.62, shoulders 1.15. */
/** the shins and shoes of someone sitting, seen from the front: two legs from the knee (rounded) down to the floor */
export const drawShins = (cv: HTMLCanvasElement, L: Look, yaw: number, light = -0.6) => {
  const c = cv.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(BODY.pxPerM, 0, 0, -BODY.pxPerM, cv.width / 2, cv.height - SHINS.footY);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), sw = 0.122, H = SHINS.len;
  for (const x0 of sy > 0 ? [-0.078, 0.078] : [0.078, -0.078]) {
    const x = x0 * cy, fx = x + sy * 0.045;
    c.beginPath(); c.ellipse(fx + Math.sign(x0) * 0.012 * Math.abs(cy) + sy * 0.03, 0.034, 0.068 + 0.03 * Math.abs(sy), 0.036, 0, 0, Math.PI * 2); inkFill(c, L.shoes.color, L.ink);
    for (const o of [-0.016, 0.016]) line(c, [[fx + sy * 0.03 + o - 0.01, 0.014], [fx + sy * 0.03 + o + 0.014, 0.05]], L.shoes.accent, 0.011);
    rr(c, x - sw / 2, 0.055, sw, H - 0.055, 0.05); inkFill(c, L.legs.color, L.ink);
    c.save(); rr(c, x - sw / 2, 0.055, sw, H - 0.055, 0.05); c.clip(); c.fillStyle = L.legs.light; c.fillRect(x - sw / 2 + (light < 0 ? 0.012 : sw * 0.32), 0.08, sw * 0.56, H); c.restore();
  }
};

export const drawBody = (cv: HTMLCanvasElement, L: Look, pose: Pose, yaw: number, light = -0.6, layer: "body" | "front" = "body") => {
  const c = cv.getContext("2d")!;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(BODY.pxPerM, 0, 0, -BODY.pxPerM, cv.width / 2, cv.height - BODY.footY);
  const ink = L.ink, cy = Math.cos(yaw), sy = Math.sin(yaw), back = cy < -0.15, lit = light;
  const halfW = 0.145 * Math.abs(cy) + 0.105 * Math.abs(sy);
  const X = (x: number, z = 0) => x * cy + z * sy;
  const hipY = HIP_Y, shY = SHOULDER_Y, top = L.top;
  if (layer === "body") {
    // ---- trousers: two wide straight legs that together are as wide as the torso; small shoes
    const lw = 0.134, legs: number[] = [X(-0.07), X(0.07)];
    if (pose.sit !== undefined) {
      // seated: no legs here; a short dark band under the hem where the thighs begin
      rr(c, -halfW + 0.012, hipY - 0.05, halfW * 2 - 0.024, 0.09, 0.03); inkFill(c, L.legs.color, ink);
    } else
    for (const x of sy > 0 ? legs : [...legs].reverse()) {
      const fx = x + sy * 0.045;
      c.beginPath(); c.ellipse(fx + Math.sign(x || 1) * 0.012 * Math.abs(cy) + sy * 0.03, 0.034, 0.068 + 0.03 * Math.abs(sy), 0.036, 0, 0, Math.PI * 2); inkFill(c, L.shoes.color, ink);
      for (const o of [-0.016, 0.016]) line(c, [[fx + sy * 0.03 + o - 0.01, 0.014], [fx + sy * 0.03 + o + 0.014, 0.05]], L.shoes.accent, 0.011);
      rr(c, x - lw / 2, 0.055, lw, hipY - 0.03, 0.018); inkFill(c, L.legs.color, ink);
      c.save(); rr(c, x - lw / 2, 0.055, lw, hipY - 0.03, 0.018); c.clip(); c.fillStyle = L.legs.light; c.fillRect(x - lw / 2 + (lit < 0 ? 0.012 : lw * 0.32), 0.08, lw * 0.56, hipY); c.restore();
    }
  }
  c.save(); c.translate(0, hipY); c.rotate(-((pose.lean ?? 0) * D)); c.translate(0, -hipY);
  // ---- arms: thick, with round shoulder caps tucked in beside the collar. They overlap the sides of the torso, so no
  //      square shoulder shows between the neck and the arm, and they hang a few degrees outward (reference 154.5 s:
  //      2.4 head radii across the shoulders, 2.8 across the hands)
  const arms = ([["L", 0.125, pose.armL, pose.holdL, pose.frontL], ["R", -0.125, pose.armR, pose.holdR, pose.frontR]] as const).map(([id, sx, a, hold, front]) => {
    const x = X(sx), depth = -sx * sy;
    const out = Math.abs(cy) > 0.35 ? Math.sign(sx * cy) : Math.sign(sy) || 1;
    return { id, x, depth, out, pts: armPts(out, x, shY - 0.052, a as Arm), hold: hold ?? null, front: !!front && !back, raise: (a as Arm)[0] };
  });
  const drawArm = (a: (typeof arms)[number]) => {
    tube(c, a.pts, 0.086, 0.106, top.dark, top.color, ink, lit);
    const h = a.pts[2], dx = h[0] - a.pts[1][0], dy = h[1] - a.pts[1][1], n = Math.hypot(dx, dy) || 1;
    const hx = h[0] + (dx / n) * 0.03, hy = h[1] + (dy / n) * 0.03;
    // the cuff: a short line across the sleeve near the wrist
    const cx0 = h[0] - (dx / n) * 0.035, cy0 = h[1] - (dy / n) * 0.035; line(c, [[cx0 - (dy / n) * 0.05, cy0 + (dx / n) * 0.05], [cx0 + (dy / n) * 0.05, cy0 - (dx / n) * 0.05]], ink, INK * 0.7);
    if (a.hold === "phone" && !back) { c.save(); c.translate(hx + a.out * -0.015, hy + 0.035); c.rotate(a.out * 0.25); rr(c, -0.03, -0.02, 0.06, 0.115, 0.012); inkFill(c, "#58b7ee", ink, INK * 0.8); c.restore(); }
    if (a.hold === "cup" && !back) { rr(c, hx - 0.03, hy - 0.01, 0.06, 0.08, 0.01); inkFill(c, "#e9462f", ink, INK * 0.8); }
    // an open notebook held up to read (we see its cover), the same notebook shut, a toy dinosaur, a game controller
    if (a.hold === "book" && !back) { c.save(); c.translate(hx - a.out * 0.02, hy + 0.06); c.rotate(a.out * -0.1); rr(c, -0.1, -0.065, 0.2, 0.13, 0.01); inkFill(c, "#3a6fb5", ink, INK * 0.8); line(c, [[0, -0.065], [0, 0.065]], ink, INK * 0.7); rr(c, 0.02, 0.0, 0.06, 0.035, 0.006); c.fillStyle = "#f4f1ea"; c.fill(); c.restore(); }
    if (a.hold === "bookShut" && !back) { c.save(); c.translate(hx, hy + 0.03); c.rotate(a.out * 0.15); rr(c, -0.055, -0.07, 0.11, 0.14, 0.01); inkFill(c, "#3a6fb5", ink, INK * 0.8); rr(c, -0.03, 0.01, 0.06, 0.035, 0.006); c.fillStyle = "#f4f1ea"; c.fill(); c.restore(); }
    if (a.hold === "rex" && !back) { c.save(); c.translate(hx, hy + 0.075);
      shape(c, [[-0.02, -0.03], [-0.085, -0.045], [-0.03, 0.0]], "#2f8a47", ink, INK * 0.8);                       // tail
      c.beginPath(); c.ellipse(0, -0.005, 0.042, 0.052, 0, 0, Math.PI * 2); inkFill(c, "#45b060", ink, INK * 0.8);   // body
      c.beginPath(); c.ellipse(0.02, 0.07, 0.04, 0.033, 0.15, 0, Math.PI * 2); inkFill(c, "#45b060", ink, INK * 0.8); // head
      c.beginPath(); c.arc(0.03, 0.078, 0.007, 0, Math.PI * 2); c.fillStyle = ink; c.fill();
      for (const s of [-1, 1]) shape(c, [[0.0, 0.03], [s * 0.03, 0.045], [s * 0.03, 0.015]], "#e2382d", ink, INK * 0.6); // bow tie
      c.restore(); }
    if (a.hold === "pad" && !back) { c.save(); c.translate(hx - a.out * 0.06, hy + 0.01); rr(c, -0.08, -0.03, 0.16, 0.065, 0.028); inkFill(c, "#3b3f4f", ink, INK * 0.8); for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 0.045, 0.004, 0.012, 0, Math.PI * 2); c.fillStyle = s < 0 ? "#f4f1ea" : "#e2382d"; c.fill(); } c.restore(); }
    // the hand: a white ball with a thumb on the outer side and two short finger lines
    c.beginPath(); c.arc(hx + a.out * 0.033, hy + 0.012, 0.017, 0, Math.PI * 2); inkFill(c, L.skin, ink, INK * 0.8);
    c.beginPath(); c.arc(hx, hy, 0.047, 0, Math.PI * 2); inkFill(c, L.skin, ink);
    for (const o of [-0.012, 0.01]) line(c, [[hx + o, hy - 0.043], [hx + o * 1.1, hy - 0.026]], ink, INK * 0.6);
  };
  if (layer === "front") { for (const a of arms) if (a.front) drawArm(a); c.restore(); return; }
  // the arm on the far side: drawn behind the torso, and left out when the body is seen from the side and the arm just
  // hangs, because the body hides it (reference 8.5 s, 11.0 s: one arm shows)
  // (an arm that holds something is never hidden or put behind the body: the thing in the hand has to show)
  for (const a of arms) if (!a.front && !a.hold && a.depth < -0.03 && !(Math.abs(cy) < 0.5 && a.raise < 35)) drawArm(a);
  // ---- neck: a white stub, rounded where it sits in the collar
  rr(c, -0.03 + sy * 0.008, shY - 0.045, 0.06, NECK_Y - shY + 0.1, 0.03); inkFill(c, L.skin, ink);
  // ---- torso: a tall narrow block; the darker colour all over, a lighter panel inset toward the light
  const th = shY - hipY, hT = halfW * 0.72;
  // the torso tapers: narrower across the shoulders than at the hem, with sloped, rounded shoulders
  const torso = () => { c.beginPath(); c.moveTo(-halfW + 0.03, hipY); c.lineTo(halfW - 0.03, hipY); c.quadraticCurveTo(halfW, hipY, halfW, hipY + 0.03); c.lineTo(hT, shY - 0.07); c.quadraticCurveTo(hT, shY, hT - 0.07, shY); c.lineTo(-hT + 0.07, shY); c.quadraticCurveTo(-hT, shY, -hT, shY - 0.07); c.lineTo(-halfW, hipY + 0.03); c.quadraticCurveTo(-halfW, hipY, -halfW + 0.03, hipY); c.closePath(); };
  torso(); inkFill(c, top.dark, ink);
  c.save(); torso(); c.clip();
  rr(c, -halfW + (lit < 0 ? 0.014 : halfW * 0.42), hipY + 0.03, halfW * 1.56, th, 0.03); c.fillStyle = top.color; c.fill(); c.restore();
  torso(); c.strokeStyle = ink; c.lineWidth = INK; c.stroke();
  const fx = X(0, 0.105) * 0.85;
  if (cy > 0.15) {
    const q = Math.max(0.3, cy);
    c.save(); c.translate(fx, 0); c.scale(q, 1);
    // kangaroo pocket: slanted top corners, straight sides
    shape(c, [[-0.078, hipY + 0.24], [0.078, hipY + 0.24], [0.098, hipY + 0.175], [0.098, hipY + 0.07], [-0.098, hipY + 0.07], [-0.098, hipY + 0.175]], top.color, ink, INK * 0.85);
    // the hood's rim: a low V hugging the neck, lighter than the body
    for (const k of [-1, 1]) shape(c, [[k * 0.028, shY + 0.02], [k * 0.094, shY + 0.008], [k * 0.08, shY - 0.03], [k * 0.04, shY - 0.052]], top.light, ink, INK * 0.85);
    // strings with a small tip
    for (const k of [-1, 1]) { line(c, [[k * 0.03, shY - 0.045], [k * 0.036, shY - 0.175]], ink, 0.02); line(c, [[k * 0.03, shY - 0.045], [k * 0.036, shY - 0.175]], top.trim ?? "#f4f1ea", 0.011); line(c, [[k * 0.036, shY - 0.165], [k * 0.036, shY - 0.18]], ink, 0.024); line(c, [[k * 0.036, shY - 0.165], [k * 0.036, shY - 0.18]], top.trim ?? "#f4f1ea", 0.015); }
    c.restore();
  }
  if (cy < 0.5) {
    // the hood hanging behind the neck: a point down the back, seen from the back and from the side
    const bx = X(0, -0.105) * 0.8, hw = 0.125 * Math.abs(Math.min(0, cy)) + 0.05 * Math.abs(sy) + 0.012, dropH = cy < 0 ? 0.19 : 0.12;
    shape(c, [[bx - hw, shY + 0.02], [bx + hw, shY + 0.02], [bx + hw * 0.2, shY - dropH], [bx - hw * 0.2, shY - dropH]], top.light, ink, INK * 0.85);
  }
  for (const a of arms) if (!a.front && (a.depth >= -0.03 || a.hold)) drawArm(a);
  c.restore();
};
