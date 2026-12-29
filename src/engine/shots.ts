// Camera framings by name, computed from where the characters stand, so a shot list can say "close-up of olive from
// her front-left" instead of typing coordinates. Angles in degrees: az 0 = camera on the +Z side of the subject,
// 90 = on the +X side; el = how far above eye level the camera is. The reference's camera nearly always looks down
// on the head by 15 to 20 degrees, which is what puts the face low on the head; the defaults below do the same.
import { Cam, V3 } from "./Film";
import { HEAD_CY } from "./paper";

// The reference's camera keeps moving: a slow push in and a gentle sweep round the subject (`orbit`, degrees a second).
// The framings below carry it; the episode centres each sweep and caps it.
const rad = Math.PI / 180;
export const headOf = (pos: V3, scale = 1): V3 => [pos[0], pos[1] + HEAD_CY * scale, pos[2]];
const orbit = (c: V3, d: number, az: number, el: number): V3 => [c[0] + d * Math.sin(az * rad) * Math.cos(el * rad), c[1] + d * Math.sin(el * rad), c[2] + d * Math.cos(az * rad) * Math.cos(el * rad)];
const mid = (a: V3, b: V3, u = 0.5): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];

/** close-up: head and shoulders. The look point sits below the head so the face stays clear of the caption. */
export const closeUp = (pos: V3, az: number, o: Partial<Cam> & { el?: number; d?: number; id?: string } = {}): Cam => {
  const h = headOf(pos), look: V3 = [h[0], h[1] - 0.12, h[2]];
  return { pos: orbit(look, o.d ?? 1.5, az, o.el ?? 16), look, fov: 24, roll: 2.5, push: 0.1, orbit: 2, blur: 1.25, focus: o.id ?? h, ...o };
};
/** extreme close-up: the face fills the frame (shock, tears) */
export const faceUp = (pos: V3, az: number, o: Partial<Cam> & { el?: number; d?: number; id?: string } = {}): Cam => {
  const h = headOf(pos), look: V3 = [h[0], h[1] - 0.06, h[2]];
  return { pos: orbit(look, o.d ?? 1.3, az, o.el ?? 15), look, fov: 23, roll: -3.5, push: 0.14, orbit: 1.5, blur: 1.4, shake: 1.5, focus: o.id ?? h, ...o };
};
/** medium shot: from the knees up */
export const medium = (pos: V3, az: number, o: Partial<Cam> & { el?: number; d?: number; id?: string } = {}): Cam => {
  const look: V3 = [pos[0], pos[1] + 1.02, pos[2]];
  return { pos: orbit(look, o.d ?? 2.3, az, o.el ?? 12), look, fov: 32, roll: 3, push: 0.1, orbit: 3.5, blur: 0.9, focus: o.id ?? headOf(pos), ...o };
};
/** two-shot: both in frame, camera on the given side of the line between them */
export const twoShot = (a: V3, b: V3, az: number, o: Partial<Cam> & { el?: number; d?: number; id?: string } = {}): Cam => {
  const m = mid(a, b), look: V3 = [m[0], m[1] + 1.0, m[2]];
  const span = Math.hypot(a[0] - b[0], a[2] - b[2]);
  return { pos: orbit(look, o.d ?? 2.6 + span * 0.9, az, o.el ?? 8), look, fov: 38, roll: -3, push: 0.14, orbit: 4.5, blur: 0.5, focus: o.id ?? headOf(a), ...o };
};
/** over the shoulder of `near`, looking at `far` */
export const overShoulder = (near: V3, far: V3, side: 1 | -1 = 1, o: Partial<Cam> & { id?: string } = {}): Cam => {
  const dx = near[0] - far[0], dz = near[2] - far[2], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const h = headOf(near), look = headOf(far);
  return { pos: [h[0] + ux * 0.75 + -uz * 0.34 * side, h[1] + 0.08, h[2] + uz * 0.75 + ux * 0.34 * side], look: [look[0], look[1] - 0.1, look[2]], fov: 30, roll: 2, push: 0.06, blur: 1.2, focus: o.id ?? look, ...o };
};
/** high angle, looking down into the room */
export const high = (a: V3, b: V3, az: number, o: Partial<Cam> & { el?: number; d?: number; id?: string } = {}): Cam => {
  const m = mid(a, b), look: V3 = [m[0], m[1] + 0.75, m[2]];
  return { pos: orbit(look, o.d ?? 2.9, az, o.el ?? 52), look, fov: 44, roll: 9, push: 0.1, orbit: 5, blur: 0.45, focus: o.id ?? headOf(b), ...o };
};
/** low angle, looking up at someone (the rival's entrance) */
export const low = (pos: V3, az: number, o: Partial<Cam> & { d?: number; id?: string } = {}): Cam => {
  const h = headOf(pos), look: V3 = [h[0], h[1] - 0.25, h[2]];
  return { pos: orbit(look, o.d ?? 1.9, az, -24), look, fov: 36, roll: -5, push: 0.12, orbit: 4, blur: 0.9, focus: o.id ?? h, ...o };
};
