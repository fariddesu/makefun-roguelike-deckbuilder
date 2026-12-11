// Original catalog of 28 nautical deckbuilder cards, upgrade upgrades (+), and starter deck factory.
import { CARD_TARGETS, CARD_TYPES } from './config.js';

let nextCardInstanceId = 1;

export const CARD_CATALOG = {
  // ---- STARTER CARDS ----
  deck_cannon: {
    id: 'deck_cannon',
    name: 'Deck Cannon',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'starter',
    cost: 1,
    art: 'cannon',
    damage: 6,
    upgrade: { damage: 9 },
    desc: (c) => `Deal ${c.damage} dmg.`,
  },
  oak_bulkhead: {
    id: 'oak_bulkhead',
    name: 'Oak Bulkhead',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'starter',
    cost: 1,
    art: 'shield',
    block: 5,
    upgrade: { block: 8 },
    desc: (c) => `Gain ${c.block} Hull.`,
  },
  rudder_snap: {
    id: 'rudder_snap',
    name: 'Rudder Snap',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'starter',
    cost: 1,
    art: 'rudder',
    damage: 5,
    tideShift: 1,
    upgrade: { damage: 8, tideShift: 1 },
    desc: (c) => `Deal ${c.damage} dmg. Shift Tide +${c.tideShift}.`,
  },
  drop_anchor: {
    id: 'drop_anchor',
    name: 'Drop Anchor',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'starter',
    cost: 1,
    art: 'anchor',
    block: 6,
    tideShift: -1,
    upgrade: { block: 9, tideShift: -1 },
    desc: (c) => `Gain ${c.block} Hull. Shift Tide ${c.tideShift}.`,
  },

  // ---- COMMON CARDS ----
  chainshot: {
    id: 'chainshot',
    name: 'Chainshot',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 1,
    art: 'chain',
    damage: 7,
    brine: 2,
    upgrade: { damage: 10, brine: 3 },
    desc: (c) => `Deal ${c.damage} dmg. Apply ${c.brine} Brine.`,
  },
  gale_volley: {
    id: 'gale_volley',
    name: 'Gale Volley',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 1,
    art: 'volley',
    damage: 4,
    hits: 2,
    surgeDraw: 1,
    upgrade: { damage: 6, hits: 2, surgeDraw: 1 },
    desc: (c) => `Deal ${c.damage}×${c.hits} dmg. SURGE: Draw ${c.surgeDraw}.`,
  },
  grapeshot_sweep: {
    id: 'grapeshot_sweep',
    name: 'Grapeshot Sweep',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ALL_ENEMIES,
    rarity: 'common',
    cost: 1,
    art: 'grapeshot',
    damage: 6,
    tideShift: 1,
    upgrade: { damage: 9, tideShift: 1 },
    desc: (c) => `Deal ${c.damage} dmg to ALL foes. Tide +1.`,
  },
  swell_runner: {
    id: 'swell_runner',
    name: 'Swell Runner',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'common',
    cost: 0,
    art: 'sail',
    tideShift: 2,
    draw: 1,
    upgrade: { tideShift: 2, draw: 2 },
    desc: (c) => `Shift Tide +${c.tideShift}. Draw ${c.draw}.`,
  },
  salvage_net: {
    id: 'salvage_net',
    name: 'Salvage Net',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'common',
    cost: 0,
    art: 'net',
    block: 4,
    tideShift: -1,
    draw: 1,
    upgrade: { block: 7, tideShift: -1, draw: 1 },
    desc: (c) => `Gain ${c.block} Hull. Tide -1. Draw ${c.draw}.`,
  },
  crosswind_lunge: {
    id: 'crosswind_lunge',
    name: 'Crosswind Lunge',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 1,
    art: 'cutlass',
    damage: 8,
    surgeBlock: 6,
    upgrade: { damage: 11, surgeBlock: 8 },
    desc: (c) => `Deal ${c.damage} dmg. SURGE: Gain ${c.surgeBlock} Hull.`,
  },
  undertow: {
    id: 'undertow',
    name: 'Undertow',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 1,
    art: 'wave',
    block: 7,
    rust: 2,
    tideShift: -1,
    upgrade: { block: 10, rust: 3, tideShift: -1 },
    desc: (c) => `Gain ${c.block} Hull. Apply ${c.rust} Rust. Tide -1.`,
  },
  barnacle_hull: {
    id: 'barnacle_hull',
    name: 'Barnacle Hull',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'common',
    cost: 1,
    art: 'barnacle',
    block: 6,
    barnacles: 3,
    upgrade: { block: 9, barnacles: 4 },
    desc: (c) => `Gain ${c.block} Hull & ${c.barnacles} Barnacles.`,
  },
  breach_hull: {
    id: 'breach_hull',
    name: 'Breach Hull',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 1,
    art: 'breach',
    damage: 6,
    bilge: 3,
    upgrade: { damage: 8, bilge: 5 },
    desc: (c) => `Deal ${c.damage} dmg. Apply ${c.bilge} Bilge.`,
  },
  salt_squall: {
    id: 'salt_squall',
    name: 'Salt Squall',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 1,
    art: 'squall',
    bilge: 4,
    brine: 1,
    upgrade: { bilge: 6, brine: 2 },
    desc: (c) => `Apply ${c.bilge} Bilge & ${c.brine} Brine.`,
  },
  flintlock_snap: {
    id: 'flintlock_snap',
    name: 'Flintlock Snap',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'common',
    cost: 0,
    art: 'flintlock',
    damage: 4,
    comboDamage: 8,
    upgrade: { damage: 6, comboDamage: 12 },
    desc: (c) => `Deal ${c.damage} dmg (${c.comboDamage} if 2+ cards played).`,
  },

  // ---- UNCOMMON CARDS ----
  harpoon_line: {
    id: 'harpoon_line',
    name: 'Harpoon Line',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'uncommon',
    cost: 2,
    art: 'harpoon',
    damage: 13,
    brineWind: 1,
    upgrade: { damage: 17, brineWind: 1 },
    desc: (c) => `Deal ${c.damage} dmg. If Brined, gain +${c.brineWind} Wind.`,
  },
  tidal_ram: {
    id: 'tidal_ram',
    name: 'Tidal Ram',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'uncommon',
    cost: 2,
    art: 'ram',
    damage: 10,
    surgeScale: 4,
    upgrade: { damage: 13, surgeScale: 6 },
    desc: (c) => `Deal ${c.damage} dmg (+${c.surgeScale} per Surge).`,
  },
  ironcladding: {
    id: 'ironcladding',
    name: 'Ironcladding',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'uncommon',
    cost: 2,
    art: 'ironclad',
    block: 14,
    tideShift: -1,
    upgrade: { block: 19, tideShift: -1 },
    desc: (c) => `Gain ${c.block} Hull. Shift Tide -1.`,
  },
  reef_riposte: {
    id: 'reef_riposte',
    name: 'Reef Riposte',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'uncommon',
    cost: 1,
    art: 'riposte',
    damageFromBlock: true,
    block: 3,
    upgrade: { block: 6, cost: 1 },
    desc: (c) => `Gain ${c.block} Hull. Deal dmg equal to your Hull.`,
  },
  anchor_slam: {
    id: 'anchor_slam',
    name: 'Anchor Slam',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'uncommon',
    cost: 2,
    art: 'anchor',
    damage: 12,
    ebbBlock: 10,
    ebbRust: 2,
    upgrade: { damage: 16, ebbBlock: 13, ebbRust: 2 },
    desc: (c) => `Deal ${c.damage} dmg. EBB: +${c.ebbBlock} Hull & ${c.ebbRust} Rust.`,
  },
  coral_bulwark: {
    id: 'coral_bulwark',
    name: 'Coral Bulwark',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'uncommon',
    cost: 1,
    art: 'coral',
    block: 8,
    ebbBonusBlock: 5,
    ebbBarnacles: 2,
    upgrade: { block: 11, ebbBonusBlock: 6, ebbBarnacles: 3 },
    desc: (c) => `Gain ${c.block} Hull. EBB: +${c.ebbBonusBlock} Hull & ${c.ebbBarnacles} Barnacles.`,
  },
  quartermaster_call: {
    id: 'quartermaster_call',
    name: 'Bosun Whistle',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'uncommon',
    cost: 1,
    art: 'whistle',
    draw: 2,
    surgeWind: 1,
    upgrade: { draw: 3, surgeWind: 1 },
    desc: (c) => `Draw ${c.draw} cards. SURGE: Gain +1 Wind.`,
  },
  riptide_flip: {
    id: 'riptide_flip',
    name: 'Riptide Flip',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'uncommon',
    cost: 0,
    art: 'riptide',
    invertTide: true,
    draw: 2,
    upgrade: { invertTide: true, draw: 3 },
    desc: (c) => `Invert Tide (+↔-). Draw ${c.draw} cards.`,
  },
  storm_crow: {
    id: 'storm_crow',
    name: 'Storm Crow',
    type: CARD_TYPES.POWER,
    target: CARD_TARGETS.SELF,
    rarity: 'uncommon',
    cost: 1,
    art: 'crow',
    tailwind: 2,
    upgrade: { tailwind: 3 },
    desc: (c) => `Gain +${c.tailwind} Tailwind (attacks +${c.tailwind} dmg).`,
  },
  keel_brace: {
    id: 'keel_brace',
    name: 'Keel Brace',
    type: CARD_TYPES.POWER,
    target: CARD_TARGETS.SELF,
    rarity: 'uncommon',
    cost: 1,
    art: 'keel',
    keelplate: 3,
    upgrade: { keelplate: 5 },
    desc: (c) => `Gain +${c.keelplate} Hull Block every turn.`,
  },

  // ---- RARE CARDS ----
  powder_keg: {
    id: 'powder_keg',
    name: 'Powder Keg',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ALL_ENEMIES,
    rarity: 'rare',
    cost: 2,
    art: 'keg',
    damage: 14,
    brine: 2,
    exhaust: true,
    upgrade: { damage: 20, brine: 3 },
    desc: (c) => `Deal ${c.damage} dmg & ${c.brine} Brine to ALL. Sunk.`,
  },
  maelstrom_eye: {
    id: 'maelstrom_eye',
    name: 'Maelstrom Eye',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.ALL_ENEMIES,
    rarity: 'rare',
    cost: 2,
    art: 'maelstrom',
    bilge: 5,
    rust: 2,
    tideShift: 1,
    upgrade: { bilge: 8, rust: 3, tideShift: 1 },
    desc: (c) => `Apply ${c.bilge} Bilge & ${c.rust} Rust to ALL. Tide +1.`,
  },
  trade_winds: {
    id: 'trade_winds',
    name: 'Trade Winds',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'rare',
    cost: 0,
    art: 'wind',
    gainWind: 2,
    exhaust: true,
    upgrade: { gainWind: 3, exhaust: true },
    desc: (c) => `Gain +${c.gainWind} Wind. Sunk.`,
  },
  kraken_bane: {
    id: 'kraken_bane',
    name: 'Kraken Bane',
    type: CARD_TYPES.ATTACK,
    target: CARD_TARGETS.ENEMY,
    rarity: 'rare',
    cost: 3,
    art: 'harpoon',
    damage: 26,
    brine: 3,
    tideShift: 2,
    upgrade: { damage: 34, brine: 4, tideShift: 2 },
    desc: (c) => `Deal ${c.damage} dmg. ${c.brine} Brine. Tide +2.`,
  },
  compass_bearing: {
    id: 'compass_bearing',
    name: 'Compass Bearing',
    type: CARD_TYPES.POWER,
    target: CARD_TARGETS.SELF,
    rarity: 'rare',
    cost: 1,
    art: 'compass',
    compassPower: 3,
    upgrade: { compassPower: 5 },
    desc: (c) => `On Tide shift: +${c.compassPower} Hull & ${c.compassPower} dmg to a foe.`,
  },
  sea_shanty: {
    id: 'sea_shanty',
    name: 'Sea Shanty',
    type: CARD_TYPES.SKILL,
    target: CARD_TARGETS.SELF,
    rarity: 'rare',
    cost: 1,
    art: 'lantern',
    heal: 6,
    block: 6,
    exhaust: true,
    upgrade: { heal: 10, block: 9, exhaust: true },
    desc: (c) => `Repair ${c.heal} HP. Gain ${c.block} Hull. Sunk.`,
  },
};

