import {
  LINE_POSITION_NAMES,
  TRIGRAMS,
  changedHexagram,
  hexagramByCode,
  nuclearHexagram,
  type Hexagram,
  type Trigram,
  type TrigramKey,
} from './hexagrams.ts';

export type FiveElement = '木' | '火' | '土' | '金' | '水';

export type MeihuaMode = 'time' | 'number' | 'count' | 'text' | 'direction';

export type DirectionKey =
  | 'north'
  | 'northeast'
  | 'east'
  | 'southeast'
  | 'south'
  | 'southwest'
  | 'west'
  | 'northwest';

export interface MeihuaStep {
  label: string;
  detail: string;
}

export type BodyUseRelationKind =
  | 'bihe'
  | 'use-generates-body'
  | 'body-overcomes-use'
  | 'body-generates-use'
  | 'use-overcomes-body';

export interface BodyUseRelation {
  kind: BodyUseRelationKind;
  label: string;
  verdict: string;
  description: string;
}

export interface LunarTimeInfo {
  lunarYear: number;
  yearGanZhi: string;
  yearBranch: string;
  yearBranchNumber: number;
  lunarMonth: number;
  isLeapMonth: boolean;
  lunarDay: number;
  hourBranch: string;
  hourBranchNumber: number;
  label: string;
}

/** Serializable snapshot persisted alongside a cast reading. */
export interface MeihuaSnapshot {
  /** Omitted in older snapshots created when only time casting existed. */
  mode?: MeihuaMode;
  lunar: LunarTimeInfo;
  upperSum: number;
  lowerSum: number;
  /** Xiantian Bagua number 1..8 for upper trigram. */
  upperNumber: number;
  /** Xiantian Bagua number 1..8 for lower trigram. */
  lowerNumber: number;
  /** Moving line numbered 1 (初爻) to 6 (上爻). */
  movingLine: number;
  /** Compact summary of the user input used to derive the hexagram. */
  inputSummary?: string;
  /** Derivation steps shown in the detail panel. */
  steps?: MeihuaStep[];
}

export interface MeihuaReading {
  mode: MeihuaMode;
  snapshot: MeihuaSnapshot;
  base: Hexagram;
  nuclear: Hexagram;
  changed: Hexagram;
  /** Which half of the base hexagram is 体 (static, without the moving line). */
  bodyPosition: 'upper' | 'lower';
  bodyTrigram: Trigram;
  useTrigram: Trigram;
  changedUseTrigram: Trigram;
  bodyElement: FiveElement;
  useElement: FiveElement;
  nuclearUpperElement: FiveElement;
  nuclearLowerElement: FiveElement;
  changedUseElement: FiveElement;
  baseRelation: BodyUseRelation;
  nuclearUpperRelation: BodyUseRelation;
  nuclearLowerRelation: BodyUseRelation;
  changedRelation: BodyUseRelation;
}

export const MEIHUA_MODES: readonly MeihuaMode[] = ['time', 'number', 'count', 'text', 'direction'];

export const MEIHUA_MODE_LABELS: Record<MeihuaMode, string> = {
  time: '时间',
  number: '数字',
  count: '物声',
  text: '字数',
  direction: '方位',
};

export const MEIHUA_MODE_TITLES: Record<MeihuaMode, string> = {
  time: '时间起卦',
  number: '数字起卦',
  count: '物声起卦',
  text: '字数起卦',
  direction: '方位起卦',
};

export interface MeihuaObjectOption {
  trigram: TrigramKey;
  label: string;
  shortLabel: string;
}

export const MEIHUA_OBJECT_OPTIONS: readonly MeihuaObjectOption[] = [
  { trigram: 'qian', shortLabel: '乾 · 天', label: '乾（天 · 老人 / 官员 / 金属 / 圆形）' },
  { trigram: 'dui', shortLabel: '兑 · 泽', label: '兑（泽 · 少女 / 喜悦 / 口舌 / 乐器）' },
  { trigram: 'li', shortLabel: '离 · 火', label: '离（火 · 中女 / 灯光 / 文书 / 电子）' },
  { trigram: 'zhen', shortLabel: '震 · 雷', label: '震（雷 · 长男 / 声响 / 车辆 / 动木）' },
  { trigram: 'xun', shortLabel: '巽 · 风', label: '巽（风 · 长女 / 花草 / 书信 / 细长）' },
  { trigram: 'kan', shortLabel: '坎 · 水', label: '坎（水 · 中男 / 雨水 / 黑色 / 流动）' },
  { trigram: 'gen', shortLabel: '艮 · 山', label: '艮（山 · 少男 / 门墙 / 静止 / 狗石）' },
  { trigram: 'kun', shortLabel: '坤 · 地', label: '坤（地 · 老母 / 众人 / 布帛 / 方形）' },
];

