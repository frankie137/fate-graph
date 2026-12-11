import { describe, expect, it } from 'vitest';
import {
  HISTORY_STORAGE_KEY,
  addCastHistoryEntry,
  clearCastHistory,
  loadCastHistory,
  normalizeCastReading,
  removeCastHistoryEntry,
  type CastHistoryEntry,
  type StorageLike,
} from './history.ts';
import { castMeihuaByTime } from './meihua.ts';

function memoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('cast history storage', () => {
  it('saves, sorts newest-first, removes, and clears entries', () => {
    const storage = memoryStorage();
    const older: CastHistoryEntry = {
      id: 'entry-1',
      method: 'liuyao',
      castAt: 1000,
      question: '这次面试能顺利吗？',
      hexagramNumber: 1,
    };
    const meihua = castMeihuaByTime(new Date(2026, 11, 11, 4, 54, 29).getTime());
    const newer: CastHistoryEntry = {
      id: 'entry-2',
      method: 'meihua',
      castAt: 2000,
      question: '这个项目近期走势如何？',
      hexagramNumber: meihua.base.number,
      meihua: meihua.snapshot,
    };

    addCastHistoryEntry(older, storage);
    addCastHistoryEntry(newer, storage);

    const loaded = loadCastHistory(storage);
    expect(loaded.map((item) => item.id)).toEqual(['entry-2', 'entry-1']);
    expect(loaded[0].meihua?.movingLine).toBe(meihua.snapshot.movingLine);

    const afterDelete = removeCastHistoryEntry('entry-2', storage);
    expect(afterDelete.map((item) => item.id)).toEqual(['entry-1']);

    clearCastHistory(storage);
    expect(loadCastHistory(storage)).toEqual([]);
  });

  it('ignores corrupted storage or invalid entries safely', () => {
    const storage = memoryStorage();
    storage.setItem(HISTORY_STORAGE_KEY, '{not-valid-json');
    expect(loadCastHistory(storage)).toEqual([]);

    storage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify([
        { id: 'bad-1', method: 'meihua', castAt: 100, question: '缺 snapshot', hexagramNumber: 1 },
        { id: 'bad-2', method: 'liuyao', castAt: 200, question: '越界卦序', hexagramNumber: 99 },
        { id: 'ok', method: 'liuyao', castAt: 300, question: '有效记录', hexagramNumber: 11 },
      ]),
    );
    expect(loadCastHistory(storage).map((item) => item.id)).toEqual(['ok']);
  });

  it('normalizes legacy history.state objects without method or hexagramNumber', () => {
    const legacy = normalizeCastReading({ castAt: 1700000000000, question: '旧版问题' }, 14);
    expect(legacy).toEqual({
      id: undefined,
      method: 'liuyao',
      castAt: 1700000000000,
      question: '旧版问题',
      hexagramNumber: 14,
      meihua: undefined,
    });
  });
});
