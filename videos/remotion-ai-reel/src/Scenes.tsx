import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { C, clamp, enter, fontFamily, pop } from "./theme";
import { Icon } from "./Icons";

export type LW = { w: string; s: number; e: number }; // word times in local frames
export type SceneProps = { dur: number; words: LW[] };
export const wAt = (words: LW[], i: number, fallback = 0) => (words[Math.min(i, words.length - 1)]?.s ?? fallback);

// ---------------------------------------------------------------- shared pieces
// vertical stage between the captions and the host: content is centred in it
export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 280, height: 1050, display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", gap: 30 }}>{children}</div>
);

export const cardStyle = (f: number, dur: number, dark = false, at = 0): React.CSSProperties => {
  const s = enter(f, at, 16);
  const out = clamp(f, dur - 8, dur, 0, 1);
  return {
    width: 940, borderRadius: 44, padding: 44, boxSizing: "border-box",
    background: dark ? "linear-gradient(160deg,#1e1b4b,#312e81)" : "rgba(255,255,255,0.96)",
    boxShadow: "0 30px 80px rgba(49,46,129,0.18)", fontFamily, color: dark ? "#fff" : C.ink,
    opacity: s * (1 - out), transform: `translateY(${(1 - s) * 90 - out * 40}px) scale(${0.96 + 0.04 * s})`,
    filter: `blur(${(1 - s) * 14 + out * 10}px)`,
  };
};

export const CardWrap: React.FC<{ children: React.ReactNode; dur: number; dark?: boolean }> = ({ children, dur, dark }) => {
  const f = useCurrentFrame();
  return <Stage><div style={cardStyle(f, dur, dark)}>{children}</div></Stage>;
};

export const Pill: React.FC<{ text: string; bg: string; color: string; size?: number; icon?: string }> = ({ text, bg, color, size = 26, icon }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, background: bg, color, fontWeight: 700, fontSize: size,
    padding: "8px 20px", borderRadius: 999, letterSpacing: 1 }}>
    {icon && <Icon name={icon} size={size} color={color} stroke={3} />}{text}
  </span>
);

const Count: React.FC<{ from: number; to: number; a: number; b: number; size: number; color?: string; suffix?: string }> = ({
  from, to, a, b, size, color = C.ink, suffix = "",
}) => {
  const f = useCurrentFrame();
  const v = Math.round(interpolate(f, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  return <span style={{ fontSize: size, fontWeight: 800, color, fontVariantNumeric: "tabular-nums" }}>{v}{suffix}</span>;
};

// ---------------------------------------------------------------- 1 night
export const Night: React.FC<SceneProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const mins = Math.round(interpolate(f, [8, dur - 10], [60, 360], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const hh = String(Math.floor(mins / 60)).padStart(2, "0"), mm = String(mins % 60).padStart(2, "0");
  const dot = 0.5 + 0.5 * Math.sin(f / 4);
  const logs = ["Trending audio check", "100+ reels scan", "Scripts likh raha hai"];
  return (
    <CardWrap dur={dur} dark>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 700, letterSpacing: 3 }}>
          <Icon name="moon" size={40} color="#fde68a" stroke={2.4} /> NIGHT SHIFT
        </div>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, background: "rgba(255,255,255,0.12)", padding: "10px 22px",
          borderRadius: 999, fontSize: 26, fontWeight: 700 }}>
          <span style={{ width: 16, height: 16, borderRadius: 8, background: "#4ade80", opacity: 0.4 + 0.6 * dot }} /> AI · WORKING
        </span>
      </div>
      <div style={{ textAlign: "center", fontSize: 200, fontWeight: 800, letterSpacing: 4, margin: "40px 0 8px", fontVariantNumeric: "tabular-nums" }}>
        {hh}:{mm}
      </div>
      <div style={{ textAlign: "center", fontSize: 28, color: "#c7d2fe", letterSpacing: 6, fontWeight: 600 }}>AAP SO RAHE HO · Zzz</div>
      <div style={{ height: 14, borderRadius: 7, background: "rgba(255,255,255,0.15)", margin: "34px 0 30px", overflow: "hidden" }}>
        <div style={{ width: `${clamp(f, 8, dur - 10) * 100}%`, height: "100%", background: "linear-gradient(90deg,#818cf8,#fde68a)" }} />
      </div>
      {logs.map((l, i) => {
        const s = enter(f, 18 + i * 16);
        const done = i < 2 || f > dur - 14;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 600, margin: "16px 0",
            opacity: s, transform: `translateX(${(1 - s) * 40}px)` }}>
            <span style={{ width: 46, height: 46, borderRadius: 23, background: done ? "#22c55e" : "rgba(255,255,255,0.15)",
              display: "flex", alignItems: "center", justifyContent: "center" }}>
              {done ? <Icon name="check" size={30} color="#fff" stroke={3.2} /> :
                <span style={{ width: 22, height: 22, borderRadius: 11, border: "4px solid #fff", borderTopColor: "transparent",
                  transform: `rotate(${f * 18}deg)` }} />}
            </span>{l}
          </div>
        );
      })}
    </CardWrap>
  );
};

