import React from "react";
import { Audio, Easing, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { fadeIn, floatY, pop, rise } from "../../lib/anim";
import { useShake } from "../../lib/useShake";
import { SFX } from "../../lib/audio";
import { ImpactFlash, Particles, Shockwave } from "../fx";
import { SceneShell } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 1 · 片头（动效版）：
 * 法槌起落 → 砸下瞬间 闪光+震屏+thud → 标题逐字弹入 + 微粒氛围。
 */
export const TitleScene: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = caseData.meta;
  const lineW = interpolate(frame, [46, 74], [0, 460], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shake = useShake([{ frame: 27, amp: 9 }]);

  // 法槌摆角：抬起 → 加速落下（27f 命中）→ 回弹静止
  const rot = interpolate(frame, [12, 27, 44], [-58, 0, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.quad),
  });
  const gavelIn = rise(frame, fps, 0, 30);

  return (
    <SceneShell shell={shell}>
      <Audio src={SFX.riser} volume={0.4} />
      <Sequence from={27}>
        <Audio src={SFX.thud} volume={0.95} />
      </Sequence>
      <Sequence from={2}>
        <Audio src={SFX.whoosh} volume={0.35} />
      </Sequence>

      <Particles count={40} seed={3} />
      <div
        style={{
          position: "absolute",
          right: -180,
          top: -220,
          width: 640,
          height: 640,
          borderRadius: "50%",
          border: `1px solid ${C.goldLine}`,
          opacity: 0.28,
          transform: `rotate(${frame * 0.04}deg) translateY(${floatY(frame, 10, 180)}px)`,
        }}
      />

      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          transform: shake,
        }}
      >
        {/* 法槌 */}
        <div style={{ ...gavelIn, height: 190, marginBottom: 6 }}>
          <svg width={300} height={190} viewBox="0 0 300 190">
            <rect x={66} y={158} width={104} height={16} rx={5} fill="#5A4632" />
            <g transform={`rotate(${rot}, 210, 160)`}>
              <line x1={210} y1={160} x2={122} y2={84} stroke="#7A5A34" strokeWidth={15} strokeLinecap="round" />
              <g transform="rotate(-38, 112, 74)">
                <rect x={60} y={48} width={104} height={52} rx={14} fill="#9A6B38" />
                <rect x={60} y={60} width={104} height={8} fill={C.gold} opacity={0.85} />
                <rect x={60} y={82} width={104} height={8} fill={C.gold} opacity={0.85} />
              </g>
            </g>
          </svg>
        </div>

        <div
          style={{
            ...fadeIn(frame, 4, 12),
            display: "flex",
            gap: 20,
            alignItems: "center",
            marginBottom: 30,
          }}
        >
          <span
            style={{
              padding: "10px 28px",
              border: `1px solid ${C.goldLine}`,
              borderRadius: 999,
              color: C.gold,
              fontSize: 24,
              letterSpacing: 4,
              background: C.goldSoft,
            }}
          >
            {m.chapter}
          </span>
          <span style={{ color: C.sub, fontSize: 21, letterSpacing: 2, fontFamily: F.eng }}>
            {m.caseNo}
          </span>
        </div>

        <h1 style={{ margin: 0, fontSize: 112, fontWeight: 900, letterSpacing: 10, lineHeight: 1.15, textShadow: "0 8px 40px rgba(0,0,0,0.5)" }}>
          {m.title.split("").map((ch, i) => (
            <span
              key={i}
              style={{
                display: "inline-block",
                ...pop(frame, fps, 32 + i * 2.2, 0.55),
              }}
            >
              {ch}
            </span>
          ))}
        </h1>

        <div style={{ display: "flex", alignItems: "center", gap: 18, margin: "34px 0 30px" }}>
          <div style={{ height: 1, width: lineW, background: `linear-gradient(90deg, transparent, ${C.gold})` }} />
          <div
            style={{
              width: 10,
              height: 10,
              background: C.gold,
              transform: "rotate(45deg)",
              opacity: interpolate(frame, [56, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            }}
          />
          <div style={{ height: 1, width: lineW, background: `linear-gradient(90deg, ${C.gold}, transparent)` }} />
        </div>

        <div style={{ ...rise(frame, fps, 56, 24), fontSize: 42, fontFamily: F.kai, letterSpacing: 3 }}>
          {m.subtitle}
        </div>

        <div
          style={{
            ...fadeIn(frame, 78, 16),
            marginTop: 48,
            fontSize: 19,
            color: C.faint,
            letterSpacing: 2,
            maxWidth: 1100,
            lineHeight: 1.7,
          }}
        >
          {m.disclaimer}
        </div>
      </div>

      <ImpactFlash delay={27} x="50%" y="24%" size={640} color="#FFEFC9" />
      <Shockwave delay={27} maxR={380} x="50%" y="24%" />
    </SceneShell>
  );
};
