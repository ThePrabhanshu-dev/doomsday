// Runtime glue for a DOOMSDAY run: input, fixed RAF loop, simulation, 3D scene,
// audio and finish delivery. React never touches Three.js directly.

import type { AudioEngine } from './audio';
import { autopilotInput } from './autopilot';
import { DoomRun } from './core';
import { GameScene } from './scene';
import type { HeroDef, HeroId, ProjectileStyle, RunEvent, RunInput, RunResult, RunView } from './types';

export type DebugKey = 'up' | 'down' | 'left' | 'right' | 'attack' | 'ability';

/** Collects keyboard, touch joystick and on-screen buttons into one input snapshot. */
export class InputController {
  private up = false;
  private down = false;
  private left = false;
  private right = false;
  private joyX = 0;
  private joyZ = 0;
  private attackHeld = false;
  private abilityPulseUntil = 0;

  setDirection(direction: 'up' | 'down' | 'left' | 'right', down: boolean): void {
    if (direction === 'up') this.up = down;
    else if (direction === 'down') this.down = down;
    else if (direction === 'left') this.left = down;
    else this.right = down;
  }

  setJoystick(x: number, z: number): void {
    this.joyX = Math.min(1, Math.max(-1, x));
    this.joyZ = Math.min(1, Math.max(-1, z));
  }

  setAttack(down: boolean): void {
    this.attackHeld = down;
  }

  pressAbility(): void {
    this.abilityPulseUntil = performance.now() + 90;
  }

  reset(): void {
    this.up = false;
    this.down = false;
    this.left = false;
    this.right = false;
    this.joyX = 0;
    this.joyZ = 0;
    this.attackHeld = false;
    this.abilityPulseUntil = 0;
  }

  snapshot(): RunInput {
    const keysX = (this.right ? 1 : 0) - (this.left ? 1 : 0);
    const keysZ = (this.down ? 1 : 0) - (this.up ? 1 : 0);
    let x = keysX + this.joyX;
    let z = keysZ + this.joyZ;
    const mag = Math.hypot(x, z);
    if (mag > 1) {
      x /= mag;
      z /= mag;
    }
    return {
      moveX: x,
      moveZ: z,
      attack: this.attackHeld,
      ability: performance.now() < this.abilityPulseUntil,
    };
  }
}

export interface GameEngineOptions {
  canvas: HTMLCanvasElement;
  hero: HeroDef;
  seed?: number;
  audio: AudioEngine;
  controller: InputController;
  onHud?: (view: RunView) => void;
  onFinish?: (result: RunResult) => void;
  onEvent?: (event: RunEvent) => void;
}

function shootHeavy(style: ProjectileStyle): boolean {
  return style === 'fire' || style === 'shield';
}

export class GameEngine {
  readonly run: DoomRun;
  readonly controller: InputController;
  readonly hero: HeroDef;

  onHud: ((view: RunView) => void) | null = null;
  onFinish: ((result: RunResult) => void) | null = null;
  onEvent: ((event: RunEvent) => void) | null = null;

  private readonly scene: GameScene;
  private readonly audio: AudioEngine;
  private readonly canvas: HTMLCanvasElement;
  private raf = 0;
  private last = 0;
  private disposed = false;
  private paused = false;
  private started = false;
  private auto = false;
  private finishSent = false;
  private finishTimer: number | null = null;
  private wasAbilityReady = true;
  private musicStarted = false;

  constructor(options: GameEngineOptions) {
    this.canvas = options.canvas;
    this.hero = options.hero;
    this.audio = options.audio;
    this.controller = options.controller;
    this.onHud = options.onHud ?? null;
    this.onFinish = options.onFinish ?? null;
    this.run = new DoomRun({ heroId: options.hero.id, seed: options.seed });
    this.scene = new GameScene(options.canvas, options.hero);
  }

  /** Start rendering the arena during the countdown. */
  begin(): void {
    if (this.raf) return;
    this.last = performance.now();
    this.resize();
    this.scene.sync(this.run, 0, []);
    this.scene.render();
    this.raf = requestAnimationFrame(this.loop);
  }

  /** Release the hero and begin wave one. */
  go(): void {
    if (this.started) return;
    this.started = true;
    this.controller.reset();
  }

