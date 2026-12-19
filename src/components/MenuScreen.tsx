import { motion } from 'motion/react';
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
        <motion.div
          className="menu-copy"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
        >
          <p className="eyebrow menu-eyebrow">
            <span className="pulse-dot" />
            A 3D hero-arena event
          </p>
          <h1 className="menu-title shimmer-text" aria-label="Doomsday">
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
            <motion.button
              type="button"
              className="btn btn-primary btn-xl"
              onClick={onStart}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            >
              Choose your hero
              <ArrowRightIcon />
            </motion.button>
            <motion.button
              type="button"
              className="btn btn-ghost-light"
              onClick={onHowTo}
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            >
              <HelpIcon />
              How to play
            </motion.button>
          </div>
          <motion.dl
            className="menu-stats"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.08, delayChildren: 0.25 } },
            }}
          >
            {[
              { dt: 'Heroes ready', dd: '12' },
              { dt: 'Cores destroyed', dd: String(totalWins) },
              { dt: 'Best score', dd: bestScore > 0 ? formatScore(bestScore) : '—' },
            ].map((s) => (
              <motion.div
                key={s.dt}
                variants={{
                  hidden: { opacity: 0, y: 10 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
                }}
              >
                <dt>{s.dt}</dt>
                <dd>{s.dd}</dd>
              </motion.div>
            ))}
          </motion.dl>
          <p className="menu-original-note">
            An original comic-style universe. All twelve heroes, designs and lore are new.
          </p>
        </motion.div>

        <motion.aside
          className="menu-threat"
          aria-label="Threat assessment"
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.62, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="threat-card glass-strong">
            <span className="scan-line" aria-hidden="true" />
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
              {WAVES.map((wave, i) => (
                <motion.li
                  key={wave.wave}
                  className={wave.boss ? 'is-boss' : ''}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.25 + i * 0.07, ease: [0.16, 1, 0.3, 1] }}
                >
                  <span className="threat-num">{String(wave.wave).padStart(2, '0')}</span>
                  <div>
                    <strong>{wave.name}</strong>
                    <p>{wave.subtitle}</p>
                  </div>
                  {wave.boss && <FlameIcon className="threat-flame" />}
                </motion.li>
              ))}
            </ol>
            <p className="threat-foot">
              <span className="signal-dot" />
              The Core is awake. It is pulling rocks out of the sky.
            </p>
          </div>
        </motion.aside>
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
