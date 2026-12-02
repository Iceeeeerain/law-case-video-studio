import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { EASE, pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 3 · 七步分析法：路径线生长，七个站点逐个点亮；
 * 尾段三行"卡点"标记错行落下（互不重叠），预告三个案例各自的战场。
 */
export const MethodScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const method = caseData.method!;
  const D = shell.dur;
  const at = (f: number) => f * D;

  const lineP = interpolate(frame, [at(0.08), at(0.46)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const n = method.steps.length;
  const cx = (i: number) => 170 + (i / (n - 1)) * 1580;
  const stationAt = (i: number) => at(0.1) + (i / (n - 1)) * at(0.36);

  const marks: { station: number; tag: string; stuck: string; row: number }[] = [
    { station: 2, tag: "检例36号", stuck: "卡在「列要件」", row: 0 },
    { station: 3, tag: "检例68号", stuck: "卡在「辨罪名」", row: 1 },
    { station: 2, tag: "沪静检2025", stuck: "卡在「授权+情节」", row: 2 },
  ];

  return (
    <SceneShell shell={shell}>
      {method.steps.map((_, i) => (
        <Sequence key={i} from={Math.round(stationAt(i))}>
          <Audio src={SFX.tick} volume={0.28} />
        </Sequence>
      ))}

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title={method.title} sub={method.sub} />

        <div style={{ flex: 1, position: "relative", marginTop: 20 }}>
          {/* 路径线 */}
          <div style={{ position: "absolute", left: 170, width: 1580, top: 282, height: 3, background: C.line }} />
          <div
            style={{
              position: "absolute",
              left: 170,
              top: 280,
              height: 5,
              width: `${lineP * 100}%`,
              background: `linear-gradient(90deg, ${C.blue}, ${C.gold})`,
              boxShadow: "0 0 18px rgba(227,180,85,0.35)",
            }}
          />

          {/* 站点 */}
          {method.steps.map((s, i) => {
            const st = pop(frame, fps, Math.round(stationAt(i)), 0.4);
            const reached = frame >= stationAt(i);
            return (
              <div key={s} style={{ position: "absolute", left: cx(i) - 100, top: 218, width: 200, textAlign: "center", ...st }}>
                <div
                  style={{
                    width: 62,
                    height: 62,
                    margin: "0 auto",
                    borderRadius: "50%",
                    background: reached ? C.goldSoft : C.card,
                    border: `2px solid ${reached ? C.gold : C.line}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontFamily: F.eng,
                    fontSize: 23,
                    fontWeight: 800,
                    color: reached ? C.gold : C.sub,
                    boxShadow: reached ? "0 0 22px rgba(227,180,85,0.3)" : "none",
                  }}
                >
                  {String(i + 1).padStart(2, "0")}
                </div>
                <div style={{ marginTop: 12, fontSize: 28, fontWeight: 700, letterSpacing: 2 }}>{s}</div>
              </div>
            );
          })}

          {/* 三案卡点：三行错开 */}
          {marks.map((mk, i) => {
            const d = at(0.54) + i * at(0.09);
            const st = rise(frame, fps, Math.round(d), 20);
            const x = cx(mk.station) - 110;
            return (
              <div key={mk.tag} style={{ position: "absolute", left: x, top: 460 + mk.row * 96, width: 260, ...st }}>
                <div style={{ fontSize: 19, color: C.gold, letterSpacing: 2, fontFamily: F.eng, marginBottom: 6 }}>{mk.tag}</div>
                <div
                  style={{
                    display: "inline-block",
                    fontSize: 22,
                    fontWeight: 800,
                    color: C.gold,
                    background: "rgba(6,11,21,0.85)",
                    border: `1px solid ${C.goldLine}`,
                    borderRadius: 999,
                    padding: "8px 22px",
                    whiteSpace: "nowrap",
                  }}
                >
                  {mk.stuck}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};
