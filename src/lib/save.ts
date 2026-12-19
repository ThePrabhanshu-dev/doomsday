// localStorage save data: per-hero records, wins, selected hero and mute state.
// Every read is sanitized so corrupt or hostile storage cannot break the game.

import { getHero, isHeroId } from '../game/heroes';
import type { Grade, HeroId, HeroRecord, RunResult, SaveData } from '../game/types';
import { HERO_IDS } from '../game/types';

export const SAVE_KEY = 'doomsday-save-v1';

const GRADES: Grade[] = ['D', 'C', 'B', 'A', 'S'];

export function gradeRank(grade: Grade): number {
  return GRADES.indexOf(grade);
}

export function betterGrade(a: Grade, b: Grade): Grade {
  return gradeRank(a) >= gradeRank(b) ? a : b;
}

export function defaultSave(): SaveData {
  return {
    version: 1,
    muted: false,
    selectedHero: 'aegis',
    records: {},
    totalKills: 0,
    totalRuns: 0,
    wins: 0,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = finite(value, fallback);
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizeGrade(value: unknown): Grade {
  return typeof value === 'string' && (GRADES as string[]).includes(value) ? (value as Grade) : 'D';
}

function sanitizeRecord(raw: unknown): HeroRecord | null {
  if (!isRecord(raw)) return null;
  const bestTimeRaw = raw.bestTime;
  const bestTime =
    typeof bestTimeRaw === 'number' && Number.isFinite(bestTimeRaw) && bestTimeRaw > 0
      ? Math.min(86400, bestTimeRaw)
      : null;
  return {
    bestScore: clampInt(raw.bestScore, 0, 10_000_000, 0),
    bestGrade: sanitizeGrade(raw.bestGrade),
    bestTime,
    wins: clampInt(raw.wins, 0, 100_000, 0),
    bestCombo: clampInt(raw.bestCombo, 0, 10_000, 0),
  };
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isRecord(raw)) return base;
  const selectedHero: HeroId = isHeroId(raw.selectedHero) ? raw.selectedHero : base.selectedHero;
  const records: Partial<Record<HeroId, HeroRecord>> = {};
  if (isRecord(raw.records)) {
    for (const id of HERO_IDS) {
      const rec = sanitizeRecord(raw.records[id]);
      if (rec) records[id] = rec;
    }
  }
  return {
    version: 1,
    muted: raw.muted === true,
    selectedHero,
    records,
    totalKills: clampInt(raw.totalKills, 0, 100_000_000, 0),
    totalRuns: clampInt(raw.totalRuns, 0, 10_000_000, 0),
    wins: clampInt(raw.wins, 0, 10_000_000, 0),
  };
}

export function getBrowserStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadSave(storage: Storage | null): SaveData {
  if (!storage) return defaultSave();
  try {
    const text = storage.getItem(SAVE_KEY);
    if (!text) return defaultSave();
    return sanitizeSave(JSON.parse(text) as unknown);
  } catch {
    return defaultSave();
  }
}

export function writeSave(save: SaveData, storage: Storage | null): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}

export interface RecordOutcome {
  save: SaveData;
  newBest: boolean;
  firstWin: boolean;
  record: HeroRecord;
}

export function recordRun(save: SaveData, result: RunResult): RecordOutcome {
  const heroId = result.heroId;
  const prev = save.records[heroId];
  const newBest = result.score > (prev?.bestScore ?? 0);
  const firstWin = result.victory && (prev?.wins ?? 0) === 0;
  const record: HeroRecord = {
    bestScore: Math.max(prev?.bestScore ?? 0, Math.round(result.score)),
    bestGrade: prev ? betterGrade(prev.bestGrade, result.grade) : result.grade,
    bestTime:
      result.victory && result.time > 0
        ? prev?.bestTime != null
          ? Math.min(prev.bestTime, result.time)
          : result.time
        : (prev?.bestTime ?? null),
    wins: (prev?.wins ?? 0) + (result.victory ? 1 : 0),
    bestCombo: Math.max(prev?.bestCombo ?? 0, result.maxCombo),
  };
  return {
    save: {
      ...save,
      selectedHero: heroId,
      records: { ...save.records, [heroId]: record },
      totalKills: save.totalKills + Math.max(0, Math.round(result.kills)),
      totalRuns: save.totalRuns + 1,
      wins: save.wins + (result.victory ? 1 : 0),
    },
    newBest,
    firstWin,
    record,
  };
}

export function heroRecord(save: SaveData, id: HeroId): HeroRecord | null {
  return save.records[id] ?? null;
}

export function totalWins(save: SaveData): number {
  return HERO_IDS.reduce((sum, id) => sum + (save.records[id]?.wins ?? 0), 0);
}

export function bestScoreOverall(save: SaveData): number {
  return HERO_IDS.reduce((best, id) => Math.max(best, save.records[id]?.bestScore ?? 0), 0);
}

export function heroesCleared(save: SaveData): number {
  return HERO_IDS.filter((id) => (save.records[id]?.wins ?? 0) > 0).length;
}

export function selectedHeroFrom(save: SaveData): HeroId {
  return getHero(save.selectedHero).id;
}
