// The composition shared by every "what if" story film: a 3D set, drawn characters on cards, a hand-held camera that
// cuts or whips from shot to shot, lens effects (depth of field, bloom, colour fringes, vignette), phrase captions
// and motion-graphic overlays. A film supplies its sets, cast, shots, captions and overlays; nothing here knows a story.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer, SSAO } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ChromaticAberrationEffect, DepthOfFieldEffect, ToneMappingEffect, ToneMappingMode, VignetteEffect } from "postprocessing";
import { Puppet, PuppetState, updateCast } from "./puppet";
import { Look, HEAD_CY } from "./paper";
import { SetBuild } from "./room";
type ActorState = PuppetState;

export type V3 = [number, number, number];
export type Cam = {
  pos: V3; look: V3; fov?: number; roll?: number;
  push?: number;                    // metres a second toward the look point (negative pulls back)
  drift?: V3;                       // metres a second sideways drift of the camera
  orbit?: number;                   // degrees a second the camera sweeps round the look point (+ = to its right)
  focus?: string | V3;              // actor id (focus on the head) or a point; default = the look point
  blur?: number;                    // lens blur strength; 0 = everything sharp
  shake?: number;                   // hand-held amount, 1 = normal
};
export type Shot = {
  f0: number; f1: number; set: string; cam: Cam;
  whip?: number;                    // frames of fast move from the previous shot's camera instead of a hard cut
  actors: (lf: number, f: number) => Record<string, ActorState>;   // lf = frames since the shot began
};
export type Caption = { f0: number; f1: number; text: string };
export type FilmSpec = {
  fps: number; frames: number;
  sets: Record<string, () => SetBuild>;
  cast: { id: string; look: Look }[];
  shots: Shot[]; captions: Caption[];
  overlays?: (f: number, k: number) => React.ReactNode;
  audio?: string;
};

export const CAPTION_FONT = "WhatIfCaption", DISPLAY_FONT = "WhatIfDisplay";
let fontPromise: Promise<void> | null = null;
export const loadFonts = () => (fontPromise ??= (async () => {
  const fs = [new FontFace(CAPTION_FONT, `url(${staticFile("caption.ttf")})`, { weight: "700" }), new FontFace(DISPLAY_FONT, `url(${staticFile("display-900.woff2")})`, { weight: "900" }), new FontFace(DISPLAY_FONT, `url(${staticFile("display-800.woff2")})`, { weight: "800" })];
  for (const f of fs) { await f.load(); (document.fonts as unknown as { add(f: FontFace): void }).add(f); }
})());

export const ease = (u: number) => { const x = Math.max(0, Math.min(1, u)); return x * x * (3 - 2 * x); };
const noise = (t: number, s: number) => Math.sin(t * 1.3 + s) * 0.5 + Math.sin(t * 2.9 + s * 1.7) * 0.3 + Math.sin(t * 5.3 + s * 2.3) * 0.2;

type CamEval = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number };
const evalCam = (c: Cam, lt: number, t: number, out: CamEval) => {
  const sh = c.shake ?? 1;
  out.pos.set(...c.pos); out.look.set(...c.look);
  const dir = out.look.clone().sub(out.pos).normalize();
  out.pos.addScaledVector(dir, (c.push ?? 0.05) * lt);
  if (c.drift) out.pos.add(new THREE.Vector3(...c.drift).multiplyScalar(lt));
  if (c.orbit) { const a = (c.orbit * lt * Math.PI) / 180, dx = out.pos.x - out.look.x, dz = out.pos.z - out.look.z, cs = Math.cos(a), sn = Math.sin(a); out.pos.x = out.look.x + dx * cs + dz * sn; out.pos.z = out.look.z - dx * sn + dz * cs; }
  out.pos.x += noise(t, 1) * 0.018 * sh; out.pos.y += noise(t, 2) * 0.014 * sh; out.pos.z += noise(t, 3) * 0.018 * sh;
  out.look.x += noise(t * 0.8, 4) * 0.022 * sh; out.look.y += noise(t * 0.8, 5) * 0.018 * sh;
  out.fov = c.fov ?? 38; out.roll = (c.roll ?? 0) + noise(t * 0.6, 6) * 0.35 * sh;
  return out;
};

