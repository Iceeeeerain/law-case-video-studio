import React from "react";
import { Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";
import { fadeIn, rise } from "../../lib/anim";
import { useShake } from "../../lib/useShake";
import { SFX } from "../../lib/audio";
import { ImpactFlash, InkSplatter, Shockwave } from "../fx";
import { SceneShell } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 10 · 课堂结论（动效版）：
 * riser 蓄力 → 红章从天而降砸下（overshoot 缩放 + 闪光 + 墨迹飞溅 + 冲击波 + 震屏 + stamp）。
 */
export const VerdictScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const v = caseData.verdict ?? { label: "", conclusion: "", basis: [], reflections: [] };
  const shake = useShake([{ frame: 60, amp: 15 }]);

  // 印章：2.4 倍高空砸下 → 过冲回弹
  const p = spring({ frame: frame - 60, fps, config: { damping: 9, mass: 0.9 } });
  const sealScale = 2.4 - 1.4 * p;
  const sealOpacity = interpolate(p, [0, 0.18], [0, 1], { extrapolateRight: "clamp" });

  return (
    <SceneShell shell={shell}>
      <Sequence from={28}>
        <Audio src={SFX.riser} volume={0.55} />
      </Sequence>
      <Sequence from={60}>
        <Audio src={SFX.stamp} volume={1} />
      </Sequence>
      {[26, 42, 58].map((f, i) => (
        <Sequence key={i} from={f}>
          <Audio src={SFX.tick} volume={0.5} />
        </Sequence>
      ))}

      <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 24, transform: shake }}>
        <div style={{ display: "flex", gap: 40, flex: 1, minHeight: 0 }}>
          <div
            style={{
              flex: 1.4,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              background: C.card,
              border: `1px solid ${C.line}`,
              borderRadius: 20,
              padding: "34px 44px",
              ...rise(frame, fps, 6),
            }}
          >
            <div style={{ fontSize: 21, letterSpacing: 5, color: C.gold, marginBottom: 14 }}>{v.label}</div>
            <div style={{ fontSize: 48, fontWeight: 900, color: C.gold, letterSpacing: 2, marginBottom: 24, ...rise(frame, fps, 12, 20) }}>
              {v.conclusion}
            </div>
            {v.basis.map((t, i) => (
              <div key={i} style={{ ...rise(frame, fps, 26 + i * 16, 18), display: "flex", gap: 14, marginBottom: 14 }}>
                <span style={{ color: C.green, fontSize: 26, fontWeight: 900, flexShrink: 0 }}>✓</span>
                <span style={{ fontSize: 25.5, lineHeight: 1.7 }}>{t}</span>
              </div>
            ))}
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18 }}>
            <div
              style={{
                width: 252,
                height: 252,
                borderRadius: "50%",
                border: `6px double ${C.red}`,
                opacity: sealOpacity,
                transform: `rotate(-12deg) scale(${sealScale})`,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                boxShadow: "0 0 0 6px rgba(226,92,74,0.15), inset 0 0 30px rgba(226,92,74,0.12)",
              }}
            >
              <div style={{ fontSize: 46, fontWeight: 900, color: C.red, letterSpacing: 6 }}>正当防卫</div>
              <div style={{ fontSize: 22, color: C.red, letterSpacing: 3, marginTop: 10 }}>不负刑事责任</div>
            </div>
            <div style={{ ...fadeIn(frame, 78, 16), fontSize: 19, color: C.faint, letterSpacing: 2 }}>
              教学示例 · 裁判要旨
            </div>
          </div>
        </div>

        <div
          style={{
            border: `1px solid ${C.line}`,
            borderLeft: `5px solid ${C.amber}`,
            borderRadius: 16,
            background: C.card,
            padding: "22px 36px",
            ...rise(frame, fps, 74, 24),
          }}
        >
          <div style={{ fontSize: 22, color: C.amber, fontWeight: 800, letterSpacing: 5, marginBottom: 10 }}>课后思考</div>
          {v.reflections.map((q, i) => (
            <div key={i} style={{ ...rise(frame, fps, 86 + i * 14, 16), fontSize: 24.5, lineHeight: 1.65, marginBottom: 4 }}>
              {i + 1}. {q}
            </div>
          ))}
        </div>
      </div>

      <ImpactFlash delay={60} x="72%" y="42%" size={720} color="#FFE9D9" />
      <InkSplatter delay={60} x={1345} y={455} />
      <Shockwave delay={60} maxR={460} x="72%" y="42%" color={C.red} />
    </SceneShell>
  );
};
