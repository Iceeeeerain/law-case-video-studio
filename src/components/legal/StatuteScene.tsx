import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { breathe, EASE, fadeIn, pop, rise, stampIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { Particles } from "../fx";
import { SceneShell } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 2 · 法条卡：条文"被书写"般显现（长条文自适应缩小），
 * 四要素徽标随后逐枚落下 —— 本罪的分析骨架。
 */
import { useVoSync } from "../../lib/sync";
export const StatuteScene: React.FC<SceneProps> = ({ caseData, shell, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = caseData.statute!;
  const points = caseData.statutePoints ?? [];
  const sync = useVoSync(vo);
  const s0 = sync.start(0);
  const s1 = sync.start(1);
  const long = s.clauses.some((c) => c.text.length > 90);
  const clauseSize = long ? 26.5 : 31;

  return (
    <SceneShell shell={shell}>
      <Particles count={22} seed={5} color={C.gold} />
      <Sequence from={Math.round(s0 + 10)}>
        <Audio src={SFX.whoosh} volume={0.12} />
      </Sequence>
      {points.map((_, i) => (
        <Sequence key={i} from={Math.round(s1 + i * 13)}>
          <Audio src={SFX.tick} volume={0.13} />
        </Sequence>
      ))}

      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            width: 1600,
            background:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.011) 0 1px, transparent 1px 4px), linear-gradient(170deg, #12161F 0%, #0C0F16 100%)",
            border: `1px solid ${C.goldLine}`,
            borderRadius: 22,
            padding: "44px 70px 38px",
            boxShadow: "0 30px 80px rgba(0,0,0,0.45), inset 0 0 90px rgba(232,188,94,0.035)",
            position: "relative",
            ...rise(frame, fps, 6, 30),
          }}
        >
          <div style={{ position: "absolute", inset: 12, border: "1px solid rgba(227,180,85,0.18)", borderRadius: 14, pointerEvents: "none" }} />
          {/* 四角花饰 */}
          {[
            { left: 22, top: 22, borderLeft: "2px solid", borderTop: "2px solid" },
            { right: 22, top: 22, borderRight: "2px solid", borderTop: "2px solid" },
            { left: 22, bottom: 22, borderLeft: "2px solid", borderBottom: "2px solid" },
            { right: 22, bottom: 22, borderRight: "2px solid", borderBottom: "2px solid" },
          ].map((o, i) => (
            <div key={i} style={{ position: "absolute", width: 26, height: 26, borderColor: "rgba(232,188,94,0.35)", ...o }} />
          ))}
          <div style={{ position: "absolute", left: 30, top: 0, fontFamily: F.song, fontSize: 110, color: "rgba(227,180,85,0.14)", lineHeight: 1 }}>「</div>
          {/* 法条落印（红章） */}
          <div style={{ position: "absolute", right: 46, top: 34, ...stampIn(frame, fps, Math.round(s1 + 6)) }}>
            <div
              style={{
                width: 96,
                height: 96,
                borderRadius: "50%",
                border: "3px double rgba(226,99,79,0.75)",
                color: C.red,
                background: "rgba(226,99,79,0.07)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.kai,
                fontSize: 48,
                fontWeight: 900,
                transform: "rotate(-14deg)",
                boxShadow: `0 0 ${(12 + breathe(frame, 92) * 8).toFixed(1)}px rgba(226,99,79,0.18)`,
              }}
            >
              刑
            </div>
          </div>

          <div style={{ textAlign: "center", marginBottom: 8 }}>
            <span style={{ fontSize: 22, letterSpacing: 8, color: C.sub, fontFamily: F.song }}>{s.book}</span>
          </div>
          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <span style={{ fontSize: 38, fontWeight: 900, letterSpacing: 3, fontFamily: F.song }}>第{s.articleNo}条</span>
            <span style={{ marginLeft: 16, fontSize: 27, color: C.gold, fontWeight: 700 }}>【{s.articleName}】</span>
          </div>
          <div style={{ height: 1, background: `linear-gradient(90deg, transparent, ${C.goldLine}, transparent)`, marginBottom: 26 }} />

          {s.clauses.map((cl, i) => {
            const p = interpolate(frame, [s0 + 10, sync.end(0) - 6], [0, 100], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            return (
              <div
                key={cl.tag}
                style={{
                  ...rise(frame, fps, Math.round(s0 + 8), 18),
                  marginBottom: 20,
                  clipPath: `inset(0 ${100 - p}% 0 0)`,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    fontSize: 19,
                    color: C.gold,
                    border: `1px solid ${C.goldLine}`,
                    borderRadius: 6,
                    padding: "3px 12px",
                    marginRight: 16,
                    transform: "translateY(-4px)",
                  }}
                >
                  {cl.tag}
                </span>
                <span style={{ fontFamily: F.kai, fontSize: clauseSize, lineHeight: 1.95 }}>{cl.text}</span>
              </div>
            );
          })}

          {/* 四要素徽标 */}
          <div style={{ display: "flex", justifyContent: "center", gap: 26, margin: "26px 0 6px" }}>
            {points.map((pt, i) => {
              const st = pop(frame, fps, Math.round(s1 + i * 13), 0.5);
              return (
                <div
                  key={pt}
                  style={{
                    ...st,
                    fontSize: 24,
                    fontWeight: 800,
                    color: C.gold,
                    background: C.goldSoft,
                    border: `1.5px solid ${C.goldLine}`,
                    borderRadius: 999,
                    padding: "10px 26px",
                    letterSpacing: 2,
                  }}
                >
                  {pt}
                </div>
              );
            })}
          </div>

          <div style={{ ...fadeIn(frame, Math.round(s1 + 26), 20), textAlign: "right", fontSize: 18, color: C.faint, marginTop: 10 }}>
            {s.note}
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
