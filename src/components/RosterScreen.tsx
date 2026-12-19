import { AnimatePresence, motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { HEROES, getHero } from '../game/heroes';
import type { HeroId, SaveData } from '../game/types';
import { formatScore, formatTime } from '../lib/format';
import { HeroPortrait } from './HeroArt';
import { ArrowRightIcon, BoltIcon, DoomMark, HelpIcon, ShieldIcon, StarIcon } from './Icons';

const STAT_LABELS: Array<{ key: 'power' | 'mobility' | 'resilience' | 'reach'; label: string }> = [
  { key: 'power', label: 'Power' },
  { key: 'mobility', label: 'Mobility' },
  { key: 'resilience', label: 'Resilience' },
  { key: 'reach', label: 'Reach' },
];

export function RosterScreen({
  selectedId,
  save,
  onSelect,
  onBack,
  onLaunch,
  onHowTo,
}: {
  selectedId: HeroId;
  save: SaveData;
  onSelect: (id: HeroId) => void;
  onBack: () => void;
  onLaunch: (id: HeroId) => void;
  onHowTo: () => void;
}) {
  const hero = getHero(selectedId);
  const record = save.records[selectedId];
  const style = {
    '--hero-primary': hero.colors.primary,
    '--hero-glow': hero.colors.glow,
    '--hero-accent': hero.colors.accent,
  } as CSSProperties;

  return (
    <section className="roster-screen">
      <header className="roster-head">
        <button type="button" className="brand" onClick={onBack} aria-label="Back to DOOMSDAY home">
          <DoomMark className="brand-mark" />
          <span className="brand-name">Doomsday</span>
        </button>
        <div className="roster-head-actions">
          <span className="topbar-note">All twelve heroes are unlocked</span>
          <button type="button" className="btn btn-ghost-light btn-sm" onClick={onHowTo}>
            <HelpIcon />
            How to play
          </button>
        </div>
      </header>

      <div className="roster-layout">
        <div className="roster-main">
          <motion.div
            className="roster-title-row"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <div>
              <p className="eyebrow">The full roster</p>
              <h1>Choose your champion</h1>
              <p>Every hero has a different attack, ultimate and rhythm. Try them all.</p>
            </div>
            <span className="roster-count" aria-label={`${HEROES.length} heroes available`}>
              12<span>/12</span>
            </span>
          </motion.div>

          <motion.div
            className="hero-grid"
            role="listbox"
            aria-label="Hero roster"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.045, delayChildren: 0.12 } },
            }}
          >
            {HEROES.map((item) => {
              const selected = item.id === selectedId;
              const rec = save.records[item.id];
              const cardStyle = {
                '--card-primary': item.colors.primary,
                '--card-glow': item.colors.glow,
              } as CSSProperties;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`hero-card${selected ? ' is-selected' : ''}`}
                  style={cardStyle}
                  onClick={() => onSelect(item.id)}
                  data-hero={item.id}
                  variants={{
                    hidden: { opacity: 0, y: 14, scale: 0.96 },
                    show: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
                  }}
                  whileHover={{ y: -4, scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 300, damping: 22 }}
                >
                  <span className="hero-card-art">
                    <HeroPortrait hero={item} />
                  </span>
                  <span className="hero-card-meta">
                    <strong>{item.name}</strong>
                    <span>{item.role}</span>
                  </span>
                  {rec && (
                    <span className={`hero-card-grade grade-${rec.bestGrade.toLowerCase()}`}>
                      <StarIcon />
                      {rec.bestGrade}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          <motion.aside
            key={hero.id}
            className="hero-detail"
            style={style}
            aria-live="polite"
            initial={{ opacity: 0, x: 18, scale: 0.985 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -18, scale: 0.985 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="hero-detail-top">
              <motion.div
                className="hero-detail-art"
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              >
                <HeroPortrait hero={hero} />
              </motion.div>
              <div className="hero-detail-name">
                <p className="eyebrow">{hero.role}</p>
                <h2>{hero.name}</h2>
                <p className="hero-detail-title">{hero.title}</p>
              </div>
            </div>

            <p className="hero-detail-blurb">{hero.blurb}</p>
            <p className="hero-detail-lore">{hero.lore}</p>

            <div className="hero-stats" aria-label="Hero attributes">
              {STAT_LABELS.map(({ key, label }) => (
                <div className="hero-stat" key={key}>
                  <span>{label}</span>
                  <div className="stat-pips" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <motion.i
                        key={n}
                        className={n <= hero.stats[key] ? 'is-on' : ''}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: 0.3, delay: 0.15 + n * 0.05, ease: [0.16, 1, 0.3, 1] }}
                        style={{ transformOrigin: 'left' }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="hero-kit">
              <div className="kit-row">
                <span className="kit-icon">
                  <ShieldIcon />
                </span>
                <div>
                  <span className="kit-kicker">Basic attack</span>
                  <strong>{hero.basicName}</strong>
                  <p>{hero.basicDesc}</p>
                </div>
              </div>
              <div className="kit-row is-ultimate">
                <span className="kit-icon">
                  <BoltIcon />
                </span>
                <div>
                  <span className="kit-kicker">
                    Ultimate <em>· {hero.abilityCooldown}s cooldown</em>
                  </span>
                  <strong>{hero.abilityName}</strong>
                  <p>{hero.abilityDesc}</p>
                </div>
              </div>
            </div>

            <div className="hero-detail-cta">
              <motion.button
                type="button"
                className="btn btn-primary btn-xl"
                data-action="launch"
                onClick={() => onLaunch(hero.id)}
                whileHover={{ scale: 1.03, y: -2 }}
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              >
                Enter the arena
                <ArrowRightIcon />
              </motion.button>
              <div className="hero-record-line">
                {record ? (
                  <>
                    <StarIcon />
                    <span>
                      Best <strong>{formatScore(record.bestScore)}</strong> · Grade {record.bestGrade}
                      {record.bestTime != null ? ` · ${formatTime(record.bestTime)}` : ''}
                    </span>
                  </>
                ) : (
                  <span>No run yet with {hero.name}. Be the first.</span>
                )}
              </div>
            </div>
          </motion.aside>
        </AnimatePresence>
      </div>
    </section>
  );
}
