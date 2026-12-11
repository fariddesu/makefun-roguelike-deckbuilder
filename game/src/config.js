// Core constants, tuning parameters, Tide Gauge states, and nautical palette for TIDECRAFT.

export const GAME_TITLE = 'TIDECRAFT';
export const GAME_SUBTITLE = 'Sails of the Salt Archipelago';

export const PLAYER_DEFAULTS = {
  maxHp: 72,
  baseWind: 3,
  baseDraw: 5,
  maxHandSize: 10,
  startingGold: 65,
};

export const TIDE_BOUNDS = {
  min: -2,
  max: 2,
};

export const TIDE_LEVELS = {
  [-2]: { id: 'deep_ebb', label: 'DEEP EBB', short: 'EBB -2', color: '#3b82f6', bonusText: '+4 Hull on Block' },
  [-1]: { id: 'ebb', label: 'EBB TIDE', short: 'EBB -1', color: '#38bdf8', bonusText: '+2 Hull on Block' },
  [0]: { id: 'slack', label: 'SLACK WATER', short: 'SLACK 0', color: '#2dd4bf', bonusText: 'Balanced Current' },
  [1]: { id: 'surge', label: 'SURGE TIDE', short: 'SURGE +1', color: '#f59e0b', bonusText: '+2 Dmg on Attacks' },
  [2]: { id: 'king_surge', label: 'KING SURGE', short: 'SURGE +2', color: '#f97316', bonusText: '+4 Dmg on Attacks' },
};

export const CARD_TYPES = {
  ATTACK: 'attack',
  SKILL: 'skill',
  POWER: 'power',
};

export const CARD_TARGETS = {
  ENEMY: 'enemy',
  ALL_ENEMIES: 'all',
  SELF: 'self',
};

export const NODE_TYPES = {
  COMBAT: 'combat',
  ELITE: 'elite',
  EVENT: 'event',
  SHOP: 'shop',
  CAMP: 'camp',
  TREASURE: 'treasure',
  BOSS: 'boss',
};

export const NODE_META = {
  combat: { label: 'Corsair Waters', short: 'Battle', icon: '⚔', color: '#d9534f' },
  elite: { label: 'Reef Terror', short: 'Elite', icon: '☠', color: '#c0392b' },
  event: { label: 'Misty Atoll', short: 'Atoll', icon: '?', color: '#2a9d8f' },
  shop: { label: 'Harbor Market', short: 'Harbor', icon: '⚓', color: '#d4a017' },
  camp: { label: 'Driftwood Cove', short: 'Cove', icon: '🔥', color: '#e07a5f' },
  treasure: { label: 'Sunken Vault', short: 'Vault', icon: '✦', color: '#e9c46a' },
  boss: { label: 'Salt Sovereign', short: 'BOSS', icon: '♛', color: '#9b2226' },
};

export const STATUS_INFO = {
  brine: { name: 'Brine', icon: '💧', color: '#38bdf8', desc: 'Takes +50% damage from attacks.' },
  rust: { name: 'Rust', icon: '⚙', color: '#fb923c', desc: 'Deals 25% less attack damage.' },
  bilge: { name: 'Bilge', icon: '☠', color: '#84cc16', desc: 'Takes damage at start of turn, then drops by 1.' },
  barnacles: { name: 'Barnacles', icon: '✴', color: '#a78bfa', desc: 'Reflects damage back to attackers.' },
  tailwind: { name: 'Tailwind', icon: '⚑', color: '#fbbf24', desc: 'All attacks deal extra damage.' },
  keelplate: { name: 'Keelplate', icon: '⛨', color: '#2dd4bf', desc: 'Gain Hull Block at the start of each turn.' },
  compass: { name: 'Bearing', icon: '🧭', color: '#f59e0b', desc: 'Shifting Tide grants Hull and fires a 3 dmg shot.' },
};

export const PALETTE = {
  oceanDeep: '#091f2c',
  oceanMid: '#123a4f',
  oceanLight: '#1d5d75',
  foam: '#d9f2f0',
  parchment: '#f4e7ce',
  parchmentDark: '#d8c39e',
  ink: '#1f1812',
  brass: '#d9a441',
  brassBright: '#f5cb69',
  coral: '#e05a47',
  teal: '#1f8a8c',
  amber: '#d9822b',
};
