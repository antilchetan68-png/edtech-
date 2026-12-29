// More places in the same house, built the way bedroom() is: boxes, cylinders, low-poly lumps, no model files.
//   kitchen({ morning })      afternoon in the blizzard, or the clear morning after
//   living({ light })         "day" (blizzard afternoon), "dark" (power cut: a candle and the night light), "bright" (every light on, night outside)
//   porch({ light })          outside the front door: "dawn" (dark blue, porch lamp, a car's headlights) or "day" (overcast)
// Each returns a SetBuild; `parts` holds what an episode shows, hides or changes.
import * as THREE from "three";
import { SetBuild, blob, box, cyl, dust, plankTex } from "./room";

const M = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, ...o });
const glow = (color: THREE.Color | string) => new THREE.MeshBasicMaterial({ color });
const rnd = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };
const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};

type Light = "day" | "dark" | "bright" | "morning";
type Shell = { g: THREE.Group; x0: number; x1: number; z0: number; z1: number; H: number; W: number; D: number; sun: THREE.DirectionalLight; fill: THREE.PointLight; tint: THREE.Color; update: (t: number) => void; trim: string };

/** four walls with a window in the left one, floor, ceiling, the weather outside and the room's lights */
const shell = (o: { W: number; D: number; H?: number; wallA: string; wallB: string; floor: THREE.Material; light: Light; wz?: number; ww?: number }): Shell => {
  const g = new THREE.Group(), { W, D } = o, H = o.H ?? 2.7, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2, trim = "#efe6d6";
  const L = o.light, night = L === "dark" || L === "bright", snow = L !== "morning";
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), o.floor); floor.receiveShadow = true; g.add(floor);
  box(g, W, H, 0.12, o.wallB, 0, 0, z0 - 0.06); box(g, 0.12, H, D, o.wallA, x1 + 0.06, 0, 0); box(g, W, H, 0.12, o.wallA, 0, 0, z1 + 0.06);
  const wz = o.wz ?? 0, ww = o.ww ?? 1.5, wy = 0.95, wh = 1.25;
  box(g, 0.12, wy, D, o.wallA, x0 - 0.06, 0, 0); box(g, 0.12, H - wy - wh, D, o.wallA, x0 - 0.06, wy + wh, 0);
  box(g, 0.12, wh, D / 2 + wz - ww / 2, o.wallA, x0 - 0.06, wy, z0 + (D / 2 + wz - ww / 2) / 2);
  box(g, 0.12, wh, D / 2 - wz - ww / 2, o.wallA, x0 - 0.06, wy, z1 - (D / 2 - wz - ww / 2) / 2);
  for (const [yy, hh] of [[wy, 0.06], [wy + wh - 0.06, 0.06], [wy + wh / 2 - 0.02, 0.04]]) box(g, 0.08, hh, ww, trim, x0, yy, wz);
  for (const zz of [wz - ww / 2 + 0.03, wz, wz + ww / 2 - 0.03]) box(g, 0.08, wh, 0.05, trim, x0, wy, zz);
  box(g, 0.22, 0.04, ww + 0.2, trim, x0 + 0.08, wy - 0.04, wz);
  { const cl = box(g, W + 0.2, 0.1, D + 0.2, "#d6c3a4", 0, H, 0); cl.castShadow = false; }
  box(g, W, 0.09, 0.03, trim, 0, 0, z0 + 0.015); box(g, 0.03, 0.09, D, trim, x1 - 0.015, 0, 0);
  const skyCol = L === "morning" ? new THREE.Color(2.3, 2.0, 1.6) : night ? new THREE.Color(0.07, 0.09, 0.17) : new THREE.Color(0.86, 0.93, 1.08);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateY(Math.PI / 2), glow(skyCol)); sky.position.set(x0 - 1.2, 1.6, wz); g.add(sky);
  let moveSnow: ((t: number) => void) | null = null;
  if (snow) {
    const n = 620, inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), glow(night ? new THREE.Color(0.75, 0.8, 0.95) : new THREE.Color(2.3, 2.35, 2.5)), n); inst.frustumCulled = false; g.add(inst);
    const r = rnd(43), P = Array.from({ length: n }, () => [r(), r(), r(), 0.009 + r() * 0.017, 0.7 + r() * 0.9]), ob = new THREE.Object3D();
    moveSnow = (t) => { P.forEach((p, i) => { const z = ((p[2] + t * 0.62 * p[4]) % 1) * 3.2 - 1.6, y = (((p[1] - t * 0.14 * p[4]) % 1) + 1) % 1; ob.position.set(x0 - 0.18 - p[0] * 0.95, 0.75 + y * 1.75, wz + z); ob.scale.set(p[3], p[3] * 0.8, p[3] * 3.4); ob.rotation.x = 0.22; ob.updateMatrix(); inst.setMatrixAt(i, ob.matrix); }); inst.instanceMatrix.needsUpdate = true; };
    box(g, 0.3, 0.07, ww + 0.1, night ? "#8f9ab8" : "#f4f6fb", x0 - 0.2, wy - 0.02, wz);
  }
  // lights: the weather through the window, the sky's bounce, the ceiling lamp
  const sunCol = L === "morning" ? new THREE.Color(1, 0.86, 0.66) : night ? new THREE.Color(0.45, 0.55, 0.95) : new THREE.Color(0.86, 0.92, 1.0);
  const sun = new THREE.DirectionalLight(sunCol, L === "morning" ? 4.2 : L === "day" ? 2.5 : 0.45); sun.position.set(x0 - 3.2, 3.3, wz - 1.1); sun.target.position.set(0.6, 0, 0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 12; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(L === "dark" ? new THREE.Color(0.4, 0.5, 0.9) : L === "bright" || L === "morning" ? new THREE.Color(1, 0.92, 0.8) : new THREE.Color(0.95, 0.97, 1.0), new THREE.Color(0.7, 0.5, 0.4), L === "dark" ? 0.2 : L === "bright" ? 1.0 : L === "morning" ? 0.95 : 1.2));
  const fill = new THREE.PointLight(new THREE.Color(1, 0.82, 0.62), L === "dark" ? 0 : L === "bright" ? 12 : 6.5, 9, 1.5); fill.position.set(0.2, H - 0.3, 0.3);
  fill.castShadow = L !== "dark"; fill.shadow.mapSize.set(1024, 1024); fill.shadow.bias = -0.002; fill.shadow.normalBias = 0.03; fill.shadow.radius = 5; g.add(fill);
  cyl(g, 0.22, 0.06, L === "dark" ? "#b9ad98" : M("#f6efe0", { emissive: "#f2d7a0", emissiveIntensity: L === "bright" ? 1.4 : 0.9 }), 0.2, H - 0.07, 0.3, 20, 0.16);
  const b = { x0, x1, z0, z1, h: H }, moveDust = dust(g, b, L === "dark" ? 40 : 80);
  const tint = L === "dark" ? new THREE.Color(0.46, 0.47, 0.62) : L === "bright" ? new THREE.Color(1.03, 0.99, 0.93) : L === "morning" ? new THREE.Color(1.0, 0.96, 0.9) : new THREE.Color(0.99, 0.97, 0.95);
  return { g, x0, x1, z0, z1, H, W, D, sun, fill, tint, trim, update: (t) => { moveDust(t); moveSnow?.(t); } };
};

