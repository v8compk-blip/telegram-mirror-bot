import React from "react";
import { AbsoluteFill, interpolate, Sequence, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import timeline from "./free_tools_timeline.json";
import { C, FPS, clamp, enter, fontFamily, pop } from "./theme";
import { Captions } from "./Captions";
import { Character } from "./Character";
import { Chips, Icon } from "./Icons";
import { cardStyle, Pill, SceneProps, Stage, wAt } from "./Scenes";

// ---------------------------------------------------------------- shared: tool header
const TOOL_COLORS = ["#4f46e5", "#db2777", "#0891b2", "#ea580c", "#16a34a"];
const ToolHead: React.FC<{ n: number; name: string; tag: string; at: number }> = ({ n, name, tag, at }) => {
  const f = useCurrentFrame();
  const col = TOOL_COLORS[n - 1];
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 24, marginBottom: 30 }}>
      <span style={{ width: 104, height: 104, borderRadius: 30, background: col, color: "#fff", fontSize: 60, fontWeight: 800,
        display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${pop(f, 0)}) rotate(${(1 - pop(f, 0)) * -30}deg)` }}>{n}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 62, fontWeight: 800, lineHeight: 1.05, color: C.ink, opacity: enter(f, at - 4) }}>{name}</div>
        <div style={{ fontSize: 26, fontWeight: 600, color: C.grey, marginTop: 4 }}>{tag}</div>
      </div>
      <span style={{ transform: `scale(${pop(f, at + 6)})` }}><Pill text="FREE" bg={C.greenSoft} color={C.green} icon="check" size={28} /></span>
    </div>
  );
};

const ToolCard: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const f = useCurrentFrame();
  return <Stage><div style={cardStyle(f, dur)}>{children}</div></Stage>;
};

// ---------------------------------------------------------------- 0 hook
const Hook: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const out = clamp(f, dur - 8, dur);
  const gh = wAt(words, 6, 40), mi = wAt(words, 9, 60);
  const strike = clamp(f, mi - 4, mi + 6);
  return (
    <Stage><div style={{ textAlign: "center", fontFamily, opacity: 1 - out, transform: `translateY(${-out * 40}px)` }}>
      <div style={{ fontSize: 300, fontWeight: 800, lineHeight: 0.9, color: C.accent, transform: `scale(${pop(f, wAt(words, 1, 4))})`,
        WebkitTextStroke: "8px #fff", paintOrder: "stroke fill" }}>5</div>
      <div style={{ fontSize: 96, fontWeight: 800, color: C.ink, lineHeight: 1.05, transform: `scale(${pop(f, wAt(words, 2, 8))})` }}>
        <span style={{ background: C.green, color: "#fff", padding: "0 24px", borderRadius: 24 }}>FREE</span> AI TOOLS</div>
      <div style={{ display: "flex", justifyContent: "center", gap: 18, margin: "50px 0" }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} style={{ width: 120, height: 120, borderRadius: 32, background: TOOL_COLORS[i], color: "#fff", fontSize: 60, fontWeight: 800,
            display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${pop(f, 14 + i * 4)}) rotate(${Math.sin((f + i * 20) / 14) * 5}deg)` }}>?</span>
        ))}
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 26, fontSize: 64, fontWeight: 800 }}>
        <span style={{ position: "relative", color: C.grey, opacity: enter(f, gh) }}>GHANTE
          <span style={{ position: "absolute", left: -8, top: "52%", height: 10, borderRadius: 5, background: "#ef4444", width: `${strike * 108}%` }} /></span>
        <span style={{ opacity: enter(f, mi - 2) }}><Icon name="bolt" size={64} color={C.amber} fill={C.amber} /></span>
        <span style={{ color: C.green, transform: `scale(${pop(f, mi)})`, display: "inline-block" }}>MINUTE</span>
      </div>
    </div></Stage>
  );
};

