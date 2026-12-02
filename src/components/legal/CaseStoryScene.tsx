import React from "react";
import { Audio, Sequence, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, toneColor } from "../../theme";
import { breathe, countUp, EASE, pop, rise, tiltIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { useVoSync } from "../../lib/sync";
import { flashGlow, Kinetic, SpeechLine, StageScan } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { ChainData, SceneProps, StoryEvent } from "../../types";

/**
 * 分镜 · 案情经过（事实时间线版，参考早期 TimelineScene 骨架）：
 * 案情 = 一条事件链。人物关系条在上方亮出"谁是谁"；
 * 中轴时间线上，事实卡随配音逐个落位——阶段 + 主语 + 事实句 + 数额，
 * 念到哪个环节，哪张卡亮起。事实在画面上，案子才讲得清楚。
 * 传入 Stage 时切换「组合模式」：左列事件卡 + 右侧重演小剧场
 * （原授权之门/撞库流水线/爬虫泄洪舞台 0.555 倍同步重演，事实与画面两全）。
 */
export const CaseStoryScene: React.FC<
  SceneProps & { data: ChainData; Stage?: React.ComponentType<SceneProps & { data: ChainData; bare?: boolean }> }
> = ({ caseData, shell, data, vo, Stage }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sync = useVoSync(vo);
  const story: StoryEvent[] = data.story ?? [];
  const n = Math.max(story.length, 1);

  // —— 事件锚点：念到 anchor 关键词，卡片入场 ——
  const at = (i: number) => sync.kw(story[i]?.anchor ?? "先看事实");
  const factAt = sync.kw("先看事实");
  let act = 0;
  for (let i = 0; i < n; i++) if (frame >= at(i)) act = i;

  // 中轴线随事件推进点亮
  const lineP = interpolate(frame, [at(0), Math.max(at(0) + 30, at(n - 1))], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  // 案名卡：报案例时亮出，念"先看事实"时退场
  const titleIn = interpolate(frame, [10, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const titleOut = 1 - interpolate(frame, [factAt, factAt + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const toneOf = (e: StoryEvent) => toneColor[e.tone]?.main ?? C.gold;

  return (
    <SceneShell shell={shell}>
      {story.map((e, i) => (
        <Sequence key={i} from={Math.round(at(i))}>
          <Audio src={SFX.tick} volume={0.13} />
        </Sequence>
      ))}

      <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
        <SectionHeader title="案情经过" sub={`${data.caseTag} · ${data.title}`} />

        {/* —— 人物关系条：谁是谁、沿着什么链 —— */}
        <div style={{ display: "flex", alignItems: "stretch", gap: 0, marginTop: 22 }}>
          {data.nodes.map((nd, i) => {
            const tone = toneColor[nd.tone]?.main ?? C.gold;
            const active = story[act]?.node === i;
            const related = story.some((e, ei) => e.node === i && ei <= act);
            return (
              <React.Fragment key={nd.name}>
                {i > 0 ? (
                  <div style={{ flex: "0 0 130px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6, ...rise(frame, fps, 16 + i * 8, 14) }}>
                    <span style={{ fontSize: 15, color: C.sub, letterSpacing: 1, whiteSpace: "nowrap" }}>{data.links[i - 1]}</span>
                    <div style={{ width: "78%", height: 2, background: related ? `${C.gold}88` : C.line }} />
                    <span style={{ fontSize: 17, color: related ? C.gold : C.faint }}>→</span>
                  </div>
                ) : null}
                <div
                  style={{
                    ...rise(frame, fps, 12 + i * 8, 16),
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    background: active ? "rgba(246,210,122,0.08)" : C.card,
                    border: `1px solid ${active ? C.goldLine : C.line}`,
                    borderRadius: 14,
                    padding: "12px 18px",
                    boxShadow: active ? "0 0 26px rgba(246,210,122,0.12)" : "none",
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: "50%",
                      background: "rgba(7,13,24,0.85)",
                      border: `2px solid ${tone}`,
                      color: tone,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 20,
                      fontWeight: 900,
                      flexShrink: 0,
                    }}
                  >
                    {nd.name.slice(0, 1)}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 21, fontWeight: 800, whiteSpace: "nowrap" }}>{nd.name}</div>
                    <div style={{ fontSize: 14, color: C.sub, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 210 }}>{nd.role}</div>
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>

        {/* —— 事实呈现区：组合模式（左卡 + 右重演小剧场）/ 纯时间线模式 —— */}
        {Stage ? (
          <div style={{ flex: 1, display: "flex", gap: 22, marginTop: 8, minHeight: 0 }}>
            {/* 左：事件卡列 */}
            <div style={{ width: 640, display: "flex", flexDirection: "column", justifyContent: "center", gap: 12, minWidth: 0, flexShrink: 0 }}>
              {story.map((e, i) => {
                const tone = toneOf(e);
                const a0 = at(i);
                const active = act === i;
                const tint = tiltIn(frame, fps, Math.round(a0), 18);
                return (
                  <div
                    key={i}
                    style={{
                      ...tint,
                      position: "relative",
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 14,
                      background: active ? "rgba(246,210,122,0.07)" : C.card,
                      border: `1px solid ${active ? C.goldLine : C.line}`,
                      borderLeft: `4px solid ${tone}`,
                      borderRadius: 14,
                      padding: "12px 18px 15px",
                      boxShadow: `${active ? `0 0 ${(22 + breathe(frame, 72) * 10).toFixed(1)}px rgba(246,210,122,0.11), ` : ""}${flashGlow(frame, Math.round(a0))}`,
                    }}
                  >
                    <div style={{ fontFamily: F.eng, fontSize: 17, fontWeight: 900, color: active ? C.gold : C.faint, width: 28, flexShrink: 0, textAlign: "center", marginTop: 2 }}>
                      {String(i + 1).padStart(2, "0")}
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, padding: "3px 10px", borderRadius: 999, color: tone, background: `${tone}14`, border: `1px solid ${tone}55`, letterSpacing: 2 }}>
                          {e.tag}
                        </span>
                        <span style={{ fontSize: 20, fontWeight: 900, color: tone }}>{e.subject}</span>
                      </div>
                      <div style={{ fontSize: 17.5, lineHeight: 1.6, color: C.ink, marginTop: 4, opacity: 0.94 }}>{e.text}</div>
                      {e.amounts?.length ? (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
                          {e.amounts.map(({ idx, anchor }) => {
                            const am = data.amounts[idx];
                            if (!am) return null;
                            const aTone = toneColor[am.tone]?.main ?? C.gold;
                            const a0a = sync.kw(anchor);
                            return (
                              <span
                                key={idx}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "baseline",
                                  gap: 6,
                                  background: "rgba(4,6,11,0.8)",
                                  border: `1px solid ${aTone}55`,
                                  borderRadius: 8,
                                  padding: "4px 10px",
                                  ...pop(frame, fps, Math.round(a0a), 0.85),
                                  opacity: interpolate(frame, [a0a, a0a + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                                }}
                              >
                                <span style={{ fontSize: 13, color: C.sub, letterSpacing: 1 }}>{am.label}</span>
                                <span style={{ fontFamily: F.eng, fontSize: 19, fontWeight: 900, color: aTone }}>
                                  {am.num !== undefined ? countUp(frame, fps, Math.round(a0a + 4), 1.6, 0, am.num) : am.value}
                                </span>
                                <span style={{ fontSize: 13, color: C.sub }}>{am.unit ?? ""}</span>
                              </span>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                    {active ? (
                      <SpeechLine
                        from={Math.round(a0)}
                        to={Math.round(i < n - 1 ? at(i + 1) : sync.speechEnd)}
                        color={tone}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* 右：重演小剧场（原舞台 0.555 倍，随同一份配音自动演出） */}
            <div
              style={{
                flex: 1,
                position: "relative",
                borderRadius: 18,
                overflow: "hidden",
                border: `1px solid ${C.goldLine}`,
                background: "#05060B",
                alignSelf: "flex-start",
                height: 600,
                boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
              }}
            >
              <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: "scale(0.5552)", transformOrigin: "top left" }}>
                <Stage caseData={caseData} shell={shell} vo={vo} data={data} bare />
              </div>
              <StageScan />
              <div style={{ position: "absolute", left: 14, top: 12, pointerEvents: "none" }}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 800, color: C.gold, letterSpacing: 3, background: "rgba(4,6,11,0.8)", border: `1px solid ${C.goldLine}`, borderRadius: 999, padding: "5px 14px" }}>
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: "50%",
                      background: C.red,
                      opacity: 0.35 + breathe(frame, 46) * 0.65,
                      boxShadow: `0 0 10px ${C.red}`,
                    }}
                  />
                  现场重演
                </span>
              </div>
            </div>
          </div>
        ) : (
        <div style={{ flex: 1, display: "grid", gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: "1fr 66px 1fr", columnGap: 22, marginTop: 10 }}>
          {/* 中轴线 */}
          <div style={{ gridColumn: `1 / ${n + 1}`, gridRow: 2, position: "relative" }}>
            <div style={{ position: "absolute", top: "50%", left: 0, right: 0, height: 2, background: C.line }} />
            <div
              style={{
                position: "absolute",
                top: "calc(50% - 1px)",
                left: 0,
                height: 3,
                width: `${lineP * 100}%`,
                background: `linear-gradient(90deg, ${C.gold}, ${C.red})`,
                boxShadow: "0 0 16px rgba(227,180,85,0.4)",
              }}
            />
          </div>

          {story.map((e, i) => {
            const above = i % 2 === 0;
            const tone = toneOf(e);
            const a0 = at(i);
            const active = act === i;
            const dot = pop(frame, fps, Math.round(a0), 0.3);
            const p = spring({ frame: frame - a0, fps, config: { damping: 200, mass: 0.7 } });
            return (
              <React.Fragment key={`${e.tag}-${i}`}>
                <div
                  style={{
                    gridRow: above ? 1 : 3,
                    gridColumn: i + 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: above ? "flex-end" : "flex-start",
                    paddingBottom: above ? 18 : 0,
                    paddingTop: above ? 0 : 18,
                  }}
                >
                  <div
                    style={{
                      // 从轴线"生长"入场：上方卡自轴线上浮、下方卡自轴线下探
                      opacity: interpolate(p, [0, 0.35, 1], [0, 0.55, 1]),
                      transform: `translateY(${(above ? 1 : -1) * (1 - p) * 22}px)`,
                      background: active ? "rgba(246,210,122,0.07)" : C.card,
                      border: `1px solid ${active ? C.goldLine : C.line}`,
                      borderTop: `3px solid ${tone}`,
                      borderRadius: 16,
                      padding: "18px 22px",
                      boxShadow: `${active ? "0 0 30px rgba(246,210,122,0.10), " : ""}${flashGlow(frame, Math.round(a0))}`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                      <span
                        style={{
                          fontSize: 16,
                          fontWeight: 800,
                          padding: "4px 14px",
                          borderRadius: 999,
                          color: tone,
                          background: `${tone}14`,
                          border: `1px solid ${tone}55`,
                          letterSpacing: 2,
                        }}
                      >
                        {e.tag}
                      </span>
                      <span style={{ fontSize: 24, fontWeight: 900, color: tone }}>{e.subject}</span>
                    </div>
                    <div style={{ fontSize: 20.5, lineHeight: 1.72, color: C.ink }}>{e.text}</div>
                    {e.amounts?.length ? (
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
                        {e.amounts.map(({ idx, anchor }) => {
                          const am = data.amounts[idx];
                          if (!am) return null;
                          const aTone = toneColor[am.tone]?.main ?? C.gold;
                          const a0a = sync.kw(anchor);
                          return (
                            <span
                              key={idx}
                              style={{
                                display: "inline-flex",
                                alignItems: "baseline",
                                gap: 8,
                                background: "rgba(4,6,11,0.8)",
                                border: `1px solid ${aTone}55`,
                                borderRadius: 10,
                                padding: "6px 14px",
                                ...pop(frame, fps, Math.round(a0a), 0.85),
                                opacity: interpolate(frame, [a0a, a0a + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                              }}
                            >
                              <span style={{ fontSize: 15, color: C.sub, letterSpacing: 1 }}>{am.label}</span>
                              <span style={{ fontFamily: F.eng, fontSize: 23, fontWeight: 900, color: aTone }}>
                                {am.num !== undefined ? countUp(frame, fps, Math.round(a0a + 4), 1.6, 0, am.num) : am.value}
                              </span>
                              <span style={{ fontSize: 15, color: C.sub }}>{am.unit ?? ""}</span>
                            </span>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
                {/* 轴上节点 */}
                <div style={{ gridRow: 2, gridColumn: i + 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div
                    style={{
                      ...dot,
                      width: 38,
                      height: 38,
                      borderRadius: "50%",
                      background: active ? tone : "#0B1424",
                      border: `3px solid ${tone}`,
                      color: active ? "#0B1424" : tone,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontFamily: F.eng,
                      fontSize: 15,
                      fontWeight: 900,
                      boxShadow: active ? `0 0 22px ${tone}` : "none",
                    }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </div>
                </div>
              </React.Fragment>
            );
          })}
        </div>
        )}
      </div>

      {/* 案名卡（报案例时居中亮出） */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", opacity: Math.min(titleIn, titleOut), transform: `translateY(${(1 - titleIn) * 26}px)`, pointerEvents: "none" }}>
        <div style={{ textAlign: "center", background: "rgba(4,6,11,0.82)", border: `1px solid ${C.goldLine}`, borderRadius: 18, padding: "30px 56px" }}>
          <div style={{ fontSize: 20, color: C.gold, letterSpacing: 6, marginBottom: 12 }}>{data.caseTag}</div>
          <div style={{ fontFamily: F.kai, fontSize: 40, fontWeight: 900, letterSpacing: 3, maxWidth: 1240 }}>
            <Kinetic text={data.title} delay={10} stagger={1.1} />
          </div>
          <div style={{ fontSize: 19, color: C.sub, marginTop: 12, letterSpacing: 2 }}>{data.sub}</div>
        </div>
      </div>
    </SceneShell>
  );
};
