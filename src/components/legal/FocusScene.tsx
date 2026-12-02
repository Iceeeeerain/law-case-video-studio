import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { breathe, EASE, tiltIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { useVoSync } from "../../lib/sync";
import { flashGlow, SpeechLine, TargetReticle } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { FocusListData, SceneProps } from "../../types";

const ORDINALS = ["第一", "第二", "第三", "第四"];

/**
 * 分镜 · 第二步「找争点」（固定机位 · 关键词靶牌 · 点亮动词）：
 * "三个争点"念完先亮总数徽章；念到"第一/第二/第三"对应靶牌点亮——
 * 卡片主体是关键词短语（完整问题由配音与字幕承载，小字辅读）。
 * 文档场景不运镜：争点用"靶心点亮"表达，不用镜头推拉。
 */
export const FocusScene: React.FC<SceneProps & { data: FocusListData }> = ({ caseData, shell, data, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sync = useVoSync(vo);
  const items = data.items;

  // 卡片锚点：优先锚到"第 N"被念到的那一帧
  const at = (i: number) => {
    const ord = ORDINALS[i];
    if (ord && vo.text.includes(ord)) return sync.kw(ord);
    return sync.start(Math.min(i + 1, sync.count - 1));
  };
  // 总数徽章：锚到"三个/四个"
  const introAt = vo.text.includes("三个") || vo.text.includes("四个") ? sync.kw(["三个", "四个"]) : sync.start(0);

  return (
    <SceneShell shell={shell}>
      {items.map((_, i) => (
        <Sequence key={i} from={Math.round(at(i))}>
          <Audio src={SFX.ding} volume={0.12} />
        </Sequence>
      ))}

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title="找争点" sub={data.caseTag} />

        {/* 争点总数徽章 */}
        <div
          style={{
            marginTop: 26,
            opacity: interpolate(frame, [introAt, introAt + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
            transform: `translateY(${(1 - interpolate(frame, [introAt, introAt + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE })) * 14}px)`,
          }}
        >
          <span style={{ display: "inline-flex", alignItems: "baseline", gap: 14, border: `1px solid ${C.goldLine}`, background: C.goldSoft, borderRadius: 12, padding: "12px 28px" }}>
            <span style={{ fontFamily: F.eng, fontSize: 40, fontWeight: 900, color: C.gold }}>{items.length}</span>
            <span style={{ fontSize: 24, fontWeight: 800, letterSpacing: 4 }}>个争点 · 逐一亮靶</span>
          </span>
        </div>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 30, maxWidth: 1560 }}>
          {items.map((f, i) => {
            const a0 = at(i);
            const active = frame >= a0 && frame < (i < items.length - 1 ? at(i + 1) : sync.speechEnd);
            const lit = tiltIn(frame, fps, Math.round(a0), 24);
            return (
              <div
                key={f.no}
                style={{
                  ...lit,
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  gap: 34,
                  background: active ? "rgba(246,210,122,0.07)" : C.card,
                  border: `1px solid ${active ? C.goldLine : C.line}`,
                  borderLeft: `5px solid ${C.gold}`,
                  borderRadius: 18,
                  padding: "26px 40px",
                  boxShadow: `${active ? `0 0 34px rgba(246,210,122,${(0.08 + breathe(frame, 80) * 0.07).toFixed(3)}), ` : ""}${flashGlow(frame, Math.round(a0))}`,
                }}
              >
                {/* 靶环：激活时虚线环缓转，命中瞬间扩环 */}
                <div style={{ position: "relative", width: 74, height: 74, flexShrink: 0 }}>
                  <TargetReticle size={102} color={C.gold} active={active} hitAt={Math.round(a0)} />
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      borderRadius: "50%",
                      border: `2.5px solid ${C.gold}`,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.eng,
                      fontSize: 30,
                      fontWeight: 800,
                      color: C.gold,
                      background: active ? "rgba(232,188,94,0.10)" : "transparent",
                    }}
                  >
                    {f.no}
                  </div>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 36, fontWeight: 900, letterSpacing: 1, lineHeight: 1.4 }}>{f.short ?? f.question}</div>
                  {f.short && f.question ? (
                    <div style={{ fontSize: 19, color: C.sub, marginTop: 8, lineHeight: 1.6, opacity: 0.85 }}>{f.question}</div>
                  ) : null}
                </div>
                <div
                  style={{
                    fontSize: 17,
                    color: C.gold,
                    letterSpacing: 3,
                    whiteSpace: "nowrap",
                    opacity: active ? 0.7 + breathe(frame, 60) * 0.3 : 0.35,
                  }}
                >
                  靶心
                </div>
                {active ? <SpeechLine from={Math.round(a0)} to={Math.round(i < items.length - 1 ? at(i + 1) : sync.speechEnd)} /> : null}
              </div>
            );
          })}
          <div
            style={{
              textAlign: "center",
              fontSize: 23,
              color: C.sub,
              letterSpacing: 4,
              opacity: interpolate(frame, [sync.speechEnd - 6, sync.speechEnd + 14], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: EASE,
              }),
            }}
          >
            —— 争点即靶心：接下来的每一步，都在回答这几个问题 ——
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
