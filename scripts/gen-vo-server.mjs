/**
 * 配音生成（server 版）：breeze-cli.exe 缺失期间改走 breeze-server HTTP API。
 * 1. 启动 breeze-server（加载 q8_0 GGUF，端口 8177），等 /health 就绪；
 * 2. 逐句 POST /v1/audio/speech { input, voice:"xiaoman", instructions: daily_a, cfg_scale:4, seed }，
 *    取回 WAV 存 lines/，登记 manifest，拷进 public/vo；
 * 3. 结束后另跑 gen-vo.mjs --no-synth 做单元级重对齐。
 * 用法：node scripts/gen-vo-server.mjs --only c1c,c3b,c3c --seed 21
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BREEZE = "F:/BreezeTTS";
const SERVER = join(BREEZE, "breeze-tts-2-v0.1.6-windows-x64-vulkan", "breeze-server.exe");
const GGUF = join(BREEZE, "breeze-tts-2-q8_0.gguf");
const LINES_DIR = join(BREEZE, "lines");
const PORT = 8177;
const BASE = `http://127.0.0.1:${PORT}`;

// 与 breeze_gen.py 完全一致的角色/模板/参数
const TEMPLATE_KEY = "daily_a";
const TEMPLATE =
  "台灣腔的年輕女聲，青春文學少女，內向安靜。說話輕聲，韻律平穩，像下課時在座位上跟熟人小聲說話";
const CFG_SCALE = 4;

const argv = process.argv.slice(2);
const onlyIdx = argv.indexOf("--only");
const ONLY = onlyIdx >= 0 ? argv[onlyIdx + 1].split(",").map((s) => s.trim()).filter(Boolean) : null;
const seedIdx = argv.indexOf("--seed");
const SEED = seedIdx >= 0 ? Number(argv[seedIdx + 1]) : 11;

const lines = JSON.parse(readFileSync(join(ROOT, "src/vo/vo-lines.json"), "utf8"));
const targets = ONLY ? lines.filter((l) => ONLY.includes(l.id)) : lines;
if (!targets.length) {
  console.error(`--only 未匹配到任何幕：${ONLY?.join(", ")}`);
  process.exit(1);
}
mkdirSync(join(ROOT, "public/vo"), { recursive: true });
mkdirSync(LINES_DIR, { recursive: true });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// —— WAV 元数据（16bit PCM）——
function wavMeta(buf) {
  if (buf.length < 44 || buf.toString("ascii", 0, 4) !== "RIFF") throw new Error("不是 WAV");
  let pos = 12, sr = 24000, ch = 1, bits = 16, data = null;
  while (pos < buf.length - 8) {
    const id = buf.toString("ascii", pos, pos + 4);
    const sz = buf.readUInt32LE(pos + 4);
    if (id === "fmt ") { ch = buf.readUInt16LE(pos + 10); sr = buf.readUInt32LE(pos + 12); bits = buf.readUInt16LE(pos + 22); }
    if (id === "data") { data = buf.subarray(pos + 8, pos + 8 + sz); break; }
    pos += 8 + sz + (sz % 2);
  }
  if (!data) throw new Error("无 data 块");
  let sum = 0;
  const n = Math.floor(data.length / 2);
  for (let i = 0; i < n; i++) { const v = data.readInt16LE(i * 2) / 32768; sum += v * v; }
  const rms = 20 * Math.log10(Math.sqrt(sum / Math.max(n, 1)) + 1e-9);
  return { dur: Math.round((n / sr) * 100) / 100, rms: Math.round(rms * 10) / 10, sr };
}

async function main() {
  console.log(`启动 breeze-server（q8_0 · 端口 ${PORT}）...`);
  const srv = spawn(SERVER, [GGUF, "--port", String(PORT)], { cwd: BREEZE, stdio: "ignore" });
  try {
    let up = false;
    for (let i = 0; i < 180; i++) {
      await sleep(2000);
      try {
        const r = await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(3000) });
        if (r.ok) { up = true; break; }
      } catch { /* 还没起来 */ }
      if (i % 5 === 4) console.log(`  等待模型加载... ${i * 2}s`);
    }
    if (!up) throw new Error("server 240s 内未就绪");
    console.log("server 就绪，开始合成...");

    const manifestPath = join(LINES_DIR, "voices_manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    manifest.lines = manifest.lines || {};
    const takeKey = `${TEMPLATE_KEY}:${SEED}`;
    let ok = 0;

    for (const l of targets) {
      const body = {
        // tts 可选：用同音字/改写强制读音，字幕仍显示 text
        input: l.tts ?? l.text,
        voice: "xiaoman",
        instructions: TEMPLATE,
        cfg_scale: CFG_SCALE,
        seed: SEED,
        response_format: "wav",
      };
      const r = await fetch(`${BASE}/v1/audio/speech`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(600000),
      });
      if (!r.ok) {
        console.error(`✗ ${l.id} HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
        continue;
      }
      const buf = Buffer.from(await r.arrayBuffer());
      const meta = wavMeta(buf);
      const file = `${l.id}.${TEMPLATE_KEY}.s${SEED}.wav`;
      writeFileSync(join(LINES_DIR, file), buf);
      copyFileSync(join(LINES_DIR, file), join(ROOT, "public/vo", `${l.id}.wav`));
      const rec = (manifest.lines[`law_${l.id}`] = manifest.lines[`law_${l.id}`] || { char: "xiaoman", text: l.text, takes: {} });
      rec.text = l.text;
      rec.takes[takeKey] = { dur: meta.dur, rms: meta.rms, sr: meta.sr, seed: SEED, template: TEMPLATE_KEY, file };
      console.log(`  ✓ ${l.id}  ${meta.dur.toFixed(2)}s  ${meta.rms}dB`);
      ok++;
    }
    writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
    console.log(`完成：${ok}/${targets.length} 条（seed ${SEED}）→ public/vo`);
    if (ok < targets.length) process.exitCode = 2;
  } finally {
    srv.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
