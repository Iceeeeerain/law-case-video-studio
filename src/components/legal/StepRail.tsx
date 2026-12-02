import React from "react";
import { useCurrentFrame } from "remotion";
import { C } from "../../theme";
import { fadeIn } from "../../lib/anim";

/**
 * 七步法迷你轨道（右上角）：不念"第一步第二步"的口诀，
 * 但让每一幕对应的分析步骤在画面上可见——框架始终在场。
 */
export const StepRail: React.FC<{
  steps: string[];
  active: number[];
  tone?: string;
}> = ({ steps, active, tone = C.gold }) => {
  const frame = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        right: 96,
        top: 126,
        display: "flex",
        alignItems: "center",
        gap: 12,
        ...fadeIn(frame, 8, 14),
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        {steps.map((_, i) => (
          <React.Fragment key={i}>
            {i > 0 ? (
              <div
                style={{
                  width: 24,
                  height: 2,
                  background: active.includes(i) ? tone : C.line,
                }}
              />
            ) : null}
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: active.includes(i) ? tone : "transparent",
                border: `2px solid ${active.includes(i) ? tone : C.sub}`,
                boxShadow: active.includes(i) ? `0 0 10px ${tone}66` : "none",
              }}
            />
          </React.Fragment>
        ))}
      </div>
      <span style={{ fontSize: 17, color: tone, letterSpacing: 2, whiteSpace: "nowrap" }}>
        {active.map((i) => steps[i]).join(" · ")}
      </span>
    </div>
  );
};
