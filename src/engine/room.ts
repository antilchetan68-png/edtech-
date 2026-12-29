// Sets built from boxes, cylinders and low-poly blobs, the way the reference's rooms are: no model files.
// Each set returns a group, its lights, the tint to put on the character cards and the walls' limits (for camera checks).
import * as THREE from "three";

export type SetBuild = { root: THREE.Group; tint: THREE.Color; key?: THREE.Vector3; exposure: number; bounds: { x0: number; x1: number; z0: number; z1: number; h: number }; update?: (t: number) => void;
  parts?: Record<string, THREE.Object3D>;   // things an episode shows, hides or changes (see bedroom)
  screens?: Record<string, THREE.Texture> };

const M = (color: string, o: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.86, metalness: 0, ...o });
export const box = (g: THREE.Object3D, w: number, h: number, d: number, color: string | THREE.Material, x: number, y: number, z: number, ry = 0) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === "string" ? M(color) : color);
  m.position.set(x, y + h / 2, z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; g.add(m); return m;
};
export const cyl = (g: THREE.Object3D, r: number, h: number, color: string | THREE.Material, x: number, y: number, z: number, seg = 20, rTop = r) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, r, h, seg), typeof color === "string" ? M(color) : color);
  m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; g.add(m); return m;
};
export const blob = (g: THREE.Object3D, r: number, color: string, x: number, y: number, z: number, sy = 1, flat = true) => {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), M(color, { flatShading: flat }));
  m.position.set(x, y, z); m.scale.y = sy; m.castShadow = m.receiveShadow = true; g.add(m); return m;
};

const rnd = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return seed / 2147483647; };

const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h; draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
};

/** wooden floor boards: long planks with small colour steps and dark seams */
export const plankTex = (base: [number, number, number], repeat: [number, number]) => canvasTex(1024, 1024, (c) => {
  const r = rnd(7);
  for (let row = 0; row < 8; row++) {
    let x = -r() * 300;
    while (x < 1024) {
      const len = 260 + r() * 300, k = 0.88 + r() * 0.22;
      c.fillStyle = `rgb(${base[0] * k | 0},${base[1] * k | 0},${base[2] * k | 0})`; c.fillRect(x, row * 128, len, 128);
      c.fillStyle = "rgba(60,30,10,0.55)"; c.fillRect(x, row * 128, 3, 128);
      x += len;
    }
    c.fillStyle = "rgba(60,30,10,0.6)"; c.fillRect(0, row * 128, 1024, 3);
  }
}, repeat);

const posterTex = (bg: string, draw: (c: CanvasRenderingContext2D) => void) => canvasTex(256, 360, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 256, 360); draw(c); });

/** floating dust: small low-poly specks that the lens blur turns into soft discs near the camera */
export const dust = (g: THREE.Object3D, b: { x0: number; x1: number; z0: number; z1: number; h: number }, n = 95) => {
  const geo = new THREE.IcosahedronGeometry(1, 0), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.25, 1.18, 1.02) });
  const inst = new THREE.InstancedMesh(geo, mat, n); inst.frustumCulled = false;
  const r = rnd(99), P = Array.from({ length: n }, () => [b.x0 + r() * (b.x1 - b.x0), 0.15 + r() * (b.h - 0.3), b.z0 + r() * (b.z1 - b.z0), 0.004 + r() * 0.007, r() * 6.28]);
  const o = new THREE.Object3D(); g.add(inst);
  return (t: number) => { P.forEach((p, i) => { o.position.set(p[0] + Math.sin(t * 0.21 + p[4]) * 0.12, p[1] + Math.sin(t * 0.17 + p[4] * 2) * 0.08 + ((t * 0.012) % 0.2), p[2] + Math.cos(t * 0.19 + p[4]) * 0.12); o.scale.setScalar(p[3]); o.rotation.set(t * 0.3 + p[4], t * 0.2, 0); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); }); inst.instanceMatrix.needsUpdate = true; };
};

/** A teenager's bedroom, late afternoon sun through one window. 5.2 m wide (x), 4.4 m deep (z), 2.7 m high.
 *  The door is in the back wall on the right; the window is in the left wall. */
