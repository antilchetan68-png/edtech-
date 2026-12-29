// Head-turn sheet: one character's head, large, at small steps of turn, seen from 17 degrees above (the usual framing).
// Row 1: the front drawing from -50 to +50 degrees. Row 2: 60 degrees, then the side and back drawings.
// Look at it after any change to a character, before rendering film:
//   node scripts/stills.mjs out/sheets/head_ 0 1 HeadTurns '{"who":"olive"}'      (a name from CAST in src/cast.ts)
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { HEAD, drawHead } from "../engine/paper";
import { CAST } from "../cast";

const ROWS: number[][] = [[-50, -25, 0, 25, 50], [60, 90, 120, 150, 180]];

export const HeadTurns: React.FC<{ who?: string }> = ({ who = "you" }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("headturns"));
  const look = CAST[who];
  if (!look) throw new Error(`no character "${who}" in CAST (src/cast.ts): ${Object.keys(CAST).join(", ")}`);
  useEffect(() => {
    const out = ref.current!.getContext("2d")!;
    const head = document.createElement("canvas"); head.width = HEAD.w; head.height = HEAD.h;
    const part = look.hair.kind === "long" ? 1 : 0.7;                     // long hair needs the whole height of the drawing
    const W = 376, Hh = ((W * HEAD.h) / HEAD.w) * part;
    ROWS.forEach((row, r) => row.forEach((deg, i) => {
      drawHead(head, look, r === 0 && i % 2 ? { eyes: "wide", mouth: "o", sweat: true } : { eyes: "open", mouth: "smile" }, (deg * Math.PI) / 180, 0.3, 0, false, -0.6);
      out.drawImage(head, 0, 0, HEAD.w, HEAD.h * part, i * 384 + 4, r * 520 + 40, W, Hh);
      out.fillStyle = "#222"; out.font = "bold 24px sans-serif"; out.fillText(`${deg}°`, i * 384 + 14, r * 520 + 34);
    }));
    continueRender(h);
  }, [h, look]);
  return (
    <AbsoluteFill style={{ background: "#d9cdb8" }}>
      <canvas ref={ref} width={1920} height={1080} />
    </AbsoluteFill>
  );
};
