/**
 * 统一动画语汇：课堂视频忌花哨，全片只用四种入场 + 一种漂浮。
 * 全部基于 frame/fps 计算，确定性可复现（Remotion 渲染要求）。
 */
import { Easing, interpolate, spring } from "remotion";

/** 全片统一缓动：快起长尾（讲解美学，少弹跳） */
export const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/** 计数器：数值滚动（数字是285条内容的戏剧主角） */
export const countUp = (
  frame: number,
  fps: number,
  delay: number,
  durSec: number,
  from: number,
  to: number
): string => {
  const p = interpolate(frame, [delay, delay + durSec * fps], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  return Math.round(from + (to - from) * p).toLocaleString("en-US");
};

/** 稳重上浮入场（无回弹）——正文卡片与文字 */
export const rise = (frame: number, fps: number, delay = 0, dist = 26) => {
  const p = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 0.7 } });
  return {
    opacity: interpolate(p, [0, 0.35, 1], [0, 0.55, 1]),
    transform: `translateY(${(1 - p) * dist}px)`,
  };
};

/** 弹性放大入场（轻微回弹）——徽章、圆点、印章 */
export const pop = (frame: number, fps: number, delay = 0, from = 0.5) => {
  const p = spring({ frame: frame - delay, fps, config: { damping: 11, mass: 0.6 } });
  return {
    opacity: interpolate(p, [0, 0.25], [0, 1], { extrapolateRight: "clamp" }),
    transform: `scale(${from + (1 - from) * p})`,
  };
};

/** 横向滑入——成组条目 */
export const slideX = (frame: number, fps: number, delay = 0, dist = 70) => {
  const p = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 0.7 } });
  return {
    opacity: interpolate(p, [0, 0.35, 1], [0, 0.55, 1]),
    transform: `translateX(${(1 - p) * dist}px)`,
  };
};

/** 点亮（争点悬置）：从暗到亮 + 微缩放——"这个问题被摆上桌" */
export const lightUp = (frame: number, fps: number, delay = 0) => {
  const p = spring({ frame: frame - delay, fps, config: { damping: 200, mass: 0.7 } });
  return {
    opacity: interpolate(p, [0, 0.4, 1], [0, 0.45, 1]),
    transform: `scale(${(0.94 + p * 0.06).toFixed(4)})`,
  };
};

/** 盖章（检验通过/落定）：从上方快速落下砸定，轻微过冲——"这一项验完了" */
export const stampIn = (frame: number, fps: number, delay = 0) => {
  const p = interpolate(frame, [delay, delay + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  return {
    opacity: interpolate(frame, [delay, delay + 5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
    transform: `scale(${(1.5 - p * 0.5).toFixed(4)})`,
  };
};

/** 3D 卡片入场：轻微透视掀起 + 上浮——"纸片落桌"，比纯位移更有纵深 */
export const tiltIn = (frame: number, fps: number, delay = 0, dist = 28) => {
  const p = Math.max(0, Math.min(1, spring({ frame: frame - delay, fps, config: { damping: 19, mass: 0.85, stiffness: 100 } })));
  return {
    opacity: interpolate(p, [0, 0.3, 1], [0, 0.6, 1]),
    transform: `perspective(1400px) translateY(${((1 - p) * dist).toFixed(1)}px) rotateX(${((1 - p) * 8).toFixed(2)}deg) scale(${(0.96 + p * 0.04).toFixed(4)})`,
  };
};

/** 冲击震动：at 帧起短促抖动衰减（确定性正弦，不随机）——盖章/落判时给镜头一点重量 */
export const shakeAt = (frame: number, at: number, amp = 5, dur = 12) => {
  if (frame < at || frame > at + dur) return { transform: "translate(0px, 0px)" };
  const k = Math.pow(1 - (frame - at) / dur, 2) * amp;
  return {
    transform: `translate(${(Math.sin((frame - at) * 2.7) * k).toFixed(2)}px, ${(Math.cos((frame - at) * 3.3) * k * 0.65).toFixed(2)}px)`,
  };
};

/** 连续进度 0-1（配音推进线用） */
export const prog = (frame: number, from: number, to: number) =>
  interpolate(frame, [from, Math.max(to, from + 1)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** 呼吸脉冲 0-1——高亮元素持续"活着" */
export const breathe = (frame: number, period = 110, phase = 0) =>
  0.5 + 0.5 * Math.sin(((frame + phase) / period) * Math.PI * 2);

/** 纯淡入 */
export const fadeIn = (frame: number, delay = 0, dur = 15) => ({
  opacity: interpolate(frame, [delay, delay + dur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  }),
});

/** 慢速漂浮（装饰用；不用随机数，保证逐帧确定性） */
export const floatY = (frame: number, amp = 8, period = 160, phase = 0) =>
  Math.sin(((frame + phase) / period) * Math.PI * 2) * amp;
