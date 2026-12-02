import { useCurrentFrame } from "remotion";

/**
 * 镜头震动：在冲击帧列表处产生衰减抖动。
 * impacts: [{ frame: 冲击帧, amp: 像素幅度 }]
 * 返回 transform 字符串，叠到任意容器上。
 */
export const useShake = (impacts: { frame: number; amp: number }[]) => {
  const f = useCurrentFrame();
  let dx = 0;
  let dy = 0;
  for (const im of impacts) {
    const d = f - im.frame;
    if (d >= 0 && d < 14) {
      const decay = 1 - d / 14;
      dx += Math.sin(d * 2.3 + im.frame) * im.amp * decay;
      dy += Math.cos(d * 1.9) * im.amp * decay * 0.6;
    }
  }
  return `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px)`;
};
