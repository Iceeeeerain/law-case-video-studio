# 配音管线：BreezeTTS + 单元级对齐

## 资产

- 模型：`F:/BreezeTTS/breeze-tts-2-q8_0.gguf`
- 服务：`F:/BreezeTTS/breeze-tts-2-v0.1.6-windows-x64-vulkan/breeze-server.exe`
- 声纹：`F:/BreezeTTS/voices/*.breeze`（xiaoman / laoshi / mama / she / she_a / she_b / wanzhen）
- 生成音频：`public/vo/<scene>.wav`（24kHz 单声道 16bit）
- 生成记录：`F:/BreezeTTS/lines/voices_manifest.json`

## 生成（整段一次合成）

```bash
node scripts/gen-vo-server.mjs --only c1c,c3b,c3c --seed 21
```

脚本会：
1. 启动 `breeze-server`（端口 8177，q8_0，cwd=F:/BreezeTTS），等 `/health`；
2. 对 `vo-lines.json` 的目标行 POST `/v1/audio/speech`：
   ```json
   {
     "input": "<text 或 tts>",
     "voice": "xiaoman",
     "instructions": "台灣腔的年輕女聲，青春文學少女，內向安靜。說話輕聲，韻律平穩，像下課時在座位上跟熟人小聲說話",
     "cfg_scale": 4,
     "seed": 11,
     "response_format": "wav"
   }
   ```
3. 存 `F:/BreezeTTS/lines/<id>.daily_a.s<seed>.wav`，登记 manifest，拷到 `public/vo/<id>.wav`；
4. 结束后需要另跑 `node scripts/gen-vo.mjs --no-synth` 重对齐。

**不要逐句合成**：逐句会让句间韵律断裂、像一句一句念。整段一次合成，再用静音检测切句。

## 对齐（gen-vo v4）

`scripts/gen-vo.mjs`：

- 读 `public/vo/*.wav`，RMS 静音检测（阈值 5.5% 峰值，最短 0.11s）；
- `splitUnits` 按 `。；！？，、：` 切计时单元；停顿与单元边界做"顺序单调 + 最近邻"匹配；
- 未命中按字数比例插值兜底；
- 输出：
  - `src/vo/vo-durations.json`：每幕时长（秒）
  - `src/vo/vo-sync.json`：展示句级 starts/ends（字幕）
  - `src/vo/vo-units.json`：单元级 starts（`sync.kw` 卡点）
- `splitDisplay` / `splitUnits` 必须与 `src/lib/sync.ts` 完全一致，否则字幕和卡点会错位。

## 读音修正（多音字）

`vo-lines.json` 每行可加 `tts` 字段：
- `text`：字幕/对齐用（显示"重""刻度"）；
- `tts`：实际送给 TTS 的文本（用同音字强制读音，如"择一众处断"读 zhòng、"刑法克度"读 kè）；
- **同音字与显示字必须等字数**（1 字换 1 字），否则单元对齐会错位；
- 生成后 `gen-vo.mjs --no-synth` 用 `text` 对齐，音频说同音字、字幕显示原字。

已知：
- "择一重处断"在部分 seed 下读 chóng；用"重罪"可强制 zhòng，但会多一个字；用"众"可等字数强制 zhòng。
- "刻度"在部分 seed 下读 kē；用"克度"可强制 kè。
- 服务端**没有 speed 参数**（OpenAI `speed` 被忽略）；节奏只能靠 instructions、标点、split_chars 控制。
- 换 seed 会改变音色/语调；同一句重录后必须试听，必要时退回原 take 或做剪辑。

## 试听 / A-B 工具

- `scripts/voice-ab.mjs`：同一句多配方（daily_a / 讲师指令 / cfg 1.5–2.5 / temperature 1.0 / split_chars 40 / laoshi 声纹）批量出 wav 到 `out/voice-ab/`；
- `scripts/voice-stats.mjs`：Node 自相关测语速、发声占比、停顿数、平均停顿、F0 中位/半音跨度（本机没有 librosa/parselmouth）；
- `scripts/tts-texts.mjs`、`scripts/tts-s13-seeds.mjs`：指定文本/seed/cfg 出候选，不动 `public/vo`；
- 试听页：`out/voice-ab/index.html`、`out/voice-preview/*/index.html`。

## 后期（ffmpeg 3.0.1）

本机没有 ffmpeg on PATH，使用 bilibili 自带：
`/c/Users/admin/AppData/Roaming/bilibili/ffmpeg/ffmpeg.exe`

已验证的 a_fx_presence 链：
```bash
ffmpeg -y -i in.wav -af "highpass=f=70,bass=f=190:width_type=q:width=0.9:g=0.8,treble=f=3000:width_type=q:width=1:g=1.8,acompressor=threshold=-19dB:ratio=2.6:attack=8:release=120:makeup=2.5dB,alimiter=limit=0.95,volume=-2.9dB" -ar 24000 -ac 1 out.wav
```
注意：
- ffmpeg 3.0.1 的 `equalizer` 没有 `t=` 选项；用 `bass`/`treble` 的 `width_type`/`width`；
- `apad` 用 `pad_len`（不是 `pad_dur`）；
- 后台压片/转码时不要中途检查 mp4，`moov atom` 会在结束时写入。

## 音色不一致时的处理顺序

1. 先试同 seed 的**完整上下文**重录，再裁剪（上下文越接近原版，音色越稳）；
2. 再试不同 seed/cfg 的短文本候选，试听挑选；
3. 仍不行，用**原声剪辑**：保留原版前半段，只替换问题词/句；
4. 最后才考虑换声纹或换模型（CosyVoice2/3、IndexTTS2、云端 TTS）。
