// DOOMSDAY rules engine. Pure simulation: no DOM, no Three.js, no timers.
// Fixed 1/60 s sub-steps make every run deterministic for a given seed and input.

import { ENEMY_DEFS, WAVES } from './heroes';
import type {
  AbilityKind,
  EnemyKind,
  EnemyState,
  Grade,
  HeroDef,
  HeroId,
  PlayerState,
  ProjectileState,
  ProjectileStyle,
  RunEvent,
  RunInput,
  RunPhase,
  RunResult,
  RunView,
  VortexState,
  WavePlan,
} from './types';
import { getHero } from './heroes';
import { Rng, hashSeed } from './rng';

export const ARENA_RADIUS = 13.4;
export const PLAYER_RADIUS = 0.55;
export const DASH_SPEED = 40;
const MAX_STEP = 1 / 60;
const MAX_FRAME = 0.1;
const TAU = Math.PI * 2;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function dist2(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}

function clampToArena(x: number, z: number, limit: number): { x: number; z: number } {
  const r = Math.hypot(x, z);
  if (r <= limit || r === 0) return { x, z };
  const k = limit / r;
  return { x: x * k, z: z * k };
}

export interface DoomRunOptions {
  heroId?: HeroId;
  seed?: number;
  waves?: WavePlan[];
}

export class DoomRun {
  readonly hero: HeroDef;
  readonly seed: number;
  phase: RunPhase = 'running';
  time = 0;
  score = 0;
  combo = 0;
  maxCombo = 0;
  bestMultiplier = 1;
  kills = 0;
  hits = 0;
  damageDealt = 0;
  damageTaken = 0;
  bossDefeated = false;

  player: PlayerState;
  enemies: EnemyState[] = [];
  projectiles: ProjectileState[] = [];
  vortexes: VortexState[] = [];

  private readonly waves: WavePlan[];
  private readonly rng: Rng;
  private events: RunEvent[] = [];
  private nextId = 1;

  private waveIndex = 0;
  private wavesStarted = 0;
  private waveActive = false;
  private intermission = 0.7;
  private plan: WavePlan | null = null;
  private spawnQueue: EnemyKind[] = [];
  private spawnTimer = 0;
  private spawnInterval = 0.6;
  private maxAlive = 6;
  private bossRingAngle = 0;
  private prevAbility = false;

  constructor(options: DoomRunOptions = {}) {
    this.hero = getHero(options.heroId ?? 'aegis');
    this.waves = options.waves ?? WAVES;
    this.seed = (options.seed ?? hashSeed(this.hero.id)) >>> 0;
    this.rng = new Rng(this.seed ^ 0xa11ce);
    this.player = {
      x: 0,
      z: 3.5,
      hp: this.hero.maxHp,
      maxHp: this.hero.maxHp,
      shield: 0,
      facing: Math.PI,
      attackCooldown: 0,
      abilityCooldown: 0,
      abilityCooldownMax: this.hero.abilityCooldown,
      invuln: 0,
      dashTime: 0,
      dashX: 0,
      dashZ: 0,
      dashHitIds: [],
      hitFlash: 0,
      attackAnim: 0,
      abilityAnim: 0,
      moving: false,
    };
  }

  // ------------------------------------------------------------------ public

  step(dt: number, input: RunInput): RunEvent[] {
    if (this.phase !== 'running') return [];
    let remaining = clamp(Number.isFinite(dt) ? dt : 0, 0, MAX_FRAME);
    let mx = Number.isFinite(input.moveX) ? input.moveX : 0;
    let mz = Number.isFinite(input.moveZ) ? input.moveZ : 0;
    const mag = Math.hypot(mx, mz);
    if (mag > 1) {
      mx /= mag;
      mz /= mag;
    }
    const safeInput: RunInput = {
      moveX: mx,
      moveZ: mz,
      attack: input.attack === true,
      ability: input.ability === true,
    };
    while (remaining > 1e-9 && this.phase === 'running') {
      const h = Math.min(remaining, MAX_STEP);
      this.tick(h, safeInput);
      remaining -= h;
    }
    if (this.phase !== 'running') this.prevAbility = safeInput.ability;
    const out = this.events;
    this.events = [];
    return out;
  }

