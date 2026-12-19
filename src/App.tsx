import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HowToModal, PauseModal, ResultModal } from './components/Modals';
import { MenuScreen } from './components/MenuScreen';
import { RosterScreen } from './components/RosterScreen';
import { RunScreen } from './components/RunScreen';
import { getAudio } from './game/audio';
import type { DebugKey, GameEngine } from './game/engine';
import { getHero, isHeroId } from './game/heroes';
import { hashSeed } from './game/rng';
import { AttractScene } from './game/scene';
import type { HeroId, RunResult, RunView, SaveData } from './game/types';
import {
  bestScoreOverall,
  getBrowserStorage,
  loadSave,
  recordRun,
  totalWins,
  writeSave,
} from './lib/save';

type Screen = 'menu' | 'roster' | 'run';

interface ActiveRun {
  heroId: HeroId;
  seed: number;
  key: number;
}

interface ResultState {
  result: RunResult;
  newBest: boolean;
  firstWin: boolean;
}

interface DevApi {
  version: number;
  getScreen: () => Screen;
  getSelected: () => HeroId;
  getSave: () => SaveData;
  getPaused: () => boolean;
  getResultOpen: () => boolean;
  getRun: () => RunView | null;
  setAuto: (auto: boolean) => void;
  setKey: (key: DebugKey, down: boolean) => void;
  launchHero: (id: string) => boolean;
}

