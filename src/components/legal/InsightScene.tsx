import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { EASE, pop, rise } from "../../lib/anim";
import { KenBurns } from "../fx";
import { SweepText } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

export interface InsightData {
  caseTag: string;
  keyword: string;
  keywordSub: string;
  points: { head: string; body: string }[];
  tone: "gold" | "blue" | "amber";
}

/**
 * 分镜 · 学理深挖（3B1B 风）：
 * 左侧大关键词立柱，右侧三条启示依次"书写"出现（下划线生长）。
 * 长配音期间整体 Ken-Burns 微推。
 */
import { useVoSync } from "../../lib/sync";
export const InsightScene: React.FC<SceneProps & { data: InsightData }> = ({ caseData, shell, data, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = shell.dur;
  const sync = useVoSync(vo);
  const tone = data.tone === "gold" ? C.gold : data.tone === "blue" ? C.blue : C.amber;
  const wins = [sync.start(1), sync.start(2), sync.start(3)];

  const underline = (t0: number) => {
    const p = interpolate(frame, [t0 + 10, t0 + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    return { width: `${p * 100}%`, opacity: p > 0 ? 1 : 0 };
  };

  return (
    <SceneShell shell={shell}>
      <KenBurns dur={D}>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
          <SectionHeader title="学理深挖" sub={data.caseTag} />

          <div style={{ flex: 1, display: "flex", gap: 70, marginTop: 26 }}>
            {/* 左：关键词立柱 */}
            <div style={{ width: 430, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
              <div style={{ ...pop(frame, fps, Math.round(sync.start(0) + 4), 0.5), fontSize: 56, fontWeight: 900, lineHeight: 1.4, color: tone, letterSpacing: 2 }}>                {data.keyword}
              </div>
              <div style={{ ...rise(frame, fps, Math.round(sync.start(0) + 16), 16), fontSize: 21, color: C.sub, lineHeight: 1.8, fontFamily: F.song }}>
                {data.keywordSub}
              </div>
              <div style={{ height: 3, width: 120, background: tone, ...rise(frame, fps, Math.round(sync.start(0) + 24), 12), opacity: 0.7 }} />
            </div>

            {/* 右：三条启示 */}
            <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 40 }}>
              {data.points.map((pt, i) => {
                const d0 = wins[i];
                return (
                  <div key={i} style={{ ...rise(frame, fps, Math.round(d0), 24) }}>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
                      <span style={{ fontFamily: F.eng, fontSize: 30, fontWeight: 900, color: tone, ...pop(frame, fps, Math.round(d0), 0.4), opacity: 0.85 }}>
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span style={{ fontSize: 30, fontWeight: 800, letterSpacing: 1 }}>{pt.head}</span>
                    </div>
                    <div style={{ height: 2, background: `${tone}55`, marginTop: 10, ...underline(wins[i]) }} />
                    <SweepText from={Math.round(wins[i] + 12)} to={Math.round(i < 2 ? wins[i + 1] - 8 : sync.end(3) - 10)} style={{ fontSize: 24, lineHeight: 1.9, color: "rgba(239,237,229,0.88)", marginTop: 12 }}>{pt.body}</SweepText>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </KenBurns>
    </SceneShell>
  );
};
