import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, toneColor } from "../../theme";
import { fadeIn, rise, slideX } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { SceneShell, SectionHeader } from "./SceneShell";
import { LowerThird } from "../base/LowerThird";
import type { SceneProps } from "../../types";

/** 分镜 2 · 案情摘要（动效版）：关键词金线扫过 + 人物条逐个上板 + 音效点位 */
export const BriefScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const b = caseData.brief ?? { summary: [], parties: [] };
  const sweep = interpolate(frame, [30, 70], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell shell={shell}>
      <Sequence from={6}>
        <Audio src={SFX.whoosh} volume={0.4} />
      </Sequence>
      {b.parties.map((_, i) => (
        <Sequence key={i} from={18 + i * 16}>
          <Audio src={SFX.pop} volume={0.5} />
        </Sequence>
      ))}

      <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 28 }}>
        <SectionHeader title="案情摘要" sub={caseData.meta.caseNo} />
        <div style={{ display: "flex", gap: 36, flex: 1, minHeight: 0 }}>
          <div
            style={{
              flex: 1.55,
              ...rise(frame, fps, 8),
              background: C.card,
              border: `1px solid ${C.line}`,
              borderRadius: 20,
              padding: "40px 48px",
              display: "flex",
              flexDirection: "column",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div style={{ fontSize: 19, letterSpacing: 6, color: C.gold, marginBottom: 20, fontFamily: "Segoe UI, sans-serif" }}>
              CASE BRIEF
            </div>
            <div style={{ flex: 1, display: "flex", alignItems: "center" }}>
              <div style={{ fontSize: 33, lineHeight: 2.05 }}>
                {b.summary.map((r, i) => (
                  <span
                    key={i}
                    style={
                      r.hl
                        ? {
                            color: toneColor[r.tone ?? "gold"].main,
                            fontWeight: 700,
                            backgroundImage: `linear-gradient(${toneColor[r.tone ?? "gold"].main}, ${toneColor[r.tone ?? "gold"].main})`,
                            backgroundRepeat: "no-repeat",
                            backgroundSize: `100% 3px`,
                            backgroundPosition: `0 ${100 - sweep}%`,
                          }
                        : undefined
                    }
                  >
                    {r.t}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20, justifyContent: "center" }}>
            {b.parties.map((p, i) => (
              <div
                key={p.name}
                style={{
                  ...slideX(frame, fps, 18 + i * 16, 70),
                  position: "relative",
                  height: 132,
                  background: C.card,
                  border: `1px solid ${C.line}`,
                  borderRadius: 18,
                }}
              >
                <LowerThird
                  name={p.name}
                  role={`${p.role} · ${p.note}`}
                  accent={toneColor[p.tone].main}
                  delay={18 + i * 16}
                />
              </div>
            ))}
          </div>
        </div>
        <div
          style={{
            ...fadeIn(frame, 118, 16),
            textAlign: "center",
            fontSize: 23,
            color: C.sub,
            letterSpacing: 4,
          }}
        >
          —— 下一幕 · 案情动画重演 ——
        </div>
      </div>
    </SceneShell>
  );
};