// ---------------------------------------------------------------- 1 ChatGPT: chat that writes for you
const ChatGPT: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const ask = wAt(words, 3, 25);
  const reply = "Ghanton ka kaam ab minton mein. Ye 5 free AI tools try karo aur time bachao!";
  const tStart = ask + 10, tEnd = Math.min(dur - 14, wAt(words, 8, dur - 20) + 10);
  const shown = reply.slice(0, Math.floor(clamp(f, tStart, tEnd) * reply.length));
  const typing = f >= ask + 4 && f < tStart;
  const items = [["SCRIPT", 3], ["CAPTION", 4], ["EMAIL", 6]] as const;
  return (
    <ToolCard dur={dur}>
      <ToolHead n={1} name="ChatGPT" tag="Likhne ka kaam" at={wAt(words, 2, 8)} />
      <div style={{ background: "#f4f3fb", borderRadius: 32, padding: 28, minHeight: 330 }}>
        <div style={{ display: "flex", justifyContent: "flex-end", opacity: enter(f, ask - 6), transform: `translateY(${(1 - enter(f, ask - 6)) * 20}px)` }}>
          <span style={{ background: C.accent, color: "#fff", fontSize: 32, fontWeight: 600, padding: "16px 26px", borderRadius: "28px 28px 6px 28px" }}>
            Reel ka caption likho</span>
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 22, alignItems: "flex-start", opacity: enter(f, ask + 4) }}>
          <span style={{ width: 56, height: 56, borderRadius: 28, background: C.ink, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="spark" size={32} color="#fff" stroke={2.6} /></span>
          <span style={{ background: "#fff", fontSize: 32, fontWeight: 600, lineHeight: 1.35, padding: "16px 24px", borderRadius: "6px 28px 28px 28px", color: C.ink, maxWidth: 680 }}>
            {typing ? <span style={{ letterSpacing: 6, color: C.grey }}>{".".repeat(1 + (Math.floor(f / 5) % 3))}</span> : shown}
            {!typing && shown.length < reply.length && <span style={{ opacity: f % 14 < 7 ? 1 : 0 }}>|</span>}
          </span>
        </div>
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 28, justifyContent: "center" }}>
        {items.map(([t, i]) => <span key={t} style={{ transform: `scale(${pop(f, wAt(words, i, 30))})` }}><Pill text={t} bg={C.accentSoft} color={C.accent} icon="check" size={28} /></span>)}
      </div>
    </ToolCard>
  );
};

