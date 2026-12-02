import { Easing, interpolate } from "remotion";

/**
 * 镜头分镜运动（运镜表）：
 * 给一组关键帧 { t(0-1), x, y, z }——x/y 为要推向的画面焦点（全帧坐标），
 * z 为放大倍率。帧间用统一缓动插值，返回 transform 字符串。
 * 用法：包住整幕的 SVG+HTML 舞台（同一坐标系，一起动，不错位）。
 */
export interface CamShot {
  /** 0-1，幕内时间点 */
  t: number;
  /** 焦点 x（全帧坐标，960 = 画面中心） */
  x: number;
  /** 焦点 y（540 = 中心） */
  y: number;
  /** 放大倍率（1 = 全景） */
  z: number;
}

export const cameraTransform = (frame: number, dur: number, shots: CamShot[]): string => {
  const p = Math.min(Math.max(frame / Math.max(dur, 1), 0), 1);
  const sorted = [...shots].sort((a, b) => a.t - b.t);
  let a = sorted[0];
  let b = sorted[sorted.length - 1];
  for (let i = 0; i < sorted.length - 1; i++) {
    if (p >= sorted[i].t && p <= sorted[i + 1].t) {
      a = sorted[i];
      b = sorted[i + 1];
      break;
    }
  }
  const k = interpolate(p, [a.t, b.t], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.4, 0, 0.25, 1),
  });
  const z = a.z + (b.z - a.z) * k;
  const cx = a.x + (b.x - a.x) * k;
  const cy = a.y + (b.y - a.y) * k;
  const tx = (960 - cx) * z;
  const ty = (540 - cy) * z;
  return `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${z.toFixed(4)})`;
};
