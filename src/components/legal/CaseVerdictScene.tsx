import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { breathe, prog, rise, shakeAt, stampIn, tiltIn } from "../../lib/anim";
import { useVoSync } from "../../lib/sync";
import { flashGlow, InkSplatter, Shockwave, SpeechLine, SweepText } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { CaseVerdictData, SceneProps } from "../../types";

/**
 * 分镜 · 第六步「写结论」+ 第七步「复盘」（固定机位 · 关键词复盘 · 落印动词）：
 * 结论句是本幕交付物，完整呈现（楷体判决书质感），随"结论可以下了"开口即扫出；
 * 裁判结果锚到"法院判处/判决"——落一枚"判"字红印并轻震画面；
 * 复盘卡精简为关键词（完整表述小字辅读）；指导核心用落印动词收束。
 * 本幕之前判决结果不出现。
 */
export const CaseVerdictScene: React.FC<SceneProps & { data: CaseVerdictData }> = ({ caseData, shell, data, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sync = useVoSync(vo);
  const beats = data.beats;

  // —— 节拍：结论块开场即起，其余锚到关键词 ——
  const conclAt = Math.min(8, sync.start(0) + 6);
  const verdictAt = beats?.verdict ? sync.kw(beats.verdict) : sync.count > 2 ? sync.start(2) : sync.end(1);
  const reviewAt = (i: number) => {
    const nd = beats?.review?.[i];
    if (nd) return sync.kw(nd);
    if (beats) return sync.at(sync.count - 1, 0.45) + i * 20;
    return sync.count > 3 ? sync.start(3) + i * 14 : verdictAt + 40 + i * 14;
  };
  const r0 = reviewAt(0);
  const r1 = reviewAt(1);
  const hlAt = beats?.highlight ? sync.kw(beats.highlight) : sync.speechEnd + 10;

  const up = (t0: number, dist = 22) => rise(frame, fps, Math.round(t0), dist);
  const sealAt = Math.round(hlAt + 8);
  const seal = stampIn(frame, fps, sealAt);
  const verdictSeal = stampIn(frame, fps, Math.round(verdictAt + 8));
  const verdictShake = shakeAt(frame, Math.round(verdictAt + 8), 4, 10);
  const markShake = shakeAt(frame, sealAt, 5, 12);
  return (
    <SceneShell shell={shell}>
      {frame >= hlAt ? <InkSplatter delay={hlAt + 6} x={960} y={878} color="rgba(226,180,85,0.55)" /> : null}
      <Shockwave delay={hlAt + 10} maxR={210} color={C.gold} x="50%" y="82%" />

      <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 26 }}>
        <SectionHeader title="写结论 · 复盘" sub={data.caseTag} />

        {/* 结论完整句（判决书质感，本幕交付物） */}
        <div
          style={{
            ...up(conclAt),
            position: "relative",
            overflow: "hidden",
            background: "linear-gradient(170deg, rgba(255,255,255,0.055) 0%, rgba(255,255,255,0.018) 100%)",
            border: `1px solid ${C.goldLine}`,
            borderLeft: `5px solid ${C.gold}`,
            borderRadius: 18,
            padding: "26px 40px",
            boxShadow: "0 18px 50px rgba(0,0,0,0.35)",
          }}
        >
          <div style={{ position: "absolute", inset: 8, border: "1px solid rgba(232,188,94,0.14)", borderRadius: 12, pointerEvents: "none" }} />
          {/* 判决书表面的一次斜向高光 */}
          <div
            style={{
              position: "absolute",
              top: 0,
              bottom: 0,
              width: 240,
              left: `${(prog(frame, conclAt + 10, conclAt + 54) * 130 - 20).toFixed(1)}%`,
              background: "linear-gradient(90deg, transparent, rgba(255,244,214,0.07), transparent)",
              transform: "skewX(-18deg)",
              pointerEvents: "none",
            }}
          />
          <div style={{ fontSize: 19, color: C.gold, letterSpacing: 4, marginBottom: 12 }}>第六步 · 写结论</div>
          <SweepText from={Math.round(conclAt + 14)} to={Math.round(Math.max(conclAt + 60, verdictAt - 8))} style={{ fontFamily: F.kai, fontSize: 30, lineHeight: 1.85 }}>{data.conclusion}</SweepText>
        </div>

        {/* 裁判结果（在此幕首次出现）——落"判"字红印 */}
        <div
          style={{
            ...up(verdictAt, 18),
            position: "relative",
            border: `1px solid ${C.line}`,
            borderRadius: 14,
            background: "rgba(4,6,11,0.6)",
            padding: "18px 120px 18px 30px",
            boxShadow: `${flashGlow(frame, Math.round(verdictAt))}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 20, ...verdictShake }}>
            <span style={{ fontSize: 19, fontWeight: 800, color: C.blue, letterSpacing: 3, whiteSpace: "nowrap" }}>裁判结果</span>
            <SweepText from={Math.round(verdictAt + 10)} to={Math.round(Math.max(verdictAt + 60, r0 - 6))} style={{ fontSize: 24, color: C.ink }}><span>{data.verdict}</span></SweepText>
          </div>
          <div style={{ position: "absolute", right: 26, top: "50%", marginTop: -34, ...verdictSeal }}>
            <div
              style={{
                width: 68,
                height: 68,
                borderRadius: "50%",
                border: `3px double rgba(226,99,79,0.85)`,
                color: C.red,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontFamily: F.kai,
                fontSize: 38,
                fontWeight: 900,
                background: "rgba(226,99,79,0.08)",
                transform: "rotate(-10deg)",
                boxShadow: `0 0 ${(16 + breathe(frame, 90) * 10).toFixed(1)}px rgba(226,99,79,0.22)`,
              }}
            >
              判
            </div>
          </div>
        </div>

        {/* 复盘关键词卡 */}
        <div style={{ display: "flex", gap: 30, flex: 1, minHeight: 0 }}>
          {data.review.map((r, i) => {
            const a0 = i === 0 ? r0 : r1;
            return (
              <div
                key={i}
                style={{
                  ...tiltIn(frame, fps, Math.round(a0), 22),
                  position: "relative",
                  overflow: "hidden",
                  flex: 1,
                  background: C.card,
                  border: `1px solid ${C.line}`,
                  borderTop: `3px solid ${i === 0 ? C.amber : C.blue}`,
                  borderRadius: 16,
                  padding: "24px 30px 30px",
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 800, color: i === 0 ? C.amber : C.blue, letterSpacing: 2, marginBottom: 12 }}>
                  {i === 0 ? "复盘 · 最易漏/最易错" : "复盘 · 证明路径"}
                </div>
                <div style={{ fontSize: 30, fontWeight: 900, lineHeight: 1.5, letterSpacing: 1 }}>{r.short}</div>
                {r.full ? (
                  <div style={{ fontSize: 19, color: C.sub, marginTop: 10, lineHeight: 1.7, opacity: 0.9 }}>{r.full}</div>
                ) : null}
                {frame >= a0 ? (
                  <SpeechLine from={Math.round(a0)} to={Math.round(i === 0 ? r1 : Math.max(hlAt, r1 + 30))} color={i === 0 ? C.amber : C.blue} />
                ) : null}
              </div>
            );
          })}
        </div>

        {/* 指导核心（落印收束） */}
        <div style={{ textAlign: "center", minHeight: 64, ...up(hlAt, 18) }}>
          <div style={{ display: "inline-block", ...markShake }}>
            <span
              style={{
                display: "inline-block",
                fontSize: 25,
                fontWeight: 900,
                color: C.gold,
                border: `2px solid ${C.goldLine}`,
                background: C.goldSoft,
                borderRadius: 999,
                padding: "12px 34px",
                letterSpacing: 2,
                ...seal,
                boxShadow: flashGlow(frame, sealAt, "246,210,122", 34, 18),
              }}
            >
              ★ {data.highlight}
            </span>
          </div>
        </div>
      </div>
    </SceneShell>
  );
};