// ---------------------------------------------------------------- 2 remove bg: background wipes away
const Person: React.FC = () => (
  <svg width="260" height="330" viewBox="0 0 260 330" style={{ position: "absolute", left: "50%", bottom: 0, transform: "translateX(-50%)" }}>
    <path d="M30 330 C30 240 70 210 130 210 C190 210 230 240 230 330Z" fill="#7c3aed" />
    <rect x="112" y="170" width="36" height="48" rx="12" fill="#e9a77d" />
    <ellipse cx="130" cy="120" rx="62" ry="72" fill="#f1b88f" />
    <path d="M66 110 C64 50 110 36 132 38 C176 40 200 70 194 112 C186 84 160 74 130 74 C100 74 78 86 66 110Z" fill="#2b1d16" />
    <circle cx="108" cy="124" r="7" fill="#2b1d16" /><circle cx="152" cy="124" r="7" fill="#2b1d16" />
    <path d="M112 156 Q130 170 148 156" stroke="#a0522d" strokeWidth="6" fill="none" strokeLinecap="round" />
  </svg>
);
const RemoveBg: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const click = wAt(words, 5, 40);
  const wipe = clamp(f, click + 4, click + 26);
  const press = f > click - 2 && f < click + 5 ? 0.9 : 1;
  const checker = "repeating-conic-gradient(#e5e7eb 0% 25%, #ffffff 0% 50%) 0 0 / 44px 44px";
  return (
    <ToolCard dur={dur}>
      <ToolHead n={2} name="remove.bg" tag="Photo ka background" at={wAt(words, 2, 8)} />
      <div style={{ position: "relative", height: 420, borderRadius: 32, overflow: "hidden", background: checker }}>
        <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 0 0 ${wipe * 100}%)`,
          background: "linear-gradient(180deg,#7dd3fc 0%,#bae6fd 55%,#86efac 55%,#4ade80 100%)" }}>
          <div style={{ position: "absolute", left: 80, top: 60, width: 110, height: 110, borderRadius: 55, background: "#fde047" }} />
          <div style={{ position: "absolute", right: 60, top: 150, width: 0, height: 0, borderLeft: "120px solid transparent", borderRight: "120px solid transparent", borderBottom: "140px solid #64748b" }} />
          <div style={{ position: "absolute", left: 30, top: 170, width: 0, height: 0, borderLeft: "100px solid transparent", borderRight: "100px solid transparent", borderBottom: "120px solid #94a3b8" }} />
        </div>
        <Person />
        {wipe > 0 && wipe < 1 && <div style={{ position: "absolute", top: 0, bottom: 0, left: `${wipe * 100}%`, width: 8, background: "#fff",
          boxShadow: "0 0 30px 10px rgba(255,255,255,0.9)" }} />}
        <span style={{ position: "absolute", right: 22, top: 22, transform: `scale(${pop(f, click + 26)})` }}>
          <Pill text="GAYAB!" bg={C.ink} color="#fff" size={28} icon="check" /></span>
      </div>
      <div style={{ display: "flex", justifyContent: "center", marginTop: 28 }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 14, background: TOOL_COLORS[1], color: "#fff", fontSize: 36, fontWeight: 800,
          padding: "18px 44px", borderRadius: 999, transform: `scale(${press * enter(f, click - 14)})`, boxShadow: "0 14px 30px rgba(219,39,119,0.35)" }}>
          <Icon name="image" size={40} color="#fff" stroke={2.6} /> 1 CLICK</span>
      </div>
    </ToolCard>
  );
};

// ---------------------------------------------------------------- 3 CapCut: auto captions appear on a clip
const CapCut: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const on = wAt(words, 3, 25);
  const sub = ["Ye", "captions", "khud", "lag", "gaye!"];
  const subStart = wAt(words, 8, 60) - 10;
  const k = Math.floor(clamp(f, subStart, subStart + 30) * sub.length);
  const prog = clamp(f, 0, dur);
  return (
    <ToolCard dur={dur}>
      <ToolHead n={3} name="CapCut" tag="Video editing" at={wAt(words, 2, 8)} />
      <div style={{ position: "relative", height: 400, borderRadius: 32, overflow: "hidden", background: "linear-gradient(160deg,#0f172a,#334155)" }}>
        <div style={{ position: "absolute", left: "50%", top: 70, transform: "translateX(-50%)", width: 120, height: 120, borderRadius: 60,
          background: "rgba(255,255,255,0.15)", display: "flex", alignItems: "center", justifyContent: "center", opacity: k > 0 ? 0.3 : 1 }}>
          <Icon name="play" size={56} color="#fff" fill="#fff" /></div>
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 70, textAlign: "center", fontSize: 50, fontWeight: 800 }}>
          {sub.slice(0, k).map((w, i) => (
            <span key={i} style={{ display: "inline-block", margin: "0 8px", color: i === k - 1 ? "#fde047" : "#fff",
              transform: `scale(${pop(f, subStart + i * 6)})`, WebkitTextStroke: "3px #000", paintOrder: "stroke fill" }}>{w}</span>
          ))}
        </div>
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 30, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.25)" }}>
          <div style={{ width: `${prog * 100}%`, height: "100%", borderRadius: 4, background: "#fff" }} /></div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginTop: 28, fontSize: 36, fontWeight: 800, opacity: enter(f, on - 8) }}>
        <Icon name="cc" size={46} color={C.ink} stroke={2.4} /> AUTO CAPTIONS
        <span style={{ width: 110, height: 60, borderRadius: 30, background: f > on ? C.green : "#cbd5e1", position: "relative" }}>
          <span style={{ position: "absolute", top: 6, left: 6 + clamp(f, on, on + 6) * 50, width: 48, height: 48, borderRadius: 24, background: "#fff" }} /></span>
      </div>
    </ToolCard>
  );
};

// ---------------------------------------------------------------- 4 re-hook
const Rehook: React.FC<SceneProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const a = pop(f, 0), b = pop(f, 8);
  const shake = f < 22 ? Math.sin(f * 2.2) * (22 - f) * 0.5 : 0;
  const out = clamp(f, dur - 6, dur);
  return (
    <Stage><div style={{ textAlign: "center", fontFamily, opacity: 1 - out }}>
      <div style={{ fontSize: 120, fontWeight: 800, color: C.ink, lineHeight: 1, transform: `scale(${a}) translateX(${shake}px)` }}>AAKHRI DO</div>
      <div style={{ fontSize: 150, fontWeight: 800, color: C.accent, lineHeight: 1.15, marginTop: 14, transform: `scale(${b}) rotate(-4deg)`,
        WebkitTextStroke: "6px #fff", paintOrder: "stroke fill" }}>SAB SE<br />KAMAAL!</div>
      <div style={{ display: "flex", justifyContent: "center", gap: 24, marginTop: 40 }}>
        {[3, 4].map((i, j) => <span key={i} style={{ width: 130, height: 130, borderRadius: 34, background: TOOL_COLORS[i], color: "#fff", fontSize: 70,
          fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${pop(f, 14 + j * 5)})` }}>{i + 1}</span>)}
      </div>
    </div></Stage>
  );
};

