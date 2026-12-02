/**
 * 特效组件库（VFX Kit）：
 * 粒子场 / 冲击波 / 冲击闪光 / 速度线 / 墨迹飞溅 / 胶片颗粒+暗角。
 * 全部确定性计算（hash 而非 random），保证逐帧可复现。
 */
import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";

/** 确定性 hash（代替 Math.random） */
export const hash = (i: number, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * 氛围层 v2：整片背景不再是静态渐变——
 * 三团冷暖光缓慢漂移、网格平移、暗角呼吸、两道光柱轻摆。
 * 任何一幕的任意一帧都有低频运动，画面"活着"但不抢内容。
 */
export const Atmosphere: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame;
  return (
    <AbsoluteFill
      style={{
        pointerEvents: "none",
        overflow: "hidden",
        background: `linear-gradient(180deg, ${C.bg0} 0%, #070910 55%, ${C.bg0} 100%)`,
      }}
    >
      {/* 暖金光团（左上，缓慢漂移） */}
      <div
        style={{
          position: "absolute",
          left: -380 + Math.sin(t / 460) * 70,
          top: -440 + Math.cos(t / 520) * 50,
          width: 1500,
          height: 1500,
          background: "radial-gradient(circle, rgba(232,188,94,0.115) 0%, rgba(232,188,94,0.035) 38%, transparent 64%)",
        }}
      />
      {/* 冷蓝光团（右下） */}
      <div
        style={{
          position: "absolute",
          left: 980 + Math.cos(t / 380) * 90,
          top: 420 + Math.sin(t / 440) * 60,
          width: 1300,
          height: 1300,
          background: "radial-gradient(circle, rgba(100,160,240,0.10) 0%, rgba(100,160,240,0.025) 42%, transparent 64%)",
        }}
      />
      {/* 极淡的朱红光团（左下，只负责温度） */}
      <div
        style={{
          position: "absolute",
          left: 200 + Math.sin(t / 510) * 80,
          top: 720 + Math.cos(t / 430) * 40,
          width: 1100,
          height: 900,
          background: "radial-gradient(circle, rgba(226,99,79,0.055) 0%, transparent 66%)",
        }}
      />
      {/* 网格缓慢平移（蓝图感） */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)`,
          backgroundSize: "90px 90px",
          backgroundPosition: `${((t * 0.22) % 90).toFixed(1)}px ${((t * 0.15) % 90).toFixed(1)}px`,
        }}
      />
      {/* 暗角呼吸 */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse at 50% 42%, rgba(0,0,0,0) ${(52 + Math.sin(t / 150) * 2).toFixed(1)}%, rgba(0,0,0,${(0.38 + Math.sin(t / 170) * 0.02).toFixed(3)}) 100%)`,
        }}
      />
      {/* 两道光柱极缓摆动 */}
      <div
        style={{
          position: "absolute",
          left: 300 + Math.sin(t / 300) * 34,
          top: -120,
          width: 130,
          height: 1400,
          transform: "rotate(16deg)",
          background: "linear-gradient(180deg, rgba(232,188,94,0.05), transparent 72%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          right: 300 + Math.cos(t / 340) * 30,
          top: -160,
          width: 100,
          height: 1400,
          transform: "rotate(-14deg)",
          background: "linear-gradient(180deg, rgba(100,160,240,0.045), transparent 70%)",
        }}
      />
    </AbsoluteFill>
  );
};