// ---------------------------------------------------------------- 2 scan
const VIEWS = ["1.2M", "860K", "2.4M", "530K", "3.1M", "970K", "1.8M", "640K", "2.2M", "1.1M", "4.0M", "720K", "1.5M", "880K", "2.9M", "610K"];
export const Scan: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const q = "trending reels";
  const typed = q.slice(0, Math.floor(clamp(f, 4, 22) * q.length));
  const a = 14, b = Math.max(a + 10, wAt(words, 8, dur - 20) + 6);
  const n = Math.floor(clamp(f, a, b) * 16);
  const scanY = ((f * 14) % 760);
  return (
    <CardWrap dur={dur}>
      <div style={{ display: "flex", alignItems: "center", gap: 18, background: "#f4f3fb", borderRadius: 24, padding: "18px 26px" }}>
        <Icon name="search" size={40} color={C.accent} stroke={2.6} />
        <span style={{ fontSize: 36, fontWeight: 600, flex: 1 }}>{typed}<span style={{ opacity: f % 20 < 10 ? 1 : 0 }}>|</span></span>
        <Count from={0} to={128} a={a} b={b} size={56} color={C.accent} />
        <span style={{ fontSize: 20, color: C.grey, fontWeight: 700, letterSpacing: 2 }}>SCANNED</span>
      </div>
      <div style={{ position: "relative", display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginTop: 28 }}>
        {VIEWS.map((v, i) => {
          const s = i < n ? pop(f, a + i * ((b - a) / 16)) : 0;
          return (
            <div key={i} style={{ height: 170, borderRadius: 22, background: C.tiles[i % 8], transform: `scale(${s})`, opacity: s,
              position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span style={{ width: 54, height: 54, borderRadius: 27, background: "rgba(255,255,255,0.8)", display: "flex",
                alignItems: "center", justifyContent: "center" }}><Icon name="play" size={26} color={C.accentDeep} fill={C.accentDeep} /></span>
              <span style={{ position: "absolute", left: 10, bottom: 10, background: "rgba(20,19,43,0.75)", color: "#fff", fontSize: 18,
                fontWeight: 700, padding: "3px 10px", borderRadius: 8 }}>▶ {v}</span>
            </div>
          );
        })}
        <div style={{ position: "absolute", left: -10, right: -10, top: scanY, height: 6, borderRadius: 3,
          background: "linear-gradient(90deg,transparent,#6366f1,transparent)", opacity: f < b ? 0.9 : 0 }} />
      </div>
    </CardWrap>
  );
};

// ---------------------------------------------------------------- 3 breakdown
export const Breakdown: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const rows = [
    { k: "HOOK", v: "0–3 sec", at: wAt(words, 4, 20) },
    { k: "PACING", v: "1.2s / cut", at: wAt(words, 5, 35) },
    { k: "CAPTIONS", v: "word-by-word", at: wAt(words, 7, 50) },
    { k: "CTA", v: "comment → DM", at: wAt(words, 9, 65) },
  ];
  return (
    <CardWrap dur={dur}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
        <span style={{ fontSize: 34, fontWeight: 800 }}>VIRAL REEL #07</span>
        <Pill text="2.4M views" bg={C.accentSoft} color={C.accent} icon="play" />
      </div>
      <div style={{ display: "flex", gap: 30 }}>
        <div style={{ width: 280, height: 500, borderRadius: 30, background: "linear-gradient(170deg,#fbcfe8,#c7d2fe)", position: "relative", flexShrink: 0 }}>
          <span style={{ position: "absolute", left: 105, top: 200, width: 70, height: 70, borderRadius: 35, background: "rgba(255,255,255,0.85)",
            display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="play" size={34} color={C.accentDeep} fill={C.accentDeep} /></span>
          {[0, 1].map((k) => <div key={k} style={{ position: "absolute", left: 30, right: 30 + k * 50, bottom: 60 - k * 28, height: 16, borderRadius: 8, background: "rgba(255,255,255,0.9)" }} />)}
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 6, background: C.accent, width: `${clamp(f, 0, dur) * 100}%`, borderRadius: 3 }} />
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>
          {rows.map((r, i) => {
            const s = enter(f, r.at - 4);
            const done = f > r.at + 8;
            return (
              <div key={i} style={{ background: done ? "#f5f7ff" : "#fafafe", border: `3px solid ${done ? C.accent : C.line}`, borderRadius: 24,
                padding: "18px 22px", opacity: 0.25 + 0.75 * s, transform: `translateX(${(1 - s) * 40}px)` }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 30, fontWeight: 800, color: done ? C.accent : C.grey }}>{r.k}</span>
                  <span style={{ width: 40, height: 40, borderRadius: 20, background: done ? C.green : C.line, display: "flex",
                    alignItems: "center", justifyContent: "center", transform: `scale(${done ? pop(f, r.at + 8) : 1})` }}>
                    <Icon name="check" size={26} color="#fff" stroke={3.4} /></span>
                </div>
                <div style={{ fontSize: 24, color: C.grey, fontWeight: 600, marginTop: 4 }}>{r.v}</div>
              </div>
            );
          })}
        </div>
      </div>
    </CardWrap>
  );
};

