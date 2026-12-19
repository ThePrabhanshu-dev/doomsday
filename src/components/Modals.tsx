import { motion } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import type { HeroDef, RunResult } from '../game/types';
import { formatScore, formatTime } from '../lib/format';
import {
  ArrowRightIcon,
  BoltIcon,
  CloseIcon,
  FlameIcon,
  HeartIcon,
  PlayIcon,
  ShieldIcon,
  SoundOffIcon,
  SoundOnIcon,
  StarIcon,
  TargetIcon,
  TrophyIcon,
} from './Icons';

function Overlay({
  children,
  labelledBy,
  cardClass,
}: {
  children: ReactNode;
  labelledBy: string;
  cardClass: string;
}) {
  return (
    <motion.div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={labelledBy}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
    >
      <motion.div
        className={`modal-card ${cardClass}`}
        initial={{ opacity: 0, y: 22, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}

// ------------------------------------------------------------------- how to

export function HowToModal({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  return (
    <Overlay labelledBy="howto-title" cardClass="howto-card">
      <button type="button" className="modal-close" onClick={onClose} aria-label="Close how to play" ref={closeRef}>
        <CloseIcon />
      </button>
      <p className="eyebrow">Field manual</p>
      <h2 id="howto-title" className="modal-title">
        How to survive Doomsday
      </h2>
      <p className="modal-lead">
        Hold the arena through three waves. Break the Doomsday Core before it finishes pulling the
        sky apart. Your attacks aim themselves at the nearest enemy, so you can focus on moving.
      </p>

      <div className="howto-grid">
        <div className="howto-controls">
          <h3>Controls</h3>
          <div className="control-row">
            <span className="control-icon">
              <ArrowRightIcon />
            </span>
            <div>
              <strong>Move</strong>
              <p>
                <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrow keys. On touch, drag the
                left stick.
              </p>
            </div>
          </div>
          <div className="control-row">
            <span className="control-icon">
              <TargetIcon />
            </span>
            <div>
              <strong>Attack</strong>
              <p>
                Hold <kbd>Space</kbd> or the Attack button. Basic attacks fire as fast as your hero
                allows.
              </p>
            </div>
          </div>
          <div className="control-row">
            <span className="control-icon">
              <BoltIcon />
            </span>
            <div>
              <strong>Ultimate</strong>
              <p>
                Press <kbd>E</kbd>, <kbd>Q</kbd> or <kbd>Shift</kbd>. Each hero has a different
                ultimate and cooldown.
              </p>
            </div>
          </div>
          <div className="control-row">
            <span className="control-icon">
              <PlayIcon />
            </span>
            <div>
              <strong>Pause / sound</strong>
              <p>
                <kbd>Esc</kbd> or <kbd>P</kbd> pauses. <kbd>M</kbd> mutes the game.
              </p>
            </div>
          </div>
        </div>

        <div className="howto-tips">
          <h3>Rules of the arena</h3>
          <ul>
            <li>
              <strong>Three waves.</strong> First Impact, Skyfall, then the Doomsday Core itself.
            </li>
            <li>
              <strong>Red circles mean orbs.</strong> Hover Wraiths shoot aimed orbs. The Core fires a
              ring of twelve. Step through the gaps.
            </li>
            <li>
              <strong>Chain your kills.</strong> Every four links raises your score multiplier, up to
              ×5. Getting hit resets it.
            </li>
            <li>
              <strong>Use ultimates early.</strong> A ready ultimate does nothing while you are on
              the floor.
            </li>
            <li>
              <strong>Ranks.</strong> Clear with at most one hit and under 2:45 for an S rank.
            </li>
          </ul>
          <div className="howto-legend">
            <span>
              <i className="legend-dot is-hero" /> Your hero
            </span>
            <span>
              <i className="legend-dot is-orb" /> Enemy orb
            </span>
            <span>
              <i className="legend-dot is-core" /> Doomsday Core
            </span>
          </div>
        </div>
      </div>

      <div className="modal-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onClose}>
          Got it
        </button>
      </div>
    </Overlay>
  );
}

// --------------------------------------------------------------------- pause

export function PauseModal({
  hero,
  waveName,
  soundOn,
  onResume,
  onRestart,
  onRoster,
  onToggleSound,
}: {
  hero: HeroDef;
  waveName: string;
  soundOn: boolean;
  onResume: () => void;
  onRestart: () => void;
  onRoster: () => void;
  onToggleSound: () => void;
}) {
  const resumeRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    resumeRef.current?.focus();
  }, []);
  return (
    <Overlay labelledBy="pause-title" cardClass="pause-card">
      <span className="pause-badge">
        <ShieldIcon />
      </span>
      <p className="eyebrow">{hero.name} · {waveName}</p>
      <h2 id="pause-title" className="modal-title">
        Paused
      </h2>
      <p className="modal-lead">The storm waits. Take a breath, then get back in.</p>
      <div className="pause-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onResume} ref={resumeRef}>
          <PlayIcon />
          Resume
        </button>
        <button type="button" className="btn btn-ghost-light btn-lg" onClick={onRestart}>
          Restart run
        </button>
        <button type="button" className="btn btn-ghost-light btn-lg" onClick={onRoster}>
          Change hero
        </button>
      </div>
      <button type="button" className="text-btn pause-sound" onClick={onToggleSound}>
        {soundOn ? <SoundOnIcon /> : <SoundOffIcon />}
        {soundOn ? 'Sound is on' : 'Sound is off'}
      </button>
      <div className="pause-keys">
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
          <kbd>Esc</kbd> resume
        </span>
      </div>
    </Overlay>
  );
}

// -------------------------------------------------------------------- result

export function ResultModal({
  hero,
  result,
  newBest,
  firstWin,
  onReplay,
  onRoster,
}: {
  hero: HeroDef;
  result: RunResult;
  newBest: boolean;
  firstWin: boolean;
  onReplay: () => void;
  onRoster: () => void;
}) {
  const replayRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    replayRef.current?.focus();
  }, []);
  const victory = result.victory;
  const stats: Array<{ label: string; value: string; icon: ReactNode }> = [
    { label: 'Score', value: formatScore(result.score), icon: <StarIcon /> },
    { label: 'Time', value: formatTime(result.time), icon: <PlayIcon /> },
    { label: 'Kills', value: String(result.kills), icon: <FlameIcon /> },
    { label: 'Best combo', value: `${result.maxCombo} links`, icon: <BoltIcon /> },
    { label: 'Damage dealt', value: formatScore(result.damageDealt), icon: <TargetIcon /> },
    { label: 'Hits taken', value: String(result.hits), icon: <HeartIcon /> },
  ];

  return (
    <Overlay labelledBy="result-title" cardClass={`result-card ${victory ? 'is-victory' : 'is-defeat'}`}>
      <div className="result-top">
        <div className={`grade-badge grade-${result.grade.toLowerCase()}`} aria-label={`Grade ${result.grade}`}>
          <span>{result.grade}</span>
        </div>
        <div className="result-heading">
          <p className="eyebrow">
            {victory ? 'Arena defended' : `Fell on wave ${result.waveReached} · ${result.waveName}`}
          </p>
          <h2 id="result-title" className="modal-title">
            {victory ? 'The sky holds.' : 'The city falls.'}
          </h2>
          <p className="modal-lead">
            {victory
              ? `${hero.name} broke the Doomsday Core and the red moon cracked back into the dark. Nova Bastion is still standing.`
              : `${hero.name} held the arena for ${formatTime(result.time)}. The Core is still up there. Adjust your build and try a new approach.`}
          </p>
        </div>
      </div>

      <div className="result-tags">
        {victory && result.bossDefeated && (
          <span className="result-tag is-gold">
            <TrophyIcon /> Core destroyed
          </span>
        )}
        {newBest && (
          <span className="result-tag is-mint">
            <StarIcon /> New personal best
          </span>
        )}
        {firstWin && (
          <span className="result-tag is-gold">
            <FlameIcon /> First win with {hero.name}
          </span>
        )}
        {result.grade === 'S' && (
          <span className="result-tag is-gold">
            <StarIcon /> Flawless defence
          </span>
        )}
      </div>

      <dl className="result-stats">
        {stats.map((stat) => (
          <div key={stat.label}>
            <dt>
              {stat.icon}
              {stat.label}
            </dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="modal-actions result-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onReplay} ref={replayRef}>
          {victory ? 'Defend again' : 'Try again'}
          <ArrowRightIcon />
        </button>
        <button type="button" className="btn btn-ghost-light btn-lg" onClick={onRoster}>
          Change hero
        </button>
      </div>
    </Overlay>
  );
}
