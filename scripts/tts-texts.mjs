/**
 * 指定文本合成（不改 vo-lines / 不动 public/vo），用于 s13 原声恢复与拼接素材。
 * 用法：node scripts/tts-texts.mjs
 */
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "out/voice-preview");
mkdirSync(OUT, { recursive: true });

const BREEZE = "F:/BreezeTTS";
const SERVER = join(BREEZE, "breeze-tts-2-v0.1.6-windows-x64-vulkan", "breeze-server.exe");
const GGUF = join(BREEZE, "breeze-tts-2-q8_0.gguf");
const PORT = 8189;
const BASE = `http://127.0.0.1:${PORT}`;
const TEMPLATE =
  "台灣腔的年輕女聲，青春文學少女，內向安靜。說話輕聲，韻律平穩，像下課時在座位上跟熟人小聲說話";
const SEED = 7;

const OLD_S13 =
  "感谢大家的观看。授权有边界，技术有立场——这是数据时代的刑法刻度。这个视频的动画制作相关组件，目前已开源至GitHub，欢迎感兴趣的同学自行获取。";
const CLAUSE = "这是数据时代的刑法克度。";
const WORD = "克度。";

const CASES = [
  { id: "s13_old_full", text: OLD_S13 },
  { id: "s13_clause", text: CLAUSE },
  { id: "s13_word", text: WORD },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function wavMeta(buf) {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF") throw new Error("不是 WAV");
  let pos = 12, sr = 24000, data = null;
  while (pos < buf.length - 8) {
    const id = buf.toString("ascii", pos, pos + 4);
    const sz = buf.readUInt32LE(pos + 4);
    if (id === "fmt ") sr = buf.readUInt32LE(pos + 12);
    if (id === "data") {
      data = buf.subarray(pos + 8, pos + 8 + Math.min(sz, buf.length - pos - 8));
      break;
    }
    pos += 8 + sz + (sz % 2);
  }
  const n = Math.floor(data.length / 2);
  let sum = 0, peak = 0;
  for (let i = 0; i < n; i++) {
    const v = data.readInt16LE(i * 2) / 32768;
    sum += v * v;
    peak = Math.max(peak, Math.abs(v));
  }
  return { dur: n / sr, rms: 20 * Math.log10(Math.sqrt(sum / Math.max(1, n))), peak };
}

async function main() {
  console.log("启动 breeze-server (8189)...");
  const srv = spawn(SERVER, [GGUF, "--port", String(PORT)], { cwd: BREEZE, stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 120; i++) {
      await sleep(1500);
      try {
        const r = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(2000) });
        if (r.ok) {
          up = true;
          break;
        }
      } catch {}
    }
    if (!up) throw new Error("server 未就绪");

    for (const c of CASES) {
      const r = await fetch(`${BASE}/v1/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: c.text,
          voice: "xiaoman",
          instructions: TEMPLATE,
          cfg_scale: 4,
          seed: SEED,
          response_format: "wav",
        }),
        signal: AbortSignal.timeout(300000),
      });
      if (!r.ok) {
        console.error(`✗ ${c.id}: HTTP ${r.status}`);
        continue;
      }
      const buf = Buffer.from(await r.arrayBuffer());
      const m = wavMeta(buf);
      writeFileSync(join(OUT, `${c.id}.wav`), buf);
      console.log(`✓ ${c.id}  ${m.dur.toFixed(2)}s  rms ${m.rms.toFixed(1)}  peak ${m.peak.toFixed(2)}`);
    }
  } finally {
    srv.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
