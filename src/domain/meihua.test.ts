import { describe, expect, it } from 'vitest';
import {
  castMeihuaByCountWithLunar,
  castMeihuaByDirectionWithLunar,
  castMeihuaByNumbersWithLunar,
  castMeihuaByTextWithLunar,
  castMeihuaByTime,
  castMeihuaFromLunarTime,
  compareBodyUse,
  countMeaningfulChars,
  extractLunarTime,
  formatLunarDay,
  meihuaStepsOf,
  modOneBased,
  resolveMeihuaReading,
  type LunarTimeInfo,
} from './meihua.ts';

describe('meihua math helpers', () => {
  it('wraps exact multiples to the modulus for 1-based remainders', () => {
    expect(modOneBased(1, 8)).toBe(1);
    expect(modOneBased(8, 8)).toBe(8);
    expect(modOneBased(16, 8)).toBe(8);
    expect(modOneBased(17, 8)).toBe(1);
    expect(modOneBased(6, 6)).toBe(6);
    expect(modOneBased(12, 6)).toBe(6);
    expect(modOneBased(13, 6)).toBe(1);
  });

  it('formats traditional Chinese lunar days', () => {
    expect(formatLunarDay(1)).toBe('初一');
    expect(formatLunarDay(10)).toBe('初十');
    expect(formatLunarDay(15)).toBe('十五');
    expect(formatLunarDay(20)).toBe('二十');
    expect(formatLunarDay(21)).toBe('廿一');
    expect(formatLunarDay(30)).toBe('三十');
  });

  it('computes all five body-use element relations', () => {
    expect(compareBodyUse('金', '金').kind).toBe('bihe');
    expect(compareBodyUse('金', '土').kind).toBe('use-generates-body');
    expect(compareBodyUse('金', '木').kind).toBe('body-overcomes-use');
    expect(compareBodyUse('金', '水').kind).toBe('body-generates-use');
    expect(compareBodyUse('金', '火').kind).toBe('use-overcomes-body');
  });
});

describe('meihua time casting', () => {
  it('matches Shao Yong classic Guan Mei Zhan (辰年十二月十七日申时)', () => {
    const reading = castMeihuaFromLunarTime({
      lunarYear: 1064,
      yearGanZhi: '甲辰',
      yearBranch: '辰',
      yearBranchNumber: 5,
      lunarMonth: 12,
      isLeapMonth: false,
      lunarDay: 17,
      hourBranch: '申',
      hourBranchNumber: 9,
      label: '甲辰年 腊月十七 申时',
    });

    // (5 + 12 + 17) = 34 -> mod 8 = 2 (兑)
    // (34 + 9) = 43 -> mod 8 = 3 (离), mod 6 = 1 (初爻动)
    expect(reading.snapshot.upperSum).toBe(34);
    expect(reading.snapshot.lowerSum).toBe(43);
    expect(reading.snapshot.upperNumber).toBe(2);
    expect(reading.snapshot.lowerNumber).toBe(3);
    expect(reading.snapshot.movingLine).toBe(1);

    expect(reading.base.fullName).toBe('泽火革');
    expect(reading.nuclear.fullName).toBe('天风姤');
    expect(reading.changed.fullName).toBe('泽山咸');

    // Moving line 1 is in lower trigram, so upper (兑金) is 体 and lower (离火) is 用.
    expect(reading.bodyPosition).toBe('upper');
    expect(reading.bodyTrigram.name).toBe('兑');
    expect(reading.bodyElement).toBe('金');
    expect(reading.useTrigram.name).toBe('离');
    expect(reading.useElement).toBe('火');
    expect(reading.baseRelation.kind).toBe('use-overcomes-body');
    expect(reading.changedUseTrigram.name).toBe('艮');
    expect(reading.changedRelation.kind).toBe('use-generates-body');
  });

  it('sets lower trigram as 体 when moving line is in upper trigram (4..6)', () => {
    const reading = castMeihuaFromLunarTime({
      lunarYear: 2026,
      yearGanZhi: '丙午',
      yearBranch: '午',
      yearBranchNumber: 7,
      lunarMonth: 11,
      isLeapMonth: false,
      lunarDay: 3,
      hourBranch: '寅',
      hourBranchNumber: 3,
      label: '丙午年 冬月初三 寅时',
    });

    // (7 + 11 + 3) = 21 -> mod 8 = 5 (巽)
    // (21 + 3) = 24 -> mod 8 = 8 (坤), mod 6 = 6 (上爻动)
    expect(reading.snapshot.upperNumber).toBe(5);
    expect(reading.snapshot.lowerNumber).toBe(8);
    expect(reading.snapshot.movingLine).toBe(6);
    expect(reading.base.fullName).toBe('风地观');
    expect(reading.bodyPosition).toBe('lower');
    expect(reading.bodyTrigram.name).toBe('坤');
    expect(reading.useTrigram.name).toBe('巽');
  });

  it('extracts lunar dates including leap months and 23:00 子初换日', () => {
    const cny2024 = extractLunarTime(new Date(2024, 1, 10, 12, 0, 0));
    expect(cny2024.yearGanZhi).toBe('甲辰');
    expect(cny2024.yearBranchNumber).toBe(5);
    expect(cny2024.lunarMonth).toBe(1);
    expect(cny2024.lunarDay).toBe(1);
    expect(cny2024.hourBranch).toBe('午');
    expect(cny2024.hourBranchNumber).toBe(7);

    // 23:30 on 2024-02-09 (除夕晚子时) transitions into 甲辰年 正月初一 子时.
    const lateZi = extractLunarTime(new Date(2024, 1, 9, 23, 30, 0));
    expect(lateZi.yearGanZhi).toBe('甲辰');
    expect(lateZi.lunarMonth).toBe(1);
    expect(lateZi.lunarDay).toBe(1);
    expect(lateZi.hourBranch).toBe('子');
    expect(lateZi.hourBranchNumber).toBe(1);

    // 2025-07-25 is 乙巳年 闰六月初一.
    const leapMonth = extractLunarTime(new Date(2025, 6, 25, 9, 15, 0));
    expect(leapMonth.yearGanZhi).toBe('乙巳');
    expect(leapMonth.lunarMonth).toBe(6);
    expect(leapMonth.isLeapMonth).toBe(true);
    expect(leapMonth.lunarDay).toBe(1);
    expect(leapMonth.hourBranch).toBe('巳');
    expect(leapMonth.label).toBe('乙巳年 闰六月初一 巳时');
  });

  it('round-trips through a serializable snapshot identically', () => {
    const timestamp = new Date(2026, 11, 11, 4, 54, 29).getTime();
    const reading = castMeihuaByTime(timestamp);
    const serialized = JSON.parse(JSON.stringify(reading.snapshot));
    const restored = resolveMeihuaReading(serialized);
    expect(restored.base.number).toBe(reading.base.number);
    expect(restored.nuclear.number).toBe(reading.nuclear.number);
    expect(restored.changed.number).toBe(reading.changed.number);
    expect(restored.baseRelation.kind).toBe(reading.baseRelation.kind);
    expect(restored.changedRelation.kind).toBe(reading.changedRelation.kind);
  });
});