  view(): RunView {
    const plan = this.plan ?? this.waves[0] ?? null;
    const boss = this.enemies.find((e) => e.kind === 'boss' && !e.dead);
    const queued = this.spawnQueue.length;
    return {
      phase: this.phase,
      time: this.time,
      hp: Math.max(0, Math.ceil(this.player.hp)),
      maxHp: this.player.maxHp,
      shield: Math.max(0, Math.round(this.player.shield)),
      abilityCooldown: Math.max(0, this.player.abilityCooldown),
      abilityCooldownMax: this.player.abilityCooldownMax,
      dashTime: this.player.dashTime,
      invuln: this.player.invuln,
      waveIndex: clamp(this.waveIndex, 0, Math.max(0, this.waves.length - 1)),
      waveActive: this.waveActive,
      waveName: plan ? plan.name : 'Incoming',
      waveSubtitle: plan ? plan.subtitle : 'Hold the arena',
      intermission: this.waveActive ? 0 : Math.max(0, this.intermission),
      enemiesLeft: queued + this.enemies.filter((e) => !e.dead).length,
      boss: boss ? { hp: Math.max(0, Math.ceil(boss.hp)), maxHp: boss.maxHp } : null,
      score: this.score,
      combo: this.combo,
      multiplier: this.multiplier(),
      kills: this.kills,
      maxCombo: this.maxCombo,
      hits: this.hits,
      playerX: this.player.x,
      playerZ: this.player.z,
      playerFacing: this.player.facing,
    };
  }

  result(): RunResult {
    const victory = this.phase === 'victory';
    const waveReached = Math.max(1, Math.min(this.waves.length, this.wavesStarted));
    const plan = this.waves[Math.min(waveReached - 1, this.waves.length - 1)];
    let grade: Grade;
    if (victory) {
      if (this.hits <= 1 && this.time <= 165) grade = 'S';
      else if (this.hits <= 4) grade = 'A';
      else grade = 'B';
    } else {
      grade = waveReached >= 3 ? 'C' : 'D';
    }
    return {
      heroId: this.hero.id,
      victory,
      phase: this.phase,
      score: this.score,
      waveReached,
      waveName: plan ? plan.name : 'First Impact',
      kills: this.kills,
      hits: this.hits,
      time: this.time,
      maxCombo: this.maxCombo,
      bestMultiplier: this.bestMultiplier,
      damageDealt: Math.round(this.damageDealt),
      damageTaken: Math.round(this.damageTaken),
      bossDefeated: this.bossDefeated,
      grade,
    };
  }

  // ------------------------------------------------------------------- ticks

  private tick(h: number, input: RunInput): void {
    this.time += h;
    const p = this.player;
    p.attackCooldown = Math.max(0, p.attackCooldown - h);
    p.abilityCooldown = Math.max(0, p.abilityCooldown - h);
    p.invuln = Math.max(0, p.invuln - h);
    p.hitFlash = Math.max(0, p.hitFlash - h);
    p.attackAnim = Math.max(0, p.attackAnim - h);
    p.abilityAnim = Math.max(0, p.abilityAnim - h);

    this.updateWave(h);
    this.updatePlayer(h, input);
    if (this.phase !== 'running') return;

    const wantAbility = input.ability && !this.prevAbility;
    this.prevAbility = input.ability;
    if (wantAbility) this.tryAbility(input);

    this.updateProjectiles(h);
    if (this.phase !== 'running') return;
    this.updateVortexes(h);
    this.updateEnemies(h);
    if (this.phase !== 'running') return;
    this.separateEnemies();
    this.resolveContacts();
    this.enemies = this.enemies.filter((e) => !e.dead);
  }

  private multiplier(): number {
    return Math.min(5, 1 + Math.floor(this.combo / 4));
  }

  // -------------------------------------------------------------------- wave

  private updateWave(h: number): void {
    if (!this.waveActive) {
      this.intermission -= h;
      if (this.intermission <= 0) this.beginNextWave();
      return;
    }
    const plan = this.plan;
    if (!plan) return;

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= h;
      if (this.spawnTimer <= 0 && this.enemies.length < this.maxAlive) {
        this.spawnTimer = this.spawnInterval;
        const kind = this.spawnQueue.shift();
        if (kind) this.spawnEnemy(kind);
      }
    }

