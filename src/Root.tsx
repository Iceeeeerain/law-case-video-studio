import React from "react";
import { Composition } from "remotion";
import { CaseAnalysisVideo, TOTAL_FRAMES } from "./videos/CaseAnalysis";
import { art285Case } from "./cases/art285";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="CaseAnalysis"
        component={CaseAnalysisVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ caseData: art285Case }}
      />
    </>
  );
};
