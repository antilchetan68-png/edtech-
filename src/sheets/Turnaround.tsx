// Turnaround sheet: every viewing direction of two characters' flat drawings, on one still.
// Rows 1 and 2: the head every 30 degrees, with the camera 17 degrees above it (the usual framing).
// Row 3: the first six from high above. Rows 4 and 5: the body every 30 degrees, in three poses.
//   node scripts/stills.mjs out/sheets/turn_ 0 1 Turnaround '{"who":"you,olive"}'    (one or two names from CAST in src/cast.ts)
import React, { useEffect, useRef, useState } from "react";
import { AbsoluteFill, continueRender, delayRender } from "remotion";
import { BODY, HEAD, Look, POSES, drawBody, drawHead } from "../engine/paper";
import { CAST } from "../cast";

const Sheet: React.FC<{ look: Look; x: number }> = ({ look, x }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const [h] = useState(() => delayRender("turnaround"));
  useEffect(() => {
    const out = ref.current!.getContext("2d")!;
    const head = document.createElement("canvas"); head.width = HEAD.w; head.height = HEAD.h;
    const body = document.createElement("canvas"); body.width = BODY.w; body.height = BODY.h;
    const yaws = [0, 30, 60, 90, 120, 150, 180, -150, -120, -90, -60, -30];
    yaws.forEach((deg, i) => {
      const col = i % 6, row = Math.floor(i / 6), yaw = (deg * Math.PI) / 180;
      drawHead(head, look, { eyes: "open", mouth: "smile" }, yaw, 0.3, 0, false, -0.6);
      out.drawImage(head, col * 150 + 8, row * 195, 134, 191);
      drawHead(head, look, { eyes: "wide", mouth: "o", sweat: true }, yaw, 0.8, 0, false, -0.6);
      if (row === 0) out.drawImage(head, col * 150 + 8, 395, 134, 191);
      drawBody(body, look, i % 3 === 1 ? POSES.hips : i % 3 === 2 ? POSES.phoneLow : POSES.idle, yaw, -0.6);
      out.drawImage(body, col * 150 + 4, 600 + row * 240, 142, 186);
      out.fillStyle = "#222"; out.font = "bold 15px sans-serif"; out.fillText(`${deg}`, col * 150 + 6, row * 195 + 16);
    });
    continueRender(h);
  }, [h, look]);
  return <canvas ref={ref} width={900} height={1080} style={{ position: "absolute", left: x, top: 0 }} />;
};

export const Turnaround: React.FC<{ who?: string }> = ({ who = "you,olive" }) => {
  const looks = who.split(",").slice(0, 2).map((w) => { const l = CAST[w.trim()]; if (!l) throw new Error(`no character "${w}" in CAST (src/cast.ts): ${Object.keys(CAST).join(", ")}`); return l; });
  return (
    <AbsoluteFill style={{ background: "#d9cdb8" }}>
      {looks.map((look, i) => <Sheet key={i} look={look} x={30 + i * 960} />)}
    </AbsoluteFill>
  );
};
