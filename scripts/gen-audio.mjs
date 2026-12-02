/**
 * 音效 & BGM 合成器（零依赖，输出 16bit 立体声 WAV 到 public/audio/）
 * 运行：node scripts/gen-audio.mjs
 *
 * 设计原则：法庭悬疑风。SFX 全部为经典合成配方：
 * whoosh（扫频噪声）、thud/stamp（低频下坠+敲击）、tick、ding、buzzer、
 * riser（上升噪声，用于蓄力）、pop、slash（刀风）。
 * BGM 为 24s 无缝循环：A1 低音持续音 + 心跳重音 + 稀疏 offbeat tick + 低五度 swell。
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SR = 44100;
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const outDir = join(root, "public", "audio");
mkdirSync(outDir, { recursive: true });

let seed = 1234567;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return (seed / 2147483647.5) * 1; // 0..1
};
const nrand = () => rnd() * 2 - 1;

function writeWav(name, L, R) {
  const n = L.length;
  const buf = Buffer.alloc(44 + n * 4);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + n * 4, 4);
  buf.write("WAVE", 8);
  buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(n * 4, 40);
  for (let i = 0; i < n; i++) {
    const l = Math.max(-1, Math.min(1, L[i]));
    const r = Math.max(-1, Math.min(1, R === undefined ? L[i] : R[i]));
    buf.writeInt16LE(Math.round(l * 32767), 44 + i * 4);
    buf.writeInt16LE(Math.round(r * 32767), 46 + i * 4);
  }
  writeFileSync(join(outDir, name), buf);
  console.log(name.padEnd(14), `${(n / SR).toFixed(2)}s`, `${(buf.length / 1024).toFixed(0)}KB`);
}

const len = (sec) => Math.round(sec * SR);
const zeros = (sec) => new Float64Array(len(sec));

/** 单频正弦，频率可线性/指数滑动 */
function tone(dur, f0, f1 = f0, glide = "exp") {
  const out = zeros(dur);
  const n = out.length;
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const f =
      glide === "exp"
        ? f0 * Math.pow(f1 / f0, t)
        : f0 + (f1 - f0) * t;
    phase += (2 * Math.PI * f) / SR;
    out[i] = Math.sin(phase);
  }
  return out;
}

/** 时变低通白噪声（whoosh 主体） */
function lpNoise(dur, a0, a1, aCurve = Math.sin) {
  const out = zeros(dur);
  const n = out.length;
  let y = 0;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const a = a0 + (a1 - a0) * aCurve(t);
    y += a * (nrand() - y);
    out[i] = y;
  }
  return out;
}

const env = (x, k) => {
  const out = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] * Math.exp(-(i / SR) * k);
  return out;
};
const shape = (x, fn) => {
  const out = new Float64Array(x.length);
  for (let i = 0; i < x.length; i++) out[i] = x[i] * fn(i / x.length);
  return out;
};

/* ---------------- SFX ---------------- */

// 转场 whoosh：噪声扫频，先窄后宽再收
const whoosh = shape(lpNoise(0.55, 0.015, 0.5, (t) => Math.sin(Math.PI * t)), (t) => Math.pow(Math.sin(Math.PI * t), 1.6) * 0.95);
writeWav("whoosh.wav", whoosh);

// 刀风 slash：更快更亮
const slash = shape(lpNoise(0.22, 0.06, 0.75, (t) => t), (t) => Math.pow(1 - t, 0.6) * Math.min(1, t * 8) * 0.9);
writeWav("slash.wav", slash);

// 拍击/碰撞 thud：低频下坠 + 起振噪声
const thud = (() => {
  const body = env(tone(0.38, 150, 42), 16);
  const click = shape(lpNoise(0.03, 0.5, 0.5, () => 0.5), (t) => Math.exp(-t * 24));
  for (let i = 0; i < click.length; i++) body[i] += click[i] * 0.8;
  return shape(body, () => 1.15);
})();
writeWav("thud.wav", thud);

// 印章 stamp：更重更低，带碾轧感
const stamp = (() => {
  const body = env(tone(0.55, 95, 30), 9);
  const crunch = shape(lpNoise(0.06, 0.6, 0.35, (t) => 1 - t * 0.7), (t) => Math.exp(-t * 30));
  for (let i = 0; i < crunch.length; i++) body[i] += crunch[i] * 1.1;
  return shape(body, () => 1.15);
})();
writeWav("stamp.wav", stamp);

// 旗帜/勾选 tick
const tick = shape(
  (() => {
    const s = zeros(0.07);
    const t1 = tone(0.05, 1850, 1500, "lin");
    for (let i = 0; i < t1.length; i++) s[i] += t1[i] * Math.exp(-(i / SR) * 90) * 0.55;
    for (let i = 0; i < s.length; i++) s[i] += nrand() * Math.exp(-(i / SR) * 500) * 0.4;
    return s;
  })(),
  () => 1
);
writeWav("tick.wav", tick);

