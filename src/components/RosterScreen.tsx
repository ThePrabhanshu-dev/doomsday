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
          <div className="roster-title-row">
            <div>
              <p className="eyebrow">The full roster</p>
              <h1>Choose your champion</h1>
              <p>Every hero has a different attack, ultimate and rhythm. Try them all.</p>
            </div>
            <span className="roster-count" aria-label={`${HEROES.length} heroes available`}>
              12<span>/12</span>
            </span>
          </div>

          <div className="hero-grid" role="listbox" aria-label="Hero roster">
            {HEROES.map((item) => {
              const selected = item.id === selectedId;
              const rec = save.records[item.id];
              const cardStyle = {
                '--card-primary': item.colors.primary,
                '--card-glow': item.colors.glow,
              } as CSSProperties;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  className={`hero-card${selected ? ' is-selected' : ''}`}
                  style={cardStyle}
                  onClick={() => onSelect(item.id)}
                  data-hero={item.id}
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
                </button>
              );
            })}
          </div>
        </div>

        <aside className="hero-detail" style={style} aria-live="polite">
          <div className="hero-detail-top">
            <div className="hero-detail-art">
              <HeroPortrait hero={hero} />
            </div>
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
                    <i key={n} className={n <= hero.stats[key] ? 'is-on' : ''} />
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
            <button type="button" className="btn btn-primary btn-xl" data-action="launch" onClick={() => onLaunch(hero.id)}>
              Enter the arena
              <ArrowRightIcon />
            </button>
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
        </aside>
      </div>
    </section>
  );
}