/** the kitchen: counter and stove along the back wall, fridge on the right, a table by the window */
export const kitchen = (o: { morning?: boolean } = {}): SetBuild => {
  const tiles = new THREE.MeshStandardMaterial({ map: canvasTex(512, 512, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? "#e9dfcc" : "#cfc2a8"; c.fillRect(i * 64, j * 64, 64, 64); } }, [2.2, 1.8]), roughness: 0.6 });
  const s = shell({ W: 4.6, D: 3.6, wallA: "#d8c9a6", wallB: "#c9d2c0", floor: tiles, light: o.morning ? "morning" : "day", wz: 0.5, ww: 1.3 }), { g, x0, x1, z0, H } = s;
  const wood = "#b8763f", top = "#f0e8d8", cz = z0 + 0.32;
  // lower cabinets, worktop, stove, sink
  box(g, 3.5, 0.86, 0.6, wood, x0 + 1.85, 0, cz); box(g, 3.56, 0.05, 0.66, top, x0 + 1.85, 0.86, cz);
  for (let i = 0; i < 6; i++) { box(g, 0.5, 0.6, 0.02, "#c98850", x0 + 0.4 + i * 0.58, 0.14, cz + 0.305); blob(g, 0.022, "#f1e6c8", x0 + 0.4 + i * 0.58, 0.68, cz + 0.33, 1, false); }
  const sx = 0.35;                                                               // the stove
  box(g, 0.66, 0.02, 0.56, "#2b2b33", sx, 0.91, cz); for (const [dx, dz] of [[-0.16, -0.12], [0.16, -0.12], [-0.16, 0.13], [0.16, 0.13]]) cyl(g, 0.085, 0.012, "#4a4a55", sx + dx, 0.93, cz + dz, 14);
  box(g, 0.66, 0.5, 0.02, "#3b3f4f", sx, 0.2, cz + 0.31); box(g, 0.5, 0.26, 0.012, "#1c2030", sx, 0.34, cz + 0.322);
  const pan = new THREE.Group(); pan.position.set(sx - 0.16, 0.945, cz + 0.13); g.add(pan);
  cyl(pan, 0.12, 0.035, "#3a3a44", 0, 0, 0, 16); box(pan, 0.05, 0.02, 0.24, "#22222a", 0, 0.01, 0.22); box(pan, 0.13, 0.03, 0.13, "#2a1a10", 0, 0.03, 0);   // a very dark sandwich
  box(g, 0.6, 0.03, 0.42, "#c9d3da", x0 + 0.75, 0.9, cz); cyl(g, 0.015, 0.22, "#aab3ba", x0 + 0.75, 0.91, cz - 0.2, 8);
  // upper cabinets and a hood
  box(g, 1.5, 0.6, 0.34, wood, x0 + 0.95, 1.55, z0 + 0.19); box(g, 1.0, 0.6, 0.34, wood, 1.2, 1.55, z0 + 0.19); box(g, 0.7, 0.16, 0.44, "#d9d4c8", sx, 1.55, z0 + 0.24);
  // fridge with magnets, a microwave
  box(g, 0.74, 1.85, 0.7, "#e9edf0", x1 - 0.42, 0, z0 + 0.4); box(g, 0.02, 0.5, 0.03, "#aab3ba", x1 - 0.72, 1.1, z0 + 0.76); box(g, 0.02, 0.5, 0.03, "#aab3ba", x1 - 0.72, 0.35, z0 + 0.76);
  for (let i = 0; i < 4; i++) box(g, 0.08, 0.1, 0.01, ["#e0584a", "#f2c14e", "#4a6fa5", "#6f8f6a"][i], x1 - 0.55 + (i % 2) * 0.2, 1.25 + Math.floor(i / 2) * 0.22, z0 + 0.755);
  box(g, 0.5, 0.3, 0.36, "#3b3f4f", 1.3, 0.91, cz - 0.05); box(g, 0.3, 0.2, 0.01, "#1c2030", 1.24, 0.96, cz + 0.135);
  // two mugs and a bag of marshmallows on the worktop
  const mugs = new THREE.Group(); mugs.position.set(x0 + 1.5, 0.91, cz + 0.1); g.add(mugs);
  for (const [dx, col] of [[-0.11, "#3f8bea"], [0.11, "#e2382d"]] as [number, string][]) { cyl(mugs, 0.05, 0.1, col, dx, 0, 0, 14); cyl(mugs, 0.042, 0.012, "#5a3520", dx, 0.092, 0, 14); const r = rnd(dx > 0 ? 5 : 9); for (let i = 0; i < 11; i++) blob(mugs, 0.014, "#fbf7ef", dx + (r() - 0.5) * 0.06, 0.108 + r() * 0.03, (r() - 0.5) * 0.06, 1, true); }
  box(mugs, 0.14, 0.18, 0.08, "#f6d9e4", 0.34, 0, -0.06, 0.3);
  // a small table and two stools by the window
  box(g, 0.9, 0.04, 0.7, "#f0e6d4", x0 + 0.75, 0.74, 1.0); for (const [dx, dz] of [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]]) box(g, 0.05, 0.74, 0.05, "#f0e6d4", x0 + 0.75 + dx, 0, 1.0 + dz);
  cyl(g, 0.11, 0.04, "#e0584a", x0 + 0.75, 0.78, 1.0, 14); blob(g, 0.06, "#f2c14e", x0 + 0.72, 0.86, 1.0, 1, false); blob(g, 0.055, "#e9833a", x0 + 0.82, 0.86, 1.03, 1, false);
  cyl(g, 0.17, 0.46, "#59605c", x0 + 1.5, 0, 1.0, 14, 0.16);
  // the smoke alarm on the ceiling, the smoke, and the black mark the smoke leaves
  cyl(g, 0.09, 0.035, "#f4f1ea", sx, H - 0.085, z0 + 1.1, 16); const led = blob(g, 0.012, "#e2382d", sx + 0.04, H - 0.09, z0 + 1.1, 1, false); (led.material as THREE.MeshStandardMaterial).emissive = new THREE.Color("#ff2a1a");
  const smoke = new THREE.Group(); smoke.visible = false; g.add(smoke);
  const puffs = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), new THREE.MeshStandardMaterial({ color: "#6b6b70", transparent: true, opacity: 0.55, roughness: 1, flatShading: true })); m.userData.ph = i / 14; smoke.add(m); return m; });
  const scorch = cyl(g, 0.42, 0.012, "#2a211c", sx - 0.1, H - 0.062, cz + 0.2, 18); scorch.visible = !!o.morning; scorch.castShadow = false; scorch.scale.z = 0.75;
  const lamp = new THREE.PointLight(new THREE.Color(1, 0.85, 0.6), 2.2, 3, 1.7); lamp.position.set(sx, 1.4, cz + 0.2); g.add(lamp);
  const update = (t: number) => {
    s.update(t); (led.material as THREE.MeshStandardMaterial).emissiveIntensity = smoke.visible ? (Math.sin(t * 14) > 0 ? 3 : 0.2) : 0.3;
    for (const m of puffs) { const u = (m.userData.ph + t * 0.28) % 1; m.position.set(sx - 0.16 + Math.sin(u * 9 + m.userData.ph * 20) * 0.22 * u, 1.0 + u * 1.55, cz + 0.13 + Math.cos(u * 7 + m.userData.ph * 11) * 0.2 * u); m.scale.setScalar(0.5 + u * 1.5); (m.material as THREE.MeshStandardMaterial).opacity = 0.6 * (1 - u * 0.75); }
  };
  return { root: g, tint: s.tint, key: s.sun.position.clone(), exposure: 1, bounds: { x0, x1, z0, z1: s.z1, h: H }, update, parts: { smoke, scorch, mugs, pan } };
};