export const shotAt = (shots: Shot[], f: number) => { let i = shots.findIndex((s) => f >= s.f0 && f < s.f1); if (i < 0) i = f < shots[0].f0 ? 0 : shots.length - 1; return i; };

const Inner: React.FC<{ spec: FilmSpec }> = ({ spec }) => {
  const f = useCurrentFrame();
  const { camera, gl, scene } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  // which graphics device draws the frames (scripts read this line from the browser log)
  useEffect(() => { const c = gl.getContext(), e = c.getExtension("WEBGL_debug_renderer_info"); console.log("GL renderer: " + (e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : "not reported")); }, [gl]);
  const world = useMemo(() => {
    const sets: Record<string, SetBuild> = {}; const root = new THREE.Group();
    for (const [k, make] of Object.entries(spec.sets)) { sets[k] = make(); root.add(sets[k].root); }
    const cast = spec.cast.map((c, i) => new Puppet(c.id, c.look, i + 1)); cast.forEach((a) => root.add(a.root));
    return { sets, root, cast };
  }, [spec]);
  const fx = useMemo(() => {
    const dof = new DepthOfFieldEffect(cam, { worldFocusDistance: 3, worldFocusRange: 1.2, bokehScale: 4, resolutionScale: 0.5 });
    const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.5, luminanceThreshold: 0.95, luminanceSmoothing: 0.25, mipmapBlur: true, levels: 6, radius: 0.72 });
    const ca = new ChromaticAberrationEffect({ offset: new THREE.Vector2(0.0022, 0.0011), radialModulation: true, modulationOffset: 0.28 });
    const vig = new VignetteEffect({ offset: 0.3, darkness: 0.72 });
    // no film grain: per-pixel grain made the file 4x bigger and the reference has none to speak of
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
    return { dof, bloom, ca, vig, tone };
  }, [cam]);
  const ao = (getInputProps() as { ao?: boolean }).ao !== false;
  const post = useMemo(() => (
    <EffectComposer multisampling={4} enableNormalPass={ao}>
      {ao ? <SSAO blendFunction={BlendFunction.MULTIPLY} samples={32} rings={7} radius={0.06} intensity={5.5} luminanceInfluence={0.55} bias={0.045} worldDistanceThreshold={30} worldDistanceFalloff={5} worldProximityThreshold={0.28} worldProximityFalloff={0.12} resolutionScale={1} /> : <></>}
      <primitive object={fx.dof} dispose={null} />
      <primitive object={fx.bloom} dispose={null} />
      <primitive object={fx.ca} dispose={null} />
      <primitive object={fx.vig} dispose={null} />
      <primitive object={fx.tone} dispose={null} />
    </EffectComposer>
  ), [fx]);
  const tmp = useMemo(() => ({ a: { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38, roll: 0 }, b: { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 38, roll: 0 }, v: new THREE.Vector3(), fw: new THREE.Vector3() }), []);
  // ---- this frame
  const t = f / spec.fps, i = shotAt(spec.shots, f), shot = spec.shots[i], lf = f - shot.f0;
  for (const [k, s] of Object.entries(world.sets)) { s.root.visible = k === shot.set; if (k === shot.set) s.update?.(t); }
  const set = world.sets[shot.set];
  const c = evalCam(shot.cam, lf / spec.fps, t, tmp.a);
  if (shot.whip && lf < shot.whip && i > 0) {
    const p = spec.shots[i - 1], pc = evalCam(p.cam, (f - p.f0) / spec.fps, t, tmp.b), u = ease(lf / shot.whip);
    c.pos.lerpVectors(pc.pos, c.pos, u); c.look.lerpVectors(pc.look, c.look, u); c.fov = pc.fov + (c.fov - pc.fov) * u; c.roll = pc.roll + (c.roll - pc.roll) * u;
  }
  // keep the camera inside the walls: the reference lets it drift into them (blank-wall frames at 416 s, 667 s)
  { const b = set.bounds, m = 0.16; c.pos.x = Math.min(b.x1 - m, Math.max(b.x0 + m, c.pos.x)); c.pos.z = Math.min(b.z1 - m, Math.max(b.z0 + m, c.pos.z)); c.pos.y = Math.min(b.h - m, Math.max(0.12, c.pos.y)); }
  cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ((c.roll * Math.PI) / 180);
  if (cam.fov !== c.fov) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  cam.updateMatrixWorld();
  const states = shot.actors(lf, f);
  updateCast(world.cast, states, cam, f, set.tint, set.key);
  // focus distance along the view axis
  const fo = shot.cam.focus; const fp = tmp.v;
  if (typeof fo === "string" && states[fo]) fp.set(states[fo].pos[0], states[fo].pos[1] + HEAD_CY, states[fo].pos[2]); else if (Array.isArray(fo)) fp.set(...fo); else fp.copy(c.look);
  cam.getWorldDirection(tmp.fw);
  const dist = Math.max(0.4, fp.sub(cam.position).dot(tmp.fw));
  const blur = shot.cam.blur ?? 1;
  fx.dof.cocMaterial.worldFocusDistance = dist; fx.dof.cocMaterial.worldFocusRange = Math.max(0.5, dist * 0.55);
  fx.dof.bokehScale = 4.2 * blur; fx.dof.blendMode.opacity.value = blur > 0 ? 1 : 0;
  gl.toneMapping = THREE.NoToneMapping; fx.tone.blendMode.opacity.value = 1;
  scene.background = null;
  return (<><primitive object={world.root} dispose={null} />{post}</>);
};

