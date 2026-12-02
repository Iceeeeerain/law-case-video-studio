import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";
import { prog, rise } from "../../lib/anim";
import { buildTimelineFromFrames, splitUnits } from "../../lib/sync";

/**
 * 跟读字幕条 v4（卡拉 OK 版）：
 * 计时单元精确到逗号级——当前句里，已念过的单元压暗、正在念的单元点亮成金色、
 * 未念的保持常亮；句底一条细线随念白推进。字幕因此"跟着说"，而不是整句闪现。
 */
export const CaptionBar: React.FC<{
  vo: { text: string; starts: number[]; ends: number[]; unitStarts?: number[] };
}> = ({ vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const tl = buildTimelineFromFrames(vo.text, vo.starts, vo.ends);

  let idx = 0;
  for (let i = 0; i < tl.count; i++) {
    if (frame >= tl.dispStarts[i]) idx = i;
  }
  const local = Math.max(0, frame - tl.dispStarts[idx]);
  const cur = rise(local, fps, 0, 10);

  // —— 单元级卡拉 OK：把展示句拆回计时单元，逐单元上色 ——
  const units = splitUnits(vo.text);
  const unitStarts = vo.unitStarts ?? [];
  let acc = 0;
  const unitRanges = tl.disp.map((d) => {
    const n = splitUnits(d).length;
    const r: [number, number] = [acc, acc + n];
    acc += n;
    return r;
  });
  const [u0, u1] = unitRanges[idx] ?? [0, 0];
  let curU = -1;
  for (let u = u0; u < u1; u++) {
    if (unitStarts[u] !== undefined && frame >= unitStarts[u]) curU = u;
  }
  const karaoke = unitStarts.length === units.length;
  const lineP = prog(frame, tl.dispStarts[idx], tl.dispEnds[idx]);

  const coloredUnits = () => {
    if (!karaoke) return tl.disp[idx];
    return units.slice(u0, u1).map((u, j) => {
      const gi = u0 + j;
      const spoken = gi < curU;
      const active = gi === curU;
      return (
        <span
          key={gi}
          style={{
            color: active ? C.gold : spoken ? "rgba(239,237,229,0.48)" : C.ink,
            textShadow: active ? "0 0 18px rgba(232,188,94,0.55)" : "none",
            transition: "none",
          }}
        >
          {u}
        </span>
      );
    });
  };

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 56,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 10,
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          ...cur,
          position: "relative",
          maxWidth: 1480,
          background: "rgba(4,6,11,0.82)",
          border: `1px solid ${C.line}`,
          borderRadius: 14,
          padding: "15px 34px 18px",
          fontSize: 29,
          lineHeight: 1.55,
          color: C.ink,
          letterSpacing: 1,
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        {coloredUnits()}
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: "rgba(255,255,255,0.05)" }}>
          <div
            style={{
              height: "100%",
              width: `${(lineP * 100).toFixed(2)}%`,
              background: `linear-gradient(90deg, rgba(232,188,94,0), ${C.gold})`,
              boxShadow: "0 0 10px rgba(232,188,94,0.7)",
            }}
          />
        </div>
      </div>
      {tl.disp[idx + 1] ? (
        <div
          style={{
            maxWidth: 1400,
            fontSize: 22,
            lineHeight: 1.5,
            color: "rgba(239,237,229,0.34)",
            textAlign: "center",
            padding: "0 20px",
          }}
        >
          {tl.disp[idx + 1]}
        </div>
      ) : null}
    </div>
  );
};