export default function App() {
  const audio = useMemo(() => getAudio(), []);
  const [save, setSave] = useState<SaveData>(() => loadSave(getBrowserStorage()));
  const [selectedId, setSelectedId] = useState<HeroId>(() => loadSave(getBrowserStorage()).selectedHero);
  const [screen, setScreen] = useState<Screen>('menu');
  const [activeRun, setActiveRun] = useState<ActiveRun | null>(null);
  const [paused, setPaused] = useState(false);
  const [result, setResult] = useState<ResultState | null>(null);
  const [howto, setHowto] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  const saveRef = useRef(save);
  saveRef.current = save;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const activeRunRef = useRef(activeRun);
  activeRunRef.current = activeRun;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const resultRef = useRef(result);
  resultRef.current = result;
  const engineRef = useRef<GameEngine | null>(null);
  const playLiveRef = useRef(false);
  const runSeq = useRef(0);
  const attractRef = useRef<AttractScene | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const soundOn = !save.muted;

  // ------------------------------------------------------------- persistence

  const commitSave = useCallback((next: SaveData) => {
    saveRef.current = next;
    setSave(next);
    writeSave(next, getBrowserStorage());
  }, []);

  const toggleSound = useCallback(() => {
    const muted = !saveRef.current.muted;
    audio.setMuted(muted);
    if (!muted) audio.playSfx('ui');
    commitSave({ ...saveRef.current, muted });
  }, [audio, commitSave]);

  // ------------------------------------------------------------------ audio

  useEffect(() => {
    audio.setMuted(saveRef.current.muted);
  }, [audio]);

  useEffect(() => {
    const unlock = (): void => {
      audio.unlock();
      setAudioReady(true);
    };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, [audio]);

  useEffect(() => {
    if (!audioReady || screen === 'run') return;
    audio.startMusic('menu');
  }, [audio, audioReady, screen]);

  // ------------------------------------------------------- menu backdrop 3D

  useEffect(() => {
    if (screen === 'run') return;
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    let attract: AttractScene | null = null;
    let raf = 0;
    let last = performance.now();
    let dead = false;
    try {
      attract = new AttractScene(canvas, getHero(selectedIdRef.current));
    } catch (error) {
      console.error('DOOMSDAY could not start the backdrop renderer.', error);
      setBgFailed(true);
      return;
    }
    setBgFailed(false);
    attractRef.current = attract;
    const resize = (): void => {
      if (attract) attract.resize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight);
    };
    resize();
    window.addEventListener('resize', resize);
    const loop = (now: number): void => {
      if (dead || !attract) return;
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      attract.update(dt);
      attract.render();
    };
    raf = requestAnimationFrame(loop);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      if (attractRef.current === attract) attractRef.current = null;
      attract?.dispose();
    };
  }, [screen === 'run']);

  useEffect(() => {
    if (screen === 'run') return;
    attractRef.current?.setHero(getHero(selectedId));
  }, [selectedId, screen]);

  // ---------------------------------------------------------------- actions

  const openHowTo = useCallback(() => {
    audio.playSfx('ui');
    setHowto(true);
  }, [audio]);

  const closeHowTo = useCallback(() => {
    audio.playSfx('uiBack');
    setHowto(false);
  }, [audio]);

  const openRoster = useCallback(() => {
    audio.unlock();
    audio.playSfx('ui');
    setScreen('roster');
  }, [audio]);

  const goMenu = useCallback(() => {
    audio.playSfx('uiBack');
    setScreen('menu');
  }, [audio]);

  const selectHero = useCallback(
    (id: HeroId) => {
      if (!isHeroId(id)) return;
      audio.playSfx('ui');
      setSelectedId(id);
      if (saveRef.current.selectedHero !== id) {
        commitSave({ ...saveRef.current, selectedHero: id });
      }
    },
    [audio, commitSave],
  );

  const launchRun = useCallback(
    (heroId: HeroId) => {
      audio.unlock();
      audio.playSfx('ui');
      runSeq.current += 1;
      playLiveRef.current = false;
      pausedRef.current = false;
      setPaused(false);
      setResult(null);
      setHowto(false);
      setSelectedId(heroId);
      if (saveRef.current.selectedHero !== heroId) {
        commitSave({ ...saveRef.current, selectedHero: heroId });
      }
      setActiveRun({
        heroId,
        seed: (hashSeed(heroId) + runSeq.current * 7919) >>> 0,
        key: runSeq.current,
      });
      setScreen('run');
    },
    [audio, commitSave],
  );

  const handleEngine = useCallback((engine: GameEngine | null) => {
    engineRef.current = engine;
  }, []);

  const handleRaceStart = useCallback(() => {
    playLiveRef.current = true;
  }, []);

  const handleFinish = useCallback(
    (runResult: RunResult) => {
      playLiveRef.current = false;
      pausedRef.current = false;
      setPaused(false);
      const outcome = recordRun(saveRef.current, runResult);
      commitSave(outcome.save);
      if (outcome.newBest || outcome.firstWin) audio.playSfx('unlock');
      setResult({ result: runResult, newBest: outcome.newBest, firstWin: outcome.firstWin });
    },
    [audio, commitSave],
  );

  const pauseGame = useCallback(() => {
    if (!playLiveRef.current || pausedRef.current) return;
    pausedRef.current = true;
    setPaused(true);
    audio.playSfx('ui');
  }, [audio]);

  const resumeGame = useCallback(() => {
    if (!pausedRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    audio.playSfx('ui');
  }, [audio]);

  const changeHero = useCallback(() => {
    audio.playSfx('uiBack');
    playLiveRef.current = false;
    pausedRef.current = false;
    setPaused(false);
    setResult(null);
    setActiveRun(null);
    setScreen('roster');
  }, [audio]);

  const restartRun = useCallback(() => {
    const run = activeRunRef.current;
    if (run) launchRun(run.heroId);
  }, [launchRun]);

  // ------------------------------------------------- auto-pause when hidden

  useEffect(() => {
    const onVisibility = (): void => {
      if (document.hidden && playLiveRef.current) pauseGame();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [pauseGame]);

  // --------------------------------------------------------------- dev hook

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const host = window as unknown as { __doomsday?: DevApi };
    const api: DevApi = {
      version: 1,
      getScreen: () => screenRef.current,
      getSelected: () => selectedIdRef.current,
      getSave: () => saveRef.current,
      getPaused: () => pausedRef.current,
      getResultOpen: () => resultRef.current !== null,
      getRun: () => engineRef.current?.run.view() ?? null,
      setAuto: (auto: boolean) => engineRef.current?.setAuto(auto),
      setKey: (key: DebugKey, down: boolean) => engineRef.current?.setKey(key, down),
      launchHero: (id: string) => {
        if (!isHeroId(id)) return false;
        launchRun(id);
        return true;
      },
    };
    host.__doomsday = api;
    return () => {
      if (host.__doomsday === api) delete host.__doomsday;
    };
  }, [launchRun]);

  // -------------------------------------------------------------- keyboard

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const key = event.key;
      const engine = engineRef.current;

      if (key === 'm' || key === 'M') {
        if (!event.repeat) toggleSound();
        return;
      }

      if (howto) {
        if (key === 'Escape') {
          event.preventDefault();
          closeHowTo();
        }
        return;
      }

      if (screen === 'roster' && key === 'Escape') {
        event.preventDefault();
        goMenu();
        return;
      }

      if (screen !== 'run' || !engine) return;

      if (resultRef.current) {
        if (key === 'Escape') {
          event.preventDefault();
          changeHero();
        }
        return;
      }

      if (pausedRef.current) {
        if (key === 'Escape' || key === 'p' || key === 'P') {
          event.preventDefault();
          if (!event.repeat) resumeGame();
        }
        return;
      }

      if (!playLiveRef.current) {
        if (key === 'Escape') {
          event.preventDefault();
          changeHero();
        }
        return;
      }

      switch (key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          event.preventDefault();
          if (!event.repeat) engine.controller.setDirection('up', true);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          event.preventDefault();
          if (!event.repeat) engine.controller.setDirection('down', true);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          event.preventDefault();
          if (!event.repeat) engine.controller.setDirection('left', true);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          event.preventDefault();
          if (!event.repeat) engine.controller.setDirection('right', true);
          break;
        case ' ':
        case 'Spacebar':
        case 'j':
        case 'J':
          event.preventDefault();
          if (!event.repeat) engine.controller.setAttack(true);
          break;
        case 'e':
        case 'E':
        case 'q':
        case 'Q':
        case 'Shift':
          event.preventDefault();
          if (!event.repeat) engine.controller.pressAbility();
          break;
        case 'Escape':
        case 'p':
        case 'P':
          event.preventDefault();
          if (!event.repeat) pauseGame();
          break;
        default:
          break;
      }
    };

    const onKeyUp = (event: KeyboardEvent): void => {
      const engine = engineRef.current;
      if (!engine) return;
      switch (event.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          engine.controller.setDirection('up', false);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          engine.controller.setDirection('down', false);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          engine.controller.setDirection('left', false);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          engine.controller.setDirection('right', false);
          break;
        case ' ':
        case 'Spacebar':
        case 'j':
        case 'J':
          engine.controller.setAttack(false);
          break;
        default:
          break;
      }
    };

    const onBlur = (): void => {
      engineRef.current?.controller.reset();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [changeHero, closeHowTo, goMenu, howto, pauseGame, resumeGame, screen, toggleSound]);

  // ---------------------------------------------------------------- render

  const activeHero = activeRun ? getHero(activeRun.heroId) : null;
  const pauseWaveName = engineRef.current ? engineRef.current.run.view().waveName : 'The arena';

  return (
    <div className="app" data-screen={screen}>
      {screen !== 'run' && (
        <>
          <canvas
            ref={bgCanvasRef}
            className={`world-backdrop${bgFailed ? ' is-failed' : ''}`}
            aria-hidden="true"
          />
          <div className="aurora" aria-hidden="true">
            <span className="aurora-blob a" />
            <span className="aurora-blob b" />
            <span className="aurora-blob c" />
            <span className="aurora-blob d" />
          </div>
          <div className="grain" aria-hidden="true" />
          <div className="world-scrim" aria-hidden="true" />
        </>
      )}

      <AnimatePresence mode="wait">
        {screen === 'menu' && (
          <motion.div
            key="menu"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <MenuScreen
              bestScore={bestScoreOverall(save)}
              totalWins={totalWins(save)}
              onStart={openRoster}
              onHowTo={openHowTo}
            />
          </motion.div>
        )}

        {screen === 'roster' && (
          <motion.div
            key="roster"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <RosterScreen
              selectedId={selectedId}
              save={save}
              onSelect={selectHero}
              onBack={goMenu}
              onLaunch={launchRun}
              onHowTo={openHowTo}
            />
          </motion.div>
        )}

        {screen === 'run' && activeRun && activeHero && (
          <motion.div
            key={`run-${activeRun.key}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            style={{ height: '100%' }}
          >
            <RunScreen
              key={activeRun.key}
              hero={activeHero}
              seed={activeRun.seed}
              paused={paused}
              soundOn={soundOn}
              bestScore={save.records[activeHero.id]?.bestScore ?? 0}
              audio={audio}
              onEngine={handleEngine}
              onRaceStart={handleRaceStart}
              onFinish={handleFinish}
              onPause={pauseGame}
              onLeave={changeHero}
              onToggleSound={toggleSound}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {screen === 'run' && paused && !result && activeHero && (
        <PauseModal
          hero={activeHero}
          waveName={pauseWaveName}
          soundOn={soundOn}
          onResume={resumeGame}
          onRestart={restartRun}
          onRoster={changeHero}
          onToggleSound={toggleSound}
        />
      )}

      {screen === 'run' && result && (
        <ResultModal
          hero={getHero(result.result.heroId)}
          result={result.result}
          newBest={result.newBest}
          firstWin={result.firstWin}
          onReplay={restartRun}
          onRoster={changeHero}
        />
      )}

      {howto && <HowToModal onClose={closeHowTo} />}
    </div>
  );
}
