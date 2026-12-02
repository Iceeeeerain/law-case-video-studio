import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { breathe, pop, prog, stampIn, tiltIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { useVoSync } from "../../lib/sync";
import { flashGlow, SpeechLine } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { ElementItem, ElementsData, SceneProps } from "../../types";

/**
 * 分镜 5/9 · 「要件对照」（固定机位 · 关键词行 · 母题证据 · 盖章动词）：
 * 念到"主体/主观/客观/情节"对应行滑入；每行配一个案情母题小图作为"证据"——
 * 回到现场举证，而不是读一段文字；✓ 章用盖章动词砸定；
 * 完整论证由配音与字幕承载，行内只留关键词与数字。
 * 判决结果不在本幕出现（结论属"写结论·复盘"幕）。
 */

/** 案情母题证据小图（24 viewBox 简笔） */
const IconGlyph: React.FC<{ icon?: ElementItem["icon"]; color: string; draw?: number }> = ({ icon, color, draw }) => {
  const base = { fill: "none", stroke: color, strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  // 描边自绘：pathLength 归一后按 draw 推进，图标"被画出来"
  const s =
    draw === undefined
      ? base
      : {
          ...base,
          pathLength: 1,
          strokeDasharray: "1",
          strokeDashoffset: 1 - Math.max(0, Math.min(1, draw)),
        };
  switch (icon) {
    case "persons":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <circle cx={8} cy={9} r={2.6} {...s} />
          <path d="M 3.5,18 c 0,-3 2,-4.6 4.5,-4.6 s 4.5,1.6 4.5,4.6" {...s} />
          <circle cx={16.5} cy={8.4} r={2.2} {...s} opacity={0.75} />
          <path d="M 13.4,16.6 c 0.5,-2.4 1.9,-3.6 3.1,-3.6 2.2,0 4,1.5 4,4" {...s} opacity={0.75} />
        </svg>
      );
    case "collude":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <path d="M 4,5.5 h 9 a 2,2 0 0 1 2,2 v 4 a 2,2 0 0 1 -2,2 h -4 l -3,3 v -3 h -2 a 2,2 0 0 1 -2,-2 v -4 a 2,2 0 0 1 2,-2 z" {...s} />
          <path d="M 17,9.5 h 3 a 2,2 0 0 1 2,2 v 3.5 a 2,2 0 0 1 -2,2 h -1 v 2.6 l -2.6,-2.6 h -3.4" {...s} opacity={0.75} />
        </svg>
      );
    case "chat":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <path d="M 4,4.5 h 16 a 1.8,1.8 0 0 1 1.8,1.8 v 9 a 1.8,1.8 0 0 1 -1.8,1.8 h -8 l -4.5,3.6 v -3.6 h -3.5 a 1.8,1.8 0 0 1 -1.8,-1.8 v -9 A 1.8,1.8 0 0 1 4,4.5 z" {...s} />
          <line x1={7.5} y1={9} x2={16.5} y2={9} {...s} />
          <line x1={7.5} y1={12.2} x2={13.5} y2={12.2} {...s} />
        </svg>
      );
    case "grid":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <rect x={4} y={4} width={7} height={7} rx={1.4} {...s} />
          <rect x={13} y={4} width={7} height={7} rx={1.4} {...s} />
          <rect x={4} y={13} width={7} height={7} rx={1.4} {...s} />
          <rect x={13} y={13} width={7} height={7} rx={1.4} {...s} strokeDasharray="2.5 2.5" />
        </svg>
      );
    case "chain":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <circle cx={8.5} cy={12} r={4.4} {...s} />
          <circle cx={15.5} cy={12} r={4.4} {...s} opacity={0.8} />
        </svg>
      );
    case "company":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <path d="M 5,20 V 5.5 a 1.5,1.5 0 0 1 1.5,-1.5 h 7 a 1.5,1.5 0 0 1 1.5,1.5 V 20" {...s} />
          <path d="M 15,10 h 3.5 a 1.5,1.5 0 0 1 1.5,1.5 V 20" {...s} opacity={0.75} />
          <line x1={3.5} y1={20} x2={20.5} y2={20} {...s} />
          <line x1={8} y1={7.5} x2={8} y2={7.5} {...s} strokeWidth={2.4} />
          <line x1={11.5} y1={7.5} x2={11.5} y2={7.5} {...s} strokeWidth={2.4} />
          <line x1={8} y1={11} x2={8} y2={11} {...s} strokeWidth={2.4} />
          <line x1={11.5} y1={11} x2={11.5} y2={11} {...s} strokeWidth={2.4} />
        </svg>
      );
    case "eye":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <path d="M 2.5,12 C 5,7.5 8.3,5.5 12,5.5 s 7,2 9.5,6.5 C 19,16.5 15.7,18.5 12,18.5 s -7,-2 -9.5,-6.5 z" {...s} />
          <circle cx={12} cy={12} r={2.8} {...s} />
        </svg>
      );
    case "bug":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <circle cx={12} cy={13} r={4.6} {...s} />
          <line x1={12} y1={8.4} x2={12} y2={4.5} {...s} />
          <line x1={7.4} y1={11} x2={4} y2={9} {...s} />
          <line x1={16.6} y1={11} x2={20} y2={9} {...s} />
          <line x1={7.6} y1={14.5} x2={4.2} y2={15.5} {...s} />
          <line x1={16.4} y1={14.5} x2={19.8} y2={15.5} {...s} />
          <line x1={9} y1={16.8} x2={6.8} y2={19.4} {...s} />
          <line x1={15} y1={16.8} x2={17.2} y2={19.4} {...s} />
        </svg>
      );
    case "coins":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <circle cx={12} cy={12} r={8} {...s} />
          <path d="M 9,8 l 3,4.2 l 3,-4.2 M 12,12.2 V 16.5 M 9.4,13.4 h 5.2 M 9.4,15.2 h 5.2" {...s} />
        </svg>
      );
    case "key":
      return (
        <svg width={40} height={40} viewBox="0 0 24 24">
          <circle cx={7.5} cy={12} r={3.4} {...s} />
          <line x1={10.9} y1={12} x2={19.5} y2={12} {...s} />
          <line x1={16.2} y1={12} x2={16.2} y2={15} {...s} />
          <line x1={19.2} y1={12} x2={19.2} y2={14.4} {...s} />
        </svg>
      );
    default:
      return null;
  }
};

