// Inline SVG maritime emblem artworks for cards so every card is distinct and legible at a glance.

const ART_SVGS = {
  cannon: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M12 42h56v6H12z" fill="#3a281c"/>
    <circle cx="28" cy="40" r="10" fill="#5e3e28" stroke="#e5b869" stroke-width="2.5"/>
    <circle cx="28" cy="40" r="3" fill="#e5b869"/>
    <path d="M18 32L56 18l5 11-38 14z" fill="#2c3e4c" stroke="#9ec1cf" stroke-width="2"/>
    <circle cx="66" cy="18" r="7" fill="#ff9e44"/>
    <circle cx="67" cy="18" r="3.5" fill="#fff2b2"/>
  </svg>`,
  shield: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M40 6L62 14v16c0 12-9 20-22 24-13-4-22-12-22-24V14L40 6z" fill="#1e6b7b" stroke="#f0c869" stroke-width="3"/>
    <path d="M40 12v36M24 24h32" stroke="#9be7e8" stroke-width="2.5" opacity="0.8"/>
    <circle cx="40" cy="24" r="5" fill="#f0c869"/>
  </svg>`,
  rudder: `<svg viewBox="0 0 80 56" fill="none">
    <circle cx="40" cy="28" r="16" stroke="#f0c869" stroke-width="4"/>
    <circle cx="40" cy="28" r="5" fill="#f0c869"/>
    <path d="M40 6v44M18 28h44M24 12l32 32M56 12L24 44" stroke="#f0c869" stroke-width="3" stroke-linecap="round"/>
    <path d="M58 10l12 4-7 10" stroke="#ff9e44" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,
  anchor: `<svg viewBox="0 0 80 56" fill="none">
    <circle cx="40" cy="12" r="5" stroke="#8fd3ff" stroke-width="3"/>
    <path d="M40 17v31M28 24h24" stroke="#8fd3ff" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M20 34c2 10 10 15 20 15s18-5 20-15" stroke="#f0c869" stroke-width="3.5" stroke-linecap="round"/>
    <path d="M17 37l3-5 5 3M63 37l-3-5-5 3" stroke="#f0c869" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,
  chain: `<svg viewBox="0 0 80 56" fill="none">
    <circle cx="22" cy="36" r="10" fill="#2c3e4c" stroke="#7dd3fc" stroke-width="2.5"/>
    <circle cx="58" cy="20" r="10" fill="#2c3e4c" stroke="#7dd3fc" stroke-width="2.5"/>
    <path d="M30 31l20-8" stroke="#f0c869" stroke-width="3.5" stroke-dasharray="5 3"/>
  </svg>`,
  volley: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M12 18h36M18 29h40M10 40h34" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/>
    <circle cx="54" cy="18" r="5.5" fill="#ff7b54"/>
    <circle cx="64" cy="29" r="5.5" fill="#ff9e44"/>
    <circle cx="50" cy="40" r="5.5" fill="#ff7b54"/>
  </svg>`,
  grapeshot: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M14 28L66 10M14 28L68 28M14 28L66 46" stroke="#f4a261" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle cx="16" cy="28" r="6" fill="#e76f51"/>
    <circle cx="56" cy="14" r="5" fill="#ffd166"/>
    <circle cx="62" cy="28" r="5" fill="#ffd166"/>
    <circle cx="56" cy="42" r="5" fill="#ffd166"/>
  </svg>`,
  sail: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M26 8v40" stroke="#f0c869" stroke-width="3"/>
    <path d="M29 10c19 4 28 16 26 30H29V10z" fill="#fef3c7" stroke="#f59e0b" stroke-width="2"/>
    <path d="M12 46c10-4 22 4 34 0s20 4 24 0" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  net: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M16 14h48l-8 30H24L16 14z" stroke="#5eead4" stroke-width="2.5" fill="rgba(45,212,191,0.18)"/>
    <path d="M26 14l4 30M40 14v30M54 14l-4 30M19 24h42M22 34h36" stroke="#99f6e4" stroke-width="1.8"/>
  </svg>`,
  cutlass: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M18 44L60 12c2 8-4 18-16 24L24 46z" fill="#e2e8f0" stroke="#f59e0b" stroke-width="2"/>
    <path d="M14 36l14 14" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
  </svg>`,
  wave: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M10 38c8-16 22-26 38-20-7 2-10 8-6 13 6 6 18 3 26-3-6 16-24 22-40 18-9-2-14-4-18-8z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="2"/>
  </svg>`,
  barnacle: `<svg viewBox="0 0 80 56" fill="none">
    <polygon points="40,8 50,24 66,22 54,36 62,48 40,42 18,48 26,36 14,22 30,24" fill="#8b5cf6" stroke="#ddd6fe" stroke-width="2"/>
    <circle cx="40" cy="29" r="7" fill="#312e81"/>
  </svg>`,
  breach: `<svg viewBox="0 0 80 56" fill="none">
    <rect x="16" y="10" width="48" height="36" rx="4" fill="#5c3a21" stroke="#c08457" stroke-width="2"/>
    <polygon points="40,12 46,24 58,28 45,34 40,46 34,33 22,28 34,22" fill="#84cc16" stroke="#ecfccb" stroke-width="2"/>
  </svg>`,
  squall: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M16 30c-4 0-6-8 2-10 2-8 16-10 22-4 8-4 18 2 16 12 6 2 4 10-4 10H16z" fill="#334155" stroke="#94a3b8" stroke-width="2"/>
    <path d="M26 40l-4 9M40 40l-4 9M54 40l-4 9" stroke="#a3e635" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  flintlock: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M16 34h38l4-8H24z" fill="#94a3b8" stroke="#e2e8f0" stroke-width="2"/>
    <path d="M14 34l6 14h10l-4-14z" fill="#92400e"/>
    <polygon points="62,18 68,26 60,29 66,36 56,30" fill="#fbbf24"/>
  </svg>`,
  harpoon: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M14 44L62 12" stroke="#f0c869" stroke-width="4" stroke-linecap="round"/>
    <polygon points="68,8 50,12 58,24" fill="#f97316" stroke="#fef08a" stroke-width="2"/>
    <path d="M14 44c10 4 18-4 28 2" stroke="#93c5fd" stroke-width="2" fill="none"/>
  </svg>`,
  ram: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M12 38L52 22l18 8-22 14H12z" fill="#d97706" stroke="#fde68a" stroke-width="2.5"/>
    <path d="M12 44h56" stroke="#38bdf8" stroke-width="3"/>
  </svg>`,
  ironclad: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M14 38l10-18h32l10 18-10 8H24z" fill="#475569" stroke="#cbd5e1" stroke-width="2.5"/>
    <circle cx="30" cy="30" r="3" fill="#f0c869"/>
    <circle cx="40" cy="30" r="3" fill="#f0c869"/>
    <circle cx="50" cy="30" r="3" fill="#f0c869"/>
  </svg>`,
  riposte: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M24 12l16-4 16 4v14c0 10-7 16-16 20-9-4-16-10-16-20V12z" fill="#0f766e" stroke="#5eead4" stroke-width="2.5"/>
    <path d="M16 42L64 14" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>
    <polygon points="67,12 55,14 61,23" fill="#fed7aa"/>
  </svg>`,
  coral: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M40 48V24M40 34L26 20M40 30L54 16M26 30L18 24M54 28L62 22" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
    <path d="M16 48h48" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
  </svg>`,
  whistle: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M18 32h26a10 10 0 1 1 0 12H18V32z" fill="#f59e0b" stroke="#fef3c7" stroke-width="2"/>
    <path d="M52 14l8-4M56 22h10M52 30l8 4" stroke="#fef08a" stroke-width="2.5" stroke-linecap="round"/>
  </svg>`,
  compass: `<svg viewBox="0 0 80 56" fill="none">
    <circle cx="40" cy="28" r="20" fill="#134e4a" stroke="#f0c869" stroke-width="3"/>
    <polygon points="40,10 46,28 40,46 34,28" fill="#f97316"/>
    <polygon points="22,28 40,22 58,28 40,34" fill="#38bdf8" opacity="0.85"/>
    <circle cx="40" cy="28" r="3.5" fill="#fef3c7"/>
  </svg>`,
  riptide: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M18 22c6-10 22-14 34-6l6-6v16H42l5-5c-8-4-17-2-22 5z" fill="#fb923c" stroke="#fef3c7" stroke-width="1.8"/>
    <path d="M62 34c-6 10-22 14-34 6l-6 6V30h16l-5 5c8 4 17 2 22-5z" fill="#38bdf8" stroke="#e0f2fe" stroke-width="1.8"/>
  </svg>`,
  crow: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M14 26c10-12 20-10 26 2 6-12 16-14 26-2-10 2-18 8-26 18-8-10-16-16-26-18z" fill="#fbbf24" stroke="#fef3c7" stroke-width="2"/>
  </svg>`,
  keel: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M14 22h52l-10 22H24L14 22z" fill="#0e7490" stroke="#67e8f9" stroke-width="2.5"/>
    <path d="M22 30h36M26 38h28" stroke="#f0c869" stroke-width="2.5"/>
  </svg>`,
  keg: `<svg viewBox="0 0 80 56" fill="none">
    <rect x="24" y="14" width="32" height="34" rx="8" fill="#7c2d12" stroke="#f97316" stroke-width="2.5"/>
    <path d="M24 24h32M24 38h32" stroke="#f0c869" stroke-width="2.5"/>
    <path d="M40 14c0-5 6-7 10-5" stroke="#fef08a" stroke-width="2.5"/>
    <circle cx="53" cy="9" r="4" fill="#ff9e44"/>
  </svg>`,
  maelstrom: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M40 28m-18 0a18 18 0 1 0 36 0a14 14 0 1 0 -28 0a9 9 0 1 0 18 0" stroke="#2dd4bf" stroke-width="3.5" stroke-linecap="round"/>
    <circle cx="40" cy="28" r="4" fill="#a3e635"/>
  </svg>`,
  wind: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M14 20h34a7 7 0 1 0-6-10M12 30h46a7 7 0 1 1-6 10M20 40h24" stroke="#67e8f9" stroke-width="3.5" stroke-linecap="round"/>
  </svg>`,
  lantern: `<svg viewBox="0 0 80 56" fill="none">
    <path d="M32 14h16l4 24H28l4-24z" fill="#fbbf24" stroke="#fef3c7" stroke-width="2.5"/>
    <path d="M28 14h24M26 38h28M40 6v8" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
    <circle cx="40" cy="26" r="5" fill="#fffbeb"/>
  </svg>`,
};

export function getCardArtSvg(artKey) {
  return ART_SVGS[artKey] || ART_SVGS.cannon;
}
