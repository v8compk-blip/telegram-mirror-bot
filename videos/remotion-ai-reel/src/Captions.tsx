import React from "react";
import { useCurrentFrame } from "remotion";
import { C, FPS, fontFamily } from "./theme";

type Word = { w: string; s: number; e: number };
const norm = (w: string) => w.replace(/[,.!?]/g, "").toLowerCase();

// karaoke captions: words appear as spoken, in chunks of up to 4; active word bold, key words boxed
export const Captions: React.FC<{ words: Word[]; highlight: string[] }> = ({ words, highlight }) => {
  const t = useCurrentFrame() / FPS;
  const hl = new Set(highlight.map(norm));
  const chunks: Word[][] = [];
  for (let i = 0; i < words.length; i += 4) chunks.push(words.slice(i, i + 4));
  let ci = 0;
  chunks.forEach((c, i) => { if (c[0].s - 0.05 <= t) ci = i; });
  const chunk = chunks[ci] ?? [];
  const shown = chunk.filter((w) => w.s - 0.05 <= t);
  if (!shown.length || t > chunk[chunk.length - 1].e + 0.6) return null;
  const active = shown[shown.length - 1];
  return (
    <div style={{
      position: "absolute", top: 150, left: 60, right: 60, display: "flex", justifyContent: "center", flexWrap: "wrap",
      gap: "6px 16px", fontFamily, fontSize: 56, lineHeight: 1.25,
    }}>
      {shown.map((w, i) => {
        const isActive = w === active;
        const isHl = hl.has(norm(w.w));
        return (
          <span key={i} style={{
            fontWeight: isActive ? 800 : 600, color: isHl ? C.accent : isActive ? C.ink : C.grey,
            background: isHl && isActive ? C.accentSoft : "transparent", padding: "0 10px", borderRadius: 14,
          }}>{w.w}</span>
        );
      })}
    </div>
  );
};