export function createCardInstance(cardId, upgraded = false) {
  const base = CARD_CATALOG[cardId];
  if (!base) throw new Error(`Unknown card id: ${cardId}`);
  const merged = upgraded && base.upgrade ? { ...base, ...base.upgrade } : { ...base };
  return {
    ...merged,
    uid: `c_${nextCardInstanceId++}`,
    upgraded: Boolean(upgraded),
    displayName: upgraded ? `${base.name}+` : base.name,
  };
}

export function upgradeCardInstance(card) {
  if (card.upgraded) return card;
  const base = CARD_CATALOG[card.id];
  if (!base || !base.upgrade) return card;
  return {
    ...card,
    ...base.upgrade,
    upgraded: true,
    displayName: `${base.name}+`,
  };
}

export function getCardText(card) {
  const def = CARD_CATALOG[card.id];
  return def ? def.desc(card) : '';
}

export function createStarterDeck() {
  return [
    createCardInstance('deck_cannon'),
    createCardInstance('deck_cannon'),
    createCardInstance('deck_cannon'),
    createCardInstance('deck_cannon'),
    createCardInstance('oak_bulkhead'),
    createCardInstance('oak_bulkhead'),
    createCardInstance('oak_bulkhead'),
    createCardInstance('oak_bulkhead'),
    createCardInstance('rudder_snap'),
    createCardInstance('drop_anchor'),
  ];
}

