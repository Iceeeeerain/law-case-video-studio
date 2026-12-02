import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";
import { EASE, pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { Shockwave } from "../fx";
import { SceneShell } from "./SceneShell";
import type { ChainData, SceneProps } from "../../types";

/**
 * 分镜 7 · 案例二解析「罪名分叉」：
 * 同一条链，末端一分为二 —— 工具提供者落第3款，使用者落第2款。
 * 「帮助行为正犯化」在分叉点盖下。
 */
import { useVoSync } from "../../lib/sync";
export const SplitScene: React.FC<SceneProps & { data: ChainData }> = ({ caseData, shell, data, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sync = useVoSync(vo);
  const fork = sync.start(1);
  const stamp = sync.start(1) + 26;

  const chainIn = (i: number) => rise(frame, fps, Math.round(sync.start(0) + 6 + i * 8), 20);
  const arrowP = interpolate(frame, [fork, fork + 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const stampP = pop(frame, fps, Math.round(stamp), 0.5);

  return (
    <SceneShell shell={shell}>
      <Sequence from={Math.round(stamp)}>
        <Audio src={SFX.thud} volume={0.18} />
      </Sequence>

      {/* 链条摘要 */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", justifyContent: "center", gap: 60 }}>
        {data.nodes.slice(0, 3).map((nd, i) => (
          <div key={nd.name} style={{ ...chainIn(i), textAlign: "center" }}>
            <div style={{ display: "inline-block", background: C.card, border: `1px solid ${C.line}`, borderRadius: 14, padding: "18px 34px" }}>
              <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 2 }}>{nd.name}</div>
              <div style={{ fontSize: 18, color: C.sub, marginTop: 5 }}>{nd.role}</div>
            </div>
            {i < 2 ? <span style={{ margin: "0 18px", color: C.gold, fontSize: 26 }}>→</span> : null}
          </div>
        ))}
      </div>

      {/* 分叉箭头 */}
      <svg viewBox="0 0 1920 400" style={{ position: "absolute", left: 0, top: 300, width: "100%", height: 400 }}>
        <path d="M 860,20 C 860,150 500,120 500,330" stroke={`${C.amber}CC`} strokeWidth={4} fill="none" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 - arrowP }} />
        <path d="M 1060,20 C 1060,150 1420,120 1420,330" stroke={`${C.red}CC`} strokeWidth={4} fill="none" pathLength={1} style={{ strokeDasharray: 1, strokeDashoffset: 1 - arrowP }} />
      </svg>

      {/* 两张罪名卡 */}
      <div style={{ position: "absolute", left: 170, top: 660, width: 660, ...rise(frame, fps, Math.round(sync.start(2)), 26) }}>
        <div style={{ background: "rgba(229,164,79,0.08)", border: `2px solid ${C.amber}`, borderRadius: 20, padding: "30px 40px" }}>
          <div style={{ fontSize: 20, color: C.amber, letterSpacing: 3, marginBottom: 10 }}>工具提供端</div>
          <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.5 }}>提供侵入计算机信息系统程序罪</div>
          <div style={{ fontSize: 22, color: C.sub, marginTop: 12, fontFamily: "'Consolas','Microsoft YaHei',monospace" }}>刑法 第二百八十五条 第三款</div>
          <div style={{ fontSize: 22, color: C.sub, marginTop: 10 }}>叶源星 · 张剑秋（共同犯罪）</div>
        </div>
      </div>
      <div style={{ position: "absolute", right: 170, top: 660, width: 660, ...rise(frame, fps, Math.round(sync.start(2) + 12), 26) }}>
        <div style={{ background: "rgba(226,92,74,0.08)", border: `2px solid ${C.red}`, borderRadius: 20, padding: "30px 40px" }}>
          <div style={{ fontSize: 20, color: C.red, letterSpacing: 3, marginBottom: 10 }}>使用端</div>
          <div style={{ fontSize: 34, fontWeight: 900, lineHeight: 1.5 }}>非法获取计算机信息系统数据罪</div>
          <div style={{ fontSize: 22, color: C.sub, marginTop: 12, fontFamily: "'Consolas','Microsoft YaHei',monospace" }}>刑法 第二百八十五条 第二款</div>
          <div style={{ fontSize: 22, color: C.sub, marginTop: 10 }}>谭房妹（批量获取 · 出售牟利）</div>
        </div>
      </div>

      {/* 分叉点印章 */}
      <div style={{ position: "absolute", left: "50%", top: 520, transform: `translate(-50%,-50%) rotate(-6deg) ${stampP.transform}`, opacity: stampP.opacity }}>
        <span style={{ fontSize: 34, fontWeight: 900, color: C.gold, border: `4px double ${C.gold}`, borderRadius: 12, padding: "12px 30px", letterSpacing: 5, background: "rgba(7,13,24,0.82)", whiteSpace: "nowrap" }}>
          帮助行为正犯化
        </span>
      </div>
      <Shockwave delay={Math.round(stamp)} maxR={300} x="50%" y="46%" color={C.gold} />
      {/* 判决信息由配音与字幕承载，不单列（避免与字幕遮挡） */}
    </SceneShell>
  );
};
