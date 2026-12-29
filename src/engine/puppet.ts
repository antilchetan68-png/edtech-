// A paper-doll character standing in the 3D room: flat drawings on cards.
// The BODY card stands upright and turns about the vertical axis to face the camera; the HEAD card is pinned at the
// neck and faces the camera fully; an arm that crosses the head gets a third card. The drawings themselves change
// with the viewing direction (paper.ts): the body is drawn turned by the angle between the character's facing and
// the camera, the head by that angle plus its own turn, and from how far above the camera looks.
// The cards throw shadows into the room; the shading on the characters is drawn, on the side away from the room's light.
import * as THREE from "three";
import { BODY, HEAD, HEAD_CY, HEAD_R, HIP_Y, SHINS, Face, Look, Pose, drawBody, drawHead, drawShins } from "./paper";

export type PuppetState = {
  pos: [number, number, number];
  facing: number;                       // degrees about the vertical axis; 0 = looking toward +Z, 90 = toward +X
  pose: Pose; face: Face;
  talk?: boolean;
  head?: [number, number, number];      // head turn, nod and tilt in degrees, relative to the body
  hide?: boolean;
  headOnly?: boolean;                   // show the head alone (lying in bed under a blanket)
};

const blobTex = (() => { let t: THREE.CanvasTexture | null = null; return () => {
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = cv.height = 128; const c = cv.getContext("2d")!;
  const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, "rgba(0,0,0,0.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  t = new THREE.CanvasTexture(cv); return t; }; })();

const TALK = [1, 4, 2, 1, 4, 3, 4, 2];
const D = Math.PI / 180, v = new THREE.Vector3(), right = new THREE.Vector3(), lv = new THREE.Vector3();
const q = (x: number, step: number) => Math.round(x / step) * step;

export class Puppet {
  root = new THREE.Group();
  private cv = { body: document.createElement("canvas"), head: document.createElement("canvas"), arms: document.createElement("canvas") };
  private tex: Record<"body" | "head" | "arms", THREE.CanvasTexture>;
  private body: THREE.Mesh; private head: THREE.Mesh; private arms: THREE.Mesh; private blob: THREE.Mesh;
  private key = { body: "", head: "", arms: "", shins: "" };
  // a seated character's lower half: two thighs lying on the seat (real boxes with an inked hull) and a card with
  // the shins, all inside a group that points the way the character faces
  private seat = new THREE.Group(); private shinCv = document.createElement("canvas"); private shinTex: THREE.CanvasTexture; private shins: THREE.Mesh; private thighs: THREE.Mesh[] = [];
  constructor(public id: string, public look: Look, private seed = 0) {
    this.cv.body.width = this.cv.arms.width = BODY.w; this.cv.body.height = this.cv.arms.height = BODY.h; this.cv.head.width = HEAD.w; this.cv.head.height = HEAD.h;
    const tex = (cv: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };
    this.tex = { body: tex(this.cv.body), head: tex(this.cv.head), arms: tex(this.cv.arms) };
    const mat = (t: THREE.Texture) => new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.04, depthWrite: true, side: THREE.DoubleSide });
    const caster = (m: THREE.Mesh, t: THREE.Texture) => { m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide }); m.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }); };
    const bw = BODY.w / BODY.pxPerM, bh = BODY.h / BODY.pxPerM;
    const bodyGeo = new THREE.PlaneGeometry(bw, bh).translate(0, bh / 2 - BODY.footY / BODY.pxPerM, 0);
    this.body = new THREE.Mesh(bodyGeo, mat(this.tex.body)); caster(this.body, this.tex.body);
    this.arms = new THREE.Mesh(bodyGeo, mat(this.tex.arms)); this.arms.visible = false;
    // the head's centre sits below the middle of its canvas (room above for the hat), so the card is lifted by that much
    const hw = (HEAD.w / HEAD.r) * HEAD_R, hh = (HEAD.h / HEAD.r) * HEAD_R;
    this.head = new THREE.Mesh(new THREE.PlaneGeometry(hw, hh).translate(0, (HEAD.cy - 0.5) * hh, 0), mat(this.tex.head)); caster(this.head, this.tex.head);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: 0.6 }));
    this.blob.position.y = 0.012; this.blob.renderOrder = 1;
    this.root.add(this.blob, this.body, this.head, this.arms);
    this.shinCv.width = SHINS.w; this.shinCv.height = SHINS.h; this.shinTex = tex(this.shinCv);
    const sw = SHINS.w / BODY.pxPerM, shh = SHINS.h / BODY.pxPerM;
    this.shins = new THREE.Mesh(new THREE.PlaneGeometry(sw, shh).translate(0, shh / 2 - SHINS.footY / BODY.pxPerM, 0), mat(this.shinTex)); caster(this.shins, this.shinTex);
    for (const k of [-1, 1]) {
      const geo = new THREE.BoxGeometry(0.128, 0.112, 1).translate(0, 0, 0.5);
      const fill = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: look.legs.light })); fill.position.set(k * 0.078, HIP_Y - 0.05, 0); fill.castShadow = true; fill.userData.base = new THREE.Color(look.legs.light);
      const hull = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: look.ink, side: THREE.BackSide })); hull.position.copy(fill.position); hull.userData.base = new THREE.Color(look.ink); hull.userData.hull = true;
      this.thighs.push(fill, hull); this.seat.add(hull, fill);
    }
    this.seat.add(this.shins); this.seat.visible = false; this.root.add(this.seat);
    this.root.scale.setScalar((look.height ?? 1.6) / 1.6);
  }
  /** tint multiplies the drawings (the room's light colour). order = draw order among characters, far ones first.
   *  key = where the room's main light is, so the drawn shading falls on the side away from it. */
  update(s: PuppetState, cam: THREE.PerspectiveCamera, frame: number, tint: THREE.Color, order: number, key?: THREE.Vector3) {
    this.root.visible = !s.hide; if (s.hide) return;
    const k = this.root.scale.x;
    this.root.position.set(...s.pos);
    v.set(cam.position.x - s.pos[0], 0, cam.position.z - s.pos[2]); const dist = v.length() || 1; v.divideScalar(dist);
    right.set(1, 0, 0).applyQuaternion(cam.quaternion); right.y = 0; right.normalize();
    const f = s.facing * D, fx = Math.sin(f), fz = Math.cos(f);
    const yawBody = Math.atan2(fx * right.x + fz * right.z, fx * v.x + fz * v.z);       // 0 = facing the camera, + = turned toward screen right
    const yawHead = yawBody + (s.head?.[0] ?? 0) * D;
    const up = Math.max(-0.5, Math.min(1, Math.atan2(cam.position.y - (s.pos[1] + HEAD_CY * k), dist) / 1.0)) + Math.max(-0.2, Math.min(0.3, -(s.head?.[1] ?? 0) / 60));
    let light = -0.6; if (key) { lv.set(key.x - s.pos[0], 0, key.z - s.pos[2]).normalize(); light = Math.max(-1, Math.min(1, lv.dot(right) * 1.3)); }
    // The drawings are redrawn in small steps. Coarse steps (they were 2 degrees of turn, 3.5 of camera height, a
    // quarter of the light's swing) made the hat, hair and face jump while the camera pushed in: the head flickered.
    const yB = q(yawBody, 0.02), yH = q(yawHead, 0.01), uQ = q(Math.max(-0.5, Math.min(1, up)), 0.008), lQ = q(light, 0.04);
    // body
    this.body.visible = !s.headOnly;
    this.body.rotation.y = Math.atan2(v.x, v.z);
    const bKey = JSON.stringify([s.pose, yB, lQ]);
    if (bKey !== this.key.body) { drawBody(this.cv.body, this.look, s.pose, yB, lQ); this.tex.body.needsUpdate = true; this.key.body = bKey; }
    const breathe = Math.sin((frame + this.seed * 17) / 19) * 0.005;
    this.body.scale.set(1, 1 + breathe, 1);
    const front = Math.cos(yB) > -0.15 && (s.pose.frontL || s.pose.frontR);
    this.arms.visible = !!front && !s.headOnly; this.blob.visible = !s.headOnly && s.pose.sit === undefined;
    this.seat.visible = s.pose.sit !== undefined && !s.headOnly;
    if (this.seat.visible) {
      const fwd = s.pose.sit!, floor = -s.pos[1] / k;                               // the floor, in the figure's own metres
      this.seat.rotation.y = f;
      for (const t of this.thighs) { const hull = !!t.userData.hull; t.scale.set(hull ? 1.09 : 1, hull ? 1.1 : 1, fwd + (hull ? 0.012 : 0)); (t.material as THREE.MeshBasicMaterial).color.copy(t.userData.base as THREE.Color).multiply(tint); }
      this.shins.position.set(0, floor, fwd + 0.014); this.shins.rotation.y = this.body.rotation.y - f; this.shins.scale.set(1, (HIP_Y + 0.012 - floor) / SHINS.len, 1);
      const sKey = JSON.stringify([yB, lQ]);
      if (sKey !== this.key.shins) { drawShins(this.shinCv, this.look, yB, lQ); this.shinTex.needsUpdate = true; this.key.shins = sKey; }
      (this.shins.material as THREE.MeshBasicMaterial).color.copy(tint); this.shins.renderOrder = 10 + order * 3;
    }
    if (front) {
      if (bKey !== this.key.arms) { drawBody(this.cv.arms, this.look, s.pose, yB, lQ, "front"); this.tex.arms.needsUpdate = true; this.key.arms = bKey; }
      this.arms.rotation.y = this.body.rotation.y; this.arms.scale.copy(this.body.scale); this.arms.position.set(v.x * 0.07, 0, v.z * 0.07);
    }
    // head: pinned at the neck, faces the camera, rides the lean
    const lean = (s.pose.lean ?? 0) * D;
    const hy = HEAD_CY * (1 + breathe) + Math.sin((frame + this.seed * 31) / 23) * 0.003;
    const leanX = Math.sin(lean) * (hy - HIP_Y);
    this.head.position.set(right.x * leanX + v.x * 0.03, hy, right.z * leanX + v.z * 0.03);
    this.head.lookAt(cam.position.x, cam.position.y, cam.position.z);
    this.head.rotateZ(-(s.head?.[2] ?? 0) * D - lean * 0.6);
    const talk = s.talk ? TALK[Math.floor((frame + this.seed * 5) / 3) % TALK.length] : 0;
    const blink = (frame + this.seed * 37) % (84 + ((this.seed * 13) % 40)) < 4;
    const hKey = JSON.stringify([s.face, yH, uQ, talk, blink, lQ]);
    if (hKey !== this.key.head) { drawHead(this.cv.head, this.look, s.face, yH, uQ, talk, blink, lQ); this.tex.head.needsUpdate = true; this.key.head = hKey; }
    for (const m of [this.body, this.head, this.arms]) (m.material as THREE.MeshBasicMaterial).color.copy(tint);
    this.body.renderOrder = 10 + order * 3; this.head.renderOrder = 11 + order * 3; this.arms.renderOrder = 12 + order * 3;
  }
}

/** update every character with the far ones first, so nearer cards draw over them */
export const updateCast = (cast: Puppet[], states: Record<string, PuppetState>, cam: THREE.PerspectiveCamera, frame: number, tint: THREE.Color, key?: THREE.Vector3) => {
  const d = (a: Puppet) => { const s = states[a.id]; return s && !s.hide ? (s.pos[0] - cam.position.x) ** 2 + (s.pos[1] - cam.position.y) ** 2 + (s.pos[2] - cam.position.z) ** 2 : 0; };
  [...cast].sort((a, b) => d(b) - d(a)).forEach((a, i) => { const s = states[a.id]; if (!s) { a.root.visible = false; return; } a.update(s, cam, frame, tint, i, key); });
};
