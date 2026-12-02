import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F } from "../../theme";
import { countUp, EASE, pop, rise, stampIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { cameraTransform, CamShot } from "../../lib/camera";
import { useVoSync } from "../../lib/sync";
import { Shockwave } from "../fx";
import { hash } from "../fx";
import { SectionHeader } from "./SceneShell";
import type { ChainData, SceneProps } from "../../types";

/**
 * 分镜 8 · 案例三「爬虫泄洪」v3（嵌入视口专调版）：
 * 为 0.555 倍小剧场重新构图——元素放大、收拢到中央带，远看也清楚：
 * 左「Y公司/杨某」、中「反爬墙+权限标签+爬虫」、右「A公司P系统」，
 * 两个大计数器挂顶部，访问打点→泄洪粒子沿隧道冲进服务器，关停章砸落。
 * 节拍逐词锚定：自主研发→收费→中标→临时账号→数据价值→爬虫→高频访问→
 * 一千八百万条→关停→损失。
 */
export const FloodScene: React.FC<SceneProps & { data: ChainData; bare?: boolean }> = ({ caseData, shell, data, vo, bare = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = shell.dur;
  const sync = useVoSync(vo);

  // —— 关键词节拍 ——
  const factAt = sync.kw("先看事实");
  const sysAt = sync.kw("自主研发");
  const feeAt = sync.kw("收费方式");
  const yAt = sync.kw("中标");
  const acctAt = sync.kw("借用临时账号");
  const valAt = sync.kw("数据价值巨大");
  const crawlAt = sync.kw("用爬虫抓取");
  const hitAt = sync.kw("高频访问");
  const floodAt = sync.kw("一千八百余万条");
  const shutAt = sync.kw("被迫关停");
  const lossAt = sync.kw("损失服务费");

  // —— 运镜：6 键温和推移 ——
  const t = (f: number) => Math.min(0.99, Math.max(0, f / D));
  const CAM: CamShot[] = [
    { t: 0, x: 960, y: 560, z: 1.0 },
    { t: t(sysAt), x: 1360, y: 580, z: 1.08 },
    { t: t(yAt), x: 520, y: 590, z: 1.1 },
    { t: t(crawlAt), x: 950, y: 570, z: 1.14 },
    { t: t(floodAt), x: 1160, y: 600, z: 1.12 },
    { t: t(shutAt), x: 1420, y: 590, z: 1.08 },
    { t: t(lossAt + 10), x: 960, y: 570, z: 1.0 },
  ];
  const cam = cameraTransform(frame, D, CAM);

  const op = (at: number, dur = 12) =>
    interpolate(frame, [at, at + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 隧道凿穿 = 念"一千八百余万条"那一刻
  const tunnelP = interpolate(frame, [floodAt, floodAt + 26], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const status = frame < hitAt ? "green" : frame < shutAt ? "amber" : "off";

  // 高频访问打点（左→墙，大颗粒）
  const hitted = Array.from({ length: 22 }).map((_, i) => {
    const speed = 0.75 + hash(i, 51) * 0.5;
    const cycle = 34 / speed;
    const t0 = ((frame - hitAt - hash(i, 52) * cycle * 0.6) % cycle + cycle) % cycle;
    const p = t0 / cycle;
    if (frame < hitAt || frame > hitAt + 95 || p > 1) return null;
    const y = 430 + hash(i, 53) * 300;
    const x = 640 + p * (915 - 640);
    const o = p < 0.85 ? 0.85 : (1 - p) * 5;
    return p < 0.88 ? { x, y, o: Math.max(0, o) } : null;
  });
  // 数据泄洪（墙→服务器，沿隧道，大颗粒）
  const flood = Array.from({ length: 26 }).map((_, i) => {
    const cycle = 42 / (0.8 + hash(i, 61) * 0.5);
    const t0 = ((frame - floodAt - hash(i, 62) * cycle * 0.7) % cycle + cycle) % cycle;
    const p = t0 / cycle;
    if (frame < floodAt || frame > shutAt + 40 || p > 1) return null;
    const x = (1 - p) * (1 - p) * 980 + 2 * (1 - p) * p * 1200 + p * p * 1400;
    const y = (1 - p) * (1 - p) * 680 + 2 * (1 - p) * p * 830 + p * p * 585;
    return { x, y, o: 0.9 * Math.min(1, p * 6) };
  });

  // 案名卡片
  const titleIn = op(10, 16);
  const titleOut = 1 - interpolate(frame, [factAt, factAt + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#05060B" }}>
      {/* 案名卡片（仅完整模式） */}
      {bare ? null : (
        <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", opacity: Math.min(titleIn, titleOut), transform: `translateY(${(1 - titleIn) * 26}px)`, pointerEvents: "none", zIndex: 6 }}>
          <div style={{ textAlign: "center", background: "rgba(4,6,11,0.85)", border: `1px solid ${C.goldLine}`, borderRadius: 18, padding: "30px 56px" }}>
            <div style={{ fontSize: 20, color: C.gold, letterSpacing: 6, marginBottom: 12 }}>{data.caseTag}</div>
            <div style={{ fontFamily: F.kai, fontSize: 40, fontWeight: 900, letterSpacing: 3, maxWidth: 1240 }}>{data.title}</div>
            <div style={{ fontSize: 19, color: C.sub, marginTop: 12, letterSpacing: 2 }}>{data.sub}</div>
          </div>
        </div>
      )}
      {/* 标题栏固定（仅完整模式） */}
      {bare ? null : (
        <div style={{ position: "absolute", left: 96, top: 118, zIndex: 6 }}>
          <SectionHeader title="案情经过 · 案例三" sub={data.caseTag} />
        </div>
      )}

      <Sequence from={Math.round(hitAt)}>
        <Audio src={SFX.tick} volume={0.13} />
      </Sequence>
      <Sequence from={Math.round(floodAt)}>
        <Audio src={SFX.slash} volume={0.14} />
      </Sequence>
      <Sequence from={Math.round(shutAt)}>
        <Audio src={SFX.stamp} volume={0.18} />
      </Sequence>

      {/* 大计数器（舞台顶部两角，关停后淡出） */}
      <div style={{ position: "absolute", left: 140, top: 170, opacity: op(hitAt) * (1 - interpolate(frame, [shutAt + 12, shutAt + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) }}>
        <div style={{ fontSize: 22, color: C.sub, letterSpacing: 2 }}>48 小时高频访问</div>
        <div style={{ fontFamily: F.eng, fontSize: 62, fontWeight: 900, color: C.gold, marginTop: 2 }}>
          {countUp(frame, fps, Math.round(hitAt + 4), Math.max(1.5, (floodAt - hitAt - 8) / fps), 0, 60000)}
          <span style={{ fontSize: 26, color: C.sub, marginLeft: 10 }}>次</span>
        </div>
      </div>
      <div style={{ position: "absolute", right: 140, top: 170, textAlign: "right", opacity: op(floodAt + 12) * (1 - interpolate(frame, [shutAt + 12, shutAt + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) }}>
        <div style={{ fontSize: 22, color: C.sub, letterSpacing: 2 }}>非法下载数据</div>
        <div style={{ fontFamily: F.eng, fontSize: 62, fontWeight: 900, color: C.red, marginTop: 2 }}>
          {countUp(frame, fps, Math.round(floodAt + 16), Math.max(1.5, (shutAt - floodAt - 16) / fps), 0, 1800)}
          <span style={{ fontSize: 26, color: C.sub, marginLeft: 10 }}>万条</span>
        </div>
      </div>

      {/* 运镜舞台 */}
      <div style={{ position: "absolute", inset: 0, transform: cam, willChange: "transform" }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
          {/* —— 中央：反爬墙（加粗） —— */}
          <g opacity={op(crawlAt) * 0.95} transform={`translate(0, ${(1 - op(crawlAt)) * 30})`}>
            <rect x={920} y={300} width={60} height={500} fill={`${C.gold}22`} stroke={C.gold} strokeWidth={4} />
            {Array.from({ length: 8 }).map((_, i) => (
              <line key={i} x1={920} y1={360 + i * 56} x2={980} y2={360 + i * 56} stroke={`${C.gold}88`} strokeWidth={3} />
            ))}
          </g>
          <g opacity={op(crawlAt)}>
            <rect x={842} y={236} width={216} height={58} rx={10} fill="rgba(4,6,11,0.9)" stroke={`${C.gold}77`} strokeWidth={2} />
            <text x={950} y={275} textAnchor="middle" fill={C.gold} fontSize={30} fontWeight={800} fontFamily={F.sans}>反爬措施</text>
          </g>

          {/* 越权隧道 */}
          <path
            d="M 980,680 Q 1200,830 1400,585"
            stroke={`${C.red}DD`}
            strokeWidth={6}
            fill="none"
            pathLength={1}
            style={{ strokeDasharray: 1, strokeDashoffset: 1 - tunnelP, opacity: tunnelP > 0 ? 1 : 0 }}
          />
          {tunnelP > 0.95 ? (
            <text x={1190} y={880} textAnchor="middle" fill={C.red} fontSize={30} fontWeight={900} fontFamily={F.sans}>
              ↓ 绕过反爬 · 直取底层数据
            </text>
          ) : null}

          {/* —— 右：A公司 P系统（加大） —— */}
          <g opacity={op(sysAt)} transform={`translate(0, ${(1 - op(sysAt)) * 24})`}>
            <g opacity={status === "off" ? 0.45 : 1}>
              {[0, 1, 2].map((i) => (
                <g key={i}>
                  <rect x={1400} y={400 + i * 120} width={320} height={108} rx={12} stroke={C.blue} strokeWidth={4} fill="rgba(255,255,255,0.03)" />
                  <line x1={1436} y1={436 + i * 120} x2={1690} y2={436 + i * 120} stroke={`${C.blue}66`} strokeWidth={2.5} />
                  <circle cx={1682} cy={420 + i * 120} r={8} fill={status === "off" ? "#333" : status === "amber" ? C.amber : C.green} />
                </g>
              ))}
            </g>
            <text x={1560} y={358} textAnchor="middle" fill={C.blue} fontSize={32} fontWeight={800} fontFamily={F.sans}>A公司 P系统</text>
            <text x={1560} y={796} textAnchor="middle" fill={C.sub} fontSize={24} fontFamily={F.sans} opacity={op(feeAt)}>对外收费服务</text>
          </g>

          {/* 打点 / 泄洪粒子 */}
          {hitted.map((p, i) => (p ? <rect key={`h${i}`} x={p.x} y={p.y} width={20} height={20} rx={4} fill={`${C.blue}DD`} opacity={p.o} /> : null))}
          {flood.map((p, i) => (p ? <rect key={`f${i}`} x={p.x} y={p.y} width={22} height={22} rx={4} fill={`${C.red}EE`} opacity={p.o} /> : null))}

          {/* 关停冲击波（圆心对准印章） */}
          <Shockwave delay={shutAt} maxR={210} color={C.red} x="81.3%" y="53.1%" />
        </svg>

        {/* —— 左：Y公司 / 杨某（大字） —— */}
        <div style={{ position: "absolute", left: 140, top: 396, ...rise(frame, fps, Math.round(yAt), 20), opacity: op(yAt), textAlign: "left" }}>
          <div style={{ fontSize: 42, fontWeight: 900, color: C.red, letterSpacing: 2 }}>{data.nodes[1]?.name}</div>
          <div style={{ fontSize: 22, color: C.sub, marginTop: 10 }}>{data.nodes[1]?.role}</div>
          <div style={{ marginTop: 16, fontSize: 21, color: C.sub, border: `1px dashed ${C.line}`, borderRadius: 10, padding: "10px 18px", display: "inline-block", opacity: op(acctAt), whiteSpace: "nowrap" }}>
            {data.nodes[0]?.name} · {data.nodes[0]?.role}
          </div>
          <div style={{ marginTop: 24, fontSize: 24, lineHeight: 1.7, color: C.ink, maxWidth: 500, opacity: op(lossAt), transform: `translateY(${(1 - op(lossAt)) * 12}px)` }}>
            直接经济损失 <b style={{ fontFamily: F.eng, fontSize: 32, color: C.red }}>¥ {countUp(frame, fps, Math.round(lossAt + 6), Math.max(1, (sync.speechEnd - lossAt) / fps), 0, 90000)}</b>
            <span style={{ color: C.sub }}> —— 服务费损失 · 违法所得尚未实现</span>
          </div>
        </div>

        {/* 起意标签（念到爬虫后隐去） */}
        {frame >= valAt && frame < crawlAt + 24 ? (
          <div style={{ position: "absolute", left: 140, top: 316, ...pop(frame, fps, Math.round(valAt), 0.55), opacity: op(valAt) * (1 - interpolate(frame, [crawlAt + 4, crawlAt + 24], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })) }}>
            <span style={{ fontSize: 24, color: C.gold, background: "rgba(4,6,11,0.88)", border: `1px solid ${C.goldLine}`, borderRadius: 999, padding: "9px 22px", letterSpacing: 2, whiteSpace: "nowrap" }}>
              发现数据价值巨大 → 指示抓取
            </span>
          </div>
        ) : null}

        {/* 权限标签：贴墙左沿，大号 */}
        {["限时登录", "限查询条数", "限导出量"].map((label, i) => (
          <div key={label} style={{ position: "absolute", left: 700, top: 372 + i * 108, opacity: op(acctAt + i * 9), transform: `translateY(${(1 - op(acctAt + i * 9)) * 12}px)` }}>
            <span style={{ fontSize: 25, color: C.gold, background: "rgba(4,6,11,0.9)", border: `1px solid ${C.goldLine}`, borderRadius: 10, padding: "9px 20px", whiteSpace: "nowrap" }}>
              {label}
            </span>
          </div>
        ))}

        {/* 爬虫就位（大） */}
        {frame >= crawlAt ? (
          <div style={{ position: "absolute", left: 664, top: 664, textAlign: "center", ...pop(frame, fps, Math.round(crawlAt), 0.5) }}>
            <div style={{ width: 92, height: 92, borderRadius: "50%", background: "rgba(7,13,24,0.94)", border: `3px solid ${C.red}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 46 }}>🕷</div>
            <div style={{ marginTop: 8, fontSize: 24, color: C.red, letterSpacing: 2, whiteSpace: "nowrap" }}>爬虫抓取</div>
          </div>
        ) : null}

        {/* 关停印章：盖在 P系统身上（大） */}
        {frame >= shutAt ? (
          <div style={{ position: "absolute", left: 1400, top: 508, width: 320, textAlign: "center", ...stampIn(frame, fps, Math.round(shutAt)) }}>
            <span style={{ display: "inline-block", fontSize: 36, fontWeight: 900, color: C.red, border: `4px double ${C.red}`, borderRadius: 12, padding: "10px 28px", letterSpacing: 5, background: "rgba(4,6,11,0.85)", whiteSpace: "nowrap", transform: "rotate(-6deg)" }}>
              系统关停
            </span>
          </div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