/** 逐字浮起标题：每个字带轻微景深模糊落位——文档页的标题也有"入场动作" */
export const Kinetic: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
}> = ({ text, delay = 0, stagger = 1.4, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <span style={{ display: "inline-block", whiteSpace: "pre", ...style }}>
      {Array.from(text).map((ch, i) => {
        const p = Math.max(0, Math.min(1, spring({ frame: frame - delay - i * stagger, fps, config: { damping: 22, mass: 0.6 } })));
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: interpolate(p, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
              transform: `translateY(${((1 - p) * 14).toFixed(1)}px)`,
              filter: p > 0.92 ? undefined : `blur(${((1 - p) * 4).toFixed(2)}px)`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
};

/** 靶环：找争点的"靶心"——激活时虚线环旋转，命中瞬间扩环 */
export const TargetReticle: React.FC<{
  size?: number;
  color?: string;
  active?: boolean;
  hitAt?: number;
}> = ({ size = 96, color = C.gold, active = false, hitAt = -9999 }) => {
  const frame = useCurrentFrame();
  const r = size / 2;
  const rot = active ? frame * 0.9 : frame * 0.16;
  const hitP = interpolate(frame, [hitAt, hitAt + 20], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const ticks = [0, 90, 180, 270].map((a) => {
    const rad = (a * Math.PI) / 180;
    return {
      x1: r + Math.cos(rad) * (r - 2),
      y1: r + Math.sin(rad) * (r - 2),
      x2: r + Math.cos(rad) * (r - 11),
      y2: r + Math.sin(rad) * (r - 11),
    };
  });
  return (
    <div
      style={{
        position: "absolute",
        left: "50%",
        top: "50%",
        width: size,
        height: size,
        marginLeft: -r,
        marginTop: -r,
        pointerEvents: "none",
        opacity: active ? 1 : 0.55,
        transition: "none",
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={r}
          cy={r}
          r={r - 4}
          fill="none"
          stroke={color}
          strokeWidth={1.4}
          strokeDasharray="5 7"
          opacity={0.7}
          transform={`rotate(${rot.toFixed(1)} ${r} ${r})`}
        />
        {ticks.map((t, i) => (
          <line key={i} {...t} stroke={color} strokeWidth={2.4} strokeLinecap="round" opacity={0.8} />
        ))}
        {hitP > 0 && hitP < 1 ? (
          <circle cx={r} cy={r} r={r + hitP * 20} fill="none" stroke={color} strokeWidth={2 * (1 - hitP)} opacity={(1 - hitP) * 0.75} />
        ) : null}
      </svg>
    </div>
  );
};

/** 配音推进线：当前讲解的卡片底部，随念白实时推进 */
export const SpeechLine: React.FC<{ from: number; to: number; color?: string; inset?: number }> = ({
  from,
  to,
  color = C.gold,
  inset = 0,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [from, Math.max(to, from + 2)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ position: "absolute", left: inset, right: inset, bottom: 0, height: 2, background: "rgba(255,255,255,0.05)", pointerEvents: "none" }}>
      <div
        style={{
          height: "100%",
          width: `${(p * 100).toFixed(2)}%`,
          background: `linear-gradient(90deg, ${color}00, ${color})`,
          boxShadow: `0 0 10px ${color}`,
          opacity: 0.9,
        }}
      />
    </div>
  );
};

/** 现场重演视口的监视器质感：扫描带 + 细扫描线 + 四角框 */
export const StageScan: React.FC<{ color?: string }> = ({ color = "rgba(100,200,255,0.05)" }) => {
  const frame = useCurrentFrame();
  const y = ((frame % 150) / 150) * 100;
  const corner = (pos: React.CSSProperties) => (
    <div style={{ position: "absolute", width: 18, height: 18, borderColor: "rgba(232,188,94,0.45)", ...pos }} />
  );
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: `${y}%`,
          height: 140,
          background: `linear-gradient(180deg, transparent, ${color}, transparent)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.02) 0 1px, transparent 1px 3px)",
        }}
      />
      {/* 边缘渐隐：镜头推近时被裁掉的标注在视口边缘柔和消失，不出现硬切字 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(90deg, rgba(5,6,11,0.94) 0%, transparent 7%, transparent 93%, rgba(5,6,11,0.94) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          boxShadow: "inset 0 0 70px 26px rgba(5,6,11,0.85)",
        }}
      />
      {corner({ left: 10, top: 10, borderLeft: "2px solid", borderTop: "2px solid" })}
      {corner({ right: 10, top: 10, borderRight: "2px solid", borderTop: "2px solid" })}
      {corner({ left: 10, bottom: 10, borderLeft: "2px solid", borderBottom: "2px solid" })}
      {corner({ right: 10, bottom: 10, borderRight: "2px solid", borderBottom: "2px solid" })}
    </AbsoluteFill>
  );
};

/** 漂浮微粒（片头/法条页的氛围尘埃） */
export const Particles: React.FC<{
  count?: number;
  color?: string;
  seed?: number;
  area?: { w: number; h: number };
  /** 全局透明度缩放（氛围层用低值） */
  opacityScale?: number;
}> = ({ count = 36, color = C.gold, seed = 1, area = { w: 1920, h: 1080 }, opacityScale = 1 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const speed = 0.2 + hash(i, seed) * 0.7;
        const x = (hash(i, seed + 1) * area.w + frame * speed) % (area.w + 80) - 40;
        const baseY = hash(i, seed + 2) * area.h;
        const y = baseY + Math.sin((frame + i * 40) / 60) * 22;
        const r = 1.5 + hash(i, seed + 3) * 3;
        const op = 0.12 + hash(i, seed + 4) * 0.25 + Math.sin((frame + i * 30) / 40) * 0.08;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: r * 2,
              height: r * 2,
              borderRadius: "50%",
              background: color,
              opacity: Math.max(0.03, op) * opacityScale,
              boxShadow: `0 0 ${r * 4}px ${color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** 斜向扫光：每幕开场一道柔光带扫过（低调，一次即收） */
export const LightSweep: React.FC<{ delay?: number; dur?: number; opacity?: number }> = ({
  delay = 4,
  dur = 44,
  opacity = 0.07,
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + dur], [-0.35, 1.35], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.ease),
  });
  if (frame < delay || frame > delay + dur) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          top: -240,
          left: `${p * 100}%`,
          width: 340,
          height: 1600,
          transform: "rotate(18deg)",
          background: `linear-gradient(90deg, transparent, rgba(246,210,122,${opacity}) 45%, rgba(255,255,255,${opacity * 1.3}) 50%, rgba(246,210,122,${opacity}) 55%, transparent)`,
          filter: "blur(6px)",
        }}
      />
    </AbsoluteFill>
  );
};

/** 节拍辉光脉冲：入场/落定瞬间的一次性金色外发光（boxShadow 字符串） */
export const flashGlow = (
  frame: number,
  at: number,
  color = "246,210,122",
  peak = 26,
  dur = 14
): string => {
  const p = interpolate(frame, [at, at + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const k = 1 - p;
  return `0 0 ${(k * peak).toFixed(1)}px rgba(${color}, ${(k * 0.55).toFixed(3)})`;
};

/** 冲击波扩散环 */
export const Shockwave: React.FC<{
  delay: number;
  maxR?: number;
  color?: string;
  x?: string;
  y?: string;
}> = ({ delay, maxR = 320, color = C.gold, x = "50%", y = "50%" }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 24], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (p <= 0 || p >= 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: maxR * 2 * p,
        height: maxR * 2 * p,
        marginLeft: -maxR * p,
        marginTop: -maxR * p,
        borderRadius: "50%",
        border: `${6 * (1 - p) + 1}px solid ${color}`,
        opacity: (1 - p) * 0.9,
        pointerEvents: "none",
      }}
    />
  );
};

/** 冲击闪光（白/金径向闪光，8 帧快速衰减） */
export const ImpactFlash: React.FC<{
  delay: number;
  color?: string;
  size?: number;
  x?: string;
  y?: string;
}> = ({ delay, color = "#FFF7E0", size = 700, x = "50%", y = "50%" }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 9], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (p <= 0 || p >= 1) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        height: size,
        marginLeft: -size / 2,
        marginTop: -size / 2,
        borderRadius: "50%",
        background: `radial-gradient(circle, ${color} 0%, transparent 65%)`,
        opacity: (1 - p) * 0.95,
        transform: `scale(${0.5 + p * 0.9})`,
        pointerEvents: "none",
      }}
    />
  );
};

