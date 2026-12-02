/**
 * 场景外壳：全片统一的背景、页眉、章节标、进度条与免责水印。
 * 每个分镜组件都包在 <SceneShell> 里，保证课堂视频的栏目感。
 */
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { fadeIn, prog, rise } from "../../lib/anim";
import { Atmosphere, Kinetic, LightSweep, Particles } from "../fx";
import type { ShellInfo } from "../../types";

export const SceneShell: React.FC<{ shell: ShellInfo; children: React.ReactNode; bleed?: boolean }> = ({
  shell,
  children,
  bleed = false,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, shell.dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${C.bg0} 0%, #070910 55%, ${C.bg0} 100%)`,
        fontFamily: F.sans,
        color: C.ink,
      }}
    >
      {/* 氛围层 v2：漂移光团 + 平移网格 + 呼吸暗角（持续低频运动） */}
      <Atmosphere />

      {/* 角标 */}
      <div
        style={{
          position: "absolute",
          left: 44,
          top: 96,
          width: 34,
          height: 34,
          borderLeft: `2px solid ${C.goldLine}`,
          borderTop: `2px solid ${C.goldLine}`,
          opacity: 0.55,
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 44,
          bottom: 78,
          width: 34,
          height: 34,
          borderRight: `2px solid ${C.goldLine}`,
          borderBottom: `2px solid ${C.goldLine}`,
          opacity: 0.55,
        }}
      />

      {/* 氛围层：开场扫光 + 低密度金色尘埃（垫在内容下） */}
      <LightSweep />
      <Particles count={12} seed={7} opacityScale={0.42} />

      {/* 内容区（先渲染，页眉/水印压在其上；底部 150px 留给字幕条） */}
      <AbsoluteFill style={{ padding: bleed ? 0 : "118px 96px 150px" }}>{children}</AbsoluteFill>

      {/* 顶栏 */}
      <div
        style={{
          position: "absolute",
          top: 38,
          left: 64,
          display: "flex",
          alignItems: "center",
          gap: 16,
          ...fadeIn(frame, 0, 12),
        }}
      >
        <span style={{ fontSize: 26 }}>⚖️</span>
        <span style={{ fontSize: 24, fontWeight: 700, color: C.gold, letterSpacing: 4 }}>
          {shell.course}
        </span>
        <span style={{ width: 1, height: 22, background: C.line }} />
        <span style={{ fontSize: 17, color: C.faint, letterSpacing: 4, fontFamily: F.eng }}>
          CRIMINAL LAW CASE LAB
        </span>
      </div>
      <div
        style={{
          position: "absolute",
          top: 34,
          right: 64,
          display: "flex",
          alignItems: "center",
          gap: 14,
          ...fadeIn(frame, 4, 12),
        }}
      >
        <span style={{ fontSize: 20, color: C.sub }}>
          第 {shell.index} / {shell.total} 幕
        </span>
        <span
          style={{
            fontSize: 20,
            color: C.gold,
            border: `1px solid ${C.goldLine}`,
            borderRadius: 999,
            padding: "7px 20px",
            letterSpacing: 4,
            background: C.goldSoft,
          }}
        >
          {shell.label}
        </span>
      </div>

      {/* 免责水印 + 进度条 */}
      <div
        style={{
          position: "absolute",
          bottom: 30,
          right: 64,
          fontSize: 15,
          color: "rgba(255,255,255,0.24)",
          letterSpacing: 2,
        }}
      >
        教学虚构案例 · 不指向任何真实人物
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 5,
          background: "rgba(255,255,255,0.06)",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress * 100}%`,
            background: `linear-gradient(90deg, ${C.red}, ${C.gold}, #FFF3D0)`,
            backgroundSize: "200% 100%",
            backgroundPosition: `${(frame * 1.4) % 200}% 0%`,
            boxShadow: "0 0 14px rgba(232,188,94,0.55)",
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

/** 场景内小节标题 */
export const SectionHeader: React.FC<{ title: string; sub?: string }> = ({ title, sub }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const barP = prog(frame, 0, 14);
  const lineP = prog(frame, 6, 30);
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, ...rise(frame, fps, 0, 18) }}>
      <div
        style={{
          width: 10,
          height: 42,
          background: C.gold,
          borderRadius: 3,
          transform: `scaleY(${barP.toFixed(3)})`,
          transformOrigin: "50% 0%",
          boxShadow: "0 0 16px rgba(232,188,94,0.45)",
        }}
      />
      <div style={{ position: "relative" }}>
        <div style={{ fontSize: 46, fontWeight: 800, letterSpacing: 3 }}>
          <Kinetic text={title} delay={2} stagger={1.3} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 0,
            bottom: -4,
            height: 2,
            width: `${(lineP * 100).toFixed(1)}%`,
            background: `linear-gradient(90deg, ${C.gold}, ${C.goldLine}, transparent)`,
            opacity: 0.75,
          }}
        />
      </div>
      {sub ? <div style={{ fontSize: 22, color: C.sub, marginTop: 10, ...fadeIn(frame, 12, 16) }}>{sub}</div> : null}
    </div>
  );
};
