import type { ReactNode } from 'react';
import type { HeroDef } from '../game/types';

/** Stylised vector portrait for a hero: emblem backdrop, bust and hero-specific headgear. */
export function HeroPortrait({ hero, className }: { hero: HeroDef; className?: string }) {
  const c = hero.colors;
  const id = hero.id;
  let head: ReactNode;
  let behind: ReactNode = null;

  switch (id) {
    case 'aegis': {
      // Copper Sentinel: brass gear, copper dome, porthole visor with a cyan eye slit.
      behind = (
        <>
          <circle cx="80" cy="62" r="48" fill="none" stroke={c.secondary} strokeWidth="9" strokeDasharray="9 7" opacity="0.65" />
          <path d="M42 94 H26 V82" stroke={c.secondary} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M118 94 H134 V82" stroke={c.secondary} strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
      head = (
        <>
          <path d="M80 28 Q88 36 88 54 L72 54 Q72 36 80 28Z" fill={c.secondary} />
          <ellipse cx="80" cy="62" rx="31" ry="33" fill={c.primary} />
          <ellipse cx="80" cy="61" rx="27" ry="29" fill="none" stroke={c.accent} strokeWidth="1.6" opacity="0.45" />
          <circle cx="80" cy="64" r="21" fill={c.accent} />
          <circle cx="80" cy="64" r="15.5" fill="#102228" />
          <rect x="69" y="60" width="22" height="7" rx="3.5" fill={c.glow} />
          <rect x="61" y="63" width="5" height="3" rx="1.5" fill={c.accent} opacity="0.8" />
          <rect x="94" y="63" width="5" height="3" rx="1.5" fill={c.accent} opacity="0.8" />
          <circle cx="52" cy="58" r="2.4" fill={c.accent} />
          <circle cx="108" cy="58" r="2.4" fill={c.accent} />
          <circle cx="55" cy="82" r="2.2" fill={c.accent} opacity="0.8" />
          <circle cx="105" cy="82" r="2.2" fill={c.accent} opacity="0.8" />
          <rect x="66" y="90" width="28" height="7" rx="3" fill={c.secondary} />
        </>
      );
      break;
    }
    case 'captain': {
      // Wayfinder: wide-brim hat with a compass diamond, indigo coat and calm eyes.
      behind = (
        <>
          <circle cx="80" cy="64" r="48" fill="none" stroke={c.glow} strokeWidth="1.5" opacity="0.45" />
          <path d="M80 16 L85 40 L80 44 L75 40Z" fill={c.glow} opacity="0.5" />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="72" rx="24" ry="27" fill={c.hair} />
          <ellipse cx="80" cy="72" rx="21" ry="25" fill={c.skin} />
          <path d="M59 64 Q51 82 58 96" stroke={c.hair} strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M101 64 Q109 82 102 96" stroke={c.hair} strokeWidth="7" fill="none" strokeLinecap="round" />
          <ellipse cx="69" cy="72" rx="4.2" ry="2.4" fill="#1b1b2f" />
          <ellipse cx="91" cy="72" rx="4.2" ry="2.4" fill="#1b1b2f" />
          <circle cx="70.2" cy="71.2" r="1.1" fill="#ffffff" />
          <circle cx="92.2" cy="71.2" r="1.1" fill="#ffffff" />
          <path d="M72 86 Q80 90 88 86" stroke={c.dark} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M57 50 Q57 22 80 22 Q103 22 103 50Z" fill={c.primary} />
          <rect x="59" y="41" width="42" height="7" rx="2" fill={c.secondary} />
          <path d="M80 27 L83 34 L80 37 L77 34Z" fill={c.accent} />
          <ellipse cx="80" cy="51" rx="46" ry="10" fill={c.primary} />
          <ellipse cx="80" cy="53.5" rx="46" ry="7.5" fill={c.secondary} opacity="0.3" />
          <path d="M34 51 Q80 60 126 51" stroke={c.accent} strokeWidth="1.5" fill="none" opacity="0.7" />
        </>
      );
      break;
    }
    case 'thunder': {
      // Volt Howler: silver spikes, goggles on the forehead, wide grin and spark marks.
      behind = (
        <>
          <path d="M34 24 L44 46 L37 46 L48 68" stroke={c.accent} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M126 24 L116 46 L123 46 L112 68" stroke={c.accent} strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="70" rx="25" ry="29" fill={c.skin} />
          <path d="M54 62 L46 34 L60 44 L62 20 L72 40 L80 12 L88 40 L98 20 L100 44 L114 34 L106 62 Q94 46 80 50 Q66 46 54 62Z" fill={c.hair} />
          <path d="M62 42 L64 28 L70 40Z M98 42 L96 28 L90 40Z" fill="#ffffff" opacity="0.5" />
          <rect x="58" y="46" width="44" height="6" rx="3" fill={c.secondary} />
          <circle cx="69" cy="49" r="8.5" fill={c.dark} stroke={c.accent} strokeWidth="3" />
          <circle cx="91" cy="49" r="8.5" fill={c.dark} stroke={c.accent} strokeWidth="3" />
          <circle cx="69" cy="49" r="4.5" fill={c.glow} />
          <circle cx="91" cy="49" r="4.5" fill={c.glow} />
          <ellipse cx="69" cy="71" rx="4.5" ry="2.6" fill="#181a26" />
          <ellipse cx="91" cy="71" rx="4.5" ry="2.6" fill="#181a26" />
          <circle cx="70" cy="70" r="1.1" fill="#ffffff" />
          <circle cx="92" cy="70" r="1.1" fill="#ffffff" />
          <path d="M67 84 Q80 94 93 83" stroke={c.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M73 86 L76 89 M87 86 L84 89" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <path d="M58 78 L61 82 L58 82 L61 86" stroke={c.accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M102 78 L99 82 L102 82 L99 86" stroke={c.accent} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
      break;
    }
    case 'titan': {
      // Cinderpeak: basalt face, glowing cracks, ember eyes and a flame crest.
      behind = (
        <>
          <path d="M44 66 Q38 34 58 44 Q58 16 78 34 Q92 10 98 40 Q116 28 116 66 Q98 54 80 58 Q62 54 44 66Z" fill={c.glow} opacity="0.55" />
          <path d="M56 58 Q54 38 66 46 Q68 28 80 42 Q90 26 94 48 Q104 42 104 60 Q92 52 80 56 Q68 52 56 58Z" fill={c.accent} opacity="0.7" />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="70" rx="29" ry="31" fill={c.primary} />
          <path d="M64 48 L68 58 L62 64 M96 48 L92 58 L98 64 M58 78 L64 82 L60 88" stroke={c.glow} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M59 63 Q68 58 76 64" stroke={c.dark} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M101 63 Q92 58 84 64" stroke={c.dark} strokeWidth="5" fill="none" strokeLinecap="round" />
          <ellipse cx="69" cy="71" rx="5.2" ry="2.8" fill={c.accent} />
          <ellipse cx="91" cy="71" rx="5.2" ry="2.8" fill={c.accent} />
          <ellipse cx="69" cy="71" rx="2.2" ry="1.4" fill="#fff3d6" />
          <ellipse cx="91" cy="71" rx="2.2" ry="1.4" fill="#fff3d6" />
          <path d="M67 86 Q80 93 93 86" stroke={c.dark} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M73 92 L74 87 M80 94 L80 88 M87 92 L86 87" stroke={c.dark} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M53 54 L60 26 L68 42 L76 10 L84 40 L94 20 L100 46 L110 34 L107 56 Q93 42 80 46 Q67 42 53 54Z" fill={c.glow} />
          <path d="M68 50 L74 28 L79 42 L85 24 L90 46 Q84 42 80 44 Q74 42 68 50Z" fill={c.accent} />
        </>
      );
      break;
    }
    case 'nightweb': {
      // Tetherjack: teal hood, glowing goggles, marigold scarf and a grapple spool.
      behind = (
        <>
          <path d="M46 100 Q40 28 80 24 Q120 28 114 100Z" fill={c.primary} />
          <path d="M47 96 Q42 32 80 26" stroke={c.accent} strokeWidth="2" fill="none" opacity="0.35" />
          <circle cx="30" cy="70" r="15" fill={c.secondary} />
          <circle cx="30" cy="70" r="8" fill={c.dark} />
          <circle cx="30" cy="70" r="3.5" fill={c.glow} />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="72" rx="23" ry="27" fill={c.skin} />
          <path d="M55 68 Q54 38 80 34 Q106 38 105 68 Q94 52 80 54 Q66 52 55 68Z" fill={c.primary} />
          <path d="M56 70 Q55 44 80 40 Q105 44 104 70" stroke={c.dark} strokeWidth="2" fill="none" opacity="0.35" />
          <rect x="58" y="61" width="44" height="6" rx="3" fill={c.dark} />
          <circle cx="69" cy="64" r="9.2" fill={c.dark} stroke={c.secondary} strokeWidth="3.4" />
          <circle cx="91" cy="64" r="9.2" fill={c.dark} stroke={c.secondary} strokeWidth="3.4" />
          <circle cx="69" cy="64" r="5.2" fill={c.glow} />
          <circle cx="91" cy="64" r="5.2" fill={c.glow} />
          <circle cx="67.5" cy="62.5" r="1.6" fill="#ffffff" />
          <circle cx="89.5" cy="62.5" r="1.6" fill="#ffffff" />
          <path d="M71 85 Q81 92 92 84" stroke={c.dark} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M54 96 Q80 110 106 96 L109 106 Q80 120 51 106Z" fill={c.secondary} />
          <path d="M58 104 Q80 115 102 104" stroke={c.dark} strokeWidth="1.6" fill="none" opacity="0.3" />
        </>
      );
      break;
    }
    case 'ember': {
      // Cinder Silk: dark high bun with a glowing pin, warm eye shadow and a sly smile.
      behind = (
        <>
          <circle cx="80" cy="38" r="17" fill={c.hair} />
          <path d="M92 42 L108 14" stroke={c.accent} strokeWidth="3" strokeLinecap="round" />
          <circle cx="109" cy="12" r="4.5" fill={c.glow} />
          <circle cx="80" cy="64" r="50" fill="none" stroke={c.glow} strokeWidth="1.4" strokeDasharray="3 8" opacity="0.5" />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="72" rx="24" ry="27" fill={c.skin} />
          <path d="M55 66 Q54 44 80 42 Q106 44 105 66 Q94 52 80 54 Q66 52 55 66Z" fill={c.hair} />
          <circle cx="80" cy="38" r="15" fill={c.hair} />
          <path d="M70 40 Q80 34 90 40" stroke={c.accent} strokeWidth="2" fill="none" opacity="0.6" />
          <path d="M62 68 Q67 63 73 68" stroke={c.accent} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M98 68 Q93 63 87 68" stroke={c.accent} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <ellipse cx="69" cy="73" rx="4.6" ry="2.7" fill="#2a1418" />
          <ellipse cx="91" cy="73" rx="4.6" ry="2.7" fill="#2a1418" />
          <circle cx="70.2" cy="72" r="1.2" fill={c.glow} />
          <circle cx="92.2" cy="72" r="1.2" fill={c.glow} />
          <path d="M72 86 Q80 92 88 86 Q84 90 80 90 Q76 90 72 86Z" fill={c.primary} />
          <circle cx="58" cy="78" r="2.2" fill={c.accent} opacity="0.5" />
          <circle cx="102" cy="78" r="2.2" fill={c.accent} opacity="0.5" />
        </>
      );
      break;
    }
    case 'stormcaller': {
      // Rimeveil: pale pointed hood, snow mark, pale glowing eyes and frost strands.
      behind = (
        <>
          <path d="M46 100 Q42 32 80 24 Q86 8 92 26 Q118 32 114 100Z" fill={c.primary} />
          <path d="M47 96 Q43 34 80 26" stroke={c.secondary} strokeWidth="2.4" fill="none" opacity="0.5" />
          <circle cx="80" cy="64" r="48" fill="none" stroke={c.glow} strokeWidth="1.4" strokeDasharray="4 8" opacity="0.5" />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="72" rx="21" ry="26" fill={c.skin} />
          <path d="M55 70 Q55 38 80 35 Q105 38 105 70 Q94 54 80 56 Q66 54 55 70Z" fill={c.primary} />
          <ellipse cx="80" cy="72" rx="23" ry="27" fill="none" stroke={c.secondary} strokeWidth="3" opacity="0.7" />
          <path d="M80 50 V62 M74 53 L86 59 M86 53 L74 59" stroke={c.secondary} strokeWidth="2" strokeLinecap="round" />
          <path d="M61 67 Q66 64 73 67 M99 67 Q94 64 87 67" stroke={c.accent} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <ellipse cx="69" cy="73" rx="4.4" ry="2.2" fill={c.glow} />
          <ellipse cx="91" cy="73" rx="4.4" ry="2.2" fill={c.glow} />
          <path d="M74 87 Q80 90 86 87" stroke={c.secondary} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M58 74 Q50 90 58 102 M102 74 Q110 90 102 102" stroke={c.hair} strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.9" />
        </>
      );
      break;
    }
    case 'panther': {
      // Vesper: wide-brim hat with a pale feather, burgundy half mask and glowing eye slits.
      behind = (
        <>
          <ellipse cx="80" cy="50" rx="52" ry="12" fill={c.primary} />
          <ellipse cx="80" cy="52" rx="52" ry="9" fill="none" stroke={c.glow} strokeWidth="1.4" opacity="0.5" />
        </>
      );
      head = (
        <>
          <path d="M54 70 Q52 44 80 42 Q108 44 106 70 L106 96 Q80 110 54 96Z" fill={c.hair} />
          <ellipse cx="80" cy="74" rx="22" ry="26" fill={c.skin} />
          <path d="M56 70 Q56 46 80 44 Q104 46 104 70 Q92 58 80 60 Q68 58 56 70Z" fill={c.hair} />
          <path d="M58 68 Q80 60 102 68 L99 86 Q80 98 61 86Z" fill={c.secondary} />
          <path d="M69 72 Q74 68 79 73" stroke={c.glow} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M91 72 Q86 68 81 73" stroke={c.glow} strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M74 88 Q80 91 86 88" stroke={c.accent} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M58 46 Q58 20 80 20 Q102 20 102 46Z" fill={c.primary} />
          <rect x="59" y="38" width="42" height="8" rx="2" fill={c.secondary} />
          <path d="M63 42 L67 30 L71 42Z" fill={c.accent} opacity="0.65" />
          <ellipse cx="80" cy="50" rx="52" ry="11" fill={c.primary} />
          <path d="M28 50 Q80 61 132 50" stroke={c.glow} strokeWidth="1.4" fill="none" opacity="0.55" />
          <path d="M104 38 Q120 24 132 10" stroke={c.accent} strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M114 26 L126 28 M118 20 L120 32" stroke={c.accent} strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
      break;
    }
    case 'sorcerer': {
      // Inkwright: dark bob, round spectacles, floating books and a rune ring.
      behind = (
        <>
          <circle cx="80" cy="66" r="50" fill="none" stroke={c.glow} strokeWidth="2.2" strokeDasharray="6 9" opacity="0.75" />
          <g transform="rotate(-14 32 92)">
            <rect x="8" y="78" width="24" height="26" rx="2" fill={c.secondary} />
            <rect x="32" y="78" width="24" height="26" rx="2" fill={c.secondary} />
            <rect x="30" y="78" width="4" height="26" fill={c.accent} />
            <path d="M12 86 H28 M12 92 H26 M36 86 H52 M36 92 H50" stroke={c.dark} strokeWidth="1.4" opacity="0.55" />
          </g>
          <g transform="rotate(12 126 100)">
            <rect x="118" y="88" width="20" height="16" rx="2" fill={c.secondary} opacity="0.8" />
          </g>
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="70" rx="23" ry="27" fill={c.skin} />
          <path d="M52 82 Q50 34 80 32 Q110 34 108 82 Q104 54 80 52 Q56 54 52 82Z" fill={c.hair} />
          <path d="M58 58 Q66 43 80 41 Q94 43 102 58 Q92 51 80 51 Q68 51 58 58Z" fill={c.hair} />
          <circle cx="69" cy="70" r="10.5" fill={c.glow} opacity="0.16" />
          <circle cx="91" cy="70" r="10.5" fill={c.glow} opacity="0.16" />
          <circle cx="69" cy="70" r="10.5" fill="none" stroke={c.accent} strokeWidth="2.6" />
          <circle cx="91" cy="70" r="10.5" fill="none" stroke={c.accent} strokeWidth="2.6" />
          <path d="M79 69 H81" stroke={c.accent} strokeWidth="2.6" />
          <path d="M58 68 Q53 65 49 63 M102 68 Q107 65 111 63" stroke={c.accent} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
          <circle cx="69" cy="70" r="2.6" fill={c.glow} />
          <circle cx="91" cy="70" r="2.6" fill={c.glow} />
          <path d="M74 86 Q80 90 86 86" stroke={c.primary} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <circle cx="54" cy="60" r="2" fill={c.accent} />
          <circle cx="106" cy="60" r="2" fill={c.accent} />
        </>
      );
      break;
    }
    case 'ranger': {
      // Rook Wilder: aviator cap with ear flaps, big round goggles and a wide grin.
      behind = (
        <>
          <circle cx="80" cy="36" r="34" fill="none" stroke={c.glow} strokeWidth="2" strokeDasharray="10 8" opacity="0.4" />
          <path d="M8 44 H152 M80 8 V64" stroke={c.glow} strokeWidth="3" opacity="0.2" />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="74" rx="23" ry="26" fill={c.skin} />
          <rect x="47" y="58" width="12" height="30" rx="6" fill={c.secondary} />
          <rect x="101" y="58" width="12" height="30" rx="6" fill={c.secondary} />
          <path d="M52 64 Q52 26 80 24 Q108 26 108 64 Q94 46 68 50Z" fill={c.secondary} />
          <path d="M60 42 Q80 30 100 42" stroke={c.accent} strokeWidth="2" fill="none" opacity="0.5" />
          <path d="M62 52 Q68 46 74 52 Q78 48 82 52Z" fill={c.hair} />
          <rect x="57" y="58" width="46" height="7" rx="3.5" fill={c.dark} />
          <circle cx="69" cy="62" r="11" fill={c.dark} stroke={c.accent} strokeWidth="4" />
          <circle cx="91" cy="62" r="11" fill={c.dark} stroke={c.accent} strokeWidth="4" />
          <circle cx="69" cy="62" r="6.4" fill={c.glow} />
          <circle cx="91" cy="62" r="6.4" fill={c.glow} />
          <circle cx="67" cy="60" r="2" fill="#ffffff" opacity="0.85" />
          <circle cx="89" cy="60" r="2" fill="#ffffff" opacity="0.85" />
          <path d="M67 86 Q80 98 94 84" stroke={c.dark} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M74 90 L75 86 M80 93 L80 88 M86 90 L85 86" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="80" r="3" fill={c.accent} />
          <circle cx="112" cy="80" r="3" fill={c.accent} />
        </>
      );
      break;
    }
    case 'warden': {
      // Brine: coral crown, dark braid, sea-green hood and calm glowing eyes.
      behind = (
        <>
          <path d="M42 100 Q38 30 80 24 Q122 30 118 100Z" fill={c.primary} />
          <path d="M46 88 Q58 78 72 88 M88 88 Q102 78 114 88" stroke={c.glow} strokeWidth="2" fill="none" opacity="0.4" />
          <path d="M43 96 Q39 32 80 26" stroke={c.accent} strokeWidth="2" fill="none" opacity="0.35" />
        </>
      );
      head = (
        <>
          <path d="M54 74 Q52 44 80 42 Q108 44 106 74 L106 100 Q80 112 54 100Z" fill={c.hair} />
          <ellipse cx="80" cy="74" rx="22" ry="26" fill={c.skin} />
          <path d="M56 70 Q56 44 80 42 Q104 44 104 70 Q92 56 80 58 Q68 56 56 70Z" fill={c.hair} />
          <path d="M57 84 Q48 102 56 116" stroke={c.hair} strokeWidth="9" fill="none" strokeLinecap="round" />
          <circle cx="55" cy="110" r="4" fill={c.secondary} />
          <path d="M70 46 L68 28 L76 40Z M90 46 L92 28 L84 40Z M61 50 L55 34 L68 44Z M99 50 L105 34 L92 44Z M80 44 L80 22 L86 40Z" fill={c.secondary} />
          <circle cx="80" cy="22" r="3" fill={c.glow} />
          <circle cx="68" cy="28" r="2.6" fill={c.glow} />
          <circle cx="92" cy="28" r="2.6" fill={c.glow} />
          <circle cx="55" cy="34" r="2.4" fill={c.glow} />
          <circle cx="105" cy="34" r="2.4" fill={c.glow} />
          <circle cx="51" cy="76" r="5" fill={c.accent} opacity="0.85" />
          <circle cx="109" cy="76" r="5" fill={c.accent} opacity="0.85" />
          <ellipse cx="69" cy="76" rx="4.6" ry="2.6" fill={c.glow} />
          <ellipse cx="91" cy="76" rx="4.6" ry="2.6" fill={c.glow} />
          <ellipse cx="69" cy="76" rx="1.8" ry="2" fill="#12404d" />
          <ellipse cx="91" cy="76" rx="1.8" ry="2" fill="#12404d" />
          <path d="M74 89 Q80 93 86 89" stroke={c.secondary} strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </>
      );
      break;
    }
    default: {
      // Lumen Moth: feathery antennae, glowing wings, glossy eyes and an amber fur ruff.
      behind = (
        <>
          <path d="M30 124 Q4 94 18 66 Q42 78 48 112Z" fill={c.glow} opacity="0.34" />
          <path d="M130 124 Q156 94 142 66 Q118 78 112 112Z" fill={c.glow} opacity="0.34" />
          <path d="M36 106 Q20 92 26 76 Q40 84 44 102Z" fill={c.secondary} opacity="0.35" />
          <path d="M124 106 Q140 92 134 76 Q120 84 116 102Z" fill={c.secondary} opacity="0.35" />
          <path d="M66 44 Q58 20 40 12 M94 44 Q102 20 120 12" stroke={c.accent} strokeWidth="3.6" fill="none" strokeLinecap="round" />
          <path d="M56 32 L44 30 M60 26 L46 22 M64 38 L50 38 M104 32 L116 30 M100 26 L114 22 M96 38 L110 38" stroke={c.accent} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="40" cy="12" r="3.6" fill={c.accent} />
          <circle cx="120" cy="12" r="3.6" fill={c.accent} />
        </>
      );
      head = (
        <>
          <ellipse cx="80" cy="74" rx="24" ry="27" fill={c.skin} />
          <path d="M54 68 Q54 42 80 40 Q106 42 106 68 Q92 52 80 54 Q68 52 54 68Z" fill={c.hair} />
          <path d="M62 46 Q70 38 80 38 Q90 38 98 46" stroke={c.accent} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
          <ellipse cx="68.5" cy="74" rx="7.4" ry="9" fill="#3a2a3f" />
          <ellipse cx="91.5" cy="74" rx="7.4" ry="9" fill="#3a2a3f" />
          <ellipse cx="68.5" cy="74" rx="3.4" ry="4.6" fill={c.glow} />
          <ellipse cx="91.5" cy="74" rx="3.4" ry="4.6" fill={c.glow} />
          <circle cx="66" cy="70.5" r="1.6" fill="#ffffff" />
          <circle cx="89" cy="70.5" r="1.6" fill="#ffffff" />
          <path d="M74 88 Q80 92 86 88" stroke={c.secondary} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <g fill={c.accent}>
            <circle cx="56" cy="102" r="11" />
            <circle cx="70" cy="106" r="12" />
            <circle cx="90" cy="106" r="12" />
            <circle cx="104" cy="102" r="11" />
          </g>
          <circle cx="64" cy="108" r="5" fill={c.secondary} opacity="0.3" />
          <circle cx="96" cy="108" r="5" fill={c.secondary} opacity="0.3" />
        </>
      );
    }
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
