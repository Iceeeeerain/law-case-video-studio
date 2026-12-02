# 踩过的坑（改代码前先看）

## 布局 / 坐标

1. **SceneShell 有 padding 时，absolute 子元素相对 padding box（=全帧原点）定位**。写 `left:-96/top:-118` 会整体左上偏移；运镜舞台要 `left:0/top:0`，内层再补 padding。
2. **HTML `<div>` 不能写在 `<svg>` 里**：React 会渲染成未知 SVG 元素，不显示。GateScene 的"公司规定"chip 曾因此消失；chip 要放在 svg 外的 HTML 层。
3. **字幕安全区**：底部 150px 留给 CaptionBar；正文内容最低到 y=930。
4. **StepRail 占右上 126px 高度**：Elements 的"要件进度"轨不要放标题行右侧，会和七步法轨叠在一起；放下方左侧。
5. **长文本卡片**：`Elements` 的 detail 太长会撑高行，四行时可能压到字幕；detail 控制在一行 30 字内。

## 运镜

6. **运镜只属于案情三幕**（Gate/Pipeline/Flood 或 CaseStory 的嵌入舞台）。文档场景用固定机位 + 行高亮。
7. **相机 transform 只包"世界"**：SectionHeader、计数器、HUD 放在相机层外，否则标题跟着漂。
8. **运镜键不要多、焦点不要横跳**：FloodScene v2 曾因 9 键 + 世界坐标浮空标注被反馈"镜头乱偏移、文字标错位"；改成 6 键、标签贴对象带底衬。
9. **嵌入舞台的标注被裁切**：CaseStory 视口加 `StageScan` 的边缘渐隐，别让被裁的字硬切在边框上。
10. **KenBurns 必须是流内 relative 元素**；`absolute inset:0` 会逃出父级 padding。

## 配音 / 音频

11. **WAV 头长度字段可能是最大值**（BreezeTTS 流式写头）：Node 解析时长要 `Math.min(sz, buf.length-pos-8)`，不能直接用 `sz`。
12. **ffmpeg 3.0.1**：`equalizer` 没有 `t=` 参数，用 `bass/treble` 的 `width_type/width`；`apad` 用 `pad_len` 不是 `pad_dur`；没有 `loudnorm`/`deesser`。
13. **压缩 mp4 未结束前不要读文件**：`moov atom not found` 是因为文件还在写；等进程退出再 ffmpeg -i 检查。
14. **换 seed 会换音色**：同一句重录后必须试听；优先用完整上下文 + 裁剪，比短文本重录更稳。
15. **同音字替换必须等字数**：`tts` 字段与 `text` 字数不同会让单元对齐错位。
16. **gen-vo 改完必须重跑**：`vo-durations/vo-sync/vo-units` 不同步，字幕和节拍都会漂。

## 渲染 / 工程

17. **转场重叠 16 帧**：`TOTAL_FRAMES = Σ durOf - (n-1)*16`；手写总帧会差一截。
18. **s01 有 `lead=45`**：第一幕内容包在 `<Sequence from={lead}>`，时长也要加 lead。
19. **Remotion 渲染是确定性的**：不要用 `Math.random()`；粒子用 `hash(i,salt)`，否则每帧闪烁/不可复现。
20. **旧帧缓存/旧成片很占空间**：`out/` 已被 .gitignore；清理时保留当前成片，删 `out/frames*` 和旧 `case-demo-v*.mp4`。
21. **DOCX 静态目录标题不能叫"目录"**：postcheck 会要求 TOC field；改名"内容导航"即通过。
22. **DOCX 页眉不要用 `\t` 右对齐**：Header 样式自带居中/右制表位会撞车；用 1×2 无边框表格。
