/**
 * 分镜组装层 v8 · 七步法完整程序版（22 幕，约 12 分钟）：
 * 结构 = 片头 → 法条 → 罪名定位 → 七步法总览
 *   → 三案例 × {看事实 → 找争点 → 列要件 → 辨罪名·竞合 → 写结论·复盘}
 *   → 三案对照 → 课堂结论 → 片尾。
 * 每幕时长 = 配音 + 阅读停留；元素入场由场景内 useVoSync 锚到句子。
 * 每幕右上角 StepRail 标注当前所处步骤（框架在场，不念口诀）。
 */
import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { BGM, SFX } from "../lib/audio";
import { C, F } from "../theme";
import { GrainOverlay } from "../components/fx";
import { CaptionBar } from "../components/legal/CaptionBar";
import { StepRail } from "../components/legal/StepRail";
import { terminalWipe, irisReveal, glitchCut, dollyThrough, transitionSound } from "../transitions";
import voLines from "../vo/vo-lines.json";
import voDurations from "../vo/vo-durations.json";
import voSyncJson from "../vo/vo-sync.json";
import voUnitsJson from "../vo/vo-units.json";
import type { CaseData, SceneProps } from "../types";
import { OpeningScene } from "../components/legal/OpeningScene";
import { StatuteScene } from "../components/legal/StatuteScene";
import { PositioningScene } from "../components/legal/PositioningScene";
import { GateScene } from "../components/legal/GateScene";
import { PipelineScene } from "../components/legal/PipelineScene";
import { FloodScene } from "../components/legal/FloodScene";
import { FocusScene } from "../components/legal/FocusScene";
import { ElementsScene } from "../components/legal/ElementsScene";
import { ChargeScene } from "../components/legal/ChargeScene";
import { CaseVerdictScene } from "../components/legal/CaseVerdictScene";
import { CaseStoryScene } from "../components/legal/CaseStoryScene";
import { CompareScene } from "../components/legal/CompareScene";
import { ConclusionScene } from "../components/legal/ConclusionScene";
import { OutroScene } from "../components/legal/OutroScene";

export const TRANSITION_FRAMES = 16;
const FPS = 30;

type TrDef = { kind: "terminal" } | { kind: "iris"; focus?: string } | { kind: "glitch" } | { kind: "dolly" };

type SceneDef = {
  id: string;
  label: string;
  tr: TrDef;
  hold: number;
  /** 开场呼吸留白（帧）：该幕内容整体延后入场 */
  lead?: number;
  rail?: number[];
  render: React.FC<SceneProps>;
};

