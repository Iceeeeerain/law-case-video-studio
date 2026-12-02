# 数据层：怎么换一个案例

所有内容集中在 `src/cases/art285.ts`（类型在 `src/types.ts`）。换案例时不要改场景组件，先换数据。

## 顶层 CaseData

```ts
CaseData {
  meta: { course, chapter, title, subtitle, caseNo, disclaimer }
  statutePoints: string[]                 // 法条四要素徽标
  statute?: { book, articleNo, articleName, clauses[], note }
  method?: { title, sub, steps[] }        // 七步法
  chains: ChainData[]                     // 每案一条事实链（3 个）
  focusList: FocusListData[]              // 每案争点
  elementsList: ElementsData[]            // 每案要件
  charges: ChargeData[]                   // 每案辨罪名
  verdicts: CaseVerdictData[]             // 每案结论/复盘
  compare?: CompareData                   // 三案对照
  conclusion?: ConclusionData             // 课堂结论
  outro?: OutroData                       // 片尾
}
```

## 事实链 ChainData

```ts
ChainData {
  caseTag, title, sub
  nodes: { name, role, tone }[]           // 人物/机构条
  links: string[]                         // 节点之间的箭头标签
  amounts: { label, value, tone, num?, unit? }[]  // 可数字滚动的数额
  story: StoryEvent[]                     // 事件卡
}

StoryEvent {
  tag, subject, text                      // 阶段、主语、完整事实句
  anchor: string                          // 念到这个词时卡片入场（sync.kw）
  node?: number                           // 高亮人物条第几个节点
  tone: Tone
  amounts?: { idx, anchor }[]             // 数额 chip 在念到 anchor 时出现
}
```

**anchor 的选择**：用讲解词里稳定、唯一的词（人名/动作/数额），不要用"首先""然后"这类会重复的词。`sync.kw()` 取第一个命中单元；需要第 n 个时传 `nth`。

## 争点 FocusListData

```ts
FocusListData { caseTag, items: { no, short, question }[] }
```

- `short` 是屏幕主行（关键词），`question` 是小字完整问题；
- FocusScene 锚 `第一/第二/第三/第四`；总数徽章锚 `三个/四个`。

## 要件 ElementsData

```ts
ElementsData {
  crime
  items: { label, detail, status: "ok"|"warn", icon?, note? }[]
  beats?: { rows: string[], punch?: string }
  punchline?: { title, sub }              // 仅案例一保留
}
```

- `rows` 是每行开始的关键词（按讲解词顺序）；`ElementsScene` 用 `sync.kw` 锚；
- `icon` 枚举：persons / collude / chat / grid / chain / company / eye / bug / coins / key；
- `detail` 是关键词组，不是完整句；完整论证交给配音/字幕；
- 判决结果**不要**放进来，判决属于 CaseVerdictScene。

## 辨罪名 ChargeData

```ts
ChargeData { caseTag, blocks: { tag, head, body }[] }
```

- `tag` 以 `排除` 开头时，ChargeScene 自动画红划 + ✕ 章；
- `body` 是完整分析句，用 `SweepText` 随配音扫出；
- 行序按讲解词顺序。

## 结论 CaseVerdictData

```ts
CaseVerdictData {
  caseTag
  conclusion: string                      // 本幕交付物，完整句
  verdict: string                         // 判决结果，本幕首次出现
  review: { short, full }[]               // 复盘卡（关键词 + 小字）
  highlight: string                       // 指导核心，落印
  beats?: { verdict, review: (string|null)[], highlight: string|null }
}
```

`review` 的 `beats` 用 `sync.kw` 锚；`highlight` 为空时用 `speechEnd+10`。

## 对照与结论

```ts
CompareData { title, sub, columns: { case, stuck, key, tone }[] }
ConclusionData { title, points: string[], law: string }
OutroData { message, credits, github? }
```

## 换案例检查清单

1. `meta.caseNo` / `disclaimer` 改成新案来源；
2. 三案 `chains` 的 `story` 时间、数额、人物与真实材料核对；
3. `focusList` 每案 3–4 个争点，`short` 控制在 12 字内；
4. `elementsList` 行序=讲解词顺序，`beats.rows` 与讲解词逐词对应；
5. `charges` 的排除/区分/竞合逻辑完整；
6. `verdicts` 的刑期/罚金/案号准确，判决只在此幕出现；
7. `compare` 每案一个"卡点"；
8. 跑 `npx tsc --noEmit`，再抽帧看版式。
