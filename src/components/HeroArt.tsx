import type { ReactNode } from 'react';
import type { HeroDef } from '../game/types';

/** Stylised vector portrait for a hero: emblem backdrop, bust and hero-specific headgear. */
export function HeroPortrait({ hero, className }: { hero: HeroDef; className?: string }) {
  const c = hero.colors;
  const id = hero.id;
  let head: ReactNode;
  let behind: ReactNode = null;

  switch (id) {
    case 'aegis':
      head = (
        <>
          <ellipse cx="80" cy="66" rx="28" ry="32" fill={c.primary} />
          <path d="M55 56 Q80 44 105 56 L101 85 Q80 100 59 85Z" fill={c.secondary} />
          <path d="M80 47V86" stroke={c.accent} strokeWidth="2" opacity="0.55" />
          <rect x="62" y="61" width="36" height="8" rx="4" fill="#120c14" />
          <rect x="65" y="62.5" width="12" height="5" rx="2.5" fill={c.glow} />
          <rect x="83" y="62.5" width="12" height="5" rx="2.5" fill={c.glow} />
          <path d="M64 86 H96" stroke={c.dark} strokeWidth="3" strokeLinecap="round" />
        </>
      );
      break;
    case 'captain':
      head = (
        <>
          <ellipse cx="80" cy="67" rx="26" ry="31" fill={c.skin} />
          <path d="M52 60 Q80 22 108 60 L103 70 Q80 54 57 70Z" fill={c.primary} />
          <path d="M53 55 L39 43 L47 60 L37 66 L55 63Z" fill={c.accent} />
          <path d="M107 55 L121 43 L113 60 L123 66 L105 63Z" fill={c.accent} />
          <rect x="61" y="63" width="14" height="6" rx="3" fill={c.primary} />
          <rect x="85" y="63" width="14" height="6" rx="3" fill={c.primary} />
          <ellipse cx="68" cy="66" rx="4" ry="2.2" fill={c.eye} />
          <ellipse cx="92" cy="66" rx="4" ry="2.2" fill={c.eye} />
          <path d="M68 86 Q80 91 92 86" stroke={c.dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    case 'thunder':
      head = (
        <>
          <ellipse cx="80" cy="66" rx="28" ry="32" fill={c.secondary} />
          <path d="M59 62 H101 L96 88 Q80 98 64 88Z" fill={c.skin} />
          <path d="M53 50 L33 38 L43 56 L31 62 L57 62Z" fill={c.accent} />
          <path d="M107 50 L127 38 L117 56 L129 62 L103 62Z" fill={c.accent} />
          <path d="M57 58 H103" stroke={c.secondary} strokeWidth="7" />
          <ellipse cx="69" cy="74" rx="4.5" ry="2.4" fill={c.glow} />
          <ellipse cx="91" cy="74" rx="4.5" ry="2.4" fill={c.glow} />
          <path d="M70 86 Q80 90 90 86" stroke={c.dark} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    case 'titan':
      head = (
        <>
          <ellipse cx="80" cy="67" rx="29" ry="32" fill={c.primary} />
          <path d="M52 57 Q58 31 80 30 Q104 30 110 57 Q96 43 82 48 Q68 42 52 57Z" fill={c.hair} />
          <path d="M60 60 L74 66M100 60 L86 66" stroke={c.hair} strokeWidth="4.5" strokeLinecap="round" />
          <ellipse cx="68" cy="72" rx="4.5" ry="2.4" fill={c.eye} />
          <ellipse cx="92" cy="72" rx="4.5" ry="2.4" fill={c.eye} />
          <path d="M67 86 Q80 92 93 86" stroke={c.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    case 'nightweb':
      head = (
        <>
          <ellipse cx="80" cy="66" rx="28" ry="32" fill={c.primary} />
          <path d="M80 36V96M58 50L102 82M102 50L58 82" stroke={c.dark} strokeWidth="1.4" opacity="0.45" />
          <path d="M62 64 Q71 55 79 65 Q72 74 62 64Z" fill="#f4f1e8" stroke={c.dark} strokeWidth="2.4" />
          <path d="M98 64 Q89 55 81 65 Q88 74 98 64Z" fill="#f4f1e8" stroke={c.dark} strokeWidth="2.4" />
        </>
      );
      break;
    case 'ember':
      behind = <ellipse cx="80" cy="58" rx="38" ry="44" fill={c.hair} />;
      head = (
        <>
          <ellipse cx="80" cy="68" rx="25" ry="30" fill={c.skin} />
          <path d="M52 60 Q56 28 80 26 Q104 28 108 60 Q95 45 80 49 Q65 45 52 60Z" fill={c.hair} />
          <path d="M62 43 Q80 15 98 43 L92 45 Q80 28 68 45Z" fill={c.accent} />
          <circle cx="80" cy="39" r="5" fill={c.glow} />
          <ellipse cx="69" cy="70" rx="4.5" ry="2.4" fill={c.glow} />
          <ellipse cx="91" cy="70" rx="4.5" ry="2.4" fill={c.glow} />
          <path d="M70 86 Q80 92 90 86" stroke={c.primary} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    case 'stormcaller':
      behind = <ellipse cx="80" cy="58" rx="38" ry="44" fill={c.hair} />;
      head = (
        <>
          <ellipse cx="80" cy="68" rx="24" ry="30" fill={c.skin} />
          <path d="M54 59 Q56 30 80 28 Q104 30 106 59 Q94 41 80 47 Q66 41 54 59Z" fill={c.hair} />
          <path d="M64 46 L80 37 L96 46 L93 51 L80 44 L67 51Z" fill={c.accent} />
          <circle cx="80" cy="43" r="4.5" fill={c.glow} />
          <ellipse cx="69" cy="70" rx="4.5" ry="2.4" fill={c.glow} />
          <ellipse cx="91" cy="70" rx="4.5" ry="2.4" fill={c.glow} />
          <path d="M72 86 Q80 89 88 86" stroke={c.secondary} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    case 'panther':
      behind = (
        <>
          <path d="M55 44 L51 25 L68 38Z" fill={c.primary} />
          <path d="M105 44 L109 25 L92 38Z" fill={c.primary} />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="67" rx="28" ry="32" fill={c.primary} />
          <path d="M62 64 Q68 60 75 66M98 64 Q92 60 85 66" stroke={c.accent} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M66 84 Q80 90 94 84" stroke={c.accent} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M40 126 Q80 148 120 126" stroke={c.accent} strokeWidth="4" fill="none" strokeDasharray="3 5" strokeLinecap="round" />
        </>
      );
      break;
    case 'sorcerer':
      behind = (
        <>
          <path d="M50 118 L38 74 L62 96Z" fill={c.secondary} />
          <path d="M110 118 L122 74 L98 96Z" fill={c.secondary} />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="68" rx="24" ry="30" fill={c.skin} />
          <path d="M54 60 Q56 32 80 30 Q104 32 106 60 Q93 45 64 49Z" fill={c.hair} />
          <path d="M66 48 Q80 42 94 48" stroke={c.accent} strokeWidth="1.6" fill="none" opacity="0.55" />
          <ellipse cx="69" cy="69" rx="4.5" ry="2.4" fill={c.glow} />
          <ellipse cx="91" cy="69" rx="4.5" ry="2.4" fill={c.glow} />
          <path d="M73 87 L80 104 L87 87Z" fill={c.hair} />
        </>
      );
      break;
    case 'ranger':
      head = (
        <>
          <ellipse cx="80" cy="68" rx="25" ry="30" fill={c.skin} />
          <path d="M54 61 Q56 32 80 30 Q104 32 106 61 Q92 42 68 47Z" fill={c.hair} />
          <path d="M56 63 H104 L100 80 Q80 92 60 80Z" fill={c.secondary} />
          <rect x="62" y="67" width="13" height="5.5" rx="2.7" fill={c.glow} />
          <rect x="85" y="67" width="13" height="5.5" rx="2.7" fill={c.glow} />
          <path d="M55 69 Q44 71 50 83" stroke={c.dark} strokeWidth="3" fill="none" />
          <circle cx="51" cy="85" r="3" fill={c.accent} />
          <path d="M70 87 H90" stroke={c.dark} strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
      break;
    case 'warden':
      behind = <ellipse cx="80" cy="58" rx="36" ry="42" fill={c.hair} />;
      head = (
        <>
          <ellipse cx="80" cy="68" rx="24" ry="30" fill={c.skin} />
          <path d="M55 60 Q58 32 80 30 Q102 32 105 60 Q93 43 67 48Z" fill={c.hair} />
          <path d="M55 61 H105" stroke={c.accent} strokeWidth="6" strokeLinecap="round" />
          <path d="M104 62 Q118 84 108 106" stroke={c.dark} strokeWidth="2.2" fill="none" />
          <ellipse cx="69" cy="73" rx="4.5" ry="2.4" fill={c.glow} />
          <ellipse cx="91" cy="73" rx="4.5" ry="2.4" fill={c.glow} />
          <path d="M74 87 H86" stroke={c.primary} strokeWidth="2.5" strokeLinecap="round" />
        </>
      );
      break;
    default: // monarch
      behind = (
        <>
          <path d="M64 42 Q60 22 51 17" stroke={c.accent} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <path d="M96 42 Q100 22 109 17" stroke={c.accent} strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="51" cy="17" r="4.5" fill={c.glow} />
          <circle cx="109" cy="17" r="4.5" fill={c.glow} />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="68" rx="24" ry="30" fill={c.skin} />
          <path d="M56 60 Q58 32 80 30 Q102 32 104 60 Q92 45 68 49Z" fill={c.hair} />
          <path d="M60 64 Q68 59 76 66M100 64 Q92 59 84 66" stroke={c.secondary} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <ellipse cx="68" cy="74" rx="4.7" ry="2.6" fill={c.eye} />
          <ellipse cx="92" cy="74" rx="4.7" ry="2.6" fill={c.eye} />
          <path d="M71 87 Q80 93 89 87" stroke={c.primary} strokeWidth="3" fill="none" strokeLinecap="round" />
        </>
      );
  }

  return (
    <svg viewBox="0 0 160 160" className={className} role="img" aria-label={`${hero.name} portrait`}>
      <defs>
        <radialGradient id={`hp-bg-${id}`} cx="50%" cy="35%" r="82%">
          <stop offset="0" stopColor={c.glow} stopOpacity="0.55" />
          <stop offset="0.55" stopColor={c.dark} />
          <stop offset="1" stopColor="#07040a" />
        </radialGradient>
        <linearGradient id={`hp-suit-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.primary} />
          <stop offset="1" stopColor={c.dark} />
        </linearGradient>
        <clipPath id={`hp-clip-${id}`}>
          <rect width="160" height="160" rx="22" />
        </clipPath>
      </defs>
      <g clipPath={`url(#hp-clip-${id})`}>
        <rect width="160" height="160" fill={`url(#hp-bg-${id})`} />
        <g opacity="0.3" stroke={c.glow} strokeWidth="1" fill="none">
          <circle cx="80" cy="74" r="54" />
          <circle cx="80" cy="74" r="66" strokeDasharray="3 7" />
        </g>
        <circle cx="80" cy="68" r="48" fill={c.glow} opacity="0.14" />
        {behind}
        <rect x="69" y="91" width="22" height="24" rx="6" fill={c.dark} />
        {head}
        <path d="M20 160 C22 126 44 112 80 108 C116 112 138 126 140 160Z" fill={`url(#hp-suit-${id})`} />
        <path d="M20 160 C24 132 40 118 58 113 L63 160Z" fill={c.secondary} opacity="0.82" />
        <path d="M102 112 C122 118 136 132 140 160 H105Z" fill={c.secondary} opacity="0.72" />
        <g transform="translate(80 132)" fill={c.accent}>
          <path d="M0 -10 L2.6 -2.6 L10 0 L2.6 2.6 L0 10 L-2.6 2.6 L-10 0 L-2.6 -2.6Z" />
          <circle r="2" fill={c.dark} />
        </g>
        <rect x="0.5" y="0.5" width="159" height="159" rx="21.5" fill="none" stroke="#fff" strokeOpacity="0.1" />
      </g>
    </svg>
  );
}