// ---------------------------------------------------------------- 5 Perplexity: answer with sources
const Perplexity: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const q = "Pakistan mein freelancing kaise shuru karein?";
  const typed = q.slice(0, Math.floor(clamp(f, wAt(words, 3, 20) - 6, wAt(words, 4, 30) + 4) * q.length));
  const ans = wAt(words, 5, 40), src = wAt(words, 6, 50);
  const lines = [92, 84, 96, 60];
  return (
    <ToolCard dur={dur}>
      <ToolHead n={4} name="Perplexity" tag="Research aur sawal" at={wAt(words, 2, 8)} />
      <div style={{ display: "flex", alignItems: "center", gap: 16, border: `3px solid ${C.line}`, borderRadius: 26, padding: "18px 24px" }}>
        <Icon name="search" size={40} color={TOOL_COLORS[3]} stroke={2.6} />
        <span style={{ fontSize: 31, fontWeight: 600, flex: 1 }}>{typed}<span style={{ opacity: f % 20 < 10 ? 1 : 0 }}>|</span></span>
      </div>
      <div style={{ marginTop: 28, padding: "0 6px" }}>
        {lines.map((w, i) => (
          <div key={i} style={{ height: 24, borderRadius: 12, background: "#e2e8f0", margin: "18px 0", width: `${w * clamp(f, ans + i * 4, ans + i * 4 + 12)}%` }} />
        ))}
      </div>
      <div style={{ display: "flex", gap: 14, marginTop: 26 }}>
        {["1", "2", "3"].map((s, i) => (
          <span key={s} style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "#fff7ed", border: `3px solid #fed7aa`, borderRadius: 18,
            padding: "10px 18px", fontSize: 26, fontWeight: 700, color: TOOL_COLORS[3], transform: `scale(${pop(f, src + i * 5)})` }}>
            <Icon name="link" size={28} color={TOOL_COLORS[3]} stroke={2.6} /> Source {s}</span>
        ))}
      </div>
    </ToolCard>
  );
};