// ---------------------------------------------------------------- 4 script
export const Script: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const pct = Math.round(interpolate(f, [6, dur * 0.7], [12, 96], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const R = 78, circ = 2 * Math.PI * R;
  const tAt = wAt(words, 5, 30);
  const scripts = ["Ruko! 3 second mein ye dekho", "Raat ko so jao, AI kaam karega", "Editing chhodo, system banao"];
  return (
    <CardWrap dur={dur}>
      <div style={{ display: "flex", alignItems: "center", gap: 34, marginBottom: 30 }}>
        <svg width={190} height={190} viewBox="0 0 190 190">
          <circle cx={95} cy={95} r={R} fill="none" stroke={C.line} strokeWidth={18} />
          <circle cx={95} cy={95} r={R} fill="none" stroke={C.accent} strokeWidth={18} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)} transform="rotate(-90 95 95)" />
          <text x={95} y={110} textAnchor="middle" fontSize={46} fontWeight={800} fill={C.ink} fontFamily={fontFamily}>{pct}%</text>
        </svg>
        <div>
          <div style={{ fontSize: 24, color: C.grey, fontWeight: 700, letterSpacing: 3 }}>STYLE MATCH</div>
          <div style={{ fontSize: 64, fontWeight: 800, lineHeight: 1.1 }}>MERI <span style={{ color: C.accent }}>STYLE</span></div>
        </div>
      </div>
      {scripts.map((s, i) => {
        const at = tAt + i * 7;
        const e = enter(f, at);
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, border: `3px solid ${C.line}`, borderRadius: 26, padding: "20px 24px",
            marginBottom: 16, opacity: e, transform: `translateY(${(1 - e) * 30}px)` }}>
            <span style={{ width: 64, height: 64, borderRadius: 18, background: C.accentSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="doc" size={36} color={C.accent} /></span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 22, color: C.grey, fontWeight: 700, letterSpacing: 2 }}>SCRIPT {i + 1}</div>
              <div style={{ fontSize: 32, fontWeight: 700 }}>{s}</div>
            </div>
            <span style={{ transform: `scale(${pop(f, at + 10)})` }}><Pill text="READY" bg={C.greenSoft} color={C.green} size={22} /></span>
          </div>
        );
      })}
    </CardWrap>
  );
};