const SCENES: SceneDef[] = [
  { id: "s01", label: "开场", tr: { kind: "terminal" }, hold: 2.5, lead: 45, render: (p) => <OpeningScene {...p} /> },
  { id: "s02", label: "法条", tr: { kind: "iris", focus: "50% 55%" }, hold: 4, render: (p) => <StatuteScene {...p} /> },
  { id: "s02b", label: "定位", tr: { kind: "dolly" }, hold: 3, render: (p) => <PositioningScene {...p} /> },

  { id: "c1a", label: "看事实①", tr: { kind: "iris", focus: "50% 62%" }, hold: 4.5, rail: [0], render: (p) => <CaseStoryScene {...p} data={p.caseData.chains![0]} Stage={GateScene} /> },
  { id: "c1b", label: "找争点①", tr: { kind: "dolly" }, hold: 3.5, rail: [1], render: (p) => <FocusScene {...p} data={p.caseData.focusList![0]} /> },
  { id: "c1c", label: "列要件①", tr: { kind: "glitch" }, hold: 4, rail: [2], render: (p) => <ElementsScene {...p} data={p.caseData.elementsList![0]} /> },
  { id: "c1d", label: "辨罪名①", tr: { kind: "dolly" }, hold: 3.5, rail: [3, 4], render: (p) => <ChargeScene {...p} data={p.caseData.charges![0]} /> },
  { id: "c1e", label: "结论①", tr: { kind: "iris", focus: "50% 45%" }, hold: 4, rail: [5, 6], render: (p) => <CaseVerdictScene {...p} data={p.caseData.verdicts![0]} /> },

  { id: "c2a", label: "看事实②", tr: { kind: "dolly" }, hold: 4.5, rail: [0], render: (p) => <CaseStoryScene {...p} data={p.caseData.chains![1]} Stage={PipelineScene} /> },
  { id: "c2b", label: "找争点②", tr: { kind: "iris", focus: "50% 45%" }, hold: 3.5, rail: [1], render: (p) => <FocusScene {...p} data={p.caseData.focusList![1]} /> },
  { id: "c2c", label: "列要件②", tr: { kind: "glitch" }, hold: 4, rail: [2], render: (p) => <ElementsScene {...p} data={p.caseData.elementsList![1]} /> },
  { id: "c2d", label: "辨罪名②", tr: { kind: "dolly" }, hold: 3.5, rail: [3, 4], render: (p) => <ChargeScene {...p} data={p.caseData.charges![1]} /> },
  { id: "c2e", label: "结论②", tr: { kind: "iris", focus: "50% 45%" }, hold: 4, rail: [5, 6], render: (p) => <CaseVerdictScene {...p} data={p.caseData.verdicts![1]} /> },

  { id: "c3a", label: "看事实③", tr: { kind: "dolly" }, hold: 4.5, rail: [0], render: (p) => <CaseStoryScene {...p} data={p.caseData.chains![2]} Stage={FloodScene} /> },
  { id: "c3b", label: "找争点③", tr: { kind: "iris", focus: "50% 45%" }, hold: 3.5, rail: [1], render: (p) => <FocusScene {...p} data={p.caseData.focusList![2]} /> },
  { id: "c3c", label: "列要件③", tr: { kind: "glitch" }, hold: 4, rail: [2], render: (p) => <ElementsScene {...p} data={p.caseData.elementsList![2]} /> },
  { id: "c3d", label: "辨罪名③", tr: { kind: "dolly" }, hold: 3.5, rail: [3, 4], render: (p) => <ChargeScene {...p} data={p.caseData.charges![2]} /> },
  { id: "c3e", label: "结论③", tr: { kind: "iris", focus: "50% 45%" }, hold: 4, rail: [5, 6], render: (p) => <CaseVerdictScene {...p} data={p.caseData.verdicts![2]} /> },

  { id: "s10", label: "对照", tr: { kind: "dolly" }, hold: 4, render: (p) => <CompareScene {...p} /> },
  { id: "s11", label: "结论", tr: { kind: "dolly" }, hold: 3.5, render: (p) => <ConclusionScene {...p} /> },
  { id: "s13", label: "片尾", tr: { kind: "iris", focus: "50% 50%" }, hold: 5, render: (p) => <OutroScene {...p} /> },
];

const voText = (id: string) => voLines.find((l) => l.id === id)?.text ?? "";
const voSyncJ = voSyncJson as Record<string, { starts: number[]; ends: number[] }>;
const voUnitsJ = voUnitsJson as Record<string, { starts: number[] }>;
const voDur = (id: string) => (voDurations as Record<string, number>)[id] ?? 8;
const voOf = (id: string) => ({
  text: voText(id),
  dur: voDur(id),
  starts: (voSyncJ[id]?.starts ?? []).map((x) => x * FPS),
  ends: (voSyncJ[id]?.ends ?? []).map((x) => x * FPS),
  unitStarts: (voUnitsJ[id]?.starts ?? []).map((x) => x * FPS),
});
const durOf = (s: SceneDef) => Math.max(150, Math.ceil((voDur(s.id) + s.hold) * FPS)) + (s.lead ?? 0);

/** 全片总帧数 = Σ幕长 - Σ转场重叠 */
export const TOTAL_FRAMES =
  SCENES.reduce((acc, s) => acc + durOf(s), 0) - (SCENES.length - 1) * TRANSITION_FRAMES;

export const SCENE_STARTS: number[] = SCENES.map((_, i) =>
  SCENES.slice(0, i).reduce((acc, s) => acc + durOf(s), 0) - i * TRANSITION_FRAMES
);

