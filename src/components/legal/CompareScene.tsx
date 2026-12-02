import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, toneColor } from "../../theme";
import { breathe, EASE, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { Shockwave } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

const SHORT = ["看", "争", "列", "辨", "竞", "结", "复"];

/**
 * 分镜 10 · 三案对照：三条轨道，每个案子的小车沿七步法行驶，
 * 在各自的"卡点"急停并亮起标签 —— 最后四要素合流。
 */
import { useVoSync } from "../../lib/sync";
export const CompareScene: React.FC<SceneProps> = ({ caseData, shell, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cmp = caseData.compare!;
  const sync = useVoSync(vo);
  const D = shell.dur;
  const at = (f: number) => f * D;
  const stuck = [2, 3, 2.5]; // 各案卡点所在站点

  const laneY = (i: number) => 260 + i * 155;

  return (
    <SceneShell shell={shell}>
      {cmp.columns.map((_, i) => (
        <Sequence key={i} from={Math.round(sync.start(i) + (sync.end(i) - sync.start(i)) * 0.55)}>
          <Audio src={SFX.tick} volume={0.15} />
        </Sequence>
      ))}
      <Sequence from={Math.round(sync.start(3))}>
        <Audio src={SFX.ding} volume={0.13} />
      </Sequence>

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title={cmp.title} sub={cmp.sub} />
        <div style={{ flex: 1, position: "relative" }}>
          {/* 站点刻度（第一行上方） */}
          <div style={{ position: "absolute", left: 560, right: 120, top: 208, display: "flex", justifyContent: "space-between" }}>
            {SHORT.map((s, i) => (
              <span key={i} style={{ fontSize: 19, color: C.faint, fontFamily: F.sans, width: 40, textAlign: "center" }}>
                {s}
              </span>
            ))}
          </div>

          {cmp.columns.map((col, i) => {
            const t0 = sync.start(i);
            const t1 = t0 + (sync.end(i) - sync.start(i)) * 0.55;
            const p = interpolate(frame, [t0, t1], [0, stuck[i] / (SHORT.length - 1)], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: EASE,
            });
            const tone = toneColor[col.tone].main;
            const labelOp = interpolate(frame, [t1, t1 + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={i} style={{ position: "absolute", left: 0, right: 0, top: laneY(i) - 60, height: 150 }}>
                {/* 案名 */}
                <div style={{ position: "absolute", left: 90, top: 30, width: 430, ...rise(frame, fps, Math.round(t0 - at(0.05)), 16) }}>
                  <div style={{ fontSize: 27, fontWeight: 900, whiteSpace: "pre-line", lineHeight: 1.4 }}>{col.case}</div>
                </div>
                {/* 轨道容器：站点/小车/卡点标签共用同一坐标系 */}
                <div style={{ position: "absolute", left: 560, right: 120, top: 0, bottom: 0 }}>
                  <div style={{ position: "absolute", left: 0, right: 0, top: 108, height: 2, background: C.line }} />
                  {SHORT.map((_, k) => {
                    const x = (k / (SHORT.length - 1)) * 100;
                    const reached = p >= k / (SHORT.length - 1) - 0.001;
                    return (
                      <div
                        key={k}
                        style={{
                          position: "absolute",
                          left: `calc(${x}% - 8px)`,
                          top: 101,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: reached ? tone : "transparent",
                          border: `2px solid ${reached ? tone : C.sub}`,
                          opacity: reached ? 1 : 0.4,
                        }}
                      />
                    );
                  })}
                  {/* 彗星拖尾 */}
                  {Array.from({ length: 5 }).map((_, k) => {
                    const pk = Math.max(0, p - (k + 1) * 0.02);
                    const size = 20 - k * 3;
                    return (
                      <div
                        key={`trail-${k}`}
                        style={{
                          position: "absolute",
                          left: `calc(${pk * 100}% - ${size / 2}px)`,
                          top: 98 + (22 - size) / 2,
                          width: size,
                          height: size,
                          borderRadius: "50%",
                          background: tone,
                          opacity: p > 0.02 ? 0.3 - k * 0.05 : 0,
                          filter: "blur(1.2px)",
                        }}
                      />
                    );
                  })}
                  {/* 行进小车 */}
                  <div
                    style={{
                      position: "absolute",
                      left: `calc(${p * 100}% - 11px)`,
                      top: 98,
                      width: 22,
                      height: 22,
                      borderRadius: "50%",
                      background: tone,
                      boxShadow: `0 0 ${(16 + breathe(frame, 50) * 12).toFixed(1)}px ${tone}`,
                      opacity: p > 0 ? 1 : 0,
                    }}
                  />
                  {/* 卡点急停冲击环 */}
                  <Shockwave
                    delay={Math.round(t1)}
                    maxR={96}
                    color={tone}
                    x={`${(((stuck[i] ?? 2) / (SHORT.length - 1)) * 100).toFixed(2)}%`}
                    y="108px"
                  />
                  {/* 卡点标签（对齐卡点站） */}
                  <div
                    style={{
                      position: "absolute",
                      left: `${((stuck[i] ?? 2) / (SHORT.length - 1)) * 100}%`,
                      top: 30,
                      transform: `translateX(${(stuck[i] ?? 2) / (SHORT.length - 1) < 0.2 ? "0%" : (stuck[i] ?? 2) / (SHORT.length - 1) > 0.8 ? "-100%" : "-50%"})`,
                      opacity: labelOp,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span style={{ fontSize: 21, fontWeight: 800, color: tone, border: `1px solid ${tone}66`, background: "rgba(6,11,21,0.85)", borderRadius: 999, padding: "7px 20px", whiteSpace: "nowrap", display: "inline-block" }}>
                      {col.stuck} · {col.key}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 四要素合流（轨道区下方固定位置） */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 812, textAlign: "center", ...rise(frame, fps, Math.round(sync.start(3)), 20) }}>
          <span
            style={{
              fontSize: 24,
              color: C.gold,
              letterSpacing: 2,
              background: "linear-gradient(90deg, rgba(232,188,94,0.14), rgba(232,188,94,0.05), rgba(232,188,94,0.14))",
              backgroundSize: "200% 100%",
              backgroundPosition: `${(frame * 0.8) % 200}% 0%`,
              border: `1px solid ${C.goldLine}`,
              borderRadius: 999,
              padding: "13px 32px",
              display: "inline-block",
              whiteSpace: "nowrap",
              boxShadow: `0 0 ${(24 + breathe(frame, 90) * 14).toFixed(1)}px rgba(232,188,94,0.14)`,
            }}
          >
            违反国家规定 ＋ 侵入 / 其他技术手段 ＋ 获取数据 ＋ 情节严重
          </span>
        </div>
      </div>
    </SceneShell>
  );
};
