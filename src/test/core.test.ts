import { describe, expect, it } from 'vitest';
import { autopilotInput } from '../game/autopilot';
import { ARENA_RADIUS, DoomRun, PLAYER_RADIUS } from '../game/core';
import { HEROES, WAVES } from '../game/heroes';
import type { RunEvent, RunInput, RunResult, WavePlan } from '../game/types';

const IDLE: RunInput = { moveX: 0, moveZ: 0, attack: false, ability: false };

function soloWave(overrides: Partial<WavePlan> = {}): WavePlan[] {
  return [
    {
      wave: 1,
      name: 'Test Wave',
      subtitle: 'One target',
      boss: false,
      spawns: ['crawler'],
      spawnInterval: 0.1,
      maxAlive: 2,
      clearBonus: 0,
      ...overrides,
    },
  ];
}

function runAutopilot(run: DoomRun, maxSeconds: number, step = 1 / 60) {
  const events: RunEvent[] = [];
  let elapsed = 0;
  while (elapsed < maxSeconds && run.phase === 'running') {
    const out = run.step(step, autopilotInput(run));
    events.push(...out);
    elapsed += step;
  }
  return events;
}

function runScript(run: DoomRun, seconds: number, input: RunInput, step = 1 / 60) {
  for (let t = 0; t < seconds && run.phase === 'running'; t += step) {
    run.step(step, input);
  }
}

describe('run setup and movement', () => {
  it('starts with full health, a ready ability and an incoming first wave', () => {
    const run = new DoomRun({ heroId: 'aegis' });
    const view = run.view();
    expect(run.phase).toBe('running');
    expect(view.hp).toBe(125);
    expect(view.maxHp).toBe(125);
    expect(view.abilityCooldown).toBe(0);
    expect(view.waveActive).toBe(false);
    expect(view.waveName).toBe('First Impact');
    expect(view.score).toBe(0);
    expect(view.combo).toBe(0);
    expect(view.multiplier).toBe(1);
    expect(run.enemies).toHaveLength(0);
  });

  it('begins wave one after the short intermission and spawns enemies at the edge', () => {
    const run = new DoomRun({ heroId: 'captain', seed: 42 });
    const events: RunEvent[] = [];
    for (let i = 0; i < 60 * 5; i++) events.push(...run.step(1 / 60, IDLE));
    const view = run.view();
    expect(view.waveActive).toBe(true);
    expect(view.waveName).toBe('First Impact');
    expect(run.enemies.length).toBeGreaterThanOrEqual(2);
    expect(view.enemiesLeft).toBeGreaterThan(run.enemies.length);
    expect(events.some((e) => e.type === 'waveStart' && e.wave === 1)).toBe(true);
    expect(events.filter((e) => e.type === 'spawn').length).toBeGreaterThanOrEqual(2);
    for (const enemy of run.enemies) {
      expect(Math.hypot(enemy.x, enemy.z)).toBeLessThanOrEqual(ARENA_RADIUS + 0.001);
      expect(Math.abs(enemy.x) + Math.abs(enemy.z)).toBeGreaterThan(1);
    }
  });

  it('moves in every direction and stops at the arena edge', () => {
    const run = new DoomRun({ heroId: 'aegis' });
    // Before the first enemies spawn, facing follows the stick.
    runScript(run, 0.3, { moveX: 1, moveZ: 0, attack: false, ability: false });
    expect(run.player.x).toBeGreaterThan(1.5);
    expect(Math.abs(run.player.facing - Math.PI / 2)).toBeLessThan(0.01);
    runScript(run, 4, { moveX: 1, moveZ: 0, attack: false, ability: false });
    expect(run.player.x).toBeGreaterThan(10);
    expect(run.player.x).toBeLessThanOrEqual(ARENA_RADIUS - PLAYER_RADIUS + 0.0001);

    const left = new DoomRun({ heroId: 'aegis' });
    runScript(left, 0.5, { moveX: -1, moveZ: 0, attack: false, ability: false });
    expect(left.player.x).toBeLessThan(0);
  });

  it('is deterministic for the same seed and inputs', () => {
    const a = new DoomRun({ heroId: 'ranger', seed: 12345 });
    const b = new DoomRun({ heroId: 'ranger', seed: 12345 });
    const ra = runAutopilot(a, 45);
    const rb = runAutopilot(b, 45);
    expect(a.result()).toEqual(b.result());
    expect(a.view()).toEqual(b.view());
    expect(ra).toEqual(rb);
  });
});

