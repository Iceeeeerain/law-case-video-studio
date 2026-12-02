import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, toneColor } from "../../theme";
import { pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 4 · 案情时间线（动效版）：
 * 时间线比画幅更宽，摄像机横向推移（dolly），节点伴随 tick 逐个点亮。
 */
export const TimelineScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = caseData.timeline ?? [];
  const lineW = interpolate(frame, [12, 60], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // 摄像机横移
  const dolly = interpolate(frame, [14, 236], [0, -620], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell shell={shell}>
      {items.map((_, i) => (
        <Sequence key={i} from={16 + i * 22}>
          <Audio src={SFX.tick} volume={0.55} />
        </Sequence>
      ))}

      <div style={{ height: "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <SectionHeader title="案发经过" sub="21:40 – 21:43 · 夜市收摊时分" />
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div
            style={{
              width: 2560,
              height: "100%",
              display: "grid",
              gridTemplateColumns: "repeat(4, 590px)",
              gridTemplateRows: "1fr 92px 1fr",
              columnGap: 36,
              marginTop: 14,
              transform: `translateX(${dolly}px)`,
            }}
          >
            {/* 中轴线 */}
            <div style={{ gridColumn: `1 / 5`, gridRow: 2, position: "relative" }}>
              <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, background: C.line }} />
              <div
                style={{
                  position: "absolute",
                  top: "calc(50% - 1px)",
                  left: 0,
                  height: 3,
                  width: `${lineW}%`,
                  background: `linear-gradient(90deg, ${C.gold}, ${C.red})`,
                  boxShadow: "0 0 18px rgba(227,180,85,0.4)",
                }}
              />
            </div>

            {items.map((it, i) => {
              const above = i % 2 === 0;
              const tone = toneColor[it.tone];
              return (
                <React.Fragment key={`${it.time}-${it.title}`}>
                  <div
                    style={{
                      gridRow: above ? 1 : 3,
                      gridColumn: i + 1,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                      ...rise(frame, fps, 16 + i * 22, 30),
                    }}
                  >
                    <div
                      style={{
                        background: C.card,
                        border: `1px solid ${C.line}`,
                        borderTop: `3px solid ${tone.main}`,
                        borderRadius: 16,
                        padding: "24px 28px",
                        height: "fit-content",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                        <span style={{ fontSize: 22, fontFamily: F.eng, color: tone.main, fontWeight: 700 }}>{it.time}</span>
                        <span
                          style={{
                            fontSize: 18,
                            padding: "4px 14px",
                            borderRadius: 999,
                            color: tone.main,
                            background: tone.soft,
                            border: `1px solid ${tone.main}55`,
                          }}
                        >
                          {it.tag}
                        </span>
                      </div>
                      <div style={{ fontSize: 31, fontWeight: 700, marginBottom: 10 }}>{it.title}</div>
                      <div style={{ fontSize: 22, lineHeight: 1.75, color: C.sub }}>{it.detail}</div>
                    </div>
                  </div>
                  <div style={{ gridRow: 2, gridColumn: i + 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div
                      style={{
                        ...pop(frame, fps, 12 + i * 22, 0.3),
                        width: 22,
                        height: 22,
                        borderRadius: "50%",
                        background: tone.main,
                        border: "4px solid #0B1424",
                        boxShadow: `0 0 20px ${tone.main}`,
                      }}
                    />
                  </div>
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