describe('multi-mode meihua casting', () => {
  const sampleLunar: LunarTimeInfo = {
    lunarYear: 2026,
    yearGanZhi: '丙午',
    yearBranch: '午',
    yearBranchNumber: 7,
    lunarMonth: 11,
    isLeapMonth: false,
    lunarDay: 3,
    hourBranch: '卯',
    hourBranchNumber: 4,
    label: '丙午年 冬月初三 卯时',
  };

  it('casts by two numbers + hour and by three numbers', () => {
    // Two numbers: 9 % 8 = 1 (乾), 14 % 8 = 6 (坎) -> 天水讼; (9 + 14 + 4) = 27 % 6 = 3 (三爻动)
    const twoNums = castMeihuaByNumbersWithLunar(9, 14, sampleLunar);
    expect(twoNums.mode).toBe('number');
    expect(twoNums.base.fullName).toBe('天水讼');
    expect(twoNums.snapshot.movingLine).toBe(3);

    // Three numbers: 9, 14, 7 -> sum = 30 % 6 = 6 (上爻动)
    const threeNums = castMeihuaByNumbersWithLunar(9, 14, sampleLunar, 7);
    expect(threeNums.base.fullName).toBe('天水讼');
    expect(threeNums.snapshot.movingLine).toBe(6);
  });

  it('casts by object/sound count paired with the current hour', () => {
    // 5 sounds + 卯时(4): upper = 5 (巽), lower = 4 (震) -> 风雷益; (5 + 4) = 9 % 6 = 3 (三爻动)
    const reading = castMeihuaByCountWithLunar(5, sampleLunar, '五声鸟鸣');
    expect(reading.mode).toBe('count');
    expect(reading.base.fullName).toBe('风雷益');
    expect(reading.snapshot.movingLine).toBe(3);
    expect(reading.snapshot.inputSummary).toContain('五声鸟鸣');
  });

  it('casts by text length with punctuation stripped and front-light splitting', () => {
    expect(countMeaningfulChars('今天，天气真好！ ')).toBe(6);
    // 7 chars -> front 3 (离), back 4 (震) -> 火雷噬嗑; (7 + 4) = 11 % 6 = 5 (五爻动)
    const reading = castMeihuaByTextWithLunar('这次出行顺利吗？', sampleLunar);
    expect(reading.mode).toBe('text');
    expect(reading.snapshot.upperNumber).toBe(3);
    expect(reading.snapshot.lowerNumber).toBe(4);
    expect(reading.base.fullName).toBe('火雷噬嗑');
    expect(reading.snapshot.movingLine).toBe(5);
  });

  it('casts by direction and matches classic 老人有忧色占 (乾象 + 东南巽方 + 卯时)', () => {
    // 老人(乾=1) 往 巽方(东南=5) 于 卯时(4): 天风姤, (1+5+4)=10 % 6 = 4 (四爻动), 互乾为天, 变巽为风
    const reading = castMeihuaByDirectionWithLunar('qian', 'southeast', sampleLunar);
    expect(reading.mode).toBe('direction');
    expect(reading.base.fullName).toBe('天风姤');
    expect(reading.snapshot.movingLine).toBe(4);
    expect(reading.nuclear.fullName).toBe('乾为天');
    expect(reading.changed.fullName).toBe('巽为风');
    expect(reading.bodyPosition).toBe('lower');
    expect(reading.bodyTrigram.name).toBe('巽');
  });

  it('synthesizes time steps for legacy snapshots without mode or steps', () => {
    const fresh = castMeihuaFromLunarTime(sampleLunar);
    const legacySnapshot = {
      lunar: fresh.snapshot.lunar,
      upperSum: fresh.snapshot.upperSum,
      lowerSum: fresh.snapshot.lowerSum,
      upperNumber: fresh.snapshot.upperNumber,
      lowerNumber: fresh.snapshot.lowerNumber,
      movingLine: fresh.snapshot.movingLine,
    };
    const resolved = resolveMeihuaReading(legacySnapshot);
    expect(resolved.mode).toBe('time');
    expect(meihuaStepsOf(resolved)).toHaveLength(4);
  });
});
