# 法律案例视频工作台 · Law Case Video Studio

用 [Remotion](https://remotion.dev) 做的**数据驱动**刑法案例课堂讲解片：配音驱动节奏、逐词卡点、文档场景动效、现场重演舞台、跟读字幕，另附一份可直接打印的课堂讲稿（DOCX/PDF）。

参考成片：《非法获取计算机信息系统数据罪》三案（检例第 36 号 / 第 68 号 / 沪静检 2025），**21 幕 · 约 11 分 49 秒 · 1920×1080 / 30fps**。

> 本仓库同时是一个 ZCode Skill：看 [`SKILL.md`](./SKILL.md) 和 [`references/`](./references)。

## 它解决什么问题

- 案例课/pre 需要一段"讲得清、看得懂"的片，但不想逐帧手 K；
- 讲解词一改，字幕、元素入场、镜头、总时长全要跟着改；
- 文档场景（争点/要件/结论）容易做成"会动的 PPT"；
- 案情需要"事实 + 重演"同时在画面上。

这套工程的做法：**讲解词是唯一时间源**。配音整段合成 → 静音检测切到逗号级单元 → 每幕时长 = 配音 + 停留 → 场景元素用 `sync.kw("关键词")` 锚到"念到这个词"的帧。改词不用改代码，重跑对齐即可。

## 快速开始

```bash
npm install

# 1) 准备素材（仓库默认不提交个人/版权素材）
#    public/avatar.jpg        片尾头像
#    public/lulu.gif          片尾表情包
#    public/bgm/clair_de_lune.mp3
#    public/audio/*.wav       SFX（gen-audio.mjs 可重生）
#    public/vo/*.wav          配音（gen-vo-server.mjs 生成）

# 2) 生成配音（BreezeTTS server，端口 8177）
node scripts/gen-vo-server.mjs --only s02 --seed 11   # 按需重录某一幕
node scripts/gen-vo.mjs --no-synth

# 3) 预览 / 类型检查
npm run dev
npx tsc --noEmit

# 4) 渲染
npx remotion render CaseAnalysis out/case-demo-v22.mp4 --concurrency=10

# 5) 压 web 版
ffmpeg -y -i out/case-demo-v22.mp4 -c:v libx264 -preset slow -crf 27 \
  -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart out/case-demo-v22-web.mp4
```

## 分镜（21 幕）

```
s01 开场 → s02 法条 → s02b 定位
→ 案例一 c1a 看事实 / c1b 找争点 / c1c 列要件 / c1d 辨罪名 / c1e 结论
→ 案例二 c2a-c2e
→ 案例三 c3a-c3e
→ s10 三案对照 → s11 课堂结论 → s13 片尾
```

每幕结构：`配音 + 停留 + 转场`；转场 16 帧重叠；s01 有 45 帧冷启动。

## 工程结构

```
src/
  cases/art285.ts          案例数据（事实链/争点/要件/罪名/判决/对照/结论）
  vo/                      讲解词 + 句级/单元级对齐 + 时长
  lib/
    anim.ts                动画语汇（tiltIn/shakeAt/prog/breathe/…）
    sync.ts                字幕/关键词卡点（splitUnits + sync.kw）
    camera.ts              运镜表
    audio.ts               BGM/SFX 注册
  components/
    fx/                    氛围层/粒子/扫光/冲击波/逐字标题/靶环/推进线/扫描
    legal/                 21 幕组件 + SceneShell + CaptionBar + StepRail
  videos/CaseAnalysis.tsx  分镜表、转场、BGM 闪避、字幕、StepRail
scripts/                   配音/对齐/DOCX/A-B/统计
docs/                      讲稿 Markdown + DOCX/PDF
public/                    BGM、SFX、VO、头像、片尾 GIF
```

## 配音管线

- BreezeTTS 2（q8_0）+ `xiaoman` 声纹 + `daily_a` 指令；
- **整段一次合成**，不逐句；
- `gen-vo.mjs`：RMS 静音检测 + 逗号级单元对齐（顺序单调 + 最近邻），输出 `vo-sync.json` / `vo-units.json` / `vo-durations.json`；
- 多音字用 `vo-lines.json` 的 `tts` 字段同音字修正（等字数），字幕仍显示原字；
- 详见 [`references/voice-pipeline.md`](./references/voice-pipeline.md)。

## 动效系统 2.0

氛围层（漂移光团/平移网格/呼吸暗角）、逐字标题、3D 卡片入场、当前卡推进线、靶环、要件进度轨、排除红划、判决红印、彗星拖尾、卡拉OK字幕、现场重演扫描视口。详见 [`references/visual-system.md`](./references/visual-system.md)。

## 课堂讲稿

`docs/非法获取计算机信息系统数据罪_三案七步法分析讲稿.md`（约 3.4 万字）+ 同名 DOCX/PDF（51 页）：10 分钟速用逐字稿、三案详细分析、20 问答辩库、8 个暂停点、15 分钟精简方案、法条/司法解释/判决一览/时间线/术语附录。

生成方式见 [`references/classroom-script.md`](./references/classroom-script.md)。

## 换成你的案例

1. 改 `src/cases/art285.ts`（字段见 [`references/data-schema.md`](./references/data-schema.md)）；
2. 改 `src/vo/vo-lines.json`；
3. 重录/重对齐；
4. `npx tsc --noEmit` + 抽帧验收；
5. 渲染。

## 素材与授权

- `public/avatar.jpg`、`public/lulu.gif`、`public/vo/` 默认不提交（个人/生成素材）；
- BGM：德彪西《月光》（作曲 public domain；具体录音授权请自行确认）；
- 模板参考：[RVE Remotion Templates](https://www.reactvideoeditor.com/remotion-templates)（MIT）；
- 案例文本来自公开指导性案例、司法解释与公开报道，课堂使用注明来源，不构成法律意见。

## 已知限制

- BreezeTTS 服务端没有 `speed` 参数，节奏只能靠指令/标点/切分；
- 换 seed 会换音色，重录后必须试听；
- 本机 ffmpeg 3.0.1，滤镜参数与新版不同（见 `references/gotchas.md`）；
- 渲染 21 幕约 50 分钟（concurrency 10）。
