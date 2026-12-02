/**
 * 分镜 3 · 案情动画重演（Motion Graphics 核心）
 * 剪影矢量小人 + 道具舞台 + 摄像机跟摇/变焦 + 震屏/闪光/速度线 + 全程打击点音效。
 * 节拍表（帧，30fps）：
 *   0-70   建场：夜市摊，王某守摊，灯泡摇晃
 *   70-130 李某入画走向摊位，"！"弹出 + 气泡"结账？！"
 *   130-175 扇打：拍击瞬间 闪光+震屏+thud
 *   175-250 回车取刀：车门开、刀光一闪 ding
 *   250-330 持刀挥砍两刀：slash + 速度线，王某闪避
 *   330-390 砍刀落地弹跳 → 双方抢步 → 定格 + riser → 盖章"夺刀·争议开始"
 */
import React from "react";
import { Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { pop } from "../../lib/anim";
import { useShake } from "../../lib/useShake";
import { SFX } from "../../lib/audio";
import { ImpactFlash, Shockwave, SpeedLines, InkSplatter, hash } from "../fx";
import { SceneShell } from "../legal/SceneShell";
import type { SceneProps } from "../../types";

/* ============ 道具：刀 ============ */
const KnifeShape: React.FC<{ scale?: number }> = ({ scale = 1 }) => (
  <g transform={`scale(${scale})`}>
    <rect x={-30} y={-5} width={28} height={10} rx={4} fill="#4A3B2A" />
    <rect x={-4} y={-11} width={9} height={22} rx={2} fill={C.gold} />
    <path d="M5,-4 L78,-10 L104,0 L78,8 Z" fill="#C7D3E8" stroke="#8FA3C4" strokeWidth={1.5} />
  </g>
);

/** 持在手上的刀/独立落刀 */
const Knife: React.FC<{ x: number; y: number; rot: number; scale?: number; opacity?: number }> = ({
  x,
  y,
  rot,
  scale = 1.15,
  opacity = 1,
}) => (
  <g transform={`translate(${x},${y}) rotate(${rot})`} opacity={opacity}>
    <KnifeShape scale={scale} />
  </g>
);

/* ============ 人物（剪影小人，参数化姿势） ============ */
type FigureProps = {
  x: number;
  y?: number;
  facing: 1 | -1;
  base: string;
  accent: string;
  walkPhase?: number;
  walkAmt?: number;
  lean?: number; // 正 = 后仰，负 = 前倾
  armAngle?: number; // 0 垂下，90 前平举，150 上举
  armReach?: number;
  armed?: boolean;
  recoil?: number; // 头部后挫
  apron?: boolean;
  scale?: number;
};

const Figure: React.FC<FigureProps> = ({
  x,
  y = 880,
  facing,
  base,
  accent,
  walkPhase = 0,
  walkAmt = 0,
  lean = 0,
  armAngle = 12,
  armReach = 0.85,
  armed = false,
  recoil = 0,
  apron = false,
  scale = 1,
}) => {
  const lr = (lean * Math.PI) / 180;
  const hipY = -158;
  const shX = -Math.sin(lr) * 135;
  const shY = hipY - Math.cos(lr) * 135;
  const headX = shX - Math.sin(lr) * 40 - recoil;
  const headY = shY - Math.cos(lr) * 40;
  const th = (armAngle * Math.PI) / 180;
  const handX = shX + Math.sin(th) * 115 * armReach;
  const handY = shY + Math.cos(th) * 115 * armReach;
  const backTh = ((armAngle - 38) * Math.PI) / 180;
  const backHandX = shX + Math.sin(backTh) * 100 * armReach * 0.8;
  const backHandY = shY + Math.cos(backTh) * 100 * armReach * 0.8;
  const stride = Math.sin(walkPhase * Math.PI * 2) * 26 * walkAmt;
  const lift1 = Math.max(0, Math.sin(walkPhase * Math.PI * 2)) * 14 * walkAmt;
  const lift2 = Math.max(0, -Math.sin(walkPhase * Math.PI * 2)) * 14 * walkAmt;
  const bob = Math.abs(Math.sin(walkPhase * Math.PI * 2)) * 5 * walkAmt;

  return (
    <g transform={`translate(${x},${y - bob}) scale(${scale})`}>
      <g transform={`scale(${facing},1)`}>
        {/* 后腿 / 前腿 */}
        <line x1={0} y1={hipY} x2={-13 - stride} y2={-lift2} stroke={base} strokeWidth={17} strokeLinecap="round" />
        <line x1={0} y1={hipY} x2={13 + stride} y2={-lift1} stroke={base} strokeWidth={17} strokeLinecap="round" />
        {/* 后臂 */}
        <line x1={shX} y1={shY} x2={backHandX} y2={backHandY} stroke={base} strokeWidth={13} strokeLinecap="round" opacity={0.75} />
        {/* 躯干 */}
        <line x1={0} y1={hipY} x2={shX} y2={shY} stroke={base} strokeWidth={24} strokeLinecap="round" />
        {apron ? (
          <path
            d={`M ${shX * 0.35},${shY + 26} L ${shX},${shY + 30} L 8,${hipY - 26} L -26,${hipY - 24} Z`}
            fill={accent}
            opacity={0.4}
          />
        ) : (
          <rect x={shX - 4} y={shY + 18} width={30} height={12} rx={3} fill={accent} opacity={0.85} transform={`rotate(${-lean}, ${shX}, ${shY})`} />
        )}
        {/* 头 */}
        <circle cx={headX} cy={headY} r={27} fill={base} />
        <line x1={headX - 23} y1={headY - 7} x2={headX + 23} y2={headY - 7} stroke={accent} strokeWidth={7} strokeLinecap="round" />
        {/* 前臂 */}
        <line x1={shX} y1={shY} x2={handX} y2={handY} stroke={base} strokeWidth={15} strokeLinecap="round" />
        <circle cx={handX} cy={handY} r={9} fill={base} />
        {armed ? (
          <g transform={`translate(${handX},${handY}) rotate(${armAngle - 90})`}>
            <KnifeShape scale={0.95} />
          </g>
        ) : null}
      </g>
    </g>
  );
};

/* ============ 舞台（天空/夜市摊/轿车 + 摄像机） ============ */
const Stage: React.FC<{
  camX: number;
  camScale: number;
  frame: number;
  children: React.ReactNode;
  knifeX?: number;
  knifeY?: number;
  knifeRot?: number;
  knifeVisible?: boolean;
  dim?: number;
}> = ({ camX, camScale, frame, children, knifeX = 0, knifeY = 0, knifeRot = 0, knifeVisible = false, dim = 0 }) => {
  const sway = Math.sin(frame / 42) * 4;
  return (
    <svg viewBox="0 0 1920 1080" style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0A1322" />
          <stop offset="60%" stopColor="#142440" />
          <stop offset="100%" stopColor="#1C2E4E" />
        </linearGradient>
        <radialGradient id="bulb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(246,210,122,0.85)" />
          <stop offset="100%" stopColor="rgba(246,210,122,0)" />
        </radialGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0C1628" />
          <stop offset="100%" stopColor="#070D18" />
        </linearGradient>
      </defs>

      <g transform={`translate(${960},${540}) scale(${camScale}) translate(${-960 + camX},${-540})`}>
        {/* 天空与远景 */}
        <rect x={-200} y={-100} width={2320} height={1080} fill="url(#sky)" />
        <circle cx={1700} cy={170} r={58} fill="#E8E4D5" opacity={0.85} />
        <circle cx={1680} cy={160} r={58} fill="#142440" opacity={0.35} />
        {Array.from({ length: 26 }).map((_, i) => (
          <circle
            key={i}
            cx={hash(i, 31) * 2100 - 90}
            cy={hash(i, 32) * 420}
            r={1 + hash(i, 33) * 1.6}
            fill="#DCE4F2"
            opacity={0.25 + hash(i, 34) * 0.45}
          />
        ))}
        {/* 远景摊位剪影 */}
        <rect x={60} y={800} width={170} height={80} fill="#0E1B32" />
        <rect x={960} y={810} width={140} height={70} fill="#0E1B32" />
        <rect x={1240} y={800} width={180} height={80} fill="#0E1B32" />

        {/* 地面 */}
        <rect x={-200} y={880} width={2320} height={300} fill="url(#ground)" />
        <line x1={-200} y1={880} x2={2120} y2={880} stroke="rgba(227,180,85,0.22)" strokeWidth={2} />

        {/* 轿车（右侧） */}
        <g>
          <rect x={1470} y={688} width={420} height={118} rx={26} fill="#152541" />
          <path d="M1540,692 L1560,616 L1770,616 L1806,692 Z" fill="#1B2F52" />
          <rect x={1585} y={632} width={72} height={52} rx={6} fill="#0E1B32" />
          <rect x={1682} y={632} width={72} height={52} rx={6} fill="#0E1B32" />
          <circle cx={1560} cy={840} r={42} fill="#0B1424" stroke="#2A3C5E" strokeWidth={8} />
          <circle cx={1812} cy={840} r={42} fill="#0B1424" stroke="#2A3C5E" strokeWidth={8} />
          <rect x={1520} y={742} width={86} height={10} rx={5} fill="#0E1B32" />
        </g>

        {/* 夜市摊（左侧） */}
        <g>
          <rect x={306} y={600} width={14} height={280} fill="#1A2A46" />
          <rect x={744} y={600} width={14} height={280} fill="#1A2A46" />
          {/* 雨棚 */}
          <g>
            {Array.from({ length: 7 }).map((_, i) => (
              <rect key={i} x={252 + i * 76} y={560} width={76} height={54} fill={i % 2 === 0 ? "#6E2F2B" : "#9A7434"} opacity={0.92} />
            ))}
            {Array.from({ length: 7 }).map((_, i) => (
              <path key={`t${i}`} d={`M ${252 + i * 76},614 l 38,18 l 38,-18 z`} fill={i % 2 === 0 ? "#6E2F2B" : "#9A7434"} opacity={0.92} />
            ))}
          </g>
          {/* 灯泡 */}
          <g transform={`rotate(${sway}, 525, 614)`}>
            <line x1={525} y1={614} x2={525} y2={668} stroke="#3A4A68" strokeWidth={3} />
            <circle cx={525} cy={676} r={11} fill="#F6D27A" />
            <circle cx={525} cy={676} r={70} fill="url(#bulb)" opacity={0.55} />
          </g>
          {/* 台面（背板在人物后） */}
          <rect x={280} y={700} width={520} height={40} fill="#243654" />
        </g>

        {children}

        {/* 台面前板（遮挡王某下半身） */}
        <rect x={280} y={740} width={520} height={140} fill="#1A2A46" />
        <rect x={280} y={740} width={520} height={12} fill="#2C4066" />

        {/* 落地的刀 */}
        {knifeVisible ? <Knife x={knifeX} y={knifeY} rot={knifeRot} /> : null}

        {/* 定格压暗 */}
        <rect x={-200} y={-100} width={2320} height={1280} fill="#02060D" opacity={dim} />
      </g>
    </svg>
  );
};

/* ============ 浮层芯片/气泡 ============ */
const Chip: React.FC<{ x: number; y: number; text: string; color: string; delay: number; out?: number; big?: boolean }> = ({
  x,
  y,
  text,
  color,
  delay,
  out,
  big = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = pop(frame, fps, delay, 0.4);
  const outP = out !== undefined ? interpolate(frame, [out, out + 10], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1;
  if (p.opacity * outP <= 0.01) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: `translate(-50%,-50%) ${p.transform}`,
        opacity: p.opacity * outP,
        background: "rgba(7,13,24,0.82)",
        border: `2px solid ${color}`,
        borderRadius: 12,
        padding: big ? "14px 30px" : "8px 20px",
        fontSize: big ? 40 : 26,
        fontWeight: 800,
        color,
        letterSpacing: 3,
        boxShadow: `0 8px 30px rgba(0,0,0,0.5)`,
        whiteSpace: "nowrap",
        fontFamily: F.sans,
      }}
    >
      {text}
    </div>
  );
};