// 焦点 ding
const ding = shape(
  (() => {
    const s = zeros(0.75);
    const a = tone(0.75, 1318, 1318, "lin");
    const b = tone(0.75, 1975, 1975, "lin");
    for (let i = 0; i < s.length; i++) {
      s[i] = a[i] * Math.exp(-(i / SR) * 5.5) * 0.5 + b[i] * Math.exp(-(i / SR) * 7) * 0.22;
    }
    return s;
  })(),
  () => 1
);
writeWav("ding.wav", ding);

// 存疑 buzzer
const buzzer = shape(
  (() => {
    const s = zeros(0.42);
    const n = s.length;
    let y = 0;
    for (let i = 0; i < n; i++) {
      const raw = Math.sign(Math.sin(2 * Math.PI * 148 * (i / SR))) * 0.6;
      y += 0.35 * (raw - y);
      const fadeOut = i > n - 0.06 * SR ? (n - i) / (0.06 * SR) : 1;
      s[i] = y * Math.min(1, (i / SR) * 200) * fadeOut * 0.5;
    }
    return s;
  })(),
  () => 1
);
writeWav("buzzer.wav", buzzer);

// 蓄力 riser：噪声上扬，末端斩断（接 hit）
const riser = shape(lpNoise(1.0, 0.02, 0.65, (t) => t * t), (t) => Math.pow(t, 2.2) * 0.85);
(() => {
  const rise = tone(1.0, 140, 760, "lin");
  for (let i = 0; i < riser.length; i++) riser[i] += rise[i] * Math.pow(i / riser.length, 2) * 0.28;
})();
writeWav("riser.wav", riser);

// 气泡 pop
const pop = shape(env(tone(0.1, 480, 900, "lin"), 30), (t) => Math.min(1, t * 40) * 1.1);
writeWav("pop.wav", pop);

/* ---------------- BGM：24s 无缝循环，80BPM 心跳悬疑底乐 ---------------- */
(() => {
  const BPM = 80;
  const bar = (60 / BPM) * 4; // 3s
  const bars = 8;
  const dur = bar * bars; // 24s
  const n = len(dur);
  const L = zeros(dur);
  const R = zeros(dur);

  const add = (dst, start, src, gain, panL = 1, panR = 1) => {
    const off = Math.round(start * SR);
    for (let i = 0; i < src.length; i++) {
      const j = off + i;
      if (j >= n) break;
      dst[0][j] += src[i] * gain * panL;
      dst[1][j] += src[i] * gain * panR;
    }
  };

  // 1) 低音持续音 drone：A1 + A2 + 低五度 E2，双声道轻微失谐做宽度
  const droneL = zeros(dur);
  const droneR = zeros(dur);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const lfo = 0.75 + 0.25 * Math.sin((2 * Math.PI * t) / 6);
    droneL[i] =
      (Math.sin(2 * Math.PI * 55 * t) * 0.5 +
        Math.sin(2 * Math.PI * 110.4 * t) * 0.18 +
        Math.sin(2 * Math.PI * 82.4 * t) * 0.22) *
      lfo;
    droneR[i] =
      (Math.sin(2 * Math.PI * 55.35 * t) * 0.5 +
        Math.sin(2 * Math.PI * 110 * t) * 0.18 +
        Math.sin(2 * Math.PI * 82.7 * t) * 0.22) *
      lfo;
  }
  add([L, R], 0, droneL, 0.3, 1, 0.4);
  add([L, R], 0, droneR, 0.3, 0.4, 1);

  // 2) 心跳：每 2 拍一次 lub-dub
  const heartLub = env(tone(0.3, 110, 38), 14);
  const heartDub = env(tone(0.26, 95, 36), 16);
  for (let b = 0; b < bars * 2; b++) {
    const start = b * (bar / 2);
    add([L, R], start, heartLub, 0.85);
    add([L, R], start + 0.24, heartDub, 0.5);
  }

  // 3) 稀疏 offbeat tick（第 3 小节起），制造计时紧张感
  const tickSrc = shape(env(tone(0.05, 1600, 1400, "lin"), 60), () => 0.5);
  for (let bar_i = 2; bar_i < bars; bar_i++) {
    for (let beat = 0; beat < 4; beat++) {
      if (beat % 2 === 0) continue;
      add([L, R], bar_i * bar + beat * (bar / 4), tickSrc, beat === 1 ? 0.16 : 0.09, 0.9, 0.9);
    }
  }

  // 4) 后半段低五度 swell（E3+B3 微升），推向结论
  const swellDur = bar * 4;
  const swell = shape(
    (() => {
      const s = zeros(swellDur);
      const e3 = tone(swellDur, 164.8, 164.8, "lin");
      const b3 = tone(swellDur, 246.9, 246.9, "lin");
      for (let i = 0; i < s.length; i++) s[i] = e3[i] * 0.5 + b3[i] * 0.3;
      return s;
    })(),
    (t) => Math.pow(t, 2.4) * (1 - Math.pow(t, 8))
  );
  add([L, R], bar * 4, swell, 0.16, 0.8, 0.8);

  // 归一化到 0.85
  let peak = 0;
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
  const g = peak > 0 ? 0.85 / peak : 1;
  for (let i = 0; i < n; i++) {
    L[i] *= g;
    R[i] *= g;
  }
  writeWav("bgm-bed.wav", L, R);
})();

console.log("\n全部音频已生成 → public/audio/");