export const bedroom = (o: { snow?: boolean; chair?: [number, number]; night?: boolean } = {}): SetBuild => {   // chair: where the desk chair stands (x, z); night: lights off, moonlight
  const snow = !!o.snow, night = !!o.night;
  const g = new THREE.Group();
  const W = 5.2, D = 4.4, H = 2.7, x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2;
  const wallA = "#cdb597", wallB = "#b89d7c", trim = "#efe6d6";
  // floor, rug
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: plankTex([206, 152, 112], [2.2, 2.6]), roughness: 0.75 }));
  floor.receiveShadow = true; g.add(floor);
  box(g, 2.5, 0.02, 1.7, "#55625a", 0.15, 0, 0.35); box(g, 2.3, 0.022, 0.05, "#e9e2d2", 0.15, 0, -0.38); box(g, 2.3, 0.022, 0.05, "#e9e2d2", 0.15, 0, 1.08);
  // walls: back (accent colour), right, front, and the left wall built around the window opening
  box(g, W, H, 0.12, wallB, 0, 0, z0 - 0.06); box(g, 0.12, H, D, wallA, x1 + 0.06, 0, 0); box(g, W, H, 0.12, wallA, 0, 0, z1 + 0.06);
  const wz = -0.3, ww = 1.7, wy = 0.95, wh = 1.25;
  box(g, 0.12, wy, D, wallA, x0 - 0.06, 0, 0); box(g, 0.12, H - wy - wh, D, wallA, x0 - 0.06, wy + wh, 0);
  box(g, 0.12, wh, (D / 2 + wz - ww / 2), wallA, x0 - 0.06, wy, z0 + (D / 2 + wz - ww / 2) / 2);
  box(g, 0.12, wh, (D / 2 - wz - ww / 2), wallA, x0 - 0.06, wy, z1 - (D / 2 - wz - ww / 2) / 2);
  // window frame, bars, sill, curtains, and a bright card outside
  for (const [yy, hh] of [[wy, 0.06], [wy + wh - 0.06, 0.06], [wy + wh / 2 - 0.02, 0.04]]) box(g, 0.08, hh, ww, trim, x0, yy, wz);
  for (const zz of [wz - ww / 2 + 0.03, wz, wz + ww / 2 - 0.03]) box(g, 0.08, wh, 0.05, trim, x0, wy, zz);
  box(g, 0.22, 0.04, ww + 0.2, trim, x0 + 0.08, wy - 0.04, wz);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(g, 0.05, wh + 0.5, 0.11, "#a99a7e", x0 + 0.09, wy - 0.25, wz + s * (ww / 2 + 0.1 + i * 0.1));
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(4, 3).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(0.07, 0.09, 0.17) : snow ? new THREE.Color(0.86, 0.93, 1.08) : new THREE.Color(2.4, 2.0, 1.5) })); sky.position.set(x0 - 1.2, 1.6, wz); g.add(sky);
  // ceiling (a low camera looking up used to see black)
  { const cl = box(g, W + 0.2, 0.1, D + 0.2, "#d6c3a4", 0, H, 0); cl.castShadow = false; }
  // skirting
  box(g, W, 0.09, 0.03, trim, 0, 0, z0 + 0.015); box(g, 0.03, 0.09, D, trim, x1 - 0.015, 0, 0);
  // door (back wall, right)
  box(g, 0.95, 2.08, 0.05, "#efe7da", 1.75, 0, z0 + 0.03); box(g, 0.8, 0.9, 0.02, "#e2d8c8", 1.75, 1.05, z0 + 0.06); box(g, 0.8, 0.8, 0.02, "#e2d8c8", 1.75, 0.14, z0 + 0.06);
  blob(g, 0.04, "#c9a04a", 1.42, 1.02, z0 + 0.1, 1, false);
  // bed (left, under the window side), pillow, blanket
  box(g, 1.25, 0.3, 2.1, "#3f4a57", x0 + 0.72, 0.12, z1 - 1.2); box(g, 1.2, 0.2, 2.05, "#e8e2d6", x0 + 0.72, 0.42, z1 - 1.2);
  box(g, 1.22, 0.14, 1.25, "#5d6f7d", x0 + 0.72, 0.56, z1 - 0.72); box(g, 1.3, 0.85, 0.1, "#6b4a35", x0 + 0.72, 0.12, z1 - 2.28);
  const pil = blob(g, 0.3, "#f3efe6", x0 + 0.72, 0.72, z1 - 1.95, 0.38, false); pil.scale.x = 1.5;
  for (const xx of [x0 + 0.2, x0 + 1.24]) for (const zz of [z1 - 2.2, z1 - 0.2]) box(g, 0.08, 0.12, 0.08, "#3a2a20", xx, 0, zz);
  // desk with monitor, keyboard, lamp; swivel chair
  const dx = 0.55, dz = z0 + 0.42;
  box(g, 1.5, 0.05, 0.7, "#f0e6d4", dx, 0.74, dz); for (const xx of [dx - 0.7, dx + 0.7]) box(g, 0.05, 0.74, 0.62, "#f0e6d4", xx, 0, dz);
  box(g, 0.72, 0.42, 0.04, "#1c2030", dx - 0.1, 0.92, dz - 0.12); box(g, 0.06, 0.14, 0.06, "#1c2030", dx - 0.1, 0.79, dz - 0.12); box(g, 0.26, 0.02, 0.16, "#1c2030", dx - 0.1, 0.79, dz - 0.12);
  // the monitor's picture: plain blue, a racing game, or the game's end screen
  const gameTex = (win: boolean) => canvasTex(660, 360, (c) => {
    c.fillStyle = "#1b2140"; c.fillRect(0, 0, 660, 360); c.fillStyle = "#2d6b4a"; c.fillRect(0, 150, 660, 210);
    c.fillStyle = "#3b3f4f"; c.beginPath(); c.moveTo(250, 150); c.lineTo(410, 150); c.lineTo(640, 360); c.lineTo(20, 360); c.fill();
    c.fillStyle = "#f4f1ea"; for (let i = 0; i < 5; i++) c.fillRect(322 - i * 2, 165 + i * 42, 16 + i * 4, 22);
    c.fillStyle = "#e2382d"; c.fillRect(240, 250, 70, 46); c.fillStyle = "#3f8bea"; c.fillRect(370, 205, 54, 36);
    c.fillStyle = "#f2c14e"; c.font = "bold 26px sans-serif"; c.fillText("LAP 3/3", 24, 40); c.fillText("P1  P2", 540, 40);
    if (win) { c.fillStyle = "rgba(10,12,30,0.78)"; c.fillRect(0, 0, 660, 360); c.fillStyle = "#f2c14e"; c.font = "900 74px sans-serif"; c.textAlign = "center"; c.fillText("PLAYER 2", 330, 165); c.fillStyle = "#f4f1ea"; c.fillText("WINS", 330, 250); }
  });
  const screens: Record<string, THREE.Texture> = { game: gameTex(false), win: gameTex(true) };
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.36), new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(0.02, 0.02, 0.03) : new THREE.Color(1.15, 1.15, 1.25), map: screens.game })); scr.position.set(dx - 0.1, 1.13, dz - 0.095); g.add(scr);
  // a notebook lying open on the desk (the page is written by the episode: see parts.note.userData.write)
  const note = new THREE.Group(); note.position.set(dx + 0.66, 0.79, dz + 0.22); note.rotation.y = 0.22; g.add(note);
  box(note, 0.4, 0.012, 0.28, "#3a6fb5", 0, 0, 0);
  const pageCv = document.createElement("canvas"); pageCv.width = 800; pageCv.height = 560; const pageTex = new THREE.CanvasTexture(pageCv); pageTex.colorSpace = THREE.SRGBColorSpace; pageTex.anisotropy = 8;
  const page = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.266).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: pageTex, color: night ? new THREE.Color(0.36, 0.38, 0.5) : new THREE.Color(0.8, 0.79, 0.76) })); page.position.y = 0.0135; note.add(page);   // unlit, so the desk lamp cannot burn the writing out
  note.userData.write = (rows: string[], font = "'Segoe Print', 'Comic Sans MS', cursive") => {
    const c = pageCv.getContext("2d")!; c.fillStyle = "#f7f3e6"; c.fillRect(0, 0, 800, 560); c.strokeStyle = "#b9c7e2"; c.lineWidth = 2;
    for (let y = 96; y < 560; y += 62) { c.beginPath(); c.moveTo(0, y); c.lineTo(800, y); c.stroke(); }
    c.strokeStyle = "#c9c2ae"; c.lineWidth = 3; c.beginPath(); c.moveTo(400, 0); c.lineTo(400, 560); c.stroke();
    c.fillStyle = "#1c2a78"; rows.forEach((r, i) => { c.font = (i ? "32px " : "bold 44px ") + font; c.fillText(r, 26, i ? 88 + i * 62 : 74); });
    if (rows.length) { c.strokeStyle = "#e2382d"; c.lineWidth = 5; c.beginPath(); c.moveTo(24, 92); c.lineTo(370, 86); c.stroke(); }
    pageTex.needsUpdate = true;
  };
  note.userData.write([]);
  // Rex: a green plastic dinosaur night light in a bow tie, for the wall shelf (hidden until an episode shows him)
  const rex = new THREE.Group(); rex.position.set(-1.27, 1.76, z0 + 0.15); rex.visible = false; g.add(rex);
  { const G = "#45b060", Gd = "#2f8a47";
    const body = blob(rex, 0.06, G, 0, 0.075, -0.01, 1.25, false); body.scale.z = 1.1;
    blob(rex, 0.045, G, 0, 0.175, 0.035, 1, false); const snout = blob(rex, 0.03, G, 0, 0.165, 0.085, 0.8, false); snout.scale.z = 1.3;
    for (const s of [-1, 1]) { blob(rex, 0.008, "#1c2a78", s * 0.02, 0.19, 0.072, 1, false); box(rex, 0.028, 0.03, 0.045, Gd, s * 0.03, 0, 0.005); const arm = box(rex, 0.012, 0.03, 0.012, Gd, s * 0.04, 0.09, 0.045); arm.rotation.x = -0.6; }
    const tail = cyl(rex, 0.03, 0.1, Gd, 0, 0.035, -0.085, 8, 0.004); tail.rotation.x = -1.15;
    for (let i = 0; i < 3; i++) blob(rex, 0.012, Gd, 0, 0.125 + i * 0.03, -0.06 + i * 0.012, 1.3, true);
    for (const s of [-1, 1]) { const w = cyl(rex, 0.004, 0.03, "#e2382d", s * 0.016, 0.127, 0.052, 6, 0.016); w.rotation.z = s * Math.PI / 2; } blob(rex, 0.008, "#b02319", 0, 0.142, 0.054, 1, false);
    box(rex, 0.11, 0.012, 0.1, "#f4f1ea", 0, -0.002, 0); }
  box(g, 0.44, 0.02, 0.14, "#2b3044", dx - 0.1, 0.79, dz + 0.14);
  cyl(g, 0.07, 0.02, "#2b3044", dx + 0.5, 0.79, dz); cyl(g, 0.012, 0.34, "#2b3044", dx + 0.5, 0.8, dz, 8); const shade = cyl(g, 0.12, 0.14, M("#f2b84b", { emissive: "#f2a02a", emissiveIntensity: 0.45 }), dx + 0.47, 1.1, dz + 0.03, 16, 0.06); shade.rotation.z = 0.4;
  const cx = o.chair?.[0] ?? dx - 0.1, cz = o.chair?.[1] ?? dz + 0.75;
  cyl(g, 0.03, 0.4, "#2b2b33", cx, 0.06, cz, 8); for (let i = 0; i < 5; i++) { const a = (i * Math.PI * 2) / 5; box(g, 0.3, 0.035, 0.05, "#2b2b33", cx + Math.cos(a) * 0.15, 0.03, cz + Math.sin(a) * 0.15, -a); }
  box(g, 0.48, 0.08, 0.46, "#4d5f72", cx, 0.46, cz); box(g, 0.46, 0.6, 0.07, "#4d5f72", cx, 0.56, cz + 0.22, 0.12);
  // dresser (right wall) with knobs and things on top
  const rx = x1 - 0.3, rz = 0.5;
  box(g, 0.5, 0.95, 1.3, "#b8703f", rx, 0, rz); for (let i = 0; i < 3; i++) { box(g, 0.02, 0.24, 1.2, "#c9824c", rx - 0.255, 0.1 + i * 0.29, rz); for (const s of [-1, 1]) blob(g, 0.025, "#f1e6c8", rx - 0.28, 0.22 + i * 0.29, rz + s * 0.3, 1, false); }
  cyl(g, 0.06, 0.2, "#3f8f6b", rx, 0.95, rz - 0.4, 12); blob(g, 0.13, "#3f9f5b", rx, 1.24, rz - 0.4, 1.1); box(g, 0.2, 0.16, 0.26, "#d9534f", rx, 0.95, rz + 0.3); box(g, 0.18, 0.05, 0.24, "#e9c46a", rx, 1.11, rz + 0.3);
  // shelf with books (back wall, left), posters, cork board, a small hoop
  box(g, 1.1, 0.04, 0.22, "#f0e6d4", -1.5, 1.72, z0 + 0.12);
  const bk = ["#e2674a", "#e9c46a", "#3f8f6b", "#4a6fa5", "#8a5cc7", "#d9534f", "#2f6f73"]; let bx = -1.98;
  bk.forEach((col, i) => { const w = 0.05 + (i % 3) * 0.015, hgt = 0.22 + ((i * 7) % 4) * 0.025; box(g, w, hgt, 0.16, col, bx + w / 2, 1.76, z0 + 0.12); bx += w + 0.008; });
  blob(g, 0.1, "#e9833a", -1.1, 1.86, z0 + 0.12, 1, false);
  const poster = (tex: THREE.Texture, x: number, y: number, w: number, h: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 })); m.position.set(x, y, z0 + 0.012); m.receiveShadow = true; g.add(m); };
  poster(posterTex("#1d2440", (c) => { c.fillStyle = "#f2c14e"; c.beginPath(); c.arc(128, 150, 70, 0, 7); c.fill(); c.fillStyle = "#e2674a"; c.fillRect(0, 250, 256, 110); c.fillStyle = "#1d2440"; for (let i = 0; i < 5; i++) c.fillRect(20 + i * 50, 230 - i * 12, 30, 130); }), -0.55, 1.75, 0.5, 0.7);
  poster(posterTex("#f3ead8", (c) => { c.strokeStyle = "#d9534f"; c.lineWidth = 16; c.beginPath(); c.moveTo(40, 300); c.lineTo(128, 60); c.lineTo(216, 300); c.stroke(); c.fillStyle = "#2f6f73"; c.fillRect(60, 200, 136, 24); }), 0.95, 1.82, 0.42, 0.58);
  box(g, 0.9, 0.6, 0.03, "#b98452", 0.2, 1.42, z0 + 0.015); for (let i = 0; i < 6; i++) box(g, 0.14, 0.11, 0.01, ["#f6e58d", "#f8f4ea", "#a8d8ea", "#f7b7a3"][i % 4], -0.1 + (i % 3) * 0.3, 1.5 + Math.floor(i / 3) * 0.25, z0 + 0.035);
  // right wall: hoop and a poster
  box(g, 0.03, 0.42, 0.6, "#f4f1ea", x1 - 0.02, 1.85, -1.2); const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 8, 20), M("#e2674a")); hoop.rotation.x = Math.PI / 2; hoop.position.set(x1 - 0.22, 1.9, -1.2); g.add(hoop);
  // floor clutter: laundry pile, ball, slippers
  // The reference's rooms are full of small things (12.5 s: a heap of clothes by the bed, string lights, a bookcase, a
  // nightstand; 1.0 s: desk things, plates on the floor, a stool). heap() piles low-poly lumps into a mound: long
  // ones, flat ones, in washed-out colours.
  const heap = (cx: number, cz: number, R: number, n: number, seed: number, y0 = 0) => {
    const r = rnd(seed), cols = ["#f1ece2", "#d9d4c8", "#6f8f6a", "#e0584a", "#5a6b7e", "#3f3028", "#9fb0bd", "#f1ece2", "#4f7a55", "#c9bfae"];
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * R, hgt = (1 - d / R) * R * 0.62;
      const m = blob(g, 0.1 + r() * 0.09, cols[Math.floor(r() * cols.length)], cx + Math.cos(a) * d, y0 + 0.05 + r() * hgt, cz + Math.sin(a) * d * 0.8, 0.42 + r() * 0.25);
      m.scale.x = 1 + r() * 1.4; m.rotation.y = r() * 3.14; m.rotation.z = (r() - 0.5) * 0.5;
    }
  };
  heap(-0.55, z0 + 0.95, 0.62, 38, 5);                                   // the big heap between the bed and the desk
  heap(x0 + 0.75, z1 - 0.75, 0.3, 9, 11, 0.66);                          // a hoodie and jeans thrown on the bed
  { const m = blob(g, 0.2, "#e0584a", cx, 0.98, cz + 0.2, 0.9, true); m.scale.set(1.2, 0.9, 0.35); }   // a top over the chair's back
  blob(g, 0.13, "#e9833a", 1.5, 0.13, 1.5, 1, false); for (const s of [0, 1]) { const sl = blob(g, 0.09, "#d9534f", 0.9 + s * 0.22, 0.04, 1.55 + s * 0.08, 0.4, false); sl.scale.z = 1.7; }
  // second pillow and a folded blanket on the bed
  { const p2 = blob(g, 0.27, "#dfe6ea", x0 + 1.0, 0.74, z1 - 1.72, 0.4, false); p2.scale.x = 1.35; p2.rotation.y = 0.4; }
  box(g, 1.24, 0.06, 0.34, "#7c8f9c", x0 + 0.72, 0.7, z1 - 1.32);
  // bookcase in the back-left corner: five shelves of books, some leaning, a few things between them
  const books = new THREE.Group(); g.add(books);
  {
    const bxc = x0 + 0.52, bzc = z0 + 0.16, bw = 0.86, bh = 1.5, wood = "#f0e6d4";
    box(g, bw, bh, 0.02, "#e2d6c0", bxc, 0, z0 + 0.02); for (const s of [-1, 1]) box(g, 0.03, bh, 0.3, wood, bxc + (s * bw) / 2, 0, bzc);
    const r = rnd(21), cols = ["#e2674a", "#e9c46a", "#3f8f6b", "#4a6fa5", "#8a5cc7", "#d9534f", "#2f6f73", "#f1ece2", "#394a6b", "#c98a4b"];
    type Book = { m: THREE.Mesh; col: string; lean: number }; const shelves: Book[][] = [];
    // books.userData.sort(true) puts every shelf in rainbow order and stands the leaning books up ("she's sorted your
    // bookshelf by color"); sort(false) is the mess it was
    const RAINBOW = ["#d9413a", "#e2674a", "#ef8f3a", "#e9c46a", "#c6cf58", "#5fae5c", "#3f8f6b", "#2f8f96", "#4a6fa5", "#5a55b8", "#8a5cc7", "#c75c9f"];
    let sorted = false;
    books.userData.sort = (on: boolean) => { if (on === sorted) return; sorted = on; for (const row of shelves) row.forEach((b, j) => { (b.m.material as THREE.MeshStandardMaterial).color.set(on ? RAINBOW[Math.floor((j / row.length) * RAINBOW.length)] : b.col); b.m.rotation.z = on ? 0 : b.lean; }); };
    for (let i = 0; i < 5; i++) {
      const sy = 0.02 + i * 0.3; box(g, bw, 0.03, 0.3, wood, bxc, sy, bzc);
      let x = bxc - bw / 2 + 0.04; const stop = bxc + bw / 2 - (i % 2 ? 0.26 : 0.06);
      const row: Book[] = [];
      while (x < stop) { const w = 0.03 + r() * 0.035, hh = 0.17 + r() * 0.08, col = cols[Math.floor(r() * cols.length)]; const b = box(g, w, hh, 0.2, col, x + w / 2, sy + 0.03, bzc); const lean = r() < 0.14 ? -0.18 : 0; b.rotation.z = lean; row.push({ m: b, col, lean }); x += w + 0.004; }
      shelves.push(row);
      if (i % 2) { if (i === 1) cyl(g, 0.06, 0.12, "#3f8f6b", stop + 0.12, sy + 0.03, bzc, 10); else blob(g, 0.08, "#e9833a", stop + 0.12, sy + 0.11, bzc, 1, false); }
    }
    box(g, bw, 0.03, 0.3, wood, bxc, bh, bzc); cyl(g, 0.07, 0.11, "#c98a4b", bxc - 0.2, bh + 0.03, bzc, 10); blob(g, 0.14, "#4f9a5b", bxc - 0.2, bh + 0.27, bzc, 1.15);
    box(g, 0.2, 0.05, 0.26, "#d9534f", bxc + 0.18, bh + 0.03, bzc, 0.3); box(g, 0.18, 0.04, 0.24, "#f1ece2", bxc + 0.18, bh + 0.08, bzc, -0.2);
  }
  // nightstand by the head of the bed, with a small lamp, a clock and a book
  {
    const nx = x0 + 1.58, nz = z1 - 2.0;
    box(g, 0.42, 0.5, 0.38, "#8a5a3c", nx, 0, nz); box(g, 0.36, 0.17, 0.02, "#a06c48", nx, 0.28, nz + 0.2); blob(g, 0.02, "#f1e6c8", nx, 0.36, nz + 0.22, 1, false);
    cyl(g, 0.05, 0.03, "#2b3044", nx - 0.1, 0.5, nz - 0.05, 12); cyl(g, 0.01, 0.16, "#2b3044", nx - 0.1, 0.52, nz - 0.05, 6);
    cyl(g, 0.1, 0.13, M("#f6e2b0", { emissive: "#f2b560", emissiveIntensity: 0.7 }), nx - 0.1, 0.67, nz - 0.05, 14, 0.06);
    box(g, 0.1, 0.07, 0.05, "#e0584a", nx + 0.1, 0.5, nz + 0.08, 0.3); box(g, 0.17, 0.03, 0.12, "#4a6fa5", nx + 0.08, 0.5, nz - 0.08, -0.2);
  }
  // on the desk: a mug of pens, books, headphones on a stand, a mouse
  cyl(g, 0.04, 0.09, "#e0584a", dx - 0.6, 0.79, dz + 0.16, 12); for (let i = 0; i < 3; i++) cyl(g, 0.006, 0.12, ["#f2c14e", "#4a6fa5", "#2f6f73"][i], dx - 0.61 + i * 0.012, 0.82, dz + 0.155 + (i % 2) * 0.012, 5);
  box(g, 0.2, 0.035, 0.26, "#3f8f6b", dx - 0.56, 0.79, dz - 0.14, 0.2); box(g, 0.18, 0.03, 0.24, "#e9c46a", dx - 0.56, 0.825, dz - 0.14, -0.1); box(g, 0.17, 0.03, 0.22, "#8a5cc7", dx - 0.55, 0.855, dz - 0.14, 0.25);
  cyl(g, 0.06, 0.015, "#2b2b33", dx + 0.28, 0.79, dz - 0.16, 12); cyl(g, 0.012, 0.24, "#2b2b33", dx + 0.28, 0.8, dz - 0.16, 6);
  { const hp = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.014, 8, 18, Math.PI), M("#2b2b33")); hp.position.set(dx + 0.28, 1.0, dz - 0.16); hp.castShadow = true; g.add(hp); for (const s of [-1, 1]) cyl(g, 0.035, 0.03, "#e0584a", dx + 0.28 + s * 0.075, 0.955, dz - 0.16, 10).rotation.z = Math.PI / 2; }
  { const ms = blob(g, 0.035, "#f1ece2", dx + 0.26, 0.805, dz + 0.16, 0.55, false); ms.scale.z = 1.5; }
  // on the floor: a backpack by the desk, a skateboard against the wall, plates, a stool, a stack of books, a pair of trainers
  { box(g, 0.3, 0.4, 0.16, "#4a6fa5", 1.2, 0, z0 + 0.2, 0.15); box(g, 0.2, 0.15, 0.05, "#6f8fc0", 1.22, 0.06, z0 + 0.3, 0.15); box(g, 0.26, 0.05, 0.14, "#394a6b", 1.2, 0.4, z0 + 0.2, 0.15); }
  { const sk = box(g, 0.2, 0.78, 0.02, "#e9c46a", 2.42, 0.06, z0 + 0.5); sk.rotation.x = -0.2; sk.rotation.y = -Math.PI / 2; for (const yy of [0.2, 0.7]) cyl(g, 0.03, 0.22, "#f1ece2", 2.37, yy, z0 + 0.5, 8).rotation.x = Math.PI / 2; }
  cyl(g, 0.13, 0.02, "#e0584a", 0.1, 0, 1.55, 18); cyl(g, 0.11, 0.02, "#f1ece2", 0.34, 0, 1.72, 18); cyl(g, 0.12, 0.018, "#e0584a", -0.3, 0.02, 1.78, 18);
  cyl(g, 0.17, 0.34, "#59605c", -1.0, 0, 1.45, 14, 0.16);
  for (let i = 0; i < 4; i++) box(g, 0.24 - i * 0.015, 0.035, 0.18, ["#4a6fa5", "#e9c46a", "#d9534f", "#2f6f73"][i], 1.75, i * 0.035, -0.9, 0.2 + i * 0.25);
  for (const s of [0, 1]) { const sh = blob(g, 0.08, "#f1ece2", 1.45 + s * 0.2, 0.05, z0 + 0.7 + s * 0.1, 0.55, false); sh.scale.z = 1.8; sh.rotation.y = 0.5 - s * 0.9; }
  // laundry basket by the dresser
  cyl(g, 0.2, 0.38, "#c9bfae", x1 - 0.42, 0, 1.55, 14, 0.24); heap(x1 - 0.42, 1.55, 0.17, 6, 31, 0.36);
  // a standing mirror against the right wall, a second poster and a clock
  { const fr = box(g, 0.04, 1.5, 0.52, "#8a5a3c", x1 - 0.1, 0.06, -0.55); fr.rotation.z = -0.07; const gl = box(g, 0.012, 1.4, 0.44, M("#cfd9df", { emissive: "#9fb0bd", emissiveIntensity: 0.35, roughness: 0.3 }), x1 - 0.125, 0.11, -0.55); gl.rotation.z = -0.07; gl.castShadow = false; }
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.66), new THREE.MeshStandardMaterial({ map: posterTex("#f6d9b8", (c) => { c.fillStyle = "#f3ead8"; c.fillRect(30, 60, 196, 240); c.fillStyle = "#e0584a"; c.beginPath(); c.moveTo(50, 250); c.lineTo(206, 250); c.lineTo(206, 215); c.lineTo(150, 195); c.lineTo(110, 130); c.lineTo(70, 130); c.lineTo(50, 200); c.fill(); c.fillStyle = "#1d2440"; c.fillRect(50, 250, 156, 16); }), roughness: 0.9 })); m.rotation.y = -Math.PI / 2; m.position.set(x1 - 0.012, 1.85, 0.5); m.receiveShadow = true; g.add(m); }
  { const ck = cyl(g, 0.15, 0.03, "#f4f1ea", 1.75, 2.2, z0 + 0.03, 20); ck.rotation.x = Math.PI / 2; box(g, 0.012, 0.1, 0.01, "#1d2440", 1.75, 2.34, z0 + 0.05); box(g, 0.07, 0.012, 0.01, "#1d2440", 1.785, 2.345, z0 + 0.05); }
  // string lights along the top of the back wall and the right wall: a sagging wire with small warm bulbs
  {
    const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.7, 0.9) }), bulbGeo = new THREE.IcosahedronGeometry(0.022, 1), wireMat = new THREE.MeshBasicMaterial({ color: "#3a2a20" });
    const swag = (a: [number, number, number], b: [number, number, number], sag: number, n: number) => {
      const pts: THREE.Vector3[] = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); }
      const curve = new THREE.CatmullRomCurve3(pts); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.004, 5), wireMat));
      for (let i = 0; i < n; i++) { const p = curve.getPoint((i + 0.5) / n); const m = new THREE.Mesh(bulbGeo, bulbMat); m.position.set(p.x, p.y - 0.03, p.z); g.add(m); }
    };
    const yT = H - 0.22; for (let i = 0; i < 4; i++) swag([x0 + 0.1 + i * 1.25, yT, z0 + 0.04], [x0 + 0.1 + (i + 1) * 1.25, yT, z0 + 0.04], 0.13, 6);
    for (let i = 0; i < 3; i++) swag([x1 - 0.04, yT, z0 + 0.1 + i * 1.4], [x1 - 0.04, yT, z0 + 0.1 + (i + 1) * 1.4], 0.13, 6);
  }
  // ceiling lamp over the middle of the room
  cyl(g, 0.22, 0.06, M("#f6efe0", { emissive: "#f2d7a0", emissiveIntensity: 0.9 }), 0.5, H - 0.07, 0.6, 20, 0.16);
  // lights: low warm sun through the window, soft fill, the desk lamp
  const sun = new THREE.DirectionalLight(night ? new THREE.Color(0.45, 0.55, 0.95) : snow ? new THREE.Color(0.86, 0.92, 1.0) : new THREE.Color(1, 0.84, 0.62), night ? 0.7 : snow ? 2.5 : 4.4); sun.position.set(x0 - 3.2, 3.3, wz - 1.1); sun.target.position.set(0.6, 0, 0.5);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 12; sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02; sun.shadow.radius = 3;
  g.add(sun, sun.target);
  g.add(new THREE.HemisphereLight(night ? new THREE.Color(0.4, 0.5, 0.9) : snow ? new THREE.Color(0.95, 0.97, 1.0) : new THREE.Color(1, 0.9, 0.78), new THREE.Color(0.7, 0.5, 0.4), night ? 0.26 : snow ? 1.2 : 0.95));
  const fill = new THREE.PointLight(new THREE.Color(1, 0.82, 0.62), night ? 0.5 : 7.5, 8, 1.5); fill.position.set(0.5, 2.45, 0.6); fill.castShadow = true; fill.shadow.mapSize.set(1024, 1024); fill.shadow.bias = -0.002; fill.shadow.normalBias = 0.03; fill.shadow.radius = 5; g.add(fill);
  const lamp = new THREE.PointLight(new THREE.Color(1, 0.72, 0.35), night ? 0 : 3.6, 3.4, 1.7); lamp.position.set(dx + 0.45, 1.05, dz + 0.1); g.add(lamp);
  const b = { x0, x1, z0, z1, h: H };
  const moveDust = dust(g, b);
  // at night somebody is asleep in the bed: a long lump under the blanket (the head is the character's own head card)
  if (night) { const lump = blob(g, 0.3, "#5d6f7d", x0 + 0.72, 0.68, z1 - 1.1, 0.5, false); lump.scale.set(1.25, 0.5, 2.9); }
  // snow blowing sideways past the window (outside the glass, in front of the bright card)
  let moveSnow: ((t: number) => void) | null = null;
  if (snow) {
    // bright flakes against a grey-blue sky, stretched along the wind so they read as streaks
    const n = 760, inst = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: night ? new THREE.Color(0.75, 0.8, 0.95) : new THREE.Color(2.3, 2.35, 2.5) }), n); inst.frustumCulled = false; g.add(inst);
    const r = rnd(41), P = Array.from({ length: n }, () => [r(), r(), r(), 0.009 + r() * 0.017, 0.7 + r() * 0.9]), ob = new THREE.Object3D();
    moveSnow = (t) => { P.forEach((p, i) => { const z = ((p[2] + t * 0.62 * p[4]) % 1) * 3.2 - 1.6, y = (((p[1] - t * 0.14 * p[4]) % 1) + 1) % 1; ob.position.set(x0 - 0.18 - p[0] * 0.95, 0.75 + y * 1.75, wz + z); ob.scale.set(p[3], p[3] * 0.8, p[3] * 3.4); ob.rotation.x = 0.22; ob.updateMatrix(); inst.setMatrixAt(i, ob.matrix); }); inst.instanceMatrix.needsUpdate = true; };
    // a white sill of snow outside and frost along the bottom of the glass
    box(g, 0.3, 0.07, ww + 0.1, "#f4f6fb", x0 - 0.2, wy - 0.02, wz);
  }
  return { root: g, tint: night ? new THREE.Color(0.44, 0.47, 0.64) : snow ? new THREE.Color(0.99, 0.97, 0.95) : new THREE.Color(1.0, 0.96, 0.9), key: sun.position.clone(), exposure: 1, bounds: b, update: (t) => { moveDust(t); moveSnow?.(t); }, parts: { note, rex, screen: scr, books }, screens };
};
