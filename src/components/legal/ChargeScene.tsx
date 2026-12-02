import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";
import { breathe, EASE, pop, prog, tiltIn } from "../../lib/anim";
import { useVoSync } from "../../lib/sync";
import { flashGlow, KenBurns, SpeechLine } from "../fx";
import { SweepText } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { ChargeData, SceneProps } from "../../types";

/**
 * 分镜 · 第四步「辨罪名 · 处理竞合」：
 * 先排除、再区分、后竞合——三段块随配音逐个出现（下划线生长）。
 */
export const ChargeScene: React.FC<SceneProps & { data: ChargeData }> = ({ caseData, shell, data, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = shell.dur;
  const sync = useVoSync(vo);
  // 句 0 引导（"第四步辨罪名…"），句 1..n 对应块 1..n
  const at = (i: number) => sync.start(Math.min(i + 1, sync.count - 1));

  const tagColor = (tag: string) => (tag.startsWith("排除") ? C.red : tag.startsWith("辨析") ? C.blue : C.gold);

  return (
    <SceneShell shell={shell}>
      <KenBurns dur={D}>
      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title="辨罪名 · 处理竞合" sub={data.caseTag} />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 36 }}>
          {data.blocks.map((b, i) => {
            const d0 = at(i);
            const up = tiltIn(frame, fps, Math.round(d0), 26);
            const lineP = interpolate(frame, [d0 + 12, d0 + 30], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            const tone = tagColor(b.tag);
            const isExclude = b.tag.startsWith("排除");
            const active = frame >= d0 && frame < (i < data.blocks.length - 1 ? at(i + 1) : sync.speechEnd);
            const strikeP = prog(frame, d0 + 12, d0 + 26);
            return (
              <div
                key={i}
                style={{
                  ...up,
                  position: "relative",
                  borderRadius: 10,
                  boxShadow: active ? `0 0 ${(22 + breathe(frame, 84) * 12).toFixed(1)}px rgba(232,188,94,0.10)` : flashGlow(frame, Math.round(d0)),
                }}
              >
                <div style={{ display: "flex", alignItems: "baseline", gap: 18, paddingRight: isExclude ? 78 : 0 }}>
                  <span
                    style={{
                      fontSize: 19,
                      fontWeight: 800,
                      color: tone,
                      border: `1px solid ${tone}66`,
                      background: "rgba(4,6,11,0.8)",
                      borderRadius: 999,
                      padding: "5px 16px",
                      whiteSpace: "nowrap",
                      ...pop(frame, fps, Math.round(d0), 0.4),
                    }}
                  >
                    {b.tag}
                  </span>
                  <span style={{ fontSize: 29, fontWeight: 800, letterSpacing: 1 }}>{b.head}</span>
                </div>
                <div style={{ height: 2, background: isExclude ? "rgba(255,255,255,0.06)" : `${tone}55`, marginTop: 10, width: `${lineP * 100}%` }} />
                <div style={{ opacity: isExclude ? 1 - strikeP * 0.3 : 1 }}>
                  <SweepText from={Math.round(d0 + 14)} to={Math.round(i < data.blocks.length - 1 ? at(i + 1) - 8 : sync.end(sync.count - 1) - 8)} style={{ fontSize: 23.5, lineHeight: 1.85, color: "rgba(239,237,229,0.88)", marginTop: 12 }}>{b.body}</SweepText>
                </div>

                {/* 排除：一刀划除 + ✕ 章——"这条路走不通"直接画在纸上 */}
                {isExclude ? (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      right: 84,
                      top: "76%",
                      height: 4,
                      background: `linear-gradient(90deg, ${C.red}, rgba(232,99,79,0.28))`,
                      transform: `rotate(-1.8deg) scaleX(${strikeP.toFixed(3)})`,
                      transformOrigin: "left center",
                      boxShadow: `0 0 16px ${C.red}88`,
                      opacity: strikeP > 0 ? 0.95 : 0,
                      pointerEvents: "none",
                    }}
                  />
                ) : null}
                {isExclude ? (
                  <div style={{ position: "absolute", right: 6, top: -10, ...pop(frame, fps, Math.round(d0 + 12), 0.4) }}>
                    <div
                      style={{
                        width: 56,
                        height: 56,
                        borderRadius: "50%",
                        border: `3px double ${C.red}`,
                        color: C.red,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 30,
                        fontWeight: 900,
                        background: "rgba(4,6,11,0.72)",
                        transform: "rotate(-10deg)",
                      }}
                    >
                      ✕
                    </div>
                  </div>
                ) : null}

                {active ? <SpeechLine from={Math.round(d0)} to={Math.round(i < data.blocks.length - 1 ? at(i + 1) : sync.speechEnd)} /> : null}
              </div>
            );
          })}
        </div>
      </div>
      </KenBurns>
    </SceneShell>
  );
};
