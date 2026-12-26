import React from "react";
import { useCurrentFrame } from "remotion";
import { C, pop } from "./theme";

// simple line icons (24x24 viewBox, stroke-based)
const P: Record<string, React.ReactNode> = {
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></>,
  film: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" /></>,
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  bolt: <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  cal: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  send: <path d="M21 3L3 11l7 3 3 7z M10 14l11-11" />,
  spark: <path d="M12 3v5M12 16v5M3 12h5M16 12h5M6 6l3 3M15 15l3 3M18 6l-3 3M9 15l-3 3" />,
  wave: <path d="M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2" />,
  cc: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M10 10a2 2 0 1 0 0 4M17 10a2 2 0 1 0 0 4" /></>,
  play: <path d="M8 5l11 7-11 7z" />,
  heart: <path d="M12 20s-7-4.5-9-9a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c-2 4.5-9 9-9 9z" />,
  link: <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  phone: <><rect x="7" y="2" width="10" height="20" rx="2" /><path d="M11 18h2" /></>,
  doc: <><path d="M6 2h9l5 5v15H6z" /><path d="M14 2v6h6M9 13h8M9 17h6" /></>,
  bell: <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />,
  bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 17l-5-5-9 8" /></>,
};

export const Icon: React.FC<{ name: string; size?: number; color?: string; stroke?: number; fill?: string }> = ({
  name, size = 40, color = C.ink, stroke = 2, fill = "none",
}) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth={stroke}
    strokeLinecap="round" strokeLinejoin="round">
    {P[name]}
  </svg>
);

const SLOTS = [
  { x: 70, y: 1430 }, { x: 150, y: 1610 }, { x: 60, y: 1790 },
  { x: 914, y: 1430 }, { x: 834, y: 1610 }, { x: 924, y: 1790 },
];

// six floating icon chips around the host; they pop in fresh each scene
export const Chips: React.FC<{ icons: string[]; accentIndex?: number }> = ({ icons, accentIndex = 1 }) => {
  const f = useCurrentFrame();
  return (
    <>
      {icons.slice(0, 6).map((ic, i) => {
        const s = pop(f, 4 + i * 3);
        const bob = Math.sin((f + i * 17) / 22) * 8;
        const accent = i === accentIndex;
        return (
          <div key={i} style={{
            position: "absolute", left: SLOTS[i].x, top: SLOTS[i].y + bob, width: 96, height: 96, borderRadius: 28,
            background: accent ? C.accent : "rgba(255,255,255,0.92)", boxShadow: "0 10px 30px rgba(49,46,129,0.15)",
            display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${s})`,
          }}>
            <Icon name={ic} size={46} color={accent ? "#fff" : C.accentDeep} stroke={2.2} />
          </div>
        );
      })}
    </>
  );
};
