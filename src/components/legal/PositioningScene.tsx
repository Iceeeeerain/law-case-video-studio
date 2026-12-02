import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { breathe, EASE, pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 · 罪名定位（bleed 全帧坐标系版，3B1B 式关系图）：
 * 第285条的"家谱"——三款分支线描生长，本条（第二款）高亮；
 * 下方两个法益点发光。
 */
import { useVoSync } from "../../lib/sync";
export const PositioningScene: React.FC<SceneProps> = ({ caseData, shell, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sync = useVoSync(vo);
  const draw = (t0: number, t1: number) => {
    const p = interpolate(frame, [t0, t1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    return { pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - p, opacity: p > 0 ? 1 : 0 };
  };
  // 主干上的"下行光标"：从根节点滑向第二款，画线时同步流动
  const trunkP = interpolate(frame, [30, 56], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });

  return (
    <SceneShell shell={shell} bleed>
      <Sequence from={Math.round(sync.start(0) + 8)}>
        <Audio src={SFX.tick} volume={0.13} />
      </Sequence>
      <Sequence from={Math.round(sync.start(2) + 30)}>
        <Audio src={SFX.tick} volume={0.13} />
      </Sequence>

      <div style={{ position: "absolute", inset: 0 }}>
        <div style={{ position: "absolute", left: 96, top: 118 }}>
          <SectionHeader title="罪名定位" sub="《刑法修正案（七）》增设 · 法益与体系位置" />
        </div>

        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
          {/* 根节点 */}
          <rect x={710} y={190} width={500} height={100} rx={14} stroke={C.gold} strokeWidth={3} fill="rgba(232,188,94,0.06)" {...draw(6, 30)} />
          <text x={960} y={236} textAnchor="middle" fill={C.ink} fontSize={31} fontWeight={800} fontFamily={F.sans}>刑法 第二百八十五条</text>
          <text x={960} y={270} textAnchor="middle" fill={C.sub} fontSize={20} fontFamily={F.sans}>危害计算机信息系统安全罪</text>
          {/* 目标卡的雷达环（缓慢旋转，强调"就是这一款"） */}
          {[196, 256, 316].map((r, i) => (
            <circle
              key={r}
              cx={960}
              cy={512}
              r={r}
              fill="none"
              stroke={`${C.gold}26`}
              strokeWidth={1.2}
              strokeDasharray={i === 1 ? "6 12" : undefined}
              transform={`rotate(${(frame * (i % 2 ? 0.1 : -0.07)).toFixed(2)} 960 512)`}
            />
          ))}
          {/* 三条分支 */}
          <path d="M 960,290 C 960,360 440,340 440,440" stroke={`${C.sub}88`} strokeWidth={2.5} fill="none" {...draw(26, 50)} />
          <path d="M 960,290 L 960,440" stroke={`${C.gold}CC`} strokeWidth={3.5} fill="none" {...draw(30, 54)} />
          <path d="M 960,290 C 960,360 1480,340 1480,440" stroke={`${C.sub}88`} strokeWidth={2.5} fill="none" {...draw(34, 58)} />
          {/* 主干下行光标 */}
          {frame >= 30 && frame <= 58 ? (
            <circle cx={960} cy={290 + trunkP * 138} r={5} fill={C.gold} opacity={0.9} />
          ) : null}
          {/* 分支框 */}
          <rect x={240} y={440} width={400} height={150} rx={12} stroke={`${C.sub}66`} strokeWidth={2.5} fill="rgba(255,255,255,0.02)" {...draw(38, 62)} />
          <rect x={690} y={434} width={540} height={162} rx={14} stroke={C.gold} strokeWidth={4} fill="rgba(232,188,94,0.08)" {...draw(42, 66)} />
          {/* 目标款呼吸描边 */}
          <rect x={690} y={434} width={540} height={162} rx={14} stroke={C.gold} strokeWidth={2} fill="none" opacity={(0.18 + breathe(frame, 86) * 0.22).toFixed(3)} />
          <rect x={1280} y={440} width={400} height={150} rx={12} stroke={`${C.sub}66`} strokeWidth={2.5} fill="rgba(255,255,255,0.02)" {...draw(46, 70)} />
          {/* 分支文字（SVG 内，与框对齐） */}
          <text x={440} y={480} textAnchor="middle" fill={C.sub} fontSize={25} fontWeight={700} fontFamily={F.sans}>第一款</text>
          <text x={440} y={516} textAnchor="middle" fill={C.faint} fontSize={19} fontFamily={F.sans}>非法侵入计算机信息系统罪</text>
          <text x={440} y={545} textAnchor="middle" fill={C.faint} fontSize={19} fontFamily={F.sans}>（国家事务/国防/尖端科技领域）</text>
          <text x={960} y={468} textAnchor="middle" fill={C.gold} fontSize={21} fontFamily={F.sans} letterSpacing={3}>★ 本讲主角</text>
          <text x={960} y={504} textAnchor="middle" fill={C.gold} fontSize={27} fontWeight={900} fontFamily={F.sans}>第二款 · 非法获取计算机信息系统数据罪</text>
          <text x={960} y={540} textAnchor="middle" fill={C.sub} fontSize={19} fontFamily={F.sans}>获取数据 / 非法控制 · 情节犯</text>
          <text x={1480} y={480} textAnchor="middle" fill={C.sub} fontSize={25} fontWeight={700} fontFamily={F.sans}>第三款</text>
          <text x={1480} y={516} textAnchor="middle" fill={C.faint} fontSize={19} fontFamily={F.sans}>提供侵入、非法控制计算机</text>
          <text x={1480} y={545} textAnchor="middle" fill={C.faint} fontSize={19} fontFamily={F.sans}>信息系统程序、工具罪</text>
        </svg>

        {/* 法益两点（全帧坐标） */}
        {["计算机信息系统安全", "系统内数据的安全与管理秩序"].map((t, i) => (
          <div key={t} style={{ position: "absolute", left: i === 0 ? 400 : 1080, top: 650, ...pop(frame, fps, Math.round(sync.start(1) + i * 16), 0.5) }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span
                style={{
                  width: 14,
                  height: 14,
                  borderRadius: "50%",
                  background: C.gold,
                  boxShadow: `0 0 ${(12 + breathe(frame, 70, i * 30) * 14).toFixed(1)}px ${C.gold}`,
                  opacity: 0.75 + breathe(frame, 70, i * 30) * 0.25,
                }}
              />
              <span style={{ fontSize: 25, color: C.ink, letterSpacing: 1 }}>保护法益 · {t}</span>
            </div>
          </div>
        ))}
        <div style={{ position: "absolute", left: 0, right: 0, top: 740, textAlign: "center", ...rise(frame, fps, Math.round(sync.start(2) + 20), 16) }}>
          <span style={{ fontSize: 21, color: C.faint, fontFamily: "'Consolas','Microsoft YaHei',monospace" }}>
            参见：法释〔2011〕19号 · 违法所得五千元以上 / 经济损失一万元以上 = 情节严重
          </span>
        </div>
      </div>
    </SceneShell>
  );
};