export interface MeihuaDirectionOption {
  key: DirectionKey;
  label: string;
  shortLabel: string;
  trigram: TrigramKey;
}

/** Houtian Bagua directional correspondences (后天八卦方位). */
export const MEIHUA_DIRECTION_OPTIONS: readonly MeihuaDirectionOption[] = [
  { key: 'north', shortLabel: '正北', label: '正北（坎水）', trigram: 'kan' },
  { key: 'northeast', shortLabel: '东北', label: '东北（艮山）', trigram: 'gen' },
  { key: 'east', shortLabel: '正东', label: '正东（震雷）', trigram: 'zhen' },
  { key: 'southeast', shortLabel: '东南', label: '东南（巽风）', trigram: 'xun' },
  { key: 'south', shortLabel: '正南', label: '正南（离火）', trigram: 'li' },
  { key: 'southwest', shortLabel: '西南', label: '西南（坤地）', trigram: 'kun' },
  { key: 'west', shortLabel: '正西', label: '正西（兑泽）', trigram: 'dui' },
  { key: 'northwest', shortLabel: '西北', label: '西北（乾天）', trigram: 'qian' },
];

/** Xiantian Bagua sequence (先天八卦数): 乾1 兑2 离3 震4 巽5 坎6 艮7 坤8. */
export const XIANTIAN_ORDER: readonly TrigramKey[] = [
  'qian',
  'dui',
  'li',
  'zhen',
  'xun',
  'kan',
  'gen',
  'kun',
];

export const TRIGRAM_ELEMENT: Record<TrigramKey, FiveElement> = {
  qian: '金',
  dui: '金',
  li: '火',
  zhen: '木',
  xun: '木',
  kan: '水',
  gen: '土',
  kun: '土',
};

const HEAVENLY_STEMS = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'] as const;
const EARTHLY_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const;

const LUNAR_MONTH_NAMES = [
  '正月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '冬月',
  '腊月',
] as const;

const LUNAR_DAY_DIGITS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'] as const;

const GENERATES: Record<FiveElement, FiveElement> = {
  木: '火',
  火: '土',
  土: '金',
  金: '水',
  水: '木',
};

const OVERCOMES: Record<FiveElement, FiveElement> = {
  木: '土',
  土: '水',
  水: '火',
  火: '金',
  金: '木',
};

const CHINESE_MONTH_MAP: Record<string, number> = {
  正: 1,
  一: 1,
  二: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
  十一: 11,
  冬: 11,
  十二: 12,
  腊: 12,
};

function positiveMod(value: number, modulus: number): number {
  return ((value % modulus) + modulus) % modulus;
}

/** Remainder in 1..modulus, where exact multiples return `modulus`. */
export function modOneBased(value: number, modulus: number): number {
  return positiveMod(value - 1, modulus) + 1;
}

function formatModStep(value: number, modulus: number, result: number): string {
  return value % modulus === 0
    ? `${value} ÷ ${modulus} 整除取 ${result}`
    : `${value} ÷ ${modulus} 余 ${result}`;
}

export function trigramByXiantianNumber(number: number): Trigram {
  const key = XIANTIAN_ORDER[number - 1];
  if (!key) {
    throw new Error(`Invalid Xiantian trigram number: ${number}`);
  }
  return TRIGRAMS[key];
}

export function xiantianNumberOf(trigram: Trigram): number {
  return XIANTIAN_ORDER.indexOf(trigram.key) + 1;
}

export function elementOf(trigram: Trigram): FiveElement {
  return TRIGRAM_ELEMENT[trigram.key];
}

