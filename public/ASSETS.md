# 素材清单（仓库默认不提交）

## 需要你放入的

| 文件 | 用途 | 说明 |
| --- | --- | --- |
| `public/avatar.jpg` | 片尾作者头像 | 任意正方形图片；OutroScene 会裁成圆形 |
| `public/lulu.gif` | 片尾致谢表情包 | `@remotion/gif` 读取；建议宽度 ≥ 300px |
| `public/vo/<scene>.wav` | 配音 | 用 `node scripts/gen-vo-server.mjs` 生成（24kHz 单声道 16bit） |

## 已包含的

- `public/bgm/clair_de_lune.mp3`：德彪西《月光》，BGM；
- `public/audio/*.wav`：由 `scripts/gen-audio.mjs` 生成的轻音效（whoosh/slash/thud/stamp/tick/ding/buzzer/riser/pop）。

## 缺失时的表现

- 缺 `avatar.jpg` / `lulu.gif`：OutroScene 渲染会报 `staticFile` 找不到文件；
- 缺 `vo/*.wav`：`gen-vo.mjs` 会报缺音频，场景时长退化到 8s 兜底；
- 缺 BGM/SFX：对应 `<Audio>` 会报错。

渲染前先确认以上文件存在。
