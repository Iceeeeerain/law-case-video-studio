import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, F, toneColor } from "../../theme";
import { countUp, EASE, pop, stampIn } from "../../lib/anim";
import { SFX } from "../../lib/audio";
import { cameraTransform, CamShot } from "../../lib/camera";
import { useVoSync } from "../../lib/sync";
import { Shockwave } from "../fx";
import { SceneShell, SectionHeader } from "./SceneShell";
import type { ChainData, SceneProps } from "../../types";

/**
 * 分镜 4 · 案例一「授权之门」（关键词级卡点 + 全程运镜）：
 * 每个元素在配音念到它的那一帧入场——
 * 报姓名→龚旭出场；念系统→系统立起；念账号密码→令牌亮出；
 * 念禁止→越界盖章；念合谋→卫梦龙出场；念交账号→钥匙飞渡；
 * 念异地登录→闸门抬起；念下载→数据流出；念出售→薛东东接赃；
 * 念违法所得→计数器滚动。镜头全程跟随讲解焦点推移。
 */
export const GateScene: React.FC<SceneProps & { data: ChainData; bare?: boolean }> = ({ caseData, shell, data, vo, bare = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const D = shell.dur;
  const sync = useVoSync(vo);

  // —— 关键词节拍（kw 未命中时自动退化为比例估算）——
  const factAt = sync.kw("先看事实");
  const gongXuAt = sync.kw("被告人龚旭");
  const sysAt = sync.kw("内部管理开发系统");
  const credAt = sync.kw("密码和令牌");
  const denyAt = sync.kw("明令禁止");
  const weiAt = sync.kw("事先合谋");
  const keyAt = sync.kw("交给他使用");
  const loginAt = sync.kw("异地登录");
  const cubeAt = sync.kw("查询并下载");
  const saleAt = sync.kw("网上出售");
  const cntAt = sync.kw("违法所得");

  // —— 运镜表：镜头始终停在正在讲解的焦点上 ——
  const t = (f: number) => Math.min(0.99, Math.max(0, f / D));
  const CAM: CamShot[] = [
    { t: 0, x: 960, y: 560, z: 1.0 },
    { t: t(gongXuAt), x: 700, y: 680, z: 1.16 },
    { t: t(sysAt), x: 660, y: 580, z: 1.2 },
    { t: t(denyAt), x: 960, y: 580, z: 1.22 },
    { t: t(weiAt), x: 1200, y: 690, z: 1.14 },
    { t: t(keyAt + 10), x: 960, y: 640, z: 1.16 },
    { t: t(loginAt), x: 960, y: 550, z: 1.24 },
    { t: t(cubeAt + 15), x: 1050, y: 640, z: 1.16 },
    { t: t(saleAt), x: 1400, y: 660, z: 1.14 },
    { t: t(cntAt), x: 960, y: 560, z: 1.05 },
    { t: 0.99, x: 960, y: 550, z: 1.02 },
  ];
  const cam = cameraTransform(frame, D, CAM);

  const op = (at: number, dur = 12) =>
    interpolate(frame, [at, at + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  // 闸门抬起 = 异地登录那一刻
  const gateLift = interpolate(frame, [loginAt, loginAt + 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });

  const bez = (t0: number, x0: number, y0: number, cx: number, cy: number, x1: number, y1: number) => ({
    x: (1 - t0) * (1 - t0) * x0 + 2 * (1 - t0) * t0 * cx + t0 * t0 * x1,
    y: (1 - t0) * (1 - t0) * y0 + 2 * (1 - t0) * t0 * cy + t0 * t0 * y1,
  });

  // 钥匙飞渡：龚旭 → 卫梦龙（跨过闸门）
  const keyDur = Math.max(20, loginAt - keyAt - 12);
  const keyP = interpolate(frame, [keyAt, keyAt + keyDur], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const key = bez(keyP, 645, 745, 940, 420, 1230, 760);

  // 数据外流：闸门 → 卫梦龙；销赃：卫梦龙 → 薛东东
  const cubes = [0, 1, 2].map((i) => {
    const t0 = cubeAt + i * 16;
    const p = interpolate(frame, [t0, t0 + 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    return bez(p, 960, 600, 1090, 470, 1230, 750);
  });
  const sales = [0, 1].map((i) => {
    const t0 = saleAt + i * 15;
    const p = interpolate(frame, [t0, t0 + 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    return bez(p, 1230, 760, 1420, 620, 1610, 780);
  });

  const Person: React.FC<{ x: number; y: number; name: string; role: string; tone: string; delay: number }> = ({ x, y, name, role, tone, delay }) => {
    const st = pop(frame, fps, Math.round(delay), 0.5);
    if (st.opacity <= 0.01) return null;
    return (
      <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) ${st.transform}`, opacity: st.opacity, textAlign: "center" }}>
        <div style={{ width: 54, height: 54, borderRadius: "50%", background: "rgba(7,13,24,0.85)", border: `2px solid ${tone}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25, fontWeight: 900, color: tone, margin: "0 auto" }}>
          {name.slice(0, 1)}
        </div>
        <div style={{ marginTop: 8, fontSize: 25, fontWeight: 800, letterSpacing: 2, whiteSpace: "nowrap" }}>{name}</div>
        <div style={{ marginTop: 3, fontSize: 17, color: C.sub, whiteSpace: "nowrap" }}>{role}</div>
      </div>
    );
  };

  // 案名卡片：报案例时居中亮出，念"先看事实"时退场
  const titleIn = op(10, 16);
  const titleOut = 1 - interpolate(frame, [factAt, factAt + 16], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const content = (
    <>
      <Sequence from={Math.round(gongXuAt)}>
        <Audio src={SFX.pop} volume={0.15} />
      </Sequence>
      <Sequence from={Math.round(denyAt)}>
        <Audio src={SFX.thud} volume={0.15} />
      </Sequence>
      <Sequence from={Math.round(keyAt)}>
        <Audio src={SFX.whoosh} volume={0.13} />
      </Sequence>
      <Sequence from={Math.round(loginAt)}>
        <Audio src={SFX.tick} volume={0.15} />
      </Sequence>
      <Sequence from={Math.round(cntAt)}>
        <Audio src={SFX.ding} volume={0.12} />
      </Sequence>

      {/* 标题栏固定（不随运镜） */}
      {bare ? null : (
        <div style={{ position: "absolute", left: 96, top: 118 }}>
          <SectionHeader title="案情经过 · 案例一" sub={data.caseTag} />
        </div>
      )}

      {/* 运镜舞台 */}
      <div style={{ position: "absolute", inset: 0, transform: cam, willChange: "transform" }}>
        <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute", inset: 0 }}>
          {/* 左右分区底色：念到系统/越界时分别亮起 */}
          <rect x={0} y={0} width={958} height={1080} fill="rgba(100,160,240,0.045)" opacity={op(sysAt)} />
          <rect x={962} y={0} width={958} height={1080} fill="rgba(232,99,79,0.04)" opacity={op(weiAt)} />

          {/* 系统边界 + 闸门（案情阶段只陈述事实，不作"侵入"判断） */}
          <g strokeWidth={5} opacity={op(sysAt) * 0.85} stroke={C.gold}>
            <line x1={960} y1={120} x2={960} y2={420} />
            <line x1={960} y1={780} x2={960} y2={860} />
          </g>
          {gateLift < 1 ? (
            <g opacity={op(sysAt) * (1 - gateLift * 0.55)}>
              <rect x={948} y={420 - gateLift * 340} width={24} height={360} fill={`${C.gold}30`} stroke={C.gold} strokeWidth={3} />
              {Array.from({ length: 6 }).map((_, i) => (
                <line key={i} x1={948} y1={450 + i * 60 - gateLift * 340} x2={972} y2={450 + i * 60 - gateLift * 340} stroke={`${C.gold}88`} strokeWidth={2} />
              ))}
            </g>
          ) : null}
          {gateLift > 0.3 ? <rect x={930} y={430} width={60} height={340} fill="rgba(246,210,122,0.1)" opacity={op(sysAt)} /> : null}

          {/* 内部管理开发系统（念到才立起） */}
          <g opacity={op(sysAt)} transform={`translate(0, ${(1 - op(sysAt)) * 24})`}>
            <g fill="none" stroke={C.blue} strokeWidth={3.5} opacity={0.9}>
              <rect x={560} y={440} width={170} height={260} rx={10} />
              <line x1={560} y1={500} x2={730} y2={500} />
              <line x1={560} y1={562} x2={730} y2={562} />
              <line x1={560} y1={624} x2={730} y2={624} />
              <line x1={560} y1={686} x2={730} y2={686} />
              <circle cx={590} cy={472} r={6} fill={C.blue} />
              <circle cx={590} cy={534} r={6} fill={C.blue} />
              <circle cx={590} cy={596} r={6} fill={C.blue} />
              <circle cx={590} cy={658} r={6} fill={C.blue} />
            </g>
            <text x={645} y={422} textAnchor="middle" fill={C.blue} fontSize={21} fontFamily={F.sans} opacity={0.9}>内部管理开发系统</text>
          </g>

          {/* 轨迹 */}
          <path d="M 645,745 Q 940,420 1230,760" stroke={`${C.gold}55`} strokeWidth={2.5} strokeDasharray="8 9" fill="none" opacity={frame >= keyAt ? 0.9 : 0} />
          <path d="M 1230,760 Q 1420,620 1610,780" stroke={`${C.red}50`} strokeWidth={2.5} strokeDasharray="8 9" fill="none" opacity={frame >= saleAt ? 0.9 : 0} />

          {/* 飞行钥匙 */}
          {keyP > 0.01 && keyP < 0.99 ? (
            <g transform={`translate(${key.x},${key.y}) rotate(${keyP * 40 - 20})`} opacity={op(keyAt, 6)}>
              <circle cx={-14} cy={0} r={11} stroke={C.gold} strokeWidth={4} fill="none" />
              <line x1={-3} y1={0} x2={22} y2={0} stroke={C.gold} strokeWidth={4} />
              <line x1={14} y1={0} x2={14} y2={9} stroke={C.gold} strokeWidth={3} />
              <line x1={21} y1={0} x2={21} y2={7} stroke={C.gold} strokeWidth={3} />
            </g>
          ) : null}

          {/* 下载/出售的数据块 */}
          {cubes.map((c, i) => {
            const t0 = cubeAt + i * 16;
            if (frame < t0 || frame > t0 + 34) return null;
            return <rect key={i} x={c.x - 13} y={c.y - 13} width={26} height={26} rx={5} fill={`${C.gold}CC`} opacity={0.92} />;
          })}
          {sales.map((s, i) => {
            const t0 = saleAt + i * 15;
            if (frame < t0 || frame > t0 + 30) return null;
            return <rect key={`s${i}`} x={s.x - 13} y={s.y - 13} width={26} height={26} rx={5} fill={`${C.red}CC`} opacity={0.92} />;
          })}

          {/* 登录冲击波（圆心对准闸门开口） */}
          <Shockwave delay={loginAt} maxR={210} color={C.gold} x="50%" y="55.5%" />
        </svg>

        {/* 公司规定（案情事实：门上贴的是"厂规"，不是法律结论——侵入的判断留给要件对照） */}
        {frame >= denyAt ? (
          <div style={{ position: "absolute", left: 0, right: 0, top: 306, display: "flex", justifyContent: "center" }}>
            <span style={{ fontSize: 24, fontWeight: 800, color: C.red, border: `1.5px solid ${C.red}77`, background: "rgba(4,6,11,0.85)", borderRadius: 10, padding: "10px 26px", letterSpacing: 3, whiteSpace: "nowrap", ...stampIn(frame, fps, Math.round(denyAt)) }}>
              公司规定 · 禁止私自下载非工作范围数据
            </span>
          </div>
        ) : null}

        {/* 分区标牌（置于标题栏下方，避免运镜时叠压） */}
        <div style={{ position: "absolute", left: 140, top: 320, opacity: op(sysAt), ...(() => { const p = pop(frame, fps, Math.round(sysAt), 0.6); return { transform: p.transform }; })() }}>
          <span style={{ fontSize: 22, color: C.blue, border: `1px solid ${C.blue}55`, background: "rgba(100,160,240,0.1)", borderRadius: 999, padding: "8px 22px", letterSpacing: 3, whiteSpace: "nowrap" }}>系统内 · 授权区</span>
        </div>
        <div style={{ position: "absolute", right: 140, top: 320, opacity: op(weiAt), ...(() => { const p = pop(frame, fps, Math.round(weiAt), 0.6); return { transform: p.transform }; })() }}>
          <span style={{ fontSize: 22, color: C.red, border: `1px solid ${C.red}55`, background: "rgba(232,99,79,0.08)", borderRadius: 999, padding: "8px 22px", letterSpacing: 3, whiteSpace: "nowrap" }}>系统外 · 未经授权</span>
        </div>

        {/* 账号/密码/令牌 三枚令牌：念到才逐枚亮出 */}
        {[
          { t: "账号", x: 500, at: sysAt + 14 },
          { t: "密码", x: 600, at: credAt },
          { t: "令牌", x: 700, at: credAt + 10 },
        ].map(({ t: label, x, at }) => {
          const p = pop(frame, fps, Math.round(at), 0.4);
          if (p.opacity <= 0.01) return null;
          return (
            <div key={label} style={{ position: "absolute", left: x, top: 712, transform: p.transform, opacity: p.opacity }}>
              <span style={{ fontSize: 20, fontFamily: F.eng, color: C.gold, background: "rgba(4,6,11,0.85)", border: `1px solid ${C.goldLine}`, borderRadius: 8, padding: "6px 14px" }}>{label}</span>
            </div>
          );
        })}

        {/* 违法所得计数器 */}
        <div style={{ position: "absolute", left: 0, right: 0, top: 148, textAlign: "center", ...pop(frame, fps, Math.round(cntAt), 0.6) }}>
          <div style={{ display: "inline-flex", alignItems: "baseline", gap: 18, background: "rgba(4,6,11,0.85)", border: `1px solid ${C.line}`, borderRadius: 14, padding: "14px 32px" }}>
            <span style={{ fontSize: 23, color: C.sub, letterSpacing: 3 }}>{data.amounts[0]?.label ?? "违法所得"}</span>
            <span style={{ fontFamily: F.eng, fontSize: 50, fontWeight: 900, color: C.red }}>
              ¥ {countUp(frame, fps, Math.round(cntAt + 6), (sync.speechEnd - cntAt) / fps, 0, 37000)}
            </span>
          </div>
        </div>

        {/* 人物（念到谁谁出场） */}
        <Person x={645} y={800} name={data.nodes[1]?.name ?? "龚旭"} role={data.nodes[1]?.role ?? ""} tone={toneColor.blue.main} delay={gongXuAt} />
        <Person x={1230} y={800} name={data.nodes[2]?.name ?? "卫梦龙"} role={data.nodes[2]?.role ?? ""} tone={toneColor.red.main} delay={weiAt} />
        <Person x={1610} y={800} name={data.nodes[3]?.name ?? "薛东东"} role={data.nodes[3]?.role ?? ""} tone={toneColor.amber.main} delay={saleAt} />

        {/* 案名卡片 */}
        {bare ? null : (
          <div style={{ position: "absolute", left: 0, right: 0, top: 380, display: "flex", justifyContent: "center", opacity: Math.min(titleIn, titleOut), transform: `translateY(${(1 - titleIn) * 26}px)`, pointerEvents: "none" }}>
            <div style={{ textAlign: "center", background: "rgba(4,6,11,0.78)", border: `1px solid ${C.goldLine}`, borderRadius: 18, padding: "30px 56px" }}>
              <div style={{ fontSize: 20, color: C.gold, letterSpacing: 6, marginBottom: 12 }}>{data.caseTag}</div>
              <div style={{ fontFamily: F.kai, fontSize: 42, fontWeight: 900, letterSpacing: 3 }}>{data.title}</div>
              <div style={{ fontSize: 19, color: C.sub, marginTop: 12, letterSpacing: 2 }}>{data.sub}</div>
            </div>
          </div>
        )}
      </div>
    </>
  );
  return bare ? (
    <AbsoluteFill style={{ background: "#05060B" }}>{content}</AbsoluteFill>
  ) : (
    <SceneShell shell={shell} bleed>{content}</SceneShell>
  );
};
