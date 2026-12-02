# 架构：配音驱动的 21 幕讲解片

## 一句话

`案例数据 + 讲解词` → `TTS 整段配音` → `单元级对齐` → `每幕时长由配音决定` → `场景元素用 sync.kw() 卡点` → `Remotion 渲染`。

## 分镜表（21 幕）

| id | 幕 | 组件 | 说明 |
| --- | --- | --- | --- |
| s01 | 开场 | OpeningScene | 终端开机、285 水印、标题逐字；`lead=45` 帧冷启动 |
| s02 | 法条 | StatuteScene | 285 条二款、纸纹/四角花饰/红章、四要素徽标 |
| s02b | 定位 | PositioningScene | 285 条三款家谱、雷达环、主干光点 |
| c1a | 看事实① | CaseStoryScene + GateScene | 左事实卡 + 右授权之门重演 |
| c1b | 找争点① | FocusScene | 靶环、三个争点 |
| c1c | 列要件① | ElementsScene | 四要件、证据图标、进度轨 |
| c1d | 辨罪名① | ChargeScene | 排除 + 区分 + 竞合；排除块红划/✕ |
| c1e | 结论① | CaseVerdictScene | 判决书卡、判字红印、复盘卡 |
| c2a-c2e | 案例二 | 同上 + PipelineScene | 撞库流水线重演 |
| c3a-c3e | 案例三 | 同上 + FloodScene | 爬虫泄洪重演 |
| s10 | 三案对照 | CompareScene | 三条轨道、彗星拖尾、卡点冲击环 |
| s11 | 课堂结论 | ConclusionScene | 三句话、推进线 |
| s13 | 片尾 | OutroScene | 感谢、作者卡、GitHub 文字、水豚 GIF |

## 时长计算

`src/videos/CaseAnalysis.tsx`：

```ts
durOf(s) = max(150, ceil((voDur(s.id) + s.hold) * 30)) + (s.lead ?? 0)
TOTAL_FRAMES = Σ durOf - (SCENES.length - 1) * 16
```

- `voDur` 来自 `vo-durations.json`（实测 wav 时长）；
- `hold` 是配音后的阅读停留（2.5–5s）；
- `lead` 只给 s01（45 帧冷启动）；
- 转场 16 帧重叠，所以总帧数要减去重叠。

**改任何配音时长，总帧数和后续所有幕起点都会变**；不要手写时间码，全部由 `SCENE_STARTS` 算。

## 转场

`src/transitions.tsx`：`terminalWipe` / `irisReveal` / `glitchCut` / `dollyThrough`，每个转场配 `transitionSound()` 轻音效。转场选择按叙事语义（开场终端、法条 iris、要件 glitch、案例 dolly）。

## BGM 自动闪避

`VO_WINDOWS = [幕起点+lead, 幕起点+lead+voDur]`；`DUCK_KF/DUCK_KV` 在配音段把 BGM 压到 0.42，句间回升；base 0.16，首尾淡入淡出。

## 字幕条（卡拉OK）

`CaptionBar` 用 `vo-sync.json` 的句级 starts/ends + `vo.unitStarts` 的单元级时间：
- 当前句拆回计时单元；
- 已念过的单元压暗、正在念的金色、未念的常亮；
- 句底一条进度线；
- 下一句预显（渐弱）。

## StepRail

右上角七步法迷你轨道：`s.rail` 指定当前亮哪几步；框架在场，但不念口诀。注意它占据右上 126px 高度，场景自己的进度条不要放在同一行（Elements 的"要件进度"轨因此放在标题下方左侧）。

## 组合幕（CaseStoryScene）

`Stage` prop 传入 Gate/Pipeline/Flood 时：
- 左列 640px 事件卡（tiltIn 入场、当前卡推进线、数额 chip countUp）；
- 右侧 1066×600 视口，把 1920×1080 舞台 `scale(0.5552)` 嵌入；
- `bare` 模式跳过 SceneShell/标题卡，保留舞台 + 音效 + HUD；
- 视口覆盖 `StageScan`：扫描带、扫描线、四角框、**边缘渐隐**（镜头推近时被裁的标注柔和消失）。

## 关键文件

- `src/videos/CaseAnalysis.tsx`：分镜表、时长、转场、BGM、字幕、StepRail；
- `src/lib/sync.ts`：`splitDisplay` / `splitUnits` / `useVoSync.kw()`；
- `src/lib/anim.ts`：EASE、countUp、rise/pop/slideX/lightUp/stampIn/tiltIn/shakeAt/prog/breathe；
- `src/components/fx/index.tsx`：Atmosphere、Particles、LightSweep、flashGlow、Shockwave、ImpactFlash、SpeedLines、InkSplatter、KenBurns、SweepText、Kinetic、TargetReticle、SpeechLine、StageScan、GrainOverlay；
- `src/components/legal/SceneShell.tsx`：背景/页眉/进度条/角标/免责水印。