/** BGM 自动闪避：配音段压低到 42%，句间停留段回升——人声永远在最前面 */
const VO_WINDOWS: [number, number][] = SCENES.map((s, i) => {
  const a = SCENE_STARTS[i] + (s.lead ?? 0);
  return [a, a + voDur(s.id) * FPS];
});
const DUCK_KF: number[] = [0];
const DUCK_KV: number[] = [1];
VO_WINDOWS.forEach(([a, b]) => {
  DUCK_KF.push(a - 12, a, b, b + 12);
  DUCK_KV.push(1, 0.42, 0.42, 1);
});
const bgmVolume = (f: number) => {
  const base = interpolate(f, [0, 50, TOTAL_FRAMES - 160, TOTAL_FRAMES - 10], [0, 0.16, 0.16, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const duck = interpolate(f, DUCK_KF, DUCK_KV, { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return base * duck;
};

const presentation = (tr: TrDef) =>
  tr.kind === "terminal"
    ? terminalWipe()
    : tr.kind === "glitch"
      ? glitchCut()
      : tr.kind === "dolly"
        ? dollyThrough()
        : irisReveal(tr.focus ?? "50% 50%");

export const CaseAnalysisVideo: React.FC<{ caseData: CaseData }> = ({ caseData }) => {
  const frame = useCurrentFrame();
  const children: React.ReactNode[] = [];
  SCENES.forEach((s, i) => {
    const lead = s.lead ?? 0;
    children.push(
      <TransitionSeries.Sequence key={`scene-${i}`} durationInFrames={durOf(s)}>
        <AbsoluteFill>
          {/* 开场呼吸：留白期中央课程字样淡入淡出，交给开场幕 */}
          {i === 0 && lead ? (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
                pointerEvents: "none",
                opacity: interpolate(frame, [8, 24, 36, 47], [0, 0.9, 0.9, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
              }}
            >
              <div style={{ fontSize: 32, fontWeight: 700, color: C.gold, letterSpacing: 18, paddingLeft: 18 }}>刑法案例课堂</div>
              <div style={{ fontFamily: F.eng, fontSize: 15, color: "rgba(239,237,229,0.42)", letterSpacing: 7, paddingLeft: 7 }}>CRIMINAL LAW CASE LAB</div>
            </div>
          ) : null}
          <Sequence from={lead} durationInFrames={durOf(s) - lead}>
            <s.render
              caseData={caseData}
              shell={{ index: i + 1, total: SCENES.length, label: s.label, dur: durOf(s) - lead, course: caseData.meta.course }}
              vo={voOf(s.id)}
            />
            {s.rail ? <StepRail steps={caseData.method!.steps} active={s.rail} /> : null}
            <CaptionBar vo={voOf(s.id)} />
            <Audio src={staticFile(`vo/${s.id}.wav`)} />
          </Sequence>
        </AbsoluteFill>
      </TransitionSeries.Sequence>
    );
    if (i < SCENES.length - 1) {
      children.push(
        <TransitionSeries.Transition
          key={`tr-${i}`}
          presentation={presentation(s.tr)}
          timing={linearTiming({ durationInFrames: TRANSITION_FRAMES })}
        />
      );
    }
  });

  return (
    <AbsoluteFill style={{ background: "#05060B" }}>
      {/* 月光 BGM：循环 · 自动闪避（配音段压低）· 首尾淡入淡出 */}
      <Audio src={BGM} loop volume={bgmVolume} />
      {/* 转场轻音效 */}
      {SCENE_STARTS.slice(1).map((start, i) => {
        const snd = transitionSound(SCENES[i + 1].tr.kind);
        return (
          <Sequence key={`ts-${i}`} from={start - 8} durationInFrames={40}>
            <Audio src={SFX[snd.src as keyof typeof SFX]} volume={snd.volume} />
          </Sequence>
        );
      })}

      <TransitionSeries>{children}</TransitionSeries>
      <GrainOverlay />
    </AbsoluteFill>
  );
};
