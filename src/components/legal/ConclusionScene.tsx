import React from "react";
import { Audio, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { C } from "../../theme";
import { breathe, pop, rise, tiltIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { Particles, SpeechLine } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { SceneProps } from "../../types";

/**
 * 分镜 11 · 课堂结论：三句金句随配音逐条落定，每条轻轻一敲。
 */
import { useVoSync } from "../../lib/sync";
export const ConclusionScene: React.FC<SceneProps> = ({ caseData, shell, vo }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const con = caseData.conclusion!;
  const sync = useVoSync(vo);
  const windows = [sync.start(1), sync.start(2), sync.start(3)];
  const heads = ["授权", "技术中立", "体系区分"];

  return (
    <SceneShell shell={shell}>
      {windows.map((w, i) => (
        <Sequence key={i} from={Math.round(w + 6)}>
          <Audio src={SFX.thud} volume={0.14} />
        </Sequence>
      ))}
      <Particles count={22} seed={17} />

      <div style={{ height: "100%", display: "flex", flexDirection: "column", gap: 30, paddingTop: 10 }}>
        <SectionHeader title={con.title} sub="三句话，带走本讲" />
        {con.points.map((pt, i) => {
          const a0 = Math.round(windows[i]);
          const st = tiltIn(frame, fps, a0, 26);
          const tone = [C.gold, C.blue, C.amber][i];
          const active = frame >= a0 && frame < (i < con.points.length - 1 ? windows[i + 1] : sync.speechEnd);
          return (
            <div
              key={i}
              style={{
                ...st,
                position: "relative",
                overflow: "hidden",
                display: "flex",
                gap: 30,
                alignItems: "flex-start",
                background: C.card,
                border: `1px solid ${active ? `${tone}66` : C.line}`,
                borderLeft: `5px solid ${tone}`,
                borderRadius: 18,
                padding: "28px 40px 32px",
                boxShadow: active ? `0 0 ${(24 + breathe(frame, 78) * 12).toFixed(1)}px ${tone}1A` : "none",
              }}
            >
              <div style={{ fontFamily: "'Segoe UI',sans-serif", fontSize: 46, fontWeight: 900, color: tone, minWidth: 76, textAlign: "center", ...pop(frame, fps, a0, 0.5), opacity: 0.9 }}>
                {String(i + 1).padStart(2, "0")}
              </div>
              <div style={{ fontSize: 28.5, lineHeight: 1.85 }}>
                <b style={{ color: tone, marginRight: 10 }}>{heads[i]}</b>
                {pt.slice(pt.indexOf("，") + 1)}
              </div>
              {active ? (
                <SpeechLine
                  from={a0}
                  to={Math.round(i < con.points.length - 1 ? windows[i + 1] : sync.speechEnd)}
                  color={tone}
                />
              ) : null}
            </div>
          );
        })}
        <div style={{ textAlign: "center", ...rise(frame, fps, Math.round(sync.end(3) + 8), 18) }}>
          <span style={{ fontSize: 20, color: C.sub, fontFamily: "'Consolas','Microsoft YaHei',monospace", letterSpacing: 1 }}>
            {con.law}
          </span>
        </div>
      </div>
    </SceneShell>
  );
};
