import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, toneColor } from "../../theme";
import { countUp, EASE, pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { cameraTransform, CamShot } from "../../lib/camera";
import { useVoSync } from "../../lib/sync";
import { hash } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { ChainData, SceneProps } from "../../types";

/**
 * 分镜 6 · 案例二「撞库流水线」（配音逐句联动 + 横移运镜）：
 * 配音念到哪个环节，镜头就横移到哪个工位——
 * 编写→打码（格子逐格填）→批量撞库（账号行滚动）→出仓（包裹飞出+计数）。
 */
export const PipelineScene: React.FC<SceneProps & { data: ChainData; bare?: boolean }> = ({ caseData, shell, data, vo, bare = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = shell.dur;
  const sync = useVoSync(vo);

  // —— 句子锚定：一个工位一句话 ——
  const st1 = sync.start(1);
  const st2 = sync.start(2);
  const st3 = sync.start(3);
  const st4 = sync.at(3, 0.55);
  const cntA0 = sync.at(3, 0.45);
  const cntA1 = sync.at(3, 0.75);
  const cntB0 = sync.at(3, 0.7);
  const cntB1 = sync.end(3);

  const CAM: CamShot[] = [
    { t: 0, x: 960, y: 560, z: 1.0 },
    { t: st1 / D, x: 320, y: 600, z: 1.16 },
    { t: st2 / D, x: 760, y: 600, z: 1.16 },
    { t: st3 / D, x: 1200, y: 600, z: 1.16 },
    { t: st4 / D, x: 1630, y: 600, z: 1.14 },
    { t: Math.min(1, (sync.end(3) + 20) / D), x: 960, y: 560, z: 1.0 },
  ];
  const cam = cameraTransform(frame, D, CAM);

  const stations = [
    { x: 300, title: "编写“小黄伞”", sub: "撞库 + 打码 双软件", person: data.nodes[0], draw: st1 },
    { x: 740, title: "打码平台", sub: "码工验证码识别", person: data.nodes[1], draw: st2 },
    { x: 1180, title: "批量撞库", sub: "自动换IP · 批量登录", person: data.nodes[2], draw: st3 },
    { x: 1620, title: "数据出仓", sub: "打包出售", person: null, draw: st4 },
  ];

  const beltP = interpolate(frame, [st1 - 10, st1 + 25], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
  const cellP = (i: number) =>
    interpolate(frame, [st2 + 8 + i * ((sync.end(2) - st2 - 8) / 8), st2 + 14 + (i + 0.6) * ((sync.end(2) - st2 - 8) / 8)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });

  const drawStyle = (d: number) => {
    const p = interpolate(frame, [d, d + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    return { strokeDasharray: 1, strokeDashoffset: 1 - p, pathLength: 1, opacity: p > 0 ? 1 : 0 };
  };

  const content = (
    <>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <Sequence key={i} from={Math.round(st2 + 8 + i * ((sync.end(2) - st2 - 8) / 8))}>
          <Audio src={SFX.tick} volume={0.11} />
        </Sequence>
      ))}
      <Sequence from={Math.round(cntA0)}>
        <Audio src={SFX.ding} volume={0.14} />
      </Sequence>

        {bare ? null : (
          <div style={{ position: "absolute", left: 96, top: 118 }}>
            <SectionHeader title="案情经过 · 案例二" sub={data.caseTag} />
          </div>
        )}
        <div style={{ position: "absolute", inset: 0, transform: cam, willChange: "transform" }}>

        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
          <line x1={130} y1={760} x2={130 + 1660 * beltP} y2={760} stroke={C.line} strokeWidth={4} />
          {Array.from({ length: 28 }).map((_, i) => {
            const x = 150 + ((i * 62 + frame * 2.1) % 1640);
            return x < 130 + 1660 * beltP ? <line key={i} x1={x} y1={752} x2={x + 18} y2={768} stroke={`${C.gold}44`} strokeWidth={3} /> : null;
          })}
          {stations.map((st, i) => (
            <g key={i} {...drawStyle(st.draw)}>
              <rect x={st.x - 150} y={560} width={300} height={190} rx={14} stroke={i === 3 ? C.gold : C.blue} strokeWidth={3.5} fill="rgba(255,255,255,0.03)" />
            </g>
          ))}
          {[0, 1, 2].map((i) => {
            const t0 = [st1 + 22, st2 + 20, st3 + 22][i];
            const p = interpolate(frame, [t0, t0 + 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
            const x0 = stations[i].x + 158;
            return (
              <g key={`a${i}`}>
                <line x1={x0} y1={655} x2={x0 + 124 * p} y2={655} stroke={`${C.gold}99`} strokeWidth={3.5} />
                {p > 0.9 ? <path d={`M ${x0 + 124 * p},${655} l -14,-9 l 0,18 z`} fill={`${C.gold}CC`} /> : null}
              </g>
            );
          })}
          {/* 事实道具：叶源星↔张剑秋 经 QQ 聊天记录联络结算（为要件对照的"推定明知"先铺垫事实） */}
          <g opacity={interpolate(frame, [st2 + 8, st2 + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} transform={`translate(0, ${(1 - interpolate(frame, [st2 + 8, st2 + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) * 10})`}>
            <rect x={462} y={568} width={132} height={52} rx={9} fill="rgba(4,6,11,0.92)" stroke={`${C.gold}88`} strokeWidth={1.5} />
            <text x={528} y={590} textAnchor="middle" fontSize={16} fontWeight={700} fill={C.gold} fontFamily={F.sans}>QQ 聊天记录</text>
            <text x={528} y={610} textAnchor="middle" fontSize={13} fill={C.sub} fontFamily={F.sans}>联络打码 · 结算报酬</text>
          </g>
          {Array.from({ length: 8 }).map((_, i) => {
            const col = i % 4, row = Math.floor(i / 4);
            const x = 740 - 132 + col * 68, y = 600 + row * 62;
            const p = cellP(i);
            return (
              <g key={`c${i}`}>
                <rect x={x} y={y} width={58} height={50} rx={7} stroke={`${C.sub}88`} strokeWidth={2} fill="rgba(255,255,255,0.03)" />
                {p > 0.3 ? (
                  <text x={x + 29} y={y + 34} textAnchor="middle" fontSize={22} fontFamily={F.eng} fill={p > 0.85 ? C.ink : C.sub} opacity={Math.min(1, p * 1.6)}>
                    {["3857", "91TQ", "7X2C", "M4Q9", "06ZB", "P8D2", "1K7F", "Z3Q6"][i]}
                  </text>
                ) : null}
                {p > 0 && p < 0.9 ? <rect x={x} y={y} width={58 * p} height={50} rx={7} fill={`${C.gold}18`} /> : null}
              </g>
            );
          })}
          {[0, 1, 2].map((i) => {
            const y = 600 + i * 46 + ((frame * 0.9 + i * 160) % 140) - 70;
            const op = frame >= st3 && y > 585 && y < 735 ? 0.85 : 0;
            return (
              <text key={i} x={1180 - 120} y={y} fontSize={19} fontFamily={F.eng} fill={C.sub} opacity={op}>
                {`user${Math.floor(1000 + hash(i, 41) * 8999)}****  pwd_${Math.floor(hash(i, 43) * 8999) + 1000}****  ✓`}
              </text>
            );
          })}
          {[0, 1, 2].map((i) => {
            const t = interpolate(frame, [cntA0 + i * 8, cntA0 + 26 + i * 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
            if (t <= 0 || t >= 1) return null;
            const x = 1620 + t * 150;
            const y = 640 - Math.sin(t * Math.PI) * 70;
            return <rect key={`p${i}`} x={x} y={y} width={34} height={28} rx={5} fill={`${C.gold}CC`} />;
          })}
        </svg>

        {stations.map((st, i) => (
          <div key={i} style={{ position: "absolute", left: st.x - 170, top: 468, width: 340, textAlign: "center", ...rise(frame, fps, Math.round(st.draw), 14) }}>
            <div style={{ fontSize: 29, fontWeight: 800, letterSpacing: 2, whiteSpace: "nowrap" }}>{st.title}</div>
            <div style={{ fontSize: 19, color: C.sub, marginTop: 4, whiteSpace: "nowrap" }}>{st.sub}</div>
          </div>
        ))}
          {stations.map((st, i) =>
          st.person ? (
            <div key={`pp${i}`} style={{ position: "absolute", left: st.x - 130, top: 790, width: 260, textAlign: "center", ...pop(frame, fps, Math.round(st.draw + 6), 0.5) }}>
              <div style={{ fontSize: 26, fontWeight: 900, color: toneColor[st.person.tone].main, letterSpacing: 2, whiteSpace: "nowrap" }}>{st.person.name}</div>
              <div style={{ fontSize: 18, color: C.sub, marginTop: 4, whiteSpace: "nowrap" }}>{st.person.role}</div>
            </div>
          ) : null
        )}

        <div style={{ position: "absolute", left: 130, top: 205, ...pop(frame, fps, Math.round(cntA0), 0.6) }}>
          <div style={{ display: "inline-flex", alignItems: "baseline", gap: 16, background: "rgba(4,6,11,0.85)", border: `1px solid ${C.line}`, borderRadius: 14, padding: "14px 30px" }}>
            <span style={{ fontSize: 22, color: C.sub, letterSpacing: 2 }}>{data.amounts[0]?.label}</span>
            <span style={{ fontFamily: F.eng, fontSize: 44, fontWeight: 900, color: toneColor[data.amounts[0]?.tone ?? "gold"].main }}>
              {countUp(frame, fps, Math.round(cntA0), (cntA1 - cntA0) / fps, 0, 22000)}+
            </span>
            <span style={{ fontSize: 22, color: C.sub }}>组</span>
          </div>
        </div>
        <div style={{ position: "absolute", right: 130, top: 150, ...pop(frame, fps, Math.round(cntB0), 0.6) }}>
          <div style={{ display: "inline-flex", alignItems: "baseline", gap: 16, background: "rgba(4,6,11,0.85)", border: `1px solid ${C.line}`, borderRadius: 14, padding: "14px 30px" }}>
            <span style={{ fontSize: 22, color: C.sub, letterSpacing: 2 }}>{data.amounts[1]?.label}</span>
            <span style={{ fontFamily: F.eng, fontSize: 44, fontWeight: 900, color: toneColor[data.amounts[1]?.tone ?? "red"].main }}>
              {countUp(frame, fps, Math.round(cntB0), (cntB1 - cntB0) / fps, 0, 250000)}+
            </span>
            <span style={{ fontSize: 22, color: C.sub }}>元</span>
          </div>
        </div>
      </div>
    </>
  );
  return bare ? (
    <AbsoluteFill style={{ background: "#05060B" }}>{content}</AbsoluteFill>
  ) : (
    <SceneShell shell={shell} bleed>{content}</SceneShell>
  );
};