const Bubble: React.FC<{ x: number; y: number; text: string; delay: number; out: number }> = ({ x, y, text, delay, out }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = pop(frame, fps, delay, 0.3);
  const outP = interpolate(frame, [out, out + 8], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (p.opacity * outP <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-100%) ${p.transform}`, opacity: p.opacity * outP }}>
      <div
        style={{
          background: "#F3EFE4",
          color: "#16233D",
          fontSize: 30,
          fontWeight: 900,
          padding: "12px 26px",
          borderRadius: 14,
          letterSpacing: 2,
          whiteSpace: "nowrap",
          boxShadow: "0 10px 30px rgba(0,0,0,0.45)",
        }}
      >
        {text}
      </div>
      <div
        style={{
          width: 0,
          height: 0,
          margin: "0 auto",
          borderLeft: "12px solid transparent",
          borderRight: "12px solid transparent",
          borderTop: "16px solid #F3EFE4",
        }}
      />
    </div>
  );
};

/* ============ 主场景 ============ */
export const CaseReenactment: React.FC<SceneProps> = ({ caseData, shell }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  /* ---- 关键帧节拍 ---- */
  const T = {
    walkIn: [70, 95],
    arrive: 95,
    stepIn: [128, 141],
    slapWind: 140,
    slap: 152,
    stepBack: [168, 178],
    leave: [178, 215],
    atCar: 232,
    back: [240, 268],
    swing1: 272,
    swing2: 296,
    hurt: 300,
    drop: 330,
    land: 338,
    lunge: [340, 362],
    freeze: 366,
  } as const;

  /* ---- 摄像机 ---- */
  const camScale = interpolate(frame, [0, 130, 360, 390], [1.04, 1.09, 1.13, 1.15], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const camX = interpolate(frame, [0, 180, 240, 330, 390], [0, 0, -80, -30, -42], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const shake = useShake([
    { frame: T.slap, amp: 17 },
    { frame: T.swing1, amp: 10 },
    { frame: T.swing2, amp: 12 },
    { frame: T.land, amp: 6 },
    { frame: T.freeze, amp: 18 },
  ]);

  const seg = (frames: readonly [number, number], from: number, to: number) =>
    interpolate(frame, frames, [from, to], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  /* ---- 李某（侵害人） ---- */
  const jWalk1 = frame >= T.walkIn[0] && frame < T.walkIn[1];
  const jStepIn = frame >= T.stepIn[0] && frame < T.stepIn[1];
  const jStepBack = frame >= T.stepBack[0] && frame < T.stepBack[1];
  const jWalk2 = frame >= T.leave[0] && frame < T.leave[1];
  const jWalk3 = frame >= T.back[0] && frame < T.back[1];
  const jWalk4 = frame >= T.lunge[0] && frame < T.lunge[1];
  const jx =
    frame < T.walkIn[0]
      ? 1560
      : frame < T.walkIn[1]
        ? seg(T.walkIn, 1560, 860)
        : frame < T.stepIn[0]
          ? 860
          : frame < T.stepIn[1]
            ? seg(T.stepIn, 860, 718)
            : frame < T.stepBack[0]
              ? 718
              : frame < T.stepBack[1]
                ? seg(T.stepBack, 718, 860)
                : frame < T.leave[1]
                  ? seg(T.leave, 860, 1500)
                  : frame < T.back[0]
                    ? 1500
                    : frame < T.back[1]
                      ? seg(T.back, 1500, 1010)
                      : frame < T.lunge[0]
                        ? 1010
                        : seg(T.lunge, 1010, 1078);
  const jFacing: 1 | -1 = frame >= T.leave[0] && frame < T.back[0] ? 1 : -1;
  const jWalkAmt = jWalk1 || jStepIn || jStepBack || jWalk2 || jWalk3 || jWalk4 ? 1 : 0;
  const jPhase = frame * 0.3;
  let jArm = 12;
  if (frame >= T.slapWind && frame < T.slap) jArm = seg([T.slapWind, T.slap], 15, 96);
  else if (frame >= T.slap && frame < T.slap + 14) jArm = seg([T.slap, T.slap + 14], 96, 18);
  else if (frame >= T.atCar - 12 && frame < T.atCar + 20) jArm = 72;
  else if (frame >= T.swing1 - 8 && frame < T.swing1) jArm = seg([T.swing1 - 8, T.swing1], 30, 138);
  else if (frame >= T.swing1 && frame < T.swing1 + 9) jArm = seg([T.swing1, T.swing1 + 9], 138, 34);
  else if (frame >= T.swing2 - 8 && frame < T.swing2) jArm = seg([T.swing2 - 8, T.swing2], 30, 140);
  else if (frame >= T.swing2 && frame < T.swing2 + 9) jArm = seg([T.swing2, T.swing2 + 9], 140, 36);
  else if (frame >= T.lunge[0]) jArm = 55;
  else if (frame >= T.atCar) jArm = 24;

  const jArmed = frame >= T.atCar && frame < T.drop;
  const jLean = frame >= T.back[0] && frame < T.freeze ? -5 : 0;

  /* ---- 王某（防卫人） ---- */
  const wLeanBase =
    frame >= T.slap && frame < T.slap + 26
      ? seg([T.slap, T.slap + 26], 17, 0)
      : frame >= T.swing1 && frame < T.swing1 + 13
        ? seg([T.swing1, T.swing1 + 13], 13, 0)
        : frame >= T.swing2 && frame < T.swing2 + 13
          ? seg([T.swing2, T.swing2 + 13], 15, 0)
          : frame >= T.freeze
            ? 8
            : 0;
  const wRecoil = frame >= T.slap && frame < T.slap + 20 ? seg([T.slap, T.slap + 20], 11, 0) : 0;
  const wArm =
    frame >= T.slap && frame < T.atCar
      ? 150
      : frame >= T.atCar && frame < T.drop
        ? 145
        : 22;
  const wx = frame >= T.lunge[0] ? seg(T.lunge, 520, 625) : 520;
  const wWalkAmt = frame >= T.lunge[0] && frame < T.lunge[1] ? 1 : 0;

  /* ---- 落刀 ---- */
  const knifeVisible = frame >= T.drop;
  const dropT = Math.max(0, frame - T.drop);
  const fall = Math.min(1, dropT / 8);
  let kx = 940;
  let ky = interpolate(fall, [0, 1], [545, 946]);
  let krot = interpolate(fall, [0, 1], [-20, 118]);
  if (frame >= T.land) {
    const bt = frame - T.land;
    const bounce = Math.abs(Math.sin(bt / 5)) * Math.exp(-bt / 9) * 40;
    kx = 940 + Math.min(90, bt * 2.4);
    ky = 946 - bounce;
    krot = 118 + Math.sin(bt / 4) * 6 * Math.exp(-bt / 9);
  }

  /* ---- 定格 ---- */
  const dim = interpolate(frame, [T.freeze, T.freeze + 8], [0, 0.34], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const W = caseData.brief?.parties?.[0]?.name ?? "王某";
  const J = caseData.brief?.parties?.[1]?.name ?? "李某";

  return (
    <SceneShell shell={shell} bleed>
      <SequenceAudio frame={T.arrive} src={SFX.pop} volume={0.65} />
      <SequenceAudio frame={T.slap} src={SFX.thud} volume={0.85} />
      <SequenceAudio frame={T.atCar} src={SFX.ding} volume={0.6} />
      <SequenceAudio frame={T.swing1} src={SFX.slash} volume={0.85} />
      <SequenceAudio frame={T.swing2} src={SFX.slash} volume={0.9} />
      <SequenceAudio frame={T.drop} src={SFX.riser} volume={0.5} />
      <SequenceAudio frame={T.land} src={SFX.thud} volume={0.5} />
      <SequenceAudio frame={T.freeze} src={SFX.stamp} volume={1} />

      <div style={{ position: "absolute", inset: 0, transform: shake, overflow: "hidden" }}>
        <Stage
          frame={frame}
          camX={camX}
          camScale={camScale}
          knifeVisible={knifeVisible}
          knifeX={kx}
          knifeY={ky}
          knifeRot={krot}
          dim={dim}
        >
          <Figure x={wx} facing={1} base="#223457" accent={C.blue} apron lean={wLeanBase} armAngle={wArm} armReach={0.8} walkPhase={frame * 0.3} walkAmt={wWalkAmt} recoil={wRecoil} scale={1.12} />
          <Figure x={jx} facing={jFacing} base="#3A2530" accent={C.red} armAngle={jArm} armReach={frame >= T.slapWind && frame < T.slap + 14 ? 1 : 0.9} armed={jArmed} lean={jLean} walkPhase={jPhase} walkAmt={jWalkAmt} scale={1.12} />
          {/* 挥砍弧光 */}
          {frame >= T.swing1 && frame < T.swing1 + 8 ? (
            <path d="M 830,470 A 190,190 0 0 1 1010,640" stroke="rgba(255,247,224,0.85)" strokeWidth={7} fill="none" strokeLinecap="round" />
          ) : null}
          {frame >= T.swing2 && frame < T.swing2 + 8 ? (
            <path d="M 820,500 A 210,210 0 0 1 1015,660" stroke="rgba(255,247,224,0.8)" strokeWidth={7} fill="none" strokeLinecap="round" />
          ) : null}
        </Stage>

        {/* HTML 浮层 */}
        <Chip x={330} y={330} text="21:40 · 夜市" color={C.gold} delay={8} out={70} />
        <Bubble x={905} y={520} text="结账？！" delay={102} out={128} />
        <Chip x={700} y={400} text={`${J} 扇打`} color={C.red} delay={T.slap} out={T.slap + 46} />
        <Chip x={1560} y={470} text={`${J} 取刀`} color={C.gold} delay={T.atCar} out={T.atCar + 50} />
        <Chip x={860} y={430} text={`${W} 左臂被砍伤`} color={C.red} delay={T.hurt} out={T.hurt + 52} />

        <SpeedLines delay={T.slap} angle={200} count={12} />
        <SpeedLines delay={T.swing1} angle={210} count={13} />
        <SpeedLines delay={T.swing2} angle={205} count={14} />
        <ImpactFlash delay={T.slap} x="31%" y="50%" size={440} />
        <ImpactFlash delay={T.freeze} x="55%" y="52%" size={900} color="#FFF3D6" />
        <Shockwave delay={T.freeze} maxR={420} color={C.red} x="55%" y="52%" />
        <InkSplatter delay={T.freeze} x={1060} y={560} />

        {/* 定格大印章 */}
        {frame >= T.freeze ? (
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: "44%",
              transform: `translate(-50%,-50%) rotate(-9deg) ${pop(frame, fps, T.freeze + 2, 2.1).transform}`,
              opacity: pop(frame, fps, T.freeze + 2, 2.1).opacity * 0.96,
              border: `7px double ${C.red}`,
              borderRadius: 20,
              padding: "20px 44px",
              color: C.red,
              fontSize: 62,
              fontWeight: 900,
              letterSpacing: 8,
              background: "rgba(7,13,24,0.55)",
              whiteSpace: "nowrap",
            }}
          >
            夺刀 · 争议开始
          </div>
        ) : null}
      </div>
    </SceneShell>
  );
};

/** 在指定帧触发的音频（挂载在场景时间线上） */
const SequenceAudio: React.FC<{ frame: number; src: string; volume?: number }> = ({ frame, src, volume = 0.8 }) => (
  <Sequence from={frame} durationInFrames={90}>
    <Audio src={src} volume={volume} />
  </Sequence>
);