// ---------------------------------------------------------------- 6 NotebookLM: PDF -> podcast
const NotebookLM: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const pdf = wAt(words, 4, 30), pod = wAt(words, 9, 70);
  const arrow = clamp(f, pdf + 10, pod);
  const live = f > pod - 4;
  return (
    <ToolCard dur={dur}>
      <ToolHead n={5} name="NotebookLM" tag="Notes aur study" at={wAt(words, 2, 8)} />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <div style={{ width: 220, height: 280, borderRadius: 26, background: "#fef2f2", border: "4px solid #fecaca", position: "relative",
          transform: `scale(${pop(f, pdf - 4)})`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <Icon name="doc" size={96} color="#dc2626" stroke={1.8} />
          <span style={{ background: "#dc2626", color: "#fff", fontWeight: 800, fontSize: 30, padding: "4px 20px", borderRadius: 12 }}>PDF</span>
        </div>
        <div style={{ flex: 1, height: 10, borderRadius: 5, background: "#e2e8f0", position: "relative" }}>
          <div style={{ width: `${arrow * 100}%`, height: "100%", borderRadius: 5, background: TOOL_COLORS[4] }} />
          <span style={{ position: "absolute", top: -28, left: `calc(${arrow * 100}% - 30px)`, opacity: arrow > 0 ? 1 : 0 }}>
            <Icon name="spark" size={60} color={TOOL_COLORS[4]} stroke={2.6} /></span>
        </div>
        <div style={{ width: 330, borderRadius: 30, background: "linear-gradient(160deg,#052e16,#166534)", padding: 24, color: "#fff",
          transform: `scale(${pop(f, pod - 4)})`, boxSizing: "border-box" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 26, fontWeight: 800 }}><Icon name="mic" size={34} color="#86efac" stroke={2.6} /> PODCAST</div>
          <div style={{ display: "flex", gap: 10, margin: "18px 0" }}>
            {["#fbbf24", "#60a5fa"].map((c, i) => <span key={i} style={{ width: 62, height: 62, borderRadius: 31, background: c,
              boxShadow: live && Math.floor(f / 20) % 2 === i ? "0 0 0 6px rgba(134,239,172,0.6)" : "none" }} />)}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, height: 70 }}>
            {Array.from({ length: 14 }).map((_, i) => (
              <span key={i} style={{ width: 10, borderRadius: 5, background: "#86efac",
                height: live ? 14 + 50 * Math.abs(Math.sin(f / 4 + i * 1.3)) * (0.5 + 0.5 * Math.sin(i)) : 10 }} />
            ))}
          </div>
        </div>
      </div>
      <div style={{ textAlign: "center", marginTop: 32, fontSize: 34, fontWeight: 800, color: TOOL_COLORS[4], opacity: enter(f, pod + 6) }}>
        PDF parhne ki zaroorat nahi, suno!</div>
    </ToolCard>
  );
};

// ---------------------------------------------------------------- 7 CTA
const Cta: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const save = wAt(words, 0, 4), kw = wAt(words, 4, 30);
  const typed = "TOOLS".slice(0, Math.floor(clamp(f, kw - 6, kw + 6) * 5));
  const posted = f > kw + 12;
  const dmAt = wAt(words, 8, 70);
  return (
    <Stage>
      <div style={{ display: "flex", alignItems: "center", gap: 20, fontSize: 46, fontWeight: 800, color: C.ink, transform: `scale(${pop(f, save)})` }}>
        <span style={{ width: 92, height: 92, borderRadius: 26, background: C.amber, display: "flex", alignItems: "center", justifyContent: "center",
          transform: `rotate(${Math.sin(f / 5) * 6}deg)` }}><Icon name="bookmark" size={52} color="#fff" fill="#fff" /></span> SAVE KAR LO
      </div>
      <div style={cardStyle(f, dur, false, 4)}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, border: `3px solid ${C.line}`, borderRadius: 24, padding: "16px 20px" }}>
          <span style={{ flex: 1, fontSize: 44, fontWeight: 800, color: C.accent, letterSpacing: 2 }}>{posted ? "" : typed}
            <span style={{ opacity: !posted && f % 20 < 10 ? 1 : 0, color: C.ink }}>|</span>
            {!posted && !typed && <span style={{ color: C.grey, fontSize: 30, fontWeight: 600, letterSpacing: 0 }}>Comment likho...</span>}</span>
          <span style={{ background: C.accent, color: "#fff", fontWeight: 800, fontSize: 26, padding: "10px 26px", borderRadius: 16 }}>Post</span>
        </div>
        {posted && (
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22, transform: `scale(${pop(f, kw + 12)})`, transformOrigin: "left" }}>
            <span style={{ width: 50, height: 50, borderRadius: 25, background: C.accentSoft }} />
            <span style={{ fontSize: 44, fontWeight: 800, color: C.accent }}>TOOLS</span>
            <Icon name="heart" size={34} color="#ef4444" fill="#ef4444" />
          </div>
        )}
      </div>
      <div style={{ ...cardStyle(f, dur, false, dmAt - 6), padding: 36 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 28, fontWeight: 800 }}><Icon name="send" size={34} color={C.accent} /> Direct message</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 20 }}>
          {["ChatGPT", "remove.bg", "CapCut", "Perplexity", "NotebookLM"].map((t, i) => (
            <span key={t} style={{ transform: `scale(${pop(f, dmAt + i * 3)})` }}>
              <Pill text={t} bg={TOOL_COLORS[i] + "22"} color={TOOL_COLORS[i]} icon="link" size={26} /></span>
          ))}
        </div>
      </div>
    </Stage>
  );
};