/** 速度线（打击/挥砍方向爆发线） */
export const SpeedLines: React.FC<{
  delay: number;
  count?: number;
  angle?: number;
  color?: string;
}> = ({ delay, count = 14, angle = 0, color = "rgba(255,255,255,0.8)" }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 13], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (p <= 0 || p >= 1) return null;
  const rad = (angle * Math.PI) / 180;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: count }).map((_, i) => {
        const off = hash(i, 7);
        const r0 = 180 + off * 520;
        const len = (90 + hash(i, 9) * 260) * (0.4 + p);
        const rr = r0 + p * 620;
        const jitter = (hash(i, 11) - 0.5) * 0.5;
        const a = rad + jitter;
        const cx = 960 + Math.cos(a) * rr;
        const cy = 540 + Math.sin(a) * rr;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx,
              top: cy,
              width: len,
              height: 3,
              background: `linear-gradient(90deg, ${color}, transparent)`,
              transform: `rotate(${a}rad)`,
              transformOrigin: "left center",
              opacity: (1 - p) * 0.85,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** 墨迹飞溅（盖章特效） */
export const InkSplatter: React.FC<{ delay: number; x?: number; y?: number; color?: string }> = ({
  delay,
  x = 960,
  y = 540,
  color = "rgba(226,92,74,0.85)",
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [delay, delay + 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (p <= 0) return null;
  const ease = 1 - Math.pow(1 - p, 3);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {Array.from({ length: 16 }).map((_, i) => {
        const a = hash(i, 21) * Math.PI * 2;
        const dist = 90 + hash(i, 22) * 220;
        const r = 3 + hash(i, 23) * 9;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x + Math.cos(a) * dist * ease,
              top: y + Math.sin(a) * dist * ease,
              width: r,
              height: r * (0.7 + hash(i, 24) * 0.6),
              borderRadius: "50%",
              background: color,
              opacity: 0.9 - p * 0.35,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** Ken-Burns 微运动：长配音期间给示意图一个极缓的推近，画面不死板。
 *  注意：必须是流内 relative 子元素——absolute inset:0 会逃出父级 padding。 */
export const KenBurns: React.FC<{ dur: number; children: React.ReactNode }> = ({ dur, children }) => {
  const frame = useCurrentFrame();
  const p = clamp01(frame / Math.max(dur, 1));
  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        transform: `scale(${(1.015 + p * 0.05).toFixed(4)}) translateY(${(-10 * p).toFixed(1)}px)`,
      }}
    >
      {children}
    </div>
  );
};

/** 逐字扫出文本：文字随讲解进度"书写"出现（clipPath 横扫，负边距防裁切行高） */
export const SweepText: React.FC<{
  from: number;
  to: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ from, to, children, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame, [from, Math.max(to, from + 2)], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.3, 0, 0.3, 1),
  });
  return (
    <div
      style={{
        ...style,
        clipPath: `inset(-10px ${100 - p}% -10px 0)`,
      }}
    >
      {children}
    </div>
  );
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** 胶片颗粒 + 暗角（全局覆盖层，低分辨率 turbulence 放大，性能友好） */
export const GrainOverlay: React.FC = () => {
  const frame = useCurrentFrame();
  const seed = frame % 100;
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 999 }}>
      <svg width="100%" height="100%" viewBox="0 0 480 270" preserveAspectRatio="none" style={{ width: "100%", height: "100%", opacity: 0.055 }}>
        <filter id="grainF">
          <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="1" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="480" height="270" filter="url(#grainF)" />
      </svg>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at 50% 42%, transparent 52%, rgba(0,0,0,0.42) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
