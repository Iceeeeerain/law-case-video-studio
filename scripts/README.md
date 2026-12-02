# 脚本

| 脚本 | 用途 |
| --- | --- |
| `gen-vo-server.mjs` | 调 BreezeTTS server 生成配音；`--only s01,c3d --seed 11`；支持 `vo-lines.json` 的 `tts` 同音字覆盖 |
| `gen-vo.mjs` | 对齐：`--no-synth` 读 `public/vo`，输出 `vo-sync/vo-units/vo-durations`；也保留旧 CLI 合成路径 |
| `gen-audio.mjs` | 合成 SFX（whoosh/slash/thud/stamp/tick/ding/buzzer/riser/pop） |
| `build-script-docx.py` | 把讲稿 Markdown 渲染成 DOCX（封面/内容导航/表格/提示框/页码） |
| `toc-pages.py` | 从 PDF 文本反查标题页码，生成静态目录页码表（两遍生成用） |
| `voice-ab.mjs` | 同一句多配方 A/B（指令 / cfg / temperature / split_chars / 声纹） |
| `voice-stats.mjs` | Node 自相关测语速、停顿、F0（无 librosa/parselmouth 时的替代） |
| `tts-texts.mjs` | 指定文本出 wav（不动 public/vo），用于 s13 原声恢复/拼接素材 |
| `tts-s13-seeds.mjs` | s13 多 seed/cfg 候选（短文本 / 自然“刻度” / 完整上下文裁剪） |

## 常用命令

```bash
# 重录 + 对齐
node scripts/gen-vo-server.mjs --only s10,s13 --seed 11
node scripts/gen-vo.mjs --no-synth

# A/B
node scripts/voice-ab.mjs
node scripts/voice-stats.mjs

# 讲稿
zcode-python scripts/build-script-docx.py docs/xxx.md out/xxx.docx
zcode-soffice --headless --norestore --convert-to pdf --outdir out out/xxx.docx
```

依赖：Node 20+、BreezeTTS 2（F:/BreezeTTS）、zcode-python + python-docx、LibreOffice（zcode-soffice）、pdftotext。
