import { WAVES } from '../game/heroes';
import { formatScore } from '../lib/format';
import { ArrowRightIcon, DoomMark, FlameIcon, HelpIcon } from './Icons';

export function MenuScreen({
  bestScore,
  totalWins,
  onStart,
  onHowTo,
}: {
  bestScore: number;
  totalWins: number;
  onStart: () => void;
  onHowTo: () => void;
}) {
  return (
    <section className="menu-screen">
      <div className="menu-inner">
        <div className="menu-copy">
          <p className="eyebrow menu-eyebrow">
            <span className="pulse-dot" />
            A 3D hero-arena event
          </p>
          <h1 className="menu-title" aria-label="Doomsday">
            <span className="title-doom">DOOM</span>
            <span className="title-sday">SDAY</span>
          </h1>
          <p className="menu-tagline">Twelve heroes. Three waves. One falling sky.</p>
          <p className="menu-blurb">
            The Doomsday Core has cracked the moon and opened a rift above Nova Bastion. Pick a
            champion, hold the floating arena and break the Core before it drags the last city
            into the dark.
          </p>
          <div className="menu-cta">
            <button type="button" className="btn btn-primary btn-xl" onClick={onStart}>
              Choose your hero
              <ArrowRightIcon />
            </button>
            <button type="button" className="btn btn-ghost-light" onClick={onHowTo}>
              <HelpIcon />
              How to play
            </button>
          </div>
          <dl className="menu-stats">
            <div>
              <dt>Heroes ready</dt>
              <dd>12</dd>
            </div>
            <div>
              <dt>Cores destroyed</dt>
              <dd>{totalWins}</dd>
            </div>
            <div>
              <dt>Best score</dt>
              <dd>{bestScore > 0 ? formatScore(bestScore) : '—'}</dd>
            </div>
          </dl>
          <p className="menu-original-note">
            An original comic-style universe. All twelve heroes, designs and lore are new.
          </p>
        </div>

        <aside className="menu-threat" aria-label="Threat assessment">
          <div className="threat-card">
            <div className="threat-head">
              <span className="threat-mark">
                <DoomMark />
              </span>
              <div>
                <span className="eyebrow">Threat assessment</span>
                <strong>Core integrity: falling</strong>
              </div>
            </div>
            <ol className="threat-list">
              {WAVES.map((wave) => (
                <li key={wave.wave} className={wave.boss ? 'is-boss' : ''}>
                  <span className="threat-num">{String(wave.wave).padStart(2, '0')}</span>
                  <div>
                    <strong>{wave.name}</strong>
                    <p>{wave.subtitle}</p>
                  </div>
                  {wave.boss && <FlameIcon className="threat-flame" />}
                </li>
              ))}
            </ol>
            <p className="threat-foot">
              <span className="signal-dot" />
              The Core is awake. It is pulling rocks out of the sky.
            </p>
          </div>
        </aside>
      </div>

      <footer className="menu-foot">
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
        <span className="menu-foot-note">3D WebGL · keyboard and touch controls</span>
      </footer>
    </section>
  );
}