export const COUCH_FRONT = 0.92;                         // the couch seat's front edge, metres from the back wall
/** the living room: a couch against the back wall, a coffee table, the TV on the right wall */
export const living = (o: { light?: "day" | "dark" | "bright" } = {}): SetBuild => {
  const L = o.light ?? "day", dark = L === "dark", on = L === "bright";
  const s = shell({ W: 5.2, D: 4.2, wallA: "#d3c0a0", wallB: "#a9b7a4", floor: new THREE.MeshStandardMaterial({ map: plankTex([198, 146, 108], [2.2, 2.4]), roughness: 0.75 }), light: L, wz: 0.1, ww: 1.6 }), { g, x0, x1, z0, z1, H } = s;
  // rug, couch, cushions. The seat is 0.45 high and its front edge is at COUCH_FRONT: people sit as a seated drawing
  // standing just in front of that edge (see `sit` in paper.ts), so their shins hang in front of the couch.
  box(g, 2.8, 0.02, 1.9, "#7d5a4a", 0, 0, z0 + 1.55); box(g, 2.5, 0.022, 1.6, "#93705e", 0, 0, z0 + 1.55);
  const cx = 0, cz = z0 + 0.6, cloth = "#5f7f86", cloth2 = "#4f6c73";
  const front = z0 + COUCH_FRONT, sd = front - (cz - 0.475);
  box(g, 2.3, 0.45, sd, cloth2, cx, 0, front - sd / 2); box(g, 2.3, 0.62, 0.24, cloth, cx, 0.36, cz - 0.4); for (const k of [-1, 1]) box(g, 0.24, 0.66, sd + 0.03, cloth, cx + k * 1.27, 0, front - sd / 2);
  for (const k of [-1, 0, 1]) box(g, 0.74, 0.44, 0.16, cloth, cx + k * 0.765, 0.45, cz - 0.21);                 // back cushions
  for (const k of [-1, 1]) { const c = blob(g, 0.22, k < 0 ? "#e9c46a" : "#e0584a", cx + k * 0.95, 0.62, cz - 0.02, 0.85, false); c.scale.z = 0.5; }
  for (const xx of [cx - 1.3, cx + 1.3]) for (const zz of [cz - 0.42, cz + 0.42]) box(g, 0.07, 0.08, 0.07, "#3a2a20", xx, -0.02, zz);
  const blanket = new THREE.Group(); blanket.visible = L !== "day"; g.add(blanket);
  { const r = rnd(17); for (let i = 0; i < 9; i++) { const m = blob(blanket, 0.26, i % 2 ? "#c9553f" : "#d9a35a", cx - 0.62 + (i % 5) * 0.31, (i < 5 ? 0.5 : 0.36) + r() * 0.05, front + 0.1 + Math.floor(i / 5) * 0.13, 0.5, true); m.scale.x = 1.25; } }   // over the laps of whoever sits there
  // coffee table with a candle; the dinosaur night light appears here in the dark
  const tz = z0 + 1.75; box(g, 1.1, 0.05, 0.56, "#8a5a3c", 0, 0.36, tz); for (const [dx, dz] of [[-0.48, -0.22], [0.48, -0.22], [-0.48, 0.22], [0.48, 0.22]]) box(g, 0.05, 0.36, 0.05, "#6b452c", dx, 0, tz + dz);
  box(g, 0.22, 0.03, 0.16, "#4a6fa5", 0.3, 0.41, tz - 0.08, 0.3); cyl(g, 0.045, 0.08, "#e0584a", 0.36, 0.41, tz + 0.14, 12);
  const candle = new THREE.Group(); candle.position.set(-0.12, 0.41, tz + 0.02); candle.visible = dark; g.add(candle);
  cyl(candle, 0.05, 0.012, "#c9bfae", 0, 0, 0, 14); cyl(candle, 0.022, 0.12, "#f4f1ea", 0, 0.012, 0, 10); const flame = new THREE.Mesh(new THREE.IcosahedronGeometry(0.02, 1), glow(new THREE.Color(3.2, 2.2, 0.9))); flame.position.y = 0.155; flame.scale.y = 1.7; candle.add(flame);
  const candleLight = new THREE.PointLight(new THREE.Color(1, 0.62, 0.28), dark ? 2.6 : 0, 4.5, 1.6); candleLight.position.set(-0.12, 0.62, tz + 0.02); candleLight.castShadow = dark; candleLight.shadow.mapSize.set(1024, 1024); candleLight.shadow.bias = -0.002; candleLight.shadow.radius = 6; g.add(candleLight);
  const rex = new THREE.Group(); rex.position.set(-0.38, 0.41, tz - 0.04); rex.rotation.y = 0.5; rex.visible = false; g.add(rex);
  { const G = glow(new THREE.Color(0.55, 2.3, 0.85)), Gd = glow(new THREE.Color(0.3, 1.5, 0.55)), add = (geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, sy = 1) => { const me = new THREE.Mesh(geo, m); me.position.set(x, y, z); me.scale.y = sy; rex.add(me); return me; };
    add(new THREE.IcosahedronGeometry(0.06, 1), G, 0, 0.075, -0.01, 1.25); add(new THREE.IcosahedronGeometry(0.045, 1), G, 0, 0.175, 0.035); add(new THREE.IcosahedronGeometry(0.03, 1), G, 0, 0.165, 0.085, 0.8);
    add(new THREE.ConeGeometry(0.03, 0.1, 8), Gd, 0, 0.06, -0.09).rotation.x = -1.9; for (const k of [-1, 1]) { add(new THREE.BoxGeometry(0.028, 0.03, 0.045), Gd, k * 0.03, 0.015, 0.005); add(new THREE.IcosahedronGeometry(0.008, 0), glow("#10203a"), k * 0.02, 0.19, 0.072); add(new THREE.ConeGeometry(0.016, 0.03, 6), glow(new THREE.Color(2.2, 0.4, 0.3)), k * 0.016, 0.142, 0.052).rotation.z = k * Math.PI / 2; } }
  const rexLight = new THREE.PointLight(new THREE.Color(0.35, 1, 0.5), 0, 2.6, 1.8); rexLight.position.set(-0.38, 0.62, tz - 0.04); g.add(rexLight);
  // TV on the right wall, on a low stand; it shows a very excited weatherman when the power is on at night
  const tvz = z0 + 1.9; box(g, 0.42, 0.42, 1.5, "#6b452c", x1 - 0.24, 0, tvz); box(g, 0.05, 0.72, 1.24, "#15171f", x1 - 0.2, 0.52, tvz); box(g, 0.14, 0.08, 0.4, "#15171f", x1 - 0.22, 0.42, tvz);
  const tvTex = canvasTex(620, 350, (c) => { c.fillStyle = "#16306b"; c.fillRect(0, 0, 620, 350); c.fillStyle = "#2d58b0"; c.fillRect(0, 250, 620, 100);
    c.fillStyle = "#f4f1ea"; for (let i = 0; i < 26; i++) { const x = (i * 97) % 600, y = (i * 53) % 230; c.beginPath(); c.arc(x + 10, y + 10, 5 + (i % 3) * 2, 0, 7); c.fill(); }
    c.fillStyle = "#f2d3b0"; c.beginPath(); c.arc(170, 150, 46, 0, 7); c.fill(); c.fillStyle = "#3b2a22"; c.beginPath(); c.arc(170, 125, 47, Math.PI, 0); c.fill(); c.fillStyle = "#b02319"; c.fillRect(110, 196, 120, 120);
    c.fillStyle = "#1c2a78"; c.beginPath(); c.arc(155, 150, 5, 0, 7); c.arc(187, 150, 5, 0, 7); c.fill(); c.fillStyle = "#6e1a2a"; c.beginPath(); c.ellipse(171, 172, 16, 11, 0, 0, 7); c.fill();
    c.fillStyle = "#f2c14e"; c.font = "900 54px sans-serif"; c.fillText("SNOW!", 300, 130); c.fillStyle = "#f4f1ea"; c.font = "bold 30px sans-serif"; c.fillText("MORE SNOW", 300, 180); c.fillText("WEATHER 9", 20, 320); });
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 0.64).rotateY(-Math.PI / 2), on ? new THREE.MeshBasicMaterial({ map: tvTex, color: new THREE.Color(1.5, 1.5, 1.6) }) : M("#0c0d12", { roughness: 0.3 })); tv.position.set(x1 - 0.228, 0.88, tvz); g.add(tv);
  if (on) { const tl = new THREE.PointLight(new THREE.Color(0.5, 0.65, 1), 4, 4, 1.6); tl.position.set(x1 - 0.7, 0.9, tvz); g.add(tl); }
  // a bookcase with a radio, a floor lamp, a plant, pictures
  { const bx = x0 + 0.5, bz = z0 + 0.17, r = rnd(29), cols = ["#e2674a", "#e9c46a", "#3f8f6b", "#4a6fa5", "#8a5cc7", "#d9534f", "#2f6f73", "#f1ece2"];
    box(g, 0.9, 1.3, 0.02, "#e2d6c0", bx, 0, z0 + 0.02); for (const k of [-1, 1]) box(g, 0.03, 1.3, 0.3, "#f0e6d4", bx + k * 0.45, 0, bz);
    for (let i = 0; i < 4; i++) { const sy = 0.02 + i * 0.32; box(g, 0.9, 0.03, 0.3, "#f0e6d4", bx, sy, bz); let x = bx - 0.41; while (x < bx + 0.38 && i !== 2) { const w = 0.03 + r() * 0.035, hh = 0.17 + r() * 0.09; box(g, w, hh, 0.2, cols[Math.floor(r() * cols.length)], x + w / 2, sy + 0.03, bz); x += w + 0.004; } }
    box(g, 0.9, 0.03, 0.3, "#f0e6d4", bx, 1.3, bz);
    box(g, 0.34, 0.2, 0.14, "#8a5a3c", bx - 0.12, 0.69, bz); cyl(g, 0.05, 0.012, on ? glow(new THREE.Color(2.2, 1.6, 0.6)) : "#d9d4c8", bx - 0.2, 0.74, bz + 0.076, 12).rotation.x = Math.PI / 2; cyl(g, 0.004, 0.3, "#aab3ba", bx + 0.02, 0.89, bz, 5);
    cyl(g, 0.08, 0.14, "#c98a4b", bx + 0.2, 1.33, bz, 10); blob(g, 0.16, "#4f9a5b", bx + 0.2, 1.6, bz, 1.15); }
  const lx = cx + 1.75, lz = z0 + 0.5; cyl(g, 0.14, 0.03, "#2b2b33", lx, 0, lz, 14); cyl(g, 0.015, 1.5, "#2b2b33", lx, 0.03, lz, 8);
  cyl(g, 0.2, 0.28, dark ? "#b3a27e" : M("#f6e2b0", { emissive: "#f2b560", emissiveIntensity: on ? 1.5 : 0.7 }), lx, 1.5, lz, 16, 0.11);
  if (!dark) { const fl = new THREE.PointLight(new THREE.Color(1, 0.75, 0.42), on ? 5 : 2.6, 4, 1.7); fl.position.set(lx - 0.1, 1.45, lz + 0.1); g.add(fl); }
  const pic = (x: number, y: number, w: number, h: number, bg: string, fg: string) => { box(g, w + 0.06, h + 0.06, 0.02, "#3a2a20", x, y - h / 2 - 0.03, z0 + 0.012); box(g, w, h, 0.012, bg, x, y - h / 2, z0 + 0.026); cyl(g, Math.min(w, h) * 0.26, 0.01, fg, x + w * 0.12, y - h * 0.22, z0 + 0.036, 16).rotation.x = Math.PI / 2; };
  pic(-0.55, 2.0, 0.6, 0.42, "#f3ead8", "#e0584a"); pic(0.35, 2.05, 0.4, 0.52, "#1d2440", "#f2c14e"); pic(1.1, 1.95, 0.5, 0.36, "#d9e6e2", "#3f8f6b");
  box(g, 0.42, 0.5, 0.42, "#c9bfae", x0 + 0.4, 0, z1 - 0.5); blob(g, 0.3, "#3f8f6b", x0 + 0.4, 0.82, z1 - 0.5, 1.3);
  const update = (t: number) => { s.update(t); if (dark) { const fl = 1 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05; candleLight.intensity = 2.6 * fl; flame.scale.set(1, 1.7 * fl, 1); rexLight.intensity = rex.visible ? 1.6 : 0; } };
  return { root: g, tint: dark ? new THREE.Color(0.5, 0.47, 0.56) : s.tint, key: dark ? candleLight.position.clone() : s.sun.position.clone(), exposure: 1, bounds: { x0, x1, z0, z1, h: H }, update, parts: { blanket, candle, rex, tv } };
};