export function getDraftPool(rarityFilter = null) {
  return Object.values(CARD_CATALOG).filter((card) => {
    if (card.rarity === 'starter') return false;
    if (rarityFilter && card.rarity !== rarityFilter) return false;
    return true;
  });
}

export function rollCardChoices(rng, count = 3, isElite = false) {
  const commons = getDraftPool('common');
  const uncommons = getDraftPool('uncommon');
  const rares = getDraftPool('rare');
  const pickedIds = new Set();
  const choices = [];

  for (let i = 0; i < count; i += 1) {
    const roll = rng.next();
    let pool = commons;
    if (isElite) {
      if (roll < 0.35) pool = rares;
      else if (roll < 0.85) pool = uncommons;
    } else {
      if (roll < 0.14) pool = rares;
      else if (roll < 0.54) pool = uncommons;
    }
    const candidates = pool.filter((c) => !pickedIds.has(c.id));
    const fallback = getDraftPool().filter((c) => !pickedIds.has(c.id));
    const chosen = rng.pick(candidates.length > 0 ? candidates : fallback);
    if (chosen) {
      pickedIds.add(chosen.id);
      const upgraded = isElite && rng.next() < 0.28;
      choices.push(createCardInstance(chosen.id, upgraded));
    }
  }
  return choices;
}
