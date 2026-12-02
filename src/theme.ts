/**
 * 视觉主题：法庭深蓝 + 鎏金点缀，控红辩蓝。
 * 字体全部使用 Windows 系统自带中文字体，离线渲染不依赖网络字体。
 */
import type { Tone } from "./types";

export const C = {
  bg0: "#05060B",
  bg1: "#0B0E15",
  ink: "#EFEDE5",
  sub: "#9AA6BC",
  faint: "rgba(255,255,255,0.3)",
  gold: "#E8BC5E",
  goldSoft: "rgba(232,188,94,0.13)",
  goldLine: "rgba(232,188,94,0.4)",
  red: "#E8634F",
  redSoft: "rgba(232,99,79,0.13)",
  blue: "#64A0F0",
  blueSoft: "rgba(100,160,240,0.13)",
  green: "#5FC185",
  greenSoft: "rgba(95,193,133,0.14)",
  amber: "#E8A855",
  amberSoft: "rgba(232,168,85,0.12)",
  card: "rgba(255,255,255,0.04)",
  cardStrong: "rgba(255,255,255,0.07)",
  line: "rgba(255,255,255,0.09)",
} as const;

export const F = {
  sans: "'Microsoft YaHei','PingFang SC','Noto Sans SC','Segoe UI',sans-serif",
  kai: "'KaiTi','STKaiti','FZKaiTi','SimSun',serif",
  song: "'SimSun','NSimSun','Noto Serif SC',serif",
  eng: "'Segoe UI',Arial,sans-serif",
} as const;

export const toneColor: Record<Tone, { main: string; soft: string }> = {
  gold: { main: C.gold, soft: C.goldSoft },
  red: { main: C.red, soft: C.redSoft },
  blue: { main: C.blue, soft: C.blueSoft },
  green: { main: C.green, soft: C.greenSoft },
  amber: { main: C.amber, soft: C.amberSoft },
  neutral: { main: C.sub, soft: "rgba(255,255,255,0.07)" },
};