/** outside the front door: the porch, the path to the road, a snowdrift called Gerald */
export const porch = (o: { light?: "dawn" | "day" } = {}): SetBuild => {
  const dawn = (o.light ?? "dawn") === "dawn", g = new THREE.Group();
  // sky: a big shell seen from inside
  const skyTex = canvasTex(8, 256, (c) => { const gr = c.createLinearGradient(0, 0, 0, 256); if (dawn) { gr.addColorStop(0, "#0b1230"); gr.addColorStop(0.62, "#243a6e"); gr.addColorStop(1, "#6f7fb0"); } else { gr.addColorStop(0, "#c9d3e2"); gr.addColorStop(1, "#eef2f8"); } c.fillStyle = gr; c.fillRect(0, 0, 8, 256); });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide })); g.add(sky);
  const snowCol = dawn ? "#aab8dd" : "#f2f5fb", ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), M(snowCol, { roughness: 1 })); ground.receiveShadow = true; g.add(ground);
  // the house front, the door, a window with a warm light behind it
  box(g, 9, 3.3, 0.3, "#b8a184", 0, 0, -0.15); box(g, 9.4, 0.25, 1.2, "#6b4a35", 0, 3.3, 0.2); box(g, 9.4, 0.14, 1.3, dawn ? "#b9c5e6" : "#f4f6fb", 0, 3.55, 0.2);
  box(g, 1.02, 2.16, 0.08, "#f4efe4", 0, 0.16, 0.02); box(g, 0.9, 2.04, 0.06, "#7a3b2e", 0, 0.2, 0.06); box(g, 0.36, 0.46, 0.02, new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.15, 0.6) }), 0, 1.5, 0.095); blob(g, 0.04, "#c9a04a", 0.34, 1.15, 0.12, 1, false);
  for (const k of [-1, 1]) { box(g, 1.5, 1.3, 0.06, "#f4efe4", k * 2.6, 1.0, 0.02); box(g, 1.34, 1.14, 0.03, new THREE.MeshBasicMaterial({ color: k < 0 ? new THREE.Color(1.5, 1.05, 0.55) : new THREE.Color(0.2, 0.25, 0.4) }), k * 2.6, 1.08, 0.06); box(g, 0.05, 1.14, 0.04, "#f4efe4", k * 2.6, 1.08, 0.08); }
  // porch slab, two steps, a mat, the lamp over the door
  box(g, 3.2, 0.16, 1.5, "#d9d4c8", 0, 0, 0.75); box(g, 2.2, 0.08, 0.4, "#cfc9bb", 0, 0, 1.68); box(g, 0.8, 0.02, 0.5, "#7d5a4a", 0, 0.16, 0.5);
  for (const k of [-1, 1]) box(g, 0.12, 2.5, 0.12, "#f4efe4", k * 1.5, 0.16, 1.4);
  cyl(g, 0.09, 0.14, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 0.9) }), 0.75, 2.2, 0.16, 12, 0.05);
  const lamp = new THREE.PointLight(new THREE.Color(1, 0.72, 0.4), dawn ? 9 : 1.5, 7, 1.5); lamp.position.set(0.7, 2.1, 0.5); lamp.castShadow = true; lamp.shadow.mapSize.set(1024, 1024); lamp.shadow.bias = -0.002; lamp.shadow.radius = 5; g.add(lamp);
  // the cleared path, snow banks, Gerald the snowdrift with a sign
  box(g, 1.1, 0.012, 6.2, dawn ? "#5a6486" : "#b9bfcb", 0, 0, 4.9);
  { const r = rnd(7); for (let i = 0; i < 26; i++) { const k = i % 2 ? 1 : -1; const m = blob(g, 0.3 + r() * 0.25, snowCol, k * (0.95 + r() * 0.5), 0.05, 1.9 + (i >> 1) * 0.48, 0.55, true); m.scale.x = 1.3; } }
  const gerald = new THREE.Group(); gerald.position.set(1.75, 0.16, 1.05); g.add(gerald);
  { const m1 = blob(gerald, 0.5, snowCol, 0, 0.3, 0, 0.8, true); m1.scale.x = 1.2; blob(gerald, 0.33, snowCol, 0.05, 0.78, 0.02, 0.9, true); for (const k of [-1, 1]) blob(gerald, 0.03, "#1c2a78", 0.05 + k * 0.1, 0.86, 0.3, 1, false);
    cyl(gerald, 0.015, 0.5, "#6b452c", -0.62, 0, 0.28, 6); const sign = box(gerald, 0.5, 0.26, 0.03, "#e9d9b0", -0.62, 0.42, 0.28);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.24), new THREE.MeshBasicMaterial({ map: canvasTex(384, 192, (c) => { c.fillStyle = "#e9d9b0"; c.fillRect(0, 0, 384, 192); c.fillStyle = "#1c2a78"; c.font = "bold 84px 'Segoe Print', 'Comic Sans MS', cursive"; c.textAlign = "center"; c.fillText("Gerald", 192, 122); }), color: dawn ? new THREE.Color(0.62, 0.64, 0.8) : new THREE.Color(0.9, 0.9, 0.9) })); st.position.set(-0.62, 0.55, 0.297); gerald.add(st); void sign; }
  // the road, a car with its headlights on, a street lamp, dark trees and a neighbour's house
  box(g, 60, 0.01, 3.2, dawn ? "#39415c" : "#9aa0ad", 0, 0.005, 9.6);
  const car = new THREE.Group(); car.position.set(1.6, 0, 9.4); car.visible = false; g.add(car);
  box(car, 3.6, 0.6, 1.6, "#3f5f7a", 0, 0.3, 0); box(car, 2.0, 0.55, 1.45, "#35526a", -0.2, 0.9, 0); for (const xx of [-1.1, 1.1]) for (const zz of [-0.8, 0.8]) cyl(car, 0.32, 0.22, "#15171f", xx, 0, zz, 14).rotation.x = Math.PI / 2;
  box(car, 1.8, 0.4, 1.2, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.7, 0.4) }), -0.2, 0.98, 0);
  for (const zz of [-0.5, 0.5]) { const hl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), glow(new THREE.Color(3.4, 3.1, 2.4))); hl.position.set(-1.82, 0.62, zz); car.add(hl); }
  const beam = new THREE.SpotLight(new THREE.Color(1, 0.95, 0.8), 0, 16, 0.55, 0.6, 1.2); beam.position.set(-0.2, 0.7, 9.4); beam.target.position.set(-1.5, 0.4, 2.0); g.add(beam, beam.target);
  cyl(g, 0.05, 3.6, "#2b2b33", -4.2, 0, 7.6, 8); cyl(g, 0.16, 0.12, glow(dawn ? new THREE.Color(2.6, 2.2, 1.4) : new THREE.Color(0.9, 0.9, 0.9)), -4.2, 3.6, 7.6, 12);
  if (dawn) { const sl = new THREE.PointLight(new THREE.Color(1, 0.86, 0.6), 14, 9, 1.6); sl.position.set(-4.2, 3.4, 7.6); g.add(sl); }
  { const r = rnd(13); for (let i = 0; i < 9; i++) { const x = -13 + i * 3.3 + r() * 1.5, z = 12.5 + r() * 3; cyl(g, 0.12, 0.7, "#3a2a20", x, 0, z, 6); const t1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 7), M(dawn ? "#1c2f3a" : "#3f6b55", { flatShading: true })); t1.position.set(x, 2.0, z); g.add(t1); const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.8, 7), M(dawn ? "#aab8dd" : "#f2f5fb", { flatShading: true })); t2.position.set(x, 3.1, z); g.add(t2); } }
  box(g, 5, 2.8, 4, dawn ? "#2a3350" : "#c9bfae", -9, 0, 14); box(g, 0.9, 0.9, 0.05, glow(dawn ? new THREE.Color(1.5, 1.1, 0.55) : new THREE.Color(0.5, 0.55, 0.65)), -9.6, 1.2, 11.97);
  // falling snow, gentle now
  const n = 500, inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), glow(dawn ? new THREE.Color(1.2, 1.3, 1.6) : new THREE.Color(2.2, 2.2, 2.3)), n); inst.frustumCulled = false; g.add(inst);
  const r = rnd(77), P = Array.from({ length: n }, () => [r() * 14 - 7, r(), r() * 12 + 0.3, 0.01 + r() * 0.014, 0.6 + r() * 0.8, r() * 6.28]), ob = new THREE.Object3D();
  // light: the cold sky, a low moon behind the camera side
  const sun = new THREE.DirectionalLight(dawn ? new THREE.Color(0.5, 0.6, 1) : new THREE.Color(0.9, 0.94, 1), dawn ? 0.9 : 2.4); sun.position.set(5, 7, 9); sun.target.position.set(0, 0, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 8; sc.bottom = -8; sc.near = 0.5; sc.far = 30; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(dawn ? new THREE.Color(0.35, 0.45, 0.85) : new THREE.Color(0.95, 0.97, 1), dawn ? new THREE.Color(0.3, 0.33, 0.5) : new THREE.Color(0.8, 0.82, 0.9), dawn ? 0.75 : 1.2));
  const update = (t: number) => {
    P.forEach((p, i) => { const y = (((p[1] - t * 0.09 * p[4]) % 1) + 1) % 1; ob.position.set(p[0] + Math.sin(t * 0.6 + p[5]) * 0.25, y * 4.2, p[2] + Math.cos(t * 0.5 + p[5]) * 0.2); ob.scale.setScalar(p[3]); ob.updateMatrix(); inst.setMatrixAt(i, ob.matrix); }); inst.instanceMatrix.needsUpdate = true;
    beam.intensity = car.visible ? 60 : 0;
  };
  return { root: g, tint: dawn ? new THREE.Color(0.66, 0.68, 0.86) : new THREE.Color(0.97, 0.97, 0.99), key: dawn ? lamp.position.clone() : sun.position.clone(), exposure: 1, bounds: { x0: -7, x1: 7, z0: 0.35, z1: 12, h: 6 }, update, parts: { car, gerald } };
};
