import type { VoProp } from "../types";

/**
 * 配音-动画时间轴 v4：
 * 数据层（gen-vo.mjs）已输出两套实测时间——
 *   starts/ends   展示句级（字幕、粗节拍）
 *   unitStarts    逗号级单元（关键词级卡点）
 * 场景侧用 kw("违法所得") 直接锚到"念到这个词"的那一帧；
 * 实测数据缺失时按字数比例退化，保证 v2 旧组合仍可渲染。
 */
export const splitDisplay = (text: string): string[] =>
  text
    .split(/(?<=[。；！？])/)
    .map((s) => s.trim())
    .filter(Boolean);

export const splitUnits = (text: string): string[] =>
  text
    .split(/(?<=[。；！？，、：])/)
    .map((s) => s.trim())
    .filter(Boolean);

export interface Timeline {
  /** 展示句（字幕行） */
  disp: string[];
  /** 每个展示句的起始帧 */
  dispStarts: number[];
  /** 每个展示句的结束帧 */
  dispEnds: number[];
  count: number;
}

export const buildTimeline = (text: string, voDur: number, fps: number): Timeline => {
  const units = splitUnits(text);
  const total = units.reduce((a, u) => a + u.length, 0) || 1;
  let acc = 0;
  const unitStarts = units.map((u) => {
    const st = (acc / total) * voDur * fps;
    acc += u.length;
    return Math.round(st);
  });

  const disp = splitDisplay(text);
  const dispStarts: number[] = [];
  const dispEnds: number[] = [];
  let ui = 0;
  disp.forEach((d) => {
    dispStarts.push(unitStarts[Math.min(ui, unitStarts.length - 1)]);
    ui += splitUnits(d).length;
    dispEnds.push(ui < unitStarts.length ? unitStarts[ui] : Math.round(voDur * fps));
  });

  return { disp, dispStarts, dispEnds, count: disp.length };
};

export interface VoSync {
  count: number;
  start: (idx: number) => number;
  at: (idx: number, frac?: number) => number;
  end: (idx: number) => number;
  /** 语音结束帧 */
  speechEnd: number;
  /** 关键词卡点：第 nth 个包含 needle 的计时单元的起始帧。
   *  needle 传数组时，取第一个在讲解词中命中的词。 */
  kw: (needle: string | string[], nth?: number) => number;
}

const kwFrame = (
  needle: string | string[],
  nth: number,
  units: string[],
  unitStarts: number[] | null,
  voDur: number,
  fps: number
): number => {
  const needles = Array.isArray(needle) ? needle : [needle];
  for (const nd of needles) {
    const hits: number[] = [];
    units.forEach((u, i) => {
      if (u.includes(nd)) hits.push(i);
    });
    if (hits.length) {
      const idx = hits[Math.min(Math.max(nth, 0), hits.length - 1)];
      if (unitStarts && unitStarts[idx] !== undefined) return Math.round(unitStarts[idx]);
      // 无实测数据：按单元字符累计比例估算
      let acc = 0;
      for (let i = 0; i < idx; i++) acc += units[i].length;
      const total = units.reduce((a, u) => a + u.length, 0) || 1;
      return Math.round((acc / total) * voDur * fps);
    }
  }
  // 兜底：整词在全文中的比例位置；再兜不住就给语音中段
  for (const nd of needles) {
    const p = text_indexOf(units, nd);
    if (p >= 0) return Math.round(p * voDur * fps);
  }
  return Math.round(voDur * fps * 0.6);
};

// 在单元拼合全文里的比例位置
const text_indexOf = (units: string[], nd: string): number => {
  const full = units.join("");
  const pos = full.indexOf(nd);
  if (pos < 0) return -1;
  return pos / Math.max(full.length, 1);
};

export const makeVoSync = (text: string, voDur: number, fps: number): VoSync => {
  const tl = buildTimeline(text, voDur, fps);
  const clampIdx = (i: number) => Math.min(Math.max(i, 0), tl.count - 1);
  const units = splitUnits(text);
  return {
    count: tl.count,
    start: (idx: number) => tl.dispStarts[clampIdx(idx)],
    at: (idx: number, frac = 0) => {
      const i = clampIdx(idx);
      return Math.round(tl.dispStarts[i] + (tl.dispEnds[i] - tl.dispStarts[i]) * Math.min(Math.max(frac, 0), 1));
    },
    end: (idx: number) => tl.dispEnds[clampIdx(idx)],
    speechEnd: Math.round(voDur * fps),
    kw: (needle, nth = 0) => kwFrame(needle, nth, units, null, voDur, fps),
  };
};

/** 字幕条用：实测句帧直接映射展示句 */
export const buildTimelineFromFrames = (text: string, starts: number[], ends: number[]): Timeline => {
  const disp = splitDisplay(text);
  return { disp, dispStarts: [...starts], dispEnds: [...ends], count: disp.length };
};

/** 场景内使用的 hook 版本：优先用实测句帧 + 实测单元帧 */
export const useVoSync = (vo: VoProp, fps = 30): VoSync => {
  if (vo.starts && vo.ends && vo.starts.length) {
    const starts = [...vo.starts];
    const ends = [...vo.ends];
    const clampIdx = (i: number) => Math.min(Math.max(i, 0), starts.length - 1);
    const endOf = (i: number) => (i + 1 < starts.length ? starts[i + 1] : ends[clampIdx(i)]);
    const units = splitUnits(vo.text);
    return {
      count: starts.length,
      start: (idx: number) => starts[clampIdx(idx)],
      at: (idx: number, frac = 0) => {
        const i = clampIdx(idx);
        return Math.round(starts[i] + (endOf(i) - starts[i]) * Math.min(Math.max(frac, 0), 1));
      },
      end: (idx: number) => endOf(clampIdx(idx)),
      speechEnd: Math.round(ends[clampIdx(starts.length - 1)]),
      kw: (needle, nth = 0) => kwFrame(needle, nth, units, vo.unitStarts ?? null, vo.dur, fps),
    };
  }
  return makeVoSync(vo.text, vo.dur, fps);
};
