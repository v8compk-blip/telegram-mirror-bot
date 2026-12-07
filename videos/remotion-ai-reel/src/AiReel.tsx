import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import timeline from "./timeline.json";
import { C, FPS, fontFamily } from "./theme";
import { Captions } from "./Captions";
import { Character } from "./Character";
import { Chips } from "./Icons";
import { Breakdown, Cta, Edit, Morning, Night, Rehook, Scan, Script, Week, SceneProps } from "./Scenes";

const SCENES: Record<string, { C: React.FC<SceneProps>; icons: string[] }> = {
  night: { C: Night, icons: ["moon", "clock", "spark", "bell", "star", "bolt"] },
  scan: { C: Scan, icons: ["search", "film", "play", "heart", "star", "wave"] },
  breakdown: { C: Breakdown, icons: ["film", "bolt", "cc", "clock", "check", "chat"] },
  script: { C: Script, icons: ["doc", "spark", "star", "mic", "check", "bolt"] },
  rehook: { C: Rehook, icons: ["bolt", "star", "spark", "film", "mic", "wave"] },
  edit: { C: Edit, icons: ["mic", "film", "cc", "wave", "check", "play"] },
  morning: { C: Morning, icons: ["clock", "phone", "bell", "check", "spark", "send"] },
  week: { C: Week, icons: ["cal", "check", "star", "film", "bolt", "heart"] },
  cta: { C: Cta, icons: ["chat", "send", "link", "heart", "spark", "check"] },
};
const norm = (w: string) => w.replace(/[,.!?]/g, "").toLowerCase();

export const AiReel: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const words = timeline.scenes.flatMap((s) => s.words);
  const hl = new Set(timeline.highlight.map(norm));
  const cur = [...words].reverse().find((w) => w.s <= t);
  const point = !!cur && hl.has(norm(cur.w)) && t < cur.e + 0.5;
  const drift = Math.sin(f / 90) * 6;
  return (
    <AbsoluteFill style={{ fontFamily, background: `linear-gradient(${172 + drift}deg, #ece8ff 0%, #ffe8ef 52%, #e2f5ef 100%)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(255,255,255,0.7), transparent 60%)" }} />
      {timeline.scenes.map((s) => {
        const from = Math.round(s.from * FPS);
        const dur = Math.round(s.to * FPS) - from;
        const def = SCENES[s.id];
        const local = s.words.map((w) => ({ w: w.w, s: Math.round(w.s * FPS) - from, e: Math.round(w.e * FPS) - from }));
        return (
          <Sequence key={s.id} from={from} durationInFrames={dur} name={s.id}>
            <def.C dur={dur} words={local} />
            <Chips icons={def.icons} />
          </Sequence>
        );
      })}
      <Character mouth={timeline.mouth[f] ?? 0} point={point} />
      <Captions words={words} highlight={timeline.highlight} />
      <div style={{ position: "absolute", top: 72, left: 0, right: 0, textAlign: "center", fontSize: 26, letterSpacing: 6,
        color: C.accentDeep, opacity: 0.55, fontWeight: 700 }}>AI REEL STUDIO</div>
      <Audio src={staticFile("voice_mix.wav")} />
    </AbsoluteFill>
  );
};
