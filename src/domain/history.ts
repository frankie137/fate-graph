import { HEXAGRAM_COUNT } from './hexagrams.ts';
import { MEIHUA_MODES, type MeihuaMode, type MeihuaSnapshot } from './meihua.ts';

export type CastMethod = 'liuyao' | 'meihua';

export interface CastReading {
  id?: string;
  method: CastMethod;
  castAt: number;
  /** Older browser history entries may omit the question. */
  question?: string;
  hexagramNumber: number;
  meihua?: MeihuaSnapshot;
}

export interface CastHistoryEntry extends CastReading {
  id: string;
  question: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const HISTORY_STORAGE_KEY = 'fate-graph-cast-history';
export const MAX_HISTORY_ENTRIES = 200;

function defaultStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function createReadingId(castAt: number): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${castAt}-${Math.random().toString(36).slice(2, 10)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isValidMeihuaSnapshot(value: unknown): value is MeihuaSnapshot {
  if (!isRecord(value)) return false;
  const { mode, lunar, upperSum, lowerSum, upperNumber, lowerNumber, movingLine, inputSummary, steps } =
    value;
  if (mode !== undefined && !MEIHUA_MODES.includes(mode as MeihuaMode)) {
    return false;
  }
  if (inputSummary !== undefined && typeof inputSummary !== 'string') {
    return false;
  }
  if (
    steps !== undefined &&
    (!Array.isArray(steps) ||
      !steps.every(
        (step) => isRecord(step) && typeof step.label === 'string' && typeof step.detail === 'string',
      ))
  ) {
    return false;
  }
  if (
    typeof upperSum !== 'number' ||
    typeof lowerSum !== 'number' ||
    typeof upperNumber !== 'number' ||
    upperNumber < 1 ||
    upperNumber > 8 ||
    typeof lowerNumber !== 'number' ||
    lowerNumber < 1 ||
    lowerNumber > 8 ||
    typeof movingLine !== 'number' ||
    movingLine < 1 ||
    movingLine > 6
  ) {
    return false;
  }
  if (!isRecord(lunar)) return false;
  return (
    typeof lunar.lunarYear === 'number' &&
    typeof lunar.yearGanZhi === 'string' &&
    typeof lunar.yearBranch === 'string' &&
    typeof lunar.yearBranchNumber === 'number' &&
    typeof lunar.lunarMonth === 'number' &&
    typeof lunar.isLeapMonth === 'boolean' &&
    typeof lunar.lunarDay === 'number' &&
    typeof lunar.hourBranch === 'string' &&
    typeof lunar.hourBranchNumber === 'number' &&
    typeof lunar.label === 'string'
  );
}

/**
 * Safely parses a reading from browser `history.state` (including legacy entries
 * that only had `castAt` and optional `question`).
 */
export function normalizeCastReading(
  raw: unknown,
  fallbackHexagramNumber?: number,
): CastReading | undefined {
  if (!isRecord(raw) || typeof raw.castAt !== 'number' || !Number.isFinite(raw.castAt)) {
    return undefined;
  }
  const hexagramNumber =
    typeof raw.hexagramNumber === 'number' ? raw.hexagramNumber : fallbackHexagramNumber;
  if (
    typeof hexagramNumber !== 'number' ||
    !Number.isInteger(hexagramNumber) ||
    hexagramNumber < 1 ||
    hexagramNumber > HEXAGRAM_COUNT
  ) {
    return undefined;
  }
  const method: CastMethod = raw.method === 'meihua' ? 'meihua' : 'liuyao';
  const meihua = method === 'meihua' && isValidMeihuaSnapshot(raw.meihua) ? raw.meihua : undefined;
  if (method === 'meihua' && !meihua) {
    return undefined;
  }
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : undefined,
    method,
    castAt: raw.castAt,
    question: typeof raw.question === 'string' ? raw.question : undefined,
    hexagramNumber,
    meihua,
  };
}

function parseHistoryEntry(raw: unknown): CastHistoryEntry | null {
  const reading = normalizeCastReading(raw);
  if (!reading || !reading.id || typeof reading.question !== 'string') {
    return null;
  }
  return {
    ...reading,
    id: reading.id,
    question: reading.question,
  };
}

export function loadCastHistory(storage: StorageLike | null = defaultStorage()): CastHistoryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(parseHistoryEntry)
      .filter((entry): entry is CastHistoryEntry => entry !== null)
      .sort((a, b) => b.castAt - a.castAt);
  } catch {
    return [];
  }
}

export function saveCastHistory(
  entries: CastHistoryEntry[],
  storage: StorageLike | null = defaultStorage(),
): void {
  if (!storage) return;
  try {
    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

export function addCastHistoryEntry(
  entry: CastHistoryEntry,
  storage: StorageLike | null = defaultStorage(),
): CastHistoryEntry[] {
  const existing = loadCastHistory(storage).filter((item) => item.id !== entry.id);
  const next = [entry, ...existing]
    .sort((a, b) => b.castAt - a.castAt)
    .slice(0, MAX_HISTORY_ENTRIES);
  saveCastHistory(next, storage);
  return next;
}

export function removeCastHistoryEntry(
  id: string,
  storage: StorageLike | null = defaultStorage(),
): CastHistoryEntry[] {
  const next = loadCastHistory(storage).filter((item) => item.id !== id);
  saveCastHistory(next, storage);
  return next;
}

export function clearCastHistory(storage: StorageLike | null = defaultStorage()): void {
  if (!storage) return;
  try {
    storage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}
