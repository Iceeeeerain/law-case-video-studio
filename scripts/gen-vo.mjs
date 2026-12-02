/**
 * 配音生成 v4（单元级对齐）：
 * 1. 每幕讲解词整段一次合成（语调/音色连续统一）；
 * 2. 对合成音频做 RMS 静音分析（阈值 5.5% 峰值 · 最短 0.11s），
 *    捕捉句读与逗号级停顿；
 * 3. 停顿 ↔ 逗号级计时单元边界做「顺序单调 + 最近邻」匹配，
 *    未匹配到的边界按字数比例在邻近锚点间插值；
 * 4. 输出：
 *      vo-durations.json  每幕时长（秒）
 *      vo-sync.json       展示句级 starts/ends（字幕 + 粗节拍）
 *      vo-units.json      逗号级单元 starts（关键词级卡点）
 *    对齐一律以 public/vo 里实际进片的 wav 为准，保证音画零漂移。
 *
 * 用法：
 *   node scripts/gen-vo.mjs                    全量合成 + 对齐
 *   node scripts/gen-vo.mjs --no-synth         跳过合成，仅用现有 wav 重对齐
 *   node scripts/gen-vo.mjs --only s13 --seed 7  只重录某一幕（新种子=新 take）
 */
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PYEXE = "F:/GPT-SoVITS/venv/Scripts/python.exe";
const GEN = "C:/Users/admin/Documents/deepseek-harness/default-workspace/mystery-vn/tools/voice/breeze_gen.py";
const LINES_DIR = "F:/BreezeTTS/lines";
const TEMPLATE = "daily_a";
const HOP = 0.01; // RMS 分析步长（秒）
const MIN_SIL = 0.11; // 计入停顿的最短静音（秒）——逗号级停顿也能捕捉
const THR = 0.055; // 静音阈值（相对峰值 RMS）

// —— 参数 ——
const argv = process.argv.slice(2);
const NO_SYNTH = argv.includes("--no-synth");
const onlyIdx = argv.indexOf("--only");
const ONLY = onlyIdx >= 0 ? argv[onlyIdx + 1].split(",").map((s) => s.trim()).filter(Boolean) : null;
const seedIdx = argv.indexOf("--seed");
const SEED = seedIdx >= 0 ? argv[seedIdx + 1] : "11";

const lines = JSON.parse(readFileSync(join(ROOT, "src/vo/vo-lines.json"), "utf8"));
mkdirSync(join(ROOT, "public/vo"), { recursive: true });

// —— 切分（与 src/lib/sync.ts 保持一致）——
export const splitDisplay = (t) => t.split(/(?<=[。；！？])/).map((s) => s.trim()).filter(Boolean);
export const splitUnits = (t) => t.split(/(?<=[。；！？，、：])/).map((s) => s.trim()).filter(Boolean);

// —— 1) 合成（可跳过 / 可只合成子集）——
if (!NO_SYNTH) {
  const targets = ONLY ? lines.filter((l) => ONLY.includes(l.id)) : lines;
  if (targets.length === 0) {
    console.error(`--only 未匹配到任何幕：${ONLY.join(", ")}`);
    process.exit(1);
  }
  const tasks = targets.map((l) => ({ id: `law_${l.id}`, char: "xiaoman", text: l.tts ?? l.text }));
  const taskFile = join(LINES_DIR, "_law_vo.json");
  writeFileSync(taskFile, JSON.stringify(tasks, null, 1));
  console.log(`合成 ${tasks.length} 幕整段配音（音色 xiaoman · ${TEMPLATE} · 种子 ${SEED}）...`);
  const r = spawnSync(PYEXE, [GEN, "--list", taskFile, "--template", TEMPLATE, "--seeds", SEED], {
    stdio: ["ignore", "pipe", "pipe"],
    encoding: "utf8",
    timeout: 60 * 60 * 1000,
  });
  const outp = ((r.stdout || "") + (r.stderr || "")).split("\n").filter(Boolean);
  console.log(outp.slice(-4).join("\n"));

  // 把本次合成的 take 拷进 public/vo（对齐以进片文件为准）
  const m = JSON.parse(readFileSync(join(LINES_DIR, "voices_manifest.json"), "utf8"));
  let copied = 0;
  for (const l of targets) {
    const rec = (m.lines || {})[`law_${l.id}`];
    const take = rec?.takes?.[`${TEMPLATE}:${SEED}`];
    if (take && existsSync(join(LINES_DIR, take.file))) {
      copyFileSync(join(LINES_DIR, take.file), join(ROOT, "public/vo", `${l.id}.wav`));
      copied++;
    } else {
      console.error(`✗ ${l.id} 缺 take（${TEMPLATE}:${SEED}），保留 public/vo 旧音频`);
    }
  }
  console.log(`已拷贝 ${copied}/${targets.length} 条进 public/vo`);
}