  setPaused(paused: boolean): void {
    if (this.paused === paused) return;
    this.paused = paused;
    if (paused) this.controller.reset();
  }

  isPaused(): boolean {
    return this.paused;
  }

  setAuto(auto: boolean): void {
    this.auto = auto;
  }

  setKey(key: DebugKey, down: boolean): void {
    if (key === 'ability') {
      if (down) this.controller.pressAbility();
    } else if (key === 'attack') {
      this.controller.setAttack(down);
    } else {
      this.controller.setDirection(key, down);
    }
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.round(rect.width || this.canvas.clientWidth || window.innerWidth);
    const h = Math.round(rect.height || this.canvas.clientHeight || window.innerHeight);
    this.scene.resize(w, h);
  }

  private loop = (now: number): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const dt = Math.min(0.05, Math.max(0, (now - this.last) / 1000));
    this.last = now;

    const active = this.started && !this.paused && this.run.phase === 'running';
    if (startedOrRunning(this.started, this.run.phase) && !this.musicStarted) {
      this.musicStarted = true;
      this.audio.startMusic('battle');
    }

    if (active) {
      const input = this.auto ? autopilotInput(this.run) : this.controller.snapshot();
      const events = this.run.step(dt, input);
      this.scene.sync(this.run, dt, events);
      this.handleEvents(events);
      this.checkAbilityReady();
      this.checkFinish();
    } else {
      this.scene.sync(this.run, this.paused ? 0 : dt, []);
      if (this.started && this.run.phase !== 'running') this.checkFinish();
    }

    this.scene.render();
    if (this.onHud) this.onHud(this.run.view());
  };

  private checkAbilityReady(): void {
    const cd = this.run.player.abilityCooldown;
    const ready = cd <= 0;
    if (ready && !this.wasAbilityReady) this.audio.playSfx('ready');
    this.wasAbilityReady = ready;
  }

  private handleEvents(events: RunEvent[]): void {
    for (const ev of events) {
      switch (ev.type) {
        case 'shoot':
          this.audio.playSfx('shoot', { style: ev.style, heavy: shootHeavy(ev.style) });
          break;
        case 'slash':
          this.audio.playSfx('shoot', { style: 'arrow' });
          break;
        case 'enemyHit':
          this.audio.playSfx('hit', { heavy: ev.heavy });
          break;
        case 'enemyDeath':
          if (ev.kind === 'boss') this.audio.playSfx('bigKill');
          else this.audio.playSfx('kill');
          break;
        case 'playerHit':
          this.audio.playSfx('hurt');
          break;
        case 'ability':
          this.audio.playSfx('ability');
          break;
        case 'heal':
          this.audio.playSfx('heal');
          break;
        case 'waveStart':
          this.audio.playSfx('wave');
          break;
        case 'waveClear':
          this.audio.playSfx('waveClear');
          break;
        case 'bossSpawn':
          this.audio.playSfx('boss');
          this.audio.startMusic('boss');
          break;
        case 'summon':
          this.audio.playSfx('summon');
          break;
        case 'victory':
          this.audio.stopMusic();
          this.audio.playSfx('victory');
          break;
        case 'defeat':
          this.audio.stopMusic();
          this.audio.playSfx('defeat');
          break;
        default:
          break;
      }
      this.onEvent?.(ev);
    }
  }

  private checkFinish(): void {
    if (this.finishSent) return;
    if (this.run.phase === 'running') return;
    this.finishSent = true;
    const result = this.run.result();
    const delay = this.run.phase === 'victory' ? 1200 : 900;
    this.finishTimer = window.setTimeout(() => {
      this.finishTimer = null;
      if (this.disposed) return;
      this.started = false;
      this.audio.stopMusic();
      this.onFinish?.(result);
    }, delay);
  }

  getResult(): RunResult {
    return this.run.result();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    if (this.finishTimer !== null) window.clearTimeout(this.finishTimer);
    this.finishTimer = null;
    this.audio.stopMusic();
    this.scene.dispose();
    this.onHud = null;
    this.onFinish = null;
    this.onEvent = null;
    this.controller.reset();
  }
}

function startedOrRunning(started: boolean, phase: string): boolean {
  return (started && phase === 'running') || phase === 'victory' || phase === 'defeat';
}

export type { HeroId };