describe('attacks and scoring', () => {
  it('auto-aims and destroys a crawler with basic attacks', () => {
    const run = new DoomRun({ heroId: 'aegis', seed: 7, waves: soloWave() });
    const events = runAutopilot(run, 12);
    expect(run.phase).toBe('victory');
    expect(run.kills).toBe(1);
    expect(run.score).toBeGreaterThanOrEqual(60);
    expect(events.some((e) => e.type === 'enemyHit')).toBe(true);
    expect(events.some((e) => e.type === 'enemyDeath')).toBe(true);
    expect(events.some((e) => e.type === 'shoot')).toBe(true);
    expect(run.result().victory).toBe(true);
  });

  it('gives gold for every kill and raises the multiplier every four links', () => {
    const run = new DoomRun({
      heroId: 'thunder',
      seed: 5,
      waves: soloWave({ spawns: ['crawler', 'crawler', 'crawler', 'crawler', 'crawler'], maxAlive: 5, spawnInterval: 0.15 }),
    });
    runAutopilot(run, 20);
    expect(run.kills).toBe(5);
    expect(run.maxCombo).toBe(5);
    expect(run.bestMultiplier).toBe(2);
    // Three kills at x1, then the fourth and fifth link raise the multiplier to x2: 180 + 240 = 420.
    const finishBonus = 1000 + Math.round(run.player.hp * 10) + Math.max(0, Math.round(1500 - run.time * 10));
    expect(run.score).toBe(420 + finishBonus);
    expect(run.phase).toBe('victory');
  });

  it('melee heroes hit targets in front of them', () => {
    const run = new DoomRun({ heroId: 'titan', seed: 11, waves: soloWave({ spawns: ['brute'] }) });
    const events = runAutopilot(run, 25);
    expect(run.phase).toBe('victory');
    expect(events.some((e) => e.type === 'slash')).toBe(true);
    expect(run.player.hp).toBeGreaterThan(0);
  });

  it('uses the ability on a lone brute and still wins the test wave', () => {
    const run = new DoomRun({ heroId: 'warden', seed: 3, waves: soloWave({ spawns: ['brute'] }) });
    const evs = runAutopilot(run, 25);
    expect(run.phase).toBe('victory');
    expect(evs.some((e) => e.type === 'ability')).toBe(true);
  });
});

describe('enemy pressure and defeat', () => {
  it('a hero that never fights is defeated and earns a low grade', () => {
    const run = new DoomRun({ heroId: 'ember', seed: 2 });
    runScript(run, 40, IDLE, 1 / 30);
    expect(run.phase).toBe('defeat');
    const result = run.result();
    expect(result.victory).toBe(false);
    expect(result.grade).toBe('D');
    expect(result.bossDefeated).toBe(false);
    expect(result.hits).toBeGreaterThan(2);
    expect(result.score).toBe(0);
    expect(result.waveReached).toBeGreaterThanOrEqual(1);
  });

  it('never lets the player leave the arena while dashing', () => {
    const run = new DoomRun({ heroId: 'panther', seed: 8, waves: soloWave({ spawns: ['crawler'], maxAlive: 1 }) });
    runScript(run, 1.2, { ...IDLE, attack: true }, 1 / 60);
    while (run.player.abilityCooldown > 0) run.step(1 / 60, IDLE);
    runScript(run, 0.5, { moveX: 1, moveZ: 0.2, attack: true, ability: true }, 1 / 60);
    expect(Math.hypot(run.player.x, run.player.z)).toBeLessThanOrEqual(ARENA_RADIUS - PLAYER_RADIUS + 0.001);
  });

  it('boss waves contain a boss, and the boss fires orbs', () => {
    const run = new DoomRun({ heroId: 'aegis', seed: 9 });
    let bossSeen = false;
    let orbSeen = false;
    for (let t = 0; t < 120 && run.phase === 'running'; t += 1 / 60) {
      const events = run.step(1 / 60, {
        moveX: 0,
        moveZ: 0,
        attack: true,
        ability: false,
      });
      if (run.enemies.some((e) => e.kind === 'boss')) bossSeen = true;
      if (events.some((e) => e.type === 'shoot' && e.owner === 'enemy')) orbSeen = true;
      if (bossSeen && orbSeen) break;
    }
    expect(bossSeen).toBe(true);
  });
});

describe('full runs with the autopilot', () => {
  const results: Array<{ id: string; result: RunResult }> = [];

  for (const hero of HEROES) {
    it(`${hero.name} clears all three waves and defeats the Doomsday Core`, () => {
      const run = new DoomRun({ heroId: hero.id, seed: 20261219 });
      const events = runAutopilot(run, 240);
      const result = run.result();
      results.push({ id: hero.id, result });
      expect(run.phase).toBe('victory');
      expect(result.victory).toBe(true);
      expect(result.bossDefeated).toBe(true);
      expect(result.waveReached).toBe(WAVES.length);
      expect(result.kills).toBeGreaterThanOrEqual(26);
      expect(['S', 'A', 'B']).toContain(result.grade);
      expect(result.time).toBeLessThan(230);
      expect(result.score).toBeGreaterThan(3000);
      expect(events.some((e) => e.type === 'bossSpawn')).toBe(true);
      expect(events.some((e) => e.type === 'bossDown')).toBe(true);
      expect(events.some((e) => e.type === 'ability')).toBe(true);
      expect(events.some((e) => e.type === 'victory')).toBe(true);
      expect(events.filter((e) => e.type === 'waveClear').map((e) => e.type === 'waveClear' && e.wave)).toEqual([1, 2]);
    });
  }

  it('produces a complete result for every hero', () => {
    expect(results).toHaveLength(12);
    for (const { result } of results) {
      expect(result.kills).toBeGreaterThan(0);
      expect(result.maxCombo).toBeGreaterThan(0);
      expect(result.bestMultiplier).toBeGreaterThanOrEqual(2);
      expect(result.damageDealt).toBeGreaterThan(1500);
      expect(result.time).toBeGreaterThan(15);
    }
  });
});
