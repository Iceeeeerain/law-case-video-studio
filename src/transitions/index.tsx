/**
 * 自定义转场库 v2（退出侧语义）：
 * TransitionSeries 在转场期会"预挂载"下一幕（其内部帧为负，内容尚未入场），
 * 所以所有揭示效果都做在【退出侧】——旧画面被擦除/坍缩/击穿，
 * 露出 underneath 已经就位的新画面背景，新幕内容在其本地帧 0 起自然入场。
 *   terminalWipe —— 方块光标把旧画面从左往右"擦掉"
 *   irisReveal   —— 旧画面坍缩进叙事焦点（圆孔收拢）
 *   glitchCut    —— 极短故障抖动后快速切断
 *   dollyThrough —— 旧画面推近淡出，纵深让位
 */
import { AbsoluteFill, interpolate } from "remotion";
import type { TransitionPresentation } from "@remotion/transitions";
import { C } from "../theme";
import { hash } from "../components/fx";

type PP = TransitionPresentation<Record<string, unknown>>;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** 终端光标擦除：旧画面像被逐列"打印覆盖"一样消失 */
export const terminalWipe = (): PP => ({
  props: {},
  component: ({ children, presentationProgress: p, presentationDirection: d }) => {
    const exiting = d === "exiting";
    const pct = Math.round(clamp01(p) * 100);
    return (
      <AbsoluteFill>
        <AbsoluteFill
          style={
            exiting
              ? {
                  clipPath: `inset(0 0 0 ${pct}%)`,
                }
              : { opacity: 0.999 }
          }
        >
          {children}
        </AbsoluteFill>
        {exiting && p > 0.02 && p < 0.99 ? (
          <>
            <div
              style={{
                position: "absolute",
                left: `calc(${pct}% - 7px)`,
                top: 0,
                bottom: 0,
                width: 14,
                background: `linear-gradient(180deg, ${C.gold}33, ${C.gold}CC, ${C.gold}33)`,
                boxShadow: "0 0 26px rgba(227,180,85,0.6)",
              }}
            />
            <div
              style={{
                position: "absolute",
                left: 0,
                width: `${pct}%`,
                top: 0,
                bottom: 0,
                pointerEvents: "none",
                background:
                  "repeating-linear-gradient(90deg, rgba(227,180,85,0.05) 0 3px, transparent 3px 10px)",
              }}
            />
          </>
        ) : null}
      </AbsoluteFill>
    );
  },
});

/** 圆孔收拢：旧画面坍缩进叙事焦点（新画面从四周显形） */
export const irisReveal = (focus = "50% 50%"): PP => ({
  props: { focus },
  component: ({ children, presentationProgress: p, presentationDirection: d }) => {
    const exiting = d === "exiting";
    const r = ((1 - clamp01(p)) * 108).toFixed(2);
    return (
      <AbsoluteFill>
        <AbsoluteFill
          style={
            exiting
              ? {
                  clipPath: `circle(${r}% at ${focus})`,
                  filter: `brightness(${1 - clamp01(p) * 0.4})`,
                }
              : {}
          }
        >
          {children}
        </AbsoluteFill>
        {exiting && p > 0.03 && p < 0.97 ? (
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `radial-gradient(circle at ${focus}, transparent calc(${r}% - 3px), rgba(227,180,85,0.55) calc(${r}% - 2px), transparent calc(${r}% + 2px))`,
              pointerEvents: "none",
            }}
          />
        ) : null}
      </AbsoluteFill>
    );
  },
});

/** 故障快切：旧画面抖动、闪断，0.45 内消失（余下时间安静对切） */
export const glitchCut = (): PP => ({
  props: {},
  component: ({ children, presentationProgress: p, presentationDirection: d }) => {
    const exiting = d === "exiting";
    const active = exiting && p < 0.45;
    const jx = active ? (hash(Math.floor(p * 26), 3) - 0.5) * 24 : 0;
    const flick = active && hash(Math.floor(p * 32), 7) > 0.55 ? 0.4 : 1;
    const op = exiting ? (p < 0.45 ? flick : 0) : 1;
    return (
      <AbsoluteFill>
        <AbsoluteFill style={{ transform: `translateX(${jx}px)`, opacity: op }}>
          {children}
        </AbsoluteFill>
        {active ? (
          <AbsoluteFill
            style={{
              pointerEvents: "none",
              background:
                "repeating-linear-gradient(180deg, rgba(255,255,255,0.06) 0 2px, transparent 2px 7px)",
              transform: `translateY(${(p * 620) % 7}px)`,
            }}
          />
        ) : null}
      </AbsoluteFill>
    );
  },
});

/** 纵深推移：旧画面推近、后段快速淡出，让位给新画面 */
export const dollyThrough = (): PP => ({
  props: {},
  component: ({ children, presentationProgress: p, presentationDirection: d }) => {
    const exiting = d === "exiting";
    return (
      <AbsoluteFill>
        <AbsoluteFill
          style={
            exiting
              ? {
                  transform: `scale(${1 + clamp01(p) * 0.09})`,
                  opacity: 1 - interpolate(p, [0.45, 0.95], [0, 1], {
                    extrapolateLeft: "clamp",
                    extrapolateRight: "clamp",
                  }),
                }
              : {}
          }
        >
          {children}
        </AbsoluteFill>
      </AbsoluteFill>
    );
  },
});

/** 转场音效选型（轻音效原则） */
export const transitionSound = (kind: string): { src: string; volume: number } => {
  switch (kind) {
    case "terminal":
      return { src: "tick", volume: 0.14 };
    case "glitch":
      return { src: "slash", volume: 0.14 };
    default:
      return { src: "whoosh", volume: 0.13 };
  }
};
