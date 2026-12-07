import React from "react";
import { useCurrentFrame } from "remotion";

const SKIN = "#c98f65", SKIN_D = "#b07650", HAIR = "#1f1a17", HOOD = "#0f9e9c", HOOD_D = "#0b7f7d", HP = "#27272a";

// Flat 2D host. mouth: 0..1 openness (from the voice envelope). point: index finger raised.
export const Character: React.FC<{ mouth: number; point: boolean }> = ({ mouth, point }) => {
  const f = useCurrentFrame();
  const bob = Math.sin(f / 18) * 4;
  const blink = f % 96 < 4 ? 0.12 : 1;
  const m = Math.max(0, Math.min(1, mouth));
  const brow = point ? -6 : 0;
  return (
    <svg width={600} height={600} viewBox="0 0 600 600" style={{ position: "absolute", left: 240, top: 1330 }}>
      <g transform={`translate(0 ${bob})`}>
        {/* body */}
        <path d="M70 610 C80 500 120 445 210 425 L390 425 C480 445 520 500 530 610 Z" fill={HOOD} />
        <path d="M230 425 C250 470 350 470 370 425" fill="none" stroke={HOOD_D} strokeWidth={10} />
        <path d="M262 452 L256 520 M338 452 L344 520" stroke="#f1f5f9" strokeWidth={6} strokeLinecap="round" />
        {/* neck */}
        <rect x={268} y={330} width={64} height={100} rx={20} fill={SKIN_D} />
        {/* headphones around the neck */}
        <path d="M222 408 C240 452 360 452 378 408" fill="none" stroke={HP} strokeWidth={16} strokeLinecap="round" />
        <circle cx={214} cy={404} r={26} fill={HP} /><circle cx={386} cy={404} r={26} fill={HP} />
        <circle cx={214} cy={404} r={12} fill="#52525b" /><circle cx={386} cy={404} r={12} fill="#52525b" />
        {/* head */}
        <ellipse cx={196} cy={258} rx={18} ry={26} fill={SKIN_D} />
        <ellipse cx={404} cy={258} rx={18} ry={26} fill={SKIN_D} />
        <ellipse cx={300} cy={250} rx={104} ry={124} fill={SKIN} />
        {/* stubble */}
        <path d="M200 270 C205 360 255 378 300 378 C345 378 395 360 400 270 C390 320 350 340 300 340 C250 340 210 320 200 270Z" fill="#3a2a22" opacity={0.28} />
        {/* hair: short fade with a top quiff */}
        <path d="M194 240 C186 150 240 108 306 112 C372 112 418 160 406 240 C398 210 380 190 360 186 C330 176 280 178 250 186 C222 192 204 212 194 240Z" fill={HAIR} />
        <path d="M250 150 C280 118 340 116 370 150 C340 138 290 136 250 150Z" fill="#3b302a" />
        {/* brows */}
        <rect x={236} y={206 + brow} width={52} height={11} rx={5} fill={HAIR} transform={`rotate(-6 262 ${212 + brow})`} />
        <rect x={312} y={206 + brow} width={52} height={11} rx={5} fill={HAIR} transform={`rotate(6 338 ${212 + brow})`} />
        {/* eyes */}
        <g transform={`translate(0 248) scale(1 ${blink}) translate(0 -248)`}>
          <ellipse cx={262} cy={248} rx={19} ry={14} fill="#fff" /><ellipse cx={338} cy={248} rx={19} ry={14} fill="#fff" />
          <circle cx={265} cy={249} r={9} fill="#2b1d14" /><circle cx={341} cy={249} r={9} fill="#2b1d14" />
          <circle cx={268} cy={246} r={3} fill="#fff" /><circle cx={344} cy={246} r={3} fill="#fff" />
        </g>
        {/* nose */}
        <path d="M300 262 C292 286 290 296 302 298" fill="none" stroke={SKIN_D} strokeWidth={6} strokeLinecap="round" />
        {/* mouth */}
        {m < 0.12 ? (
          <path d="M276 326 C290 334 312 334 326 326" fill="none" stroke="#5b1f1f" strokeWidth={7} strokeLinecap="round" />
        ) : (
          <g>
            <ellipse cx={301} cy={328} rx={20 + 8 * m} ry={4 + 20 * m} fill="#5b1f1f" />
            <rect x={286 - 4 * m} y={326 - 18 * m} width={30 + 8 * m} height={7} rx={3} fill="#fff" opacity={m > 0.35 ? 1 : 0} />
            <ellipse cx={301} cy={334 + 12 * m} rx={10 + 4 * m} ry={4 + 4 * m} fill="#c2504f" opacity={m > 0.3 ? 1 : 0} />
          </g>
        )}
        {/* arms */}
        {point ? (
          <g>
            {/* left: holds phone low */}
            <path d="M140 470 C120 520 150 560 230 560" fill="none" stroke={HOOD_D} strokeWidth={56} strokeLinecap="round" />
            <rect x={214} y={500} width={62} height={104} rx={12} fill={HP} />
            <circle cx={236} cy={556} r={24} fill={SKIN} />
            {/* right: raised, index finger up */}
            <path d="M455 470 C500 440 512 380 500 330" fill="none" stroke={HOOD} strokeWidth={56} strokeLinecap="round" />
            <circle cx={500} cy={312} r={30} fill={SKIN} />
            <rect x={490} y={232} width={20} height={74} rx={10} fill={SKIN} />
          </g>
        ) : (
          <g>
            <path d="M140 470 C120 530 170 565 260 555" fill="none" stroke={HOOD_D} strokeWidth={56} strokeLinecap="round" />
            <path d="M460 470 C480 530 430 565 340 555" fill="none" stroke={HOOD_D} strokeWidth={56} strokeLinecap="round" />
            <rect x={262} y={488} width={76} height={118} rx={14} fill={HP} />
            <rect x={270} y={498} width={60} height={92} rx={8} fill="#6366f1" opacity={0.85} />
            <circle cx={262} cy={548} r={24} fill={SKIN} /><circle cx={338} cy={548} r={24} fill={SKIN} />
          </g>
        )}
      </g>
    </svg>
  );
};