export function countMeaningfulChars(text: string): number {
  const cleaned = text.replace(/[\s\p{P}\p{S}]+/gu, '');
  return Array.from(cleaned).length;
}

export function compareBodyUse(body: FiveElement, use: FiveElement): BodyUseRelation {
  if (body === use) {
    return {
      kind: 'bihe',
      label: '比和',
      verdict: '吉',
      description: '体用同气，势均协和，顺遂相助。',
    };
  }
  if (GENERATES[use] === body) {
    return {
      kind: 'use-generates-body',
      label: '用生体',
      verdict: '大吉',
      description: '外力生扶主体，多得机遇与助力。',
    };
  }
  if (OVERCOMES[body] === use) {
    return {
      kind: 'body-overcomes-use',
      label: '体克用',
      verdict: '小吉',
      description: '主体可制外境，费力经营终可成事。',
    };
  }
  if (GENERATES[body] === use) {
    return {
      kind: 'body-generates-use',
      label: '体生用',
      verdict: '泄气',
      description: '主体付出消耗较多，宜防精力或资财外泄。',
    };
  }
  return {
    kind: 'use-overcomes-body',
    label: '用克体',
    verdict: '凶',
    description: '外部阻力较重，宜守正待时，切忌冒进。',
  };
}

export function formatLunarDay(day: number): string {
  if (day <= 10) return `初${LUNAR_DAY_DIGITS[day - 1]}`;
  if (day < 20) return `十${LUNAR_DAY_DIGITS[day - 11]}`;
  if (day === 20) return '二十';
  if (day < 30) return `廿${LUNAR_DAY_DIGITS[day - 21]}`;
  return '三十';
}

export function formatLunarLabel(info: Omit<LunarTimeInfo, 'label'>): string {
  const monthName = `${info.isLeapMonth ? '闰' : ''}${LUNAR_MONTH_NAMES[info.lunarMonth - 1] ?? `${info.lunarMonth}月`}`;
  const dayName = formatLunarDay(info.lunarDay);
  return `${info.yearGanZhi}年 ${monthName}${dayName} ${info.hourBranch}时`;
}

function parseMonthPart(raw: string): { month: number; isLeap: boolean } {
  const isLeap = /bis|闰/i.test(raw);
  const numeric = parseInt(raw, 10);
  if (!Number.isNaN(numeric) && numeric >= 1 && numeric <= 12) {
    return { month: numeric, isLeap };
  }
  const stripped = raw.replace(/闰|月/g, '').trim();
  const mapped = CHINESE_MONTH_MAP[stripped];
  if (mapped) {
    return { month: mapped, isLeap };
  }
  throw new Error(`Unable to parse Chinese lunar month: ${raw}`);
}

/**
 * Extracts Chinese lunar year/month/day and Earthly Branch hour from a Date
 * using the browser's built-in Chinese calendar formatter.
 *
 * Follows traditional 子初换日: 23:00–23:59 begins the next lunar day's 子时.
 */
