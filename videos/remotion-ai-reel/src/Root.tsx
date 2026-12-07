import React from "react";
import { Composition } from "remotion";
import { AiReel } from "./AiReel";
import timeline from "./timeline.json";

export const RemotionRoot: React.FC = () => (
  <Composition id="AiReel" component={AiReel} durationInFrames={timeline.durationInFrames} fps={30} width={1080} height={1920} />
);