export const ElementsScene: React.FC<SceneProps & { data?: ElementsData }> = ({ caseData, shell, data, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const e = data ?? caseData.elements!;
  const sync = useVoSync(vo);
  const beats = e.beats;

  const rowsN = Math.max(e.items.length, 1);
  // 行锚点：优先用数据里的关键词节拍表；无表则退化为均匀分布
  const rowAt = (i: number) => {
    const nd = beats?.rows?.[i];
    if (nd) return sync.kw(nd);
    const span = Math.max(sync.end(Math.min(3, sync.count - 1)) - sync.start(2), 30);
    return sync.start(2) + (span * i) / rowsN;
  };
  const punchAt = beats?.punch ? sync.kw(beats.punch) : sync.start(1);

  // 金句等式分词（仅当点睛句被讲解词念到时出现——案例一）
  const tokens = e.punchline
    ? e.punchline.title.split(/\s*(＝|≠|=)\s*/).map((tk) => tk.trim()).filter(Boolean)
    : [];

  const punchIn = interpolate(frame, [punchAt, punchAt + 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // 进度轨：已"验完"的要件数
  const doneN = e.items.filter((_, i) => frame >= rowAt(i) + 14).length;

  return (
    <SceneShell shell={shell}>
      {e.items.map((it, i) => (
        <Sequence key={i} from={Math.round(rowAt(i) + 5)}>
          <Audio src={it.status === "ok" ? SFX.tick : SFX.buzzer} volume={it.status === "ok" ? 0.13 : 0.12} />
        </Sequence>
      ))}
      {e.punchline ? (
        <Sequence from={Math.round(punchAt + 10)}>
          <Audio src={SFX.thud} volume={0.16} />
        </Sequence>
      ) : null}

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title="要件对照" sub={`控方立场：${e.crime}`} />
        {/* 要件进度轨：四要件逐个验完，金色节点逐个点亮（置于标题下方，避开右上步骤轨） */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, justifyContent: "flex-start", marginTop: 10 }}>
            <span style={{ fontSize: 15, color: C.sub, letterSpacing: 2 }}>要件进度</span>
            <div style={{ position: "relative", width: 240, height: 22 }}>
              <div style={{ position: "absolute", left: 0, right: 0, top: 11, height: 2, background: "rgba(255,255,255,0.09)" }} />
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  top: 10,
                  height: 4,
                  width: `${(doneN / Math.max(1, e.items.length - 1)) * 100}%`,
                  background: `linear-gradient(90deg, ${C.gold}, ${C.green})`,
                  boxShadow: "0 0 12px rgba(232,188,94,0.5)",
                }}
              />
              {e.items.map((it, i) => {
                const x = (i / Math.max(1, e.items.length - 1)) * 100;
                const reached = frame >= rowAt(i) + 14;
                return (
                  <div
                    key={it.label}
                    style={{
                      position: "absolute",
                      left: `calc(${x}% - 7px)`,
                      top: 5,
                      width: 14,
                      height: 14,
                      borderRadius: "50%",
                      background: reached ? C.gold : "#0B1424",
                      border: `2px solid ${reached ? C.gold : C.sub}`,
                      boxShadow: reached ? `0 0 ${(10 + breathe(frame, 70) * 10).toFixed(1)}px rgba(232,188,94,0.4)` : "none",
                      opacity: reached ? 1 : 0.45,
                    }}
                  />
                );
              })}
            </div>
            <span style={{ fontFamily: F.eng, fontSize: 22, fontWeight: 900, color: C.gold, letterSpacing: 1 }}>
              {doneN}/{e.items.length}
            </span>
        </div>

        {/* 金句等式（仅案例一：念到"超出授权进入即属侵入"时落定） */}
        {e.punchline ? (
          <div
            style={{
              opacity: punchIn,
              transform: `translateY(${(1 - punchIn) * 20}px)`,
              marginTop: 20,
              minHeight: 92,
              border: `1px solid ${C.goldLine}`,
              background: C.goldSoft,
              borderRadius: 16,
              padding: "20px 36px",
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 14,
            }}
          >
            {tokens.map((tk, i) => {
              const isOp = /^(＝|≠|=)$/.test(tk);
              return (
                <span
                  key={i}
                  style={{
                    ...pop(frame, fps, Math.round(punchAt + i * 7), 0.5),
                    fontFamily: isOp ? "'Segoe UI',sans-serif" : undefined,
                    fontSize: isOp ? 42 : 32,
                    fontWeight: 900,
                    color: isOp ? C.gold : C.ink,
                    letterSpacing: isOp ? 0 : 2,
                  }}
                >
                  {tk}
                </span>
              );
            })}
            <span style={{ fontSize: 20, color: C.sub, marginLeft: "auto", maxWidth: 540, lineHeight: 1.6, ...(() => ({ opacity: interpolate(frame, [punchAt + 14, punchAt + 32], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }))() }}>
              {e.punchline.sub}
            </span>
          </div>
        ) : null}

        {/* 要件行：关键词 + 母题证据 + 盖章 */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 20, marginTop: 12 }}>
          {e.items.map((it, i) => {
            const ok = it.status === "ok";
            const accent = ok ? C.green : C.amber;
            const a0 = rowAt(i);
            const active = frame >= a0 && frame < (i < rowsN - 1 ? rowAt(i + 1) : sync.speechEnd);
            const chk = stampIn(frame, fps, Math.round(a0 + 8));
            return (
              <div
                key={it.label}
                style={{
                  ...tiltIn(frame, fps, Math.round(a0), 26),
                  position: "relative",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                  background: active ? "rgba(246,210,122,0.06)" : C.card,
                  border: `1px solid ${active ? C.goldLine : C.line}`,
                  borderLeft: `5px solid ${active ? C.gold : C.line}`,
                  borderRadius: 15,
                  padding: "20px 32px",
                  boxShadow: `${active ? `0 0 30px rgba(246,210,122,${(0.06 + breathe(frame, 76) * 0.06).toFixed(3)}), ` : ""}${flashGlow(frame, Math.round(a0 + 8))}`,
                }}
              >
                <div
                  style={{
                    ...chk,
                    width: 52,
                    height: 52,
                    borderRadius: 12,
                    background: ok ? C.greenSoft : "transparent",
                    border: `2px solid ${accent}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 28,
                    fontWeight: 900,
                    color: accent,
                    flexShrink: 0,
                  }}
                >
                  {ok ? "✓" : "?"}
                </div>
                <div style={{ fontSize: 29, fontWeight: 800, minWidth: 176 }}>{it.label}</div>
                {/* 案情母题证据小图 */}
                <div
                  style={{
                    width: 64,
                    height: 64,
                    borderRadius: 12,
                    background: "rgba(100,160,240,0.06)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    opacity: prog(frame, a0 + 10, a0 + 20),
                    border: `1px solid ${active ? "rgba(232,188,94,0.45)" : C.line}`,
                    boxShadow: active ? `0 0 ${(8 + breathe(frame, 66) * 8).toFixed(1)}px rgba(232,188,94,0.25)` : "none",
                  }}
                >
                  <IconGlyph icon={it.icon} color={C.gold} draw={prog(frame, a0 + 14, a0 + 40)} />
                </div>
                <div style={{ flex: 1, fontSize: 27, fontWeight: 700, lineHeight: 1.5, letterSpacing: 0.5, opacity: interpolate(frame, [a0 + 10, a0 + 26], [0.2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
                  {it.detail}
                </div>
                <div
                  style={{
                    ...stampIn(frame, fps, Math.round(a0 + 14)),
                    fontSize: 19,
                    padding: "6px 18px",
                    borderRadius: 999,
                    color: accent,
                    border: `1.5px solid ${accent}88`,
                    background: ok ? C.greenSoft : C.amberSoft,
                    flexShrink: 0,
                  }}
                >
                  {ok ? "满足" : "存疑"}
                </div>
                {active ? (
                  <SpeechLine
                    from={Math.round(a0)}
                    to={Math.round(i < rowsN - 1 ? rowAt(i + 1) : sync.speechEnd)}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </SceneShell>
  );
};