export function extractLunarTime(date: Date): LunarTimeInfo {
  const hour = date.getHours();
  const hourBranchIndex = Math.floor(((hour + 1) % 24) / 2);
  const hourBranch = EARTHLY_BRANCHES[hourBranchIndex];
  const hourBranchNumber = hourBranchIndex + 1;

  // 23:00 starts the next day's 子时 in traditional Chinese timekeeping.
  const effectiveDate = hour === 23 ? new Date(date.getTime() + 60 * 60 * 1000) : date;

  const formatter = new Intl.DateTimeFormat('en-US-u-ca-chinese', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  const parts = formatter.formatToParts(effectiveDate);
  const relatedYearRaw = parts.find((part) => (part.type as string) === 'relatedYear')?.value;
  const yearRaw = parts.find((part) => part.type === 'year')?.value;
  const monthRaw = parts.find((part) => part.type === 'month')?.value;
  const dayRaw = parts.find((part) => part.type === 'day')?.value;

  const parsedYear = parseInt(relatedYearRaw ?? yearRaw ?? '', 10);
  const lunarYear = Number.isNaN(parsedYear) ? effectiveDate.getFullYear() : parsedYear;
  const { month: lunarMonth, isLeap: isLeapMonth } = parseMonthPart(monthRaw ?? '1');
  const lunarDay = parseInt(dayRaw ?? '1', 10);

  const stemIndex = positiveMod(lunarYear - 4, 10);
  const branchIndex = positiveMod(lunarYear - 4, 12);
  const yearBranch = EARTHLY_BRANCHES[branchIndex];
  const yearGanZhi = `${HEAVENLY_STEMS[stemIndex]}${yearBranch}`;
  const yearBranchNumber = branchIndex + 1;

  const baseInfo = {
    lunarYear,
    yearGanZhi,
    yearBranch,
    yearBranchNumber,
    lunarMonth,
    isLeapMonth,
    lunarDay,
    hourBranch,
    hourBranchNumber,
  };
  return {
    ...baseInfo,
    label: formatLunarLabel(baseInfo),
  };
}

function assertPositiveInt(value: number, name: string): number {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
  return value;
}

function buildTimeSteps(snapshot: MeihuaSnapshot, upper: Trigram, lower: Trigram): MeihuaStep[] {
  const { lunar, upperSum, lowerSum, upperNumber, lowerNumber, movingLine } = snapshot;
  return [
    {
      label: '农历时辰',
      detail: `${lunar.label}（${lunar.yearBranch}年=${lunar.yearBranchNumber}，${lunar.isLeapMonth ? '闰' : ''}${lunar.lunarMonth}月=${lunar.lunarMonth}，${lunar.lunarDay}日=${lunar.lunarDay}，${lunar.hourBranch}时=${lunar.hourBranchNumber}）`,
    },
    {
      label: '上卦',
      detail: `${lunar.yearBranchNumber} + ${lunar.lunarMonth} + ${lunar.lunarDay} = ${upperSum}，${formatModStep(upperSum, 8, upperNumber)} → ${upper.name}（${upper.nature}）`,
    },
    {
      label: '下卦',
      detail: `${upperSum} + ${lunar.hourBranchNumber} = ${lowerSum}，${formatModStep(lowerSum, 8, lowerNumber)} → ${lower.name}（${lower.nature}）`,
    },
    {
      label: '动爻',
      detail: `${formatModStep(lowerSum, 6, movingLine)} → ${LINE_POSITION_NAMES[movingLine - 1]}动`,
    },
  ];
}

/** Builds a time-based Mei Hua reading from an already extracted LunarTimeInfo. */
export function castMeihuaFromLunarTime(lunar: LunarTimeInfo): MeihuaReading {
  const upperSum = lunar.yearBranchNumber + lunar.lunarMonth + lunar.lunarDay;
  const lowerSum = upperSum + lunar.hourBranchNumber;
  const upperNumber = modOneBased(upperSum, 8);
  const lowerNumber = modOneBased(lowerSum, 8);
  const movingLine = modOneBased(lowerSum, 6);
  const upper = trigramByXiantianNumber(upperNumber);
  const lower = trigramByXiantianNumber(lowerNumber);
  const snapshot: MeihuaSnapshot = {
    mode: 'time',
    lunar,
    upperSum,
    lowerSum,
    upperNumber,
    lowerNumber,
    movingLine,
    inputSummary: lunar.label,
  };
  snapshot.steps = buildTimeSteps(snapshot, upper, lower);
  return resolveMeihuaReading(snapshot);
}

/** 1. 时间起卦 (年月日时起卦). */
export function castMeihuaByTime(timestamp: number): MeihuaReading {
  return castMeihuaFromLunarTime(extractLunarTime(new Date(timestamp)));
}

/**
 * 2. 数字起卦 (报数 / 笔画数起卦).
 * With two numbers: 上卦 = first % 8, 下卦 = second % 8, 动爻 = (first + second + 时支) % 6.
 * With an optional third number: 动爻 = (first + second + third) % 6.
 */
export function castMeihuaByNumbers(
  first: number,
  second: number,
  timestamp: number,
  third?: number,
): MeihuaReading {
  return castMeihuaByNumbersWithLunar(first, second, extractLunarTime(new Date(timestamp)), third);
}

export function castMeihuaByNumbersWithLunar(
  first: number,
  second: number,
  lunar: LunarTimeInfo,
  third?: number,
): MeihuaReading {
  assertPositiveInt(first, 'first');
  assertPositiveInt(second, 'second');
  if (third !== undefined) {
    assertPositiveInt(third, 'third');
  }

  const upperNumber = modOneBased(first, 8);
  const lowerNumber = modOneBased(second, 8);
  const movingSum =
    third !== undefined ? first + second + third : first + second + lunar.hourBranchNumber;
  const movingLine = modOneBased(movingSum, 6);
  const upper = trigramByXiantianNumber(upperNumber);
  const lower = trigramByXiantianNumber(lowerNumber);

  const inputSummary =
    third !== undefined ? `报数 ${first}、${second}、${third}` : `报数 ${first}、${second}（加${lunar.hourBranch}时）`;

  const snapshot: MeihuaSnapshot = {
    mode: 'number',
    lunar,
    upperSum: first,
    lowerSum: movingSum,
    upperNumber,
    lowerNumber,
    movingLine,
    inputSummary,
    steps: [
      {
        label: '取数方式',
        detail:
          third !== undefined
            ? `三数起卦：${first}、${second}、${third}`
            : `两数加时：${first}、${second}，配${lunar.hourBranch}时（=${lunar.hourBranchNumber}）`,
      },
      {
        label: '上卦',
        detail: `${formatModStep(first, 8, upperNumber)} → ${upper.name}（${upper.nature}）`,
      },
      {
        label: '下卦',
        detail: `${formatModStep(second, 8, lowerNumber)} → ${lower.name}（${lower.nature}）`,
      },
      {
        label: '动爻',
        detail:
          third !== undefined
            ? `${first} + ${second} + ${third} = ${movingSum}，${formatModStep(movingSum, 6, movingLine)} → ${LINE_POSITION_NAMES[movingLine - 1]}动`
            : `${first} + ${second} + ${lunar.hourBranchNumber} = ${movingSum}，${formatModStep(movingSum, 6, movingLine)} → ${LINE_POSITION_NAMES[movingLine - 1]}动`,
      },
    ],
  };

  return resolveMeihuaReading(snapshot);
}

/**
 * 3. 物数 / 声数起卦 (观物占 / 声音占).
 * 上卦 = count % 8, 下卦 = 时支 % 8, 动爻 = (count + 时支) % 6.
 */
export function castMeihuaByCount(
  count: number,
  timestamp: number,
  note?: string,
): MeihuaReading {
  return castMeihuaByCountWithLunar(count, extractLunarTime(new Date(timestamp)), note);
}

export function castMeihuaByCountWithLunar(
  count: number,
  lunar: LunarTimeInfo,
  note?: string,
): MeihuaReading {
  assertPositiveInt(count, 'count');
  const trimmedNote = note?.trim();

  const upperNumber = modOneBased(count, 8);
  const lowerNumber = modOneBased(lunar.hourBranchNumber, 8);
  const movingSum = count + lunar.hourBranchNumber;
  const movingLine = modOneBased(movingSum, 6);
  const upper = trigramByXiantianNumber(upperNumber);
  const lower = trigramByXiantianNumber(lowerNumber);

  const inputSummary = trimmedNote
    ? `${trimmedNote}（数 ${count} · ${lunar.hourBranch}时）`
    : `物声数 ${count}（${lunar.hourBranch}时）`;

  const snapshot: MeihuaSnapshot = {
    mode: 'count',
    lunar,
    upperSum: count,
    lowerSum: movingSum,
    upperNumber,
    lowerNumber,
    movingLine,
    inputSummary,
    steps: [
      {
        label: '所观物声',
        detail: trimmedNote
          ? `${trimmedNote}（数=${count}），配${lunar.hourBranch}时（=${lunar.hourBranchNumber}）`
          : `物/声数=${count}，配${lunar.hourBranch}时（=${lunar.hourBranchNumber}）`,
      },
      {
        label: '上卦',
        detail: `${formatModStep(count, 8, upperNumber)} → ${upper.name}（${upper.nature}）`,
      },
      {
        label: '下卦',
        detail: `${lunar.hourBranch}时=${lunar.hourBranchNumber}，${formatModStep(lunar.hourBranchNumber, 8, lowerNumber)} → ${lower.name}（${lower.nature}）`,
      },
      {
        label: '动爻',
        detail: `${count} + ${lunar.hourBranchNumber} = ${movingSum}，${formatModStep(movingSum, 6, movingLine)} → ${LINE_POSITION_NAMES[movingLine - 1]}动`,
      },
    ],
  };

  return resolveMeihuaReading(snapshot);
}

/**
 * 4. 字数起卦 (字占平分法).
 * Strips whitespace & punctuation; splits chars with first half <= second half (天轻地重).
 * 上卦 = firstHalf % 8, 下卦 = secondHalf % 8, 动爻 = (total + 时支) % 6.
 */
export function castMeihuaByText(text: string, timestamp: number): MeihuaReading {
  return castMeihuaByTextWithLunar(text, extractLunarTime(new Date(timestamp)));
}

export function castMeihuaByTextWithLunar(text: string, lunar: LunarTimeInfo): MeihuaReading {
  const cleaned = text.replace(/[\s\p{P}\p{S}]+/gu, '');
  const chars = Array.from(cleaned);
  if (chars.length < 2) {
    throw new Error('字数起卦至少需要 2 个有效字');
  }

  const total = chars.length;
  const firstHalf = Math.floor(total / 2);
  const secondHalf = total - firstHalf;
  const upperText = chars.slice(0, firstHalf).join('');
  const lowerText = chars.slice(firstHalf).join('');

  const upperNumber = modOneBased(firstHalf, 8);
  const lowerNumber = modOneBased(secondHalf, 8);
  const movingSum = total + lunar.hourBranchNumber;
  const movingLine = modOneBased(movingSum, 6);
  const upper = trigramByXiantianNumber(upperNumber);
  const lower = trigramByXiantianNumber(lowerNumber);

  const preview = total > 12 ? `${chars.slice(0, 12).join('')}…` : cleaned;
  const inputSummary = `「${preview}」共 ${total} 字（前 ${firstHalf} 后 ${secondHalf}）`;

  const snapshot: MeihuaSnapshot = {
    mode: 'text',
    lunar,
    upperSum: firstHalf,
    lowerSum: movingSum,
    upperNumber,
    lowerNumber,
    movingLine,
    inputSummary,
    steps: [
      {
        label: '起卦字句',
        detail: `「${preview}」去标点共 ${total} 字（前轻后重：前 ${firstHalf} 字 / 后 ${secondHalf} 字），配${lunar.hourBranch}时（=${lunar.hourBranchNumber}）`,
      },
      {
        label: '上卦',
        detail: `前半「${upperText}」${firstHalf} 字，${formatModStep(firstHalf, 8, upperNumber)} → ${upper.name}（${upper.nature}）`,
      },
      {
        label: '下卦',
        detail: `后半「${lowerText}」${secondHalf} 字，${formatModStep(secondHalf, 8, lowerNumber)} → ${lower.name}（${lower.nature}）`,
      },
      {
        label: '动爻',
        detail: `${total} + ${lunar.hourBranchNumber} = ${movingSum}，${formatModStep(movingSum, 6, movingLine)} → ${LINE_POSITION_NAMES[movingLine - 1]}动`,
      },
    ],
  };

  return resolveMeihuaReading(snapshot);
}

/**
 * 5. 方位起卦 (端法后天起卦：观物象为上卦，所在后天方位为下卦，合先天卦数与时支定动爻).
 */
export function castMeihuaByDirection(
  objectTrigramKey: TrigramKey,
  directionKey: DirectionKey,
  timestamp: number,
): MeihuaReading {
  return castMeihuaByDirectionWithLunar(
    objectTrigramKey,
    directionKey,
    extractLunarTime(new Date(timestamp)),
  );
}

export function castMeihuaByDirectionWithLunar(
  objectTrigramKey: TrigramKey,
  directionKey: DirectionKey,
  lunar: LunarTimeInfo,
): MeihuaReading {
  const objectOption = MEIHUA_OBJECT_OPTIONS.find((item) => item.trigram === objectTrigramKey);
  const directionOption = MEIHUA_DIRECTION_OPTIONS.find((item) => item.key === directionKey);
  if (!objectOption || !directionOption) {
    throw new Error('Invalid trigram or direction for Mei Hua direction casting');
  }

  const upper = TRIGRAMS[objectOption.trigram];
  const lower = TRIGRAMS[directionOption.trigram];
  const upperNumber = xiantianNumberOf(upper);
  const lowerNumber = xiantianNumberOf(lower);
  const movingSum = upperNumber + lowerNumber + lunar.hourBranchNumber;
  const movingLine = modOneBased(movingSum, 6);

  const inputSummary = `${objectOption.shortLabel} · ${directionOption.shortLabel}（${lower.name}）· ${lunar.hourBranch}时`;

  const snapshot: MeihuaSnapshot = {
    mode: 'direction',
    lunar,
    upperSum: upperNumber,
    lowerSum: movingSum,
    upperNumber,
    lowerNumber,
    movingLine,
    inputSummary,
    steps: [
      {
        label: '端法取象',
        detail: `所见物象取${objectOption.label}，所在方位取${directionOption.label}，配${lunar.hourBranch}时（=${lunar.hourBranchNumber}）`,
      },
      {
        label: '上卦（物象）',
        detail: `${upper.name}（${upper.nature} · 先天数 ${upperNumber}）`,
      },
      {
        label: '下卦（方位）',
        detail: `${directionOption.shortLabel}属${lower.name}（${lower.nature} · 先天数 ${lowerNumber}）`,
      },
      {
        label: '动爻',
        detail: `${upperNumber} + ${lowerNumber} + ${lunar.hourBranchNumber} = ${movingSum}，${formatModStep(movingSum, 6, movingLine)} → ${LINE_POSITION_NAMES[movingLine - 1]}动`,
      },
    ],
  };

  return resolveMeihuaReading(snapshot);
}

export function meihuaStepsOf(reading: MeihuaReading): MeihuaStep[] {
  if (reading.snapshot.steps && reading.snapshot.steps.length > 0) {
    return reading.snapshot.steps;
  }
  return buildTimeSteps(reading.snapshot, reading.base.upper, reading.base.lower);
}

/** Reconstructs the full derived Mei Hua reading (hexagrams + 体用生克) from a stored snapshot. */
export function resolveMeihuaReading(snapshot: MeihuaSnapshot): MeihuaReading {
  const mode: MeihuaMode = snapshot.mode ?? 'time';
  const upper = trigramByXiantianNumber(snapshot.upperNumber);
  const lower = trigramByXiantianNumber(snapshot.lowerNumber);
  const base = hexagramByCode((upper.code << 3) | lower.code);
  const nuclear = nuclearHexagram(base);
  const changed = changedHexagram(base, snapshot.movingLine);

  // Moving line in lines 1-3 -> lower trigram is 用, upper trigram is 体.
  // Moving line in lines 4-6 -> upper trigram is 用, lower trigram is 体.
  const bodyPosition: 'upper' | 'lower' = snapshot.movingLine <= 3 ? 'upper' : 'lower';
  const bodyTrigram = bodyPosition === 'upper' ? base.upper : base.lower;
  const useTrigram = bodyPosition === 'upper' ? base.lower : base.upper;
  const changedUseTrigram = bodyPosition === 'upper' ? changed.lower : changed.upper;

  const bodyElement = elementOf(bodyTrigram);
  const useElement = elementOf(useTrigram);
  const nuclearUpperElement = elementOf(nuclear.upper);
  const nuclearLowerElement = elementOf(nuclear.lower);
  const changedUseElement = elementOf(changedUseTrigram);

  return {
    mode,
    snapshot,
    base,
    nuclear,
    changed,
    bodyPosition,
    bodyTrigram,
    useTrigram,
    changedUseTrigram,
    bodyElement,
    useElement,
    nuclearUpperElement,
    nuclearLowerElement,
    changedUseElement,
    baseRelation: compareBodyUse(bodyElement, useElement),
    nuclearUpperRelation: compareBodyUse(bodyElement, nuclearUpperElement),
    nuclearLowerRelation: compareBodyUse(bodyElement, nuclearLowerElement),
    changedRelation: compareBodyUse(bodyElement, changedUseElement),
  };
}
