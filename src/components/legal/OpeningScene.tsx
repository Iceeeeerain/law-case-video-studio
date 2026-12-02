import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { EASE, fadeIn, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { ImpactFlash, Kinetic, Particles } from "../fx";
import { SceneShell } from "./SceneShell";
import type { SceneProps } from "../../types";

const MONO = "'Consolas','Menlo','Microsoft YaHei',monospace";

const LOG: { t: string; ok?: string; okTone?: string }[] = [
  { t: "> init classroom --case=285.2", ok: undefined },
  { t: "载入案卷 …………………… 3 份指导案例", ok: "OK", okTone: undefined },
  { t: "检索 刑法 第二百八十五条 第二款", ok: "OK", okTone: undefined },
  { t: "授权校验 ……………………………", ok: "DENIED", okTone: "red" },
];

/**
 * 分镜 1 · 数字片头：
 * 终端开机 → 日志逐行打印 → 「授权校验 DENIED」轻击 → 罪名浮现。
 * 节拍全部按 shell.dur 比例锚定，适配配音驱动的场景时长。
 */
import { useVoSync } from "../../lib/sync";
export const OpeningScene: React.FC<SceneProps> = ({ caseData, shell, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const m = caseData.meta;
  const sync = useVoSync(vo);
  const denied = sync.at(0, 0.3);
  const titleAt = sync.at(0, 0.45);

  const lineSpan = (denied - sync.start(0)) / 3.4;
  const lineStart = (i: number) => sync.start(0) + i * lineSpan;
  const chars = (i: number) => {
    const span = LOG[i].ok ? lineSpan * 0.72 : lineSpan * 0.95;
    const p = interpolate(frame, [lineStart(i), lineStart(i) + span], [0, LOG[i].t.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: EASE,
    });
    return LOG[i].t.slice(0, Math.round(p));
  };
  const done = (i: number) => frame >= lineStart(i) + lineSpan * 0.8;

  const sub = rise(frame, fps, titleAt + 14, 20);
  const chip = fadeIn(frame, titleAt + 26, 16);
  const disc = fadeIn(frame, titleAt + 44, 18);
  const panelDim = interpolate(frame, [titleAt - 8, titleAt + 20], [1, 0.32], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneShell shell={shell}>
      <Audio src={SFX.tick} volume={0.14} />
      <Sequence from={Math.round(lineStart(1))}>
        <Audio src={SFX.tick} volume={0.14} />
      </Sequence>
      <Sequence from={Math.round(lineStart(2))}>
        <Audio src={SFX.tick} volume={0.14} />
      </Sequence>
      <Sequence from={Math.round(denied)}>
        <Audio src={SFX.thud} volume={0.18} />
      </Sequence>
      <Sequence from={Math.round(titleAt)}>
        <Audio src={SFX.whoosh} volume={0.12} />
      </Sequence>

      <Particles count={26} seed={13} color={C.gold} />

      {/* 背景水印：条文号 285（呼吸漂移，给片头一层纵深） */}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <span
          style={{
            fontFamily: F.eng,
            fontSize: 620,
            fontWeight: 900,
            letterSpacing: -30,
            lineHeight: 1,
            color: "rgba(232,188,94,0.032)",
            transform: `translateY(${(Math.sin(frame / 200) * 12).toFixed(1)}px) scale(${(1 + Math.sin(frame / 260) * 0.012).toFixed(4)})`,
            textShadow: "0 0 140px rgba(232,188,94,0.10)",
          }}
        >
          285
        </span>
      </div>

      {/* 终端窗 */}
      <div
        style={{
          position: "absolute",
          left: 360,
          right: 360,
          top: 130,
          opacity: panelDim,
          transform: `scale(${interpolate(frame, [titleAt - 8, titleAt + 30], [1, 0.92], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE })}) translateY(${interpolate(frame, [titleAt - 8, titleAt + 30], [0, -26], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
          background: "rgba(4,9,17,0.88)",
          border: `1px solid ${C.line}`,
          borderRadius: 16,
          boxShadow: "0 24px 70px rgba(0,0,0,0.5)",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "14px 20px", borderBottom: `1px solid ${C.line}` }}>
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#E25C4A88" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#E3B45588" }} />
          <span style={{ width: 12, height: 12, borderRadius: "50%", background: "#59B87E88" }} />
          <span style={{ marginLeft: 14, fontSize: 17, color: C.faint, fontFamily: MONO }}>root@criminal-law: ~</span>
        </div>
        <div style={{ padding: "30px 36px 34px", fontFamily: MONO, fontSize: 27, lineHeight: 2.1 }}>
          {LOG.map((l, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, color: C.sub, whiteSpace: "pre" }}>
              <span>{chars(i)}</span>
              {l.ok && done(i) ? (
                <span
                  style={{
                    fontSize: 19,
                    fontWeight: 800,
                    letterSpacing: 2,
                    padding: "2px 12px",
                    borderRadius: 6,
                    color: l.okTone === "red" ? C.red : C.green,
                    border: `1px solid ${l.okTone === "red" ? "rgba(226,92,74,0.6)" : "rgba(89,184,126,0.5)"}`,
                  }}
                >
                  {l.ok}
                </span>
              ) : null}
              {!l.ok && !l.okTone && frame < lineStart(i) + lineSpan && i === LOG.length - 1 ? (
                <span style={{ width: 12, height: 26, background: C.gold, opacity: Math.sin(frame / 4) > 0 ? 0.9 : 0.15 }} />
              ) : null}
            </div>
          ))}
        </div>
      </div>

      <ImpactFlash delay={Math.round(denied)} x="50%" y="36%" size={560} color="#FFE3D8" />

      {/* 引导句 + 标题 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 520, textAlign: "center" }}>
        <div style={{ ...fadeIn(frame, titleAt - 6, 14), fontSize: 34, fontFamily: F.kai, color: C.sub, letterSpacing: 4, marginBottom: 22 }}>
          今天我要讲的罪名是
        </div>
        <h1 style={{ ...fadeIn(frame, titleAt, 12), margin: 0, fontSize: 84, fontWeight: 900, letterSpacing: 6, color: C.ink, textShadow: "0 8px 40px rgba(0,0,0,0.55)" }}>
          <Kinetic text={m.title} delay={titleAt} stagger={1.15} />
        </h1>
        <div style={{ ...sub, marginTop: 26, fontSize: 36, fontFamily: F.kai, color: C.gold, letterSpacing: 3 }}>
          {m.subtitle}
        </div>
        <div style={{ ...chip, marginTop: 30, fontSize: 19, color: C.sub, letterSpacing: 3, fontFamily: MONO }}>
          {m.caseNo}
        </div>
        <div style={{ ...disc, marginTop: 30, fontSize: 17, color: C.faint, letterSpacing: 1, lineHeight: 1.7, maxWidth: 1150, marginLeft: "auto", marginRight: "auto" }}>
          {m.disclaimer}
        </div>
      </div>
    </SceneShell>
  );
};