// ---------------------------------------------------------------- 5 re-hook
export const Rehook: React.FC<SceneProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const a = pop(f, 0), b = pop(f, 6);
  const shake = f < 22 ? Math.sin(f * 2.2) * (22 - f) * 0.5 : 0;
  const out = clamp(f, dur - 6, dur);
  return (
    <Stage><div style={{ textAlign: "center", fontFamily, opacity: 1 - out }}>
      <div style={{ fontSize: 128, fontWeight: 800, color: C.ink, lineHeight: 1, transform: `scale(${a}) translateX(${shake}px)` }}>ASLI KAMAAL</div>
      <div style={{ fontSize: 175, fontWeight: 800, color: C.accent, lineHeight: 1.15, marginTop: 10,
        transform: `scale(${b}) rotate(-4deg)`, WebkitTextStroke: "6px #fff", paintOrder: "stroke fill" }}>ABHI BAAQI!</div>
      <div style={{ fontSize: 34, color: C.grey, fontWeight: 700, letterSpacing: 6, marginTop: 30, opacity: clamp(f, 14, 24) }}>...AUR BHI HAI</div>
    </div></Stage>
  );
};

// ---------------------------------------------------------------- 6 edit
export const Edit: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const tabs = [
    { k: "VOICE", icon: "mic", at: wAt(words, 0, 4) },
    { k: "VISUALS", icon: "film", at: wAt(words, 1, 20) },
    { k: "CAPTIONS", icon: "cc", at: wAt(words, 2, 35) },
    { k: "SFX", icon: "wave", at: wAt(words, 4, 50) },
  ];
  const ph = clamp(f, 4, dur - 12);
  const bars = Array.from({ length: 34 }, (_, i) => 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7 + f / 5)));
  return (
    <CardWrap dur={dur}>
      <div style={{ height: 250, borderRadius: 30, background: "linear-gradient(160deg,#1e1b4b,#312e81)", display: "flex",
        alignItems: "center", justifyContent: "center", gap: 6, position: "relative" }}>
        {bars.slice(0, 20).map((h, i) => <div key={i} style={{ width: 10, height: 120 * h, borderRadius: 5, background: "#a5b4fc" }} />)}
        <div style={{ position: "absolute", left: 30, right: 30, bottom: 22, height: 10, borderRadius: 5, background: "rgba(255,255,255,0.2)" }}>
          <div style={{ width: `${ph * 100}%`, height: "100%", borderRadius: 5, background: "#fde68a" }} />
        </div>
      </div>
      <div style={{ display: "flex", gap: 14, margin: "26px 0" }}>
        {tabs.map((t, i) => {
          const on = f >= t.at;
          return (
            <div key={i} style={{ flex: 1, borderRadius: 20, padding: "16px 0", textAlign: "center", fontSize: 22, fontWeight: 800,
              background: on ? C.accent : "#f4f3fb", color: on ? "#fff" : C.grey, transform: `scale(${on ? 0.9 + 0.1 * pop(f, t.at) : 1})` }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 6 }}><Icon name={t.icon} size={34} color={on ? "#fff" : C.grey} /></div>
              {t.k}
            </div>
          );
        })}
      </div>
      <div style={{ position: "relative" }}>
        {tabs.map((t, i) => {
          const fill = clamp(f, t.at, t.at + 26);
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 16, height: 64 }}>
              <span style={{ width: 130, fontSize: 20, fontWeight: 800, color: C.grey, letterSpacing: 1 }}>{t.k}</span>
              <div style={{ flex: 1, height: 40, borderRadius: 12, background: "#f4f3fb", overflow: "hidden", display: "flex", gap: 6, padding: 5, boxSizing: "border-box" }}>
                {i === 0 ? bars.map((h, k) => <div key={k} style={{ width: 8, height: 30 * h, alignSelf: "center", borderRadius: 4,
                  background: C.accent, opacity: k / bars.length < fill ? 1 : 0.12 }} />)
                  : Array.from({ length: i === 3 ? 14 : 4 }, (_, k, arr = i === 3 ? 14 : 4) => (
                    <div key={k} style={{ flex: 1, borderRadius: 8, opacity: k / arr < fill ? 1 : 0.12,
                      background: i === 1 ? "#f472b6" : i === 2 ? "#60a5fa" : "#34d399" }} />))}
              </div>
            </div>
          );
        })}
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 146 + ph * 706, width: 4, background: "#ef4444", borderRadius: 2 }} />
      </div>
      <div style={{ textAlign: "center", marginTop: 20, transform: `scale(${pop(f, dur - 26)})` }}>
        <Pill text="EXPORT READY" bg={C.greenSoft} color={C.green} icon="check" size={28} />
      </div>
    </CardWrap>
  );
};

