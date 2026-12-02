/**
 * 数据模型：整个工程「数据驱动」——
 * 换一个案例 = 新增一个 src/cases/*.ts 数据文件，组件层零改动。
 */

export type Tone = "gold" | "red" | "blue" | "green" | "amber" | "neutral";

/** 场景外壳信息，由分镜组装层注入 */
export interface ShellInfo {
  index: number;
  total: number;
  label: string;
  dur: number;
  course: string;
}

export interface VoProp {
  text: string;
  dur: number;
  /** 实测句起始帧（gen-vo 实测输出） */
  starts?: number[];
  /** 实测句结束帧 */
  ends?: number[];
  /** 实测逗号级单元起始帧（关键词级卡点 kw() 用） */
  unitStarts?: number[];
}

export interface SceneProps {
  caseData: CaseData;
  shell: ShellInfo;
  /** 本幕配音（文本用于逐句联动，dur 为秒） */
  vo: { text: string; dur: number };
}

export interface CaseMeta {
  course: string;
  chapter: string;
  title: string;
  subtitle: string;
  caseNo: string;
  disclaimer: string;
}

/** 案情摘要中的一段文字；hl = 高亮关键词 */
export interface SummaryRun {
  t: string;
  hl?: boolean;
  tone?: Tone;
}

export interface Party {
  name: string;
  role: string;
  note: string;
  tone: Tone;
}

export interface BriefData {
  summary: SummaryRun[];
  parties: Party[];
}

export interface TimelineItem {
  time: string;
  title: string;
  detail: string;
  tag: string;
  tone: Tone;
}

export interface FocusItem {
  no: string;
  question: string;
  /** 关键词短语（卡片主行；完整问题由配音与字幕承载） */
  short?: string;
  hint?: string;
}

export interface DebateData {
  proLabel: string;
  defLabel: string;
  pro: string[];
  def: string[];
}

export interface ElementItem {
  label: string;
  detail: string;
  status: "ok" | "doubt";
  /** 案情母题证据图标（回到现场举证） */
  icon?: "persons" | "collude" | "chat" | "grid" | "chain" | "company" | "eye" | "bug" | "coins" | "key";
}

export interface ElementsData {
  crime: string;
  items: ElementItem[];
  footnote?: string;
  punchline?: { title: string; sub: string };
  /** 节拍表：各行/金句锚定到讲解词关键词（kw 兜底为比例估算） */
  beats?: { rows?: (string | string[])[]; punch?: string | string[] };
}

export interface StatuteClause {
  tag: string;
  text: string;
}

export interface StatuteData {
  book: string;
  articleNo: string;
  articleName: string;
  clauses: StatuteClause[];
  note: string;
}

export interface LadderStep {
  name: string;
  law: string;
  result: string;
  highlight?: boolean;
}

export interface LadderData {
  title: string;
  subtitle: string;
  steps: LadderStep[];
}

export interface VerdictData {
  label: string;
  conclusion: string;
  basis: string[];
  reflections: string[];
}

export interface OutroData {
  next?: string;
  message: string;
  credits: string;
}

export interface InsightData {
  caseTag: string;
  keyword: string;
  keywordSub: string;
  points: { head: string; body: string }[];
  tone: "gold" | "blue" | "amber";
}


export interface FocusListData {
  caseTag: string;
  items: FocusItem[];
}

export interface ChargeBlock {
  tag: string;
  head: string;
  body: string;
}

export interface ChargeData {
  caseTag: string;
  blocks: ChargeBlock[];
}

export interface CaseVerdictData {
  caseTag: string;
  conclusion: string;
  verdict: string;
  /** 复盘易错点：short = 关键词主行，full = 完整表述（小字辅读） */
  review: { short: string; full?: string }[];
  highlight: string;
  /** 节拍表：结论块固定随开场句；其余块锚定到讲解词关键词（null = 自动） */
  beats?: { verdict?: string | string[]; review?: (string | string[] | null)[]; highlight?: string | string[] | null };
}

export interface CaseData {
  meta: CaseMeta;
  /** v2「正当防卫」单案例字段（可选） */
  brief?: BriefData;
  timeline?: TimelineItem[];
  focus?: FocusItem[];
  debate?: DebateData;
  elements?: ElementsData;
  statute?: StatuteData;
  ladder?: LadderData;
  verdict?: VerdictData;
  /** v3 多案例讲解片字段（可选） */
  statutePoints?: string[];
  method?: { title: string; sub?: string; steps: string[] };
  chains?: ChainData[];
  elementsList?: ElementsData[];
  compare?: { title: string; sub?: string; columns: CompareCol[] };
  conclusion?: { title: string; points: string[]; law: string };
  insights?: InsightData[];
  focusList?: FocusListData[];
  charges?: ChargeData[];
  verdicts?: CaseVerdictData[];
  outro?: OutroData;
}

export interface ChainNode {
  name: string;
  role: string;
  tone: Tone;
}

export interface ChainAmount {
  label: string;
  value: string;
  tone: Tone;
  /** 数字滚动目标值（有则计数入场） */
  num?: number;
  /** 计数单位后缀 */
  unit?: string;
}

/** 案情事实时间线事件（案情经过幕：事实先行，卡点由 anchor 关键词给出） */
export interface StoryEvent {
  /** 阶段标签：背景 / 合谋 / 作案 / 销赃… */
  tag: string;
  /** 主语（谁） */
  subject: string;
  /** 事实句（做了什么） */
  text: string;
  /** kw 锚点：念到这个词，事件卡入场 */
  anchor: string;
  /** 高亮的 actor 下标（关系条） */
  node?: number;
  tone: Tone;
  /** 事件内数额卡（idx 指向 chains.amounts） */
  amounts?: { idx: number; anchor: string }[];
}

export interface ChainData {
  caseTag: string;
  title: string;
  sub?: string;
  nodes: ChainNode[];
  links: string[];
  amounts: ChainAmount[];
  /** 事实时间线（案情经过幕） */
  story?: StoryEvent[];
}

export interface CompareCol {
  case: string;
  stuck: string;
  key: string;
  tone: Tone;
}
