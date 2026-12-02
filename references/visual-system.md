# 动效系统 2.0（v21）

设计原则：**不重排版式、不改讲解节奏，只加"持续运动 + 纵深 + 节拍"**。文档场景仍然固定机位。

## 全局氛围层（SceneShell）

`Atmosphere` 替代静态渐变：
- 三团冷暖光（金/蓝/朱）缓慢漂移；
- 90px 网格平移（背景位置随 frame 变化）；
- 暗角呼吸；
- 两道光柱轻摆；
- 每幕开场 `LightSweep` 斜向扫光 + 低密度 `Particles`。

`SectionHeader`：
- 金条 `scaleY(0→1)`；
- 标题 `Kinetic` 逐字浮起（轻微景深模糊）；
- 标题下金线生长；
- 副标题延迟淡入。

底部进度条：渐变 + 流光 + 金色外发光。

## 基元（lib/anim.ts）

- `tiltIn(frame,fps,delay,dist)`：perspective + rotateX 8° 的"纸片落桌"入场；
- `shakeAt(frame,at,amp,dur)`：确定性正弦衰减震屏，用于盖章/落判；
- `prog(frame,from,to)`：0–1 连续进度（推进线）；
- `breathe(frame,period,phase)`：呼吸脉冲（高亮卡片/图标）；
- `countUp`、`rise`、`pop`、`slideX`、`lightUp`、`stampIn`、`floatY`。

## fx 组件

| 组件 | 用途 |
| --- | --- |
| `Atmosphere` | 全局漂移光团/网格/暗角/光柱 |
| `Kinetic` | 逐字浮起标题 |
| `TargetReticle` | 旋转靶环 + 命中扩环（找争点） |
| `SpeechLine` | 当前卡片底部随配音推进的金色线 |
| `StageScan` | 现场重演视口：扫描带/扫描线/四角框/边缘渐隐 |
| `LightSweep` | 每幕开场斜向扫光 |
| `flashGlow` | 一次性金色 boxShadow 脉冲 |
| `Shockwave` | 扩散环（判决/卡点） |
| `ImpactFlash` | 白/金径向闪光（片头 DENIED） |
| `InkSplatter` | 落印墨点 |
| `SpeedLines` | 速度线 |
| `Particles` | 确定性尘埃（hash） |
| `GrainOverlay` | 胶片颗粒 + 暗角 |

## 各幕语义

- **Opening**：终端打字、DENIED、285 水印、标题逐字；
- **Statute**：纸纹、四角花饰、红色"刑"字落印、四要素徽标；
- **Positioning**：三款家谱线描、雷达环、主干下行光点、目标款呼吸描边；
- **Focus**：靶环 + 卡片 tiltIn + 当前靶牌推进线；
- **Elements**：标题下"要件进度 ● ● ● ○ n/4"轨、行 tiltIn、证据图标 `draw=prog` 描边自绘、✓ 盖章、当前行推进线；
- **Charge**：排除块红色斜划（正文 76% 高度，不要压在标题线上）+ ✕ 章；块 tiltIn；当前块推进线；
- **Verdict**：判决书卡（纸纹/内框/斜向高光）、"判"字红印 + 震屏、复盘卡 tiltIn、指导核心落印 + Shockwave；
- **CaseStory**：左卡 tiltIn、当前卡推进线、StageScan 视口；
- **Compare**：小车 + 彗星拖尾、站点点亮、卡点 Shockwave、合流条流光；
- **Conclusion**：卡片 tiltIn、编号 pop、当前卡推进线；
- **Outro**：散景光斑、作者卡、水豚 GIF（`@remotion/gif`）。

## 字幕条（v4 卡拉OK）

- 当前句按 `vo.unitStarts` 拆成单元；
- 已念过的压暗（0.48 白），正在念的金色 + 光晕，未念的常亮；
- 句底进度线；
- 下一句预显。

## 设计禁忌

1. 文档场景不要推拉镜头；只用高亮、描边、推进线。
2. 案情阶段不要出现法律结论；屏幕是"当前认知状态"。
3. 屏幕文字用关键词；完整句交给字幕。
4. 一个场景内不要同时出现两个"进度轨"（Elements 的轨放标题下方左侧，避开右上 StepRail）。
5. 大段发光/模糊不要盖住正文；氛围层透明度控制在 0.1 以下。
6. 所有动画确定性：`Math.sin(frame/...)`、`hash(i,salt)`，禁止 `Math.random()`。
