import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { Shockwave } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 9 · 定性阶梯（动效版）：
 * 阶梯逐级"砸"上来（音量递增的 thud），最高级亮起 + 冲击波 + ding；
 * 镜头整体缓慢上摇。
 */
export const LadderScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const l = caseData.ladder ?? { title: "定性阶梯", subtitle: "", steps: [] };
  const heights = [300, 430, 560];
  const marks = ["Ⅰ", "Ⅱ", "Ⅲ"];
  const camY = interpolate(frame, [0, 150], [44, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell shell={shell}>
      {[14, 40, 66].map((f, i) => (
        <Sequence key={i} from={f}>
          <Audio src={SFX.thud} volume={0.4 + i * 0.18} />
        </Sequence>
      ))}
      <Sequence from={90}>
        <Audio src={SFX.ding} volume={0.55} />
      </Sequence>
      <Sequence from={82}>
        <Audio src={SFX.pop} volume={0.6} />
      </Sequence>

      <div style={{ height: "100%", display: "flex", flexDirection: "column", transform: `translateY(${camY}px)` }}>
        <SectionHeader title={l.title} sub={l.subtitle} />
        <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 44, marginTop: 14, paddingBottom: 6 }}>
          {l.steps.map((st, i) => {
            const accent = st.highlight ? C.gold : i === 0 ? C.red : C.amber;
            return (
              <div
                key={st.name}
                style={{
                  flex: 1,
                  height: heights[i] ?? 300,
                  ...rise(frame, fps, 14 + i * 26, 60),
                  position: "relative",
                  background: st.highlight
                    ? "linear-gradient(180deg, rgba(227,180,85,0.16), rgba(227,180,85,0.05))"
                    : C.card,
                  border: `1px solid ${st.highlight ? C.goldLine : C.line}`,
                  borderTop: `4px solid ${accent}`,
                  borderRadius: 18,
                  padding: "28px 34px",
                  boxShadow: st.highlight ? "0 0 60px rgba(227,180,85,0.22)" : "none",
                }}
              >
                <div style={{ fontFamily: F.eng, fontSize: 40, fontWeight: 800, color: accent, opacity: 0.85, marginBottom: 6 }}>
                  {marks[i] ?? ""}
                </div>
                <div style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{st.name}</div>
                <div style={{ fontSize: 20, color: C.sub, fontFamily: F.song, marginBottom: 14 }}>{st.law}</div>
                <div style={{ fontSize: 25, lineHeight: 1.7, color: st.highlight ? C.gold : C.ink, fontWeight: st.highlight ? 700 : 400 }}>
                  {st.result}
                </div>
                {st.highlight ? (
                  <div
                    style={{
                      ...pop(frame, fps, 82, 0.5),
                      position: "absolute",
                      top: -20,
                      right: 24,
                      background: C.gold,
                      color: "#1A1206",
                      fontSize: 21,
                      fontWeight: 800,
                      padding: "6px 18px",
                      borderRadius: 999,
                      boxShadow: "0 6px 20px rgba(0,0,0,0.4)",
                    }}
                  >
                    本案认定
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
      <Shockwave delay={90} maxR={420} x="78%" y="46%" />
    </SceneShell>
  );
};
