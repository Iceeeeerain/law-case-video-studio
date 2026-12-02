/**
 * 人物出场条（Lower Third）
 * ---------------------------------------------
 * 改编自社区开源模板 reactvideoeditor/remotion-templates
 * （templates/lower-third.tsx，MIT License）：
 * https://github.com/reactvideoeditor/remotion-templates
 * 适配点：支持 delay 同步父级入场、嵌入任意相对定位容器、
 * 中文字号/字重与全片主题统一。
 */
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

export const LowerThird: React.FC<{
  name: string;
  role: string;
  accent: string;
  delay?: number;
  nameSize?: number;
  roleSize?: number;
}> = ({ name, role, accent, delay = 0, nameSize = 34, roleSize = 19 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fr = (d: number) => Math.max(0, frame - delay - d);

  const barSlide = spring({
    frame: fr(0),
    fps,
    from: -320,
    to: 0,
    durationInFrames: 25,
    config: { damping: 15, mass: 0.6 },
  });
  const text = spring({ frame: fr(10), fps, from: 0, to: 1, durationInFrames: 20 });

  return (
    <div style={{ position: "absolute", left: 10, right: 10, bottom: 12 }}>
      <div
        style={{
          width: 96,
          height: 3,
          background: `linear-gradient(90deg, ${accent}, transparent)`,
          borderRadius: 2,
          marginBottom: 6,
          transform: `translateX(${barSlide}px)`,
        }}
      />
      <div style={{ display: "flex", transform: `translateX(${barSlide * 0.55}px)` }}>
        <div style={{ width: 5, background: accent, borderRadius: "3px 0 0 3px" }} />
        <div
          style={{
            background: "rgba(5,10,20,0.72)",
            padding: "13px 24px",
            borderRadius: "0 4px 4px 0",
            flex: 1,
          }}
        >
          <div style={{ color: "#FFFFFF", fontSize: nameSize, fontWeight: 700, opacity: text, letterSpacing: 3 }}>
            {name}
          </div>
          <div style={{ color: "rgba(255,255,255,0.62)", fontSize: roleSize, opacity: text, marginTop: 4, letterSpacing: 1.5 }}>
            {role}
          </div>
        </div>
      </div>
    </div>
  );
};
