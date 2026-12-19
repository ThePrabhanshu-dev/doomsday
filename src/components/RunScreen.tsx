import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import type { AudioEngine } from '../game/audio';
import { GameEngine, InputController } from '../game/engine';
import { WAVES } from '../game/heroes';
import type { HeroDef, RunEvent, RunResult, RunView } from '../game/types';
import { formatScore, formatTime } from '../lib/format';
import { HeroPortrait } from './HeroArt';
import {
  BoltIcon,
  ClockIcon,
  DoomMark,
  HeartIcon,
  PauseIcon,
  ShieldIcon,
  SoundOffIcon,
  SoundOnIcon,
  TargetIcon,
} from './Icons';

interface RunScreenProps {
  hero: HeroDef;
  seed: number;
  paused: boolean;
  soundOn: boolean;
  bestScore: number;
  audio: AudioEngine;
  onEngine: (engine: GameEngine | null) => void;
  onRaceStart: () => void;
  onFinish: (result: RunResult) => void;
  onPause: () => void;
  onLeave: () => void;
  onToggleSound: () => void;
}

export function RunScreen({
  hero,
  seed,
  paused,
  soundOn,
  bestScore,
  audio,
  onEngine,
  onRaceStart,
  onFinish,
  onPause,
  onLeave,
  onToggleSound,
}: RunScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<InputController | null>(null);
  if (!controllerRef.current) controllerRef.current = new InputController();
  const engineRef = useRef<GameEngine | null>(null);

  // HUD nodes written imperatively, never through React state.
  const scoreRef = useRef<HTMLElement | null>(null);
  const comboRef = useRef<HTMLDivElement | null>(null);
  const comboStrongRef = useRef<HTMLElement | null>(null);
  const comboCountRef = useRef<HTMLSpanElement | null>(null);
  const hpFillRef = useRef<HTMLDivElement | null>(null);
  const hpTextRef = useRef<HTMLSpanElement | null>(null);
  const hpBarRef = useRef<HTMLDivElement | null>(null);
  const shieldFillRef = useRef<HTMLDivElement | null>(null);
  const shieldTextRef = useRef<HTMLSpanElement | null>(null);
  const abilityFillRef = useRef<HTMLDivElement | null>(null);
  const abilityTextRef = useRef<HTMLSpanElement | null>(null);
  const abilityPanelRef = useRef<HTMLDivElement | null>(null);
  const abilityBtnRef = useRef<HTMLButtonElement | null>(null);
  const abilityBtnTextRef = useRef<HTMLElement | null>(null);
  const pipsRef = useRef<HTMLDivElement | null>(null);
  const waveLabelRef = useRef<HTMLSpanElement | null>(null);
  const bossWrapRef = useRef<HTMLDivElement | null>(null);
  const bossFillRef = useRef<HTMLDivElement | null>(null);
  const bossHpRef = useRef<HTMLElement | null>(null);
  const timeRef = useRef<HTMLElement | null>(null);
  const enemiesRef = useRef<HTMLElement | null>(null);
  const hitVignetteRef = useRef<HTMLDivElement | null>(null);
  const joyRef = useRef<HTMLDivElement | null>(null);
  const nubRef = useRef<HTMLDivElement | null>(null);
  const calloutBigRef = useRef<HTMLDivElement | null>(null);
  const calloutFeedRef = useRef<HTMLDivElement | null>(null);

  const joyIdRef = useRef<number | null>(null);
  const timersRef = useRef<number[]>([]);
  const calloutTimersRef = useRef<number[]>([]);
  const aliveRef = useRef(true);
  const hitFlashUntilRef = useRef(0);
  const stageRef = useRef<'countdown' | 'live'>('countdown');
  const prevRef = useRef({
    score: -1,
    combo: -1,
    mult: 1,
    hp: -1,
    shield: -1,
    timeout: -1,
    waveIndex: -1,
    waveActive: null as boolean | null,
    phase: '',
    bossHp: -1,
    bossMax: -1,
    timeSec: -1,
    enemiesLeft: -1,
  });

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;
  const onRaceStartRef = useRef(onRaceStart);
  onRaceStartRef.current = onRaceStart;
  const onEngineRef = useRef(onEngine);
  onEngineRef.current = onEngine;
  const audioRef = useRef(audio);
  audioRef.current = audio;

  const [countLabel, setCountLabel] = useState<string | null>(null);
  const [fatal, setFatal] = useState<string | null>(null);

  // ------------------------------------------------------------- HUD updates

  const updateHud = useCallback((view: RunView) => {
    const prev = prevRef.current;
    if (scoreRef.current && prev.score !== view.score) {
      scoreRef.current.textContent = formatScore(view.score);
      prev.score = view.score;
    }

    if (prev.mult !== view.multiplier || prev.combo !== view.combo) {
      if (comboStrongRef.current) comboStrongRef.current.textContent = `×${view.multiplier}`;
      if (comboCountRef.current) comboCountRef.current.textContent = `${view.combo} links`;
      const el = comboRef.current;
      if (el) {
        el.dataset.mult = String(view.multiplier);
        el.classList.toggle('is-hot', view.multiplier >= 2);
        if (view.combo > prev.combo && view.combo > 0) {
          el.classList.remove('is-pop');
          void el.offsetWidth;
          el.classList.add('is-pop');
        }
      }
      prev.mult = view.multiplier;
      prev.combo = view.combo;
    }

    if (prev.hp !== view.hp) {
      hpTextRef.current && (hpTextRef.current.textContent = String(view.hp));
      hpFillRef.current && (hpFillRef.current.style.width = `${Math.max(0, (view.hp / view.maxHp) * 100).toFixed(1)}%`);
      hpBarRef.current?.classList.toggle('is-low', view.hp / view.maxHp < 0.3);
      prev.hp = view.hp;
    }
    if (prev.shield !== view.shield) {
      shieldFillRef.current && (shieldFillRef.current.style.width = `${Math.min(100, (view.shield / 40) * 100).toFixed(1)}%`);
      if (shieldTextRef.current) shieldTextRef.current.textContent = view.shield > 0 ? `+${view.shield} shield` : '';
      prev.shield = view.shield;
    }

    if (Math.abs(prev.timeout - view.abilityCooldown) > 0.02 || prev.timeout < 0) {
      const frac = view.abilityCooldownMax > 0 ? 1 - Math.min(1, view.abilityCooldown / view.abilityCooldownMax) : 1;
      const ready = view.abilityCooldown <= 0.001;
      if (abilityFillRef.current) abilityFillRef.current.style.width = `${(frac * 100).toFixed(1)}%`;
      const stateText = ready ? 'READY' : `${Math.ceil(view.abilityCooldown)}s`;
      if (abilityTextRef.current) abilityTextRef.current.textContent = stateText;
      if (abilityBtnTextRef.current) abilityBtnTextRef.current.textContent = stateText;
      if (abilityPanelRef.current) abilityPanelRef.current.classList.toggle('is-ready', ready);
      const btn = abilityBtnRef.current;
      if (btn) {
        btn.style.setProperty('--ready', frac.toFixed(3));
        btn.classList.toggle('is-ready', ready);
      }
      prev.timeout = view.abilityCooldown;
    }

    if (prev.waveIndex !== view.waveIndex || prev.waveActive !== view.waveActive || prev.phase !== view.phase) {
      const pips = pipsRef.current?.children;
      if (pips) {
        Array.from(pips).forEach((pip, i) => {
          const done = i < view.waveIndex || (view.phase === 'victory' && i <= view.waveIndex);
          const current = i === view.waveIndex && view.phase === 'running' && view.waveActive;
          pip.classList.toggle('is-done', done);
          pip.classList.toggle('is-current', current);
        });
      }
      let label: string;
      if (view.phase === 'victory') label = 'Arena defended';
      else if (view.phase === 'defeat') label = `Fell on wave ${Math.min(3, view.waveIndex + 1)} · ${view.waveName}`;
      else if (view.waveActive) label = `Wave ${view.waveIndex + 1} of 3 · ${view.waveName}`;
      else if (view.waveIndex === 2) label = 'Boss wave incoming · brace';
      else label = `Wave ${view.waveIndex + 1} incoming · ${WAVES[view.waveIndex]?.name ?? ''}`;
      if (waveLabelRef.current) waveLabelRef.current.textContent = label;
      prev.waveIndex = view.waveIndex;
      prev.waveActive = view.waveActive;
      prev.phase = view.phase;
    }

    if (bossWrapRef.current) {
      if (view.boss) {
        bossWrapRef.current.classList.add('is-visible');
        const frac = Math.max(0, Math.min(1, view.boss.hp / view.boss.maxHp));
        if (bossFillRef.current) bossFillRef.current.style.width = `${(frac * 100).toFixed(1)}%`;
        if (bossHpRef.current) bossHpRef.current.textContent = `${view.boss.hp} / ${view.boss.maxHp}`;
        prev.bossHp = view.boss.hp;
        prev.bossMax = view.boss.maxHp;
      } else {
        bossWrapRef.current.classList.remove('is-visible');
      }
    }

    const sec = Math.floor(view.time);
    if (sec !== prev.timeSec) {
      if (timeRef.current) timeRef.current.textContent = formatTime(view.time);
      prev.timeSec = sec;
    }
    if (prev.enemiesLeft !== view.enemiesLeft) {
      if (enemiesRef.current) enemiesRef.current.textContent = String(view.enemiesLeft).padStart(2, '0');
      prev.enemiesLeft = view.enemiesLeft;
    }
    hitVignetteRef.current?.classList.toggle('is-hit', performance.now() < hitFlashUntilRef.current);
  }, []);

  // ---------------------------------------------------------------- callouts

  const pushCallout = useCallback((text: string, tone: string, big = false) => {
    if (big) {
      const host = calloutBigRef.current;
      if (!host) return;
      host.replaceChildren();
      const el = document.createElement('span');
      el.className = `callout callout-${tone} is-big`;
      el.textContent = text;
      host.appendChild(el);
      const timer = window.setTimeout(() => {
        el.remove();
        calloutTimersRef.current = calloutTimersRef.current.filter((t) => t !== timer);
      }, 1300);
      calloutTimersRef.current.push(timer);
      return;
    }
    const host = calloutFeedRef.current;
    if (!host) return;
    while (host.children.length >= 4) host.firstElementChild?.remove();
    const el = document.createElement('span');
    el.className = `callout callout-${tone}`;
    el.textContent = text;
    host.appendChild(el);
    const timer = window.setTimeout(() => {
      el.remove();
      calloutTimersRef.current = calloutTimersRef.current.filter((t) => t !== timer);
    }, 900);
    calloutTimersRef.current.push(timer);
  }, []);

  const handleRunEvent = useCallback(
    (ev: RunEvent) => {
      switch (ev.type) {
        case 'enemyDeath':
          if (ev.kind !== 'boss') {
            pushCallout(ev.multiplier >= 2 ? `+${ev.score}  ×${ev.multiplier}` : `+${ev.score}`, ev.kind === 'brute' ? 'amber' : 'cream');
          }
          break;
        case 'playerHit':
          hitFlashUntilRef.current = performance.now() + 380;
          if (ev.hp > 0) pushCallout(ev.amount > 0 ? `-${ev.amount} HP` : 'SHIELD HELD', ev.hp <= 30 ? 'rose' : 'cream');
          break;
        case 'ability':
          pushCallout(hero.abilityName.toUpperCase(), 'cyan', true);
          break;
        case 'heal':
          pushCallout(`+${ev.amount} HP`, 'mint');
          break;
        case 'waveStart': {
          const plan = WAVES[ev.wave - 1];
          pushCallout(`WAVE ${ev.wave} · ${(plan?.name ?? '').toUpperCase()}`, 'cream', true);
          break;
        }
        case 'waveClear':
          pushCallout(`WAVE ${ev.wave} CLEAR  +${ev.bonus}`, 'mint', true);
          break;
        case 'bossSpawn':
          pushCallout('DOOMSDAY CORE', 'rose', true);
          break;
        case 'summon':
          pushCallout('CORE SUMMONS ADDS', 'rose');
          break;
        case 'bossDown':
          pushCallout('CORE DESTROYED', 'gold', true);
          break;
        case 'victory':
          pushCallout('THE SKY HOLDS', 'gold', true);
          break;
        case 'defeat':
          pushCallout('THE CITY FALLS', 'rose', true);
          break;
        default:
          break;
      }
    },
    [hero.abilityName, pushCallout],
  );

  // ----------------------------------------------------------------- engine

  useEffect(() => {
    aliveRef.current = true;
    const canvas = canvasRef.current;
    const controller = controllerRef.current;
    if (!canvas || !controller) return;
    let engine: GameEngine;
    try {
      engine = new GameEngine({
        canvas,
        hero,
        seed,
        audio: audioRef.current,
        controller,
      });
    } catch (error) {
      console.error('DOOMSDAY could not start the WebGL renderer.', error);
      setFatal(
        'This browser could not start the 3D canvas. Try a newer Chrome, Edge, Firefox or Safari with WebGL turned on.',
      );
      return;
    }
    engineRef.current = engine;
    engine.onHud = updateHud;
    engine.onEvent = handleRunEvent;
    engine.onFinish = (result) => {
      if (!aliveRef.current) return;
      onFinishRef.current(result);
    };
    onEngineRef.current(engine);
    engine.begin();

    const onResize = (): void => engine.resize();
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(onResize);
      observer.observe(canvas);
    }

    const timers = timersRef.current;
    timers.push(
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        setCountLabel('3');
        audioRef.current.playSfx('countdown');
      }, 380),
    );
    timers.push(
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        setCountLabel('2');
        audioRef.current.playSfx('countdown');
      }, 1040),
    );
    timers.push(
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        setCountLabel('1');
        audioRef.current.playSfx('countdown');
      }, 1700),
    );
    timers.push(
      window.setTimeout(() => {
        if (!aliveRef.current) return;
        setCountLabel('FIGHT!');
        audioRef.current.playSfx('countdownGo');
        stageRef.current = 'live';
        engine.go();
        onRaceStartRef.current();
      }, 2360),
    );
    timers.push(
      window.setTimeout(() => {
        if (aliveRef.current) setCountLabel(null);
      }, 3050),
    );

    return () => {
      aliveRef.current = false;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      observer?.disconnect();
      onEngineRef.current(null);
      engine.dispose();
      engineRef.current = null;
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];
      calloutTimersRef.current.forEach((timer) => window.clearTimeout(timer));
      calloutTimersRef.current = [];
    };
  }, [hero, seed, handleRunEvent, updateHud]);

  useEffect(() => {
    engineRef.current?.setPaused(paused);
  }, [paused]);

  // ------------------------------------------------------------ touch input

  const moveJoystick = useCallback((clientX: number, clientY: number) => {
    const el = joyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = (clientX - cx) / (rect.width / 2);
    let dy = (clientY - cy) / (rect.height / 2);
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    controllerRef.current?.setJoystick(dx, dy);
    if (nubRef.current) nubRef.current.style.transform = `translate(${(dx * 34).toFixed(1)}px, ${(dy * 34).toFixed(1)}px)`;
  }, []);

  const resetJoystick = useCallback(() => {
    joyIdRef.current = null;
    controllerRef.current?.setJoystick(0, 0);
    if (nubRef.current) nubRef.current.style.transform = 'translate(0px, 0px)';
  }, []);

  const onJoyDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (joyIdRef.current !== null) return;
    event.preventDefault();
    joyIdRef.current = event.pointerId;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best effort.
    }
    moveJoystick(event.clientX, event.clientY);
  };
  const onJoyMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (joyIdRef.current !== event.pointerId) return;
    event.preventDefault();
    moveJoystick(event.clientX, event.clientY);
  };
  const onJoyEnd = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (joyIdRef.current !== event.pointerId) return;
    event.preventDefault();
    resetJoystick();
  };

  const attackDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // ignore
    }
    controllerRef.current?.setAttack(true);
  };
  const attackUp = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    controllerRef.current?.setAttack(false);
  };
  const abilityDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    event.preventDefault();
    controllerRef.current?.pressAbility();
  };
  const stopMenu = (event: ReactMouseEvent): void => event.preventDefault();

  // ------------------------------------------------------------------ render

  if (fatal) {
    return (
      <div className="run-fatal" role="alert">
        <DoomMark className="fatal-mark" />
        <h1>The sky could not open.</h1>
        <p>{fatal}</p>
        <button type="button" className="btn btn-primary" onClick={onLeave}>
          Back to the roster
        </button>
      </div>
    );
  }

  return (
    <div className="run-screen">
      <div className="stage-surface">
        <canvas ref={canvasRef} className="stage-canvas" aria-label={`${hero.name} fighting in the Doomsday arena`} />
        <div ref={hitVignetteRef} className="hit-vignette" aria-hidden="true" />
      </div>

      <div className="hud">
        <div className="hud-top">
          <div className="hud-hero">
            <div className="hud-hero-badge">
              <HeroPortrait hero={hero} />
            </div>
            <div className="hud-hero-text">
              <span className="hud-kicker">Playing as</span>
              <strong>{hero.name}</strong>
            </div>
          </div>

          <div className="hud-wave">
            <div className="hud-wave-line">
              <div className="wave-pips" ref={pipsRef} aria-hidden="true">
                <span />
                <span />
                <span className="is-boss" />
              </div>
              <span className="hud-wave-label" ref={waveLabelRef}>
                Wave 1 incoming
              </span>
            </div>
            <div className="hud-enemies">
              <span>Threats</span>
              <strong ref={enemiesRef}>00</strong>
            </div>
            <div className="boss-bar" ref={bossWrapRef}>
              <div className="boss-bar-head">
                <span>
                  <ShieldIcon /> DOOMSDAY CORE
                </span>
                <em ref={bossHpRef}>820 / 820</em>
              </div>
              <div className="boss-bar-track">
                <div className="boss-bar-fill" ref={bossFillRef} />
              </div>
            </div>
          </div>

          <div className="hud-right">
            <div className="hud-score">
              <span className="hud-kicker">Score</span>
              <strong ref={scoreRef}>0</strong>
            </div>
            <div className="hud-combo" ref={comboRef} data-mult="1">
              <strong ref={comboStrongRef}>×1</strong>
              <span ref={comboCountRef}>0 links</span>
            </div>
            <div className="hud-buttons">
              <button
                type="button"
                className="hud-icon-btn hud-sound"
                onClick={onToggleSound}
                aria-label={soundOn ? 'Mute sound' : 'Turn sound on'}
                aria-pressed={!soundOn}
              >
                {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
              </button>
              <button type="button" className="hud-icon-btn hud-pause" onClick={onPause} aria-label="Pause run">
                <PauseIcon />
              </button>
            </div>
          </div>
        </div>

        <div className="hud-bottom">
          <div className="hud-vitals">
            <div className="hud-vital-head">
              <span className="hud-kicker">
                <HeartIcon /> Health
              </span>
              <strong>
                <span ref={hpTextRef}>{hero.maxHp}</span>
                <em>/{hero.maxHp}</em>
              </strong>
            </div>
            <div className="health-track" ref={hpBarRef}>
              <div className="health-fill" ref={hpFillRef} />
              <div className="shield-fill" ref={shieldFillRef} />
            </div>
            <span className="shield-label" ref={shieldTextRef} />
            <div className="hud-keys">
              <span>
                <kbd>W</kbd>
                <kbd>A</kbd>
                <kbd>S</kbd>
                <kbd>D</kbd> move
              </span>
              <span>
                <kbd>Space</kbd> attack
              </span>
              <span>
                <kbd>E</kbd> ultimate
              </span>
              <span>
                <kbd>Esc</kbd> pause
              </span>
            </div>
          </div>

          <div className="hud-ability" ref={abilityPanelRef}>
            <div className="hud-ability-head">
              <span className="hud-kicker">
                <BoltIcon /> Ultimate
              </span>
              <span className="ability-state" ref={abilityTextRef}>
                READY
              </span>
            </div>
            <strong>{hero.abilityName}</strong>
            <div className="ability-track">
              <div className="ability-fill" ref={abilityFillRef} />
            </div>
          </div>

          <div className="hud-time">
            <span className="hud-kicker">
              <ClockIcon /> Time
            </span>
            <strong ref={timeRef}>0:00</strong>
            <span className="hud-best">Best {formatScore(bestScore)}</span>
          </div>
        </div>
      </div>

      <div className="callout-big" ref={calloutBigRef} aria-hidden="true" />
      <div className="callout-feed" ref={calloutFeedRef} aria-hidden="true" />

      <div className="touch-controls">
        <div
          className="touch-joystick"
          ref={joyRef}
          role="group"
          aria-label="Movement stick"
          onPointerDown={onJoyDown}
          onPointerMove={onJoyMove}
          onPointerUp={onJoyEnd}
          onPointerCancel={onJoyEnd}
          onLostPointerCapture={onJoyEnd}
          onContextMenu={stopMenu}
        >
          <span className="touch-joy-ring" aria-hidden="true" />
          <div className="touch-nub" ref={nubRef} aria-hidden="true" />
        </div>
        <div className="touch-actions">
          <button
            type="button"
            className="touch-btn touch-ability"
            ref={abilityBtnRef}
            aria-label="Use ultimate"
            onPointerDown={abilityDown}
            onContextMenu={stopMenu}
          >
            <span className="touch-btn-icon">
              <BoltIcon />
            </span>
            <span className="touch-btn-label">Ultimate</span>
            <em ref={abilityBtnTextRef}>READY</em>
          </button>
          <button
            type="button"
            className="touch-btn touch-attack"
            aria-label="Hold to attack"
            onPointerDown={attackDown}
            onPointerUp={attackUp}
            onPointerCancel={attackUp}
            onLostPointerCapture={attackUp}
            onContextMenu={stopMenu}
          >
            <span className="touch-btn-icon">
              <TargetIcon />
            </span>
            <span className="touch-btn-label">Attack</span>
          </button>
        </div>
      </div>

      {countLabel && (
        <div className={`countdown${countLabel === 'FIGHT!' ? ' is-go' : ''}`} role="status" aria-live="assertive">
          <div className="countdown-core" key={countLabel}>
            <span>{countLabel}</span>
          </div>
          <p>{countLabel === 'FIGHT!' ? 'Hold the arena!' : 'The Core is coming…'}</p>
        </div>
      )}
    </div>
  );
}