// —— 2) WAV 解析 ——
function pcmOf(file) {
  const b = readFileSync(file);
  let pos = 12;
  let data = null;
  let channels = 1, sr = 24000, bits = 16;
  while (pos < b.length - 8) {
    const id = b.toString("ascii", pos, pos + 4);
    const sz = b.readUInt32LE(pos + 4);
    if (id === "fmt ") {
      channels = b.readUInt16LE(pos + 10);
      sr = b.readUInt32LE(pos + 12);
      bits = b.readUInt16LE(pos + 22);
    }
    if (id === "data") {
      data = b.subarray(pos + 8, pos + 8 + sz);
      break;
    }
    pos += 8 + sz + (sz % 2);
  }
  if (!data) throw new Error("no data chunk: " + file);
  return { pcm: data, channels, sr, bits };
}

// —— 3) RMS 静音段检测 ——
function detectSilences(pcm, sr, bytesPerSample, channels) {
  const stride = bytesPerSample * channels;
  const samples = Math.floor(pcm.length / stride);
  const hopN = Math.max(1, Math.round(sr * HOP));
  const rms = [];
  for (let i = 0; i + hopN <= samples; i += hopN) {
    let sum = 0;
    for (let j = i; j < i + hopN; j++) {
      const v = pcm.readInt16LE(j * stride) / 32768;
      sum += v * v;
    }
    rms.push(Math.sqrt(sum / hopN));
  }
  const peak = Math.max(...rms, 1e-6);
  const thr = peak * THR;
  const runs = [];
  let s = -1;
  rms.forEach((v, i) => {
    if (v < thr) {
      if (s < 0) s = i;
    } else if (s >= 0) {
      runs.push([s, i]);
      s = -1;
    }
  });
  if (s >= 0) runs.push([s, rms.length]);
  return runs.map(([a, b]) => [a * HOP, b * HOP]).filter(([a, b]) => b - a >= MIN_SIL);
}

