import { describe, expect, it } from 'vitest';
import {
  ENEMY_DEFS,
  HEROES,
  HERO_COUNT,
  WAVES,
  getHero,
  isHeroId,
} from '../game/heroes';
import { HERO_IDS } from '../game/types';

describe('hero roster', () => {
  it('ships exactly twelve heroes in the advertised order', () => {
    expect(HERO_COUNT).toBe(12);
    expect(HEROES.map((hero) => hero.id)).toEqual(HERO_IDS);
    expect(new Set(HERO_IDS).size).toBe(12);
  });

  it('gives every hero a unique name, title and power set', () => {
    expect(new Set(HEROES.map((hero) => hero.name)).size).toBe(12);
    expect(new Set(HEROES.map((hero) => hero.title)).size).toBe(12);
    expect(new Set(HEROES.map((hero) => `${hero.basicName}|${hero.abilityName}`)).size).toBe(12);
  });

  it('keeps every hero playable with sane, complete stats', () => {
    for (const hero of HEROES) {
      expect(hero.maxHp).toBeGreaterThanOrEqual(95);
      expect(hero.maxHp).toBeLessThanOrEqual(220);
      expect(hero.speed).toBeGreaterThanOrEqual(5);
      expect(hero.speed).toBeLessThanOrEqual(9);
      expect(hero.damage).toBeGreaterThan(0);
      expect(hero.fireRate).toBeGreaterThan(1);
      expect(hero.range).toBeGreaterThanOrEqual(3);
      expect(hero.range).toBeLessThanOrEqual(16);
      expect(hero.abilityCooldown).toBeGreaterThanOrEqual(8);
      expect(hero.abilityCooldown).toBeLessThanOrEqual(16);
      expect(hero.abilityDamage).toBeGreaterThan(0);
      expect(hero.blurb.length).toBeGreaterThan(20);
      expect(hero.basicDesc.length).toBeGreaterThan(20);
      expect(hero.abilityDesc.length).toBeGreaterThan(20);
      for (const value of Object.values(hero.colors)) {
        expect(value).toMatch(/^#[0-9a-f]{6}$/i);
      }
      for (const stat of Object.values(hero.stats)) {
        expect(stat).toBeGreaterThanOrEqual(1);
        expect(stat).toBeLessThanOrEqual(5);
      }
    }
  });

  it('supports every basic attack and ability archetype', () => {
    expect(new Set(HEROES.map((hero) => hero.basicKind))).toEqual(
      new Set(['bolt', 'twin', 'spread', 'pierce', 'melee', 'fireball']),
    );
    expect(new Set(HEROES.map((hero) => hero.abilityKind))).toEqual(
      new Set(['nova', 'storm', 'volley', 'dash', 'rift', 'timewarp']),
    );
  });

  it('maps both pure and ranged heroes to useful descriptions', () => {
    for (const hero of HEROES) {
      if (hero.basicKind === 'melee') {
        expect(hero.projectileSpeed).toBe(0);
        expect(hero.range).toBeLessThan(4);
      } else {
        expect(hero.projectileSpeed).toBeGreaterThan(0);
        expect(hero.range).toBeGreaterThanOrEqual(12);
      }
      if (hero.abilityKind === 'volley') {
        expect(hero.volleyCount).toBeGreaterThanOrEqual(6);
        expect(hero.abilityRadius).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it('validates ids and falls back to the first hero', () => {
    expect(isHeroId('titan')).toBe(true);
    expect(isHeroId('not-a-hero')).toBe(false);
    expect(isHeroId(null)).toBe(false);
    expect(getHero('panther').name).toBe('Black Panther');
    expect(getHero('nope')).toBe(HEROES[0]);
  });
});

describe('enemies and waves', () => {
  it('defines four enemy tiers with rising health and value', () => {
    const { crawler, drone, brute, boss } = ENEMY_DEFS;
    expect(crawler.hp).toBeLessThan(drone.hp);
    expect(drone.hp).toBeLessThan(brute.hp);
    expect(brute.hp).toBeLessThan(boss.hp);
    expect(crawler.score).toBeLessThan(boss.score);
  });

  it('builds three waves ending with the Doomsday Core', () => {
    expect(WAVES).toHaveLength(3);
    expect(WAVES[0].boss).toBe(false);
    expect(WAVES[1].boss).toBe(false);
    expect(WAVES[2].boss).toBe(true);
    expect(WAVES[2].spawns[0]).toBe('boss');
    expect(WAVES[0].spawns.length).toBeGreaterThanOrEqual(8);
    expect(WAVES[1].spawns.length).toBeGreaterThan(WAVES[0].spawns.length);
    for (const wave of WAVES) {
      expect(wave.clearBonus).toBeGreaterThan(0);
      expect(wave.maxAlive).toBeGreaterThan(3);
    }
  });
});
