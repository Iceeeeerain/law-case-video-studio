---
name: law-case-video-studio
description: 用 Remotion 制作数据驱动的刑法/法律案例课堂讲解视频：TTS 配音驱动节奏、逐词卡点、文档场景动效、现场重演舞台、课堂讲稿 DOCX。用户要做法律案例视频、案例讲解片、法条动画、课堂 pre 视频，或把案例分析稿做成视频时使用。
---

# 法律案例视频工作台（Remotion）

把一组案例数据、一份讲解词，做成一部带配音、字幕、动效和课堂讲稿的案例讲解片。本项目的参考成片是《非法获取计算机信息系统数据罪》三案（检例第 36 号 / 第 68 号 / 沪静检 2025），21 幕、约 11 分 49 秒、1920×1080 / 30fps。

## 什么时候用

- 用户要做刑法/民法/行政法案例讲解视频、课堂 pre、案例研讨片；
- 用户已经有案例分析文字稿，想做成"配音 + 字幕 + 动效"的视频；
- 用户要改现有案例视频的案例、讲解词、配色、镜头或节奏；
- 用户要把视频配套的详细讲稿排成 Word/PDF。

## 先读什么

1. `references/architecture.md`：21 幕结构、配音驱动、转场、BGM 闪避、字幕安全区；
2. `references/data-schema.md`：`src/cases/art285.ts` 的字段、节拍锚点、换案例方法；
3. `references/voice-pipeline.md`：BreezeTTS 服务、`gen-vo` 对齐、多音字/读音修正；
4. `references/visual-system.md`：v21 动效系统（氛围层、逐字标题、靶环、要件轨、判决印、卡拉OK字幕）；
5. `references/classroom-script.md`：51 页讲稿的 DOCX 生成、静态目录、两遍页码；
6. `references/gotchas.md`：已踩过的坑（运镜、padding、SVG/HTML、组件叠压等）。

## 工作流

### 1. 改内容（数据层）

- 案例事实、时间线、争点、要件、罪名辨析、判决、对照、结论：`src/cases/art285.ts`；
- 每幕讲解词：`src/vo/vo-lines.json`（`text` 用于字幕/对齐；可选 `tts` 用于强制读音，见下）；
- 案例切换：复制 `art285Case` 的结构，换 `meta/chains/focusList/elementsList/charges/verdicts/compare/conclusion/outro`；`src/Root.tsx` 的 `defaultProps` 指向新数据。

### 2. 配音与对齐

```bash
# 单幕/多幕重录（BreezeTTS server，端口 8177）
node scripts/gen-vo-server.mjs --only s01,c3d --seed 11

# 只重对齐（读 public/vo 现有 wav，输出 vo-sync/vo-units/vo-durations）
node scripts/gen-vo.mjs --no-synth
```

- 配音是**整段一次合成**，不要逐句合成；逐句会让句间韵律断裂。
- 对齐是**逗号级单元**：`vo-units.json` 给 `sync.kw("关键词")` 用；字幕用 `vo-sync.json`。
- 改文案后必须重跑 `gen-vo.mjs --no-synth`，否则节拍和字幕会漂。
- 多音字/读音修正：在 `vo-lines.json` 给该行加 `tts` 字段，用同音字强制读音（如"择一众处断"读 zhòng、"刑法克度"读 kè），`text` 仍写字幕要显示的字；**同音字与显示字必须等字数**，否则单元对齐会错位。

### 3. 预览与渲染

```bash
npm run dev
npx tsc --noEmit
npx remotion render CaseAnalysis out/case-demo-v22.mp4 --concurrency=10
```

- 渲染前确认 `public/avatar.jpg`、`public/lulu.gif`、`public/bgm/clair_de_lune.mp3`、`public/audio/*.wav`、`public/vo/*.wav` 存在。
- 渲染后压 web 版（本机 ffmpeg 3.0.1）：
  ```bash
  ffmpeg -y -i out/case-demo-v22.mp4 -c:v libx264 -preset slow -crf 27 \
    -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart out/case-demo-v22-web.mp4
  ```

### 4. 课堂讲稿（可选）

- 源 Markdown：`docs/非法获取计算机信息系统数据罪_三案七步法分析讲稿.md`（约 3.4 万字，含 10 分钟速用稿、20 问答辩库、暂停点）；
- 生成 DOCX：`zcode-python scripts/build-script-docx.py <md> <docx> [toc-map.json]`；
- 两遍目录：先不带 map 生成 → 转 PDF → `scripts/toc-pages.py` 反查页码 → 带 map 再生成 → 转 PDF；
- 详见 `references/classroom-script.md`。

## 设计纪律（必须遵守）

1. **运镜只用于案情三幕**（Gate/Pipeline/Flood 或其嵌入舞台）；找争点、要件、辨罪名、结论等文档场景固定机位。
2. **屏幕是课堂认知状态，不是答案板**：案情阶段不出现"越界即侵入"等法律结论；要件对照不出现判决结果；结论只在"写结论"幕。
3. **屏幕文字用关键词**，完整句子交给配音和字幕条；案情幕例外（事实句要完整）。
4. **字幕安全区**底部 150px；场景内容不要压到字幕条。
5. **确定性**：所有动画用 frame/fps 计算，不用 Math.random；粒子用 `hash(i, salt)`。
6. **改完必须 `npx tsc --noEmit`**；渲染前抽 8–12 帧 still 验收版式。

## 目录

```
src/cases/art285.ts        案例数据（事实、争点、要件、罪名、判决、对照、结论）
src/vo/                    讲解词、句级/单元级对齐、时长
src/lib/                   动画语汇、配音同步、运镜、音效
src/components/fx/         氛围层、粒子、扫光、冲击波、逐字标题、靶环、推进线、扫描
src/components/legal/      21 幕组件（Opening/Statute/Positioning/CaseStory/Focus/
                           Elements/Charge/CaseVerdict/Compare/Conclusion/Outro…）
src/videos/CaseAnalysis.tsx 分镜表、转场、BGM 闪避、字幕条、StepRail
scripts/                   配音、对齐、DOCX、A/B、统计
docs/                      讲稿 Markdown + DOCX/PDF
public/                    BGM、SFX、VO、头像、片尾 GIF（个人/版权素材见 .gitignore）
```

## 素材与授权

- `public/avatar.jpg`、`public/lulu.gif` 是个人/网络素材，仓库默认不提交；运行前自行放入；
- `public/vo/` 为 TTS 生成音频，仓库默认不提交；用 `gen-vo-server.mjs` 重新生成；
- BGM 使用德彪西《月光》（public domain 作曲）；具体录音的授权请自行确认；
- 案例文本来自公开指导性案例、司法解释与公开报道；课堂使用注明来源，不构成法律意见。
