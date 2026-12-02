/** 配音样本客观对比：语速/停顿/基频起伏（自相关法，仅作横向比较） */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "out/voice-ab");
const files = readdirSync(DIR).filter((f) => f.endsWith(".wav") && !f.includes("_fx"));

function parseWav(buf) {
  let pos = 12, sr = 24000, ch = 1, bits = 16, data = null;
  while (pos < buf.length - 8) {
    const id = buf.toString("ascii", pos, pos + 4);
    const sz = buf.readUInt32LE(pos + 4);
    if (id === "fmt ") {
      ch = buf.readUInt16LE(pos + 10);
      sr = buf.readUInt32LE(pos + 12);
      bits = buf.readUInt16LE(pos + 22);
    }
    if (id === "data") {
      data = buf.subarray(pos + 8, pos + Math.min(sz, buf.length - pos - 8));
      break;
    }
    pos += 8 + sz + (sz % 2);
  }
  const n = Math.floor(data.length / 2);
  const pcm = new Float32Array(n);
  for (let i = 0; i < n; i++) pcm[i] = data.readInt16LE(i * 2) / 32768;
  return { pcm, sr, ch, bits };
}

function stats(file) {
  const { pcm, sr } = parseWav(readFileSync(join(DIR, file)));
  const dur = pcm.length / sr;
  const hop = Math.round(sr * 0.01);
  const win = Math.round(sr * 0.02);
  const rms = [];
  for (let i = 0; i + win <= pcm.length; i += hop) {
    let s = 0;
    for (let j = i; j < i + win; j++) s += pcm[j] * pcm[j];
    rms.push(Math.sqrt(s / win));
  }
  const peak = Math.max(...rms);
  const thr = Math.max(0.006, peak * 0.07);
  const speech = rms.map((v) => v > thr);
  const first = speech.indexOf(true);
  const last = speech.lastIndexOf(true);
  let speechFrames = 0, pauses = [], run = 0;
  for (let i = first; i <= last; i++) {
    if (speech[i]) {
      speechFrames++;
      if (run > 0) {
        if (run >= 12) pauses.push(run);
        run = 0;
      }
    } else run++;
  }
  // 基频：40ms 窗 / 10ms 步，自相关
  const f0 = [];
  const w = Math.round(sr * 0.04);
  const minLag = Math.round(sr / 400);
  const maxLag = Math.round(sr / 70);
  for (let i = 0; i + w <= pcm.length; i += hop) {
    let e = 0;
    for (let j = i; j < i + w; j++) e += pcm[j] * pcm[j];
    if (Math.sqrt(e / w) < thr * 1.6) continue;
    let best = 0, bestLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let c = 0, e1 = 0, e2 = 0;
      for (let j = 0; j + lag < w; j++) {
        c += pcm[i + j] * pcm[i + j + lag];
        e1 += pcm[i + j] * pcm[i + j];
        e2 += pcm[i + j + lag] * pcm[i + j + lag];
      }
      const n = c / Math.sqrt(e1 * e2 + 1e-12);
      if (n > best) {
        best = n;
        bestLag = lag;
      }
    }
    if (best > 0.35 && bestLag > 0) f0.push(sr / bestLag);
  }
  f0.sort((a, b) => a - b);
  const q = (p) => f0[Math.min(f0.length - 1, Math.floor(p * f0.length))] || 0;
  const mean = f0.reduce((a, b) => a + b, 0) / Math.max(1, f0.length);
  const sd = Math.sqrt(f0.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, f0.length));
  const st = 12 * Math.log2((q(0.9) || 1) / (q(0.1) || 1)); // p10-p90 半音跨度
  return {
    file,
    dur: dur.toFixed(1),
    speech: ((speechFrames / Math.max(1, last - first + 1)) * 100).toFixed(0) + "%",
    pauses: pauses.length,
    pauseAvg: pauses.length ? (pauses.reduce((a, b) => a + b, 0) / pauses.length / 100).toFixed(2) : "0",
    f0med: Math.round(mean),
    f0sd: sd.toFixed(1),
    rangeSt: st.toFixed(1),
  };
}

console.table(files.map(stats));
