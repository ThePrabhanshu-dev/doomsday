// Shared types for DOOMSDAY's rules, save data, HUD and visual events.

export type HeroId =
  | 'aegis'
  | 'captain'
  | 'thunder'
  | 'titan'
  | 'nightweb'
  | 'ember'
  | 'stormcaller'
  | 'panther'
  | 'sorcerer'
  | 'ranger'
  | 'warden'
  | 'monarch';

export const HERO_IDS: HeroId[] = [
  'aegis',
  'captain',
  'thunder',
  'titan',
  'nightweb',
  'ember',
  'stormcaller',
  'panther',
  'sorcerer',
  'ranger',
  'warden',
  'monarch',
];

export type BasicKind = 'bolt' | 'twin' | 'spread' | 'pierce' | 'melee' | 'fireball';
export type AbilityKind = 'nova' | 'storm' | 'volley' | 'dash' | 'rift' | 'timewarp';
export type ProjectileStyle =
  | 'bolt'
  | 'shield'
  | 'melee'
  | 'web'
  | 'fire'
  | 'ice'
  | 'claw'
  | 'hex'
  | 'shot'
  | 'arrow'
  | 'sting'
  | 'orb';

export interface HeroColors {
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  dark: string;
  skin: string;
  hair: string;
  cape: string;
  eye: string;
}

export interface HeroStats {
  power: number;
  mobility: number;
  resilience: number;
  reach: number;
}

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  role: string;
  blurb: string;
  lore: string;
  basicName: string;
  basicDesc: string;
  abilityName: string;
  abilityDesc: string;
  basicKind: BasicKind;
  basicCount: number;
  projectileStyle: ProjectileStyle;
  abilityKind: AbilityKind;
  abilityCooldown: number;
  maxHp: number;
  speed: number;
  /** Damage per projectile, or per melee swing. */
  damage: number;
  fireRate: number;
  range: number;
  projectileSpeed: number;
  splash: number;
  pierce: number;
  basicSpread: number;
  abilityDamage: number;
  abilityRadius: number;
  abilityDuration: number;
  abilitySlow: number;
  abilityHeal: number;
  abilityShield: number;
  abilityKnockback: number;
  volleyCount: number;
  colors: HeroColors;
  stats: HeroStats;
}

export type EnemyKind = 'crawler' | 'drone' | 'brute' | 'boss';

export interface EnemyDef {
  kind: EnemyKind;
  name: string;
  hp: number;
  speed: number;
  damage: number;
  radius: number;
  score: number;
  contactCooldown: number;
  barHeight: number;
  barColor: string;
}

export interface PlayerState {
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  shield: number;
  facing: number;
  attackCooldown: number;
  abilityCooldown: number;
  abilityCooldownMax: number;
  invuln: number;
  dashTime: number;
  dashX: number;
  dashZ: number;
  dashHitIds: number[];
  hitFlash: number;
  attackAnim: number;
  abilityAnim: number;
  moving: boolean;
}

export interface EnemyState {
  id: number;
  kind: EnemyKind;
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  maxHp: number;
  radius: number;
  speed: number;
  damage: number;
  score: number;
  contactCooldown: number;
  attackCooldown: number;
  summonCooldown: number;
  stun: number;
  slowTimer: number;
  slowFactor: number;
  facing: number;
  orbitDir: number;
  hitFlash: number;
  bornAt: number;
  dead: boolean;
}

export interface ProjectileState {
  id: number;
  owner: 'hero' | 'enemy';
  style: ProjectileStyle;
  heroId: HeroId | null;
  x: number;
  z: number;
  vx: number;
  vz: number;
  speed: number;
  damage: number;
  radius: number;
  life: number;
  pierce: number;
  splash: number;
  homing: boolean;
  targetId: number | null;
  hitIds: number[];
  bornAt: number;
}

export interface VortexState {
  id: number;
  ownerHeroId: HeroId;
  x: number;
  z: number;
  radius: number;
  life: number;
  duration: number;
  tickTimer: number;
  tickDamage: number;
  pull: number;
  color: string;
  glow: string;
}

export type Grade = 'S' | 'A' | 'B' | 'C' | 'D';

export type RunPhase = 'running' | 'victory' | 'defeat';

export interface RunInput {
  moveX: number;
  moveZ: number;
  attack: boolean;
  ability: boolean;
}

export interface WavePlan {
  wave: number;
  name: string;
  subtitle: string;
  boss: boolean;
  spawns: EnemyKind[];
  spawnInterval: number;
  maxAlive: number;
  clearBonus: number;
}

export interface RunResult {
  heroId: HeroId;
  victory: boolean;
  phase: RunPhase;
  score: number;
  waveReached: number;
  waveName: string;
  kills: number;
  hits: number;
  time: number;
  maxCombo: number;
  bestMultiplier: number;
  damageDealt: number;
  damageTaken: number;
  bossDefeated: boolean;
  grade: Grade;
}

export interface BossView {
  hp: number;
  maxHp: number;
}

export interface RunView {
  phase: RunPhase;
  time: number;
  hp: number;
  maxHp: number;
  shield: number;
  abilityCooldown: number;
  abilityCooldownMax: number;
  dashTime: number;
  invuln: number;
  waveIndex: number;
  waveActive: boolean;
  waveName: string;
  waveSubtitle: string;
  intermission: number;
  enemiesLeft: number;
  boss: BossView | null;
  score: number;
  combo: number;
  multiplier: number;
  kills: number;
  maxCombo: number;
  hits: number;
  playerX: number;
  playerZ: number;
  playerFacing: number;
}

export type RunEvent =
  | { type: 'spawn'; kind: EnemyKind; x: number; z: number }
  | { type: 'shoot'; owner: 'hero' | 'enemy'; style: ProjectileStyle; x: number; z: number }
  | { type: 'slash'; x: number; z: number; angle: number; range: number; heroId: HeroId }
  | { type: 'enemyHit'; x: number; z: number; amount: number; heavy: boolean }
  | { type: 'enemyDeath'; x: number; z: number; kind: EnemyKind; score: number; combo: number; multiplier: number }
  | { type: 'playerHit'; amount: number; hp: number; shield: number }
  | { type: 'ability'; kind: AbilityKind; x: number; z: number; angle: number; radius: number }
  | { type: 'heal'; amount: number }
  | { type: 'waveStart'; wave: number }
  | { type: 'waveClear'; wave: number; bonus: number }
  | { type: 'bossSpawn' }
  | { type: 'bossDown' }
  | { type: 'summon'; count: number }
  | { type: 'victory' }
  | { type: 'defeat' };

export interface HeroRecord {
  bestScore: number;
  bestGrade: Grade;
  bestTime: number | null;
  wins: number;
  bestCombo: number;
}

export interface SaveData {
  version: 1;
  muted: boolean;
  selectedHero: HeroId;
  records: Partial<Record<HeroId, HeroRecord>>;
  totalKills: number;
  totalRuns: number;
  wins: number;
}
