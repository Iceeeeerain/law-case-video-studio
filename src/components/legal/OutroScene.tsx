import React from "react";
import { Audio, Img, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Gif } from "@remotion/gif";
import { C, F } from "../../theme";
import { fadeIn, floatY, pop, rise } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { Particles } from "../fx";
import { SceneShell } from "./SceneShell";
import type { SceneProps } from "../../types";

/** GitHub 图标（标准 Octocat 标志） */
const GitHubIcon: React.FC<{ size?: number; color?: string }> = ({ size = 30, color = C.ink }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill={color} aria-hidden>
    <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
  </svg>
);

/**
 * 分镜 · 片尾：下一讲预告 + 作者卡片（头像 / created by / GitHub 开源信息）。
 */
import { useVoSync } from "../../lib/sync";
export const OutroScene: React.FC<SceneProps> = ({ caseData, shell, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = caseData.outro;
  const sync = useVoSync(vo);
  const D = shell.dur;
  // 结尾只保留两句配音（GitHub 那句改为屏上文字）：
  // 作者卡片在语音结束后出现，用 5 秒停留展示；若将来恢复第三句，则仍按第三句起点。
  const a2 = sync.count > 2 ? Math.round(sync.start(2)) : Math.round(sync.speechEnd + 2);
  const creditsAt = Math.min(Math.max(a2 + 70, 0), Math.max(D - 46, 0));

  return (
    <SceneShell shell={shell}>
      <Sequence from={Math.round(D * 0.06)}>
        <Audio src={SFX.pop} volume={0.18} />
      </Sequence>
      <Particles count={30} seed={29} />

      <div
        style={{
          position: "absolute",
          right: -160,
          top: -200,
          width: 560,
          height: 560,
          borderRadius: "50%",
          border: `1px solid ${C.goldLine}`,
          opacity: 0.22,
          transform: `rotate(${frame * 0.05}deg) translateY(${floatY(frame, 8, 200)}px)`,
        }}
      />
      <div
        style={{
          position: "absolute",
          left: -220,
          bottom: -260,
          width: 640,
          height: 640,
          borderRadius: "50%",
          border: `1px solid rgba(100,160,240,0.35)`,
          opacity: 0.16,
          transform: `rotate(${-frame * 0.04}deg) translateY(${floatY(frame, 10, 230, 60)}px)`,
        }}
      />
      {/* 散景光斑（漂浮，给片尾一点空间感） */}
      {[
        { l: 120, t: 130, s: 300, c: "232,188,94" },
        { l: 1480, t: 640, s: 380, c: "100,160,240" },
        { l: 860, t: -110, s: 320, c: "232,188,94" },
      ].map((b, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: b.l,
            top: b.t,
            width: b.s,
            height: b.s,
            borderRadius: "50%",
            background: `radial-gradient(circle, rgba(${b.c},0.09) 0%, transparent 66%)`,
            transform: `translateY(${floatY(frame, 12, 210, i * 40)}px)`,
          }}
        />
      ))}

      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 0 }}>
        {/* 感谢观看（先谢大家） */}
        <div
          style={{
            ...rise(frame, fps, Math.round(sync.start(0)) + 4, 22),
            fontFamily: F.kai,
            fontSize: 66,
            fontWeight: 900,
            letterSpacing: 10,
            color: C.ink,
            textShadow: "0 8px 40px rgba(0,0,0,0.5)",
          }}
        >
          感谢大家的观看
        </div>
        <div style={{ ...fadeIn(frame, Math.round(sync.start(1)), 16), marginTop: 26, fontFamily: F.kai, fontSize: 34, color: C.gold, letterSpacing: 2, maxWidth: 1240, lineHeight: 1.6 }}>
          {o?.message}
        </div>

        {/* 作者卡片 */}
        <div style={{ ...rise(frame, fps, a2, 24), marginTop: 54, display: "flex", alignItems: "center", gap: 34 }}>
          <div
            style={{
              ...pop(frame, fps, a2 + 4, 0.6),
              width: 168,
              height: 168,
              borderRadius: "50%",
              overflow: "hidden",
              border: `4px solid ${C.gold}`,
              boxShadow: "0 0 0 6px rgba(227,180,85,0.15), 0 18px 50px rgba(0,0,0,0.5)",
            }}
          >
            <Img src={staticFile("avatar.jpg")} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: 21, color: C.sub, letterSpacing: 4, fontFamily: F.eng, ...fadeIn(frame, a2 + 10, 16) }}>
                CREATED BY
              </div>
              <div style={{ fontSize: 42, fontWeight: 900, letterSpacing: 2, marginTop: 8, ...fadeIn(frame, a2 + 12, 16) }}>
                bingzhenxiaoyu
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginTop: 18,
                  ...fadeIn(frame, a2 + 24, 16),
                }}
              >
                <GitHubIcon size={32} />
                <span style={{ fontSize: 22, color: C.sub, letterSpacing: 1 }}>
                  动画实现相关组件已开源到 GitHub · 欢迎感兴趣的同学自行获取
                </span>
              </div>
            </div>
            {/* 水豚噜噜表情包：捧花致谢（GIF 随时间轴逐帧同步） */}
            <div
              style={{
                ...pop(frame, fps, a2 + 10, 0.6),
                alignSelf: "center",
                transform: `rotate(6deg) translateY(${floatY(frame, 7, 190)}px)`,
                borderRadius: 20,
                overflow: "hidden",
                border: `3px solid ${C.goldLine}`,
                boxShadow: "0 16px 44px rgba(0,0,0,0.5)",
                flexShrink: 0,
              }}
            >
              <Gif src={staticFile("lulu.gif")} width={190} style={{ display: "block" }} />
            </div>
        </div>

        {/* 底部小字 */}
        <div style={{ ...fadeIn(frame, creditsAt, 18), marginTop: 46, fontSize: 16, color: C.faint, fontFamily: F.eng }}>
          {o?.credits}
        </div>
      </div>
    </SceneShell>
  );
};
