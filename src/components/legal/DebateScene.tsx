import React from "react";
import { Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";
import { rise } from "../../lib/anim";
import { useShake } from "../../lib/useShake";
import { SFX } from "../../lib/audio";
import { Shockwave } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 6 · 控辩交锋（动效版）：
 * 两块意见栏从左右对撞入场（落位 thud + 震屏），VS 徽章砸入 + 冲击波。
 */
export const DebateScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const d = caseData.debate ?? { proLabel: "控方意见", defLabel: "辩方意见", pro: [], def: [] };
  const shake = useShake([
    { frame: 9, amp: 8 },
    { frame: 14, amp: 8 },
    { frame: 40, amp: 10 },
  ]);

  const col = (label: string, list: string[], accent: string, baseDelay: number, fromDir: number) => {
    const sp = spring({ frame: frame - 6, fps, config: { damping: 13, mass: 0.9 } });
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          background: C.card,
          border: `1px solid ${C.line}`,
          borderTop: `4px solid ${accent}`,
          borderRadius: 20,
          padding: "32px 40px",
          opacity: interpolate(sp, [0, 0.2], [0, 1], { extrapolateRight: "clamp" }),
          transform: `translateX(${(1 - sp) * fromDir * 170}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 10 }}>
          <span style={{ width: 14, height: 14, borderRadius: "50%", background: accent, boxShadow: `0 0 14px ${accent}` }} />
          <span style={{ fontSize: 34, fontWeight: 800, color: accent, letterSpacing: 4 }}>{label}</span>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-evenly" }}>
          {list.map((t, j) => (
            <div key={j} style={{ ...rise(frame, fps, baseDelay + j * 16, 22), display: "flex", gap: 16 }}>
              <span style={{ marginTop: 15, width: 8, height: 8, borderRadius: "50%", background: accent, flexShrink: 0 }} />
              <span style={{ fontSize: 26.5, lineHeight: 1.75 }}>{t}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const vsProg = spring({ frame: frame - 34, fps, config: { damping: 11, mass: 0.6 } });
  const vsOpacity = interpolate(vsProg, [0, 0.3], [0, 1], { extrapolateRight: "clamp" });
  const pulse = 1 + Math.sin(frame / 7) * 0.025;

  return (
    <SceneShell shell={shell}>
      <Sequence from={9}>
        <Audio src={SFX.thud} volume={0.7} />
      </Sequence>
      <Sequence from={14}>
        <Audio src={SFX.thud} volume={0.7} />
      </Sequence>
      <Sequence from={34}>
        <Audio src={SFX.thud} volume={0.85} />
      </Sequence>
      <Sequence from={58}>
        <Audio src={SFX.whoosh} volume={0.35} />
      </Sequence>

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title="控辩交锋" sub="同一事实，两种叙事" />
        <div style={{ flex: 1, display: "flex", gap: 96, position: "relative", marginTop: 16, transform: shake }}>
          {col(d.proLabel, d.pro, C.red, 24, 1)}
          {col(d.defLabel, d.def, C.blue, 36, -1)}
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "42%",
              opacity: vsOpacity,
              transform: `translate(-50%, -50%) scale(${(0.4 + 0.6 * vsProg) * pulse})`,
              width: 118,
              height: 118,
              borderRadius: "50%",
              background: "#0C1526",
              border: `2px solid ${C.gold}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 40px rgba(227,180,85,0.35)",
            }}
          >
            <span style={{ fontFamily: "Segoe UI, sans-serif", fontSize: 46, fontWeight: 900, color: C.gold, letterSpacing: 2 }}>VS</span>
          </div>
          <Shockwave delay={34} maxR={360} x="50%" y="42%" />
        </div>
      </div>
    </SceneShell>
  );
};