    if (!plan.boss && this.spawnQueue.length === 0 && this.enemies.length === 0) {
      this.score += plan.clearBonus;
      this.waveActive = false;
      this.waveIndex += 1;
      this.intermission = 2.1;
      this.events.push({ type: 'waveClear', wave: plan.wave, bonus: plan.clearBonus });
      if (this.waveIndex >= this.waves.length) {
        this.finish(true);
      }
    }
  }

  private beginNextWave(): void {
    const plan = this.waves[this.waveIndex];
    if (!plan) return;
    this.plan = plan;
    this.waveActive = true;
    this.wavesStarted += 1;
    this.spawnQueue = [...plan.spawns];
    this.spawnInterval = plan.spawnInterval;
    this.maxAlive = plan.maxAlive;
    this.spawnTimer = 0.45;
    this.events.push({ type: 'waveStart', wave: plan.wave });
  }

  private spawnEnemy(kind: EnemyKind): EnemyState {
    const radius = kind === 'boss' ? 6.6 : ARENA_RADIUS - 0.9;
    let x = 0;
    let z = -radius;
    for (let i = 0; i < 8; i++) {
      const angle = this.rng.range(0, TAU);
      x = Math.cos(angle) * radius;
      z = Math.sin(angle) * radius;
      const need = kind === 'boss' ? 5.2 : 4.2;
      if (dist2(x, z, this.player.x, this.player.z) > need * need) break;
    }
    return this.spawnEnemyAt(kind, x, z, true);
  }

  private spawnEnemyAt(kind: EnemyKind, x: number, z: number, announce = false): EnemyState {
    const def = ENEMY_DEFS[kind];
    const pos = clampToArena(x, z, ARENA_RADIUS - (kind === 'boss' ? 2.4 : 0.7));
    const enemy: EnemyState = {
      id: this.nextId++,
      kind,
      x: pos.x,
      z: pos.z,
      vx: 0,
      vz: 0,
      hp: def.hp,
      maxHp: def.hp,
      radius: def.radius,
      speed: def.speed,
      damage: def.damage,
      score: def.score,
      contactCooldown: 0,
      attackCooldown: kind === 'drone' ? this.rng.range(1.2, 2.3) : kind === 'boss' ? 2.4 : 0,
      summonCooldown: kind === 'boss' ? 6.5 : 0,
      stun: 0,
      slowTimer: 0,
      slowFactor: 0,
      facing: 0,
      orbitDir: this.rng.chance(0.5) ? 1 : -1,
      hitFlash: 0,
      bornAt: this.time,
      dead: false,
    };
    this.enemies.push(enemy);
    if (announce) this.events.push({ type: 'spawn', kind, x: pos.x, z: pos.z });
    if (kind === 'boss') this.events.push({ type: 'bossSpawn' });
    return enemy;
  }

  // ------------------------------------------------------------------ player

  private updatePlayer(h: number, input: RunInput): void {
    const p = this.player;
    const hero = this.hero;
    const moveMag = Math.hypot(input.moveX, input.moveZ);

    if (p.dashTime > 0) {
      p.dashTime = Math.max(0, p.dashTime - h);
      p.x += p.dashX * DASH_SPEED * h;
      p.z += p.dashZ * DASH_SPEED * h;
      const pos = clampToArena(p.x, p.z, ARENA_RADIUS - PLAYER_RADIUS);
      p.x = pos.x;
      p.z = pos.z;
      p.moving = true;
      this.dashStrike();
    } else if (moveMag > 0.001) {
      p.x += input.moveX * hero.speed * h;
      p.z += input.moveZ * hero.speed * h;
      const pos = clampToArena(p.x, p.z, ARENA_RADIUS - PLAYER_RADIUS);
      p.x = pos.x;
      p.z = pos.z;
      p.moving = true;
    } else {
      p.moving = false;
    }

    const target = this.nearestEnemy(p.x, p.z, hero.range + 2.4);
    if (target) {
      p.facing = Math.atan2(target.x - p.x, target.z - p.z);
    } else if (p.dashTime <= 0 && moveMag > 0.001) {
      p.facing = Math.atan2(input.moveX, input.moveZ);
    }

    if (input.attack && p.attackCooldown <= 0 && p.dashTime <= 0) {
      if (hero.basicKind === 'melee') {
        const reach = hero.range + 0.45;
        const close = this.nearestEnemy(p.x, p.z, hero.range + 2.4);
        if (close && dist2(p.x, p.z, close.x, close.z) <= (reach + close.radius) ** 2) {
          p.facing = Math.atan2(close.x - p.x, close.z - p.z);
          this.performMelee(reach);
        }
      } else if (target) {
        this.performRanged(target);
      }
    }
  }

  private performMelee(reach: number): void {
    const p = this.player;
    const hero = this.hero;
    const fx = Math.sin(p.facing);
    const fz = Math.cos(p.facing);
    p.attackCooldown = 1 / hero.fireRate;
    p.attackAnim = 0.24;
    this.events.push({ type: 'slash', x: p.x, z: p.z, angle: p.facing, range: reach, heroId: hero.id });
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = e.x - p.x;
      const dz = e.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > reach + e.radius) continue;
      const dot = d > 0.001 ? (dx * fx + dz * fz) / d : 1;
      if (dot < 0.2 && d > e.radius + 0.45) continue;
      this.applyHeroDamage(e, hero.damage, {
        heavy: hero.damage >= 30,
        knock: 1.3,
        fromX: p.x,
        fromZ: p.z,
      });
    }
  }

  private performRanged(target: EnemyState): void {
    const p = this.player;
    const hero = this.hero;
    const speed = hero.projectileSpeed;
    const dx = target.x - p.x;
    const dz = target.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    const lead = (d / speed) * 0.72;
    const aimX = target.x + target.vx * lead - p.x;
    const aimZ = target.z + target.vz * lead - p.z;
    const baseAngle = Math.atan2(aimX, aimZ);
    const count = hero.basicKind === 'twin' || hero.basicKind === 'spread' ? hero.basicCount : 1;
    const spread = hero.basicKind === 'twin' || hero.basicKind === 'spread' ? hero.basicSpread : 0;
    const isHeavy = hero.basicKind === 'fireball';
    p.attackCooldown = 1 / hero.fireRate;
    p.attackAnim = 0.22;
    p.facing = baseAngle;

    for (let i = 0; i < count; i++) {
      const offset = count === 1 ? 0 : (i - (count - 1) / 2) * (spread * 2);
      const angle = baseAngle + offset;
      const side = (i - (count - 1) / 2) * 0.22;
      const ox = p.x + Math.sin(baseAngle) * 0.95 + Math.cos(baseAngle) * side;
      const oz = p.z + Math.cos(baseAngle) * 0.95 - Math.sin(baseAngle) * side;
      this.spawnProjectile({
        owner: 'hero',
        style: hero.projectileStyle,
        heroId: hero.id,
        x: ox,
        z: oz,
        vx: Math.sin(angle) * speed,
        vz: Math.cos(angle) * speed,
        speed,
        damage: hero.damage,
        radius: isHeavy ? 0.52 : 0.32,
        life: hero.range / speed + 0.3,
        pierce: hero.pierce,
        splash: hero.splash,
        homing: false,
        targetId: target.id,
      });
    }
    this.events.push({ type: 'shoot', owner: 'hero', style: hero.projectileStyle, x: p.x, z: p.z });
  }

  // ---------------------------------------------------------------- abilities

  private tryAbility(input: RunInput): void {
    const p = this.player;
    const hero = this.hero;
    if (p.abilityCooldown > 0 || p.dashTime > 0) return;
    if (this.enemies.every((e) => e.dead)) return;

    const kind: AbilityKind = hero.abilityKind;
    const baseEvent = {
      type: 'ability' as const,
      kind,
      x: p.x,
      z: p.z,
      angle: p.facing,
      radius: hero.abilityRadius,
    };

    if (kind === 'nova') {
      this.events.push(baseEvent);
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (dist2(p.x, p.z, e.x, e.z) > (hero.abilityRadius + e.radius * 0.45) ** 2) continue;
        this.applyHeroDamage(e, hero.abilityDamage, {
          heavy: true,
          knock: hero.abilityKnockback,
          fromX: p.x,
          fromZ: p.z,
        });
      }
      if (hero.abilityHeal > 0) this.healPlayer(hero.abilityHeal);
      if (hero.abilityShield > 0) p.shield = Math.min(60, p.shield + hero.abilityShield);
    } else if (kind === 'storm') {
      this.events.push(baseEvent);
      for (const e of this.enemies) {
        if (e.dead) continue;
        this.applyHeroDamage(e, hero.abilityDamage, {
          heavy: true,
          knock: hero.abilityKnockback,
          fromX: p.x,
          fromZ: p.z,
        });
        if (!e.dead) e.stun = Math.max(e.stun, hero.abilityDuration * (e.kind === 'boss' ? 0.45 : 1));
      }
    } else if (kind === 'volley') {
      const targets = this.aliveEnemiesByDistance(p.x, p.z);
      const primary = targets[0];
      if (!primary) return;
      this.events.push({ ...baseEvent, x: primary.x, z: primary.z });
      const n = Math.max(1, hero.volleyCount);
      const base = Math.atan2(primary.x - p.x, primary.z - p.z);
      const speed = hero.projectileSpeed * 0.85;
      for (let i = 0; i < n; i++) {
        const target = targets[i % targets.length] ?? primary;
        const side = i % 2 === 0 ? 1 : -1;
        const fan = base + side * this.rng.range(0.55, 1.2);
        this.spawnProjectile({
          owner: 'hero',
          style: hero.projectileStyle,
          heroId: hero.id,
          x: p.x,
          z: p.z,
          vx: Math.sin(fan) * speed,
          vz: Math.cos(fan) * speed,
          speed,
          damage: hero.abilityDamage,
          radius: 0.42,
          life: 3.4,
          pierce: 0,
          splash: hero.abilityRadius,
          homing: true,
          targetId: target.id,
        });
      }
    } else if (kind === 'dash') {
      let dx = input.moveX;
      let dz = input.moveZ;
      if (Math.hypot(dx, dz) < 0.25) {
        dx = Math.sin(p.facing);
        dz = Math.cos(p.facing);
      }
      const len = Math.hypot(dx, dz) || 1;
      p.dashX = dx / len;
      p.dashZ = dz / len;
      p.facing = Math.atan2(p.dashX, p.dashZ);
      p.dashTime = hero.abilityDuration;
      p.dashHitIds = [];
      p.invuln = Math.max(p.invuln, hero.abilityDuration + 0.25);
      this.events.push({ ...baseEvent, angle: p.facing });
      this.dashStrike();
    } else if (kind === 'rift') {
      const target = this.nearestEnemy(p.x, p.z, 99);
      if (!target) return;
      let cx = target.x;
      let cz = target.z;
      if (target.kind !== 'boss') {
        let sx = 0;
        let sz = 0;
        let count = 0;
        for (const e of this.enemies) {
          if (e.dead || e.kind === 'boss') continue;
          if (dist2(target.x, target.z, e.x, e.z) <= hero.abilityRadius * hero.abilityRadius) {
            sx += e.x;
            sz += e.z;
            count += 1;
          }
        }
        if (count > 0) {
          cx = sx / count;
          cz = sz / count;
        }
      }
      const pos = clampToArena(cx, cz, ARENA_RADIUS - 1.2);
      const vortex: VortexState = {
        id: this.nextId++,
        ownerHeroId: hero.id,
        x: pos.x,
        z: pos.z,
        radius: hero.abilityRadius,
        life: hero.abilityDuration,
        duration: hero.abilityDuration,
        tickTimer: 0.18,
        tickDamage: hero.abilityDamage,
        pull: 4.6,
        color: hero.colors.glow,
        glow: hero.colors.accent,
      };
      this.vortexes.push(vortex);
      this.events.push({ ...baseEvent, x: pos.x, z: pos.z });
    } else if (kind === 'timewarp') {
      this.events.push(baseEvent);
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (dist2(p.x, p.z, e.x, e.z) > (hero.abilityRadius + e.radius * 0.3) ** 2) continue;
        const slow = e.kind === 'boss' ? hero.abilitySlow * 0.5 : hero.abilitySlow;
        e.slowTimer = Math.max(e.slowTimer, hero.abilityDuration);
        e.slowFactor = Math.max(e.slowFactor, slow);
        this.applyHeroDamage(e, hero.abilityDamage, {
          heavy: false,
          knock: hero.abilityKnockback,
          fromX: p.x,
          fromZ: p.z,
        });
      }
    }

    p.abilityCooldown = hero.abilityCooldown;
    p.abilityCooldownMax = hero.abilityCooldown;
    p.abilityAnim = 0.42;
  }

  private dashStrike(): void {
    const p = this.player;
    const hero = this.hero;
    for (const e of this.enemies) {
      if (e.dead || p.dashHitIds.includes(e.id)) continue;
      const reach = hero.abilityRadius + e.radius * 0.75 + PLAYER_RADIUS;
      if (dist2(p.x, p.z, e.x, e.z) > reach * reach) continue;
      p.dashHitIds.push(e.id);
      this.applyHeroDamage(e, hero.abilityDamage, {
        heavy: true,
        knock: hero.abilityKnockback,
        fromX: p.x,
        fromZ: p.z,
      });
    }
  }

  private healPlayer(amount: number): void {
    const p = this.player;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + amount);
    const healed = Math.round(p.hp - before);
    if (healed > 0) this.events.push({ type: 'heal', amount: healed });
  }

  // --------------------------------------------------------------- projectiles

  private spawnProjectile(
    init: Omit<ProjectileState, 'id' | 'hitIds' | 'bornAt'>,
  ): ProjectileState {
    const proj: ProjectileState = {
      ...init,
      id: this.nextId++,
      hitIds: [],
      bornAt: this.time,
    };
    this.projectiles.push(proj);
    return proj;
  }

  private spawnOrb(x: number, z: number, angle: number, speed: number, damage: number, life = 6): void {
    this.spawnProjectile({
      owner: 'enemy',
      style: 'orb',
      heroId: null,
      x,
      z,
      vx: Math.sin(angle) * speed,
      vz: Math.cos(angle) * speed,
      speed,
      damage,
      radius: 0.44,
      life,
      pierce: 0,
      splash: 0,
      homing: false,
      targetId: null,
    });
  }

  private updateProjectiles(h: number): void {
    const p = this.player;
    const kept: ProjectileState[] = [];

    for (const proj of this.projectiles) {
      proj.life -= h;
      if (proj.life <= 0) continue;

      if (proj.owner === 'hero' && proj.homing) {
        let target: EnemyState | null | undefined =
          proj.targetId != null
            ? this.enemies.find((e) => e.id === proj.targetId && !e.dead)
            : undefined;
        if (!target) {
          target = this.nearestEnemy(proj.x, proj.z, 99);
          proj.targetId = target ? target.id : null;
        }
        if (target) {
          const desired = Math.atan2(target.x - proj.x, target.z - proj.z);
          const current = Math.atan2(proj.vx, proj.vz);
          let diff = desired - current;
          while (diff > Math.PI) diff -= TAU;
          while (diff < -Math.PI) diff += TAU;
          const maxTurn = 7.5 * h;
          const next = current + clamp(diff, -maxTurn, maxTurn);
          const speed = Math.hypot(proj.vx, proj.vz) || proj.speed;
          proj.vx = Math.sin(next) * speed;
          proj.vz = Math.cos(next) * speed;
        }
      }

      proj.x += proj.vx * h;
      proj.z += proj.vz * h;

      if (proj.owner === 'hero') {
        if (Math.hypot(proj.x, proj.z) > ARENA_RADIUS + 2.5) continue;
        let remove = false;
        for (const e of this.enemies) {
          if (e.dead || e.hp <= 0) continue;
          if (Math.hypot(proj.x - e.x, proj.z - e.z) > proj.radius + e.radius) continue;
          if (proj.splash > 0) {
            const hits = this.enemies.filter(
              (other) =>
                !other.dead &&
                dist2(proj.x, proj.z, other.x, other.z) <=
                  (proj.splash + other.radius * 0.45) ** 2,
            );
            if (!proj.hitIds.includes(e.id) || hits.length > 1) {
              remove = true;
              const ids = new Set(hits.map((other) => other.id));
              proj.hitIds.push(...ids);
              for (const other of hits) {
                this.applyHeroDamage(other, proj.damage, {
                  heavy: proj.damage >= 35,
                  knock: proj.owner === 'hero' && proj.homing ? 1.4 : 0.9,
                  fromX: proj.x,
                  fromZ: proj.z,
                });
              }
            }
            if (remove) break;
          } else {
            if (proj.hitIds.includes(e.id)) continue;
            proj.hitIds.push(e.id);
            this.applyHeroDamage(e, proj.damage, {
              heavy: proj.damage >= 24,
              knock: 0.55,
              fromX: proj.x,
              fromZ: proj.z,
            });
            if (proj.pierce > 0) {
              proj.pierce -= 1;
            } else {
              remove = true;
              break;
            }
          }
          if (this.phase !== 'running') break;
        }
        if (this.phase !== 'running') break;
        if (!remove) kept.push(proj);
      } else {
        if (Math.hypot(proj.x, proj.z) > ARENA_RADIUS + 3.5 || proj.life <= 0) continue;
        if (Math.hypot(proj.x - p.x, proj.z - p.z) <= proj.radius + PLAYER_RADIUS) {
          this.damagePlayer(proj.damage);
          if (this.phase !== 'running') break;
          continue;
        }
        kept.push(proj);
      }
    }

    if (this.phase !== 'running') {
      this.projectiles = [];
    } else {
      this.projectiles = kept;
    }
  }

  private updateVortexes(h: number): void {
    if (this.vortexes.length === 0) return;
    const kept: VortexState[] = [];
    for (const v of this.vortexes) {
      v.life -= h;
      v.tickTimer -= h;
      for (const e of this.enemies) {
        if (e.dead) continue;
        const dx = v.x - e.x;
        const dz = v.z - e.z;
        const d = Math.hypot(dx, dz);
        if (d > v.radius + e.radius * 0.4) continue;
        const pullFactor = e.kind === 'boss' ? 0.22 : e.kind === 'brute' ? 0.55 : 1;
        if (d > 0.25 && v.life > 0.15) {
          e.x += (dx / d) * v.pull * pullFactor * h;
          e.z += (dz / d) * v.pull * pullFactor * h;
        }
      }
      if (v.tickTimer <= 0 && v.life > 0) {
        v.tickTimer += 0.4;
        for (const e of this.enemies) {
          if (e.dead) continue;
          if (dist2(v.x, v.z, e.x, e.z) > (v.radius + e.radius * 0.3) ** 2) continue;
          this.applyHeroDamage(e, v.tickDamage, { heavy: false, knock: 0, fromX: v.x, fromZ: v.z });
        }
      }
      if (v.life > 0 && this.phase === 'running') kept.push(v);
    }
    this.vortexes = this.phase === 'running' ? kept : [];
  }

  // ----------------------------------------------------------------- enemies

  private updateEnemies(h: number): void {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.hitFlash = Math.max(0, e.hitFlash - h);
      e.contactCooldown = Math.max(0, e.contactCooldown - h);
      const slowMul = e.slowTimer > 0 ? 1 - e.slowFactor : 1;
      if (e.slowTimer > 0) {
        e.slowTimer = Math.max(0, e.slowTimer - h);
        if (e.slowTimer <= 0) e.slowFactor = 0;
      }
      e.attackCooldown = Math.max(0, e.attackCooldown - h * slowMul);
      e.summonCooldown = Math.max(0, e.summonCooldown - h * slowMul);

      if (e.stun > 0) {
        e.stun = Math.max(0, e.stun - h);
        e.vx = 0;
        e.vz = 0;
        continue;
      }

      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = Math.hypot(dx, dz) || 0.0001;
      const nx = dx / d;
      const nz = dz / d;
      e.facing = Math.atan2(nx, nz);
      let vx = 0;
      let vz = 0;

      if (e.kind === 'crawler') {
        vx = nx * e.speed * slowMul;
        vz = nz * e.speed * slowMul;
      } else if (e.kind === 'brute') {
        vx = nx * e.speed * slowMul;
        vz = nz * e.speed * slowMul;
      } else if (e.kind === 'drone') {
        if (d > 8.2) {
          vx = nx * e.speed * slowMul;
          vz = nz * e.speed * slowMul;
        } else if (d < 5.0) {
          vx = -nx * e.speed * slowMul;
          vz = -nz * e.speed * slowMul;
        } else {
          vx = -nz * e.orbitDir * e.speed * 0.7 * slowMul;
          vz = nx * e.orbitDir * e.speed * 0.7 * slowMul;
        }
        if (e.attackCooldown <= 0 && d < 12.5) {
          e.attackCooldown = this.rng.range(2.4, 3.1);
          const angle = Math.atan2(dx, dz);
          this.spawnOrb(e.x + nx * 0.7, e.z + nz * 0.7, angle, 7.4, Math.round(e.damage * 0.85), 5);
          this.events.push({ type: 'shoot', owner: 'enemy', style: 'orb', x: e.x, z: e.z });
        }
      } else {
        // Doomsday Core: drifts toward the hero, orbits when close, fires rings and summons adds.
        if (d > 6.4) {
          vx = nx * e.speed * slowMul;
          vz = nz * e.speed * slowMul;
        } else {
          vx = -nz * e.orbitDir * e.speed * 0.55 * slowMul;
          vz = nx * e.orbitDir * e.speed * 0.55 * slowMul;
        }
        if (e.attackCooldown <= 0) {
          e.attackCooldown = 3.4;
          this.bossRingAngle += 0.31;
          const count = 12;
          for (let i = 0; i < count; i++) {
            const angle = this.bossRingAngle + (i / count) * TAU;
            this.spawnOrb(
              e.x + Math.sin(angle) * 2.15,
              e.z + Math.cos(angle) * 2.15,
              angle,
              6.2,
              12,
              8,
            );
          }
          this.events.push({ type: 'shoot', owner: 'enemy', style: 'orb', x: e.x, z: e.z });
        }
        if (e.summonCooldown <= 0) {
          e.summonCooldown = 8.2;
          const adds = this.enemies.filter((other) => !other.dead && other.kind === 'crawler');
          if (adds.length < 4) {
            const need = Math.min(2, 4 - adds.length);
            for (let i = 0; i < need; i++) {
              const angle = this.rng.range(0, TAU);
              const sx = e.x + Math.cos(angle) * 3.3;
              const sz = e.z + Math.sin(angle) * 3.3;
              this.spawnEnemyAt('crawler', sx, sz, true);
            }
            this.events.push({ type: 'summon', count: need });
          }
        }
      }

      e.vx = vx;
      e.vz = vz;
      e.x += vx * h;
      e.z += vz * h;
      const limit = ARENA_RADIUS - (e.kind === 'boss' ? 2.3 : 0.45);
      const pos = clampToArena(e.x, e.z, limit);
      e.x = pos.x;
      e.z = pos.z;
    }
  }

  private separateEnemies(): void {
    const list = this.enemies.filter((e) => !e.dead);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i] as EnemyState;
        const b = list[j] as EnemyState;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dz) || 0.0001;
        const min = a.radius + b.radius;
        if (d >= min) continue;
        const overlap = min - d;
        const nx = dx / d;
        const nz = dz / d;
        const aBoss = a.kind === 'boss';
        const bBoss = b.kind === 'boss';
        if (aBoss && bBoss) continue;
        const aShare = aBoss ? 0 : bBoss ? 1 : 0.5;
        const bShare = bBoss ? 0 : aBoss ? 1 : 0.5;
        const limitA = ARENA_RADIUS - (aBoss ? 2.3 : 0.45);
        const limitB = ARENA_RADIUS - (bBoss ? 2.3 : 0.45);
        const pa = clampToArena(a.x - nx * overlap * aShare, a.z - nz * overlap * aShare, limitA);
        const pb = clampToArena(b.x + nx * overlap * bShare, b.z + nz * overlap * bShare, limitB);
        a.x = pa.x;
        a.z = pa.z;
        b.x = pb.x;
        b.z = pb.z;
      }
    }
  }

  private resolveContacts(): void {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead || this.phase !== 'running') continue;
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const d = Math.hypot(dx, dz) || 0.0001;
      if (d > e.radius + PLAYER_RADIUS) continue;
      if (e.contactCooldown > 0 || p.dashTime > 0) continue;
      e.contactCooldown = e.kind === 'boss' ? 1.2 : e.kind === 'brute' ? 1.05 : 0.85;
      if (p.invuln > 0) continue;
      this.damagePlayer(e.damage);
      if (this.phase !== 'running') break;
      // Push the hero and the attacker apart so contact damage never chains.
      const px = p.x + (dx / d) * 1.3;
      const pz = p.z + (dz / d) * 1.3;
      const pos = clampToArena(px, pz, ARENA_RADIUS - PLAYER_RADIUS);
      p.x = pos.x;
      p.z = pos.z;
      if (e.kind !== 'boss') {
        const ex = e.x - (dx / d) * 0.6;
        const ez = e.z - (dz / d) * 0.6;
        const epos = clampToArena(ex, ez, ARENA_RADIUS - 0.45);
        e.x = epos.x;
        e.z = epos.z;
      }
    }
  }

  // ------------------------------------------------------------ damage/score

  private applyHeroDamage(
    e: EnemyState,
    amount: number,
    options: { heavy?: boolean; knock?: number; fromX: number; fromZ: number },
  ): void {
    if (e.dead || this.phase !== 'running') return;
    const dmg = Math.max(1, Math.round(amount));
    e.hp -= dmg;
    e.hitFlash = 0.14;
    this.damageDealt += dmg;
    this.events.push({
      type: 'enemyHit',
      x: e.x,
      z: e.z,
      amount: dmg,
      heavy: Boolean(options.heavy),
    });
    const knock = options.knock ?? 0;
    if (knock > 0) {
      const dx = e.x - options.fromX;
      const dz = e.z - options.fromZ;
      const d = Math.hypot(dx, dz) || 0.0001;
      const factor = e.kind === 'boss' ? 0.12 : e.kind === 'brute' ? 0.35 : 1;
      const limit = ARENA_RADIUS - (e.kind === 'boss' ? 2.3 : 0.45);
      const pos = clampToArena(e.x + (dx / d) * knock * factor, e.z + (dz / d) * knock * factor, limit);
      e.x = pos.x;
      e.z = pos.z;
    }
    if (e.hp <= 0) {
      e.hp = 0;
      e.dead = true;
      this.registerKill(e);
    }
  }

  private registerKill(e: EnemyState): void {
    this.kills += 1;
    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const mult = this.multiplier();
    this.bestMultiplier = Math.max(this.bestMultiplier, mult);
    const gained = Math.round(e.score * mult);
    this.score += gained;
    this.events.push({
      type: 'enemyDeath',
      x: e.x,
      z: e.z,
      kind: e.kind,
      score: gained,
      combo: this.combo,
      multiplier: mult,
    });
    if (e.kind === 'boss') {
      this.bossDefeated = true;
      this.events.push({ type: 'bossDown' });
      this.finish(true);
    }
  }

  private damagePlayer(amount: number): void {
    const p = this.player;
    if (this.phase !== 'running' || p.invuln > 0 || p.dashTime > 0) return;
    let dmg = Math.max(1, Math.round(amount));
    const absorbed = Math.min(p.shield, dmg);
    p.shield = Math.max(0, p.shield - absorbed);
    dmg -= absorbed;
    this.damageTaken += absorbed;
    if (dmg <= 0) {
      p.invuln = 0.35;
      p.hitFlash = 0.15;
      this.events.push({ type: 'playerHit', amount: absorbed, hp: Math.ceil(p.hp), shield: Math.round(p.shield) });
      return;
    }
    this.damageTaken += dmg;
    p.hp = Math.max(0, p.hp - dmg);
    p.invuln = 0.6;
    p.hitFlash = 0.3;
    this.hits += 1;
    this.combo = 0;
    this.events.push({ type: 'playerHit', amount: dmg + absorbed, hp: Math.ceil(p.hp), shield: Math.round(p.shield) });
    if (p.hp <= 0) this.finish(false);
  }

  private finish(victory: boolean): void {
    if (this.phase !== 'running') return;
    this.phase = victory ? 'victory' : 'defeat';
    this.projectiles = [];
    this.vortexes = [];
    for (const e of this.enemies) e.dead = true;
    if (victory) {
      const bonus = 1000 + Math.round(this.player.hp * 10) + Math.max(0, Math.round(1500 - this.time * 10));
      this.score += bonus;
      this.events.push({ type: 'victory' });
    } else {
      this.events.push({ type: 'defeat' });
    }
  }

  // ----------------------------------------------------------------- helpers

  private nearestEnemy(x: number, z: number, maxRange: number): EnemyState | null {
    let best: EnemyState | null = null;
    let bestD = maxRange * maxRange;
    for (const e of this.enemies) {
      if (e.dead || e.hp <= 0) continue;
      const d = dist2(x, z, e.x, e.z);
      if (d <= bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  private aliveEnemiesByDistance(x: number, z: number): EnemyState[] {
    return this.enemies
      .filter((e) => !e.dead && e.hp > 0)
      .sort((a, b) => dist2(x, z, a.x, a.z) - dist2(x, z, b.x, b.z));
  }
}

export type { ProjectileStyle };