// ---------------------------------------------------------------- 7 morning
export const Morning: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const s = enter(f, 0, 18), out = clamp(f, dur - 8, dur);
  const n = enter(f, Math.max(10, wAt(words, 5, 25) - 6));
  return (
    <Stage><div style={{ width: 480, height: 900, borderRadius: 70, background: "#111827", padding: 16,
      boxSizing: "border-box", fontFamily, boxShadow: "0 40px 90px rgba(49,46,129,0.3)", opacity: s * (1 - out),
      transform: `translateY(${(1 - s) * 100}px) rotate(${(1 - s) * -6}deg)` }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 56, background: "linear-gradient(170deg,#fde68a,#fbcfe8 45%,#c7d2fe)",
        position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 20, left: 170, width: 110, height: 30, borderRadius: 15, background: "#111827" }} />
        <div style={{ textAlign: "center", marginTop: 110, fontSize: 30, fontWeight: 700, color: C.accentDeep, letterSpacing: 3 }}>SUBAH</div>
        <div style={{ textAlign: "center", fontSize: 140, fontWeight: 800, color: C.ink, lineHeight: 1 }}>07:00</div>
        <div style={{ position: "absolute", left: 18, right: 18, top: 380, background: "rgba(255,255,255,0.95)", borderRadius: 30, padding: 22,
          opacity: n, transform: `translateY(${(1 - n) * -60}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, fontWeight: 700, color: C.grey }}>
            <span style={{ width: 40, height: 40, borderRadius: 12, background: C.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon name="spark" size={26} color="#fff" stroke={2.6} /></span>AI REEL STUDIO · now
          </div>
          <div style={{ fontSize: 34, fontWeight: 800, color: C.ink, margin: "12px 0" }}>3 reels ready ✓</div>
          <div style={{ display: "flex", gap: 10 }}>
            {[0, 1, 2].map((k) => <div key={k} style={{ flex: 1, height: 120, borderRadius: 16, background: C.tiles[k * 2], transform: `scale(${pop(f, wAt(words, 5, 30) + 4 + k * 4)})` }} />)}
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 14 }}>
            <span style={{ flex: 1, textAlign: "center", background: C.accent, color: "#fff", fontWeight: 800, fontSize: 26, padding: "12px 0", borderRadius: 18 }}>Post</span>
            <span style={{ flex: 1, textAlign: "center", background: "#f4f3fb", color: C.ink, fontWeight: 700, fontSize: 26, padding: "12px 0", borderRadius: 18 }}>Preview</span>
          </div>
        </div>
      </div>
    </div></Stage>
  );
};

// ---------------------------------------------------------------- 8 week
export const Week: React.FC<SceneProps> = ({ dur }) => {
  const f = useCurrentFrame();
  const done = Math.floor(clamp(f, 8, dur - 16) * 21);
  return (
    <CardWrap dur={dur}>
      <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: 26, color: C.grey, fontWeight: 700, letterSpacing: 3 }}>IS HAFTE</div>
          <div style={{ lineHeight: 1 }}><Count from={0} to={21} a={8} b={dur - 16} size={150} color={C.accent} />
            <span style={{ fontSize: 50, fontWeight: 800, marginLeft: 14 }}>REELS</span></div>
        </div>
        <div style={{ transform: `scale(${pop(f, dur - 30)})`, marginBottom: 20 }}><Pill text="EDITING: 0 MIN" bg="#fee2e2" color="#dc2626" size={26} /></div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 14, marginTop: 34 }}>
        {"MTWTFSS".split("").map((d, i) => <div key={"h" + i} style={{ textAlign: "center", fontSize: 24, fontWeight: 800, color: C.grey }}>{d}</div>)}
        {Array.from({ length: 21 }, (_, i) => {
          const on = i < done;
          return (
            <div key={i} style={{ height: 96, borderRadius: 20, background: on ? C.greenSoft : "#f4f3fb", border: `3px solid ${on ? "#86efac" : C.line}`,
              display: "flex", alignItems: "center", justifyContent: "center" }}>
              {on && <span style={{ transform: `scale(${pop(f, 8 + (i / 21) * (dur - 24))})` }}><Icon name="check" size={44} color={C.green} stroke={3.2} /></span>}
            </div>
          );
        })}
      </div>
    </CardWrap>
  );
};

// ---------------------------------------------------------------- 9 CTA
export const Cta: React.FC<SceneProps> = ({ dur, words }) => {
  const f = useCurrentFrame();
  const kw = wAt(words, 3, 20);
  const typed = "REEL".slice(0, Math.floor(clamp(f, kw - 6, kw + 6) * 4));
  const posted = f > kw + 12;
  const dm = enter(f, wAt(words, 6, 60));
  return (
    <Stage>
      <div style={cardStyle(f, dur)}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ width: 64, height: 64, borderRadius: 32, background: "linear-gradient(135deg,#818cf8,#f472b6)" }} />
          <div style={{ flex: 1 }}><div style={{ fontSize: 30, fontWeight: 800 }}>aapka_account</div><div style={{ fontSize: 22, color: C.grey, fontWeight: 600 }}>Reel · Comments</div></div>
          <Icon name="heart" size={40} color={C.grey} />
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 26, border: `3px solid ${C.line}`, borderRadius: 24, padding: "16px 20px" }}>
          <span style={{ flex: 1, fontSize: 40, fontWeight: 800, color: C.accent, letterSpacing: 2 }}>{posted ? "" : typed}<span style={{ opacity: !posted && f % 20 < 10 ? 1 : 0, color: C.ink }}>|</span>
            {!posted && !typed && <span style={{ color: C.grey, fontSize: 30, fontWeight: 600, letterSpacing: 0 }}>Comment likho...</span>}</span>
          <span style={{ background: C.accent, color: "#fff", fontWeight: 800, fontSize: 26, padding: "10px 26px", borderRadius: 16,
            transform: `scale(${f > kw + 8 && f < kw + 14 ? 0.9 : 1})` }}>Post</span>
        </div>
        {posted && (
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 22, transform: `scale(${pop(f, kw + 12)})`, transformOrigin: "left" }}>
            <span style={{ width: 50, height: 50, borderRadius: 25, background: C.accentSoft }} />
            <span style={{ fontSize: 40, fontWeight: 800, color: C.accent }}>REEL</span>
            <Icon name="heart" size={34} color="#ef4444" fill="#ef4444" />
            <span style={{ fontSize: 24, color: C.grey, fontWeight: 600 }}>· 8.4K comments</span>
          </div>
        )}
      </div>
      <div style={{ ...cardStyle(f, dur, false, wAt(words, 6, 60)), padding: 40, opacity: dm * (1 - clamp(f, dur - 8, dur)) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 28, fontWeight: 800 }}><Icon name="send" size={34} color={C.accent} /> Direct message</div>
        <div style={{ display: "inline-block", background: C.accent, color: "#fff", fontSize: 30, fontWeight: 700, borderRadius: 26, padding: "14px 24px", margin: "22px 0 16px" }}>
          Ye raha aapka link
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18, border: `3px solid ${C.line}`, borderRadius: 24, padding: "18px 22px" }}>
          <span style={{ width: 70, height: 70, borderRadius: 20, background: C.accentSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Icon name="link" size={38} color={C.accent} stroke={2.6} /></span>
          <div style={{ flex: 1 }}><div style={{ fontSize: 32, fontWeight: 800 }}>AI Reel Setup</div><div style={{ fontSize: 22, color: C.grey, fontWeight: 600 }}>tap to open</div></div>
          <span style={{ transform: `scale(${pop(f, wAt(words, 7, 75))})` }}><Pill text="RECEIVED" bg={C.greenSoft} color={C.green} icon="check" size={22} /></span>
        </div>
      </div>
    </Stage>
  );
};
