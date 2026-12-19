import { describe, expect, it } from 'vitest';
import type { RunResult, SaveData } from '../game/types';
import { HERO_IDS } from '../game/types';
import {
  SAVE_KEY,
  bestScoreOverall,
  defaultSave,
  heroesCleared,
  loadSave,
  recordRun,
  sanitizeSave,
  writeSave,
} from '../lib/save';

function memoryStorage(initial: Record<string, string> = {}): Storage {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return data.size;
    },
    clear: () => data.clear(),
    getItem: (key: string) => data.get(key) ?? null,
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    removeItem: (key: string) => void data.delete(key),
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

function result(overrides: Partial<RunResult> = {}): RunResult {
  return {
    heroId: 'aegis',
    victory: true,
    phase: 'victory',
    score: 5000,
    waveReached: 3,
    waveName: 'Doomsday',
    kills: 30,
    hits: 1,
    time: 95,
    maxCombo: 20,
    bestMultiplier: 5,
    damageDealt: 2200,
    damageTaken: 100,
    bossDefeated: true,
    grade: 'S',
    ...overrides,
  };
}

describe('save data', () => {
  it('returns a clean default profile when storage is empty or missing', () => {
    expect(loadSave(null)).toEqual(defaultSave());
    expect(loadSave(memoryStorage())).toEqual(defaultSave());
    const fresh = defaultSave();
    expect(fresh.version).toBe(1);
    expect(fresh.selectedHero).toBe('aegis');
    expect(fresh.records).toEqual({});
    expect(fresh.totalRuns).toBe(0);
    expect(fresh.wins).toBe(0);
    expect(HERO_IDS).toContain(fresh.selectedHero);
  });

  it('falls back to defaults on corrupt JSON', () => {
    expect(loadSave(memoryStorage({ [SAVE_KEY]: '{not json' }))).toEqual(defaultSave());
  });

  it('sanitizes hostile and out-of-range values', () => {
    const raw = {
      version: 99,
      muted: 'yes',
      selectedHero: 'unknown-hero',
      records: {
        aegis: { bestScore: -50, bestGrade: 'Z', bestTime: -2, wins: 999999999, bestCombo: 'x' },
        captain: 'broken',
        nope: { bestScore: 100 },
        titan: { bestScore: 1200.7, bestGrade: 'A', bestTime: 130, wins: 2, bestCombo: 14 },
      },
      totalKills: -5,
      totalRuns: 3.9,
      wins: 'many',
    };
    const clean: SaveData = sanitizeSave(raw);
    expect(clean.version).toBe(1);
    expect(clean.muted).toBe(false);
    expect(clean.selectedHero).toBe('aegis');
    expect(clean.records.aegis).toEqual({
      bestScore: 0,
      bestGrade: 'D',
      bestTime: null,
      wins: 100000,
      bestCombo: 0,
    });
    expect(clean.records.captain).toBeUndefined();
    expect((clean.records as Record<string, unknown>).nope).toBeUndefined();
    expect(clean.records.titan).toEqual({ bestScore: 1201, bestGrade: 'A', bestTime: 130, wins: 2, bestCombo: 14 });
    expect(clean.totalKills).toBe(0);
    expect(clean.totalRuns).toBe(4);
    expect(clean.wins).toBe(0);
  });

  it('round-trips through storage', () => {
    const storage = memoryStorage();
    const save = { ...defaultSave(), muted: true, selectedHero: 'monarch' as const, totalKills: 12 };
    expect(writeSave(save, storage)).toBe(true);
    expect(loadSave(storage)).toEqual(save);
  });

  it('survives storage that throws on read, write or construction', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    } as unknown as Storage;
    expect(loadSave(broken)).toEqual(defaultSave());
    expect(writeSave(defaultSave(), broken)).toBe(false);
    expect(writeSave(defaultSave(), null)).toBe(false);
  });

  it('records a first win and a new best score', () => {
    const base = defaultSave();
    const outcome = recordRun(base, result());
    expect(outcome.newBest).toBe(true);
    expect(outcome.firstWin).toBe(true);
    expect(outcome.record).toEqual({
      bestScore: 5000,
      bestGrade: 'S',
      bestTime: 95,
      wins: 1,
      bestCombo: 20,
    });
    expect(outcome.save.selectedHero).toBe('aegis');
    expect(outcome.save.totalKills).toBe(30);
    expect(outcome.save.totalRuns).toBe(1);
    expect(outcome.save.wins).toBe(1);
    expect(bestScoreOverall(outcome.save)).toBe(5000);
    expect(heroesCleared(outcome.save)).toBe(1);
  });

  it('keeps the best score, grade, time and combo across runs', () => {
    const first = recordRun(defaultSave(), result());
    const second = recordRun(first.save, result({ score: 3000, grade: 'B', time: 150, hits: 6, maxCombo: 9 }));
    expect(second.newBest).toBe(false);
    expect(second.firstWin).toBe(false);
    expect(second.record).toEqual({
      bestScore: 5000,
      bestGrade: 'S',
      bestTime: 95,
      wins: 2,
      bestCombo: 20,
    });
    const third = recordRun(
      second.save,
      result({ heroId: 'monarch', score: 7000, grade: 'S', time: 80, maxCombo: 34, kills: 33 }),
    );
    expect(third.newBest).toBe(true);
    expect(third.save.selectedHero).toBe('monarch');
    expect(third.save.totalKills).toBe(93);
    expect(third.save.totalRuns).toBe(3);
    expect(bestScoreOverall(third.save)).toBe(7000);
  });

  it('does not let a loss set a time or a win, but still counts kills', () => {
    const first = recordRun(defaultSave(), result({ heroId: 'titan', victory: false, phase: 'defeat', grade: 'D', score: 900, time: 40, bossDefeated: false, waveReached: 2 }));
    expect(first.firstWin).toBe(false);
    expect(first.record.wins).toBe(0);
    expect(first.record.bestTime).toBeNull();
    expect(first.record.bestScore).toBe(900);
    expect(first.save.wins).toBe(0);
    expect(first.save.totalRuns).toBe(1);
    expect(first.save.totalKills).toBe(30);
    const second = recordRun(first.save, result({ heroId: 'titan', victory: false, phase: 'defeat', grade: 'C', score: 500, time: 70, waveReached: 3, bossDefeated: false }));
    expect(second.record.bestGrade).toBe('C');
    expect(second.record.bestScore).toBe(900);
    expect(second.record.bestTime).toBeNull();
    expect(second.firstWin).toBe(false);
  });
});
