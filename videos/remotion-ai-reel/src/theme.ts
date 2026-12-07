import { loadFont } from "@remotion/fonts";
import { interpolate, spring, staticFile } from "remotion";

// fonts are bundled in public/fonts so rendering needs no network
export const fontFamily = "Poppins";
for (const [file, weight] of [["Medium", "500"], ["SemiBold", "600"], ["Bold", "700"], ["ExtraBold", "800"]]) {
  loadFont({ family: fontFamily, url: staticFile(`fonts/Poppins-${file}.ttf`), weight });
}

export const C = {
  ink: "#14132b",
  grey: "#8b8aa6",
  line: "#e7e5f4",
  accent: "#4f46e5",
  accentDeep: "#312e81",
  accentSoft: "#e0e7ff",
  green: "#16a34a",
  greenSoft: "#dcfce7",
  amber: "#f59e0b",
  white: "#ffffff",
  tiles: ["#c7d2fe", "#fbcfe8", "#bbf7d0", "#fde68a", "#bae6fd", "#ddd6fe", "#fecaca", "#a7f3d0"],
};

export const W = 1080;
export const H = 1920;
export const FPS = 30;

// eased 0..1 entrance for an element appearing at local frame `at`
export const enter = (frame: number, at = 0, dur = 16) =>
  spring({ frame: frame - at, fps: FPS, config: { damping: 200 }, durationInFrames: dur });

export const pop = (frame: number, at = 0) =>
  spring({ frame: frame - at, fps: FPS, config: { damping: 11, stiffness: 180, mass: 0.6 } });

export const clamp = (frame: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(frame, [a, b], [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