export const CaptionLine: React.FC<{ text: string; k: number }> = ({ text, k }) => (
  <>
    {[true, false].map((stroke) => (
      <div key={String(stroke)} style={{
        position: "absolute", left: 0, right: 0, top: `${(938 / 1080) * 100}%`, transform: "translateY(-50%)", textAlign: "center",
        fontFamily: CAPTION_FONT, fontWeight: 700, fontSize: 60 * k, lineHeight: 1.1, color: stroke ? "#000" : "#fff",
        WebkitTextStroke: stroke ? `${9 * k}px #000` : undefined, filter: stroke ? `drop-shadow(${2 * k}px ${3 * k}px ${2 * k}px rgba(0,0,0,0.55))` : undefined,
      }}>{text}</div>
    ))}
  </>
);

export const makeFilm = (spec: FilmSpec) => {
  const Film: React.FC = () => {
    const f = useCurrentFrame();
    const { width, height } = useVideoConfig();
    const props = getInputProps() as { captions?: boolean; audio?: string | false; overlays?: boolean };
    const [ready, setReady] = useState(false);
    const [h] = useState(() => delayRender("fonts"));
    useEffect(() => { loadFonts().then(() => { setReady(true); continueRender(h); }); }, [h]);
    const k = width / 1920;
    const cap = spec.captions.find((c) => f >= c.f0 && f < c.f1);
    const audio = props.audio === false ? null : props.audio ?? spec.audio ?? null;
    return (
      <AbsoluteFill style={{ background: "#0d0d12" }}>
        <ThreeCanvas width={width} height={height} style={{ filter: "saturate(0.98) contrast(1.08) sepia(0.1)" }} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 38, near: 0.08, far: 200 }}>
          <Inner spec={spec} />
        </ThreeCanvas>
        {ready && props.overlays !== false && spec.overlays?.(f, k)}
        {ready && props.captions !== false && cap && <CaptionLine text={cap.text} k={k} />}
        {audio && <Audio src={staticFile(audio)} />}
      </AbsoluteFill>
    );
  };
  return Film;
};