// —— 4) 单元级对齐：停顿 ↔ 单元边界 顺序单调最近邻匹配 ——
function alignVoice(text, dur, sil) {
  const units = splitUnits(text);
  const M = units.length;
  const disp = splitDisplay(text);

  // 语音主体（去头尾静音）
  let speechStart = 0;
  let speechEnd = dur;
  if (sil.length && sil[0][0] < 0.6) speechStart = sil[0][1];
  if (sil.length && dur - sil[sil.length - 1][1] < 0.6) speechEnd = sil[sil.length - 1][0];
  const internal = sil.filter(([a, b]) => a > speechStart + 0.12 && b < speechEnd - 0.12);

  // 每个展示句的第一个单元下标
  const firstUnit = [];
  let ui = 0;
  for (const d of disp) {
    firstUnit.push(ui);
    ui += splitUnits(d).length;
  }

  // 边界 k（单元 k-1 与 k 之间）的字数比例目标时刻
  const cum = [0];
  for (let k = 0; k < M; k++) cum.push(cum[k] + units[k].length);
  const totalChars = cum[M] || 1;
  const span = speechEnd - speechStart;
  const target = (k) => speechStart + span * (cum[k] / totalChars);

  // 顺序单调 + 最近邻
  const bounds = new Array(M).fill(null); // bounds[k] = [a,b] 单元 k 之前的停顿
  let lastIdx = 0;
  for (const [a, b] of internal) {
    const mid = (a + b) / 2;
    let best = -1;
    let bd = Infinity;
    for (let k = lastIdx + 1; k < M; k++) {
      const gapL = target(k) - (k > 1 ? target(k - 1) : speechStart);
      const gapR = (k < M - 1 ? target(k + 1) : speechEnd) - target(k);
      const w = Math.min(1.5, Math.max(0.6, 0.3 * (gapL + gapR)));
      if (mid < target(k) - w) break;
      if (mid > target(k) + w) continue;
      const d = Math.abs(mid - target(k));
      if (d < bd) { bd = d; best = k; }
    }
    if (best >= 0) { bounds[best] = [a, b]; lastIdx = best; }
  }

  // 锚点（字符位置 → 时刻）：语音首尾 + 命中的停顿中点
  const anchors = [[0, speechStart], [totalChars, speechEnd]];
  for (let k = 1; k < M; k++) {
    if (bounds[k]) anchors.push([cum[k], (bounds[k][0] + bounds[k][1]) / 2]);
  }
  anchors.sort((p, q) => p[0] - q[0]);
  const atChar = (c) => {
    for (let i = 1; i < anchors.length; i++) {
      if (c <= anchors[i][0]) {
        const [c0, t0] = anchors[i - 1];
        const [c1, t1] = anchors[i];
        return c1 === c0 ? t0 : t0 + ((t1 - t0) * (c - c0)) / (c1 - c0);
      }
    }
    return speechEnd;
  };

  // 单元起点 + 展示句跨度
  const unitStarts = units.map((_, k) => (k === 0 ? speechStart : Math.max(atChar(cum[k]), speechStart)));
  for (let k = 1; k < M; k++) unitStarts[k] = Math.max(unitStarts[k], unitStarts[k - 1] + 0.06);

  const dispStarts = firstUnit.map((u) => unitStarts[u]);
  const dispEnds = disp.map((_, j) =>
    j + 1 < disp.length ? Math.max(dispStarts[j] + 0.4, unitStarts[firstUnit[j + 1]]) : speechEnd
  );

  return {
    disp,
    dispStarts: dispStarts.map((x) => Math.round(x * 1000) / 1000),
    dispEnds: dispEnds.map((x) => Math.round(x * 1000) / 1000),
    unitStarts: unitStarts.map((x) => Math.round(x * 1000) / 1000),
    matched: bounds.filter(Boolean).length,
  };
}

// —— 5) 全量对齐（一律读 public/vo 实际进片的 wav）——
const durs = {};
const syncout = {};
const unitsout = {};
let fail = 0;

for (const l of lines) {
  const wav = join(ROOT, "public/vo", `${l.id}.wav`);
  if (!existsSync(wav)) {
    console.error(`✗ ${l.id} public/vo 缺音频，保留 8s 兜底`);
    durs[l.id] = 8;
    fail++;
    continue;
  }
  const { pcm, channels, sr, bits } = pcmOf(wav);
  const dur = pcm.length / (sr * channels * (bits / 8));
  const sil = detectSilences(pcm, sr, bits / 8, channels);
  const a = alignVoice(l.text, dur, sil);

  durs[l.id] = Math.round(dur * 100) / 100;
  syncout[l.id] = { starts: a.dispStarts, ends: a.dispEnds };
  unitsout[l.id] = { starts: a.unitStarts };
  console.log(
    `✓ ${l.id}  ${dur.toFixed(2)}s  句 ${a.disp.length} · 单元 ${a.unitStarts.length} · 实测停顿 ${a.matched}/${a.unitStarts.length - 1}`
  );
  console.log(
    a.disp.map((d, j) => `    [${j}] ${a.dispStarts[j].toFixed(2)}→${a.dispEnds[j].toFixed(2)} ${d.slice(0, 12)}`).join("\n")
  );
}

writeFileSync(join(ROOT, "src/vo/vo-durations.json"), JSON.stringify(durs, null, 1));
writeFileSync(join(ROOT, "src/vo/vo-sync.json"), JSON.stringify(syncout, null, 1));
writeFileSync(join(ROOT, "src/vo/vo-units.json"), JSON.stringify(unitsout, null, 1));
console.log(`\n完成：${lines.length - fail}/${lines.length} 幕 → public/vo · vo-sync.json（句级）· vo-units.json（单元级）`);
