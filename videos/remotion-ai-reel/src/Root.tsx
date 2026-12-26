import React from "react";
import { Composition } from "remotion";
import { AiReel } from "./AiReel";
import { FreeTools } from "./FreeTools";
import timeline from "./timeline.json";
import ftTimeline from "./free_tools_timeline.json";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="AiReel" component={AiReel} durationInFrames={timeline.durationInFrames} fps={30} width={1080} height={1920} />
    <Composition id="FreeTools" component={FreeTools} durationInFrames={ftTimeline.durationInFrames} fps={30} width={1080} height={1920} />
  </>
);
