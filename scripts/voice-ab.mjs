/**
 * 配音 A/B 实验：同一句讲解词，不同 instructions / cfg / 声纹，导出对照 wav。
 * 用法：node scripts/voice-ab.mjs
 */
import { spawn } from "node:child_process";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "out/voice-ab");
mkdirSync(OUT, { recursive: true });

const BREEZE = "F:/BreezeTTS";
const SERVER = join(BREEZE, "breeze-tts-2-v0.1.6-windows-x64-vulkan", "breeze-server.exe");
const GGUF = join(BREEZE, "breeze-tts-2-q8_0.gguf");
const PORT = 8188;
const BASE = `http://127.0.0.1:${PORT}`;

const TEXT =
  "这个案子的争点有四个。第一，行为人辩称已获授权、账号有导出功能、用爬虫只是提速，能否排除犯罪？第二，爬取公开数据与抓取底层原始数据，刑事边界何在？";

const DAILY =
  "台灣腔的年輕女聲，青春文學少女，內向安靜。說話輕聲，韻律平穩，像下課時在座位上跟熟人小聲說話";

const LECTURE =
  "大学法学院公开课的女讲师，声音清亮沉稳，语速中等偏慢。讲解有轻重起伏：关键术语放慢、加重，设问时语气自然上扬，结论句收得干净有力。像在阶梯教室对三百名学生讲课，不是在念稿。";

const CASES = [
  { id: "a_current_daily_cfg4", voice: "xiaoman", cfg: 4, instr: DAILY },
  { id: "b_lecture_cfg2.5", voice: "xiaoman", cfg: 2.5, instr: LECTURE },
  { id: "c_lecture_cfg1.5", voice: "xiaoman", cfg: 1.5, instr: LECTURE },
  { id: "d_lecture_cfg2.5_t1.0", voice: "xiaoman", cfg: 2.5, instr: LECTURE, temperature: 1.0 },
  { id: "e_laoshi_cfg2.5", voice: "laoshi", cfg: 2.5, instr: LECTURE },
  { id: "f_lecture_cfg2.5_split40", voice: "xiaoman", cfg: 2.5, instr: LECTURE, split_chars: 40 },
  { id: "g_daily_cfg2.5", voice: "xiaoman", cfg: 2.5, instr: DAILY },
  {
    id: "h_lecture_mandarin_cfg2.5",
    voice: "xiaoman",
    cfg: 2.5,
    instr:
      "普通话标准的女讲师，大学法学院公开课，声音清亮沉稳，语速中等偏慢。讲解有轻重起伏：关键术语放慢、加重，设问时语气自然上扬，结论句收得干净有力。像在阶梯教室对三百名学生讲课，不是在念稿。",
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log("启动 breeze-server (8188)...");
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
    const vs = await (await fetch(`${BASE}/v1/voices`)).json();
    console.log("可用声纹:", (vs.voices ?? vs).map?.((v) => v.id ?? v.name) ?? Object.keys(vs));

    for (const c of CASES) {
      const body = {
        input: TEXT,
        voice: c.voice,
        instructions: c.instr,
        cfg_scale: c.cfg,
        seed: 11,
        response_format: "wav",
      };
      if (c.temperature) body.temperature = c.temperature;
      if (c.split_chars) body.split_chars = c.split_chars;
      const t0 = Date.now();
      const r = await fetch(`${BASE}/v1/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(300000),
      });
      if (!r.ok) {
        console.error(`✗ ${c.id}: HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
        continue;
      }
      const buf = Buffer.from(await r.arrayBuffer());
      const file = join(OUT, `${c.id}.wav`);
      writeFileSync(file, buf);
      console.log(`✓ ${c.id}  ${(buf.length / 48000).toFixed(1)}s  ${Date.now() - t0}ms`);
    }
  } finally {
    srv.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