// ---------------------------------------------------------------- progress: which tool are we on
const ORDER = ["chatgpt", "removebg", "capcut", "perplexity", "notebooklm"];
const Progress: React.FC<{ t: number }> = ({ t }) => {
  const curIdx = timeline.scenes.reduce((acc, s) => (s.from <= t && ORDER.includes(s.id) ? ORDER.indexOf(s.id) : acc), -1);
  const vis = clamp(t * FPS, 100, 115);
  return (
    <div style={{ position: "absolute", top: 112, left: 0, right: 0, display: "flex", justifyContent: "center", gap: 12, opacity: vis }}>
      {ORDER.map((_, i) => (
        <span key={i} style={{ width: i === curIdx ? 70 : 34, height: 12, borderRadius: 6,
          background: i <= curIdx ? TOOL_COLORS[i] : "rgba(49,46,129,0.15)" }} />
      ))}
    </div>
  );
};

const SCENES: Record<string, { C: React.FC<SceneProps>; icons: string[] }> = {
  hook: { C: Hook, icons: ["bolt", "clock", "spark", "star", "heart", "check"] },
  chatgpt: { C: ChatGPT, icons: ["chat", "doc", "spark", "send", "check", "bolt"] },
  removebg: { C: RemoveBg, icons: ["image", "spark", "check", "star", "bolt", "heart"] },
  capcut: { C: CapCut, icons: ["film", "cc", "play", "wave", "check", "spark"] },
  rehook: { C: Rehook, icons: ["bolt", "star", "spark", "heart", "star", "bolt"] },
  perplexity: { C: Perplexity, icons: ["search", "link", "doc", "check", "chat", "spark"] },
  notebooklm: { C: NotebookLM, icons: ["doc", "mic", "wave", "spark", "check", "play"] },
  cta: { C: Cta, icons: ["bookmark", "chat", "send", "link", "heart", "check"] },
};

export const FreeTools: React.FC = () => {
  const f = useCurrentFrame();
  const t = f / FPS;
  const words = timeline.scenes.flatMap((s) => s.words);
  const norm = (w: string) => w.replace(/[,.!?]/g, "").toLowerCase();
  const hl = new Set(timeline.highlight.map(norm));
  const cur = [...words].reverse().find((w) => w.s <= t);
  const point = !!cur && hl.has(norm(cur.w)) && t < cur.e + 0.5;
  const drift = interpolate(Math.sin(f / 90), [-1, 1], [-6, 6]);
  return (
    <AbsoluteFill style={{ fontFamily, background: `linear-gradient(${172 + drift}deg, #e8f0ff 0%, #f3e8ff 50%, #e6f7ee 100%)` }}>
      <AbsoluteFill style={{ background: "radial-gradient(circle at 50% 38%, rgba(255,255,255,0.75), transparent 60%)" }} />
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
      <div style={{ position: "absolute", top: 64, left: 0, right: 0, textAlign: "center", fontSize: 26, letterSpacing: 6,
        color: C.accentDeep, opacity: 0.55, fontWeight: 700 }}>FREE AI TOOLS</div>
      <Progress t={t} />
      <Audio src={staticFile("free_tools_mix.wav")} />
    </AbsoluteFill>
  );
};
